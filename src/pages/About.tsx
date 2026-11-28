import { useMemo, useState } from 'react'
import { Target, Users, TrendingUp, Coins, BarChart3, Search, Route, Rocket, RefreshCw, Layers } from 'lucide-react'
import { useApp } from '../store'
import { Card, CardHead, Badge, PageHead, cx } from '../components/ui'
import { funnel } from '../utils/progress'
import { readEvents, clearEvents } from '../utils/track'

const EVIDENCE = [
  ['65% / 61% / 55%', '团游失败的前三大原因：档期冲突、预算分歧、有人不表态', 'Under30Experiences 调研', 'https://under30experiences.com/the-social-travel-gap'],
  ['75%', '受访者表示规划一次一周团游要 10 小时以上', 'Klook 调研（10 市场 2725 人）', 'https://plus.inquirer.net/news/why-3-in-4-travel-plans-go-pfft/'],
  ['72%', '组织者认为「团能成行全靠我」，规划是最不被感谢的任务', '同上（菲律宾样本）', 'https://plus.inquirer.net/news/why-3-in-4-travel-plans-go-pfft/'],
  ['3 + 1', '常见组合：投票 App + 行程 App + 记账 App + 聊天群', 'TripIt / 行业评测', 'https://www.tripit.com/web/blog/travel-tips/best-group-travel-planning-app'],
]
const COMPETE = [
  ['Troupe', '投票、RSVP', '不做行程与记账'], ['Wanderlog', '共编行程 + 地图', '没有投票，学生预算视角弱'],
  ['Splitwise', '记账、简化债务', '只覆盖出行后'], ['OTA', '比价、预订、天气', '面向个人，不解决多人决策'], ['微信群', '人都在、零门槛', '信息淹没、没有计算'],
]
const PATH = [
  ['团长', ['建团', '邀请到群', '盯进度 / 提醒', '看推荐 → 定案', '分配准备任务', '出行记账', '发结算清单']],
  ['成员', ['点开链接', '选身份 / 加入', '填预算与档期', '看详情 → 投票', '确认参加', '认领任务', '转账点「已转」']],
] as const
const NEEDS = [
  ['P0 能成团', '谁去、哪天有空、钱够不够', '加入流程、档期热力图、预算交集、确认参加'],
  ['P0 能拍板', '去哪、为什么', '对比投票、可解释推荐、取舍提示'],
  ['P1 心里有数', '花多少、怎么去、天气、近况', '按出发城市的人均拆解、交通比价、分房方案、实时 + 同期天气、出行贴士'],
  ['P1 花得值', '预算有限，钱该花在哪', '预算拼图：分档路线、逐格换档、按类调预算、性价比建议'],
  ['P1 不乱', '每天去哪、谁负责什么', '按天时间轴 + 路线图 + 段间交通、行前分工与智能建议'],
  ['P0 不伤感情', '账算清、钱拿回', '部分分摊、最少转账、标记已转、我的待结'],
]
const EVENT_LABEL: Record<string, string> = {
  share_link_open: '打开分享链接', member_join: '成员加入', invite_copy: '复制邀请', share_link_copy: '复制链接', vote: '投票', trip_lock: '定案', trip_unlock: '解除定案',
  rsvp: '确认参加', reminder_copy: '复制提醒', item_add: '新增行程', item_edit: '编辑行程', item_delete: '删除行程', expense_add: '记账', expense_delete: '删账',
  settle_copy: '复制结算', transfer_mark: '标记已转', transfer_undo: '撤销转账', trip_create: '新建团', demo_reset: '重置演示', task_add: '新增任务', task_claim: '认领任务', task_done: '完成任务',
}

