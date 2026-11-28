import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Sparkles, X, Send, Square, Trash2, Globe, CloudSun, Loader2, KeyRound } from 'lucide-react'
import { useApp } from '../store'
import { cx } from './ui'
import { dest } from '../data/destinations'
import { aiContext } from '../utils/aiContext'
import { track } from '../utils/track'

type Msg = { role: 'user' | 'assistant'; content: string; status?: string; sources?: { title: string; url: string }[]; error?: string }
const KEY = 'gtp-chat-v1'
const load = (): Msg[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

/** 极简 Markdown：粗体、列表、链接、换行；全部转成 React 元素，不注入 HTML */
function Md({ text }: { text: string }) {
  const inline = (s: string, k: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)）]+)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <b key={k + i} className="font-semibold text-ink">{p.slice(2, -2)}</b>
      : /^https?:\/\//.test(p) ? <a key={k + i} href={p} target="_blank" rel="noreferrer" className="break-all text-brand-700 underline">{p.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}</a> : p)
  const blocks: ReactNode[] = []
  let list: ReactNode[] = []
  const flush = () => { if (list.length) { blocks.push(<ul key={'u' + blocks.length} className="my-1 space-y-1 pl-4">{list}</ul>); list = [] } }
  text.split('\n').forEach((line, i) => {
    const m = line.match(/^\s*(?:[-*•]|\d+[.、)])\s+(.*)/)
    if (m) { list.push(<li key={i} className="list-disc">{inline(m[1], 'l' + i)}</li>); return }
    flush()
    const h = line.match(/^#{1,4}\s+(.*)/)
    if (h) blocks.push(<div key={i} className="mt-2 font-semibold text-ink">{inline(h[1], 'h' + i)}</div>)
    else if (line.trim()) blocks.push(<p key={i} className="my-1">{inline(line, 'p' + i)}</p>)
  })
  flush()
  return <>{blocks}</>
}

