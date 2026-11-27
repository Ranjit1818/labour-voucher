import { useState } from 'react'
import { Outlet, NavLink, Link } from 'react-router-dom'
import { Menu, X, FileText } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinks = [
    { to: '/', label: 'All Vouchers', end: true },
    { to: '/new', label: 'New Voucher' },
  ]

  return (
    <div
      className="min-h-screen flex flex-col font-body text-ink"
      style={{
        backgroundColor: 'var(--color-paper)',
        backgroundImage: 'radial-gradient(#1C1C1A 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* ── Header ───────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-hairline bg-card/80 backdrop-blur-md shadow-sm">
        <div className="h-[3px] bg-gradient-to-r from-ink via-accent to-ink" />
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          {/* Logo + Brand */}
          <Link to="/" className="flex items-center gap-3">
            <div className="h-10 w-10 border-2 border-ink rounded-sm flex items-center justify-center rotate-3 hover:rotate-0 transition-transform duration-300 bg-ink text-card">
              <span className="font-display font-bold text-sm">VA</span>
            </div>
            <div>
              <div className="font-display font-semibold text-xl tracking-tight text-ink uppercase leading-none">
                Vidwat Associates
              </div>
              <div className="text-[10px] tracking-[0.2em] text-muted uppercase mt-0.5">
                Payment Voucher System
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `text-xs uppercase tracking-widest font-semibold transition-colors duration-200 pb-0.5 border-b-2 ${
                    isActive
                      ? 'border-accent text-accent'
                      : 'border-transparent text-muted hover:text-ink'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Mobile hamburger */}
          <button
            className="md:hidden text-ink p-1"
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile nav */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-hairline bg-card/95 md:hidden"
            >
              <div className="flex flex-col px-6 py-4 gap-4">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `text-xs uppercase tracking-widest font-semibold ${
                        isActive ? 'text-accent' : 'text-muted hover:text-ink'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Main ──────────────────────────────────────────────── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="border-t border-hairline bg-card py-8 text-center">
        <p className="text-[10px] text-muted uppercase tracking-[0.3em] font-body font-medium">
          © {new Date().getFullYear()} Vidwat Associates · Architects · Structural Engineers · Project Management
        </p>
      </footer>
    </div>
  )
}
