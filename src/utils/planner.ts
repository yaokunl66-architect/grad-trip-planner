import type { Dest, Item } from '../types'
import { CATALOG, CATS, optionById, type Cat, type Option, type Tier } from '../data/catalog'
import { poi } from '../data/destinations'

/** 行程被切成「拼图格子」：每天 上午 / 午饭 / 下午 / 晚饭 / 夜晚 / 市内交通 / 住宿 */
export type SlotKey = 'am' | 'lunch' | 'pm' | 'dinner' | 'night' | 'move' | 'stay'
export const SLOTS: { key: SlotKey; label: string; cat: Cat; time: string }[] = [
  { key: 'am', label: '上午', cat: 'sight', time: '09:00' },
  { key: 'lunch', label: '午饭', cat: 'food', time: '12:00' },
  { key: 'pm', label: '下午', cat: 'sight', time: '14:30' },
  { key: 'dinner', label: '晚饭', cat: 'food', time: '18:30' },
  { key: 'night', label: '夜晚', cat: 'night', time: '20:30' },
  { key: 'move', label: '市内交通', cat: 'move', time: '' },
  { key: 'stay', label: '住宿', cat: 'stay', time: '' },
]
export const slotMeta = (k: SlotKey) => SLOTS.find(s => s.key === k)!
export type Slots = Record<string, string | null>
export interface Plan { destId: string; slots: Slots; routeId?: string }
export const sk = (day: number, key: SlotKey) => `${day}:${key}`

/** 某目的地有哪些格子（最后一天没有晚饭、夜晚和住宿） */
export function slotList(d: Dest): { day: number; key: SlotKey }[] {
  const out: { day: number; key: SlotKey }[] = []
  for (let day = 0; day < d.days; day++) {
    const last = day === d.days - 1
    SLOTS.forEach(s => { if (last && (s.key === 'dinner' || s.key === 'night' || s.key === 'stay')) return; out.push({ day, key: s.key }) })
  }
  return out
}

/** 每天上午 / 下午去哪：取目的地官方模板里的景点顺序，保证路线地理上合理 */
export function skeleton(d: Dest): { am: string | null; pm: string | null }[] {
  return Array.from({ length: d.days }, (_, day) => {
    const ids = d.template.filter(t => t[0] === day).map(t => t[2]).filter(id => { const p = poi(d, id); return p && p.kind !== 'food' && p.kind !== 'night' })
    return day === 0 ? { am: null, pm: ids[0] ?? null } : { am: ids[0] ?? null, pm: ids[1] ?? null }
  })
}

export const optionsFor = (d: Dest, cat: Cat, poiId?: string | null) => CATALOG[d.id].filter(o => o.cat === cat && (cat !== 'sight' || !poiId || o.poiId === poiId))
const byQuality = (a: Option, b: Option) => b.rating - a.rating || a.price - b.price

/** 在某档位里挑口碑最好的；该档没有就向下找，再向上找 */
function pickTier(opts: Option[], t: Tier, skip = 0): Option | undefined {
  for (const tier of [t, t - 1, t - 2, t - 3, t + 1, t + 2, t + 3]) {
    const xs = opts.filter(o => o.tier === tier).sort(byQuality)
    if (xs.length) return xs[skip % xs.length]
  }
  return undefined
}

export interface Totals { byCat: Record<Cat, number>; perDay: number[]; total: number; rating: number; count: number }
export function totals(d: Dest, slots: Slots): Totals {
  const byCat: Record<Cat, number> = { stay: 0, food: 0, sight: 0, night: 0, move: 0 }
  const perDay = Array(d.days).fill(0)
  let rs = 0, count = 0
  slotList(d).forEach(({ day, key }) => {
    const o = optionById(slots[sk(day, key)])
    if (!o) return
    byCat[o.cat] += o.price; perDay[day] += o.price; rs += o.rating; count++
  })
  return { byCat, perDay, total: Object.values(byCat).reduce((a, b) => a + b, 0), rating: count ? rs / count : 0, count }
}

export interface Route { id: string; name: string; desc: string; tier: Tier | 0; slots: Slots; t: Totals; highlights: string[] }

