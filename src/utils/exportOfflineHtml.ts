import { BORE_CLASS_CATALOG } from '../data/boreCatalog';
import { ALL_DETAIL_PARTS } from '../data/explodedPartsCatalog';

async function loadLogoBase64(): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 280;
        canvas.height = img.naturalHeight || 150;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = `${import.meta.env.BASE_URL}assets/aistudio/Logo_MST_pastinempel_a9ae50c6.webp`;
  });
}

export interface OfflineExportDefaults {
  boreMm: number;
  lobeType: '3lobes' | 'bilobes';
  rpm: number;
  pressureKpa: number;
}

/**
 * Generates and downloads a 100% self-contained single-file HTML engineering suite
 * that runs completely offline in any modern browser via file:// with zero CDN dependencies.
 */
export async function exportStandaloneOfflineHtml(
  defaults: OfflineExportDefaults
): Promise<void> {
  const logoDataUrl = await loadLogoBase64();
  const catalogJson = JSON.stringify(BORE_CLASS_CATALOG).replace(/<\//g, '<\\/');
  const partsJson = JSON.stringify(ALL_DETAIL_PARTS).replace(/<\//g, '<\\/');
  const defaultsJson = JSON.stringify(defaults);
  const logoTag = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="MST Watermark" class="wm-logo" />`
    : '';
  const headerLogo = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="MST" style="height:26px;width:auto;opacity:0.9;border-radius:3px" />`
    : '';

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>RootsBlower Offline Engineering Suite (DN40–DN300)</title>
<style>
  :root{--bg:#f8fafc;--card:#fff;--ink:#0f172a;--muted:#475569;--line:#e2e8f0;--amber:#d97706;--sky:#0284c7;--indigo:#4f46e5;--emerald:#059669;--rose:#e11d48}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:var(--bg);color:var(--ink);font-size:13px;line-height:1.45}
  header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid var(--line);padding:0 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;height:52px}
  .brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:14px;white-space:nowrap}
  .badge{font-size:10px;font-family:monospace;background:#dcfce7;color:#166534;padding:2px 7px;border-radius:99px;font-weight:700}
  nav{display:flex;gap:4px;overflow-x:auto;background:#fff;border-bottom:1px solid var(--line);padding:6px 12px}
  nav button{border:1px solid transparent;background:transparent;color:var(--muted);font-size:12px;font-weight:600;padding:6px 12px;border-radius:6px;cursor:pointer;white-space:nowrap}
  nav button.active{background:#0f172a;color:#fff}
  nav button:hover:not(.active){background:#f1f5f9;color:var(--ink)}
  main{max-width:1360px;margin:0 auto;padding:16px;display:grid;gap:14px}
  .bar{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;display:flex;flex-wrap:wrap;align-items:center;gap:14px}
  .ctrl{display:flex;align-items:center;gap:6px;font-size:12px}
  .ctrl label{color:var(--muted);font-weight:600}
  select,input[type=number],input[type=text]{border:1px solid #cbd5e1;border-radius:6px;padding:5px 8px;font-family:monospace;font-size:12px;background:#f8fafc;color:var(--ink)}
  input[type=range]{accent-color:var(--amber)}
  .grid{display:grid;gap:12px}
  .g5{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}
  .g4{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
  .g3{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
  .g2{grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}
  .card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px}
  .card h2{margin:0 0 8px;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px}
  .kpi-label{font-size:11px;color:var(--muted);font-weight:600}
  .kpi-val{font-size:20px;font-weight:800;font-family:monospace;margin-top:3px}
  .kpi-sub{font-size:11px;color:var(--muted);font-family:monospace;margin-top:2px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th,td{padding:7px 9px;border-bottom:1px solid var(--line);text-align:left}
  th{background:#f8fafc;font-weight:700;color:var(--muted);font-size:11px}
  .mono{font-family:monospace}
  .tw{overflow-x:auto}
  .btn{border:1px solid #cbd5e1;background:#fff;color:var(--ink);font-weight:600;font-size:12px;padding:6px 12px;border-radius:6px;cursor:pointer}
  .btn-dark{background:#0f172a;color:#fff;border-color:#0f172a}
  .pill{display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;font-family:monospace}
  .ok{background:#dcfce7;color:#166534}.warn{background:#fef3c7;color:#92400e}.bad{background:#ffe4e6;color:#9f1239}
  svg{width:100%;height:auto;background:#f8fafc;border:1px solid var(--line);border-radius:6px}
  .wm-logo{position:fixed;right:14px;bottom:12px;width:120px;opacity:0.35;pointer-events:none;z-index:5}
  .tab-pane{display:none}.tab-pane.active{display:grid;gap:14px}
  .formula{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-family:ui-monospace,Consolas,monospace;font-size:11.5px;margin:4px 0}
  @media print{header,nav,.no-print,.wm-logo{display:none!important}body{background:#fff}.tab-pane{display:grid!important}.card{break-inside:avoid}}
</style>
</head>
<body>
<header>
  <div class="brand">
    ${headerLogo}
    <span>RootsBlower Engineering Suite</span>
    <span class="badge">OFFLINE STANDALONE</span>
  </div>
  <div style="display:flex;gap:8px" class="no-print">
    <button class="btn btn-dark" onclick="window.print()">Cetak / PDF A–Z</button>
  </div>
</header>

<nav class="no-print" id="navTabs">
  <button class="active" data-tab="overview">Katalog DN40–300</button>
  <button data-tab="thermo">Termodinamika</button>
  <button data-tab="cfdfea">CFD &amp; FEA</button>
  <button data-tab="mbd">Multibody (MBD)</button>
  <button data-tab="pulley">Pulley &amp; V-Belt</button>
  <button data-tab="motor">Electric Motor</button>
  <button data-tab="bom">Akustik &amp; BOM 1–31</button>
  <button data-tab="calc">Kalkulator &amp; Manual</button>
</nav>

<main>
  <!-- Shared Operating Control Bar -->
  <div class="bar no-print">
    <div class="ctrl"><label>Bore</label><select id="inBore"></select></div>
    <div class="ctrl"><label>Rotor</label>
      <select id="inLobe"><option value="3lobes">3-Lobe (Tri-Rotor)</option><option value="bilobes">Bi-Lobe (2-Rotor)</option></select>
    </div>
    <div class="ctrl"><label>RPM</label><input type="range" id="inRpm" min="500" max="2900" step="25" /><span id="lblRpm" class="mono"></span></div>
    <div class="ctrl"><label>ΔP (kPa)</label><input type="range" id="inDp" min="0" max="90" step="1" /><span id="lblDp" class="mono"></span></div>
    <div class="ctrl"><label>T1 (°C)</label><input type="number" id="inT1" value="30" min="5" max="55" style="width:58px" /></div>
    <div class="ctrl"><label>Elevasi (m)</label><input type="number" id="inAlt" value="0" min="0" max="3000" step="50" style="width:72px" /></div>
  </div>

  <!-- TAB 1: Overview & DN40-300 Catalog -->
  <section class="tab-pane active" id="tab-overview">
    <div class="grid g5" id="kpiOverview"></div>
    <div class="grid g2">
      <div class="card"><h2>Dimensi Paket Aktif (Blower, Motor, Skid &amp; Aksesori)</h2><div class="tw"><table id="tblDims"></table></div></div>
      <div class="card"><h2>Kurva Performa Tekanan (0 s/d Maks kPa)</h2><div class="tw"><table id="tblSweep"></table></div></div>
    </div>
  </section>

  <!-- TAB 2: Thermodynamics -->
  <section class="tab-pane" id="tab-thermo">
    <div class="grid g5" id="kpiThermo"></div>
    <div class="grid g2">
      <div class="card"><h2>Diagram P–V Indikator (Isochoric vs Isentropic)</h2><svg id="svgPV" viewBox="0 0 560 220"></svg></div>
      <div class="card"><h2>Diagram T–s &amp; Rugi Entropi</h2><svg id="svgTS" viewBox="0 0 560 220"></svg></div>
    </div>
  </section>

  <!-- TAB 3: CFD & FEA -->
  <section class="tab-pane" id="tab-cfdfea">
    <div class="grid g5" id="kpiCfdFea"></div>
    <div class="grid g2">
      <div class="card"><h2>Gelombang Pulsasi Tekanan 360° (3-Lobe vs Bi-Lobe)</h2><svg id="svgPulse" viewBox="0 0 560 200"></svg></div>
      <div class="card"><h2>Ringkasan Tegangan FEA &amp; Vibrasi Modal</h2><div class="tw"><table id="tblFea"></table></div></div>
    </div>
  </section>

  <!-- TAB 4: Multibody Dynamics -->
  <section class="tab-pane" id="tab-mbd">
    <div class="grid g5" id="kpiMbd"></div>
    <div class="grid g2">
      <div class="card"><h2>Transmisibilitas Isolator Skid (4-Mount)</h2><svg id="svgIso" viewBox="0 0 560 200"></svg></div>
      <div class="card"><h2>Parameter Timing Gear, Rotor, V-Belt &amp; Bearing ISO 281</h2><div class="tw"><table id="tblMbd"></table></div></div>
    </div>
  </section>

  <!-- TAB 5: Pulley & V-Belt -->
  <section class="tab-pane" id="tab-pulley">
    <div class="bar no-print">
      <div class="ctrl"><label>Profil</label><select id="pProf"><option>SPZ</option><option>SPA</option><option selected>SPB</option><option>SPC</option></select></div>
      <div class="ctrl"><label>Motor RPM</label><select id="pRpm"><option>960</option><option selected>1450</option><option>2900</option></select></div>
      <div class="ctrl"><label>d1 (mm)</label><input type="number" id="pD1" value="180" step="5" style="width:72px" /></div>
      <div class="ctrl"><label>d2 (mm)</label><input type="number" id="pD2" value="160" step="5" style="width:72px" /></div>
      <div class="ctrl"><label>Jarak C (mm)</label><input type="number" id="pC" value="520" step="10" style="width:76px" /></div>
      <div class="ctrl"><label>SF (Ks)</label><input type="number" id="pKs" value="1.30" step="0.05" style="width:68px" /></div>
    </div>
    <div class="grid g5" id="kpiPulley"></div>
    <div class="card"><h2>Skematik Pulley &amp; V-Belt (Skala Dinamis)</h2><svg id="svgBelt" viewBox="0 0 600 220"></svg></div>
  </section>

  <!-- TAB 6: Electric Motor -->
  <section class="tab-pane" id="tab-motor">
    <div class="bar no-print">
      <div class="ctrl"><label>Fasa</label><select id="mPhase"><option value="3P">3-Fasa (380V)</option><option value="1P">1-Fasa (220V)</option></select></div>
      <div class="ctrl"><label>Kelas IE</label><select id="mIE"><option>IE1</option><option>IE2</option><option selected>IE3</option><option>IE4</option></select></div>
      <div class="ctrl"><label>Starter</label><select id="mStart"><option value="DOL">DOL</option><option value="STAR_DELTA" selected>Star-Delta</option><option value="SOFT">Soft Starter</option><option value="VFD">VFD</option></select></div>
      <div class="ctrl"><label>Kabel (m)</label><input type="number" id="mLen" value="25" min="1" style="width:68px" /></div>
      <div class="ctrl"><label>Jam/Hari</label><input type="number" id="mHrs" value="16" min="1" max="24" style="width:60px" /></div>
      <div class="ctrl"><label>Tarif Rp/kWh</label><input type="number" id="mTariff" value="1445" step="50" style="width:82px" /></div>
    </div>
    <div class="grid g5" id="kpiMotor"></div>
    <div class="card"><h2>Proteksi PUIL 2020, Kabel Tembaga, Kapasitor Bank &amp; Biaya PLN</h2><div class="tw"><table id="tblMotor"></table></div></div>
  </section>

  <!-- TAB 7: Acoustic & BOM 1-31 -->
  <section class="tab-pane" id="tab-bom">
    <div class="card"><h2>Estimasi Kebisingan &amp; Kepatuhan K3 (Permenaker 5/2018)</h2><div id="acousticBox"></div></div>
    <div class="card"><h2>Bill of Materials (BOM) — 31 Komponen Lengkap</h2><div class="tw"><table id="tblBom"></table></div></div>
  </section>

  <!-- TAB 8: Offline Calculator & Manual -->
  <section class="tab-pane" id="tab-calc">
    <div class="card">
      <h2>Kalkulator Ilmiah Offline</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <input type="text" id="exprIn" value="sqrt(50) * 0.132" style="flex:1;min-width:220px;font-size:15px" />
        <button class="btn btn-dark" onclick="evalOffline()">Hitung (=)</button>
      </div>
      <div id="exprOut" class="formula" style="font-size:16px;font-weight:800">= 0.933381</div>
      <div style="font-size:11px;color:var(--muted)">Mendukung: +, -, *, /, ^, (), sqrt(), sin(), cos(), tan(), log(), ln(), pi, e</div>
    </div>
    <div class="card">
      <h2>Referensi Ilmiah Resmi &amp; Ringkasan Manual A–Z</h2>
      <div class="formula">Q_th = (Vd × N)/1000 | Q_s = Q_th − k_s·√ΔP | P_shaft = (Q_th·ΔP)/(60·η_m) + P_f &nbsp; [ISO 1217:2009]</div>
      <div class="formula">ΔT = T1·[(rp)^0.2857 − 1]/η_t | Δs = cp·ln(T2/T1) − R·ln(rp) | İ = T1·ṁ·Δs &nbsp; [Çengel &amp; Boles, 2019]</div>
      <div class="formula">Re = ρ1·v1·D/μ | q = ½ρv² | σ_vm = Kt·√(σ_b² + 3τ²) | δ = FL³/(48EI) &nbsp; [White 2016; Shigley 2020]</div>
      <div class="formula">L10h = (10⁶/60N)·(C/Peq)^(10/3) | Tr = √(1+(2ζr)²)/√((1−r²)²+(2ζr)²) &nbsp; [ISO 281:2007; Rao 2018]</div>
      <div class="formula">L = 2C + π(d1+d2)/2 + (d2−d1)²/4C | (T1−Tc)/(T2−Tc) = exp(μ'θ1) &nbsp; [ISO 4183/4184/5292]</div>
      <div class="formula">In = 1000·Pn / (√3·V·η·cosφ) | ΔV = √3·I·L·(R·cosφ + X·sinφ) &nbsp; [IEC 60034; PUIL 2020]</div>
    </div>
  </section>
</main>
${logoTag}

<script>
const CATALOG = ${catalogJson};
const PARTS = ${partsJson};
const DEFAULTS = ${defaultsJson};
const STD_KW = [0.75,1.1,1.5,2.2,3,4,5.5,7.5,11,15,18.5,22,30,37,45,55,75,90,110,132,160,200,250];
const BELTS = {
  SPZ:{w:9.7,m:0.072,minD:63,kp:0.058,kc:0.00052,lens:[630,710,800,900,1000,1120,1250,1400,1500,1600,1800,2000,2240,2500,2800,3150]},
  SPA:{w:12.7,m:0.123,minD:90,kp:0.118,kc:0.00088,lens:[800,900,1000,1120,1250,1400,1600,1800,2000,2240,2500,2800,3150,3550,4000]},
  SPB:{w:16.3,m:0.195,minD:140,kp:0.245,kc:0.00142,lens:[1250,1400,1600,1800,2000,2240,2500,2800,3000,3150,3550,4000,4500,5000]},
  SPC:{w:22,m:0.375,minD:224,kp:0.515,kc:0.00265,lens:[2000,2240,2500,2800,3000,3150,3550,4000,4500,5000,5600,6300]}
};
const CABLES = [[1.5,18,14.8,0.11],[2.5,24,8.91,0.105],[4,32,5.57,0.1],[6,41,3.71,0.095],[10,57,2.24,0.09],[16,76,1.41,0.086],[25,101,0.889,0.083],[35,125,0.641,0.081],[50,151,0.473,0.08],[70,192,0.328,0.078],[95,232,0.236,0.077],[120,269,0.188,0.076],[150,309,0.153,0.075],[185,353,0.123,0.074],[240,415,0.094,0.073],[300,477,0.075,0.072]];
const BREAKERS = [6,10,16,20,25,32,40,50,63,80,100,125,160,200,250,315,400,500,630,800];

const $ = (id) => document.getElementById(id);
const stdKw = (psh) => STD_KW.find(k => k >= psh * 1.15) || 250;
const kpiHtml = (l,v,s) => \`<div class="card"><div class="kpi-label">\${l}</div><div class="kpi-val">\${v}</div><div class="kpi-sub">\${s}</div></div>\`;

// Init bore dropdown
const inBore = $('inBore');
CATALOG.forEach(b => {
  const o = document.createElement('option');
  o.value = b.boreMm; o.textContent = \`Ø\${b.boreMm} mm (\${b.dnLabel} · \${b.modelCode})\`;
  inBore.appendChild(o);
});
inBore.value = String(DEFAULTS.boreMm);
$('inLobe').value = DEFAULTS.lobeType;
$('inRpm').value = String(DEFAULTS.rpm);
$('inDp').value = String(DEFAULTS.pressureKpa);

// Populate BOM once
$('tblBom').innerHTML = '<thead><tr><th>No</th><th>Kode</th><th>Nama Komponen</th><th>Material</th><th>Qty</th><th>Kelompok</th></tr></thead><tbody>' +
  PARTS.map(p => \`<tr><td class="mono">\${p.no}</td><td class="mono">\${p.code}</td><td><b>\${p.nameId}</b></td><td>\${p.material}</td><td class="mono">\${p.qty}</td><td>\${p.group}</td></tr>\`).join('') + '</tbody>';

// Tab switching
document.querySelectorAll('#navTabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#navTabs button').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');
  });
});

function recompute() {
  const boreMm = Number(inBore.value);
  const spec = CATALOG.find(b => b.boreMm === boreMm) || CATALOG[5];
  const isTri = $('inLobe').value === '3lobes';
  const rpmEl = $('inRpm'), dpEl = $('inDp');
  rpmEl.min = spec.rpmMin; rpmEl.max = spec.rpmMax;
  dpEl.max = spec.maxPressureKpa;
  const rpm = Math.min(spec.rpmMax, Math.max(spec.rpmMin, Number(rpmEl.value)));
  const dp = Math.min(spec.maxPressureKpa, Math.max(0, Number(dpEl.value)));
  rpmEl.value = rpm; dpEl.value = dp;
  $('lblRpm').textContent = rpm; $('lblDp').textContent = dp;

  const t1C = Number($('inT1').value) || 30, alt = Number($('inAlt').value) || 0;
  const t1K = t1C + 273.15;
  const p1 = 101.325 * Math.pow(1 - 2.25577e-5 * alt, 5.25588);
  const p2 = p1 + dp;
  const rp = p2 / p1;
  const rho1 = (p1 * 1000) / (287.058 * t1K);

  const vd = isTri ? spec.displacementTriLRev : spec.displacementBiLRev;
  const ks = isTri ? spec.slipCoeffTri : spec.slipCoeffBi;
  const etaM = spec.mechEffBase + (isTri ? 0.015 : -0.01);
  const etaT = isTri ? 0.78 : 0.73;
  const qTh = vd * rpm / 1000;
  const qSlip = dp === 0 ? 0 : ks * Math.sqrt(dp);
  const qs = Math.max(0.05, qTh - qSlip);
  const etaV = (qs / qTh) * 100;
  const pShaft = (qTh * dp) / (60 * etaM) + spec.frictionKwBase;
  const mKw = stdKw(pShaft);
  const t2sK = t1K * Math.pow(rp, 0.2857);
  const t2sC = t2sK - 273.15;
  const dT = dp === 0 ? 0 : (t1K * (Math.pow(rp, 0.2857) - 1)) / etaT;
  const t2C = t1C + dT;
  const mDot = (rho1 * qs) / 60;
  const mDotTh = (rho1 * qTh) / 60;
  const pIsen = mDotTh * 1.005 * (t2sK - t1K);
  const pIso = (p1 * qTh / 60) * Math.log(rp);
  const dS = dp === 0 ? 0 : 1.005 * Math.log((t2C + 273.15) / t1K) - 0.287058 * Math.log(rp);
  const exLoss = t1K * mDot * Math.max(0, dS);

  // Overview KPIs & Tables
  $('kpiOverview').innerHTML =
    kpiHtml('Model & Bore', spec.dnLabel, spec.modelCode + ' · Max ' + spec.maxPressureKpa + ' kPa') +
    kpiHtml('Kapasitas Efektif Qs', qs.toFixed(2) + ' m³/m', (qs*35.3147).toFixed(0) + ' CFM · ηv ' + etaV.toFixed(1) + '%') +
    kpiHtml('Daya Poros', pShaft.toFixed(2) + ' kW', 'Motor IEC ' + mKw + ' kW') +
    kpiHtml('Suhu Discharge T2', t2C.toFixed(1) + ' °C', 'rp ' + rp.toFixed(2) + ' · ρ1 ' + rho1.toFixed(3)) +
    kpiHtml('Berat Paket Est.', (spec.mech.blowerWeightKg + spec.mech.skidWeightKg + spec.mech.accessoriesWeightKg + 22 + mKw*6.8).toFixed(0) + ' kg', spec.mech.skidProfile);

  $('tblDims').innerHTML = '<tbody>' + [
    ['Bare-Shaft Blower (L×W×H)', spec.mech.blowerLengthMm + ' × ' + spec.mech.blowerWidthMm + ' × ' + spec.mech.blowerHeightMm + ' mm'],
    ['Impeller (OD × L)', 'Ø' + spec.mech.impellerOdMm + ' × ' + spec.mech.impellerLengthMm + ' mm'],
    ['Poros Penggerak', 'Ø' + spec.mech.shaftDiamMm + ' mm'],
    ['Skid Frame (' + spec.mech.skidProfile + ')', spec.mech.skidLengthMm + ' × ' + spec.mech.skidWidthMm + ' × ' + spec.mech.skidHeightMm + ' mm'],
    ['Intake Silencer', 'Ø' + spec.mech.intakeSilencerOdMm + ' × ' + spec.mech.intakeSilencerHeightMm + ' mm'],
    ['Discharge Silencer', 'Ø' + spec.mech.dischargeSilencerOdMm + ' × ' + spec.mech.dischargeSilencerLenMm + ' mm'],
    ['Profil Sabuk & Valve', spec.mech.beltProfile + ' · PRV ' + spec.mech.safetyValveSize]
  ].map(r => \`<tr><td>\${r[0]}</td><td class="mono"><b>\${r[1]}</b></td></tr>\`).join('') + '</tbody>';

  const dps = [0,10,20,30,40,50,60,spec.maxPressureKpa].filter((v,i,a)=>a.indexOf(v)===i && v<=spec.maxPressureKpa).sort((a,b)=>a-b);
  $('tblSweep').innerHTML = '<thead><tr><th>ΔP</th><th>Qs</th><th>ηv</th><th>Pshaft</th><th>Motor</th></tr></thead><tbody>' +
    dps.map(d => {
      const s = d===0?0:ks*Math.sqrt(d), q=Math.max(0,qTh-s), p=(qTh*d)/(60*etaM)+spec.frictionKwBase;
      return \`<tr><td class="mono">\${d} kPa</td><td class="mono">\${q.toFixed(2)}</td><td class="mono">\${(q/qTh*100).toFixed(1)}%</td><td class="mono">\${p.toFixed(2)} kW</td><td class="mono"><b>\${stdKw(p)} kW</b></td></tr>\`;
    }).join('') + '</tbody>';

  // Thermo KPIs & SVGs
  const thBadge = t2C>=120?'<span class="pill bad">KRITIS</span>':t2C>=95?'<span class="pill warn">WASPADA</span>':'<span class="pill ok">AMAN</span>';
  $('kpiThermo').innerHTML =
    kpiHtml('P1 / rp', p1.toFixed(1) + ' kPa', 'rp = ' + rp.toFixed(3)) +
    kpiHtml('Laju Massa ṁ', mDot.toFixed(4) + ' kg/s', 'ρ1 ' + rho1.toFixed(3) + ' kg/m³') +
    kpiHtml('T2s / T2 Aktual', t2C.toFixed(1) + ' °C', 'T2s ' + t2sC.toFixed(1) + ' °C ' + thBadge) +
    kpiHtml('P_isen / P_iso', pIsen.toFixed(2) + ' kW', 'P_iso ' + pIso.toFixed(2) + ' kW') +
    kpiHtml('Eksergi Hilang İ', exLoss.toFixed(2) + ' kW', 'Δs ' + dS.toFixed(4) + ' kJ/kgK');

  const pMaxY = p2 * 1.15;
  const vy = (p) => 190 - (p / pMaxY) * 165;
  const v1x = 490, v2x = Math.max(120, 490 / Math.pow(rp, 1/1.4));
  let isenPts = ''; for(let i=0;i<=20;i++){const vx=v1x-(v1x-v2x)*(i/20); const vRatio=(vx-40)/(v1x-40); const pr=p1*Math.pow(1/Math.max(0.2,vRatio),1.4); isenPts+=(i===0?'M':'L')+vx.toFixed(1)+','+vy(Math.min(pMaxY,pr)).toFixed(1)+' ';}
  $('svgPV').innerHTML = \`<line x1="60" y1="20" x2="60" y2="195" stroke="#94a3b8"/><line x1="60" y1="195" x2="520" y2="195" stroke="#94a3b8"/>
    <rect x="60" y="\${vy(p2)}" width="430" height="\${vy(p1)-vy(p2)}" fill="rgba(245,158,11,0.18)" stroke="#d97706" stroke-width="2"/>
    <path d="\${isenPts}" fill="none" stroke="#0284c7" stroke-width="2.2"/>
    <text x="68" y="34" font-size="11" font-family="monospace" fill="#475569">P2 = \${p2.toFixed(1)} kPa (Isokorik: Amber | Isentropik: Biru)</text>
    <text x="68" y="212" font-size="10" font-family="monospace" fill="#64748b">V_min ←──────── Volume Ruang ────────→ V1 (1.0)</text>\`;

  const tsMax = Math.max(100, t2C + 25);
  const tY = (t) => 190 - ((t - (t1C - 10)) / Math.max(30, tsMax - (t1C - 10))) * 165;
  const sX = 120 + Math.min(340, Math.max(0, dS) * 1400);
  $('svgTS').innerHTML = \`<line x1="60" y1="20" x2="60" y2="195" stroke="#94a3b8"/><line x1="60" y1="195" x2="520" y2="195" stroke="#94a3b8"/>
    <line x1="120" y1="\${tY(t1C)}" x2="120" y2="\${tY(t2sC)}" stroke="#0284c7" stroke-width="2.2" stroke-dasharray="4 3"/>
    <line x1="120" y1="\${tY(t1C)}" x2="\${sX}" y2="\${tY(t2C)}" stroke="#e11d48" stroke-width="2.4"/>
    <circle cx="120" cy="\${tY(t1C)}" r="4" fill="#0f172a"/><circle cx="120" cy="\${tY(t2sC)}" r="4" fill="#0284c7"/><circle cx="\${sX}" cy="\${tY(t2C)}" r="4" fill="#e11d48"/>
    <text x="130" y="\${tY(t2sC)+4}" font-size="10" font-family="monospace" fill="#0369a1">2s (\${t2sC.toFixed(1)}°C)</text>
    <text x="\${Math.min(410,sX+8)}" y="\${tY(t2C)+4}" font-size="10" font-family="monospace" fill="#be123c">2 (\${t2C.toFixed(1)}°C)</text>
    <text x="68" y="212" font-size="10" font-family="monospace" fill="#64748b">Entropi s (Δs = \${dS.toFixed(4)} kJ/kg·K)</text>\`;

  // CFD & FEA
  const dM = boreMm / 1000, area = Math.PI * dM * dM / 4;
  const v1 = (qs / 60) / area;
  const re = rho1 * v1 * dM / 1.85e-5;
  const bpf = 2 * (isTri ? 3 : 2) * (rpm / 60);
  const ripplePct = dp === 0 ? 0 : (isTri ? 12.8 : 34.5) + (dp / 80) * (isTri ? 3.2 : 8.4);
  const dImpM = spec.mech.impellerOdMm / 1000, dShaftM = spec.mech.shaftDiamMm / 1000;
  const torque = 9550 * pShaft / rpm;
  const fGas = dp * 1000 * dImpM * (spec.mech.impellerLengthMm / 1000) * (isTri ? 0.52 : 0.62);
  const fBelt = (torque / Math.max(0.055, dImpM * 0.52)) * 1.55;
  const spanM = (spec.mech.impellerLengthMm * 1.45 + 65) / 1000;
  const M = fGas * spanM / 4 + fBelt * 0.065;
  const tau = (16 * torque / (Math.PI * Math.pow(dShaftM, 3))) / 1e6;
  const sigB = (32 * M / (Math.PI * Math.pow(dShaftM, 3))) / 1e6;
  const kt = isTri ? 1.72 : 2.15;
  const vm = Math.max(8, Math.sqrt(sigB*sigB + 3*tau*tau) * kt + (rpm/2900)*5.2);
  const sf = Math.min(25, 310 / vm);
  const I = Math.PI * Math.pow(dShaftM, 4) / 64;
  const defl = ((fGas + fBelt*0.65) * Math.pow(spanM, 3) / (48 * 206e9 * I)) * 1000;

  $('kpiCfdFea').innerHTML =
    kpiHtml('Kecepatan Pipa v1', v1.toFixed(1) + ' m/s', 'Ø' + boreMm + ' mm') +
    kpiHtml('Reynolds (Re)', (re/1000).toFixed(1) + 'k', re>=4000?'Turbulen Penuh':'Transisi/Laminar') +
    kpiHtml('Pulsasi BPF', '±' + ripplePct.toFixed(1) + '%', bpf.toFixed(1) + ' Hz') +
    kpiHtml('Von Mises Puncak', vm.toFixed(1) + ' MPa', 'SF ' + sf.toFixed(2) + '× (Sy 310)') +
    kpiHtml('Defleksi Poros δ', defl.toFixed(3) + ' mm', 'Torsi ' + torque.toFixed(1) + ' N·m');

  const mkWave = (n, rp) => {let d='';const amp=(Math.max(4,rp)/45)*65;for(let i=0;i<=120;i++){const th=(i/120)*Math.PI*2;const y=100-(Math.sin(th*n)+0.28*Math.sin(th*n*2-0.5))*amp*0.78;d+=(i===0?'M':'L')+((i/120)*560).toFixed(1)+','+y.toFixed(1)+' ';}return d;};
  $('svgPulse').innerHTML = \`<line x1="0" y1="100" x2="560" y2="100" stroke="#cbd5e1" stroke-dasharray="4 4"/>
    <path d="\${mkWave(4, (34.5+(dp/80)*8.4))}" fill="none" stroke="#f59e0b" stroke-width="2.2"/>
    <path d="\${mkWave(6, (12.8+(dp/80)*3.2))}" fill="none" stroke="#2563eb" stroke-width="2.4"/>
    <text x="10" y="18" font-size="10" font-family="monospace" fill="#475569">Bi-Lobe (Amber, 4×) vs 3-Lobe (Biru, 6×) · 360° Putaran</text>\`;

  $('tblFea').innerHTML = '<tbody>' + [
    ['Torsi Poros Penggerak', torque.toFixed(1) + ' N·m'],
    ['Gaya Radial Gas / Tarikan Belt', fGas.toFixed(0) + ' N / ' + fBelt.toFixed(0) + ' N'],
    ['Tegangan Lentur σb / Geser τ', sigB.toFixed(1) + ' / ' + tau.toFixed(1) + ' MPa'],
    ['Von Mises Puncak (Fillet Kt)', vm.toFixed(1) + ' MPa (Kt ' + kt + ')'],
    ['Safety Factor (Sy 310 MPa)', sf.toFixed(2) + '×'],
    ['Defleksi Poros (Batas ≤0.12 mm)', defl.toFixed(4) + ' mm']
  ].map(r => \`<tr><td>\${r[0]}</td><td class="mono"><b>\${r[1]}</b></td></tr>\`).join('') + '</tbody>';

  // MBD
  const dpGearM = Math.max(70, spec.mech.centerDistMm) / 1000;
  const zG = Math.max(24, Math.round(dpGearM*1000/4.2));
  const gmf = zG * rpm / 60;
  const kv = 1 + Math.min(0.45, Math.sqrt(Math.PI*dpGearM*rpm/60)*0.08);
  const Ft = (2 * torque * 0.48 / dpGearM) * kv;
  const pEq = (Math.max(fBelt*0.85+fGas*0.55, Ft*0.52+fGas*0.45) + 0.6*Ft*Math.tan(18*Math.PI/180)) / 1000;
  const Cdyn = Math.max(18, 0.042 * Math.pow(spec.mech.shaftDiamMm, 2.02));
  const l10h = Math.min(250000, (1e6 / (60*rpm)) * Math.pow(Cdyn / Math.max(0.1, pEq), 10/3));
  const massPkg = spec.mech.blowerWeightKg + spec.mech.skidWeightKg + spec.mech.accessoriesWeightKg + 22 + mKw*6.8;
  const fnz = (1 / (2*Math.PI)) * Math.sqrt((9.81 / 0.0045));
  const rIso = (rpm/60) / fnz;
  const tr = Math.sqrt(1 + Math.pow(0.15*rIso, 2)) / Math.sqrt(Math.pow(1-rIso*rIso, 2) + Math.pow(0.15*rIso, 2));
  const isoEff = (1 - tr) * 100;

  $('kpiMbd').innerHTML =
    kpiHtml('Gaya Gear Ft', Ft.toFixed(0) + ' N', 'GMF ' + gmf.toFixed(0) + ' Hz (' + zG + 'T)') +
    kpiHtml('Umur Bearing L10h', (l10h/1000).toFixed(1) + 'k jam', 'Peq ' + pEq.toFixed(2) + ' kN') +
    kpiHtml('Isolasi Skid', isoEff.toFixed(0) + '%', 'Tr ' + tr.toFixed(2) + ' · fn ' + fnz.toFixed(1) + ' Hz') +
    kpiHtml('Massa Paket', massPkg.toFixed(0) + ' kg', '4 Elastomer Mount') +
    kpiHtml('Faktor Dinamis Kv', kv.toFixed(2), 'Heliks 18°');

  let isoPath = '';
  for(let i=0;i<=60;i++){const f=i;const r=f/fnz;const t=Math.min(4,Math.sqrt(1+Math.pow(0.15*r,2))/Math.sqrt(Math.pow(1-r*r,2)+Math.pow(0.15*r,2)));isoPath+=(i===0?'M':'L')+(40+(f/60)*500).toFixed(1)+','+(180-(t/4)*155).toFixed(1)+' ';}
  const sx = 40 + (Math.min(60, rpm/60)/60)*500;
  $('svgIso').innerHTML = \`<line x1="40" y1="\${180-(1/4)*155}" x2="540" y2="\${180-(1/4)*155}" stroke="#64748b" stroke-dasharray="4 4"/>
    <line x1="\${sx}" y1="20" x2="\${sx}" y2="180" stroke="#0f172a" stroke-dasharray="3 3"/>
    <path d="\${isoPath}" fill="none" stroke="#059669" stroke-width="2.4"/>
    <text x="45" y="195" font-size="10" font-family="monospace" fill="#64748b">0 Hz — 30 Hz — 60 Hz (Garis putus: 1X = \${(rpm/60).toFixed(1)} Hz, Tr = \${tr.toFixed(2)})</text>\`;

  $('tblMbd').innerHTML = '<tbody>' + [
    ['Timing Gear Tangensial Ft', Ft.toFixed(0) + ' N'],
    ['Gear Mesh Frequency (GMF)', gmf.toFixed(0) + ' Hz'],
    ['Beban Ekuivalen Bearing Peq', pEq.toFixed(2) + ' kN (C = ' + Cdyn.toFixed(1) + ' kN)'],
    ['Umur Lelah Bearing ISO 281', Math.round(l10h).toLocaleString('id-ID') + ' jam'],
    ['Frekuensi Bounce Skid fnz', fnz.toFixed(2) + ' Hz'],
    ['Efisiensi Isolasi Getaran', isoEff.toFixed(1) + '% (Tr = ' + tr.toFixed(2) + ')']
  ].map(r => \`<tr><td>\${r[0]}</td><td class="mono"><b>\${r[1]}</b></td></tr>\`).join('') + '</tbody>';

  // Pulley & V-Belt
  const pr = BELTS[$('pProf').value], n1 = Number($('pRpm').value), d1 = Number($('pD1').value)||180, d2 = Number($('pD2').value)||160, cTgt = Number($('pC').value)||520, Ks = Number($('pKs').value)||1.3;
  const vBelt = Math.PI * d1 * n1 / 60000, dS = Math.min(d1,d2), dL = Math.max(d1,d2);
  const Lth = 2*cTgt + Math.PI/2*(dL+dS) + Math.pow(dL-dS,2)/(4*cTgt);
  const Lstd = pr.lens.reduce((best,l)=>Math.abs(l-Lth)<Math.abs(best-Lth)?l:best, pr.lens[0]);
  const bV = 2*Lstd - Math.PI*(dL+dS);
  const Cact = (bV + Math.sqrt(Math.max(0, bV*bV - 8*Math.pow(dL-dS,2)))) / 8;
  const theta1 = 180 - 2*Math.asin(Math.min(0.99,(dL-dS)/(2*Cact)))*180/Math.PI;
  const Pd = pShaft * Ks;
  const kTh = Math.min(1.05, Math.max(0.7, 1.25*(1-Math.pow(10,-theta1/350))));
  const pPerBelt = Math.max(0.3, (pr.kp*Math.pow(dS/Math.max(63,pr.minD*1.15),0.35)*vBelt - pr.kc*Math.pow(vBelt,3))*kTh);
  const zBelt = Math.max(1, Math.ceil(Pd / pPerBelt));
  const FtB = 1000*Pd/Math.max(0.5,vBelt), Tc = pr.m*vBelt*vBelt;
  const muEff = 0.32/Math.sin(20*Math.PI/180), expM = Math.exp(muEff*theta1*Math.PI/180);
  const T2b = FtB/zBelt/Math.max(0.2,expM-1) + Tc, T1b = T2b + FtB/zBelt;

  $('kpiPulley').innerHTML =
    kpiHtml('Kode Sabuk', $('pProf').value + ' ' + Lstd + ' Lw', 'C_act ' + Cact.toFixed(1) + ' mm') +
    kpiHtml('Jumlah Jalur', zBelt + ' × ' + $('pProf').value, 'Pd ' + Pd.toFixed(1) + ' kW') +
    kpiHtml('Putaran N2', Math.round(n1/(d2/d1)*0.985) + ' RPM', 'Rasio ' + (d2/d1).toFixed(3)) +
    kpiHtml('Kecepatan v', vBelt.toFixed(1) + ' m/s', 'Wrap θ1 ' + theta1.toFixed(1) + '°') +
    kpiHtml('T1 / T2 (per bh)', T1b.toFixed(0) + ' / ' + T2b.toFixed(0) + ' N', 'Tc ' + Tc.toFixed(1) + ' N');

  const sc = Math.min(440/Math.max(200, Cact+(d1+d2)/2), 140/Math.max(100, dL));
  const r1=Math.max(18,d1/2*sc), r2=Math.max(18,d2/2*sc), cp=Math.max(r1+r2+24, Cact*sc);
  const x1=(600-(cp+r1+r2))/2+r1, x2=x1+cp, cy=104;
  $('svgBelt').innerHTML = \`<line x1="\${x1}" y1="\${cy-r1}" x2="\${x2}" y2="\${cy-r2}" stroke="#e11d48" stroke-width="4"/>
    <line x1="\${x1}" y1="\${cy+r1}" x2="\${x2}" y2="\${cy+r2}" stroke="#0284c7" stroke-width="3.5"/>
    <circle cx="\${x1}" cy="\${cy}" r="\${r1}" fill="#e2e8f0" stroke="#0f172a" stroke-width="2.5"/>
    <circle cx="\${x2}" cy="\${cy}" r="\${r2}" fill="#e2e8f0" stroke="#0f172a" stroke-width="2.5"/>
    <text x="\${x1}" y="\${cy-r1-10}" text-anchor="middle" font-size="11" font-family="monospace">d1 Ø\${d1}</text>
    <text x="\${x2}" y="\${cy-r2-10}" text-anchor="middle" font-size="11" font-family="monospace">d2 Ø\${d2}</text>
    <text x="\${(x1+x2)/2}" y="206" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700">C_act = \${Cact.toFixed(1)} mm · \${zBelt}× \${$('pProf').value} \${Lstd} Lw</text>\`;

  // Electric Motor
  const is3P = $('mPhase').value === '3P', V = is3P ? 380 : 220, pf = 0.85, ie = $('mIE').value;
  const effBase = 96.4 - 13.8*Math.pow(mKw,-0.36) + (ie==='IE4'?1.45:ie==='IE3'?0:ie==='IE2'?-1.85:-4.2);
  const eta = Math.min(97.6, Math.max(66, effBase)) / 100;
  const phF = is3P ? Math.sqrt(3) : 1;
  const In = (mKw * 1000) / (phF * V * eta * pf);
  const stMult = {DOL:6.5,STAR_DELTA:2.17,SOFT:3.0,VFD:1.25}[$('mStart').value];
  const brk = BREAKERS.find(a => a >= In * 1.25) || 800;
  const cab = CABLES.find(c => c[1] >= In * 1.25) || CABLES[CABLES.length-1];
  const cLen = Number($('mLen').value)||25;
  const dV = (is3P?Math.sqrt(3):2) * In * (cLen/1000) * (cab[2]*pf + cab[3]*Math.sqrt(1-pf*pf));
  const dVp = dV / V * 100;
  const pInOp = (pShaft / 0.96) / eta;
  const costYr = pInOp * (Number($('mHrs').value)||16) * 365 * (Number($('mTariff').value)||1445);

  $('kpiMotor').innerHTML =
    kpiHtml('Motor IEC', mKw + ' kW ' + ie, (is3P?'380V 3P':'220V 1P') + ' · η ' + (eta*100).toFixed(1) + '%') +
    kpiHtml('Arus FLC (In)', In.toFixed(1) + ' A', 'Start ' + (In*stMult).toFixed(0) + ' A (' + stMult + '×)') +
    kpiHtml('MCB / Kabel', brk + ' A', cab[0] + ' mm² Cu') +
    kpiHtml('Drop Tegangan', dVp.toFixed(2) + '%', dVp<=3?'OK (≤3% PUIL)':'TINGGI (>3%)') +
    kpiHtml('Biaya / Tahun', 'Rp ' + Math.round(costYr/1e6).toLocaleString('id-ID') + ' jt', 'P_in ' + pInOp.toFixed(1) + ' kW');

  $('tblMotor').innerHTML = '<tbody>' + [
    ['Setting TOR (Line / Fasa Δ)', In.toFixed(1) + ' A / ' + (In/Math.sqrt(3)).toFixed(1) + ' A'],
    ['Kontaktor AC-3 Minimum', '≥ ' + (BREAKERS.find(a=>a>=In*1.15)||In.toFixed(0)) + ' A'],
    ['Kabel Cu & KHA', cab[0] + ' mm² (KHA ' + cab[1] + ' A, panjang ' + cLen + ' m)'],
    ['Jatuh Tegangan (ΔV)', dV.toFixed(2) + ' V (' + dVp.toFixed(2) + '%)'],
    ['Kapasitor Bank (→ cos φ 0.95)', Math.max(0, pInOp*(Math.tan(Math.acos(pf))-Math.tan(Math.acos(0.95)))).toFixed(2) + ' kVAR'],
    ['Estimasi Biaya Listrik / Bulan', 'Rp ' + Math.round(costYr/12).toLocaleString('id-ID')],
    ['Estimasi Biaya Listrik / Tahun', 'Rp ' + Math.round(costYr).toLocaleString('id-ID')]
  ].map(r => \`<tr><td>\${r[0]}</td><td class="mono"><b>\${r[1]}</b></td></tr>\`).join('') + '</tbody>';

  // Acoustic
  const bareDb = 78 + 12*Math.log10(rpm/1000) + 0.16*dp + (isTri?-4.5:3.2);
  const silDb = bareDb - (isTri?22.5:19.5);
  const k3Hrs = Math.min(24, Math.max(0.1, 8*Math.pow(2,(85-silDb)/3)));
  $('acousticBox').innerHTML = \`<div class="grid g4">
    \${kpiHtml('Tanpa Silencer (1m)', bareDb.toFixed(1)+' dBA', 'BPF '+bpf.toFixed(1)+' Hz')}
    \${kpiHtml('Dengan Silencer (1m)', silDb.toFixed(1)+' dBA', 'Redaman -'+(bareDb-silDb).toFixed(1)+' dB')}
    \${kpiHtml('Batas K3 Permenaker', k3Hrs.toFixed(1)+' jam/hr', silDb<=85?'Aman (<85 dBA)':'Wajib APD/Enclosure')}
    \${kpiHtml('Standar Referensi', 'ISO 3744', 'Permenaker No. 5/2018')}
  </div>\`;
}

// Offline safe expression evaluator
function evalOffline(){
  try{
    const s=$('exprIn').value.replaceAll('×','*').replaceAll('÷','/').replaceAll('π','pi').replace(/\\s+/g,'').toLowerCase();
    let i=0;const pk=()=>s[i]||'',cn=()=>s[i++]||'';
    const ex=()=>{let v=tm();while(pk()==='+'||pk()==='-'){const o=cn(),r=tm();v=o==='+'?v+r:v-r;}return v;};
    const tm=()=>{let v=pw();while(pk()==='*'||pk()==='/'){const o=cn(),r=pw();v=o==='*'?v*r:v/r;}return v;};
    const pw=()=>{let v=un();if(pk()==='^'){cn();return Math.pow(v,pw());}return v;};
    const un=()=>{if(pk()==='-'){cn();return -un();}if(pk()==='+'){cn();return un();}return pr();};
    const pr=()=>{
      if(pk()==='('){cn();const v=ex();if(cn()!==')')throw new Error('Kurung');return v;}
      if(/[a-z]/.test(pk())){let id='';while(/[a-z]/.test(pk()))id+=cn();if(id==='pi')return Math.PI;if(id==='e')return Math.E;if(cn()!=='(')throw new Error(id);const a=ex();if(cn()!==')')throw new Error('Kurung');
        return {sqrt:Math.sqrt,sin:x=>Math.sin(x*Math.PI/180),cos:x=>Math.cos(x*Math.PI/180),tan:x=>Math.tan(x*Math.PI/180),log:Math.log10,ln:Math.log,abs:Math.abs}[id](a);}
      let n='';while(/[0-9.]/.test(pk()))n+=cn();if(!n)throw new Error('Sintaks');return Number(n);
    };
    const res=ex();if(i<s.length||!Number.isFinite(res))throw new Error('Sintaks');
    $('exprOut').textContent='= '+Number(res.toFixed(6));
  }catch(e){$('exprOut').textContent='Error: '+e.message;}
}

['inBore','inLobe','inRpm','inDp','inT1','inAlt','pProf','pRpm','pD1','pD2','pC','pKs','mPhase','mIE','mStart','mLen','mHrs','mTariff']
  .forEach(id => $(id).addEventListener('input', recompute));
recompute();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `RootsBlower_Offline_Suite_DN${defaults.boreMm}_${defaults.lobeType}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
