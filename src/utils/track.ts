/** 轻量埋点：事件写入本机 localStorage，产品说明页的指标看板读取它。上线后替换为真实上报。 */
export interface TrackEvent { name: string; ts: number; props?: Record<string, string | number | boolean> }
const KEY = 'gtp-events-v1'
const MAX = 500
export function readEvents(): TrackEvent[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as TrackEvent[] } catch { return [] }
}
export function track(name: string, props?: TrackEvent['props']) {
  try {
    const list = readEvents()
    list.push({ name, ts: Date.now(), props })
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)))
  } catch { /* 存储不可用时静默 */ }
}
export function clearEvents() { try { localStorage.removeItem(KEY) } catch { /* ignore */ } }