function routeFor(d: Dest, n: number, t: Tier | 'best'): Slots {
  const sk0 = skeleton(d), slots: Slots = {}
  let foodI = 0, nightI = 0 // 「口碑优选」在前三名之间轮换
  slotList(d).forEach(({ day, key }) => {
    const meta = slotMeta(key)
    let o: Option | undefined
    if (meta.cat === 'sight') {
      const p = key === 'am' ? sk0[day].am : sk0[day].pm
      if (!p) { slots[sk(day, key)] = null; return }
      const vs = optionsFor(d, 'sight', p)
      o = t === 'best' ? vs.filter(v => v.tier <= 3).sort(byQuality)[0] : vs.filter(v => v.tier <= t).sort((a, b) => b.tier - a.tier || byQuality(a, b))[0] ?? [...vs].sort((a, b) => a.price - b.price)[0]
    } else if (t === 'best') {
      const xs = optionsFor(d, meta.cat).filter(x => x.tier <= 3).sort(byQuality)
      const i = meta.cat === 'food' ? foodI++ : meta.cat === 'night' ? nightI++ : 0
      o = xs[meta.cat === 'food' || meta.cat === 'night' ? i % Math.min(3, xs.length) : 0]
    } else if (meta.cat === 'food') {
      o = pickTier(optionsFor(d, 'food'), (key === 'lunch' ? Math.max(1, t - 1) : t) as Tier, day + (key === 'dinner' ? 1 : 0))
    } else if (meta.cat === 'night') {
      o = pickTier(optionsFor(d, 'night'), t, day)
    } else if (meta.cat === 'stay') {
      const xs = optionsFor(d, 'stay')
      o = t === 2 && n >= 6 ? xs.find(x => x.name.startsWith('整租')) : pickTier(xs.filter(x => !(t !== 2 && x.name.startsWith('整租'))), t)
    } else o = pickTier(optionsFor(d, meta.cat), t)
    slots[sk(day, key)] = o?.id ?? null
  })
  return slots
}

/** 预设路线：同一条经典游览动线，按吃住行的档位给出 5 种预算方案，按人均从低到高排序 */
export function routes(d: Dest, n: number): Route[] {
  const defs: [string, string, string, Tier | 'best'][] = [
    ['budget', '穷游吃货线', '地铁 + 青旅 + 本地小吃，把钱花在体验上', 1],
    ['classic', '经典必玩线', '大团最常选：整租民宿 + 老店 + 打车', 2],
    ['best', '口碑优选线', '每一格都挑口碑最高、但不选奢华档', 'best'],
    ['comfort', '品质舒适线', '精品酒店 + 包车 + 讲解，少折腾', 3],
    ['luxury', '奢华毕业线', '五星 + 私宴 + 专车，一生一次的毕业旅行', 4],
  ]
  return defs.map(([id, name, desc, t]) => {
    const slots = routeFor(d, n, t)
    const tt = totals(d, slots)
    const picks = Object.values(slots).map(optionById).filter((o): o is Option => !!o && o.cat !== 'move' && o.cat !== 'stay')
    const highlights = [...picks].sort((a, b) => b.rating - a.rating || b.price - a.price).filter((o, i, a) => a.findIndex(x => x.name === o.name) === i).slice(0, 3).map(o => o.name)
    return { id, name, desc, tier: (t === 'best' ? 0 : t) as Tier | 0, slots, t: tt, highlights }
  }).sort((a, b) => a.t.total - b.t.total)
}

/**
 * 按分类预算自动配：每一类在自己的预算内，用贪心把钱优先花在「每多花一块钱口碑提升最多」的格子上。
 * 同一家店重复出现会降低吸引力，避免天天吃同一家。
 */
export function optimize(d: Dest, slots: Slots, caps: Record<Cat, number>): Slots {
  const out: Slots = { ...slots }
  const sk0 = skeleton(d)
  ;(Object.keys(caps) as Cat[]).forEach(cat => {
    const cells = slotList(d).filter(({ key }) => slotMeta(key).cat === cat).filter(({ day, key }) => cat !== 'sight' || (key === 'am' ? sk0[day].am : sk0[day].pm) || out[sk(day, key)])
    if (!cells.length) return
    const cand = (day: number, key: SlotKey) => {
      if (cat !== 'sight') return optionsFor(d, cat)
      const cur = optionById(out[sk(day, key)])
      return optionsFor(d, 'sight', cur?.poiId ?? (key === 'am' ? sk0[day].am : sk0[day].pm))
    }
    // 起点：每格最便宜（同价取口碑高）
    cells.forEach(({ day, key }) => { const xs = [...cand(day, key)].sort((a, b) => a.price - b.price || b.rating - a.rating); out[sk(day, key)] = xs[0]?.id ?? null })
    const used = () => cells.reduce((a, { day, key }) => a + (optionById(out[sk(day, key)])?.price ?? 0), 0)
    const eff = (o: Option, selfKey: string) => o.rating - 0.15 * cells.filter(c => sk(c.day, c.key) !== selfKey && out[sk(c.day, c.key)] === o.id).length
    for (let guard = 0; guard < 200; guard++) {
      const left = caps[cat] - used()
      let best: { k: string; id: string; score: number } | null = null
      cells.forEach(({ day, key }) => {
        const k = sk(day, key), cur = optionById(out[k])
        if (!cur) return
        cand(day, key).forEach(o => {
          const dp = o.price - cur.price, dr = eff(o, k) - eff(cur, k)
          if (o.id === cur.id || dr <= 0.001 || dp > left) return
          const score = dp <= 0 ? 1000 + dr : dr / dp
          if (!best || score > best.score) best = { k, id: o.id, score }
        })
      })
      if (!best) break
      out[(best as { k: string }).k] = (best as { id: string }).id
    }
  })
  return out
}

