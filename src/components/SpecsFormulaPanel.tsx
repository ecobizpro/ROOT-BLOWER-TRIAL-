import { Calculator } from 'lucide-react';
import { CAD_COMPONENT_CATALOG } from '../data/blowerPhysics';
import { MathFormula } from './MathFormula';

interface SpecsFormulaPanelProps {
  onOpenCalculator?: () => void;
}

export function SpecsFormulaPanel({ onOpenCalculator }: SpecsFormulaPanelProps) {
  const parts = Object.values(CAD_COMPONENT_CATALOG);

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-8">
      <div className="max-w-[1360px] mx-auto space-y-6 sm:space-y-8">
        <div className="pb-4 sm:pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-amber-700 tracking-wide mb-1.5">
              Daftar Komponen & Metodologi Simulasi
            </p>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
              Bill of Materials Rakitan Skid & Boundary Conditions ANSYS
            </h1>
          </div>
          {onOpenCalculator && (
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Calculator className="w-3.5 h-3.5" />
              Buka Kalkulator MathJax
            </button>
          )}
        </div>

        {/* Ringkasan Rumus MathJax */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Ringkasan Persamaan Matematika (MathJax)
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              LaTeX SVG Rendering
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 border border-slate-100 rounded-md p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-700">
                Kapasitas Efektif (Qₛ)
              </div>
              <MathFormula
                display
                tex="Q_s = \frac{V_d \cdot N}{1000} - k_s\sqrt{\Delta P}"
                className="text-sm text-slate-900"
              />
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-md p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-700">
                Daya Shaft & Electromotor
              </div>
              <MathFormula
                display
                tex="P_{\text{shaft}} = \frac{Q_{\text{th}} \cdot \Delta P}{60 \cdot \eta_m} + P_f, \quad P_{\text{motor}} \ge SF \cdot P_{\text{shaft}}"
                className="text-sm text-slate-900"
              />
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-md p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-700">
                Kenaikan Suhu Discharge
              </div>
              <MathFormula
                display
                tex="\Delta T = \frac{T_1\left[\left(\frac{P_1 + \Delta P}{P_1}\right)^{0.2857} - 1\right]}{\eta_t}"
                className="text-sm text-slate-900"
              />
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-md p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-700">
                Blade Passing Frequency & Akustik
              </div>
              <MathFormula
                display
                tex="\text{BPF} = 2 \cdot Z \cdot \frac{N}{60}, \quad L_p(r) = L_{p1} - 20\log_{10}\!\left(\frac{r}{1\,\text{m}}\right)"
                className="text-sm text-slate-900"
              />
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {parts.map((part, idx) => (
            <div
              key={part.id}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
            >
              <div className="text-xs text-slate-500 font-mono">
                0{idx + 1}. {part.category} · {part.massKg}
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                {part.name}
              </h2>
              <p className="text-xs font-mono text-blue-700">{part.material}</p>
              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-600 leading-relaxed">
                <p>
                  <span className="text-slate-900 font-semibold">SolidWorks CAD: </span>
                  {part.cadNote}
                </p>
                <p>
                  <span className="text-slate-900 font-semibold">Fluent CFD: </span>
                  {part.cfdNote}
                </p>
                <p>
                  <span className="text-slate-900 font-semibold">Mechanical FEA: </span>
                  {part.feaNote}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Setup ANSYS Fluent (CFD Transient)
            </h3>
            <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <li>• Solver: Pressure-Based Transient · k-ω SST Turbulence</li>
              <li>• Dynamic Mesh: 2.5D Layering + Remeshing pada celah rotor 0.12 mm</li>
              <li>• Inlet Boundary: Pressure-Inlet 0 kPa (28 °C) pada Intake Silencer</li>
              <li>• Outlet Boundary: Pressure-Outlet ΔP 10–80 kPa pada Discharge Silencer</li>
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Setup ANSYS Mechanical (Static Structural FEA)
            </h3>
            <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <li>• Material: GGG-50 (Yield 320 MPa), Poros 42CrMo4 (Yield 650 MPa), Frame SS400</li>
              <li>• Beban: Tekanan fluida CFD terkopel (FSI One-Way) + Tarikan V-Belt SPB</li>
              <li>• Tumpuan: Fixed Support pada 4 lubang baut angkur isolator dasar</li>
              <li>• Kontak: Bonded pada las frame · Frictional pada kaki motor & sadel silencer</li>
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Setup ANSYS Modal & Harmonic Vibration
            </h3>
            <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <li>• Ekstraksi 6 Mode Natural pertama (56–210 Hz) untuk skid terkopel</li>
              <li>• Eksitasi Harmonik: 1X Unbalance (RPM/60) & BPF (4X Bi-Lobe vs 6X 3-Lobe)</li>
              <li>• Redaman Struktural: Constant Damping Ratio ζ = 4.5% (isolator elastomer)</li>
              <li>• Evaluasi Kepatuhan: ISO 10816-3 Group 2 (&lt; 2.8 mm/s RMS Zone A/B)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
