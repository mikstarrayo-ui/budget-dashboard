import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend
} from 'recharts'
import { useSheetData } from './useSheetData'

const fmt = (v) => `₱${Number(v).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

const STYLES = {
  bg: '#080810',
  surface: '#10101e',
  card: '#14142a',
  border: '#1e1e3a',
  accent: '#7c6af7',
  accentGlow: '#7c6af733',
  text: '#e8e8f8',
  muted: '#5a5a8a',
  faint: '#1a1a32',
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: STYLES.card, border: `1px solid ${STYLES.border}`, borderRadius: 10, padding: '10px 16px', fontFamily: 'Outfit, sans-serif' }}>
      <p style={{ color: STYLES.muted, fontSize: 11, marginBottom: 6, letterSpacing: 1 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, margin: '3px 0', fontSize: 13 }}>
          {p.name}: {typeof p.value === 'number' ? fmt(Math.abs(p.value)) : p.value}
        </p>
      ))}
    </div>
  )
}

function Card({ children, style = {}, glow }) {
  return (
    <div style={{
      background: STYLES.card,
      border: `1px solid ${glow ? glow + '55' : STYLES.border}`,
      borderRadius: 18,
      padding: '22px 20px',
      boxShadow: glow ? `0 0 24px ${glow}18` : 'none',
      ...style
    }}>
      {children}
    </div>
  )
}

function SectionTitle({ children }) {
  return (
    <p style={{ margin: '0 0 18px', fontSize: 11, color: STYLES.muted, fontFamily: 'DM Mono, monospace', letterSpacing: 3, textTransform: 'uppercase' }}>
      {children}
    </p>
  )
}

function StatCard({ label, value, sub, color, emoji }) {
  return (
    <Card glow={color} style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -10, right: -10, fontSize: 48, opacity: 0.08 }}>{emoji}</div>
      <p style={{ fontSize: 10, color: STYLES.muted, letterSpacing: 2, textTransform: 'uppercase', margin: '0 0 8px', fontFamily: 'DM Mono, monospace' }}>{label}</p>
      <p style={{ fontSize: 22, fontWeight: 700, color, margin: '0 0 4px', fontFamily: 'DM Mono, monospace' }}>{value}</p>
      {sub && <p style={{ fontSize: 11, color: STYLES.muted, margin: 0 }}>{sub}</p>}
    </Card>
  )
}

function ProgressBar({ value, max, color, height = 8 }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div style={{ background: STYLES.faint, borderRadius: 99, height, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}99, ${color})`, height: '100%', borderRadius: 99, transition: 'width 1s ease' }} />
    </div>
  )
}

