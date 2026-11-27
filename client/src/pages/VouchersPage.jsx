import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, FileDown, Trash2, FileText, IndianRupee } from 'lucide-react'
import { api, API_BASE } from '../api'
import { Card, Button, StatCard, Spinner, EmptyState } from '../components/UI'

export default function VouchersPage() {
  const [vouchers, setVouchers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(null)

  async function fetchVouchers() {
    try {
      setLoading(true)
      const { data } = await api.get('/api/vouchers')
      setVouchers(data.data || [])
    } catch (err) {
      setError(
        err?.response?.data?.error ||
        'Could not connect to server. Make sure the backend is running on port 5000.\n' +
        'Run: cd server && npm run dev'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchVouchers() }, [])

  async function handleDelete(id) {
    if (!confirm('Delete this voucher?')) return
    setDeleting(id)
    try {
      await api.delete(`/api/vouchers/${id}`)
      setVouchers((v) => v.filter((x) => x.id !== id))
    } catch {
      alert('Failed to delete voucher.')
    } finally {
      setDeleting(null)
    }
  }

  function openPDF(id) {
    window.open(`${API_BASE}/api/vouchers/${id}/pdf`, '_blank')
  }

  // Stats
  const totalVouchers = vouchers.length

  const formatINR = (n) =>
    '₹\u00A0' + (n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

  const formatDate = (d) => {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    })
  }

  const paymentModeLabel = {
    cash: 'Cash',
    cheque_dd: 'Cheque / DD',
    bank_transfer: 'Bank Transfer',
    upi_digital: 'UPI / Digital',
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl mb-2">Payment Vouchers</h2>
          <p className="text-muted font-body text-sm uppercase tracking-widest">
            Vidwat Associates · All stored vouchers
          </p>
        </div>
        <Link to="/new">
          <Button variant="primary">
            <Plus size={14} className="inline mr-2" />
            New Voucher
          </Button>
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Vouchers"
          value={totalVouchers}
          sub="vouchers on record"
        />
        <StatCard
          label="Cash Payments"
          value={vouchers.filter((v) => v.payment_mode === 'cash').length}
          sub="cash mode"
        />
        <StatCard
          label="Digital Payments"
          value={vouchers.filter((v) => v.payment_mode !== 'cash' && v.payment_mode).length}
          sub="cheque / bank / upi"
          colorClass="border-emerald-300/40"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="text-xs text-accent bg-accent/5 border border-accent/20 rounded-sm px-4 py-3 whitespace-pre-wrap">
          {error}
        </div>
      )}

      {/* Table card */}
      <Card label="Voucher Register">
        {loading ? (
          <Spinner />
        ) : vouchers.length === 0 ? (
          <EmptyState
            icon={FileText}
            message="No vouchers yet. Create your first payment voucher."
          />
        ) : (
          <div className="overflow-x-auto border border-hairline rounded-sm -mx-2">
            <table className="w-full text-left font-body text-sm border-collapse">
              <thead className="bg-paper border-b border-hairline">
                <tr>
                  {['#', 'Voucher No.', 'Date', 'Payee Name', 'Project / Site', 'Mode', 'Actions'].map((h) => (
                    <th
                      key={h}
                      className="py-3 px-4 text-[10px] uppercase tracking-widest text-muted font-semibold border-r border-hairline last:border-r-0"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {vouchers.map((v, idx) => (
                    <motion.tr
                      key={v.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: Math.min(idx, 10) * 0.04 }}
                      className="border-b border-hairline last:border-b-0 hover:bg-paper/70 transition-colors"
                    >
                      <td className="py-3 px-4 border-r border-hairline font-data text-muted text-xs">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 border-r border-hairline font-data text-xs font-semibold text-ink">
                        {v.voucher_no || '—'}
                      </td>
                      <td className="py-3 px-4 border-r border-hairline font-data text-xs text-muted">
                        {formatDate(v.date)}
                      </td>
                      <td className="py-3 px-4 border-r border-hairline font-body text-sm font-medium text-ink">
                        {v.payee_name || '—'}
                      </td>
                      <td className="py-3 px-4 border-r border-hairline font-body text-xs text-muted">
                        {v.project_site || '—'}
                      </td>
                      <td className="py-3 px-4 border-r border-hairline">
                        <span
                          className={`text-[10px] uppercase tracking-widest font-semibold px-2 py-1 rounded-sm border ${
                            v.payment_mode === 'cash'
                              ? 'border-amber-400 text-amber-600'
                              : v.payment_mode === 'bank_transfer'
                              ? 'border-blue-400 text-blue-600'
                              : v.payment_mode === 'upi_digital'
                              ? 'border-emerald-400 text-emerald-600'
                              : 'border-hairline text-muted'
                          }`}
                        >
                          {paymentModeLabel[v.payment_mode] || v.payment_mode || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openPDF(v.id)}
                            title="Download PDF"
                            className="text-muted hover:text-ink transition-colors p-1"
                          >
                            <FileDown size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(v.id)}
                            title="Delete"
                            disabled={deleting === v.id}
                            className="text-muted hover:text-accent transition-colors p-1 disabled:opacity-40"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
