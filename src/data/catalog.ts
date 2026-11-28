import type { Dest } from '../types'
import { DESTS } from './destinations'

/**
 * 选项库：每个目的地的「拼图块」。每块有档位、人均价格、口碑。
 * 口碑为示例数据（编辑评估），接入大众点评 / 美团口碑接口后替换 rating 字段即可。
 */
export type Cat = 'stay' | 'food' | 'sight' | 'night' | 'move'
export type Tier = 1 | 2 | 3 | 4
export interface Option { id: string; destId: string; cat: Cat; tier: Tier; name: string; price: number; rating: number; desc?: string; poiId?: string }

export const TIERS: Record<Tier, { name: string; short: string; cls: string; dot: string }> = {
  1: { name: '穷游', short: '低', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dot: 'bg-emerald-500' },
  2: { name: '舒适', short: '中', cls: 'bg-sky-50 text-sky-700 ring-sky-100', dot: 'bg-sky-500' },
  3: { name: '品质', short: '高', cls: 'bg-violet-50 text-violet-700 ring-violet-100', dot: 'bg-violet-500' },
  4: { name: '奢华', short: '奢', cls: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
}
export const CATS: Record<Cat, { name: string; color: string; unit: string }> = {
  stay: { name: '住宿', color: '#257de0', unit: '/人/晚' },
  food: { name: '餐饮', color: '#f47230', unit: '/人/餐' },
  sight: { name: '景点门票', color: '#00b894', unit: '/人' },
  night: { name: '夜生活', color: '#f2a600', unit: '/人' },
  move: { name: '市内交通', color: '#ee7fac', unit: '/人/天' },
}

type Row = [name: string, tier: Tier, price: number, rating: number, desc?: string, poiId?: string]
type Extra = [poiId: string, name: string, tier: Tier, price: number, rating: number, desc?: string]

const DATA: Record<string, { food: Row[]; night: Row[]; extras: Extra[] }> = {
  chengdu: {
    food: [['钵钵鸡 + 甜水面', 1, 25, 4.5, '本地人日常小吃'], ['冒菜 + 蹄花汤', 1, 35, 4.4, '实惠管饱'], ['苍蝇馆子老火锅', 2, 85, 4.7, '本地老店，排队但值', 'cd-hg'], ['家常川菜馆', 2, 70, 4.5, '回锅肉、麻婆豆腐'],
      ['人气江湖菜（需预约）', 3, 150, 4.6, '环境好，适合聚餐拍照', 'cd-tkl'], ['茶馆川菜宴', 3, 180, 4.5, '边听川剧边吃饭', 'cd-park'], ['米其林推荐川菜', 4, 480, 4.8, '精致川菜，适合毕业宴'], ['高端私房火锅', 4, 360, 4.6, '包间、鲜切牛肉']],
    night: [['太古里夜景散步', 1, 0, 4.4, '免费，拍照出片', 'cd-tkl'], ['玉林路小酒馆', 2, 70, 4.7, '民谣 + 精酿，毕业氛围拉满', 'cd-yl'], ['锦江夜游船', 2, 80, 4.3, '看九眼桥夜景'], ['蜀风雅韵川剧变脸', 3, 240, 4.6, '经典表演，前排更贵'], ['高空清吧', 4, 320, 4.5, '城市天际线 + 鸡尾酒']],
    extras: [['cd-panda', '熊猫基地 + 专业讲解', 2, 110, 4.8, '讲解员带看，收获翻倍'], ['cd-panda', '熊猫基地 + 志愿者体验', 4, 600, 4.7, '做一天饲养员（需提前申请）'], ['cd-djy', '都江堰包车一日（分摊）', 2, 150, 4.6, '7 座车按人分摊，更自由'], ['cd-djy', '都江堰 + 青城山精品小团', 3, 380, 4.7, '含车含导，一天两景'], ['cd-park', '人民公园 + 采耳体验', 2, 70, 4.5, '盖碗茶 + 采耳']],
  },
  chongqing: {
    food: [['小面 + 酸辣粉', 1, 20, 4.5, '重庆人的早餐'], ['串串香', 1, 45, 4.4, '按签计价'], ['洞子老火锅', 2, 90, 4.7, '防空洞里吃火锅', 'cq-hg'], ['江湖菜（辣子鸡、毛血旺）', 2, 75, 4.5],
      ['江景火锅（靠窗需预约）', 3, 160, 4.6, '边吃边看洪崖洞', 'cq-hyd'], ['渝菜私房菜', 3, 190, 4.5], ['五星酒店江景自助', 4, 420, 4.6, '两江交汇全景'], ['黑珍珠渝菜', 4, 520, 4.7]],
    night: [['洪崖洞夜景', 1, 0, 4.6, '免费，人多注意安全', 'cq-hyd'], ['南山一棵树观景台', 2, 60, 4.6, '城市全景', 'cq-ns'], ['两江夜游船', 2, 128, 4.5, '看两岸灯光'], ['长江索道夜场 + 观景台', 3, 210, 4.5, '', 'cq-sd'], ['江景清吧', 4, 300, 4.4]],
    extras: [['cq-sd', '长江索道 + 来福士观景台', 3, 210, 4.6, '空中连廊俯瞰两江'], ['cq-lzb', '李子坝 + 城市漫步跟拍', 3, 260, 4.6, '摄影师跟拍出片'], ['cq-cqk', '磁器口 + 本地向导', 2, 80, 4.5, '老街故事 + 小吃路线']],
  },
  dali: {
    food: [['喜洲粑粑 + 饵丝', 1, 20, 4.5, '', 'dl-xz'], ['米线 + 烤乳扇', 1, 30, 4.3], ['白族家常菜', 2, 70, 4.5, '', 'dl-gc'], ['菌子火锅（当季）', 2, 110, 4.7, '6–8 月菌子季'],
      ['洱海边景观餐厅', 3, 160, 4.5, '', 'dl-sl'], ['院子私房菜', 3, 150, 4.6], ['精品酒店云南菜', 4, 380, 4.6], ['洱海私宴', 4, 500, 4.7]],
    night: [['才村看星星 / 篝火', 1, 0, 4.5, '', 'dl-cc'], ['人民路夜市', 1, 30, 4.4, '', 'dl-ys'], ['古城民谣酒吧', 2, 80, 4.5, '', 'dl-gc'], ['洱海星空帐篷', 3, 220, 4.4], ['精品酒店泳池酒吧', 4, 280, 4.3]],
    extras: [['dl-cc', '生态廊道 + 电动车租赁', 2, 60, 4.7, '租车分摊'], ['dl-cc', '环洱海包车 + 旅拍', 4, 650, 4.7, '毕业照专业跟拍'], ['dl-cs', '苍山索道 + 洗马潭徒步', 3, 280, 4.7], ['dl-xz', '喜洲 + 扎染体验', 2, 120, 4.6]],
  },
  xiamen: {
    food: [['沙茶面 + 土笋冻', 1, 30, 4.4], ['花生汤 + 海蛎煎', 1, 35, 4.5, '', 'xm-zs'], ['八市海鲜加工', 2, 110, 4.6, '自己挑海鲜现场加工'], ['闽南菜馆', 2, 80, 4.5, '', 'xm-zs'],
      ['鼓浪屿景观餐厅', 3, 170, 4.4, '', 'xm-gly'], ['海景下午茶', 3, 150, 4.5, '', 'xm-hd'], ['五星酒店海鲜自助', 4, 450, 4.6], ['高端闽菜', 4, 500, 4.7]],
    night: [['沙坡尾艺术西区', 1, 0, 4.5, '', 'xm-spw'], ['曾厝垵夜市', 1, 50, 4.3, '', 'xm-zca'], ['鹭江夜游', 2, 120, 4.5, '看鼓浪屿夜景'], ['海边 livehouse', 3, 180, 4.4], ['帆船出海看日落', 4, 380, 4.8]],
    extras: [['xm-gly', '鼓浪屿 + 菽庄花园', 2, 65, 4.6], ['xm-gly', '鼓浪屿 + 风琴博物馆 + 讲解', 3, 180, 4.6], ['xm-hd', '环岛路骑行 + 冲浪体验', 3, 260, 4.6]],
  },
  qingdao: {
    food: [['鲅鱼水饺 + 豆浆', 1, 30, 4.5], ['街边烧烤 + 啤酒', 1, 50, 4.4], ['海鲜大排档', 2, 100, 4.5, '', 'qd-td'], ['海鲜 + 扎啤（台东）', 2, 120, 4.6, '', 'qd-td'],
      ['海景餐厅', 3, 190, 4.5, '', 'qd-af'], ['鲁菜老字号', 3, 150, 4.6, '', 'qd-pcy'], ['五星海鲜自助', 4, 420, 4.6], ['高端海鲜私宴', 4, 520, 4.7]],
    night: [['栈桥夜景', 1, 0, 4.5, '', 'qd-zq'], ['奥帆中心灯光秀', 1, 0, 4.6, '', 'qd-af'], ['啤酒街扎啤', 2, 60, 4.6], ['帆船夜航', 3, 200, 4.6], ['海景清吧', 4, 260, 4.4]],
    extras: [['qd-ls', '崂山 + 观光车 + 太清宫', 3, 230, 4.7], ['qd-pj', '啤酒博物馆 + 原浆品鉴', 2, 90, 4.7]],
  },
  xian: {
    food: [['肉夹馍 + 凉皮', 1, 25, 4.6, '', 'xa-hm'], ['油泼面 + 冰峰', 1, 25, 4.5], ['泡馍老店', 2, 55, 4.6, '', 'xa-hm'], ['陕菜家常馆', 2, 75, 4.4],
      ['唐风主题宴', 3, 180, 4.5, '', 'xa-dy'], ['老字号饺子宴', 3, 140, 4.4, '', 'xa-zgl'], ['仿唐宫廷宴 + 乐舞', 4, 480, 4.6, '', 'xa-dy'], ['五星酒店陕菜', 4, 400, 4.5]],
    night: [['大唐不夜城', 1, 0, 4.7, '', 'xa-dy'], ['回民街夜宵', 1, 40, 4.4, '', 'xa-hm'], ['城墙夜骑', 2, 90, 4.6, '', 'xa-cq'], ['《长恨歌》实景演出', 4, 380, 4.8, '华清宫实景大戏', 'xa-hqg']],
    extras: [['xa-bmy', '兵马俑 + 专业讲解', 2, 180, 4.8, '讲解差别巨大，强烈推荐'], ['xa-bmy', '兵马俑 + 华清宫一日团', 3, 320, 4.6], ['xa-cq', '城墙 + 汉服跟拍', 3, 240, 4.6]],
  },
}

const tierOf = (p: number): Tier => p <= 30 ? 1 : p <= 100 ? 2 : p <= 250 ? 3 : 4
/** 景点口碑：示例值，按景点类型和是否收费稍作区分 */
const sightRating = (kind: string, ticket: number) => +(4.4 + (kind === 'nature' ? 0.2 : kind === 'culture' ? 0.15 : 0.05) + (ticket > 0 ? 0.05 : 0)).toFixed(1)

function build(d: Dest): Option[] {
  const raw = DATA[d.id] ?? { food: [], night: [], extras: [] }
  const out: Option[] = []
  const push = (o: Omit<Option, 'id' | 'destId'>) => out.push({ ...o, id: `${d.id}:${o.cat}:${out.length}`, destId: d.id })
  d.pois.filter(p => p.kind !== 'food' && p.kind !== 'night').forEach(p => push({ cat: 'sight', tier: tierOf(p.ticket), name: p.name, price: p.ticket, rating: sightRating(p.kind, p.ticket), desc: p.tip, poiId: p.id }))
  raw.extras.forEach(([poiId, name, tier, price, rating, desc]) => push({ cat: 'sight', tier, name, price, rating, desc, poiId }))
  raw.food.forEach(([name, tier, price, rating, desc, poiId]) => push({ cat: 'food', tier, name, price, rating, desc, poiId }))
  raw.night.forEach(([name, tier, price, rating, desc, poiId]) => push({ cat: 'night', tier, name, price, rating, desc, poiId }))
  const L = d.lodging
  push({ cat: 'stay', tier: 1, name: '青旅床位', price: L.hostel, rating: 4.2, desc: '最省钱，私密性一般' })
  push({ cat: 'stay', tier: 2, name: '整租民宿（8 人一套）', price: Math.round(L.villa / 8), rating: 4.6, desc: '有客厅能聚会，大团性价比之王' })
  push({ cat: 'stay', tier: 2, name: '经济连锁酒店双床房', price: Math.round(L.twin / 2), rating: 4.4, desc: '两人一间，标准化好退改' })
  push({ cat: 'stay', tier: 3, name: '精品设计酒店双床房', price: Math.round(L.twin * 1.9 / 2), rating: 4.7, desc: '颜值高、位置好' })
  push({ cat: 'stay', tier: 4, name: '五星酒店双床房', price: Math.round(L.twin * 3.6 / 2), rating: 4.8, desc: '行政酒廊、泳池' })
  push({ cat: 'move', tier: 1, name: '地铁公交', price: 15, rating: 4.2, desc: '便宜但换乘多' })
  push({ cat: 'move', tier: 2, name: '打车（4 人拼一辆）', price: 40, rating: 4.5, desc: '门到门，大团最常用' })
  push({ cat: 'move', tier: 3, name: '7 座包车（分摊）', price: 90, rating: 4.6, desc: '司机全天待命，省心' })
  push({ cat: 'move', tier: 4, name: '商务车 + 司导', price: 180, rating: 4.7, desc: '含讲解，适合远郊' })
  return out
}

export const CATALOG: Record<string, Option[]> = Object.fromEntries(DESTS.map(d => [d.id, build(d)]))
export const optionById = (id: string | null | undefined) => {
  if (!id) return undefined
  const destId = id.split(':')[0]
  return CATALOG[destId]?.find(o => o.id === id)
}