export interface Insight { key: string; day: number; slot: SlotKey; from: Option; to: Option; delta: number; dr: number; times?: number }
/** 省钱建议：换一个便宜不少、口碑几乎不降的；加钱建议：多花一点、口碑明显提升的 */
export function insights(d: Dest, slots: Slots) {
  const save: Insight[] = [], up: Insight[] = []
  slotList(d).forEach(({ day, key }) => {
    const k = sk(day, key), cur = optionById(slots[k])
    if (!cur) return
    const alts = cur.cat === 'sight' ? optionsFor(d, 'sight', cur.poiId) : optionsFor(d, cur.cat)
    alts.forEach(o => {
      if (o.id === cur.id) return
      const delta = o.price - cur.price, dr = o.rating - cur.rating
      if (delta <= -20 && dr >= -0.15) save.push({ key: k, day, slot: key, from: cur, to: o, delta, dr })
      if (delta > 0 && delta <= 80 && dr >= 0.2) up.push({ key: k, day, slot: key, from: cur, to: o, delta, dr })
    })
  })
  // 同一种替换（A→B）合并并记录涉及几天；每个原选项只保留最好的一条建议
  const uniq = (xs: Insight[]) => {
    const seen = new Set<string>()
    return xs.filter(x => { if (seen.has(x.from.id)) return false; seen.add(x.from.id); return true })
      .map(x => ({ ...x, times: xs.filter(y => y.from.id === x.from.id && y.to.id === x.to.id).length }))
  }
  return {
    save: uniq(save.sort((a, b) => a.delta - b.delta)).slice(0, 3),
    up: uniq(up.sort((a, b) => b.dr / b.delta - a.dr / a.delta)).slice(0, 3),
  }
}

/** 性价比：同类里「口碑 / 价格」靠前的标「超值」 */
export function valueIds(d: Dest): Set<string> {
  const ids = new Set<string>()
  ;(Object.keys(CATS) as Cat[]).forEach(cat => {
    const xs = CATALOG[d.id].filter(o => o.cat === cat).map(o => ({ o, v: (o.rating - 3.8) / Math.log(o.price + 25) })).sort((a, b) => b.v - a.v)
    xs.slice(0, Math.max(1, Math.round(xs.length / 4))).forEach(x => ids.add(x.o.id))
  })
  return ids
}

/** 把拼图转成按天日程（住宿和市内交通不进时间轴） */
export function toItems(d: Dest, slots: Slots): Item[] {
  const items: Item[] = []
  slotList(d).forEach(({ day, key }) => {
    const meta = slotMeta(key)
    if (!meta.time) return
    const o = optionById(slots[sk(day, key)])
    if (!o) return
    const p = o.poiId ? poi(d, o.poiId) : undefined
    items.push({ id: `${d.id}-${day}-${key}-${Math.random().toString(36).slice(2, 6)}`, day, time: meta.time, place: o.cat === 'sight' ? (p?.name ?? o.name) : o.name, activity: o.cat === 'sight' ? (o.name !== p?.name ? o.name : (o.desc ?? `游览${o.name}`)) : `${meta.label} · ${o.desc || CATS[o.cat].name}`, cost: o.price, lat: p?.lat, lng: p?.lng, poiId: p?.id })
  })
  return items
}

export const defaultPlan = (d: Dest, n: number): Plan => { const r = routes(d, n).find(x => x.id === 'classic')!; return { destId: d.id, slots: r.slots, routeId: r.id } }

/** 某类别在当前格子下可调的预算范围（全选最便宜 ~ 全选最贵） */
export function catRange(d: Dest, slots: Slots, cat: Cat): [number, number] {
  const sk0 = skeleton(d)
  let lo = 0, hi = 0
  slotList(d).filter(({ key }) => slotMeta(key).cat === cat).forEach(({ day, key }) => {
    const cur = optionById(slots[sk(day, key)])
    const p = cat === 'sight' ? cur?.poiId ?? (key === 'am' ? sk0[day].am : sk0[day].pm) : undefined
    if (cat === 'sight' && !p) return
    const ps = optionsFor(d, cat, p).map(o => o.price)
    if (!ps.length) return
    lo += Math.min(...ps); hi += Math.max(...ps)
  })
  return [lo, hi]
}

/** 把某一类的所有格子统一换到某个档位（景点保留原景点，只换玩法档位） */
export function setCatTier(d: Dest, slots: Slots, cat: Cat, t: Tier, n: number): Slots {
  const out = { ...slots }
  slotList(d).filter(({ key }) => slotMeta(key).cat === cat).forEach(({ day, key }, i) => {
    const k = sk(day, key), cur = optionById(out[k])
    if (cat === 'sight') {
      if (!cur) return
      const vs = optionsFor(d, 'sight', cur.poiId)
      const o = vs.filter(v => v.tier <= t).sort((a, b) => b.tier - a.tier || byQuality(a, b))[0] ?? [...vs].sort((a, b) => a.price - b.price)[0]
      out[k] = o.id; return
    }
    if (cat === 'stay' && t === 2 && n >= 6) { out[k] = optionsFor(d, 'stay').find(x => x.name.startsWith('整租'))?.id ?? out[k]; return }
    out[k] = pickTier(optionsFor(d, cat), t, i)?.id ?? out[k]
  })
  return out
}
