import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash2, ArrowLeft, FileDown, CheckSquare, Square } from 'lucide-react'
import { api, API_BASE } from '../api'
import { Card, Button, FormField, Input, Textarea, StatCard } from '../components/UI'

const PAYMENT_MODES = [
  { id: 'cash', label: 'Cash' },
  { id: 'cheque_dd', label: 'Cheque / DD' },
  { id: 'bank_transfer', label: 'Bank Transfer (NEFT / RTGS / IMPS)' },
  { id: 'upi_digital', label: 'UPI / Digital' },
]

function emptyItem() {
  return { particulars: '', ref_qty: '', amount: '' }
}

export default function NewVoucherPage() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    voucher_no: '',
    date: '',
    project_site: '',
    cost_ledger_head: '',
    payee_name: '',
    payee_contact_pan_gst: '',
    bill_invoice_ref: '',
    payment_mode: '',
    bank_upi_app: '',
    cheque_utr_ref_no: '',
    instrument_date: '',
  })
  const [items, setItems] = useState([emptyItem()])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [successId, setSuccessId] = useState(null)

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const totalAmount = items.reduce((s, i) => s + (parseFloat(i.amount) || 0), 0)

  const addItem = () => setItems((prev) => [...prev, emptyItem()])
  const removeItem = (idx) =>
    setItems((prev) => prev.filter((_, i) => i !== idx))
  const updateItem = (idx, key, val) =>
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item)))

  const needsPaymentDetails =
    form.payment_mode === 'cheque_dd' ||
    form.payment_mode === 'bank_transfer' ||
    form.payment_mode === 'upi_digital'

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.payee_name) { setError('Payee name is required.'); return }
    setSaving(true)
    setError('')
    try {
      const { data } = await api.post('/api/vouchers', {
        ...form,
        items: items.filter((i) => i.particulars || i.amount),
      })
      setSuccessId(data.data.id)
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to save. Check server connection.')
    } finally {
      setSaving(false)
    }
  }

  async function handleGeneratePDF() {
    if (!successId) return
    window.open(`${API_BASE}/api/vouchers/${successId}/pdf`, '_blank')
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Back link */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft size={14} /> All Vouchers
      </Link>

      {/* Page header */}
      <div>
        <h2 className="font-display text-3xl sm:text-4xl mb-2">New Payment Voucher</h2>
        <p className="text-muted font-body text-sm uppercase tracking-widest">
          Vidwat Associates · Fill all fields then generate PDF
        </p>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-xs text-accent bg-accent/5 border border-accent/20 rounded-sm px-4 py-3"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success banner */}
      <AnimatePresence>
        {successId && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-emerald-50 border border-emerald-300/50 rounded-sm px-5 py-4"
          >
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold text-emerald-700 mb-0.5">
                Voucher Saved!
              </p>
              <p className="text-sm text-emerald-600">Your payment voucher has been stored in the database.</p>
            </div>
            <div className="flex gap-3 flex-shrink-0">
              <Button onClick={handleGeneratePDF} variant="primary">
                <FileDown size={14} className="inline mr-2" />
                Generate PDF
              </Button>
              <Button onClick={() => { setSuccessId(null); setForm({ voucher_no:'',date:'',project_site:'',cost_ledger_head:'',payee_name:'',payee_contact_pan_gst:'',bill_invoice_ref:'',payment_mode:'',bank_upi_app:'',cheque_utr_ref_no:'',instrument_date:'' }); setItems([emptyItem()]) }} variant="secondary">
                New
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ── Section 1: Header Info ──────────────────────────── */}
        <Card label="Voucher Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <FormField label="Voucher No.">
              <Input
                placeholder="VA / PV / 2026-27 / ..."
                value={form.voucher_no}
                onChange={(e) => set('voucher_no', e.target.value)}
              />
            </FormField>
            <FormField label="Date">
              <Input
                type="date"
                className="font-data"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
              />
            </FormField>
            <FormField label="Project / Site">
              <Input
                placeholder="Project name or site"
                value={form.project_site}
                onChange={(e) => set('project_site', e.target.value)}
              />
            </FormField>
            <FormField label="Cost / Ledger Head">
              <Input
                placeholder="Cost centre or ledger"
                value={form.cost_ledger_head}
                onChange={(e) => set('cost_ledger_head', e.target.value)}
              />
            </FormField>
          </div>
        </Card>

        {/* ── Section 2: Payee Info ───────────────────────────── */}
        <Card label="Payee Information">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <FormField label="Paid To (Payee Name) *" className="lg:col-span-1">
              <Input
                placeholder="Full name of payee"
                value={form.payee_name}
                onChange={(e) => set('payee_name', e.target.value)}
                required
              />
            </FormField>
            <FormField label="Payee Contact / PAN / GST">
              <Input
                placeholder="Contact, PAN, or GSTIN"
                value={form.payee_contact_pan_gst}
                onChange={(e) => set('payee_contact_pan_gst', e.target.value)}
              />
            </FormField>
            <FormField label="Bill / Invoice Ref.">
              <Input
                placeholder="Invoice or bill number"
                value={form.bill_invoice_ref}
                onChange={(e) => set('bill_invoice_ref', e.target.value)}
              />
            </FormField>
          </div>
        </Card>

        {/* ── Section 3: Mode of Payment ──────────────────────── */}
        <Card label="Mode of Payment">
          <div className="space-y-5">
            {/* Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {PAYMENT_MODES.map((mode) => {
                const active = form.payment_mode === mode.id
                return (
                  <button
                    type="button"
                    key={mode.id}
                    onClick={() => set('payment_mode', active ? '' : mode.id)}
                    className={`flex items-center gap-2 border rounded-sm px-4 py-3 text-left transition-all duration-200 cursor-pointer ${
                      active
                        ? 'bg-ink text-card border-ink shadow-[2px_2px_0px_0px_#8B2E1F]'
                        : 'bg-card text-ink border-hairline hover:border-ink'
                    }`}
                  >
                    {active
                      ? <CheckSquare size={15} className="flex-shrink-0" />
                      : <Square size={15} className="flex-shrink-0 text-muted" />
                    }
                    <span className="text-xs font-semibold uppercase tracking-widest leading-tight">
                      {mode.label}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Conditional fields */}
            <AnimatePresence>
              {needsPaymentDetails && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-hairline mt-2">
                    <FormField label="Bank / UPI App">
                      <Input
                        placeholder="e.g. SBI, GPay, PhonePe…"
                        value={form.bank_upi_app}
                        onChange={(e) => set('bank_upi_app', e.target.value)}
                      />
                    </FormField>
                    <FormField label="Cheque / UTR / Ref No.">
                      <Input
                        placeholder="Transaction reference"
                        className="font-data"
                        value={form.cheque_utr_ref_no}
                        onChange={(e) => set('cheque_utr_ref_no', e.target.value)}
                      />
                    </FormField>
                    <FormField label="Instrument Date">
                      <Input
                        type="date"
                        className="font-data"
                        value={form.instrument_date}
                        onChange={(e) => set('instrument_date', e.target.value)}
                      />
                    </FormField>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Card>

        {/* ── Section 4: Line Items Table ─────────────────────── */}
        <Card label="Particulars / Description">
          <div className="space-y-3">
            {/* Table header */}
            <div className="overflow-x-auto border border-hairline rounded-sm">
              <table className="w-full text-left font-body text-sm border-collapse">
                <thead className="bg-paper border-b border-hairline">
                  <tr>
                    <th className="py-3 px-3 text-[10px] uppercase tracking-widest text-muted font-semibold w-10 border-r border-hairline">
                      Sl.
                    </th>
                    <th className="py-3 px-3 text-[10px] uppercase tracking-widest text-muted font-semibold border-r border-hairline">
                      Particulars / Description of Expense or Work
                    </th>
                    <th className="py-3 px-3 text-[10px] uppercase tracking-widest text-muted font-semibold w-28 border-r border-hairline">
                      Ref / Qty
                    </th>
                    <th className="py-3 px-3 text-[10px] uppercase tracking-widest text-muted font-semibold w-36 text-right border-r border-hairline">
                      Amount (₹)
                    </th>
                    <th className="py-3 px-3 w-10" />
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {items.map((item, idx) => (
                      <motion.tr
                        key={idx}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.18 }}
                        className="border-b border-hairline last:border-b-0 hover:bg-paper/60 transition-colors"
                      >
                        <td className="py-2 px-3 border-r border-hairline font-data text-muted text-sm">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2 border-r border-hairline">
                          <input
                            className="w-full bg-transparent text-sm outline-none focus:bg-card/80 rounded px-1 py-0.5 text-ink placeholder:text-muted/40"
                            placeholder="Description of expense or work…"
                            value={item.particulars}
                            onChange={(e) => updateItem(idx, 'particulars', e.target.value)}
                          />
                        </td>
                        <td className="py-2 px-2 border-r border-hairline">
                          <input
                            className="w-full bg-transparent text-sm font-data outline-none focus:bg-card/80 rounded px-1 py-0.5 text-ink placeholder:text-muted/40"
                            placeholder="e.g. 10 bags"
                            value={item.ref_qty}
                            onChange={(e) => updateItem(idx, 'ref_qty', e.target.value)}
                          />
                        </td>
                        <td className="py-2 px-2 border-r border-hairline">
                          <div className="relative">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted font-data text-sm">₹</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="w-full bg-transparent text-sm font-data outline-none focus:bg-card/80 rounded pl-6 pr-1 py-0.5 text-right text-ink placeholder:text-muted/40"
                              placeholder="0.00"
                              value={item.amount}
                              onChange={(e) => updateItem(idx, 'amount', e.target.value)}
                            />
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          {items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItem(idx)}
                              className="text-muted hover:text-accent transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
                {/* Total row */}
                <tfoot>
                  <tr className="bg-paper border-t-2 border-ink">
                    <td colSpan={3} className="py-3 px-3 text-[10px] uppercase tracking-widest font-semibold text-muted border-r border-hairline">
                      Total
                    </td>
                    <td className="py-3 px-3 font-data font-semibold text-right text-ink border-r border-hairline">
                      ₹ {totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Add row button */}
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 text-xs uppercase tracking-widest font-semibold text-muted hover:text-ink transition-colors"
            >
              <Plus size={14} /> Add Row
            </button>
          </div>
        </Card>

        {/* ── Actions ─────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row gap-3 justify-end">
          <Button type="button" variant="secondary" onClick={() => navigate('/')}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save Voucher'}
          </Button>
        </div>
      </form>
    </div>
  )
}
