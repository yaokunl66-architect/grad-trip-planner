import type { City, Dest, Item, Member } from '../types'
import { city } from '../data/destinations'

/**
 * 价格 Provider（估算版）。
 * 接口与真实报价一致：上线时把 estimateTransport / lodgingPlans 替换为 OTA 报价接口即可，页面无需改动。
 */
export const haversine = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export type Mode = 'flight' | 'hsr' | 'train'
export interface TransportOption { mode: Mode; label: string; price: number; hours: number; note?: string; link: string; linkLabel: string }

const round10 = (n: number) => Math.round(n / 10) * 10

/** 单程参考价与耗时（学生常见选择） */
export function estimateTransport(from: City, to: City, date: string): TransportOption[] {
  if (from.id === to.id) return []
  const km = haversine(from, to), railKm = km * 1.28
  const ctrip = `https://flights.ctrip.com/online/list/oneway-${from.code.toLowerCase()}-${to.code.toLowerCase()}?depdate=${date}`
  const rail = 'https://www.12306.cn/index/'
  const opts: TransportOption[] = [
    { mode: 'flight', label: '飞机 · 经济舱', price: round10(Math.max(380, km * 0.55)), hours: +(km / 750 + 2.3).toFixed(1), note: '含往返机场时间', link: ctrip, linkLabel: '携程查实时价' },
    { mode: 'hsr', label: '高铁 · 二等座', price: round10(railKm * 0.46), hours: +(railKm / 230 + 0.4).toFixed(1), note: railKm > 1800 ? '可能需中转' : undefined, link: rail, linkLabel: '12306 购票' },
    { mode: 'train', label: '普速 · 硬卧（学生票）', price: round10(railKm * 0.3 * 0.75), hours: +(railKm / 90).toFixed(1), note: '学生证可购优惠票', link: rail, linkLabel: '12306 购票' },
  ]
  return opts
}

/** 推荐方式：8 小时内能到的最便宜方式，否则选飞机 */
export function pickTransport(opts: TransportOption[]): TransportOption | null {
  if (!opts.length) return null
  const ok = opts.filter(o => o.hours <= 8 && o.mode !== 'train')
  return (ok.length ? ok : opts.filter(o => o.mode === 'flight')).sort((a, b) => a.price - b.price)[0]
}

export interface LodgingPlan { id: 'hostel' | 'twin' | 'villa'; label: string; desc: string; units: number; perPersonNight: number; fit: string }
export function lodgingPlans(d: Dest, n: number): LodgingPlan[] {
  const twin = Math.ceil(n / 2), villa = Math.ceil(n / 8)
  return [
    { id: 'villa', label: '整租民宿', desc: `${villa} 套 · 每套约 4 室，可住 8 人`, units: villa, perPersonNight: Math.round((villa * d.lodging.villa) / n), fit: '有客厅能聚会，最适合大团' },
    { id: 'twin', label: '经济酒店双床房', desc: `${twin} 间 · 两人一间`, units: twin, perPersonNight: Math.round((twin * d.lodging.twin) / n), fit: '标准化、好退改' },
    { id: 'hostel', label: '青旅床位', desc: `${n} 个床位`, units: n, perPersonNight: d.lodging.hostel, fit: '最省钱，私密性一般' },
  ].sort((a, b) => a.perPersonNight - b.perPersonNight) as LodgingPlan[]
}

export interface CostBreakdown { transport: number; lodging: number; activities: number; local: number; total: number; mode?: TransportOption }
/** 某成员去某目的地的人均费用拆解（往返交通 + 住宿 + 行程活动 + 日常吃喝与市内交通） */
export function costFor(m: Pick<Member, 'originId'>, d: Dest, n: number, date: string, items?: Item[]): CostBreakdown {
  const mode = pickTransport(estimateTransport(city(m.originId), city(d.cityId), date)) ?? undefined
  const transport = mode ? mode.price * 2 : 0
  const nights = Math.max(1, d.days - 1)
  const plans = lodgingPlans(d, Math.max(n, 1))
  const lodging = (plans.find(p => p.id === 'villa') ?? plans[0]).perPersonNight * nights
  const activities = (items ?? []).length ? items!.reduce((a, i) => a + (Number(i.cost) || 0), 0) : d.template.reduce((a, t) => a + t[4], 0)
  const local = d.dailyLocal * d.days
  return { transport, lodging, activities, local, total: transport + lodging + activities + local, mode }
}

export const transitHint = (km: number) => km < 1.2 ? `步行约 ${Math.max(3, Math.round(km * 13))} 分钟` : km < 25 ? `打车约 ${Math.round(km * 2.6 + 6)} 分钟 · ¥${Math.round(10 + km * 2.3)}` : `包车 / 高铁约 ${Math.round(km / 55 * 60)} 分钟`
