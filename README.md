import { useState, useEffect } from 'react'
import Head from 'next/head'
import t_data from '../lib/translations'

const VAT_RATE = 0.15
const CURRENT_YEAR = new Date().getFullYear()
const YEARS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2]

function fmt(n) {
  return n.toLocaleString('en-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function Home() {
  const [lang, setLang] = useState('en')
  const [step, setStep] = useState('form') // 'form' | 'results'
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  // Form state
  const [sales, setSales] = useState('')
  const [purchases, setPurchases] = useState('')
  const [quarter, setQuarter] = useState('Q1')
  const [year, setYear] = useState(String(CURRENT_YEAR))
  const [overrideMode, setOverrideMode] = useState(false)
  const [outputVatOverride, setOutputVatOverride] = useState('')
  const [inputVatOverride, setInputVatOverride] = useState('')

  const t = t_data[lang]

  // Apply direction
  useEffect(() => {
    document.body.dir = t.dir
  }, [lang, t.dir])

  const salesNum = parseFloat(sales) || 0
  const purchasesNum = parseFloat(purchases) || 0
  const derivedOutputVat = salesNum * VAT_RATE
  const derivedInputVat = purchasesNum * VAT_RATE

  const quarterLabel = {
    Q1: t.q1, Q2: t.q2, Q3: t.q3, Q4: t.q4
  }[quarter]

  async function handleCalculate() {
    setLoading(true)
    try {
      const body = {
        total_sales: salesNum,
        total_purchases: purchasesNum,
        quarter,
        year,
      }
      if (overrideMode) {
        if (outputVatOverride !== '') body.output_vat_override = parseFloat(outputVatOverride)
        if (inputVatOverride !== '') body.input_vat_override = parseFloat(inputVatOverride)
      }

      const res = await fetch('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      setResult(data)
      setStep('results')
    } catch (err) {
      alert('Calculation failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setStep('form')
    setResult(null)
    setSales('')
    setPurchases('')
    setOverrideMode(false)
    setOutputVatOverride('')
    setInputVatOverride('')
  }

  async function downloadPDF() {
    if (!result) return
    // Dynamic import to avoid SSR issues
    const { default: jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

    // Header bar
    doc.setFillColor(0, 135, 90)
    doc.rect(0, 0, 210, 32, 'F')

    doc.setTextColor(255, 255, 255)
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text('VAT Return Summary', 20, 14)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text('Saudi Arabia - ZATCA Compliant', 20, 22)
    doc.text(`Generated: ${new Date().toLocaleDateString('en-SA')}`, 20, 28)

    // Period tag
    doc.setFillColor(255, 248, 225)
    doc.roundedRect(140, 8, 55, 16, 3, 3, 'F')
    doc.setTextColor(184, 134, 11)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(`${result.quarter} / ${result.year}`, 167.5, 18, { align: 'center' })

    // Summary table
    doc.setTextColor(9, 30, 66)
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.text('VAT Calculation', 20, 48)

    autoTable(doc, {
      startY: 54,
      head: [['Description', 'Amount (SAR)']],
      body: [
        ['Total Sales (excl. VAT)', `SAR ${fmt(result.total_sales)}`],
        ['Total Purchases (excl. VAT)', `SAR ${fmt(result.total_purchases)}`],
        ['', ''],
        ['Output VAT (15% on Sales)', `SAR ${fmt(result.output_vat)}`],
        ['Input VAT (15% on Purchases)', `SAR ${fmt(result.input_vat)}`],
      ],
      headStyles: { fillColor: [0, 135, 90], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 251, 252] },
      styles: { font: 'helvetica', fontSize: 11, cellPadding: 5 },
      columnStyles: { 1: { halign: 'right', font: 'courier' } },
      margin: { left: 20, right: 20 },
    })

    const finalY = doc.lastAutoTable.finalY + 10

    // Net VAT box
    const isPayable = result.status === 'payable'
    const isRefundable = result.status === 'refundable'
    const boxColor = isPayable ? [255, 235, 230] : isRefundable ? [227, 252, 247] : [244, 245, 247]
    const textColor = isPayable ? [222, 53, 11] : isRefundable ? [0, 102, 68] : [66, 82, 110]

    doc.setFillColor(...boxColor)
    doc.roundedRect(20, finalY, 170, 28, 4, 4, 'F')

    doc.setTextColor(...textColor)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    const label = isPayable ? 'NET VAT PAYABLE (Due to ZATCA)' : isRefundable ? 'NET VAT REFUNDABLE (Claim from ZATCA)' : 'NET VAT (No amount due)'
    doc.text(label, 30, finalY + 11)
    doc.setFontSize(16)
    doc.setFont('courier', 'bold')
    const sign = isRefundable ? '- ' : ''
    doc.text(`SAR ${sign}${fmt(Math.abs(result.net_vat))}`, 190, finalY + 20, { align: 'right' })

    // Formula note
    doc.setTextColor(122, 134, 154)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.text(`Formula: Output VAT (${fmt(result.output_vat)}) − Input VAT (${fmt(result.input_vat)}) = SAR ${fmt(result.net_vat)}`, 20, finalY + 42)

    // Footer
    doc.setFillColor(250, 251, 252)
    doc.rect(0, 272, 210, 25, 'F')
    doc.setTextColor(122, 134, 154)
    doc.setFontSize(8)
    doc.text('This document is for informational purposes only. Please verify with a certified tax advisor before filing.', 105, 281, { align: 'center' })
    doc.text('Saudi VAT Calculator · ZATCA Rate: 15%', 105, 287, { align: 'center' })

    doc.save(`VAT-Return-${result.quarter}-${result.year}.pdf`)
  }

  return (
    <>
      <Head>
        <title>VAT Calculator – Saudi Arabia</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Saudi Arabia VAT Return Calculator – ZATCA compliant" />
      </Head>

      <div className="app-shell">
        {/* Topbar */}
        <header className="topbar">
          <div className="logo">
            <div className="logo-icon">VAT</div>
            <div>
              <div className="logo-text">{t.appName}</div>
              <div className="logo-sub">{t.appSub}</div>
            </div>
          </div>
          <div className="lang-toggle">
            <button
              className={`lang-btn${lang === 'en' ? ' active' : ''}`}
              onClick={() => setLang('en')}
            >EN</button>
            <button
              className={`lang-btn${lang === 'ar' ? ' active' : ''}`}
              onClick={() => setLang('ar')}
            >عربي</button>
          </div>
        </header>

        <main className="main">
          {/* Hero */}
          <div className="hero">
            <div className="hero-badge">
              <span>🇸🇦</span>
              {t.badge}
            </div>
            <h1>{t.heroTitle}</h1>
            <p>{t.heroDesc}</p>
          </div>

          {step === 'form' && (
            <>
              {/* Reporting Period */}
              <div className="card">
                <div className="card-header">
                  <div className="card-icon gold">📅</div>
                  <div>
                    <div className="card-title">{t.periodSection}</div>
                  </div>
                </div>
                <div className="period-grid">
                  <div className="field">
                    <label>{t.quarter}</label>
                    <select value={quarter} onChange={e => setQuarter(e.target.value)}>
                      <option value="Q1">{t.q1}</option>
                      <option value="Q2">{t.q2}</option>
                      <option value="Q3">{t.q3}</option>
                      <option value="Q4">{t.q4}</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>{t.year}</label>
                    <select value={year} onChange={e => setYear(e.target.value)}>
                      {YEARS.map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Sales */}
              <div className="card">
                <div className="card-header">
                  <div className="card-icon green">📈</div>
                  <div>
                    <div className="card-title">{t.salesSection}</div>
                    <div className="card-subtitle">{t.salesSectionSub}</div>
                  </div>
                </div>
                <div className="field">
                  <label>{t.totalSales}</label>
                  <div className="input-wrap">
                    <span className="input-prefix">{t.sarPrefix}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={sales}
                      onChange={e => setSales(e.target.value)}
                    />
                  </div>
                  {salesNum > 0 && !overrideMode && (
                    <div className="vat-display">
                      <span>{t.vatOnSales}</span>
                      <strong>{t.sarPrefix} {fmt(derivedOutputVat)}</strong>
                    </div>
                  )}
                  {overrideMode && (
                    <div className="field" style={{marginTop: 12}}>
                      <label style={{fontSize:12}}>{t.vatOnSales}</label>
                      <div className="input-wrap">
                        <span className="input-prefix">{t.sarPrefix}</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder={fmt(derivedOutputVat)}
                          value={outputVatOverride}
                          onChange={e => setOutputVatOverride(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Purchases */}
              <div className="card">
                <div className="card-header">
                  <div className="card-icon gold">🛒</div>
                  <div>
                    <div className="card-title">{t.purchasesSection}</div>
                    <div className="card-subtitle">{t.purchasesSectionSub}</div>
                  </div>
                </div>
                <div className="field">
                  <label>{t.totalPurchases}</label>
                  <div className="input-wrap">
                    <span className="input-prefix">{t.sarPrefix}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={purchases}
                      onChange={e => setPurchases(e.target.value)}
                    />
                  </div>
                  {purchasesNum > 0 && !overrideMode && (
                    <div className="vat-display">
                      <span>{t.vatOnPurchases}</span>
                      <strong>{t.sarPrefix} {fmt(derivedInputVat)}</strong>
                    </div>
                  )}
                  {overrideMode && (
                    <div className="field" style={{marginTop: 12}}>
                      <label style={{fontSize:12}}>{t.vatOnPurchases}</label>
                      <div className="input-wrap">
                        <span className="input-prefix">{t.sarPrefix}</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder={fmt(derivedInputVat)}
                          value={inputVatOverride}
                          onChange={e => setInputVatOverride(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Override toggle */}
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: 'var(--ink-muted)', marginTop: 8 }}>
                  <input
                    type="checkbox"
                    checked={overrideMode}
                    onChange={e => setOverrideMode(e.target.checked)}
                    style={{ accentColor: 'var(--green)' }}
                  />
                  {t.overrideToggle}
                </label>
              </div>

              <button
                className="btn-primary"
                onClick={handleCalculate}
                disabled={loading || (salesNum === 0 && purchasesNum === 0)}
              >
                {loading ? '...' : <>🧮 {t.calculate}</>}
              </button>
            </>
          )}

          {step === 'results' && result && (
            <>
              {/* Results Card */}
              <div className="card">
                <div className="card-header">
                  <div className="card-icon green">📊</div>
                  <div>
                    <div className="card-title">{t.results}</div>
                    <div className="card-subtitle">
                      {t.resultsSub} <span className="period-tag">{result.quarter} / {result.year}</span>
                    </div>
                  </div>
                </div>

                {/* Grid */}
                <div className="result-grid">
                  <div className="result-item">
                    <div className="result-label">{t.totalSales}</div>
                    <div className="result-value">{fmt(result.total_sales)}</div>
                    <div className="result-sar">{t.sarPrefix}</div>
                  </div>
                  <div className="result-item">
                    <div className="result-label">{t.totalPurchases}</div>
                    <div className="result-value">{fmt(result.total_purchases)}</div>
                    <div className="result-sar">{t.sarPrefix}</div>
                  </div>
                  <div className="result-item" style={{background: 'var(--green-light)', borderColor: '#ABF5D1'}}>
                    <div className="result-label" style={{color: 'var(--green-dark)'}}>{t.outputVAT}</div>
                    <div className="result-value" style={{color: 'var(--green-dark)'}}>{fmt(result.output_vat)}</div>
                    <div className="result-sar">{t.sarPrefix}</div>
                  </div>
                  <div className="result-item" style={{background: 'var(--gold-light)', borderColor: '#FFE082'}}>
                    <div className="result-label" style={{color: 'var(--gold)'}}>{t.inputVAT}</div>
                    <div className="result-value" style={{color: 'var(--gold)'}}>{fmt(result.input_vat)}</div>
                    <div className="result-sar">{t.sarPrefix}</div>
                  </div>
                </div>

                {/* Formula */}
                <div className="formula-strip">
                  <span>{t.outputVAT}</span>
                  <span className="val">{fmt(result.output_vat)}</span>
                  <span className="op">−</span>
                  <span>{t.inputVAT}</span>
                  <span className="val">{fmt(result.input_vat)}</span>
                  <span className="op">=</span>
                  <span className="val">{fmt(result.net_vat)}</span>
                </div>

                {/* Net VAT */}
                <div className={`net-result ${result.status}`}>
                  <div>
                    <div className="net-label">
                      {result.status === 'payable' ? `⬆ ${t.netVAT}` : result.status === 'refundable' ? `⬇ ${t.netVATRef}` : t.netZero}
                    </div>
                    <div className="net-sub">
                      {result.status === 'payable' ? t.payableDesc : result.status === 'refundable' ? t.refundableDesc : t.zeroDesc}
                    </div>
                  </div>
                  <div style={{textAlign: lang === 'ar' ? 'left' : 'right'}}>
                    <div className="net-amount">
                      {result.status === 'refundable' ? '−' : ''}{fmt(Math.abs(result.net_vat))}
                    </div>
                    <div className="net-sar">{t.sarPrefix}</div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="btn-row">
                  <button className="btn-primary" onClick={downloadPDF}>
                    📄 {t.downloadPDF}
                  </button>
                  <button className="btn-secondary" onClick={handleReset}>
                    🔄 {t.startNew}
                  </button>
                </div>
              </div>

              <button className="reset-link" onClick={handleReset}>
                {t.resetBtn}
              </button>
            </>
          )}
        </main>

        <footer className="footer">
          {t.footer}
        </footer>
      </div>
    </>
  )
}
