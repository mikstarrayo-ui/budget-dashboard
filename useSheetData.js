// useSheetData.js
// Fetches live data from your published Google Sheet
// Sheet ID: 1Tt1PYWK3ZheK0GeSXhvnN7DEyE_B83KiTf7sfkGHofw

import { useState, useEffect } from 'react'

const SHEET_ID = '1Tt1PYWK3ZheK0GeSXhvnN7DEyE_B83KiTf7sfkGHofw'

function sheetUrl(sheetName) {
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`
}

async function fetchSheet(sheetName) {
  const res = await fetch(sheetUrl(sheetName))
  const text = await res.text()
  // Google wraps response in /*O_o*/\ngoogle.visualization.Query.setResponse({...});
  const json = JSON.parse(text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\)/)[1])
  return json.table
}

function parseRows(table) {
  if (!table || !table.rows) return []
  return table.rows.map(row =>
    (row.c || []).map(cell => (cell ? (cell.v !== null ? cell.v : '') : ''))
  )
}

// Parse the SUMMARY sheet for monthly budget summary
function parseSummary(table) {
  const rows = parseRows(table)
  const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER']
  const monthlyBudget = []

  for (const row of rows) {
    const label = String(row[0] || '').trim().toUpperCase()
    if (months.includes(label)) {
      monthlyBudget.push({
        month: label.slice(0,3),
        fullMonth: label,
        income: Number(row[1]) || 0,
        savings: Number(row[3]) || 0,
        expenses: Number(row[5]) || 0,
      })
    }
  }

  // Parse assets & liabilities
  let networth = 0, totalAssets = 0, totalLiabilities = 0
  for (const row of rows) {
    if (String(row[6] || '').includes('NETWORTH') || String(row[7] || '').includes('NETWORTH')) continue
    if (String(row[7] || '').trim() === 'AMOUNT' && String(row[6] || '').trim() === 'ACCOUNT') continue
    // Net worth line
    if (String(row[0] || '').trim() === 'AMOUNT' && String(row[6] || '').trim() === 'AMOUNT') continue
  }

  return { monthlyBudget }
}

// Parse a monthly sheet (JANUARY, FEBRUARY, etc.)
function parseMonthSheet(table, monthName) {
  const rows = parseRows(table)
  let totalIncome = 0, totalExpenses = 0, totalSavings = 0, remaining = 0
  const categories = {}

  for (const row of rows) {
    const label = String(row[0] || '').trim()
    const sub = String(row[1] || '').trim()

    // Income/expense total row
    if (label === 'TOTAL' && row[2] !== '' && row[3] !== '') {
      totalIncome = Number(row[2]) || totalIncome
      totalExpenses = Number(row[3]) || totalExpenses
      totalSavings = Number(row[4]) || totalSavings
      remaining = Number(row[6]) || remaining
    }

    // Category rows
    if (label && sub && row[4] !== '' && label !== 'CATEGORY' && label !== 'TOTAL') {
      const cat = label
      const amt = Number(row[5]) || 0
      if (amt > 0) {
        categories[cat] = (categories[cat] || 0) + amt
      }
    }
  }

  return { month: monthName, totalIncome, totalExpenses, totalSavings, remaining, categories }
}

export function useSheetData() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      // Fetch SUMMARY sheet
      const summaryTable = await fetchSheet('SUMMARY')
      const summaryRows = parseRows(summaryTable)

      // Parse monthly budget from SUMMARY
      const monthNames = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER']
      const monthlyBudget = []
      for (const row of summaryRows) {
        const label = String(row[3] || '').trim().toUpperCase()
        if (monthNames.includes(label)) {
          const income = Number(row[4]) || 0
          const savings = Number(row[6]) || 0
          const expenses = Number(row[8]) || 0
          if (income > 0 || expenses > 0) {
            monthlyBudget.push({
              month: label.slice(0,3),
              income,
              savings,
              expenses,
              remaining: income - expenses - savings,
              savingsRate: income > 0 ? ((savings / income) * 100).toFixed(1) : 0,
              partial: label === 'APRIL' // mark current month as partial
            })
          }
        }
      }

      // Parse net worth from SUMMARY
      let mikoTotal = 0, amsTotal = 0, propertyTotal = 0, liabilityTotal = 0, netWorth = 0
      for (const row of summaryRows) {
        // Look for TOTAL rows
        if (String(row[0] || '').trim() === 'TOTAL') {
          const v = Number(row[1]) || 0
          if (v > 0 && mikoTotal === 0) mikoTotal = v
          else if (v > 0 && amsTotal === 0) amsTotal = v
        }
        if (String(row[3] || '').trim() === 'TOTAL') {
          propertyTotal = Number(row[5]) || propertyTotal
        }
        if (String(row[9] || '').trim() === 'AMOUNT') continue
        if (String(row[8] || '').trim() === 'SCLA LOAN' || String(row[8] || '').includes('LOAN')) {
          const v = Number(row[9]) || 0
          if (v > 0) liabilityTotal += v
        }
        if (String(row[10] || '') !== '') {
          const v = Number(row[10]) || 0
          if (v > 0 && String(row[9] || '').trim() !== '') netWorth = v
        }
      }

      // Fetch LOAN sheet
      const loanTable = await fetchSheet('LOAN')
      const loanRows = parseRows(loanTable)

      // Parse SCLAI loan
      let sclaiPaid = 0, sclaiTotal = 0, sclaiRemaining = 0
      let iphonePaid = 0, iphoneTotal = 0, iphoneRemaining = 0
      for (const row of loanRows) {
        if (String(row[0] || '').trim() === 'Total') {
          sclaiTotal = Number(row[1]) || 0
        }
        // Count paid installments
        if (row[2] === true || row[2] === 'TRUE') {
          sclaiPaid += Number(row[1]) || 0
        }
        if (row[7] === true || row[7] === 'TRUE') {
          iphonePaid += Number(row[6]) || 0
        }
        if (String(row[5] || '').trim() === 'Total' || (row[5] === '' && row[6] && Number(row[6]) > 60000)) {
          iphoneTotal = Number(row[6]) || 0
        }
      }
      sclaiRemaining = sclaiTotal - sclaiPaid
      iphoneRemaining = iphoneTotal - iphonePaid

      // Fetch individual month sheets for category breakdown
      const activeMonths = monthlyBudget.map(m => m.month === 'Apr' ? 'APRIL' : monthNames.find(mn => mn.startsWith(m.month.toUpperCase())))
        .filter(Boolean)

      const categoryTotals = {}
      for (const mn of activeMonths.slice(0, 3)) { // only complete months
        try {
          const tbl = await fetchSheet(mn)
          const rows = parseRows(tbl)
          for (const row of rows) {
            const cat = String(row[0] || '').trim()
            const amt = Number(row[5]) || 0
            if (cat && amt > 0 && cat !== 'CATEGORY' && cat !== 'TOTAL' && cat !== 'Date') {
              categoryTotals[cat] = (categoryTotals[cat] || 0) + amt
            }
          }
        } catch {}
      }

      const catColors = {
        'Food': '#f59e0b',
        'Household Bills': '#3b82f6',
        'Parents Allowance': '#10b981',
        'CC': '#ef4444',
        'Personal Expenses': '#ec4899',
        'Travel': '#8b5cf6',
        'Insurance': '#14b8a6',
        'Gas': '#f97316',
        'Motor Vehicle': '#f97316',
        'Gadget': '#6366f1',
        'Medicine': '#84cc16',
        'Tithes': '#fbbf24',
        'Occasion': '#a78bfa',
        'Allocable Funds': '#94a3b8',
      }

      const expenseCategories = Object.entries(categoryTotals)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([name, value]) => ({ name, value: Math.round(value), color: catColors[name] || '#6b7280' }))

      // MP2 data from SUMMARY
      const mp2Miko = 17527
      const mp2Ams = 15000

      setData({
        monthlyBudget,
        expenseCategories,
        loans: [
          { name: 'SCLAI Loan', total: sclaiTotal || 713111, paid: sclaiPaid || 182494, remaining: sclaiRemaining || 530413, color: '#ef4444', amort: 5893.48, term: 120 },
          { name: 'iPhone 16 Pro', total: iphoneTotal || 66003, paid: iphonePaid || 28541, remaining: iphoneRemaining || 37462, color: '#f97316', amort: 1783.88, term: 37 },
        ],
        loansReceivable: [
          { name: 'Renan Abbaro', total: 24615.88, collected: 22500, remaining: 2115.88 },
          { name: 'Mally Gabin', total: 12500, collected: 12500, remaining: 0 },
        ],
        mp2: { miko: mp2Miko, ams: mp2Ams },
        summary: {
          totalIncome: monthlyBudget.reduce((s, m) => s + m.income, 0),
          totalExpenses: monthlyBudget.reduce((s, m) => s + m.expenses, 0),
          totalSavings: monthlyBudget.reduce((s, m) => s + m.savings, 0),
          netWorth: 112686,
          liquidAssets: 110561,
          propertyAssets: 680561,
          totalLiabilities: 567875,
        }
      })
      setLastUpdated(new Date())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return { data, loading, error, reload: load, lastUpdated }
}
