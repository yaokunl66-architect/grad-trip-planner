import { useMemo, useState } from 'react'
import { Target, Users, Puzzle, Rocket, TrendingUp, Coins, BarChart3, Frown, RefreshCw } from 'lucide-react'
import type { State } from '../types'
import { Card, H2, Badge } from './ui'
import { funnel } from '../utils/progress'
import { readEvents, clearEvents } from '../utils/track'

const NAV = [['opp', '机会'], ['user', '用户'], ['pain', '痛点'], ['metric', '指标'], ['biz', '商业'], ['road', '规划']]

const ROLES = [
  ['团长', 'amber', '班长 / 宿舍长，承担 80% 沟通成本', '少沟通、快拍板、不背锅'],
  ['积极成员', 'cyan', '想去、有明确偏好', '自己的意见被看见'],
  ['犹豫成员', 'rose', '预算紧或档期不定', '不尴尬地说「钱不够 / 那几天不行」'],
  ['垫付者', 'green', '帮大家先付房费车费', '钱完整拿回来，不用开口催'],
] as const

const PAINS = [
  ['收集意向', '挨个问时间预算，预算不好意思说', '成员自助填写；预算只进区间图，不单独曝光', '●●●'],
  ['对齐决策', '目的地争论几十条，团长拍板被埋怨', '热力图 + 预算交集 + 投票 + 可解释推荐', '●●●'],
  ['定案', '「就这么定了」之后有人反悔', '团长定案 + 成员逐一确认 + 一键提醒未确认者', '●●○'],
  ['排行程', '一人在备忘录里排，费用心里没数', '模板生成、可编辑、人均自动汇总', '●●○'],
  ['途中记账', '只有部分人参加的消费不好分', '记账可选部分成员分摊', '●●●'],
  ['回来结算', '两两互转几十笔、催款尴尬', '最少转账清单 + 复制文案 + 标记已转', '●●●'],
]

const TREE = [
  ['新建团数', '获客', '团长自发 + 校园渠道'],
  ['× 邀请成功率', '激活', '≥3 人加入的团占比，目标 ≥ 60%'],
  ['× 对齐完成率', '参与', '投票完成率 ≥ 70% 的团占比'],
  ['× 定案率', '转化', '目标 ≥ 40%，定案时长中位数 ≤ 3 天'],
  ['× 确认率', '交付', '确认人数 / 团人数，目标 ≥ 80%'],
]

const EVENT_LABEL: Record<string, string> = {
  share_link_open: '打开分享链接', member_join: '成员加入', invite_copy: '复制邀请', share_link_copy: '复制链接',
  vote: '投票', trip_lock: '定案', trip_unlock: '解除定案', rsvp: '确认参加', reminder_copy: '复制提醒',
  item_add: '新增行程项', item_delete: '删除行程项', expense_add: '记账', expense_delete: '删除账单',
  settle_copy: '复制结算', transfer_mark: '标记已转', transfer_undo: '撤销转账', trip_create: '新建团', demo_reset: '重置演示',
}

