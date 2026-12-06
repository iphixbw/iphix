import { useState, useEffect } from 'react'
import { supabase } from '../../supabase'
import toast from 'react-hot-toast'
import { formatLKR, timeAgo } from '../../lib/repairConstants'

const CATEGORIES = ['Rent', 'Electricity', 'Internet', 'Technician Salaries', 'Cleaning', 'Tools', 'Fuel', 'Tea/Mess', 'Donation', 'General Expenses', 'Staff Salary', 'Travelling', 'Stationary', 'Postage/Courier', 'Miscellaneous']

export default function RepairExpenses({ shop }) {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const monthStartStr = (() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10) })()
  const todayStr = new Date().toISOString().slice(0, 10)
  const [fromDate, setFromDate] = useState(monthStartStr)
  const [toDate, setToDate] = useState(todayStr)

  useEffect(() => { fetchExpenses() }, [shop?.id, fromDate, toDate])

  async function fetchExpenses() {
    setLoading(true)
    let q = supabase.from('repair_expenses').select('*').order('created_at', { ascending: false })
    if (shop?.id) q = q.eq('shop_id', shop.id)
    if (fromDate) q = q.gte('created_at', fromDate + 'T00:00:00')
    if (toDate) q = q.lte('created_at', toDate + 'T23:59:59.999')
    const { data } = await q
    setExpenses(data || [])
    setLoading(false)
  }

  // expenses is already filtered to [fromDate, toDate] at the query level, so
  // this total and the category breakdown below both reflect the selected
  // period, not a hardcoded "current month" — that stale concept is what
  // used to live here.
  const periodTotal = expenses.reduce((s, e) => s + (e.amount || 0), 0)
  const byCategory = {}
  expenses.forEach(e => { const c = e.category || 'Uncategorized'; byCategory[c] = (byCategory[c] || 0) + (e.amount || 0) })
  const categoryTotals = Object.entries(byCategory).sort((a, b) => b[1] - a[1])

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: '800', color: '#1c1917', margin: '0 0 4px' }}>Repair Expenses</h1>
          <p style={{ color: '#8a7a63', fontSize: '14px', margin: 0 }}>Total for period: <strong style={{ color: '#e11d48' }}>{formatLKR(periodTotal)}</strong></p>
        </div>
        <button onClick={() => setShowNew(true)}
          style={{ padding: '11px 22px', background: 'linear-gradient(135deg,#f0b23d,#d4881f)', color: '#1c1917', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: '800', fontSize: '14px' }}>
          + Add Expense
        </button>
      </div>

      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>From</label>
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ padding: '9px 12px', border: '1.5px solid #e7dfd3', borderRadius: '8px', fontSize: '13px' }} />
        </div>
        <div>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>To</label>
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ padding: '9px 12px', border: '1.5px solid #e7dfd3', borderRadius: '8px', fontSize: '13px' }} />
        </div>
        <button onClick={() => { const d = new Date(); d.setDate(1); setFromDate(d.toISOString().slice(0, 10)); setToDate(todayStr) }}
          style={{ padding: '9px 14px', background: '#fef3e2', color: '#d4881f', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}>This Month</button>
      </div>

      {!loading && categoryTotals.length > 0 && (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #f3ede4', padding: '18px 20px', marginBottom: '20px', maxWidth: '420px' }}>
          <div style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase', marginBottom: '10px' }}>By Category</div>
          {categoryTotals.map(([cat, amt]) => (
            <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px', borderBottom: '1px solid #f8f5f0' }}>
              <span style={{ fontWeight: '500' }}>{cat}</span>
              <span style={{ fontWeight: '700', color: '#e11d48' }}>{formatLKR(amt)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0 0', fontSize: '14px', borderTop: '2px solid #1c1917', marginTop: '4px' }}>
            <span style={{ fontWeight: '800' }}>Total</span>
            <span style={{ fontWeight: '800', color: '#e11d48' }}>{formatLKR(periodTotal)}</span>
          </div>
        </div>
      )}

      {loading ? <div style={{ padding: '60px', textAlign: 'center', color: '#a89478' }}>Loading...</div> : (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #f3ede4', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ background: '#fdf8f3', borderBottom: '2px solid #f3ede4' }}>
              {['Date', 'Category', 'Description', 'Amount', 'Payment'].map(h => <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: '10px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {expenses.map((e, i) => (
                <tr key={e.id} style={{ borderBottom: '1px solid #f8f5f0', background: i % 2 === 0 ? 'white' : '#fdfbf8' }}>
                  <td style={{ padding: '11px 14px', fontSize: '12px', color: '#78716c' }}>{timeAgo(e.created_at)}</td>
                  <td style={{ padding: '11px 14px', fontWeight: '600' }}>{e.category || '—'}</td>
                  <td style={{ padding: '11px 14px' }}>{e.description}</td>
                  <td style={{ padding: '11px 14px', fontWeight: '700', color: '#e11d48' }}>{formatLKR(e.amount)}</td>
                  <td style={{ padding: '11px 14px', fontSize: '12px', textTransform: 'capitalize' }}>{e.payment_method || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {expenses.length === 0 && <div style={{ padding: '48px', textAlign: 'center', color: '#a89478' }}>No expenses recorded yet.</div>}
        </div>
      )}

      {showNew && <NewExpenseModal shop={shop} onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); fetchExpenses() }} />}
    </div>
  )
}

function NewExpenseModal({ shop, onClose, onCreated }) {
  const [category, setCategory] = useState(CATEGORIES[0])
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [bankAccounts, setBankAccounts] = useState([])
  const [bankAccountId, setBankAccountId] = useState('')
  const [chequeNo, setChequeNo] = useState('')
  const [chequeDate, setChequeDate] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase.from('bank_accounts').select('id, name, bank_name, balance').order('name').then(({ data }) => setBankAccounts(data || []))
  }, [])

  async function handleSave() {
    const amt = parseFloat(amount)
    if (!description.trim()) return toast.error('Description is required')
    if (!amt || amt <= 0) return toast.error('Enter a valid amount')
    const needsBank = paymentMethod === 'bank_transfer' || paymentMethod === 'cheque'
    if (needsBank && !bankAccountId) return toast.error('Select a bank account')
    if (paymentMethod === 'cheque' && !chequeDate) return toast.error('Enter the cheque date')
    setSaving(true)
    try {
      const { error: expErr } = await supabase.from('repair_expenses').insert({ shop_id: shop?.id || null, category, description: description.trim(), amount: amt, payment_method: paymentMethod })
      if (expErr) throw expErr
      if (paymentMethod === 'cash') {
        await supabase.from('repair_cash_ledger').insert({ shop_id: shop?.id || null, type: 'expense', amount: -amt, reference: category, notes: description.trim() })
      } else if (paymentMethod === 'bank_transfer') {
        // Read the live balance so concurrent entries aren't overwritten
        const { data: acc } = await supabase.from('bank_accounts').select('balance').eq('id', bankAccountId).single()
        await supabase.from('bank_accounts').update({ balance: (acc?.balance || 0) - amt }).eq('id', bankAccountId)
        await supabase.from('bank_transactions').insert({ bank_account_id: bankAccountId, type: 'withdrawal', amount: amt, reference: `Repair expense: ${category}`, notes: description.trim() })
      } else if (paymentMethod === 'cheque') {
        // Cheque is pending; the balance moves when it is realized from the Bank page
        await supabase.from('bank_transactions').insert({ bank_account_id: bankAccountId, type: 'cheque_out', amount: amt, cheque_no: chequeNo || null, cheque_date: chequeDate, cheque_status: 'pending', reference: `Repair expense: ${category}`, notes: description.trim() })
      }
      toast.success('Expense added')
      onCreated()
    } catch (e) { toast.error('Failed: ' + e.message) }
    setSaving(false)
  }

  const inp = { width: '100%', padding: '9px 12px', border: '1.5px solid #e7dfd3', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(28,25,23,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
      <div style={{ background: 'white', borderRadius: '18px', padding: '24px', width: '100%', maxWidth: '400px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '800', margin: '0 0 16px', color: '#1c1917' }}>Add Expense</h3>
        <div style={{ marginBottom: '12px' }}>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>Category</label>
          <select style={inp} value={category} onChange={e => setCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ marginBottom: '12px' }}>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>Description</label>
          <input style={inp} value={description} onChange={e => setDescription(e.target.value)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
          <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>Amount</label><input type="number" style={inp} value={amount} onChange={e => setAmount(e.target.value)} /></div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>Payment</label>
            <select style={inp} value={paymentMethod} onChange={e => { setPaymentMethod(e.target.value); setBankAccountId(''); setChequeNo(''); setChequeDate('') }}>
              <option value="cash">Cash</option><option value="bank_transfer">Bank Transfer</option><option value="cheque">Cheque</option>
            </select>
          </div>
        </div>
        {(paymentMethod === 'bank_transfer' || paymentMethod === 'cheque') && (
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>Bank Account * {paymentMethod === 'cheque' ? '(cheque drawn from)' : '(paid from)'}</label>
            <select style={{ ...inp, borderColor: !bankAccountId ? '#fca5a5' : '#e7dfd3' }} value={bankAccountId} onChange={e => setBankAccountId(e.target.value)}>
              <option value="">Select account...</option>
              {bankAccounts.map(b => <option key={b.id} value={b.id}>{b.name}{b.bank_name ? ` — ${b.bank_name}` : ''}</option>)}
            </select>
          </div>
        )}
        {paymentMethod === 'cheque' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
            <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>Cheque No</label><input style={inp} value={chequeNo} onChange={e => setChequeNo(e.target.value)} /></div>
            <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#a89478', textTransform: 'uppercase' }}>Cheque Date *</label><input type="date" style={inp} value={chequeDate} onChange={e => setChequeDate(e.target.value)} /></div>
          </div>
        )}
        <div style={{ marginBottom: '6px' }} />
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={onClose} style={{ flex: 1, padding: '10px', background: '#f5f1ea', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', color: '#78716c' }}>Cancel</button>
          <button onClick={handleSave} disabled={saving} style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg,#f0b23d,#d4881f)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '800', color: '#1c1917' }}>{saving ? 'Saving...' : 'Add'}</button>
        </div>
      </div>
    </div>
  )
}
