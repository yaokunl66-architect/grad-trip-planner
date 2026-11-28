import { Check } from 'lucide-react'
import { useApp } from '../store'
import { Avatar, Badge, Sheet, cx } from './ui'
import { city } from '../data/destinations'

/** 单设备上模拟多人视角：切换「当前身份」 */
export default function IdentitySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, up } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title="切换身份">
      <p className="mb-3 text-[13px] text-muted">演示模式：切换为任意成员，体验团长与成员的不同视角和待办。</p>
      <div className="space-y-1.5">
        {s.members.map(m => (
          <button key={m.id} onClick={() => { up(d => { d.currentId = m.id }); onClose() }} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50', m.id === s.currentId && 'bg-brand-50 hover:bg-brand-50')}>
            <Avatar m={m} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-medium text-ink">{m.name}{m.role === 'leader' && <Badge tone="amber">团长</Badge>}</div>
              <div className="text-[12px] text-muted">{city(m.originId).name}出发 · {m.confirmed ? '已确认' : s.locked ? '待确认' : '未定案'}</div>
            </div>
            {m.id === s.currentId && <Check size={18} className="text-brand-600" />}
          </button>
        ))}
      </div>
    </Sheet>
  )
}
