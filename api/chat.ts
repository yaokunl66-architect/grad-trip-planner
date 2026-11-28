/**
 * AI 小助手服务端（Vercel Edge Function）。
 * - 密钥只在服务端：环境变量 DEEPSEEK_API_KEY（必填）、TAVILY_API_KEY（可选，开启联网搜索）
 * - DeepSeek（OpenAI 兼容）+ 工具调用：get_weather（Open-Meteo 实时 / 历史同期）、web_search（Tavily）
 * - 以 SSE 流式返回：{t:'delta'|'status'|'sources'|'done'|'error', v}
 */
export const config = { runtime: 'edge' }

type Msg = { role: 'system' | 'user' | 'assistant' | 'tool'; content: string | null; tool_calls?: ToolCall[]; tool_call_id?: string }
type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } }

const MODEL = 'deepseek-chat'
const MAX_MSGS = 16, MAX_LEN = 2000, MAX_CTX = 6000, MAX_ROUNDS = 4

const CITY: Record<string, [number, number]> = {
  成都: [30.66, 104.06], 重庆: [29.56, 106.55], 大理: [25.61, 100.27], 厦门: [24.48, 118.09], 青岛: [36.07, 120.38], 西安: [34.34, 108.94],
  上海: [31.23, 121.47], 北京: [39.9, 116.4], 广州: [23.13, 113.26], 深圳: [22.54, 114.06], 杭州: [30.27, 120.15], 南京: [32.06, 118.8], 武汉: [30.59, 114.3], 长沙: [28.23, 112.94], 昆明: [25.04, 102.71],
}

function tools(search: boolean) {
  const t = [{
    type: 'function', function: {
      name: 'get_weather', description: '查询中国城市的天气。日期在未来 16 天内返回预报，更远的日期返回去年同期实测，过去的日期返回实测。',
      parameters: { type: 'object', properties: { city: { type: 'string', description: '城市中文名，如 成都' }, start_date: { type: 'string', description: 'YYYY-MM-DD' }, end_date: { type: 'string', description: 'YYYY-MM-DD，最多 10 天' } }, required: ['city', 'start_date', 'end_date'] },
    },
  }]
  if (search) t.push({
    type: 'function', function: {
      name: 'web_search', description: '联网搜索实时信息：景点开放与预约政策、门票价格、交通、当地活动、新闻等。回答时引用来源。',
      parameters: { type: 'object', properties: { query: { type: 'string', description: '搜索词，中文为主' } }, required: ['query'] } as never,
    },
  } as never)
  return t
}

const WMO = (c: number) => c === 0 ? '晴' : c <= 2 ? '多云' : c === 3 ? '阴' : c <= 48 ? '雾' : c <= 57 ? '毛毛雨' : c <= 67 ? '雨' : c <= 77 ? '雪' : c <= 82 ? '阵雨' : '雷阵雨'
async function getWeather(a: { city: string; start_date: string; end_date: string }) {
  const p = CITY[a.city?.replace(/市$/, '')]
  if (!p) return { error: `暂不支持城市：${a.city}` }
  const today = new Date().toISOString().slice(0, 10)
  const days = (s: string, e: string) => Math.round((Date.parse(e) - Date.parse(s)) / 864e5)
  let { start_date: s, end_date: e } = a
  if (days(s, e) > 9) e = new Date(Date.parse(s) + 9 * 864e5).toISOString().slice(0, 10)
  let kind = 'forecast', url = ''
  if (s >= today && days(today, e) <= 15) url = `https://api.open-meteo.com/v1/forecast?latitude=${p[0]}&longitude=${p[1]}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FShanghai&start_date=${s}&end_date=${e}`
  else {
    let shift = 0
    while (new Date(Date.parse(e) - shift * 365 * 864e5).toISOString().slice(0, 10) >= today) shift++
    const sh = (d: string) => String(+d.slice(0, 4) - shift) + d.slice(4)
    kind = shift ? `history(${shift} 年前同期)` : 'history'
    url = `https://archive-api.open-meteo.com/v1/archive?latitude=${p[0]}&longitude=${p[1]}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FShanghai&start_date=${sh(s)}&end_date=${sh(e)}`
  }
  // 超时 8 秒，失败自动重试一次（天气接口偶有抖动）
  let r: Response | null = null
  for (let i = 0; i < 2 && !r?.ok; i++) { try { r = await fetch(url, { signal: AbortSignal.timeout(8000) }) } catch { r = null } }
  if (!r?.ok) return { error: '天气服务暂不可用' }
  const j = await r.json() as { daily: Record<string, (number | string)[]> }
  const dd = j.daily
  return { city: a.city, kind, source: 'Open-Meteo', days: (dd.time as string[]).map((t, i) => ({ date: t, weather: WMO(dd.weather_code[i] as number), max: dd.temperature_2m_max[i], min: dd.temperature_2m_min[i], rain: dd.precipitation_probability_max?.[i] ?? dd.precipitation_sum?.[i] })) }
}

async function webSearch(q: string, key: string) {
  const r = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify({ query: q, max_results: 5, search_depth: 'basic', include_answer: false }) })
  if (!r.ok) return { error: `搜索失败 ${r.status}` }
  const j = await r.json() as { results: { title: string; url: string; content: string }[] }
  return { results: j.results.map(x => ({ title: x.title, url: x.url, snippet: x.content.slice(0, 500) })) }
}

