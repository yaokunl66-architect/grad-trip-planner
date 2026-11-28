import type { Dest, Expense, Item, Member, State } from '../types'
import { addDays } from '../utils/date'

export const DESTS: Dest[] = [
  { id: 'chengdu', name: '成都', emoji: '🐼', costPerPerson: 1800, days: 4, tags: ['美食', '慢生活', '熊猫'], blurb: '火锅、茶馆、熊猫基地，高性价比的毕业放松之旅' },
  { id: 'dali', name: '大理', emoji: '🏔️', costPerPerson: 2400, days: 5, tags: ['风景', '骑行', '拍照'], blurb: '洱海环骑、古城漫步，适合拍毕业照' },
  { id: 'xiamen', name: '厦门', emoji: '🌊', costPerPerson: 2200, days: 4, tags: ['海边', '文艺', '小吃'], blurb: '鼓浪屿、环岛路、沙坡尾，海风里的毕业季' },
  { id: 'qingdao', name: '青岛', emoji: '🍺', costPerPerson: 1500, days: 3, tags: ['啤酒', '海滨', '近'], blurb: '啤酒配海鲜，周期短预算友好' },
]

const C = ['#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#10b981', '#f97316', '#3b82f6', '#ef4444']
export const DEMO_MEMBERS: Member[] = [
  { id: 'm1', name: '林晓', role: 'leader', budgetMin: 1500, budgetMax: 2500, ranges: [['2027-06-20', '2027-07-03']], color: C[0] },
  { id: 'm2', name: '陈宇', role: 'member', budgetMin: 1800, budgetMax: 3000, ranges: [['2027-06-22', '2027-07-05']], color: C[1] },
  { id: 'm3', name: '王欣怡', role: 'member', budgetMin: 1200, budgetMax: 1900, ranges: [['2027-06-18', '2027-06-28']], color: C[2] },
  { id: 'm4', name: '张浩', role: 'member', budgetMin: 2000, budgetMax: 3500, ranges: [['2027-06-25', '2027-07-05']], color: C[3] },
  { id: 'm5', name: '刘梦', role: 'member', budgetMin: 1500, budgetMax: 2400, ranges: [['2027-06-20', '2027-06-29']], color: C[4] },
  { id: 'm6', name: '赵一鸣', role: 'member', budgetMin: 1000, budgetMax: 2000, ranges: [['2027-06-24', '2027-07-02']], color: C[5] },
  { id: 'm7', name: '孙悦', role: 'member', budgetMin: 1800, budgetMax: 2800, ranges: [['2027-06-21', '2027-07-04']], color: C[6] },
  { id: 'm8', name: '周凯', role: 'member', budgetMin: 1600, budgetMax: 2600, ranges: [['2027-06-23', '2027-07-05']], color: C[7] },
]