export default function About() {
  const { s } = useApp()
  const f = funnel(s)
  const [tick, setTick] = useState(0)
  const counts = useMemo(() => { const c: Record<string, number> = {}; readEvents().forEach(e => { c[e.name] = (c[e.name] ?? 0) + 1 }); return Object.entries(c).sort((a, b) => b[1] - a[1]) }, [tick])
  const pct = (v: number) => `${Math.round(v * 100)}%`

  return (
    <div className="space-y-5">
      <PageHead title="关于产品" sub="给评审：从用户研究到指标与商业化的完整思考。完整文档见仓库 docs/PRD.md、docs/UX.md" />

      <Card className="border-0 bg-gradient-to-br from-brand-700 to-brand-500 text-white">
        <div className="text-[12px] font-medium text-white/70">产品定位</div>
        <h2 className="mt-1 text-xl font-semibold leading-snug sm:text-2xl">让 6–15 人的毕业旅行，从「群里吵三天」变成「10 分钟定下来」，回来后账一笔算清。</h2>
        <p className="mt-2 text-sm text-white/85">一站式覆盖「组队 → 决策 → 行程 → AA」，以微信群链接为分发入口；先做决策工具，再承接交易。</p>
      </Card>

      <Card>
        <CardHead icon={<Search size={18} />} title="桌面研究：痛点证据" sub="二手数据，上线前需以 10 人团长访谈 + 200 份问卷校准" />
        <div className="grid gap-3 sm:grid-cols-2">
          {EVIDENCE.map(([n, t, src, url]) => (
            <a key={t} href={url} target="_blank" rel="noreferrer" className="rounded-xl border border-line p-4 transition hover:border-brand-200">
              <div className="num text-2xl font-semibold text-brand-700">{n}</div><div className="mt-1 text-[13px] text-slate-700">{t}</div><div className="mt-1.5 text-[11px] text-muted">来源：{src} ↗</div>
            </a>
          ))}
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] text-[13px]">
            <thead><tr className="text-left text-[12px] text-muted"><th className="pb-2 font-medium">替代方案</th><th className="pb-2 font-medium">擅长</th><th className="pb-2 font-medium">短板（我们的机会）</th></tr></thead>
            <tbody className="divide-y divide-line">{COMPETE.map(([a, b, c]) => <tr key={a}><td className="py-2 font-medium text-ink">{a}</td><td className="py-2 text-slate-600">{b}</td><td className="py-2 text-slate-600">{c}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHead icon={<Layers size={18} />} title="需求分层" sub="先保证能成行，再让人心里有数" />
          <ul className="space-y-2.5">{NEEDS.map(([p, q, a]) => <li key={p} className="rounded-xl bg-slate-50 p-3 text-[13px]"><div className="flex items-center gap-2"><Badge tone={p.startsWith('P0') ? 'rose' : 'amber'}>{p}</Badge><span className="text-slate-700">{q}</span></div><div className="mt-1.5 text-slate-600">→ {a}</div></li>)}</ul>
        </Card>
        <Card>
          <CardHead icon={<Route size={18} />} title="用户路径" sub="首页即待办：任何身份打开都知道下一步做什么" />
          <div className="space-y-4">
            {PATH.map(([who, stepsList]) => (
              <div key={who}>
                <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink"><Users size={15} className="text-brand-600" />{who}</div>
                <ol className="flex flex-wrap items-center gap-1.5">{stepsList.map((x, i) => <li key={x} className="flex items-center gap-1.5 text-[12px]"><span className="rounded-lg bg-brand-50 px-2 py-1 text-brand-800">{x}</span>{i < stepsList.length - 1 && <span className="text-slate-300">→</span>}</li>)}</ol>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHead icon={<Target size={18} />} title="指标体系" sub="北极星：成行团数（周）= 已定案且 ≥ 3 人确认参加的团" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <div className="rounded-xl bg-slate-50 p-4 font-mono text-[12px] leading-6 text-slate-700">
              成行团数<br />= 新建团数<br />&nbsp;&nbsp;× 邀请成功率 <span className="text-muted">（≥3 人加入，目标 60%）</span><br />&nbsp;&nbsp;× 对齐完成率 <span className="text-muted">（投票率 ≥70%）</span><br />&nbsp;&nbsp;× 定案率 <span className="text-muted">（目标 40%，中位 ≤3 天）</span><br />&nbsp;&nbsp;× 确认率 <span className="text-muted">（目标 80%）</span>
            </div>
            <p className="mt-2 text-[12px] text-muted">护栏：定案后退出率 · 账单删除率 · 移动端首屏 P75 ≤ 2s。商业前置指标：详情页交通 / 住宿外链点击率。</p>
          </div>
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><BarChart3 size={15} className="text-brand-600" />实时：当前这个团</div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[['成员', String(f.members), f.members >= 3], ['投票率', pct(f.voteRate), f.voteRate >= 0.7], ['定案', f.locked ? '是' : '否', f.locked], ['确认率', pct(f.confirmRate), f.confirmRate >= 0.8], ['准备完成', pct(f.taskRate), f.taskRate >= 1], ['计入北极星', f.isTripMade ? '成行' : '未成行', f.isTripMade]].map(([k, v, ok]) => (
                <div key={k as string} className={cx('rounded-xl p-2.5', ok ? 'bg-emerald-50' : 'bg-amber-50')}><div className={cx('num font-semibold', ok ? 'text-emerald-700' : 'text-amber-700')}>{v}</div><div className="text-[11px] text-muted">{k}</div></div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between text-[13px] font-semibold text-ink"><span className="flex items-center gap-1.5"><BarChart3 size={15} className="text-brand-600" />实时：本机埋点</span><span className="flex gap-3 text-[12px] font-normal"><button className="inline-flex items-center gap-1 text-brand-700" onClick={() => setTick(t => t + 1)}><RefreshCw size={12} />刷新</button><button className="text-muted" onClick={() => { clearEvents(); setTick(t => t + 1) }}>清空</button></span></div>
            {counts.length ? <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[12px]">{counts.slice(0, 12).map(([k, v]) => <div key={k} className="flex justify-between gap-2"><span className="truncate text-slate-600">{EVENT_LABEL[k] ?? k}</span><b className="num text-ink">{v}</b></div>)}</div>
              : <p className="mt-2 text-[12px] text-muted">去投票、记账、复制邀请后回来刷新，即可看到计数（上线后替换为真实上报）。</p>}
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHead icon={<TrendingUp size={18} />} title="业务机会" sub="自上而下估算，* 为待验证假设" />
          <div className="grid grid-cols-2 gap-2.5">
            {[['1200 万+', '年度高校毕业生'], ['≈48 万*', '毕业旅行团 / 年'], ['¥1.4 万*', '单团 GMV（8 人）'], ['≈140 亿*', '年度 GMV 池']].map(([v, k]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><div className="num text-lg font-semibold text-ink">{v}</div><div className="text-[12px] text-muted">{k}</div></div>)}
          </div>
          <p className="mt-3 text-[13px] text-slate-600">谁占据「决策环节」，谁就拿到订单分发权：住宿、门票、餐饮团购正是本地生活平台已有的供给。</p>
        </Card>
        <Card>
          <CardHead icon={<Coins size={18} />} title="商业模式" sub="先做决策工具，再承接交易；资金不经手" />
          <ul className="space-y-2 text-[13px]">
            {[['V2', '交易佣金', '详情页「交通比价 / 住宿方案」直连预订，按团下单，佣金 5–10%'], ['V2', '毕业团套餐', '与目的地商家谈 8 人团专属价'], ['V2.x', '校园合作', '学生会 / 毕业季活动官方组团工具'], ['V3', '增值服务', '旅行纪念册、合照冲印']].map(([v, k, d]) => <li key={k} className="flex gap-2.5"><Badge tone="amber">{v}</Badge><div><b className="text-ink">{k}</b><span className="text-slate-600"> · {d}</span></div></li>)}
          </ul>
          <p className="mt-3 rounded-xl border border-line bg-slate-50 p-3 text-[12px] text-slate-700">单团模型（假设）：¥14,400 × 40% 平台内预订 × 8% ≈ <b>¥460 / 成行团</b></p>
        </Card>
      </div>

      <Card>
        <CardHead icon={<Rocket size={18} />} title="已实现 & 路线图" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[['已上线', ['链接即团、身份落地页', '首页待办 + 成团进度 + 团动态', '可解释推荐 + 取舍提示', '目的地详情：花费拆解 / 比价 / 分房 / 实时天气 / 贴士', '预算拼图：5 条分档经典路线、四档选项、按类调预算、省钱 / 加钱建议',
            '按天时间轴 + 甘特图 + 真实地图（当天 / 全程路线）+ 高德导航',
            '数据看板：预算 vs 实际、累计走势、占比、每人账目',
            '公共资金池：预存、池付、预测追加 / 退款、多退少补',
            '资金追溯：流向桑基图、代管分布、滚动余额对账单、单笔资金链、我的钱去哪了、只作废不删除、CSV 导出',
            'AI 小助手：DeepSeek + 实时天气工具 + 可选联网搜索', '行前分工 + 智能建议', '账本：部分分摊 / 最少转账 / 已转核销']],
            ['v1.2 实时协作', ['云端存储与实时同步', '微信小程序 + 订阅消息提醒', '多段空闲日期']], ['v2.0 商业化', ['交通 / 住宿接入 OTA 实时报价与预订', '毕业团套餐', '学生优惠自动识别']], ['v2.x 全年化', ['周末游 / 班级聚会 / 团建', '同校拼团广场', '旅行纪念册']]].map(([t, xs]) => (
            <div key={t as string} className="rounded-xl border border-line p-4"><div className="text-[13px] font-semibold text-ink">{t}</div><ul className="mt-2 space-y-1 text-[12px] text-slate-600">{(xs as string[]).map(x => <li key={x}>· {x}</li>)}</ul></div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-muted">数据说明：天气来自 Open-Meteo 实时接口；交通与住宿价格为估算 Provider（接口与真实报价一致，可直接替换）；目的地图片来自 Wikimedia Commons，署名见各封面。</p>
      </Card>
    </div>
  )
}