export default function About({ s }: { s: State }) {
  const f = funnel(s)
  const [tick, setTick] = useState(0)
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    readEvents().forEach(e => { c[e.name] = (c[e.name] ?? 0) + 1 })
    return Object.entries(c).sort((a, b) => b[1] - a[1])
  }, [tick])
  const pct = (v: number) => `${Math.round(v * 100)}%`

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-cyan-500 to-pink-400 !text-white !ring-0">
        <div className="text-xs opacity-80">产品定位</div>
        <h2 className="mt-1 text-xl font-bold">让 6–15 人的毕业旅行，从「群里吵三天」变成「10 分钟定下来」，回来后账一笔算清</h2>
        <p className="mt-2 text-sm opacity-90">不是又一个行程 App，而是一个<b>多人决策 + 多人记账</b>的协作工具：最难的不是「去哪玩」，而是「这么多人怎么达成一致」。</p>
      </Card>

      <nav className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {NAV.map(([id, l]) => <a key={id} href={`#${id}`} onClick={e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:text-cyan-600">{l}</a>)}
      </nav>

      <Card><div id="opp" className="scroll-mt-28" />
        <H2 icon={<TrendingUp size={18} />} title="业务机会" sub="自上而下估算，带「*」为待验证假设" />
        <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          {[['1200万+', '年度高校毕业生', '2025 届 1222 万'], ['≈48万', '毕业旅行团/年*', '40% 意愿 × 60% 成团 ÷ 6 人'], ['¥1.4万', '单团 GMV*', '8 人 × 人均 ¥1800'], ['≈140亿', '年度 GMV 池*', '住宿 / 门票 / 交通 / 餐饮']].map(([v, k, d]) => (
            <div key={k} className="rounded-xl bg-cyan-50 p-3"><div className="text-lg font-bold text-cyan-700">{v}</div><div className="text-xs font-medium text-slate-600">{k}</div><div className="mt-0.5 text-[10px] text-slate-400">{d}</div></div>
          ))}
        </div>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li><b>决策前置 = 订单分发权</b>：学生在微信群里决策完才去 OTA 下单，占据「决策环节」就占据了下单入口。</li>
          <li><b>供给天然匹配</b>：住宿、门票、餐饮团购、打车都是本地生活平台已有的供给。</li>
          <li><b>天然裂变</b>：1 个团长带来 5–10 个同学，获客成本被摊薄。</li>
          <li><b>季节性风险</b>：毕业季只是冷启动楔子，内核抽象为「多人出游」，延展到班级聚会、社团团建、周末游。</li>
        </ul>
      </Card>

      <Card><div id="user" className="scroll-mt-28" />
        <H2 icon={<Users size={18} />} title="用户角色" sub="团长是发起者，成员是网络效应：让团长省力，让成员零成本参与" />
        <div className="grid gap-2 sm:grid-cols-2">
          {ROLES.map(([r, tone, who, want]) => (
            <div key={r} className="rounded-xl bg-slate-50 p-3 text-sm"><Badge tone={tone}>{r}</Badge><div className="mt-1.5 text-slate-500">{who}</div><div className="mt-0.5 text-slate-700">诉求：{want}</div></div>
          ))}
        </div>
      </Card>

      <Card><div id="pain" className="scroll-mt-28" />
        <H2 icon={<Frown size={18} />} title="用户旅程：痛点 → 解法" sub="按旅程阶段拆解，●●● 为最高痛点强度" />
        <div className="space-y-2">
          {PAINS.map(([stage, pain, fix, lv]) => (
            <div key={stage} className="grid gap-1 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-[5.5rem_1fr_1fr] sm:items-center sm:gap-3">
              <div className="flex items-center gap-2 font-semibold text-slate-700">{stage}<span className="text-[10px] tracking-tighter text-rose-400">{lv}</span></div>
              <div className="text-rose-500">😩 {pain}</div><div className="text-slate-700">✅ {fix}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800"><b>待验证假设：</b>H1 团长愿意用工具替代群接龙（10 人访谈，≥7 人愿意再用）· H2 邀请→填写转化 ≥50% · H3 可解释推荐使定案时长缩短 ≥20%（A/B）· H4 ≥40% 的团出行后回访结算页</div>
      </Card>

      <Card><div id="metric" className="scroll-mt-28" />
        <H2 icon={<Target size={18} />} title="指标体系" sub="北极星指标：成行团数（周）= 已定案且 ≥3 人确认参加的团" />
        <p className="text-sm text-slate-600">选它而不是注册数或建团数：<b>只有成行才代表用户价值真正交付</b>，也才会产生住宿、门票、交通订单。</p>
        <div className="mt-3 space-y-1.5">
          {TREE.map(([k, lv, d], i) => (
            <div key={k} className="flex items-center gap-2 text-sm" style={{ paddingLeft: i ? 12 : 0 }}>
              <span className="w-24 shrink-0 font-semibold text-slate-700">{k}</span><Badge tone="slate">{lv}</Badge><span className="min-w-0 text-xs text-slate-500">{d}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-400">护栏：定案后退出率 · 账单删除率 · 移动端首屏 P75 ≤ 2s</p>

        <div className="mt-4 rounded-xl ring-1 ring-cyan-200">
          <div className="flex items-center gap-1.5 rounded-t-xl bg-cyan-50 px-3 py-2 text-sm font-semibold text-cyan-800"><BarChart3 size={15} />实时：当前这个团的漏斗</div>
          <div className="grid grid-cols-2 gap-2 p-3 text-center text-sm sm:grid-cols-5">
            {[['成员数', `${f.members}`, f.members >= 3], ['投票完成率', pct(f.voteRate), f.voteRate >= 0.7], ['定案', f.locked ? '是' : '否', f.locked], ['确认率', pct(f.confirmRate), f.confirmRate >= 0.8], ['计入北极星', f.isTripMade ? '✓ 成行' : '未成行', f.isTripMade]].map(([k, v, ok]) => (
              <div key={k as string} className={`rounded-lg p-2 ${ok ? 'bg-emerald-50' : 'bg-amber-50'}`}><div className={`font-bold ${ok ? 'text-emerald-700' : 'text-amber-700'}`}>{v}</div><div className="text-[11px] text-slate-500">{k}</div></div>
            ))}
          </div>
        </div>

        <div className="mt-3 rounded-xl ring-1 ring-slate-200">
          <div className="flex items-center justify-between rounded-t-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
            <span className="flex items-center gap-1.5"><BarChart3 size={15} />实时：本机埋点事件</span>
            <span className="flex gap-2 text-xs font-normal">
              <button className="flex items-center gap-1 text-cyan-600" onClick={() => setTick(t => t + 1)}><RefreshCw size={12} />刷新</button>
              <button className="text-slate-400" onClick={() => { clearEvents(); setTick(t => t + 1) }}>清空</button>
            </span>
          </div>
          {counts.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 p-3 text-xs sm:grid-cols-3">
              {counts.map(([k, v]) => <div key={k} className="flex justify-between gap-2"><span className="truncate text-slate-600">{EVENT_LABEL[k] ?? k} <code className="text-[10px] text-slate-400">{k}</code></span><b className="tabular-nums text-slate-700">{v}</b></div>)}
            </div>
          ) : <p className="p-3 text-xs text-slate-400">还没有事件。去其他页面投票、记账、复制邀请后回来刷新，即可看到埋点计数（上线后替换为真实上报）。</p>}
        </div>
      </Card>

      <Card><div id="biz" className="scroll-mt-28" />
        <H2 icon={<Coins size={18} />} title="商业模式" sub="先做决策工具，再承接交易" />
        <div className="space-y-2 text-sm">
          {[['交易佣金（核心）', '行程中的住宿、门票、包车、餐饮团购按团一键预订，佣金 5–10%', 'V2'], ['毕业团专属套餐', '与目的地商家谈「8 人毕业团」专属价', 'V2'], ['校园合作', '学生会 / 毕业季活动的官方组团工具', 'V2.x'], ['增值服务', '旅行纪念册、合照冲印', 'V3']].map(([k, d, v]) => (
            <div key={k} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3"><Badge tone="amber">{v}</Badge><div><b className="text-slate-700">{k}</b><div className="text-slate-500">{d}</div></div></div>
          ))}
        </div>
        <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800"><b>单团经济模型（假设）：</b>¥14,400 GMV × 40% 平台内预订 × 8% 佣金 ≈ <b>¥460 / 成行团</b>；获客主要依赖团长自然裂变，边际获客成本低。资金不经手，只生成结算清单，规避支付合规风险。</p>
      </Card>

      <Card><div id="road" className="scroll-mt-28" />
        <H2 icon={<Rocket size={18} />} title="版本规划" />
        <ol className="space-y-2 text-sm">
          {[['MVP', '组队 → 对齐 → 行程 → 结算全流程；可解释推荐；最少转账', true], ['v1.1', '分享链接跨设备加入；团长进度与待办；定案 + 确认参加；一键提醒；标记已转；埋点与指标看板', true], ['v1.2', '云端存储与实时同步；微信小程序；消息提醒', false], ['v2.0', '行程内一键预订；毕业团套餐；按出发城市估算大交通', false], ['v2.x', '周末游 / 班级聚会 / 团建场景；同校拼团广场', false]].map(([v, t, ok]) => (
            <li key={v as string} className="flex gap-2"><Badge tone={ok ? 'green' : 'slate'}>{v}{ok ? ' ✓' : ''}</Badge><span className="text-slate-600">{t}</span></li>
          ))}
        </ol>
      </Card>

      <Card>
        <H2 icon={<Puzzle size={18} />} title="关键设计取舍" />
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li><b>推荐可解释</b>：展示「几人投票 / 谁预算偏紧 / 谁档期冲突」，把团长从「拍板背锅」变成「按数据决策」。</li>
          <li><b>找「最多人能去」而非「全员都能去」</b>：100% 对齐不现实，工具给最优解并点名缺席者，方便私下沟通。</li>
          <li><b>定案与确认分离</b>：团长定方向，成员逐一表态，把「口头答应」变成可追踪的承诺，降低临时鸽子。</li>
          <li><b>免登录、链接即团</b>：一次性场景下注册门槛会直接劝退参与者；当前用链接携带数据，v1.2 再接云端实时同步。</li>
        </ul>
        <p className="mt-3 text-xs text-slate-400">完整 PRD 见代码仓库 docs/PRD.md</p>
      </Card>
    </div>
  )
}
