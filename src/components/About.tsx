import { Target, Frown, Puzzle, Rocket, Users } from 'lucide-react'
import { Card, H2, Badge } from './ui'

const PAINS = [
  { pain: '人多难凑：拉群接龙、来回问"你哪天有空"', fn: '组队 + 邀请文案一键复制，成员自助填写预算 / 时间 / 意向', tab: '组队' },
  { pain: '时间难凑：每人档期不同，靠肉眼对齐', fn: '日历热力图 + 自动找出"全员到齐最多"的连续档期', tab: '意向对齐' },
  { pain: '预算不一：有人想穷游、有人想舒适，不好意思开口', fn: '预算区间可视化，算出覆盖最多人的共同区间，标出需单独沟通的人', tab: '意向对齐' },
  { pain: '众口难调：目的地争论不休，最后团长拍板被埋怨', fn: '投票 + 加权推荐（得票 × 预算匹配 × 时间可行），给出可解释的推荐理由', tab: '意向对齐' },
  { pain: '行程靠一人整理，信息散落在聊天记录里', fn: '热门目的地模板一键生成按天行程，可编辑，人均费用自动汇总', tab: '行程' },
  { pain: '费用算不清：谁垫了钱、谁没去酒吧，事后互转一团乱', fn: '支持部分成员分摊的记账 + 最少转账结算，一键复制结算文案', tab: '费用' },
]
const ROADMAP = [
  ['V1.1', '小程序 / H5 分享卡片，微信内一键加入；成员实时同步（云端数据）'],
  ['V1.2', '多日期段与"尽量可行"日期；投票截止与团长确认流程；待办分工（订票 / 订房）'],
  ['V2.0', '接入机酒价格与学生优惠，按出发城市估算大交通；AA 收款与微信转账链接'],
  ['V2.x', '旅行回忆：照片墙 + 毕业纪念册生成；同校拼团广场，解决"凑不齐人"'],
]

export default function About() {
  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-cyan-500 to-pink-400 !text-white !ring-0">
        <h2 className="text-xl font-bold">一句话：让毕业旅行从"群里吵三天"变成"10 分钟定下来"</h2>
        <p className="mt-2 text-sm opacity-90">核心链路：组队 → 意向对齐 → 统一行程 → 分摊费用，对应毕业旅行「出发前 – 途中 – 回来后」的全流程。</p>
      </Card>
      <Card>
        <H2 icon={<Users size={18} />} title="目标用户" />
        <ul className="space-y-1.5 text-sm text-slate-600">
          <li><Badge tone="amber">组织者</Badge> 班长 / 宿舍长 / 热心同学：承担 80% 沟通成本，最需要工具"替他说话"。</li>
          <li><Badge>参与者</Badge> 6–15 人的同学：想去但有预算、档期顾虑，不好意思在群里反复表达。</li>
          <li className="text-slate-400">场景特点：一次性、强社交、学生预算敏感、决策靠共识而非个人。</li>
        </ul>
      </Card>
      <Card>
        <H2 icon={<Frown size={18} />} title="痛点 → 功能映射" sub="每个功能都对应一个真实的「群聊翻车」时刻" />
        <div className="space-y-2">
          {PAINS.map(p => (
            <div key={p.pain} className="grid gap-1 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-3">
              <div className="text-rose-500">😩 {p.pain}</div><div className="text-slate-700">✅ {p.fn}</div><div><Badge>{p.tab}</Badge></div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <H2 icon={<Target size={18} />} title="关键设计取舍" />
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li><b>推荐可解释</b>：不只给结论，展示"几人投票 / 谁预算偏紧 / 谁档期冲突"，降低团长拍板的社交压力。</li>
          <li><b>找"最多人能去"而非"全员都能去"</b>：现实中很难 100% 对齐，工具给出最优解并点名缺席者，方便单独沟通。</li>
          <li><b>结算最少转账</b>：8 人 6 笔账若两两结算最多需要几十次转账，压缩到 ≤ 7 笔。</li>
          <li><b>免登录、单链接</b>：毕业旅行是一次性需求，注册门槛会直接劝退参与者。</li>
        </ul>
      </Card>
      <Card>
        <H2 icon={<Puzzle size={18} />} title="成功指标（假设）" />
        <div className="grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
          {[['成团率', '创建→出行'], ['对齐时长', '建团→定目的地'], ['邀请转化', '邀请→填写意向'], ['结算完成率', '记账→结清']].map(([a, b]) => (
            <div key={a} className="rounded-xl bg-cyan-50 p-3"><div className="font-bold text-cyan-700">{a}</div><div className="text-xs text-slate-500">{b}</div></div>
          ))}
        </div>
      </Card>
      <Card>
        <H2 icon={<Rocket size={18} />} title="Roadmap" />
        <ol className="space-y-2 text-sm">
          {ROADMAP.map(([v, t]) => <li key={v} className="flex gap-2"><Badge tone="amber">{v}</Badge><span className="text-slate-600">{t}</span></li>)}
        </ol>
        <p className="mt-3 text-xs text-slate-400">当前为 MVP 演示：纯前端，数据存于本机浏览器；可用顶部「当前身份」切换器在一台设备上模拟多人协作。</p>
      </Card>
    </div>
  )
}
