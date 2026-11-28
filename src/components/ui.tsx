import type { ReactNode } from 'react'
import type { Member } from '../types'

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <div className={`rounded-2xl bg-white/90 shadow-sm ring-1 ring-slate-200/70 p-4 ${className}`}>{children}</div>
export const H2 = ({ icon, title, sub }: { icon: ReactNode; title: string; sub?: string }) => (
  <div className="mb-3"><h2 className="flex items-center gap-2 text-lg font-bold text-slate-800"><span className="text-cyan-600">{icon}</span>{title}</h2>
    {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}</div>
)
export const Badge = ({ children, tone = 'cyan' }: { children: ReactNode; tone?: 'cyan' | 'amber' | 'rose' | 'green' | 'slate' }) => {
  const t = { cyan: 'bg-cyan-50 text-cyan-700', amber: 'bg-amber-50 text-amber-700', rose: 'bg-rose-50 text-rose-600', green: 'bg-emerald-50 text-emerald-700', slate: 'bg-slate-100 text-slate-600' }[tone]
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${t}`}>{children}</span>
}
export const Btn = ({ children, onClick, kind = 'primary', className = '', type = 'button', disabled }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger'; className?: string; type?: 'button' | 'submit'; disabled?: boolean }) => {
  const k = { primary: 'bg-cyan-500 text-white hover:bg-cyan-600', ghost: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50', danger: 'bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50' }[kind]
  return <button type={type} disabled={disabled} onClick={onClick} className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition disabled:opacity-40 ${k} ${className}`}>{children}</button>
}
export const Avatar = ({ m, size = 32 }: { m: Member; size?: number }) => (
  <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ background: m.color, width: size, height: size, fontSize: size * 0.42 }}>{m.name.slice(0, 1)}</span>
)
export const inputCls = 'w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100'
export const Field = ({ label, children }: { label: string; children: ReactNode }) =>
  <label className="block min-w-0 text-xs font-medium text-slate-500">{label}<div className="mt-1">{children}</div></label>
export const yuan = (n: number) => `¥${Number.isInteger(n) ? n : n.toFixed(2)}`
