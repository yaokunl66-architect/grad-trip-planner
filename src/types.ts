export type Range = [string, string]

export interface City { id: string; name: string; code: string; lat: number; lng: number }

export interface Member {
  id: string; name: string; role: 'leader' | 'member'
  budgetMin: number; budgetMax: number; ranges: Range[]; color: string
  originId: string; confirmed?: boolean
}

export interface Trip { name: string; originId: string; maxMembers: number; deadline: string; inviteCode: string }

export type PoiKind = 'sight' | 'food' | 'night' | 'nature' | 'culture' | 'transit'
export interface Poi { id: string; name: string; lat: number; lng: number; kind: PoiKind; ticket: number; hours: number; tip?: string }

/** 模板项：[第几天, 时间, poiId, 活动, 人均花费] */
export type TemplateItem = [number, string, string, string, number]

export interface Dest {
  id: string; name: string; province: string; cityId: string
  photo?: string; credit?: { author: string; license: string; source: string }
  tagline: string; tags: string[]; days: number; bestSeason: string; intro: string
  stayArea: string
  lodging: { hostel: number; twin: number; villa: number }   // 青旅床位 / 双床房 / 8 人整租民宿，每晚
  dailyLocal: number                                         // 日常餐饮 + 市内交通，人均每天
  pois: Poi[]; template: TemplateItem[]
  tips: { title: string; body: string }[]
}

export interface Item { id: string; day: number; time: string; place: string; activity: string; cost: number; lat?: number; lng?: number; poiId?: string }
export interface Expense { id: string; title: string; payerId: string; amount: number; category: string; participants: string[]; kind?: 'expense' | 'transfer'; ts?: number }
export interface Task { id: string; title: string; assigneeId: string | null; done: boolean; due?: string }
export type ActivityKind = 'join' | 'vote' | 'lock' | 'rsvp' | 'expense' | 'transfer' | 'task' | 'trip'
export interface Activity { id: string; ts: number; actorId: string; kind: ActivityKind; text: string }

export interface State {
  version: 3
  trip: Trip; members: Member[]; votes: Record<string, string[]>
  destId: string; startDate: string; items: Item[]; expenses: Expense[]; currentId: string
  locked: { destId: string; startDate: string; byRecommendation: boolean } | null
  tasks: Task[]; activity: Activity[]
  /** 预算拼图方案：格子 → 选项 id */
  plan?: { destId: string; slots: Record<string, string | null>; routeId?: string }
}
export interface Transfer { from: string; to: string; amount: number }
