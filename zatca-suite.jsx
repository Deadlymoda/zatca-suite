import { useState, useCallback } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const VAT_RATE = 0.15;
const ZAKAT_RATE = 0.025;
const ZAKAT_GREGORIAN_RATE = 0.02575;
const CIT_RATE = 0.20;

const WHT_RATES = [
  { id: "dividends",       label: "Dividends",                    labelAr: "توزيعات الأرباح",            rate: 0.05,  example: "Profit distributions to foreign shareholders" },
  { id: "interest",        label: "Interest",                     labelAr: "الفوائد",                    rate: 0.05,  example: "Loan interest to non-residents" },
  { id: "royalties",       label: "Royalties & Licenses",         labelAr: "حقوق الملكية والتراخيص",    rate: 0.15,  example: "IP licensing fees, franchise fees" },
  { id: "technical",       label: "Technical & Consulting",       labelAr: "الخدمات الفنية والاستشارية", rate: 0.05,  example: "IT services, engineering consulting" },
  { id: "management",      label: "Management Fees",              labelAr: "رسوم الإدارة",               rate: 0.20,  example: "HQ management charges, shared services" },
  { id: "rent",            label: "Equipment Rent / Lease",       labelAr: "إيجار المعدات",              rate: 0.05,  example: "Rental of machinery, vehicles" },
  { id: "insurance",       label: "Insurance & Reinsurance",      labelAr: "التأمين وإعادة التأمين",    rate: 0.05,  example: "Insurance premiums to foreign companies" },
  { id: "air",             label: "Air Tickets & Freight",        labelAr: "تذاكر الطيران والشحن",      rate: 0.05,  example: "Freight paid to foreign carriers" },
  { id: "transport",       label: "Land Transportation",          labelAr: "النقل البري",                rate: 0.15,  example: "Transport services to non-residents" },
  { id: "other",           label: "Other Services",               labelAr: "خدمات أخرى",                 rate: 0.15,  example: "Any other Saudi-sourced payments" },
];

const QUARTERS = ["Q1","Q2","Q3","Q4"];
const CURRENT_YEAR = 2026;
const YEARS = [2026, 2025, 2024, 2023];

