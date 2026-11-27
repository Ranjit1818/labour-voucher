import { motion } from 'framer-motion'

// ── Card ─────────────────────────────────────────────────────────
export function Card({ children, label, className = '' }) {
  return (
    <div
      className={`relative bg-card/90 backdrop-blur-sm border border-hairline rounded-sm shadow-[4px_4px_0px_0px_#D8D4C8] hover:shadow-[6px_6px_0px_0px_#D8D4C8] transition-shadow duration-300 ${
        label ? 'pt-12 p-8' : 'p-8'
      } ${className}`}
    >
      {label && (
        <div className="absolute top-0 left-0 -mt-[1px] -ml-[1px] bg-ink text-card text-[11px] font-body uppercase tracking-[0.2em] font-semibold px-4 py-1.5 rounded-br-sm z-10 shadow-sm">
          {label}
        </div>
      )}
      {children}
    </div>
  )
}

// ── Button ───────────────────────────────────────────────────────
export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary:
      'bg-ink text-card hover:bg-ink/90 border-ink hover:shadow-[3px_3px_0px_0px_#8B2E1F]',
    secondary:
      'bg-card text-ink border-hairline hover:bg-paper hover:border-ink hover:shadow-[3px_3px_0px_0px_#1C1C1A]',
    danger:
      'bg-card text-accent border-accent hover:bg-accent hover:text-card hover:shadow-[3px_3px_0px_0px_#1C1C1A]',
  }

  return (
    <button
      className={`font-body text-xs font-semibold px-5 py-3 uppercase tracking-widest transition-all duration-300 border rounded-sm relative overflow-hidden group cursor-pointer ${variants[variant]} ${className}`}
      {...props}
    >
      <div className="absolute inset-0 h-full w-full bg-white/10 transform -skew-x-12 -translate-x-full group-hover:animate-[shine_0.75s_ease-in-out] pointer-events-none" />
      <span className="relative">{children}</span>
    </button>
  )
}

// ── FormField ────────────────────────────────────────────────────
export function FormField({ label, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-[10px] uppercase tracking-widest text-muted font-semibold mb-1">
        {label}
      </label>
      {children}
    </div>
  )
}

// ── Input ────────────────────────────────────────────────────────
export function Input({ className = '', ...props }) {
  return (
    <input
      className={`w-full bg-card border border-hairline p-2 text-sm rounded-sm outline-none focus:border-ink transition-colors font-body text-ink placeholder:text-muted/50 ${className}`}
      {...props}
    />
  )
}

// ── Textarea ─────────────────────────────────────────────────────
export function Textarea({ className = '', ...props }) {
  return (
    <textarea
      className={`w-full bg-card border border-hairline p-2 text-sm rounded-sm outline-none focus:border-ink transition-colors font-body text-ink placeholder:text-muted/50 resize-none ${className}`}
      {...props}
    />
  )
}

// ── Stat Card ────────────────────────────────────────────────────
export function StatCard({ label, value, sub, colorClass = '' }) {
  return (
    <div className={`border border-hairline rounded-sm p-4 bg-card ${colorClass}`}>
      <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-1">
        {label}
      </div>
      <div className="font-data text-2xl font-semibold text-ink">{value}</div>
      {sub && (
        <div className="text-[10px] uppercase tracking-widest text-muted mt-1">{sub}</div>
      )}
    </div>
  )
}

// ── Empty State ──────────────────────────────────────────────────
export function EmptyState({ icon: Icon, message }) {
  return (
    <div className="py-16 text-center text-muted">
      {Icon && <Icon size={40} className="mx-auto mb-4 opacity-30" />}
      <p className="font-body text-sm italic">{message}</p>
    </div>
  )
}

// ── Loading Spinner ──────────────────────────────────────────────
export function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="h-10 w-10 border-2 border-ink/20 border-t-ink rounded-full animate-spin" />
      <span className="ml-4 text-muted uppercase tracking-widest text-sm">Loading…</span>
    </div>
  )
}
