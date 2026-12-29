import { Calculator, RotateCcw } from 'lucide-react';
import type { LobeType } from '../data/blowerPhysics';
import { BORE_CLASS_CATALOG } from '../data/boreCatalog';
import type {
  SharedCalcInputs,
  ThermoAnalysisResult,
} from '../data/thermodynamics';
import { ThermodynamicAnalysisView } from './ThermodynamicAnalysisView';

interface ThermodynamicPanelProps {
  lobeType: LobeType;
  selectedBoreMm: number;
  inputs: SharedCalcInputs;
  thermo: ThermoAnalysisResult;
  onChangeLobe: (lobe: LobeType) => void;
  onSelectBoreMm: (boreMm: number) => void;
  onUpdateField: <K extends keyof SharedCalcInputs>(
    key: K,
    value: SharedCalcInputs[K]
  ) => void;
  onResetPreset: (boreMm: number, lobe: LobeType) => void;
  onOpenCalculator: () => void;
}

export function ThermodynamicPanel({
  lobeType,
  selectedBoreMm,
  inputs,
  thermo,
  onChangeLobe,
  onSelectBoreMm,
  onUpdateField,
  onResetPreset,
  onOpenCalculator,
}: ThermodynamicPanelProps) {
  const activeSpec =
    BORE_CLASS_CATALOG.find((b) => b.boreMm === selectedBoreMm) ??
    BORE_CLASS_CATALOG[5];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-amber-700 tracking-wide mb-1">
              Hukum I & II Termodinamika · Siklus Isochoric vs Isentropik
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Analisis Termodinamika Roots Blower
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenCalculator}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <Calculator className="w-3.5 h-3.5" />
            Buka Kalkulator Manual
          </button>
        </div>

        {/* Preset Loader Bar (Synced with Kalkulator tab) */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Preset Bore:</span>
              <select
                value={selectedBoreMm}
                onChange={(e) => {
                  const bore = Number(e.target.value);
                  onSelectBoreMm(bore);
                  onResetPreset(bore, lobeType);
                }}
                className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                {BORE_CLASS_CATALOG.map((b) => (
                  <option key={b.boreMm} value={b.boreMm}>
                    Ø{b.boreMm} mm ({b.dnLabel} · {b.modelCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-md p-0.5">
              <button
                type="button"
                onClick={() => {
                  onChangeLobe('3lobes');
                  onResetPreset(selectedBoreMm, '3lobes');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lobeType === '3lobes'
                    ? 'bg-white text-slate-900 font-semibold border border-slate-300 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                3-Lobe (Z=3)
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeLobe('bilobes');
                  onResetPreset(selectedBoreMm, 'bilobes');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lobeType === 'bilobes'
                    ? 'bg-white text-slate-900 font-semibold border border-slate-300 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bi-Lobe (Z=2)
              </button>
            </div>

            <span className="text-[11px] font-mono text-slate-500">
              P₁ {thermo.p1Kpa.toFixed(1)} kPa · N {inputs.rpm} RPM · T₁ {inputs.ambientC} °C
            </span>
          </div>

          <button
            type="button"
            onClick={() => onResetPreset(selectedBoreMm, lobeType)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Preset
          </button>
        </div>

        <ThermodynamicAnalysisView
          thermo={thermo}
          dnLabel={activeSpec.dnLabel}
          altitudeM={inputs.altitudeM}
          relHumidityPct={inputs.relHumidityPct}
          dP={inputs.pressureKpa}
          etaT={inputs.thermalEff}
          onChangeAltitude={(v) => onUpdateField('altitudeM', v)}
          onChangeHumidity={(v) => onUpdateField('relHumidityPct', v)}
          onChangePressure={(v) => onUpdateField('pressureKpa', v)}
          onChangeThermalEff={(v) => onUpdateField('thermalEff', v)}
        />
      </div>
    </div>
  );
}