function LoadingScreen() {
  return (
    <div style={{ minHeight: '100vh', background: STYLES.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <div style={{ width: 48, height: 48, border: `3px solid ${STYLES.border}`, borderTop: `3px solid ${STYLES.accent}`, borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <p style={{ color: STYLES.muted, fontFamily: 'Outfit, sans-serif', fontSize: 14 }}>Fetching your Google Sheet...</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}

function ErrorScreen({ error, reload }) {
  return (
    <div style={{ minHeight: '100vh', background: STYLES.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
      <div style={{ fontSize: 48 }}>⚠️</div>
      <p style={{ color: '#ef4444', fontFamily: 'Outfit, sans-serif', fontSize: 16, fontWeight: 600 }}>Could not load sheet data</p>
      <p style={{ color: STYLES.muted, fontFamily: 'Outfit, sans-serif', fontSize: 13, textAlign: 'center', maxWidth: 340 }}>
        Make sure your Google Sheet is published to web. Go to <strong style={{ color: STYLES.text }}>File → Share → Publish to web</strong> in Google Sheets, then try again.
      </p>
      <p style={{ color: STYLES.muted, fontFamily: 'DM Mono, monospace', fontSize: 11, background: STYLES.faint, padding: '8px 14px', borderRadius: 8 }}>{error}</p>
      <button onClick={reload} style={{ background: STYLES.accent, color: '#fff', border: 'none', borderRadius: 10, padding: '10px 24px', cursor: 'pointer', fontFamily: 'Outfit, sans-serif', fontSize: 14 }}>
        Try Again
      </button>
    </div>
  )
}

const TABS = [
  { id: 'overview', label: 'Overview', emoji: '📊' },
  { id: 'expenses', label: 'Expenses', emoji: '💸' },
  { id: 'loans', label: 'Loans', emoji: '🏦' },
  { id: 'savings', label: 'Savings', emoji: '📈' },
]

export default function App() {
  const { data, loading, error, reload, lastUpdated } = useSheetData()
  const [tab, setTab] = useState('overview')

  if (loading) return <LoadingScreen />
  if (error) return <ErrorScreen error={error} reload={reload} />

  const { monthlyBudget, expenseCategories, loans, loansReceivable, mp2, summary } = data
  const savingsRateData = monthlyBudget.map(m => ({
    month: m.month + (m.partial ? '*' : ''),
    rate: m.income > 0 ? parseFloat(((m.savings / m.income) * 100).toFixed(1)) : 0,
    partial: m.partial,
  }))

  return (
    <div style={{ background: STYLES.bg, minHeight: '100vh', fontFamily: 'Outfit, sans-serif', color: STYLES.text, padding: '0 0 40px' }}>

      {/* Header */}
      <div style={{ background: `linear-gradient(180deg, #0d0d22 0%, ${STYLES.bg} 100%)`, padding: '32px 20px 24px', borderBottom: `1px solid ${STYLES.border}`, textAlign: 'center', position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, #7c6af7, #c084fc, #7c6af7)` }} />
        <p style={{ fontSize: 10, color: STYLES.accent, letterSpacing: 5, textTransform: 'uppercase', margin: '0 0 8px', fontFamily: 'DM Mono, monospace' }}>Miko & Ams · 2026</p>
        <h1 style={{ fontSize: 30, fontWeight: 400, margin: '0 0 6px', fontFamily: 'DM Serif Display, serif', background: 'linear-gradient(135deg, #c4bff5, #e0d9ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Budget Dashboard
        </h1>
        <p style={{ fontSize: 11, color: STYLES.muted, margin: 0, fontFamily: 'DM Mono, monospace' }}>
          {lastUpdated ? `Last synced ${lastUpdated.toLocaleTimeString()}` : 'Live from Google Sheets'}
        </p>
        <button onClick={reload} style={{ marginTop: 10, background: STYLES.faint, border: `1px solid ${STYLES.border}`, color: STYLES.muted, borderRadius: 8, padding: '5px 14px', cursor: 'pointer', fontSize: 11, fontFamily: 'DM Mono, monospace', letterSpacing: 1 }}>
          ↻ REFRESH
        </button>
      </div>

      <div style={{ padding: '20px 16px 0', maxWidth: 520, margin: '0 auto' }}>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 22, background: STYLES.surface, borderRadius: 14, padding: 5 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: '8px 4px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: tab === t.id ? `linear-gradient(135deg, #5b50d6, #7c6af7)` : 'transparent',
              color: tab === t.id ? '#fff' : STYLES.muted,
              fontFamily: 'Outfit, sans-serif', fontSize: 11, fontWeight: tab === t.id ? 600 : 400,
              transition: 'all 0.2s', boxShadow: tab === t.id ? '0 2px 12px #7c6af744' : 'none',
            }}>
              <span style={{ display: 'block', fontSize: 16 }}>{t.emoji}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW ── */}
        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <StatCard label="Total Income" value={fmt(summary.totalIncome)} sub="Jan–Apr" color="#10b981" emoji="💰" />
              <StatCard label="Total Expenses" value={fmt(summary.totalExpenses)} sub="Jan–Apr" color="#ef4444" emoji="💸" />
              <StatCard label="Total Saved" value={fmt(summary.totalSavings)} sub={`${((summary.totalSavings/summary.totalIncome)*100).toFixed(1)}% rate`} color="#7c6af7" emoji="🏦" />
              <StatCard label="Net Worth" value={fmt(summary.netWorth)} sub="Assets − Loans" color="#f59e0b" emoji="📈" />
            </div>

            <Card>
              <SectionTitle>Income vs Expenses vs Savings</SectionTitle>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthlyBudget} barSize={16} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke={STYLES.faint} />
                  <XAxis dataKey="month" tick={{ fill: STYLES.muted, fontSize: 11, fontFamily: 'DM Mono, monospace' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: STYLES.muted, fontSize: 10, fontFamily: 'DM Mono, monospace' }} axisLine={false} tickLine={false} tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4,4,0,0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4,4,0,0]} />
                  <Bar dataKey="savings" name="Savings" fill="#7c6af7" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
              <p style={{ fontSize: 10, color: STYLES.muted, textAlign: 'center', marginTop: 8, fontFamily: 'DM Mono, monospace' }}>
                * April data is partial — 2nd quincena & BCA still pending
              </p>
            </Card>

            <Card>
              <SectionTitle>Net Worth Breakdown</SectionTitle>
              {[
                { label: 'Liquid Cash (Banks)', value: summary.liquidAssets, max: summary.liquidAssets + summary.propertyAssets, color: '#10b981' },
                { label: 'Properties & Physical Assets', value: summary.propertyAssets, max: summary.liquidAssets + summary.propertyAssets, color: '#3b82f6' },
                { label: 'Total Liabilities', value: summary.totalLiabilities, max: summary.liquidAssets + summary.propertyAssets, color: '#ef4444' },
              ].map((item, i) => (
                <div key={i} style={{ marginBottom: i < 2 ? 14 : 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: STYLES.muted }}>{item.label}</span>
                    <span style={{ fontSize: 12, color: item.color, fontFamily: 'DM Mono, monospace' }}>{fmt(item.value)}</span>
                  </div>
                  <ProgressBar value={item.value} max={item.max} color={item.color} />
                </div>
              ))}
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${STYLES.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: STYLES.muted }}>True Net Worth</span>
                <span style={{ fontSize: 20, fontWeight: 700, color: '#f59e0b', fontFamily: 'DM Mono, monospace' }}>{fmt(summary.netWorth)}</span>
              </div>
            </Card>
          </div>
        )}

        {/* ── EXPENSES ── */}
        {tab === 'expenses' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card>
              <SectionTitle>Spending by Category (Jan–Mar)</SectionTitle>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={expenseCategories} cx="50%" cy="50%" innerRadius={58} outerRadius={90} dataKey="value" paddingAngle={2}>
                    {expenseCategories.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', marginTop: 10 }}>
                {expenseCategories.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: c.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 11, color: STYLES.muted, flex: 1 }}>{c.name}</span>
                    <span style={{ fontSize: 11, color: c.color, fontFamily: 'DM Mono, monospace' }}>₱{(c.value/1000).toFixed(1)}k</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <SectionTitle>Monthly Expense Trend</SectionTitle>
              <ResponsiveContainer width="100%" height={190}>
                <LineChart data={monthlyBudget}>
                  <CartesianGrid strokeDasharray="3 3" stroke={STYLES.faint} />
                  <XAxis dataKey="month" tick={{ fill: STYLES.muted, fontSize: 11, fontFamily: 'DM Mono, monospace' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: STYLES.muted, fontSize: 10, fontFamily: 'DM Mono, monospace' }} axisLine={false} tickLine={false} tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" strokeWidth={2.5} dot={{ fill: '#ef4444', r: 5, strokeWidth: 0 }} />
                  <Line type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} strokeDasharray="6 3" dot={{ fill: '#10b981', r: 5, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <SectionTitle>Monthly Breakdown</SectionTitle>
              {monthlyBudget.map((m, i) => (
                <div key={i} style={{ paddingBottom: i < monthlyBudget.length - 1 ? 14 : 0, marginBottom: i < monthlyBudget.length - 1 ? 14 : 0, borderBottom: i < monthlyBudget.length - 1 ? `1px solid ${STYLES.border}` : 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, color: STYLES.text, fontWeight: 600 }}>
                      {m.month}{m.partial ? <span style={{ color: '#f59e0b', fontSize: 10, marginLeft: 4 }}>PARTIAL</span> : ''}
                    </span>
                    <span style={{ fontSize: 12, color: STYLES.muted, fontFamily: 'DM Mono, monospace' }}>{fmt(m.expenses)} spent</span>
                  </div>
                  <ProgressBar value={m.expenses} max={m.income} color={m.expenses / m.income > 0.85 ? '#ef4444' : m.expenses / m.income > 0.7 ? '#f59e0b' : '#10b981'} height={6} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                    <span style={{ fontSize: 10, color: STYLES.muted }}>Income: {fmt(m.income)}</span>
                    <span style={{ fontSize: 10, color: STYLES.muted }}>{m.income > 0 ? ((m.expenses/m.income)*100).toFixed(0) : 0}% of income</span>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* ── LOANS ── */}
        {tab === 'loans' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card>
              <SectionTitle>Loan Payoff Progress</SectionTitle>
              {loans.map((loan, i) => {
                const pct = ((loan.paid / loan.total) * 100).toFixed(1)
                return (
                  <div key={i} style={{ marginBottom: i < loans.length - 1 ? 22 : 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: STYLES.text }}>{loan.name}</span>
                      <span style={{ fontSize: 11, color: loan.color, fontFamily: 'DM Mono, monospace' }}>{pct}% paid</span>
                    </div>
                    <ProgressBar value={loan.paid} max={loan.total} color={loan.color} height={12} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                      <span style={{ fontSize: 11, color: '#10b981', fontFamily: 'DM Mono, monospace' }}>Paid: {fmt(loan.paid)}</span>
                      <span style={{ fontSize: 11, color: '#ef4444', fontFamily: 'DM Mono, monospace' }}>Left: {fmt(loan.remaining)}</span>
                    </div>
                  </div>
                )
              })}
            </Card>

            <Card glow="#ef4444">
              <SectionTitle>⚠️ SCLAI Loan Details</SectionTitle>
              {[
                ['Bi-monthly Amortization', fmt(5893.48)],
                ['Estimated Monthly Cost', fmt(11787)],
                ['Total Term', '120 payments'],
                ['Payments Completed', `30 of 120`],
                ['Outstanding Balance', fmt(530413)],
                ['Est. Full Payoff', '~2031'],
              ].map(([k, v], i, arr) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: i < arr.length - 1 ? `1px solid ${STYLES.border}` : 'none' }}>
                  <span style={{ fontSize: 12, color: STYLES.muted }}>{k}</span>
                  <span style={{ fontSize: 12, color: STYLES.text, fontFamily: 'DM Mono, monospace' }}>{v}</span>
                </div>
              ))}
            </Card>

            <Card glow="#10b981">
              <SectionTitle>✅ Loans Receivable</SectionTitle>
              {loansReceivable.map((l, i) => (
                <div key={i} style={{ marginBottom: i < loansReceivable.length - 1 ? 18 : 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, color: STYLES.text, fontWeight: 600 }}>{l.name}</span>
                    <span style={{ fontSize: 11, color: l.remaining === 0 ? '#10b981' : '#f59e0b', fontFamily: 'DM Mono, monospace' }}>
                      {l.remaining === 0 ? '✓ Fully Collected' : `${fmt(l.remaining)} left`}
                    </span>
                  </div>
                  <ProgressBar value={l.collected} max={l.total} color={l.remaining === 0 ? '#10b981' : '#f59e0b'} height={8} />
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* ── SAVINGS ── */}
        {tab === 'savings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <StatCard label="Total Saved" value={fmt(summary.totalSavings)} sub="Jan–Apr" color="#7c6af7" emoji="💜" />
              <StatCard label="Avg Savings Rate" value={`${((summary.totalSavings/summary.totalIncome)*100).toFixed(1)}%`} sub="Target: 20%+" color="#10b981" emoji="🎯" />
            </div>

            <Card>
              <SectionTitle>Monthly Savings Rate (%)</SectionTitle>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart data={savingsRateData} barSize={36}>
                  <CartesianGrid strokeDasharray="3 3" stroke={STYLES.faint} />
                  <XAxis dataKey="month" tick={{ fill: STYLES.muted, fontSize: 11, fontFamily: 'DM Mono, monospace' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: STYLES.muted, fontSize: 10, fontFamily: 'DM Mono, monospace' }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip formatter={v => `${v}%`} />
                  <Bar dataKey="rate" name="Savings Rate" radius={[6,6,0,0]}>
                    {savingsRateData.map((entry, i) => (
                      <Cell key={i} fill={entry.rate >= 20 ? '#10b981' : entry.rate >= 13 ? '#f59e0b' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', gap: 14, marginTop: 12, justifyContent: 'center' }}>
                {[['#10b981','≥20% Great'],['#f59e0b','13–20% OK'],['#ef4444','<13% Low']].map(([c,l]) => (
                  <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div style={{ width: 8, height: 8, background: c, borderRadius: 2 }} />
                    <span style={{ fontSize: 10, color: STYLES.muted, fontFamily: 'DM Mono, monospace' }}>{l}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card glow="#7c6af7">
              <SectionTitle>🏛️ MP2 Pag-IBIG Savings</SectionTitle>
              <p style={{ fontSize: 11, color: STYLES.muted, margin: '-10px 0 16px', fontFamily: 'DM Mono, monospace' }}>Long-term gov't savings · both accounts</p>
              {[
                { name: "Miko's MP2", balance: mp2.miko, monthly: 1000 },
                { name: "Ams' MP2", balance: mp2.ams, monthly: 1000 },
              ].map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: i === 0 ? `1px solid ${STYLES.border}` : 'none' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: 13, color: STYLES.text, fontWeight: 600 }}>{m.name}</p>
                    <p style={{ margin: '2px 0 0', fontSize: 11, color: STYLES.muted, fontFamily: 'DM Mono, monospace' }}>+{fmt(m.monthly)}/month</p>
                  </div>
                  <span style={{ fontSize: 18, fontWeight: 700, color: '#7c6af7', fontFamily: 'DM Mono, monospace' }}>{fmt(m.balance)}</span>
                </div>
              ))}
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${STYLES.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: STYLES.muted }}>Combined MP2 Balance</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: '#7c6af7', fontFamily: 'DM Mono, monospace' }}>{fmt(mp2.miko + mp2.ams)}</span>
              </div>
            </Card>

            <Card>
              <SectionTitle>Monthly Savings Detail</SectionTitle>
              {monthlyBudget.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: i < monthlyBudget.length - 1 ? `1px solid ${STYLES.border}` : 'none' }}>
                  <span style={{ fontSize: 13, color: STYLES.text }}>
                    {m.month} {m.partial && <span style={{ fontSize: 9, color: '#f59e0b', background: '#f59e0b22', padding: '1px 5px', borderRadius: 4, marginLeft: 4 }}>PARTIAL</span>}
                  </span>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ margin: 0, fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#7c6af7' }}>{fmt(m.savings)}</p>
                    <p style={{ margin: 0, fontSize: 10, color: STYLES.muted, fontFamily: 'DM Mono, monospace' }}>{m.income > 0 ? ((m.savings/m.income)*100).toFixed(1) : 0}% of income</p>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: 28, textAlign: 'center' }}>
          <p style={{ fontSize: 10, color: STYLES.muted, fontFamily: 'DM Mono, monospace', letterSpacing: 1 }}>
            LIVE · BUDGET_TRACKER_2026 · Google Sheets
          </p>
        </div>
      </div>
    </div>
  )
}