export default function Assistant() {
  const { s } = useApp()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>(load)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [cfg, setCfg] = useState<{ configured: boolean; search: boolean } | null>(null)
  const abort = useRef<AbortController | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const d = dest(s.destId)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-30))) } catch { /* ignore */ } }, [msgs])
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }) }, [msgs, open])
  useEffect(() => {
    if (!open || cfg) return
    fetch('/api/chat').then(r => r.ok ? r.json() : Promise.reject()).then(setCfg).catch(() => setCfg({ configured: false, search: false }))
  }, [open, cfg])

  const reserve = d.pois.find(p => p.tip && /预约/.test(p.tip))
  const prompts = [
    `${d.name}出发那几天天气怎么样？要带什么？`,
    `我们的预算拼图怎么调能再省 ¥300/人？`,
    `资金池现在还够吗？要不要追加？`,
    reserve ? `${reserve.name}要怎么预约？` : `${d.name}有什么学生优惠？`,
  ]

  const send = async (text: string) => {
    const q = text.trim()
    if (!q || busy) return
    setInput('')
    const next: Msg[] = [...msgs, { role: 'user', content: q }, { role: 'assistant', content: '' }]
    setMsgs(next); setBusy(true); track('ai_ask')
    const ctrl = new AbortController(); abort.current = ctrl
    const patch = (fn: (m: Msg) => Msg) => setMsgs(cur => { const c = [...cur]; c[c.length - 1] = fn(c[c.length - 1]); return c })
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify({ context: aiContext(s), messages: next.slice(0, -1).filter(m => m.content).slice(-12).map(m => ({ role: m.role, content: m.content })) }) })
      if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); throw new Error(j.error === 'not_configured' ? 'not_configured' : `服务异常（${r.status}）`) }
      const reader = r.body.getReader(), dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const parts = buf.split('\n\n'); buf = parts.pop() ?? ''
        for (const p of parts) {
          if (!p.startsWith('data:')) continue
          const ev = JSON.parse(p.slice(5).trim()) as { t: string; v?: unknown }
          if (ev.t === 'delta') patch(m => ({ ...m, content: m.content + ev.v, status: undefined }))
          else if (ev.t === 'status') patch(m => ({ ...m, status: String(ev.v) }))
          else if (ev.t === 'sources') patch(m => ({ ...m, sources: ev.v as Msg['sources'] }))
          else if (ev.t === 'error') patch(m => ({ ...m, error: String(ev.v), status: undefined }))
        }
      }
    } catch (e) {
      const msg = (e as Error).name === 'AbortError' ? '' : (e as Error).message
      if (msg === 'not_configured') { setCfg({ configured: false, search: false }); setMsgs(cur => cur.slice(0, -1)) }
      else if (msg) patch(m => ({ ...m, error: msg }))
    } finally { setBusy(false); abort.current = null; patch(m => ({ ...m, status: undefined })) }
  }

  const panel = (
    <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch sm:p-4" role="dialog" aria-label="AI 小助手">
      <div className="anim-fade absolute inset-0 bg-slate-900/30 sm:bg-transparent" onClick={() => setOpen(false)} />
      <div className="anim-rise relative flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-white shadow-pop sm:h-auto sm:w-[420px] sm:rounded-3xl">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-sky-500 text-white"><Sparkles size={18} /></div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold text-ink">旅行小助手</div>
            <div className="flex items-center gap-2 text-[11px] text-muted">
              {cfg?.configured ? <><span className="inline-flex items-center gap-0.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />DeepSeek</span><span className="inline-flex items-center gap-0.5"><CloudSun size={11} />实时天气</span>{cfg.search ? <span className="inline-flex items-center gap-0.5 text-emerald-700"><Globe size={11} />已联网</span> : <span className="inline-flex items-center gap-0.5"><Globe size={11} />未开联网搜索</span>}</> : cfg ? '未配置' : '连接中…'}
            </div>
          </div>
          {msgs.length > 0 && <button aria-label="清空对话" title="清空对话" onClick={() => { abort.current?.abort(); setMsgs([]) }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink"><Trash2 size={16} /></button>}
          <button aria-label="关闭" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink"><X size={18} /></button>
        </div>

        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {cfg && !cfg.configured ? (
            <div className="rounded-2xl bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-900">
              <div className="mb-1 flex items-center gap-1.5 font-semibold"><KeyRound size={15} />AI 助手尚未启用</div>
              管理员需在 Vercel 项目的环境变量中设置 <code className="rounded bg-white px-1">DEEPSEEK_API_KEY</code>（可选 <code className="rounded bg-white px-1">TAVILY_API_KEY</code> 开启联网搜索）后重新部署。密钥只保存在服务端，不会出现在网页里。
            </div>
          ) : msgs.length === 0 ? (
            <div>
              <div className="rounded-2xl bg-slate-50 p-4 text-[13px] leading-relaxed text-slate-700">嗨！我了解你们这个团的目的地、日期、预算拼图和资金池，可以帮你查天气、调预算、排行程、算 AA。{cfg?.search ? '遇到开放时间、票价这类实时信息，我会联网查证并给出来源。' : ''}</div>
              <div className="mt-3 space-y-2">{prompts.map(p => <button key={p} onClick={() => send(p)} className="block w-full rounded-xl border border-line px-3 py-2.5 text-left text-[13px] text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/50">{p}</button>)}</div>
            </div>
          ) : msgs.map((m, i) => (
            <div key={i} className={cx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={cx('max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed', m.role === 'user' ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-slate-100 text-slate-700')}>
                {m.role === 'user' ? m.content : <>
                  {m.content ? <Md text={m.content} /> : !m.error && <span className="inline-flex items-center gap-1.5 text-muted"><Loader2 size={14} className="animate-spin" />{m.status ?? '思考中…'}</span>}
                  {m.content && m.status && <div className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-muted"><Loader2 size={12} className="animate-spin" />{m.status}</div>}
                  {m.sources && m.sources.length > 0 && <div className="mt-2 border-t border-slate-200 pt-2 text-[12px]"><div className="mb-1 text-muted">参考来源</div>{m.sources.map(x => <a key={x.url} href={x.url} target="_blank" rel="noreferrer" className="block truncate text-brand-700 hover:underline">↗ {x.title}</a>)}</div>}
                  {m.error && <div className="text-rose-600">{m.error}</div>}
                </>}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={e => { e.preventDefault(); send(input) }} className="border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-white p-1.5 focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-100">
            <textarea rows={1} value={input} disabled={cfg?.configured === false} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input) } }} placeholder={`问问${d.name}行程、预算、天气…`} className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-ink outline-none placeholder:text-slate-400 disabled:opacity-50" />
            {busy ? <button type="button" aria-label="停止" onClick={() => abort.current?.abort()} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-white"><Square size={14} /></button>
              : <button type="submit" aria-label="发送" disabled={!input.trim() || cfg?.configured === false} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white disabled:opacity-40"><Send size={16} /></button>}
          </div>
          <div className="mt-1.5 text-center text-[10.5px] text-muted">AI 生成内容仅供参考，价格与政策以官方为准</div>
        </form>
      </div>
    </div>
  )

  return (
    <>
      {!open && (
        <button onClick={() => { setOpen(true); track('ai_open') }} className="fixed bottom-[76px] right-4 z-40 flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-brand-600 to-sky-600 pl-3.5 pr-4 text-sm font-semibold text-white shadow-pop transition hover:brightness-110 lg:bottom-6 lg:right-6" aria-label="打开 AI 小助手">
          <Sparkles size={18} />问 AI
        </button>
      )}
      {open && createPortal(panel, document.body)}
    </>
  )
}
