import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { State } from '../types'
import { dest, poi } from '../data/destinations'
import { addDays, mmdd } from './date'

/** 链接即团：把整个旅行团压缩进 hash，无需后端即可跨设备打开（快照；实时同步见 Roadmap v1.2） */
export function shareLink(s: State): string {
  // 精简：能由景点 ID 还原的坐标不进链接；动态只带最近 5 条
  const slim = { ...s, currentId: '', activity: s.activity.slice(0, 5), items: s.items.map(i => i.poiId ? { ...i, lat: undefined, lng: undefined } : i) }
  return `${location.origin}${location.pathname}#t=${compressToEncodedURIComponent(JSON.stringify(slim))}`
}
export function readSharedFromHash(): State | null {
  const m = location.hash.match(/^#t=(.+)$/)
  if (!m) return null
  try {
    const s = JSON.parse(decompressFromEncodedURIComponent(m[1]) || 'null') as State | null
    if (!s || s.version !== 3 || !Array.isArray(s.members)) return null
    const d = dest(s.destId)
    s.items = s.items.map(i => { const p = i.poiId ? poi(d, i.poiId) : undefined; return p ? { ...i, lat: p.lat, lng: p.lng } : i })
    return s
  } catch { return null }
}
export function clearHash() { history.replaceState(null, '', location.pathname + location.search) }

export function inviteText(s: State) {
  const leader = s.members.find(m => m.role === 'leader')?.name ?? '团长'
  const d = s.locked ? dest(s.locked.destId) : null
  return `🎓 ${leader} 邀请你加入「${s.trip.name}」\n` +
    (d && s.locked ? `已定：${d.name} ${mmdd(s.locked.startDate)}–${mmdd(addDays(s.locked.startDate, d.days - 1))}，${s.members.length} 人同行\n` : `目前 ${s.members.length} 人，正在投票选目的地，报名截止 ${s.trip.deadline.slice(5).replace('-', '/')}\n`) +
    `点开链接填一下预算和空闲时间（30 秒）👇\n${shareLink(s)}`
}

export function reminderText(s: State) {
  const pend = s.locked ? s.members.filter(m => !m.confirmed) : s.members.filter(m => !(s.votes[m.id] ?? []).length)
  const at = pend.map(m => '@' + m.name).join(' ')
  const d = s.locked ? dest(s.locked.destId) : null
  return s.locked && d
    ? `${at} 毕业旅行已定 ${d.name} ${mmdd(s.locked.startDate)}–${mmdd(addDays(s.locked.startDate, d.days - 1))}，麻烦今天点链接确认是否参加，方便订房 🙏\n${shareLink(s)}`
    : `${at} 目的地投票还差你们～每人 2 票，选出最想去的地方：\n${shareLink(s)}`
}
