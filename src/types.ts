export type Range = [string, string]
export interface Member { id: string; name: string; role: 'leader' | 'member'; budgetMin: number; budgetMax: number; ranges: Range[]; color: string; confirmed?: boolean }
export interface Trip { name: string; origin: string; maxMembers: number; deadline: string; inviteCode: string }
export interface Dest { id: string; name: string; emoji: string; costPerPerson: number; days: number; tags: string[]; blurb: string }
export interface Item { id: string; day: number; time: string; place: string; activity: string; cost: number }
export interface Expense { id: string; title: string; payerId: string; amount: number; category: string; participants: string[]; kind?: 'expense' | 'transfer' }
export interface State {
  trip: Trip; members: Member[]; votes: Record<string, string[]>
  destId: string; startDate: string; items: Item[]; expenses: Expense[]; currentId: string
  locked: { destId: string; startDate: string; byRecommendation: boolean } | null
}
export interface Transfer { from: string; to: string; amount: number }