const T = (day: number, time: string, place: string, activity: string, cost: number): [number, string, string, string, number] => [day, time, place, activity, cost]
export const TEMPLATES: Record<string, [number, string, string, string, number][]> = {
  chengdu: [
    T(0, '14:00', '宽窄巷子', '抵达入住 · 古巷漫步', 0), T(0, '18:30', '小龙坎火锅', '接风火锅', 110), T(0, '21:00', '玉林路', '小酒馆夜聊', 60),
    T(1, '08:30', '成都大熊猫繁育研究基地', '看熊猫', 55), T(1, '14:00', '人民公园鹤鸣茶社', '盖碗茶 · 掏耳朵', 40), T(1, '19:00', '春熙路 / 太古里', '逛街晚餐', 100),
    T(2, '09:00', '都江堰', '世界遗产打卡（含包车分摊）', 150), T(2, '17:00', '青城后街', '农家乐晚餐', 90),
    T(3, '10:00', '锦里 / 武侯祠', '三国文化打卡', 80), T(3, '15:00', '双流机场', '返程', 0),
  ],
  dali: [
    T(0, '15:00', '大理古城', '抵达入住 · 古城散步', 0), T(0, '19:00', '人民路', '白族特色晚餐', 90),
    T(1, '09:00', '洱海', '环海骑行 · 拍毕业照', 120), T(1, '18:00', '双廊', '海景晚餐 · 日落', 130),
    T(2, '09:30', '苍山索道', '苍山登高', 180), T(2, '19:00', '古城', '烧烤夜市', 80),
    T(3, '10:00', '喜洲古镇', '扎染体验', 150), T(3, '16:00', '诺邓古村', '乡野徒步', 60),
    T(4, '11:00', '大理机场', '返程', 0),
  ],
  xiamen: [
    T(0, '14:00', '沙坡尾', '抵达入住 · 文艺街区', 0), T(0, '19:00', '中山路', '海鲜小吃晚餐', 120),
    T(1, '08:30', '鼓浪屿', '轮渡 + 岛上漫步', 110), T(1, '18:30', '日光岩 / 龙头路', '日落与美食', 100),
    T(2, '09:00', '环岛路', '骑行 + 黄厝海滩', 70), T(2, '15:00', '厦门大学', '校园参观 · 预约', 0), T(2, '19:00', '曾厝垵', '夜市', 90),
    T(3, '11:00', '高崎机场', '返程', 0),
  ],
  qingdao: [
    T(0, '14:00', '栈桥 · 八大关', '抵达入住 · 海边散步', 0), T(0, '19:00', '台东 / 劈柴院', '海鲜 + 青岛啤酒', 150),
    T(1, '09:00', '崂山', '登山看海', 130), T(1, '18:00', '奥帆中心', '夜景', 40),
    T(2, '10:00', '啤酒博物馆', '参观品鉴', 60), T(2, '15:00', '胶东机场', '返程', 0),
  ],
}

export const makeItems = (destId: string): Item[] =>
  (TEMPLATES[destId] ?? []).map(([day, time, place, activity, cost], i) => ({ id: `${destId}-${i}-${Math.random().toString(36).slice(2, 6)}`, day, time, place, activity, cost }))

const all = DEMO_MEMBERS.map(m => m.id)
export const DEMO_EXPENSES: Expense[] = [
  { id: 'e1', title: '成都民宿订金', payerId: 'm1', amount: 1600, category: '住宿', participants: all },
  { id: 'e2', title: '小龙坎火锅', payerId: 'm2', amount: 960, category: '餐饮', participants: all },
  { id: 'e3', title: '熊猫基地门票', payerId: 'm3', amount: 432, category: '门票', participants: all.filter(i => i !== 'm8') },
  { id: 'e4', title: '玉林路酒吧', payerId: 'm4', amount: 540, category: '娱乐', participants: ['m4', 'm2', 'm5', 'm6', 'm7'] },
  { id: 'e5', title: '都江堰包车', payerId: 'm7', amount: 880, category: '交通', participants: ['m1', 'm2', 'm4', 'm5', 'm6', 'm7'] },
  { id: 'e6', title: '路上零食饮料', payerId: 'm8', amount: 128.5, category: '餐饮', participants: ['m8', 'm1', 'm3', 'm5'] },
]

export const START = '2027-06-25'
export const demoState = (): State => ({
  trip: { name: '2027 毕业季 · 成都拼团', origin: '上海', maxMembers: 10, deadline: '2027-05-31', inviteCode: 'GRAD-2027' },
  // 演示处于「已定案、2 人待确认、出行中已记 6 笔账」的中段状态，便于一次看全流程
  members: structuredClone(DEMO_MEMBERS).map(m => ({ ...m, confirmed: !['m3', 'm8'].includes(m.id) })),
  votes: { m1: ['chengdu', 'xiamen'], m2: ['chengdu'], m3: ['xiamen', 'qingdao'], m4: ['dali', 'chengdu'], m5: ['chengdu', 'dali'], m6: ['qingdao'], m7: ['xiamen', 'dali'], m8: ['chengdu'] },
  destId: 'chengdu', startDate: START, items: makeItems('chengdu'), expenses: structuredClone(DEMO_EXPENSES), currentId: 'm1',
  locked: { destId: 'chengdu', startDate: START, byRecommendation: true },
})
export { addDays }