const SYSTEM = (ctx: string, search: boolean, today: string) => `你是「毕业旅行拼团」里的 AI 小助手，帮一群大学毕业生规划团体旅行：选目的地、排行程、控预算、AA 分账、准备事项。
今天是 ${today}。
规则：
- 用简体中文，口吻友好、具体、可执行；默认 200 字以内，用短段落或列表，必要时给数字。
- 优先结合下面的「当前旅行团信息」回答，尤其是预算拼图、资金池、人数与日期。
- 涉及天气，调用 get_weather，不要凭记忆。
- ${search ? '涉及开放时间、预约、票价、活动、政策等实时信息，先调用 web_search，并在末尾用「来源：」列出 1–3 个链接。' : '你没有联网搜索能力：涉及开放时间、预约、票价、政策等实时信息时，明确说明「无法实时核实，请以官方渠道为准」，不要编造具体数字或日期。'}
- 价格类回答说明是参考价；不要泄露或推测其他成员的具体预算。
- 不处理与旅行无关的请求，礼貌拉回主题。

当前旅行团信息：
${ctx}`

function sse(obj: unknown) { return new TextEncoder().encode(`data: ${JSON.stringify(obj)}\n\n`) }

export default async function handler(req: Request): Promise<Response> {
  const key = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env?.DEEPSEEK_API_KEY
  const tavily = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env?.TAVILY_API_KEY
  if (req.method === 'GET') return Response.json({ configured: !!key, search: !!tavily, model: MODEL })
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 })
  if (!key) return Response.json({ error: 'not_configured' }, { status: 503 })
  const origin = req.headers.get('origin') ?? ''
  if (origin && !/^https:\/\/grad-trip-planner[\w-]*\.vercel\.app$|^http:\/\/localhost(:\d+)?$/.test(origin)) return Response.json({ error: 'forbidden' }, { status: 403 })

  let body: { messages?: { role: string; content: string }[]; context?: string }
  try { body = await req.json() } catch { return Response.json({ error: 'bad_request' }, { status: 400 }) }
  const history = (body.messages ?? []).filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-MAX_MSGS).map(m => ({ role: m.role as 'user' | 'assistant', content: m.content.slice(0, MAX_LEN) }))
  if (!history.length || history[history.length - 1].role !== 'user') return Response.json({ error: 'bad_request' }, { status: 400 })
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10)
  const msgs: Msg[] = [{ role: 'system', content: SYSTEM(String(body.context ?? '').slice(0, MAX_CTX), !!tavily, today) }, ...history]

  const stream = new ReadableStream({
    async start(ctrl) {
      const sources: { title: string; url: string }[] = []
      try {
        for (let round = 0; round < MAX_ROUNDS; round++) {
          const r = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
            body: JSON.stringify({ model: MODEL, messages: msgs, tools: tools(!!tavily), stream: true, temperature: 0.6, max_tokens: 900 }),
          })
          if (!r.ok || !r.body) { ctrl.enqueue(sse({ t: 'error', v: r.status === 401 ? 'AI 服务密钥无效' : r.status === 402 ? 'AI 服务余额不足' : `AI 服务暂不可用（${r.status}）` })); break }
          const reader = r.body.getReader(), dec = new TextDecoder()
          let buf = '', content = '', finish = ''
          const calls: ToolCall[] = []
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            buf += dec.decode(value, { stream: true })
            const lines = buf.split('\n'); buf = lines.pop() ?? ''
            for (const line of lines) {
              if (!line.startsWith('data:')) continue
              const data = line.slice(5).trim()
              if (!data || data === '[DONE]') continue
              const ch = JSON.parse(data).choices?.[0]
              if (!ch) continue
              const d = ch.delta ?? {}
              if (d.content) { content += d.content; ctrl.enqueue(sse({ t: 'delta', v: d.content })) }
              for (const tc of d.tool_calls ?? []) {
                const c = calls[tc.index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } }
                if (tc.id) c.id = tc.id
                if (tc.function?.name) c.function.name += tc.function.name
                if (tc.function?.arguments) c.function.arguments += tc.function.arguments
              }
              if (ch.finish_reason) finish = ch.finish_reason
            }
          }
          if (finish !== 'tool_calls' || !calls.length) break
          msgs.push({ role: 'assistant', content: content || null, tool_calls: calls })
          for (const c of calls) {
            let args: Record<string, string> = {}
            try { args = JSON.parse(c.function.arguments || '{}') } catch { /* ignore */ }
            let result: unknown
            if (c.function.name === 'get_weather') { ctrl.enqueue(sse({ t: 'status', v: `正在查询${args.city ?? ''}天气…` })); result = await getWeather(args as never) }
            else if (c.function.name === 'web_search' && tavily) {
              ctrl.enqueue(sse({ t: 'status', v: `正在联网搜索：${args.query ?? ''}` }))
              const res = await webSearch(String(args.query ?? ''), tavily) as { results?: { title: string; url: string }[] }
              res.results?.forEach(x => { if (!sources.some(s => s.url === x.url)) sources.push({ title: x.title, url: x.url }) })
              result = res
            } else result = { error: '工具不可用' }
            msgs.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(result).slice(0, 6000) })
          }
        }
        if (sources.length) ctrl.enqueue(sse({ t: 'sources', v: sources.slice(0, 5) }))
        ctrl.enqueue(sse({ t: 'done' }))
      } catch {
        ctrl.enqueue(sse({ t: 'error', v: '网络异常，请稍后再试' }))
      } finally { ctrl.close() }
    },
  })
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' } })
}