function fmt(n, dec = 2) {
  return (parseFloat(n) || 0).toLocaleString("en-SA", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}
function pct(n) { return ((parseFloat(n)||0)*100).toFixed(1) + "%"; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// ─── STYLES ──────────────────────────────────────────────────────────────────
const STYLE = `
@import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

:root {
  --bg: #0D1117;
  --bg2: #161B22;
  --bg3: #1C2330;
  --border: #30363D;
  --border2: #21262D;
  --green: #3FB950;
  --green-dim: #238636;
  --green-glow: rgba(63,185,80,0.15);
  --gold: #D4A017;
  --gold-dim: #9E6A03;
  --gold-glow: rgba(212,160,23,0.12);
  --red: #F85149;
  --red-dim: #B91C1C;
  --red-glow: rgba(248,81,73,0.12);
  --blue: #58A6FF;
  --blue-dim: #1F6FEB;
  --purple: #BC8CFF;
  --text: #E6EDF3;
  --text2: #8B949E;
  --text3: #6E7681;
  --mono: 'JetBrains Mono', monospace;
  --sans: 'Tajawal', system-ui, sans-serif;
  --radius: 8px;
  --radius-lg: 12px;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: var(--bg); color: var(--text); font-family: var(--sans); -webkit-font-smoothing: antialiased; }

.app { min-height: 100vh; display: flex; flex-direction: column; }

/* ── TOP BAR ── */
.topbar {
  background: var(--bg2);
  border-bottom: 1px solid var(--border);
  padding: 0 20px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky; top: 0; z-index: 50;
}
.logo { display: flex; align-items: center; gap: 10px; }
.logo-mark {
  width: 30px; height: 30px;
  background: linear-gradient(135deg, var(--green-dim), var(--green));
  border-radius: 6px;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--mono); font-size: 11px; font-weight: 600; color: #fff;
}
.logo-name { font-size: 15px; font-weight: 700; color: var(--text); letter-spacing: -0.3px; }
.logo-sub { font-size: 11px; color: var(--text3); margin-top: 1px; }
.topbar-right { display: flex; align-items: center; gap: 10px; }
.lang-pill {
  display: flex; gap: 2px;
  background: var(--bg3); border: 1px solid var(--border); border-radius: 20px; padding: 3px;
}
.lang-btn {
  padding: 3px 10px; border: none; background: transparent;
  border-radius: 14px; font-size: 12px; font-weight: 600; cursor: pointer;
  color: var(--text2); transition: all .15s; font-family: var(--sans);
}
.lang-btn.on { background: var(--border); color: var(--text); }
.badge-pill {
  background: var(--green-glow); color: var(--green);
  border: 1px solid rgba(63,185,80,.3);
  border-radius: 20px; padding: 3px 10px; font-size: 11px; font-weight: 600;
}

/* ── NAV TABS ── */
.nav-tabs {
  background: var(--bg2);
  border-bottom: 1px solid var(--border);
  padding: 0 20px;
  display: flex; gap: 2px;
  overflow-x: auto;
}
.nav-tab {
  padding: 12px 16px;
  border: none; background: transparent; cursor: pointer;
  font-family: var(--sans); font-size: 13px; font-weight: 500;
  color: var(--text2);
  border-bottom: 2px solid transparent;
  white-space: nowrap;
  transition: all .15s;
  display: flex; align-items: center; gap: 6px;
}
.nav-tab:hover { color: var(--text); }
.nav-tab.on { color: var(--green); border-bottom-color: var(--green); }
.tab-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: .6; }

/* ── MAIN ── */
.main { flex: 1; max-width: 860px; margin: 0 auto; padding: 28px 16px 80px; width: 100%; }

/* ── MODULE HEADER ── */
.mod-header { margin-bottom: 28px; }
.mod-eyebrow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: var(--text3); margin-bottom: 6px; }
.mod-title { font-size: clamp(20px, 4vw, 28px); font-weight: 800; color: var(--text); letter-spacing: -0.5px; margin-bottom: 6px; }
.mod-desc { font-size: 14px; color: var(--text2); max-width: 560px; line-height: 1.6; }

/* ── CARD ── */
.card {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 22px;
  margin-bottom: 16px;
}
.card-head {
  display: flex; align-items: center; gap: 10px;
  margin-bottom: 20px; padding-bottom: 14px;
  border-bottom: 1px solid var(--border2);
}
.card-icon {
  width: 32px; height: 32px; border-radius: 7px;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; flex-shrink: 0;
}
.ci-green { background: var(--green-glow); }
.ci-gold  { background: var(--gold-glow); }
.ci-red   { background: var(--red-glow); }
.ci-blue  { background: rgba(88,166,255,.1); }
.card-title { font-size: 14px; font-weight: 700; color: var(--text); }
.card-sub   { font-size: 12px; color: var(--text3); margin-top: 2px; }

/* ── FORM ── */
.field { margin-bottom: 16px; }
.field label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: var(--text2); margin-bottom: 6px; }
.iw { position: relative; }
.ipfx { position: absolute; top: 50%; transform: translateY(-50%); left: 12px; font-size: 11px; font-weight: 600; color: var(--text3); font-family: var(--mono); pointer-events: none; }
input[type=number], input[type=text], select, textarea {
  width: 100%;
  background: var(--bg3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 10px 12px 10px 44px;
  font-size: 14px;
  color: var(--text);
  font-family: var(--mono);
  transition: border-color .15s, box-shadow .15s;
  -moz-appearance: textfield;
}
input[type=number]::-webkit-outer-spin-button,
input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
input[type=number]:focus, input[type=text]:focus, select:focus, textarea:focus {
  outline: none;
  border-color: var(--green-dim);
  box-shadow: 0 0 0 3px var(--green-glow);
}
select {
  padding-left: 12px;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%238B949E' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 10px center;
  cursor: pointer;
}
textarea { padding: 10px 12px; resize: vertical; min-height: 80px; }
.no-pfx { padding-left: 12px !important; }

.fg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.fg3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }

/* auto-calc preview */
.preview-strip {
  margin-top: 8px; padding: 8px 12px;
  background: var(--green-glow); border: 1px solid rgba(63,185,80,.2);
  border-radius: 6px; font-size: 12px; color: var(--green);
  font-family: var(--mono); display: flex; justify-content: space-between; align-items: center;
}

/* ── BUTTONS ── */
.btn { border: none; border-radius: var(--radius); cursor: pointer; font-family: var(--sans); font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 7px; transition: all .15s; }
.btn-green { background: var(--green-dim); color: #fff; padding: 12px 22px; font-size: 14px; width: 100%; }
.btn-green:hover { background: var(--green); }
.btn-green:disabled { opacity: .4; cursor: not-allowed; }
.btn-outline { background: transparent; border: 1px solid var(--border); color: var(--text2); padding: 10px 18px; font-size: 13px; width: 100%; }
.btn-outline:hover { border-color: var(--text3); color: var(--text); }
.btn-gold { background: var(--gold-dim); color: #fff; padding: 11px 18px; font-size: 13px; }
.btn-gold:hover { background: var(--gold); }
.btn-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

/* ── RESULTS ── */
.rg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
.rg4 { display: grid; grid-template-columns: repeat(4,1fr); gap: 10px; margin-bottom: 14px; }
.rbox {
  background: var(--bg3); border: 1px solid var(--border2);
  border-radius: var(--radius); padding: 14px;
}
.rbox.green { background: var(--green-glow); border-color: rgba(63,185,80,.25); }
.rbox.gold  { background: var(--gold-glow);  border-color: rgba(212,160,23,.25); }
.rbox.red   { background: var(--red-glow);   border-color: rgba(248,81,73,.25); }
.rbox.blue  { background: rgba(88,166,255,.08); border-color: rgba(88,166,255,.2); }
.rl { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .6px; color: var(--text3); margin-bottom: 6px; }
.rbox.green .rl { color: var(--green); }
.rbox.gold  .rl { color: var(--gold); }
.rbox.red   .rl { color: var(--red); }
.rbox.blue  .rl { color: var(--blue); }
.rv { font-size: 20px; font-weight: 700; font-family: var(--mono); color: var(--text); line-height: 1.2; }
.rbox.green .rv { color: var(--green); }
.rbox.gold  .rv { color: var(--gold); }
.rbox.red   .rv { color: var(--red); }
.rbox.blue  .rv { color: var(--blue); }
.rsar { font-size: 10px; color: var(--text3); margin-top: 2px; }

.net-box {
  border-radius: 10px; padding: 18px 22px;
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  margin-bottom: 16px;
}
.net-box.payable  { background: var(--red-glow);   border: 1px solid rgba(248,81,73,.3); }
.net-box.refund   { background: var(--green-glow);  border: 1px solid rgba(63,185,80,.3); }
.net-box.zero     { background: var(--bg3);          border: 1px solid var(--border2); }
.net-box.zakat    { background: var(--gold-glow);    border: 1px solid rgba(212,160,23,.3); }
.net-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; margin-bottom: 4px; }
.net-box.payable  .net-label { color: var(--red); }
.net-box.refund   .net-label { color: var(--green); }
.net-box.zero     .net-label { color: var(--text3); }
.net-box.zakat    .net-label { color: var(--gold); }
.net-desc { font-size: 12px; color: var(--text2); }
.net-amt { font-size: 28px; font-weight: 700; font-family: var(--mono); line-height: 1; }
.net-box.payable  .net-amt { color: var(--red); }
.net-box.refund   .net-amt { color: var(--green); }
.net-box.zero     .net-amt { color: var(--text3); }
.net-box.zakat    .net-amt { color: var(--gold); }
.net-curr { font-size: 11px; color: var(--text3); margin-top: 3px; text-align: right; }

.formula {
  background: var(--bg3); border: 1px solid var(--border2); border-radius: 8px;
  padding: 10px 14px; display: flex; align-items: center; justify-content: center;
  gap: 8px; font-family: var(--mono); font-size: 12px; color: var(--text3);
  flex-wrap: wrap; margin-bottom: 14px;
}
.formula .v { color: var(--text); font-weight: 600; }
.formula .op { color: var(--text3); }

/* ── WHT TABLE ── */
.wht-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.wht-table th { text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: var(--text3); padding: 8px 10px; border-bottom: 1px solid var(--border); }
.wht-table td { padding: 10px 10px; border-bottom: 1px solid var(--border2); vertical-align: top; }
.wht-table tr:last-child td { border-bottom: none; }
.wht-table tr:hover td { background: var(--bg3); }
.rate-badge {
  display: inline-block; padding: 2px 8px; border-radius: 12px;
  font-family: var(--mono); font-size: 12px; font-weight: 600;
}
.rate-5  { background: rgba(63,185,80,.12); color: var(--green); border: 1px solid rgba(63,185,80,.25); }
.rate-15 { background: rgba(212,160,23,.12); color: var(--gold); border: 1px solid rgba(212,160,23,.25); }
.rate-20 { background: rgba(248,81,73,.12); color: var(--red); border: 1px solid rgba(248,81,73,.25); }

/* ── WHT CALCULATOR ── */
.wht-calc-grid { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px; align-items: end; margin-bottom: 8px; }
.wht-result-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--bg3); border: 1px solid var(--border2); border-radius: 6px; margin-bottom: 6px; font-size: 13px; }
.wht-result-row .label { color: var(--text2); }
.wht-result-row .amount { font-family: var(--mono); font-weight: 600; color: var(--text); }
.wht-result-row .amount.red { color: var(--red); }
.wht-result-row .amount.green { color: var(--green); }
.wht-total { background: var(--gold-glow); border: 1px solid rgba(212,160,23,.3); border-radius: 8px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; }
.wht-total .tl { font-size: 12px; font-weight: 700; color: var(--gold); text-transform: uppercase; letter-spacing: .5px; }
.wht-total .tv { font-size: 22px; font-weight: 700; font-family: var(--mono); color: var(--gold); }

/* ── FINANCIAL STATEMENTS ── */
.fs-section { margin-bottom: 24px; }
.fs-section-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: var(--text3); margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid var(--border2); }
.fs-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-radius: 5px; font-size: 13px; }
.fs-row:nth-child(odd) { background: var(--bg3); }
.fs-row .lbl { color: var(--text2); }
.fs-row .val { font-family: var(--mono); font-weight: 600; color: var(--text); }
.fs-row .val.red { color: var(--red); }
.fs-row .val.green { color: var(--green); }
.fs-row.total { background: var(--border); margin-top: 4px; font-weight: 700; }
.fs-row.total .lbl { color: var(--text); }
.fs-row.subtotal { background: var(--bg3); border: 1px solid var(--border2); }
.fs-row.subtotal .lbl, .fs-row.subtotal .val { font-weight: 700; }
.fs-divider { height: 1px; background: var(--border); margin: 8px 0; }

/* ── DEADLINE TRACKER ── */
.deadline-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.deadline-card {
  background: var(--bg3); border: 1px solid var(--border2);
  border-radius: var(--radius); padding: 14px;
  position: relative; overflow: hidden;
}
.deadline-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; }
.deadline-card.green::before { background: var(--green); }
.deadline-card.gold::before  { background: var(--gold); }
.deadline-card.red::before   { background: var(--red); }
.deadline-card.blue::before  { background: var(--blue); }
.dl-type { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; color: var(--text3); margin-bottom: 4px; }
.dl-name { font-size: 13px; font-weight: 700; color: var(--text); margin-bottom: 4px; }
.dl-when { font-size: 12px; color: var(--text2); margin-bottom: 6px; }
.dl-badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.dl-badge.green { background: var(--green-glow); color: var(--green); }
.dl-badge.gold  { background: var(--gold-glow); color: var(--gold); }
.dl-badge.red   { background: var(--red-glow); color: var(--red); }
.dl-badge.blue  { background: rgba(88,166,255,.1); color: var(--blue); }

/* ── PENALTY CALC ── */
.penalty-row { display: flex; justify-content: space-between; padding: 10px 14px; background: var(--bg3); border: 1px solid var(--border2); border-radius: 6px; margin-bottom: 8px; font-size: 13px; }
.penalty-row .pl { color: var(--text2); }
.penalty-row .pv { font-family: var(--mono); font-weight: 600; }
.penalty-row .pv.red { color: var(--red); }
.penalty-total { background: var(--red-glow); border: 1px solid rgba(248,81,73,.3); border-radius: 8px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; }
.penalty-total .ptl { font-size: 12px; font-weight: 700; color: var(--red); text-transform: uppercase; }
.penalty-total .ptv { font-size: 22px; font-weight: 700; font-family: var(--mono); color: var(--red); }

/* ── DIVIDERS ── */
.section-gap { height: 6px; }
.hint { font-size: 12px; color: var(--text3); margin-top: 6px; line-height: 1.5; }
.hint.gold { color: var(--gold); }
.hint.red  { color: var(--red); }

/* ── OWNERSHIP SPLIT ── */
.ownership-slider { width: 100%; appearance: none; height: 4px; background: linear-gradient(to right, var(--green-dim) var(--pct,50%), var(--blue-dim,#1F6FEB) var(--pct,50%)); border-radius: 2px; outline: none; cursor: pointer; }
.ownership-slider::-webkit-slider-thumb { appearance: none; width: 18px; height: 18px; border-radius: 50%; background: var(--text); border: 2px solid var(--bg2); cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.4); }
.ownership-display { display: flex; justify-content: space-between; font-size: 12px; font-family: var(--mono); font-weight: 600; margin-top: 6px; }

/* ── INFO CALLOUT ── */
.callout { border-radius: 8px; padding: 12px 14px; font-size: 12px; line-height: 1.6; margin-bottom: 14px; }
.callout.blue  { background: rgba(88,166,255,.08); border: 1px solid rgba(88,166,255,.2); color: var(--blue); }
.callout.gold  { background: var(--gold-glow); border: 1px solid rgba(212,160,23,.25); color: var(--gold); }
.callout.green { background: var(--green-glow); border: 1px solid rgba(63,185,80,.2); color: var(--green); }
.callout.red   { background: var(--red-glow); border: 1px solid rgba(248,81,73,.2); color: var(--red); }
.callout strong { font-weight: 700; }

/* ── RTL SUPPORT ── */
.rtl { direction: rtl; text-align: right; }
.rtl .ipfx { left: auto; right: 12px; }
.rtl input[type=number], .rtl input[type=text] { padding-left: 12px; padding-right: 44px; }
.rtl .no-pfx { padding-right: 12px !important; padding-left: 12px !important; }
.rtl select { padding-left: 28px; padding-right: 12px; background-position: left 10px center; }
.rtl .wht-table th, .rtl .wht-table td { text-align: right; }

/* ── FOOTER ── */
footer { border-top: 1px solid var(--border); padding: 16px 20px; text-align: center; font-size: 11px; color: var(--text3); background: var(--bg2); }

@media(max-width:600px) {
  .rg4 { grid-template-columns: 1fr 1fr; }
  .fg3, .wht-calc-grid { grid-template-columns: 1fr; }
  .deadline-grid { grid-template-columns: 1fr; }
  .nav-tab { padding: 10px 12px; font-size: 12px; }
}
`;

// ─── MODULE: VAT RETURN ───────────────────────────────────────────────────────
function ModuleVAT({ lang, t }) {
  const [sales, setSales] = useState(""); const [purchases, setPurchases] = useState("");
  const [quarter, setQ] = useState("Q1"); const [year, setY] = useState("2026");
  const [ovr, setOvr] = useState(false);
  const [oVat, setOVat] = useState(""); const [iVat, setIVat] = useState("");
  const [result, setResult] = useState(null);

  const s = parseFloat(sales)||0; const p = parseFloat(purchases)||0;
  const dO = s*VAT_RATE; const dI = p*VAT_RATE;

  function calc() {
    const oV = ovr && oVat !== "" ? parseFloat(oVat) : parseFloat((s*VAT_RATE).toFixed(2));
    const iV = ovr && iVat !== "" ? parseFloat(iVat) : parseFloat((p*VAT_RATE).toFixed(2));
    const net = parseFloat((oV-iV).toFixed(2));
    setResult({ s, p, oV, iV, net, quarter, year, status: net>0?"payable":net<0?"refund":"zero" });
  }

  return result ? (
    <>
      <div className="mod-header">
        <div className="mod-eyebrow">📊 {t.vatMod}</div>
        <div className="mod-title">{t.vatResults}</div>
      </div>
      <div className="card">
        <div className="card-head">
          <div className="card-icon ci-green">📋</div>
          <div><div className="card-title">{t.vatSummary}</div>
          <div className="card-sub">{result.quarter} · {result.year}</div></div>
        </div>
        <div className="rg4">
          <div className="rbox"><div className="rl">{t.totalSales}</div><div className="rv">{fmt(result.s)}</div><div className="rsar">SAR</div></div>
          <div className="rbox"><div className="rl">{t.totalPurch}</div><div className="rv">{fmt(result.p)}</div><div className="rsar">SAR</div></div>
          <div className="rbox green"><div className="rl">{t.outputVAT}</div><div className="rv">{fmt(result.oV)}</div><div className="rsar">SAR</div></div>
          <div className="rbox gold"><div className="rl">{t.inputVAT}</div><div className="rv">{fmt(result.iV)}</div><div className="rsar">SAR</div></div>
        </div>
        <div className="formula">
          <span>{t.outputVAT}</span><span className="v">{fmt(result.oV)}</span>
          <span className="op">−</span>
          <span>{t.inputVAT}</span><span className="v">{fmt(result.iV)}</span>
          <span className="op">=</span>
          <span className="v">SAR {fmt(result.net)}</span>
        </div>
        <div className={`net-box ${result.status}`}>
          <div>
            <div className="net-label">{result.status==="payable"?`⬆ ${t.vatPayable}`:result.status==="refund"?`⬇ ${t.vatRefund}`:t.vatZero}</div>
            <div className="net-desc">{result.status==="payable"?t.dueZatca:result.status==="refund"?t.claimZatca:t.noVat}</div>
          </div>
          <div><div className="net-amt">{result.status==="refund"?"−":""}{fmt(Math.abs(result.net))}</div><div className="net-curr">SAR</div></div>
        </div>
        {result.status==="payable"&&<div className="callout gold">⚠️ <strong>{t.filingNote}:</strong> {t.vatFilingNote}</div>}
        <div className="btn-row2">
          <button className="btn btn-outline" onClick={()=>setResult(null)}>↩ {t.recalc}</button>
          <button className="btn btn-gold" onClick={()=>alert(t.pdfComingSoon)}>📄 {t.dlPDF}</button>
        </div>
      </div>
    </>
  ) : (
    <>
      <div className="mod-header">
        <div className="mod-eyebrow">📊 {t.vatMod}</div>
        <div className="mod-title">{t.vatTitle}</div>
        <div className="mod-desc">{t.vatDesc}</div>
      </div>
      <div className="card">
        <div className="card-head"><div className="card-icon ci-blue">📅</div><div><div className="card-title">{t.period}</div></div></div>
        <div className="fg2">
          <div className="field"><label>{t.quarter}</label>
            <select value={quarter} onChange={e=>setQ(e.target.value)} className="no-pfx">
              {["Q1","Q2","Q3","Q4"].map(q=><option key={q} value={q}>{q} · {["Jan–Mar","Apr–Jun","Jul–Sep","Oct–Dec"][["Q1","Q2","Q3","Q4"].indexOf(q)]}</option>)}
            </select>
          </div>
          <div className="field"><label>{t.year}</label>
            <select value={year} onChange={e=>setY(e.target.value)} className="no-pfx">
              {YEARS.map(y=><option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div className="card-icon ci-green">📈</div><div><div className="card-title">{t.salesCard}</div><div className="card-sub">{t.salesCardSub}</div></div></div>
        <div className="field"><label>{t.totalSales} (excl. VAT)</label>
          <div className="iw"><span className="ipfx">SAR</span>
            <input type="number" min="0" step="0.01" placeholder="0.00" value={sales} onChange={e=>setSales(e.target.value)}/>
          </div>
          {s>0&&!ovr&&<div className="preview-strip"><span>{t.outputVAT} (15%)</span><strong>SAR {fmt(dO)}</strong></div>}
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div className="card-icon ci-gold">🛒</div><div><div className="card-title">{t.purchCard}</div><div className="card-sub">{t.purchCardSub}</div></div></div>
        <div className="field"><label>{t.totalPurch} (excl. VAT)</label>
          <div className="iw"><span className="ipfx">SAR</span>
            <input type="number" min="0" step="0.01" placeholder="0.00" value={purchases} onChange={e=>setPurchases(e.target.value)}/>
          </div>
          {p>0&&!ovr&&<div className="preview-strip"><span>{t.inputVAT} (15%)</span><strong>SAR {fmt(dI)}</strong></div>}
        </div>
        <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:12,color:"var(--text2)",marginTop:6}}>
          <input type="checkbox" checked={ovr} onChange={e=>setOvr(e.target.checked)} style={{accentColor:"var(--green)"}}/>
          {t.manualOverride}
        </label>
        {ovr&&<div style={{marginTop:12,padding:14,background:"var(--bg3)",borderRadius:8,border:"1px dashed var(--border)"}}>
          <div className="fg2">
            <div className="field"><label>{t.outputVAT} (manual)</label>
              <div className="iw"><span className="ipfx">SAR</span>
                <input type="number" min="0" step="0.01" placeholder={fmt(dO)} value={oVat} onChange={e=>setOVat(e.target.value)}/>
              </div>
            </div>
            <div className="field"><label>{t.inputVAT} (manual)</label>
              <div className="iw"><span className="ipfx">SAR</span>
                <input type="number" min="0" step="0.01" placeholder={fmt(dI)} value={iVat} onChange={e=>setIVat(e.target.value)}/>
              </div>
            </div>
          </div>
        </div>}
      </div>
      <button className="btn btn-green" onClick={calc} disabled={s===0&&p===0}>🧮 {t.calcVAT}</button>
    </>
  );
}

// ─── MODULE: ZAKAT ────────────────────────────────────────────────────────────
function ModuleZakat({ lang, t }) {
  const [mode, setMode] = useState("accounting"); // accounting | estimated
  const [year, setYear] = useState("2026");
  const [calType, setCalType] = useState("gregorian");
  const [equity, setEquity] = useState("");
  const [longDebt, setLongDebt] = useState("");
  const [additions, setAdditions] = useState("");
  const [deductions, setDeductions] = useState("");
  const [saudiPct, setSaudiPct] = useState(100);
  const [totalSales, setTotalSales] = useState(""); // for estimated method
  const [result, setResult] = useState(null);

  const rate = calType === "gregorian" ? ZAKAT_GREGORIAN_RATE : ZAKAT_RATE;

  function calcAccounting() {
    const e = parseFloat(equity)||0;
    const d = parseFloat(longDebt)||0;
    const a = parseFloat(additions)||0;
    const ded = parseFloat(deductions)||0;
    const base = Math.max(0, e + d + a - ded);
    const saudiFrac = saudiPct / 100;
    const zakatBase = base * saudiFrac;
    const zakatDue = zakatBase * rate;
    setResult({ mode:"accounting", base, saudiFrac, zakatBase, zakatDue, rate, year, equity:e, longDebt:d, additions:a, deductions:ded });
  }

  function calcEstimated() {
    const s = parseFloat(totalSales)||0;
    const base = (s/8) + (s*0.15);
    const zakatDue = base * rate;
    setResult({ mode:"estimated", base, zakatBase: base, zakatDue, rate, year, totalSales:s, saudiFrac:1 });
  }

  const sliderStyle = { "--pct": saudiPct + "%" };

  return result ? (
    <>
      <div className="mod-header">
        <div className="mod-eyebrow">☪️ {t.zakatMod}</div>
        <div className="mod-title">{t.zakatResults}</div>
      </div>
      <div className="card">
        <div className="card-head"><div className="card-icon ci-gold">☪️</div>
          <div><div className="card-title">{t.zakatSummary}</div><div className="card-sub">{result.year} · {result.mode==="estimated"?t.estimated:t.accounting} · {(result.rate*100).toFixed(3)}%</div></div>
        </div>
        <div className="rg2">
          {result.mode==="accounting"&&<>
            <div className="rbox"><div className="rl">{t.equity}</div><div className="rv">{fmt(result.equity)}</div><div className="rsar">SAR</div></div>
            <div className="rbox"><div className="rl">{t.ltDebt}</div><div className="rv">{fmt(result.longDebt)}</div><div className="rsar">SAR</div></div>
          </>}
          {result.mode==="estimated"&&<div className="rbox"><div className="rl">{t.totalSales}</div><div className="rv">{fmt(result.totalSales)}</div><div className="rsar">SAR</div></div>}
          <div className="rbox"><div className="rl">{t.zakatBase}</div><div className="rv">{fmt(result.zakatBase)}</div><div className="rsar">SAR</div></div>
          <div className="rbox" style={{gridColumn:"1/-1"}}><div className="rl">{t.saudiOwnership}</div><div className="rv">{(result.saudiFrac*100).toFixed(0)}%</div></div>
        </div>
        <div className="formula">
          <span>{t.zakatBase}</span><span className="v">{fmt(result.zakatBase)}</span>
          <span className="op">×</span>
          <span className="v">{(result.rate*100).toFixed(3)}%</span>
          <span className="op">=</span>
          <span className="v">SAR {fmt(result.zakatDue)}</span>
        </div>
        <div className="net-box zakat">
          <div>
            <div className="net-label">☪️ {t.zakatDue}</div>
            <div className="net-desc">{t.zakatFilingNote}</div>
          </div>
          <div><div className="net-amt">{fmt(result.zakatDue)}</div><div className="net-curr">SAR</div></div>
        </div>
        <div className="callout gold">📌 <strong>{t.filingNote}:</strong> {t.zakatDeadline}</div>
        <div className="btn-row2">
          <button className="btn btn-outline" onClick={()=>setResult(null)}>↩ {t.recalc}</button>
          <button className="btn btn-gold" onClick={()=>alert(t.pdfComingSoon)}>📄 {t.dlPDF}</button>
        </div>
      </div>
    </>
  ) : (
    <>
      <div className="mod-header">
        <div className="mod-eyebrow">☪️ {t.zakatMod}</div>
        <div className="mod-title">{t.zakatTitle}</div>
        <div className="mod-desc">{t.zakatDesc}</div>
      </div>
      <div className="callout blue">ℹ️ <strong>{t.zakatWho}:</strong> {t.zakatWhoDesc}</div>
      <div className="card">
        <div className="card-head"><div className="card-icon ci-gold">⚙️</div><div><div className="card-title">{t.zakatMethod}</div></div></div>
        <div className="fg2">
          <div className="field"><label>{t.year}</label>
            <select value={year} onChange={e=>setYear(e.target.value)} className="no-pfx">
              {YEARS.map(y=><option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="field"><label>{t.calendarType}</label>
            <select value={calType} onChange={e=>setCalType(e.target.value)} className="no-pfx">
              <option value="gregorian">{t.gregorian} (2.575%)</option>
              <option value="hijri">{t.hijri} (2.5%)</option>
            </select>
          </div>
        </div>
        <div className="field"><label>{t.calcMethod}</label>
          <div className="fg2">
            {["accounting","estimated"].map(m=>(
              <button key={m} className={`btn ${mode===m?"btn-green":"btn-outline"}`} style={{padding:"10px 14px",fontSize:13}} onClick={()=>setMode(m)}>
                {m==="accounting"?`📒 ${t.accounting}`:`📊 ${t.estimated}`}
              </button>
            ))}
          </div>
          <div className="hint">{mode==="accounting"?t.accountingNote:t.estimatedNote}</div>
        </div>
      </div>

      {mode==="accounting"&&<div className="card">
        <div className="card-head"><div className="card-icon ci-gold">☪️</div><div><div className="card-title">{t.zakatBase}</div><div className="card-sub">{t.zakatBaseDesc}</div></div></div>
        <div className="fg2">
          <div className="field"><label>{t.equity}</label>
            <div className="iw"><span className="ipfx">SAR</span>
              <input type="number" min="0" step="0.01" placeholder="0.00" value={equity} onChange={e=>setEquity(e.target.value)}/>
            </div>
          </div>
          <div className="field"><label>{t.ltDebt}</label>
            <div className="iw"><span className="ipfx">SAR</span>
              <input type="number" min="0" step="0.01" placeholder="0.00" value={longDebt} onChange={e=>setLongDebt(e.target.value)}/>
            </div>
          </div>
          <div className="field"><label>{t.additions}</label>
            <div className="iw"><span className="ipfx">SAR</span>
              <input type="number" min="0" step="0.01" placeholder="0.00" value={additions} onChange={e=>setAdditions(e.target.value)}/>
            </div>
            <div className="hint">{t.additionsHint}</div>
          </div>
          <div className="field"><label>{t.deductions}</label>
            <div className="iw"><span className="ipfx">SAR</span>
              <input type="number" min="0" step="0.01" placeholder="0.00" value={deductions} onChange={e=>setDeductions(e.target.value)}/>
            </div>
            <div className="hint">{t.deductionsHint}</div>
          </div>
        </div>
        <div className="field"><label>{t.saudiOwnership} (%)</label>
          <input type="range" min="0" max="100" value={saudiPct} className="ownership-slider" style={sliderStyle}
            onChange={e=>setSaudiPct(Number(e.target.value))}/>
          <div className="ownership-display">
            <span style={{color:"var(--green)"}}>🇸🇦 Saudi/GCC: {saudiPct}%</span>
            <span style={{color:"var(--blue)"}}>🌍 Foreign: {100-saudiPct}%</span>
          </div>
        </div>
        {100-saudiPct>0&&<div className="callout blue">ℹ️ {t.mixedNote} <strong>CIT 20%</strong> {t.mixedNote2} <strong>{100-saudiPct}%</strong> {t.mixedNote3}. {t.citCalc}: SAR {fmt((parseFloat(equity)||0)*(1-saudiPct/100)*0.20)} (indicative)</div>}
        <button className="btn btn-green" onClick={calcAccounting} disabled={!equity}>🧮 {t.calcZakat}</button>
      </div>}

      {mode==="estimated"&&<div className="card">
        <div className="card-head"><div className="card-icon ci-gold">📊</div><div><div className="card-title">{t.estimated}</div><div className="card-sub">{t.estimatedDesc}</div></div></div>
        <div className="callout gold">📐 <strong>{t.formula}:</strong> (Total Sales ÷ 8) + (Total Sales × 15%) = Zakat Base → × {(rate*100).toFixed(3)}%</div>
        <div className="field"><label>{t.totalSales} ({t.annual})</label>
          <div className="iw"><span className="ipfx">SAR</span>
            <input type="number" min="0" step="0.01" placeholder="0.00" value={totalSales} onChange={e=>setTotalSales(e.target.value)}/>
          </div>
          {totalSales&&<div className="preview-strip"><span>{t.estimatedBase}</span><strong>SAR {fmt((parseFloat(totalSales)||0)/8 + (parseFloat(totalSales)||0)*0.15)}</strong></div>}
        </div>
        <button className="btn btn-green" onClick={calcEstimated} disabled={!totalSales}>🧮 {t.calcZakat}</button>
      </div>}
    </>
  );
}

// ─── MODULE: WHT ──────────────────────────────────────────────────────────────
function ModuleWHT({ lang, t }) {
  const [entries, setEntries] = useState([{ type: "royalties", amount: "" }]);
  const [result, setResult] = useState(null);

  function addEntry() { setEntries([...entries, { type: "royalties", amount: "" }]); }
  function removeEntry(i) { setEntries(entries.filter((_,idx)=>idx!==i)); }
  function updateEntry(i, field, val) { const e=[...entries]; e[i]={...e[i],[field]:val}; setEntries(e); }

  function calc() {
    const rows = entries.map(e=>{
      const wht = WHT_RATES.find(w=>w.id===e.type)||WHT_RATES[0];
      const amt = parseFloat(e.amount)||0;
      const tax = parseFloat((amt*wht.rate).toFixed(2));
      const net = amt - tax;
      return { ...wht, amount: amt, tax, net };
    });
    const totalTax = rows.reduce((s,r)=>s+r.tax,0);
    const totalAmt = rows.reduce((s,r)=>s+r.amount,0);
    setResult({ rows, totalTax, totalAmt });
  }

  const rateClass = r => r<=0.05?"rate-5":r<=0.15?"rate-15":"rate-20";

  return (
    <>
      <div className="mod-header">
        <div className="mod-eyebrow">🔁 {t.whtMod}</div>
        <div className="mod-title">{t.whtTitle}</div>
        <div className="mod-desc">{t.whtDesc}</div>
      </div>
      <div className="callout blue">ℹ️ <strong>{t.whtWhen}:</strong> {t.whtWhenDesc}</div>

      {/* Rate Reference Table */}
      <div className="card">
        <div className="card-head"><div className="card-icon ci-blue">📋</div><div><div className="card-title">{t.whtRates}</div><div className="card-sub">{t.whtRatesSub}</div></div></div>
        <table className="wht-table">
          <thead><tr><th>{t.paymentType}</th><th>{t.rate}</th><th>{t.example}</th></tr></thead>
          <tbody>{WHT_RATES.map(w=>(
            <tr key={w.id}>
              <td style={{color:"var(--text)",fontWeight:500}}>{lang==="ar"?w.labelAr:w.label}</td>
              <td><span className={`rate-badge ${rateClass(w.rate)}`}>{(w.rate*100).toFixed(0)}%</span></td>
              <td style={{color:"var(--text2)",fontSize:12}}>{w.example}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      {/* Calculator */}
      <div className="card">
        <div className="card-head"><div className="card-icon ci-red">🧮</div><div><div className="card-title">{t.whtCalc}</div><div className="card-sub">{t.whtCalcSub}</div></div></div>
        {entries.map((e,i)=>(
          <div key={i} style={{marginBottom:10}}>
            <div className="wht-calc-grid">
              <div className="field" style={{marginBottom:0}}>
                {i===0&&<label>{t.paymentType}</label>}
                <select value={e.type} onChange={ev=>updateEntry(i,"type",ev.target.value)} className="no-pfx">
                  {WHT_RATES.map(w=><option key={w.id} value={w.id}>{lang==="ar"?w.labelAr:w.label} ({(w.rate*100).toFixed(0)}%)</option>)}
                </select>
              </div>
              <div className="field" style={{marginBottom:0}}>
                {i===0&&<label>{t.grossAmount}</label>}
                <div className="iw"><span className="ipfx">SAR</span>
                  <input type="number" min="0" step="0.01" placeholder="0.00" value={e.amount} onChange={ev=>updateEntry(i,"amount",ev.target.value)}/>
                </div>
              </div>
              <div style={{display:"flex",alignItems:i===0?"flex-end":"center"}}>
                {i===0&&<div style={{height:22}}/>}
                {entries.length>1&&<button className="btn btn-outline" style={{width:"auto",padding:"10px 14px"}} onClick={()=>removeEntry(i)}>✕</button>}
              </div>
            </div>
          </div>
        ))}
        <div style={{display:"flex",gap:8,marginBottom:14}}>
          <button className="btn btn-outline" style={{flex:1}} onClick={addEntry}>+ {t.addPayment}</button>
        </div>
        <button className="btn btn-green" onClick={calc} disabled={entries.every(e=>!e.amount)}>🧮 {t.calcWHT}</button>
      </div>

      {result&&<div className="card">
        <div className="card-head"><div className="card-icon ci-red">📊</div><div><div className="card-title">{t.whtResults}</div></div></div>
        {result.rows.map((r,i)=>(
          <div key={i}>
            <div style={{fontSize:12,color:"var(--text3)",marginBottom:4,fontWeight:600}}>{lang==="ar"?r.labelAr:r.label} · <span className={`rate-badge ${rateClass(r.rate)}`}>{(r.rate*100).toFixed(0)}%</span></div>
            <div className="wht-result-row"><span className="label">{t.grossAmount}</span><span className="amount">SAR {fmt(r.amount)}</span></div>
            <div className="wht-result-row"><span className="label">{t.whtDeducted}</span><span className="amount red">− SAR {fmt(r.tax)}</span></div>
            <div className="wht-result-row"><span className="label">{t.netPayable}</span><span className="amount green">SAR {fmt(r.net)}</span></div>
            {i<result.rows.length-1&&<div className="section-gap"/>}
          </div>
        ))}
        <div style={{height:14}}/>
        <div className="wht-total">
          <div className="tl">🏦 {t.totalWHT} → ZATCA</div>
          <div className="tv">SAR {fmt(result.totalTax)}</div>
        </div>
        <div className="hint" style={{marginTop:8}}>⏰ <strong>{t.whtDeadline}:</strong> {t.whtDeadlineDesc}</div>
      </div>}
    </>
  );
}

// ─── MODULE: FINANCIAL STATEMENTS ────────────────────────────────────────────
function ModuleFS({ lang, t }) {
  const [year, setYear] = useState("2026");
  const [rev, setRev] = useState(""); const [cogs, setCogs] = useState("");
  const [opex, setOpex] = useState(""); const [depr, setDepr] = useState("");
  const [interest, setInterest] = useState(""); const [otherInc, setOtherInc] = useState("");
  const [cash, setCash] = useState(""); const [ar, setAr] = useState(""); const [inv, setInv] = useState("");
  const [ppe, setPpe] = useState(""); const [otherAssets, setOtherAssets] = useState("");
  const [ap, setAp] = useState(""); const [stDebt, setStDebt] = useState(""); const [ltDebt, setLtDebt] = useState("");
  const [equity, setEquity] = useState(""); const [retained, setRetained] = useState("");
  const [result, setResult] = useState(null);

  function calc() {
    const R=parseFloat(rev)||0, C=parseFloat(cogs)||0, O=parseFloat(opex)||0;
    const D=parseFloat(depr)||0, I=parseFloat(interest)||0, OI=parseFloat(otherInc)||0;
    const Ca=parseFloat(cash)||0, AR=parseFloat(ar)||0, In=parseFloat(inv)||0;
    const PPE=parseFloat(ppe)||0, OA=parseFloat(otherAssets)||0;
    const AP=parseFloat(ap)||0, SD=parseFloat(stDebt)||0, LD=parseFloat(ltDebt)||0;
    const Eq=parseFloat(equity)||0, Ret=parseFloat(retained)||0;

    const grossProfit = R - C;
    const ebitda = grossProfit - O;
    const ebit = ebitda - D;
    const ebt = ebit - I + OI;
    const citTax = Math.max(0, ebt * CIT_RATE);
    const netProfit = ebt - citTax;
    const grossMargin = R>0 ? grossProfit/R : 0;
    const netMargin = R>0 ? netProfit/R : 0;

    const totalCA = Ca + AR + In;
    const totalNCA = PPE + OA;
    const totalAssets = totalCA + totalNCA;

    const totalCL = AP + SD;
    const totalNCL = LD;
    const totalLiab = totalCL + totalNCL;
    const totalEquity = Eq + Ret + netProfit;
    const balanceCheck = totalAssets - (totalLiab + totalEquity);

    const currentRatio = totalCL>0 ? totalCA/totalCL : 0;
    const debtEquity = totalEquity>0 ? totalLiab/totalEquity : 0;
    const roa = totalAssets>0 ? netProfit/totalAssets : 0;
    const roe = totalEquity>0 ? netProfit/totalEquity : 0;

    setResult({ R,C,O,D,I,OI,grossProfit,ebitda,ebit,ebt,citTax,netProfit,grossMargin,netMargin,
      Ca,AR,In,PPE,OA,totalCA,totalNCA,totalAssets,
      AP,SD,LD,Eq,Ret,totalCL,totalNCL,totalLiab,totalEquity,balanceCheck,
      currentRatio,debtEquity,roa,roe,year });
  }

  const v = result;
  return (
    <>
      <div className="mod-header">
        <div className="mod-eyebrow">📑 {t.fsMod}</div>
        <div className="mod-title">{result?t.fsResults:t.fsTitle}</div>
        {!result&&<div className="mod-desc">{t.fsDesc}</div>}
      </div>

      {!result&&<>
        <div className="card">
          <div className="card-head"><div className="card-icon ci-blue">📅</div><div><div className="card-title">{t.fiscalYear}</div></div></div>
          <div className="field"><label>{t.year}</label>
            <select value={year} onChange={e=>setYear(e.target.value)} className="no-pfx" style={{maxWidth:200}}>
              {YEARS.map(y=><option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-icon ci-green">📈</div><div><div className="card-title">{t.incomeStatement}</div><div className="card-sub">P&L · {t.annual}</div></div></div>
          <div className="fg2">
            <div className="field"><label>{t.revenue}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={rev} onChange={e=>setRev(e.target.value)}/></div></div>
            <div className="field"><label>{t.cogs}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={cogs} onChange={e=>setCogs(e.target.value)}/></div></div>
            <div className="field"><label>{t.opex}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={opex} onChange={e=>setOpex(e.target.value)}/></div></div>
            <div className="field"><label>{t.depreciation}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={depr} onChange={e=>setDepr(e.target.value)}/></div></div>
            <div className="field"><label>{t.interestExpense}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={interest} onChange={e=>setInterest(e.target.value)}/></div></div>
            <div className="field"><label>{t.otherIncome}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={otherInc} onChange={e=>setOtherInc(e.target.value)}/></div></div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-icon ci-blue">🏦</div><div><div className="card-title">{t.balanceSheet}</div></div></div>
          <div className="fs-section-title" style={{marginBottom:10,marginTop:0}}>{t.assets}</div>
          <div className="fg3">
            <div className="field"><label>{t.cash}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={cash} onChange={e=>setCash(e.target.value)}/></div></div>
            <div className="field"><label>{t.receivables}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={ar} onChange={e=>setAr(e.target.value)}/></div></div>
            <div className="field"><label>{t.inventory}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={inv} onChange={e=>setInv(e.target.value)}/></div></div>
            <div className="field"><label>{t.ppe}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={ppe} onChange={e=>setPpe(e.target.value)}/></div></div>
            <div className="field"><label>{t.otherAssets}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={otherAssets} onChange={e=>setOtherAssets(e.target.value)}/></div></div>
          </div>
          <div className="fs-section-title" style={{marginBottom:10}}>{t.liabAndEquity}</div>
          <div className="fg3">
            <div className="field"><label>{t.payables}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={ap} onChange={e=>setAp(e.target.value)}/></div></div>
            <div className="field"><label>{t.stDebt}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={stDebt} onChange={e=>setStDebt(e.target.value)}/></div></div>
            <div className="field"><label>{t.ltDebt}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={ltDebt} onChange={e=>setLtDebt(e.target.value)}/></div></div>
            <div className="field"><label>{t.equity}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={equity} onChange={e=>setEquity(e.target.value)}/></div></div>
            <div className="field"><label>{t.retained}</label><div className="iw"><span className="ipfx">SAR</span><input type="number" min="0" step="0.01" placeholder="0.00" value={retained} onChange={e=>setRetained(e.target.value)}/></div></div>
          </div>
        </div>
        <button className="btn btn-green" onClick={calc} disabled={!rev}>📊 {t.generateFS}</button>
      </>}

      {v&&<>
        {/* Income Statement */}
        <div className="card">
          <div className="card-head"><div className="card-icon ci-green">📈</div><div><div className="card-title">{t.incomeStatement}</div><div className="card-sub">{t.fiscalYear}: {v.year}</div></div></div>
          <div className="fs-section">
            <div className="fs-row"><span className="lbl">{t.revenue}</span><span className="val">SAR {fmt(v.R)}</span></div>
            <div className="fs-row"><span className="lbl">{t.cogs}</span><span className="val red">( SAR {fmt(v.C)} )</span></div>
            <div className="fs-divider"/>
            <div className="fs-row subtotal"><span className="lbl">{t.grossProfit}</span><span className={`val ${v.grossProfit>=0?"green":"red"}`}>SAR {fmt(v.grossProfit)}</span></div>
            <div className="fs-row"><span className="lbl">{t.opex}</span><span className="val red">( SAR {fmt(v.O)} )</span></div>
            <div className="fs-row"><span className="lbl">{t.depreciation}</span><span className="val red">( SAR {fmt(v.D)} )</span></div>
            <div className="fs-divider"/>
            <div className="fs-row subtotal"><span className="lbl">EBIT</span><span className={`val ${v.ebit>=0?"green":"red"}`}>SAR {fmt(v.ebit)}</span></div>
            <div className="fs-row"><span className="lbl">{t.interestExpense}</span><span className="val red">( SAR {fmt(v.I)} )</span></div>
            <div className="fs-row"><span className="lbl">{t.otherIncome}</span><span className="val green">SAR {fmt(v.OI)}</span></div>
            <div className="fs-divider"/>
            <div className="fs-row subtotal"><span className="lbl">{t.ebt}</span><span className={`val ${v.ebt>=0?"green":"red"}`}>SAR {fmt(v.ebt)}</span></div>
            <div className="fs-row"><span className="lbl">{t.citLabel} (20%)</span><span className="val red">( SAR {fmt(v.citTax)} )</span></div>
            <div className="fs-divider"/>
            <div className="fs-row total"><span className="lbl">🏆 {t.netProfit}</span><span className={`val ${v.netProfit>=0?"green":"red"}`}>SAR {fmt(v.netProfit)}</span></div>
          </div>
          <div className="rg2" style={{marginTop:8}}>
            <div className="rbox"><div className="rl">{t.grossMargin}</div><div className="rv">{pct(v.grossMargin)}</div></div>
            <div className="rbox"><div className="rl">{t.netMargin}</div><div className="rv" style={{color:v.netMargin>=0?"var(--green)":"var(--red)"}}>{pct(v.netMargin)}</div></div>
          </div>
        </div>

        {/* Balance Sheet */}
        <div className="card">
          <div className="card-head"><div className="card-icon ci-blue">🏦</div><div><div className="card-title">{t.balanceSheet}</div><div className="card-sub">{t.asOf} {v.year}</div></div></div>
          <div className="fg2" style={{alignItems:"start"}}>
            <div className="fs-section">
              <div className="fs-section-title">{t.assets}</div>
              <div className="fs-row"><span className="lbl">{t.cash}</span><span className="val">SAR {fmt(v.Ca)}</span></div>
              <div className="fs-row"><span className="lbl">{t.receivables}</span><span className="val">SAR {fmt(v.AR)}</span></div>
              <div className="fs-row"><span className="lbl">{t.inventory}</span><span className="val">SAR {fmt(v.In)}</span></div>
              <div className="fs-row subtotal"><span className="lbl">{t.totalCA}</span><span className="val">SAR {fmt(v.totalCA)}</span></div>
              <div className="fs-row"><span className="lbl">{t.ppe}</span><span className="val">SAR {fmt(v.PPE)}</span></div>
              <div className="fs-row"><span className="lbl">{t.otherAssets}</span><span className="val">SAR {fmt(v.OA)}</span></div>
              <div className="fs-row total"><span className="lbl">{t.totalAssets}</span><span className="val blue">SAR {fmt(v.totalAssets)}</span></div>
            </div>
            <div className="fs-section">
              <div className="fs-section-title">{t.liabAndEquity}</div>
              <div className="fs-row"><span className="lbl">{t.payables}</span><span className="val">SAR {fmt(v.AP)}</span></div>
              <div className="fs-row"><span className="lbl">{t.stDebt}</span><span className="val">SAR {fmt(v.SD)}</span></div>
              <div className="fs-row subtotal"><span className="lbl">{t.totalCL}</span><span className="val">SAR {fmt(v.totalCL)}</span></div>
              <div className="fs-row"><span className="lbl">{t.ltDebt}</span><span className="val">SAR {fmt(v.LD)}</span></div>
              <div className="fs-row subtotal"><span className="lbl">{t.totalLiab}</span><span className="val red">SAR {fmt(v.totalLiab)}</span></div>
              <div className="fs-row"><span className="lbl">{t.equity}</span><span className="val">SAR {fmt(v.Eq)}</span></div>
              <div className="fs-row"><span className="lbl">{t.retained}</span><span className="val">SAR {fmt(v.Ret)}</span></div>
              <div className="fs-row"><span className="lbl">{t.netProfit} (current)</span><span className={`val ${v.netProfit>=0?"green":"red"}`}>SAR {fmt(v.netProfit)}</span></div>
              <div className="fs-row total"><span className="lbl">{t.totalEquity}</span><span className="val green">SAR {fmt(v.totalEquity)}</span></div>
            </div>
          </div>
          {Math.abs(v.balanceCheck)>1&&<div className="callout red">⚠️ {t.balanceWarning}: SAR {fmt(Math.abs(v.balanceCheck))}</div>}
        </div>

        {/* KPIs */}
        <div className="card">
          <div className="card-head"><div className="card-icon ci-green">📐</div><div><div className="card-title">{t.ratios}</div><div className="card-sub">{t.ratiosSub}</div></div></div>
          <div className="rg4">
            <div className="rbox"><div className="rl">{t.currentRatio}</div><div className="rv" style={{color:v.currentRatio>=1?"var(--green)":"var(--red)"}}>{v.currentRatio.toFixed(2)}x</div><div className="rsar">{v.currentRatio>=1?"✓ Good":"⚠ Low"}</div></div>
            <div className="rbox"><div className="rl">{t.debtEquity}</div><div className="rv" style={{color:v.debtEquity<=3?"var(--green)":"var(--red)"}}>{v.debtEquity.toFixed(2)}x</div><div className="rsar">D/E ratio</div></div>
            <div className="rbox"><div className="rl">ROA</div><div className="rv" style={{color:v.roa>=0?"var(--green)":"var(--red)"}}>{pct(v.roa)}</div><div className="rsar">Return on Assets</div></div>
            <div className="rbox"><div className="rl">ROE</div><div className="rv" style={{color:v.roe>=0?"var(--green)":"var(--red)"}}>{pct(v.roe)}</div><div className="rsar">Return on Equity</div></div>
          </div>
          {v.citTax>0&&<div className="callout blue">🏛️ <strong>{t.citNote}:</strong> SAR {fmt(v.citTax)} ({t.citNoteDesc})</div>}
        </div>

        <div className="btn-row2">
          <button className="btn btn-outline" onClick={()=>setResult(null)}>↩ {t.recalc}</button>
          <button className="btn btn-gold" onClick={()=>alert(t.pdfComingSoon)}>📄 {t.dlPDF}</button>
        </div>
      </>}
    </>
  );
}

// ─── MODULE: DEADLINES + PENALTIES ───────────────────────────────────────────
function ModuleDeadlines({ lang, t }) {
  const [taxAmt, setTaxAmt] = useState("");
  const [daysLate, setDaysLate] = useState("");
  const [penType, setPenType] = useState("vat");

  const amt = parseFloat(taxAmt)||0;
  const days = parseInt(daysLate)||0;
  const months = Math.ceil(days/30);
  const latePenaltyRate = penType==="wht" ? 0.01 : 0.01;
  const latePenalty = parseFloat((amt * latePenaltyRate * months).toFixed(2));
  const misreportPenalty = penType==="wht" ? parseFloat((amt*0.25).toFixed(2)) : 0;
  const totalPenalty = latePenalty + misreportPenalty;

  const deadlines = [
    { type:"VAT",  name:t.vatQuarterly,   when:t.vatWhen,  color:"green", badge:"green", note:t.vatBadge },
    { type:"VAT",  name:t.vatAnnual,      when:t.vatAnnualWhen, color:"blue", badge:"blue", note:t.vatAnnualBadge },
    { type:"ZAKAH",name:t.zakatAnnual,    when:t.zakatWhen, color:"gold", badge:"gold", note:t.zakatBadge },
    { type:"WHT",  name:t.whtMonthly,     when:t.whtMonthlyWhen, color:"red", badge:"red", note:t.whtBadge },
    { type:"CIT",  name:t.citAnnual,      when:t.citWhen,  color:"blue", badge:"blue", note:t.citBadge },
    { type:"ZATCA",name:t.eInvoice,       when:t.eInvoiceWhen, color:"green", badge:"green", note:t.eInvoiceBadge },
  ];

  return (
    <>
      <div className="mod-header">
        <div className="mod-eyebrow">📅 {t.deadlinesMod}</div>
        <div className="mod-title">{t.deadlinesTitle}</div>
        <div className="mod-desc">{t.deadlinesDesc}</div>
      </div>

      <div className="deadline-grid" style={{marginBottom:20}}>
        {deadlines.map((d,i)=>(
          <div key={i} className={`deadline-card ${d.color}`}>
            <div className="dl-type">{d.type}</div>
            <div className="dl-name">{d.name}</div>
            <div className="dl-when">⏰ {d.when}</div>
            <span className={`dl-badge ${d.badge}`}>{d.note}</span>
          </div>
        ))}
      </div>

      {/* Penalty Calculator */}
      <div className="card">
        <div className="card-head"><div className="card-icon ci-red">⚠️</div><div><div className="card-title">{t.penaltyCalc}</div><div className="card-sub">{t.penaltyCalcSub}</div></div></div>
        <div className="callout red">⚠️ <strong>{t.penaltyWarning}</strong></div>
        <div className="fg3">
          <div className="field"><label>{t.taxType}</label>
            <select value={penType} onChange={e=>setPenType(e.target.value)} className="no-pfx">
              <option value="vat">VAT</option>
              <option value="zakat">Zakat</option>
              <option value="wht">WHT</option>
              <option value="cit">CIT</option>
            </select>
          </div>
          <div className="field"><label>{t.taxAmountDue}</label>
            <div className="iw"><span className="ipfx">SAR</span>
              <input type="number" min="0" placeholder="0.00" value={taxAmt} onChange={e=>setTaxAmt(e.target.value)}/>
            </div>
          </div>
          <div className="field"><label>{t.daysLate}</label>
            <div className="iw"><span className="ipfx">📅</span>
              <input type="number" min="0" placeholder="0" value={daysLate} onChange={e=>setDaysLate(e.target.value)}/>
            </div>
          </div>
        </div>
        {amt>0&&days>0&&<>
          <div className="penalty-row"><span className="pl">{t.taxDue}</span><span className="pv">SAR {fmt(amt)}</span></div>
          <div className="penalty-row"><span className="pl">📅 {t.monthsLate} ({months} {t.months})</span><span className="pv red">+ SAR {fmt(latePenalty)}</span></div>
          <div className="penalty-row"><span className="pl">⚡ {t.latePenaltyRate} (1% × {months} {t.months})</span><span className="pv red">SAR {fmt(latePenalty)}</span></div>
          {penType==="wht"&&<div className="penalty-row"><span className="pl">🚨 {t.misreportPenalty} (25%)</span><span className="pv red">SAR {fmt(misreportPenalty)}</span></div>}
          <div style={{height:10}}/>
          <div className="penalty-total">
            <div className="ptl">⚠️ {t.totalPenalty}</div>
            <div className="ptv">SAR {fmt(totalPenalty)}</div>
          </div>
          <div className="hint red" style={{marginTop:8}}>💡 {t.penaltyTip}</div>
        </>}
      </div>
    </>
  );
}

// ─── TRANSLATIONS ─────────────────────────────────────────────────────────────
const TR = {
  en: {
    appName:"ZATCA Suite", appSub:"Saudi Arabia Tax Platform",
    badge:"🇸🇦 KSA Compliant",
    // Tabs
    tabs:[
      {id:"vat",   icon:"📊", label:"VAT Return"},
      {id:"zakat", icon:"☪️", label:"Zakat"},
      {id:"wht",   icon:"🔁", label:"Withholding Tax"},
      {id:"fs",    icon:"📑", label:"Financial Statements"},
      {id:"dl",    icon:"📅", label:"Deadlines & Penalties"},
    ],
    // Shared
    quarter:"Quarter", year:"Year", recalc:"Recalculate", dlPDF:"Download PDF",
    pdfComingSoon:"PDF export is available in the full Next.js version.",
    period:"Reporting Period", calcVAT:"Calculate VAT Return",
    formula:"Formula", annual:"Annual", filingNote:"Filing Note",
    totalSales:"Total Sales", totalPurch:"Total Purchases",
    outputVAT:"Output VAT", inputVAT:"Input VAT",
    manualOverride:"Override VAT amounts manually",
    // VAT
    vatMod:"VAT Module", vatTitle:"VAT Return Calculator",
    vatDesc:"Calculate your quarterly or annual VAT return. Output VAT − Input VAT = Net payable/refundable.",
    salesCard:"Sales & Output VAT", salesCardSub:"Revenue earned this period",
    purchCard:"Purchases & Input VAT", purchCardSub:"Expenses & purchases this period",
    vatResults:"VAT Return Summary", vatSummary:"VAT Return",
    vatPayable:"NET VAT PAYABLE", vatRefund:"NET VAT REFUNDABLE", vatZero:"NET VAT (ZERO)",
    dueZatca:"Amount due to ZATCA", claimZatca:"Claim refund from ZATCA", noVat:"No amount due or refundable",
    vatFilingNote:"File and pay within 30 days of quarter-end. Businesses with >SAR 40M annual supplies must file monthly.",
    // Zakat
    zakatMod:"Zakat Module", zakatTitle:"Zakat Calculator",
    zakatDesc:"Calculate your annual Zakat liability. Applies to Saudi/GCC-owned businesses at 2.5% of the Zakat base.",
    zakatWho:"Who pays Zakat?", zakatWhoDesc:"Saudi and GCC-national owned businesses. Foreign-owned companies pay CIT (20%) instead.",
    zakatMethod:"Setup", calcMethod:"Calculation Method",
    accounting:"Accounting Method", estimated:"Estimated Method",
    accountingNote:"For companies with proper audited financial statements. Most common.",
    estimatedNote:"For small businesses without accounting records. Uses sales-based estimation per ZATCA guidelines.",
    zakatBase:"Zakat Base", zakatBaseDesc:"Net equity + long-term debt, adjusted for additions/deductions",
    equity:"Shareholders' Equity", ltDebt:"Long-Term Debt / Financing",
    additions:"Additions to Base", additionsHint:"Provisions, retained earnings adjustments, etc.",
    deductions:"Deductions from Base", deductionsHint:"Fixed assets, long-term investments, etc.",
    saudiOwnership:"Saudi/GCC Ownership",
    calendarType:"Calendar Type", gregorian:"Gregorian Year", hijri:"Hijri Year",
    estimatedBase:"Estimated Zakat Base",
    estimatedDesc:"Uses ZATCA's estimation formula for businesses without formal accounting.",
    zakatResults:"Zakat Calculation", zakatSummary:"Zakat Return",
    zakatDue:"ZAKAT DUE", zakatFilingNote:"Annual Zakat return due within 120 days of fiscal year-end.",
    zakatDeadline:"Annual return due within 120 days of fiscal year-end (April 30 for calendar-year companies).",
    calcZakat:"Calculate Zakat",
    mixedNote:"The foreign",
    mixedNote2:"share",
    mixedNote3:"of equity is subject to Corporate Income Tax",
    citCalc:"Indicative CIT",
    // WHT
    whtMod:"Withholding Tax Module", whtTitle:"Withholding Tax Calculator",
    whtDesc:"Calculate WHT on payments to non-residents. Required for cross-border service payments per Saudi Income Tax Law.",
    whtWhen:"When does WHT apply?", whtWhenDesc:"When a Saudi company makes payments to non-resident entities for services performed. The payer is responsible for deducting and remitting.",
    whtRates:"WHT Rate Reference Table", whtRatesSub:"Standard domestic rates — treaties may reduce these",
    paymentType:"Payment Type", rate:"WHT Rate", example:"Example",
    whtCalc:"WHT Calculator", whtCalcSub:"Add one or more cross-border payments",
    grossAmount:"Gross Amount", whtDeducted:"WHT Deducted", netPayable:"Net to Recipient",
    addPayment:"Add Another Payment", calcWHT:"Calculate WHT",
    whtResults:"WHT Breakdown",
    totalWHT:"Total WHT → Remit to ZATCA",
    whtDeadline:"Payment Deadline", whtDeadlineDesc:"10th of the month following the payment date.",
    // FS
    fsMod:"Financial Statements", fsTitle:"Annual Financial Statements",
    fsDesc:"Generate an income statement, balance sheet, and key financial ratios for your business.",
    fiscalYear:"Fiscal Year", incomeStatement:"Income Statement",
    revenue:"Revenue (Turnover)", cogs:"Cost of Goods Sold (COGS)",
    opex:"Operating Expenses", depreciation:"Depreciation & Amortization",
    interestExpense:"Interest Expense", otherIncome:"Other Income",
    balanceSheet:"Balance Sheet",
    assets:"Assets", liabAndEquity:"Liabilities & Equity",
    cash:"Cash & Equivalents", receivables:"Accounts Receivable", inventory:"Inventory",
    ppe:"Property, Plant & Equipment", otherAssets:"Other Assets",
    payables:"Accounts Payable", stDebt:"Short-Term Debt", retained:"Retained Earnings",
    totalCA:"Total Current Assets", totalNCA:"Total Non-Current Assets",
    totalAssets:"TOTAL ASSETS", totalCL:"Total Current Liabilities", totalNCL:"Total Non-Current Liabilities",
    totalLiab:"Total Liabilities", totalEquity:"Total Equity",
    grossProfit:"Gross Profit", ebt:"EBT (Profit before Tax)", netProfit:"Net Profit",
    grossMargin:"Gross Margin", netMargin:"Net Margin",
    ratios:"Key Financial Ratios", ratiosSub:"Liquidity, leverage, and profitability metrics",
    currentRatio:"Current Ratio", debtEquity:"Debt/Equity",
    citLabel:"Corporate Income Tax", citNote:"CIT Liability",
    citNoteDesc:"20% on non-Saudi/GCC-owned profit share. Confirm with your tax advisor.",
    asOf:"As of", generateFS:"Generate Financial Statements",
    fsResults:"Financial Statements",
    balanceWarning:"Balance sheet difference (check inputs)",
    // Deadlines
    deadlinesMod:"Deadlines & Penalties", deadlinesTitle:"ZATCA Filing Calendar",
    deadlinesDesc:"Key filing deadlines and penalty calculator for VAT, Zakat, WHT, and CIT.",
    vatQuarterly:"Quarterly VAT Return", vatWhen:"Within 30 days of quarter-end", vatBadge:"Quarterly",
    vatAnnual:"Annual VAT Return", vatAnnualWhen:"Annual (≤SAR 40M supplies)", vatAnnualBadge:"Annual option",
    zakatAnnual:"Annual Zakat Return", zakatWhen:"Within 120 days of year-end", zakatBadge:"Annual",
    whtMonthly:"Monthly WHT Filing", whtMonthlyWhen:"10th of following month", whtBadge:"Monthly",
    citAnnual:"Corporate Income Tax Return", citWhen:"Within 120 days of year-end", citBadge:"Annual",
    eInvoice:"E-Invoicing (ZATCA Fatoorah)", eInvoiceWhen:"Mandatory — real-time integration", eInvoiceBadge:"Ongoing",
    penaltyCalc:"Penalty Calculator", penaltyCalcSub:"Estimate fines for late filing or payment",
    penaltyWarning:"Late filing and payment trigger penalties. File on time to avoid compounding fines.",
    taxType:"Tax Type", taxAmountDue:"Tax Amount Due (SAR)", daysLate:"Days Late",
    taxDue:"Tax Amount Due", monthsLate:"Late by", months:"months",
    latePenaltyRate:"Late Payment Penalty (1%/month)", misreportPenalty:"Misreporting Penalty",
    totalPenalty:"TOTAL ESTIMATED PENALTY", penaltyTip:"Penalties compound. File even if you cannot pay the full amount — late filing attracts additional fines.",
  },
  ar: {
    appName:"منصة زاتكا", appSub:"المملكة العربية السعودية · الضرائب",
    badge:"🇸🇦 متوافق مع زاتكا",
    tabs:[
      {id:"vat",   icon:"📊", label:"ضريبة القيمة المضافة"},
      {id:"zakat", icon:"☪️", label:"الزكاة"},
      {id:"wht",   icon:"🔁", label:"الضريبة المحجوبة"},
      {id:"fs",    icon:"📑", label:"القوائم المالية"},
      {id:"dl",    icon:"📅", label:"المواعيد والغرامات"},
    ],
    quarter:"الربع", year:"السنة", recalc:"إعادة الحساب", dlPDF:"تحميل PDF",
    pdfComingSoon:"تصدير PDF متاح في النسخة الكاملة.",
    period:"فترة الإقرار", calcVAT:"احسب إقرار ضريبة القيمة المضافة",
    formula:"المعادلة", annual:"سنوي", filingNote:"ملاحظة التقديم",
    totalSales:"إجمالي المبيعات", totalPurch:"إجمالي المشتريات",
    outputVAT:"ضريبة المخرجات", inputVAT:"ضريبة المدخلات",
    manualOverride:"إدخال مبالغ الضريبة يدوياً",
    vatMod:"وحدة ضريبة القيمة المضافة", vatTitle:"حاسبة إقرار ضريبة القيمة المضافة",
    vatDesc:"احسب إقرارك الربعي أو السنوي لضريبة القيمة المضافة.",
    salesCard:"المبيعات وضريبة المخرجات", salesCardSub:"إيراداتك خلال هذه الفترة",
    purchCard:"المشتريات وضريبة المدخلات", purchCardSub:"مشترياتك ونفقاتك",
    vatResults:"ملخص الإقرار", vatSummary:"إقرار ضريبة القيمة المضافة",
    vatPayable:"صافي الضريبة المستحقة", vatRefund:"صافي الضريبة المستردة", vatZero:"لا ضريبة مستحقة",
    dueZatca:"مبلغ مستحق لهيئة زاتكا", claimZatca:"مطالبة باسترداد", noVat:"لا يوجد مبلغ مستحق",
    vatFilingNote:"التقديم والدفع خلال 30 يوماً من نهاية الربع. الشركات التي تتجاوز 40 مليون ريال تقدم شهرياً.",
    zakatMod:"وحدة الزكاة", zakatTitle:"حاسبة الزكاة",
    zakatDesc:"احسب التزامك الزكوي السنوي. تُطبق على الشركات السعودية وشركات دول مجلس التعاون بنسبة 2.5% من وعاء الزكاة.",
    zakatWho:"من يدفع الزكاة؟", zakatWhoDesc:"الشركات المملوكة لمواطنين سعوديين أو من دول مجلس التعاون. الشركات الأجنبية تدفع ضريبة الدخل (20%) بدلاً منها.",
    zakatMethod:"الإعداد", calcMethod:"طريقة الحساب",
    accounting:"الطريقة المحاسبية", estimated:"الطريقة التقديرية",
    accountingNote:"للشركات التي تحتفظ بسجلات محاسبية ومراجعة مالية. الأكثر شيوعاً.",
    estimatedNote:"للشركات الصغيرة التي لا تحتفظ بسجلات محاسبية.",
    zakatBase:"وعاء الزكاة", zakatBaseDesc:"حقوق الملكية + الديون طويلة الأجل مع تعديلات الإضافات والخصومات",
    equity:"حقوق المساهمين", ltDebt:"الديون طويلة الأجل",
    additions:"الإضافات إلى الوعاء", additionsHint:"المخصصات وتعديلات الأرباح المحتجزة",
    deductions:"الخصومات من الوعاء", deductionsHint:"الأصول الثابتة والاستثمارات طويلة الأجل",
    saudiOwnership:"نسبة الملكية السعودية/خليجية",
    calendarType:"نوع التقويم", gregorian:"ميلادي (2.575%)", hijri:"هجري (2.5%)",
    estimatedBase:"الوعاء التقديري",
    estimatedDesc:"تستخدم معادلة هيئة زاتكا للشركات التي لا تحتفظ بحسابات رسمية.",
    zakatResults:"حساب الزكاة", zakatSummary:"إقرار الزكاة",
    zakatDue:"الزكاة المستحقة", zakatFilingNote:"الإقرار السنوي خلال 120 يوماً من نهاية السنة المالية.",
    zakatDeadline:"الإقرار السنوي خلال 120 يوماً من نهاية السنة المالية (30 أبريل للشركات ذات السنة الميلادية).",
    calcZakat:"احسب الزكاة",
    mixedNote:"الحصة الأجنبية", mixedNote2:"من", mixedNote3:"حقوق الملكية خاضعة لضريبة الدخل على الشركات",
    citCalc:"ضريبة الدخل التقديرية",
    whtMod:"وحدة الضريبة المحجوبة", whtTitle:"حاسبة الضريبة المحجوبة",
    whtDesc:"احسب الضريبة المحجوبة على المدفوعات للأطراف غير المقيمة.",
    whtWhen:"متى تُطبق الضريبة المحجوبة؟", whtWhenDesc:"عند قيام شركة سعودية بمدفوعات لجهات غير مقيمة مقابل خدمات.",
    whtRates:"جدول معدلات الضريبة المحجوبة", whtRatesSub:"المعدلات الموحدة — قد تخفضها معاهدات الازدواج الضريبي",
    paymentType:"نوع الدفع", rate:"المعدل", example:"مثال",
    whtCalc:"حاسبة الضريبة المحجوبة", whtCalcSub:"أضف مدفوعة أو أكثر عابرة للحدود",
    grossAmount:"المبلغ الإجمالي", whtDeducted:"الضريبة المحجوبة", netPayable:"الصافي للمستفيد",
    addPayment:"إضافة دفعة أخرى", calcWHT:"احسب الضريبة المحجوبة",
    whtResults:"تفصيل الضريبة المحجوبة",
    totalWHT:"إجمالي الضريبة → التحويل لزاتكا",
    whtDeadline:"موعد الدفع", whtDeadlineDesc:"اليوم العاشر من الشهر التالي لتاريخ الدفع.",
    fsMod:"القوائم المالية", fsTitle:"القوائم المالية السنوية",
    fsDesc:"أنشئ قائمة الدخل والميزانية العمومية والنسب المالية الرئيسية.",
    fiscalYear:"السنة المالية", incomeStatement:"قائمة الدخل",
    revenue:"الإيرادات", cogs:"تكلفة البضائع المباعة",
    opex:"المصروفات التشغيلية", depreciation:"الاستهلاك والإطفاء",
    interestExpense:"مصروف الفائدة", otherIncome:"إيرادات أخرى",
    balanceSheet:"الميزانية العمومية",
    assets:"الأصول", liabAndEquity:"الالتزامات وحقوق الملكية",
    cash:"النقدية والمعادلات", receivables:"الذمم المدينة", inventory:"المخزون",
    ppe:"الممتلكات والمصانع والمعدات", otherAssets:"أصول أخرى",
    payables:"الذمم الدائنة", stDebt:"ديون قصيرة الأجل", retained:"الأرباح المحتجزة",
    totalCA:"إجمالي الأصول المتداولة", totalNCA:"إجمالي الأصول غير المتداولة",
    totalAssets:"إجمالي الأصول", totalCL:"إجمالي الالتزامات المتداولة", totalNCL:"إجمالي الالتزامات غير المتداولة",
    totalLiab:"إجمالي الالتزامات", totalEquity:"إجمالي حقوق الملكية",
    grossProfit:"مجمل الربح", ebt:"الربح قبل الضريبة", netProfit:"صافي الربح",
    grossMargin:"هامش الربح الإجمالي", netMargin:"هامش صافي الربح",
    ratios:"النسب المالية الرئيسية", ratiosSub:"السيولة والرافعة المالية والربحية",
    currentRatio:"نسبة التداول", debtEquity:"الدين/حقوق الملكية",
    citLabel:"ضريبة الدخل على الشركات", citNote:"التزام ضريبة الدخل",
    citNoteDesc:"20% على حصة الملكية الأجنبية. تأكد مع مستشارك الضريبي.",
    asOf:"كما في", generateFS:"أنشئ القوائم المالية",
    fsResults:"القوائم المالية",
    balanceWarning:"فارق في الميزانية العمومية (راجع المدخلات)",
    deadlinesMod:"المواعيد والغرامات", deadlinesTitle:"تقويم التقديم لدى زاتكا",
    deadlinesDesc:"مواعيد التقديم الرئيسية وحاسبة الغرامات.",
    vatQuarterly:"الإقرار الربعي لضريبة القيمة المضافة", vatWhen:"خلال 30 يوماً من نهاية الربع", vatBadge:"ربعي",
    vatAnnual:"الإقرار السنوي لضريبة القيمة المضافة", vatAnnualWhen:"للشركات الصغيرة (≤40 مليون)", vatAnnualBadge:"سنوي",
    zakatAnnual:"الإقرار السنوي للزكاة", zakatWhen:"خلال 120 يوماً من نهاية السنة", zakatBadge:"سنوي",
    whtMonthly:"إقرار الضريبة المحجوبة الشهري", whtMonthlyWhen:"اليوم العاشر من الشهر التالي", whtBadge:"شهري",
    citAnnual:"إقرار ضريبة الدخل على الشركات", citWhen:"خلال 120 يوماً من نهاية السنة", citBadge:"سنوي",
    eInvoice:"الفوترة الإلكترونية (فاتورة)", eInvoiceWhen:"إلزامي — تكامل فوري مع زاتكا", eInvoiceBadge:"مستمر",
    penaltyCalc:"حاسبة الغرامات", penaltyCalcSub:"تقدير الغرامات عن التأخر في التقديم أو الدفع",
    penaltyWarning:"يُطبق التأخر في التقديم والدفع غرامات. قدم في الوقت المحدد.",
    taxType:"نوع الضريبة", taxAmountDue:"مبلغ الضريبة المستحقة (ريال)", daysLate:"أيام التأخر",
    taxDue:"الضريبة المستحقة", monthsLate:"تأخر بمقدار", months:"أشهر",
    latePenaltyRate:"غرامة التأخر (1% شهرياً)", misreportPenalty:"غرامة التقارير الخاطئة",
    totalPenalty:"إجمالي الغرامة التقديرية", penaltyTip:"الغرامات تتراكم. قدم حتى لو لم تتمكن من السداد الكامل.",
  }
};

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function ZATCASuite() {
  const [lang, setLang] = useState("en");
  const [tab, setTab] = useState("vat");
  const t = TR[lang];
  const isRtl = lang === "ar";

  return (
    <>
      <style>{STYLE}</style>
      <div className={`app${isRtl?" rtl":""}`} style={{direction:isRtl?"rtl":"ltr",fontFamily:"'Tajawal',system-ui,sans-serif"}}>
        {/* Topbar */}
        <header className="topbar">
          <div className="logo">
            <div className="logo-mark">SA</div>
            <div>
              <div className="logo-name">{t.appName}</div>
              <div className="logo-sub">{t.appSub}</div>
            </div>
          </div>
          <div className="topbar-right">
            <span className="badge-pill">{t.badge}</span>
            <div className="lang-pill">
              <button className={`lang-btn${lang==="en"?" on":""}`} onClick={()=>setLang("en")}>EN</button>
              <button className={`lang-btn${lang==="ar"?" on":""}`} onClick={()=>setLang("ar")}>عربي</button>
            </div>
          </div>
        </header>

        {/* Nav */}
        <nav className="nav-tabs">
          {t.tabs.map(tb=>(
            <button key={tb.id} className={`nav-tab${tab===tb.id?" on":""}`} onClick={()=>setTab(tb.id)}>
              {tb.icon} {tb.label}
            </button>
          ))}
        </nav>

        {/* Main */}
        <main className="main">
          {tab==="vat"   && <ModuleVAT   lang={lang} t={t}/>}
          {tab==="zakat" && <ModuleZakat lang={lang} t={t}/>}
          {tab==="wht"   && <ModuleWHT   lang={lang} t={t}/>}
          {tab==="fs"    && <ModuleFS    lang={lang} t={t}/>}
          {tab==="dl"    && <ModuleDeadlines lang={lang} t={t}/>}
        </main>

        <footer>
          {lang==="en"
            ? "For informational purposes only. Not a substitute for certified tax advice. Verify all figures with a ZATCA-registered tax advisor."
            : "للأغراض الإعلامية فقط. ليس بديلاً عن الاستشارة الضريبية المعتمدة. تحقق من جميع الأرقام مع مستشار ضريبي مسجل لدى زاتكا."}
        </footer>
      </div>
    </>
  );
}
