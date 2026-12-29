import { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  Printer,
  ArrowUpRight,
  Compass,
  Calculator,
  Lightbulb,
  ShieldCheck,
  Wrench,
  ListChecks,
  Layers,
  X,
} from 'lucide-react';
import type { ActiveTab } from '../data/blowerPhysics';
import {
  NARRATIVE_BLOCKS,
  MODULE_ARCHITECTURE,
  TECHNICAL_CHAPTERS,
  MASTER_RULES_OF_THUMB,
  SOP_STEPS,
  TROUBLESHOOTING_LIST,
  STANDARDS_MATRIX,
  GLOSSARY_TERMS,
} from '../data/manualContent';
import { MathFormula } from './MathFormula';

interface ManualGuidePanelProps {
  onNavigateTab: (tab: ActiveTab) => void;
}

type FilterCategory = 'all' | 'narrative' | 'technical' | 'reference';

const FILTER_OPTIONS: { id: FilterCategory; label: string }[] = [
  { id: 'all', label: 'Semua (A–Z)' },
  { id: 'narrative', label: 'Narasi & Modul' },
  { id: 'technical', label: 'Teknis & Rumus' },
  { id: 'reference', label: 'Rule of Thumb & SOP' },
];

export function ManualGuidePanel({ onNavigateTab }: ManualGuidePanelProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FilterCategory>('all');

  const q = query.trim().toLowerCase();

  const matches = (...texts: (string | undefined)[]) => {
    if (!q) return true;
    return texts.some((t) => (t ?? '').toLowerCase().includes(q));
  };

  const filteredNarratives = useMemo(() => {
    if (category !== 'all' && category !== 'narrative') return [];
    return NARRATIVE_BLOCKS.filter((b) =>
      matches(
        b.code,
        b.title,
        b.lead,
        ...b.paragraphs,
        ...(b.highlights ?? []).flatMap((h) => [h.title, h.detail]),
      ),
    );
  }, [category, q]);

  const filteredModules = useMemo(() => {
    if (category !== 'all' && category !== 'narrative') return [];
    return MODULE_ARCHITECTURE.filter((m) =>
      matches(m.code, m.name, m.role, m.description),
    );
  }, [category, q]);

  const filteredChapters = useMemo(() => {
    if (category !== 'all' && category !== 'technical') return [];
    return TECHNICAL_CHAPTERS.filter((ch) =>
      matches(
        ch.code,
        ch.title,
        ch.standardTag,
        ...ch.processNarrative,
        ...ch.parameters.flatMap((p) => [
          p.symbol,
          p.name,
          p.unit,
          p.meaning,
          p.purpose,
          p.typicalRange,
        ]),
        ...ch.formulas.flatMap((f) => [f.label, f.note, f.tex]),
        ...ch.rulesOfThumb.flatMap((r) => [r.rule, r.detail]),
        ...ch.standards,
      ),
    );
  }, [category, q]);

  const filteredMasterRules = useMemo(() => {
    if (category !== 'all' && category !== 'reference') return [];
    return MASTER_RULES_OF_THUMB.filter((r) =>
      matches(r.domain, r.metric, r.ruleValue, r.implication),
    );
  }, [category, q]);

  const filteredSop = useMemo(() => {
    if (category !== 'all' && category !== 'reference') return [];
    return SOP_STEPS.filter((s) => matches(s.step, s.title, s.detail));
  }, [category, q]);

  const filteredTroubleshooting = useMemo(() => {
    if (category !== 'all' && category !== 'reference') return [];
    return TROUBLESHOOTING_LIST.filter((t) =>
      matches(t.symptom, t.cause, t.action),
    );
  }, [category, q]);

  const filteredStandards = useMemo(() => {
    if (category !== 'all' && category !== 'reference') return [];
    return STANDARDS_MATRIX.filter((s) => matches(s.code, s.scope));
  }, [category, q]);

  const filteredGlossary = useMemo(() => {
    if (category !== 'all' && category !== 'reference') return [];
    return GLOSSARY_TERMS.filter((g) => matches(g.term, g.meaning));
  }, [category, q]);

  const totalMatches =
    filteredNarratives.length +
    filteredModules.length +
    filteredChapters.length +
    filteredMasterRules.length +
    filteredSop.length +
    filteredTroubleshooting.length +
    filteredStandards.length +
    filteredGlossary.length;

  const jumpToSection = (id: string, neededCategory: FilterCategory) => {
    const needsSwitch = category !== 'all' && category !== neededCategory;
    if (needsSwitch) setCategory('all');
    window.setTimeout(
      () => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
      needsSwitch ? 40 : 0,
    );
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1320px] mx-auto space-y-5">
        {/* Hero Header */}
        <header className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-slate-900 via-slate-700 to-amber-500" />
          <div className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-600">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Engineering Handbook &amp; Manual WebApp</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Panduan Lengkap RootsBlower CAD &amp; CAE (A–Z)
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
                Narasi menyeluruh mengenai fungsi, tujuan, manfaat, dan kelebihan
                platform — dilanjutkan pembahasan teknis mendalam tiap proses,
                arti dan tujuan parameter, rumus resmi MathJax, Rule of Thumb
                lapangan, serta standar internasional acuan.
              </p>
              <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 font-medium">
                <span>{NARRATIVE_BLOCKS.length} Bab Narasi</span>
                <span>•</span>
                <span>{MODULE_ARCHITECTURE.length} Modul Terintegrasi</span>
                <span>•</span>
                <span>{TECHNICAL_CHAPTERS.length} Bab Teknis (T1–T8)</span>
                <span>•</span>
                <span>{MASTER_RULES_OF_THUMB.length} Rule of Thumb</span>
                <span>•</span>
                <span>{STANDARDS_MATRIX.length} Standar Resmi</span>
                <span>•</span>
                <span>{GLOSSARY_TERMS.length} Glosarium</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 print:hidden">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari rumus, parameter, ISO, T1..."
                  className="w-full sm:w-64 pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 text-slate-900 placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak / PDF</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="px-4 sm:px-6 py-2.5 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTER_OPTIONS.map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {q && (
              <span className="text-[11px] font-medium text-slate-500">
                Ditemukan <strong className="text-slate-900">{totalMatches}</strong>{' '}
                item relevan untuk &ldquo;{query.trim()}&rdquo;
              </span>
            )}
          </div>
        </header>

        {/* Mobile Quick Jump */}
        <div className="lg:hidden sticky top-0 z-20 bg-[#F8FAFC]/95 backdrop-blur-xs py-1 print:hidden">
          <select
            aria-label="Lompat cepat ke bagian manual"
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value;
              if (!val) return;
              const [id, cat] = val.split('|') as [string, FilterCategory];
              jumpToSection(id, cat);
              e.target.value = '';
            }}
            className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 shadow-xs"
          >
            <option value="">Lompat cepat ke bab...</option>
            <optgroup label="Bagian I — Narasi">
              {NARRATIVE_BLOCKS.map((b) => (
                <option key={b.id} value={`${b.id}|narrative`}>
                  {b.code}. {b.title}
                </option>
              ))}
              <option value="sec-modules|narrative">
                Arsitektur 14 Modul
              </option>
            </optgroup>
            <optgroup label="Bagian II — Teknis & Rumus">
              {TECHNICAL_CHAPTERS.map((ch) => (
                <option key={ch.id} value={`${ch.id}|technical`}>
                  {ch.code} — {ch.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Bagian III — Referensi">
              <option value="sec-master-rules|reference">
                Tabel Master Rule of Thumb
              </option>
              <option value="sec-sop|reference">SOP 8 Langkah</option>
              <option value="sec-troubleshooting|reference">
                Troubleshooting Lapangan
              </option>
              <option value="sec-standards|reference">
                Matriks Standar Resmi
              </option>
              <option value="sec-glossary|reference">Glosarium A–Z</option>
            </optgroup>
          </select>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-5 items-start">
          {/* Sticky Desktop TOC */}
          <aside className="hidden lg:block sticky top-4 bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs max-h-[calc(100vh-120px)] overflow-y-auto print:hidden">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 px-2 pb-2 border-b border-slate-100">
              Daftar Isi Manual
            </div>

            <nav className="mt-2.5 space-y-4 text-xs">
              <div>
                <div className="px-2 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Bagian I · Narasi
                </div>
                <ul className="space-y-0.5">
                  {NARRATIVE_BLOCKS.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => jumpToSection(b.id, 'narrative')}
                        className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors leading-snug cursor-pointer"
                      >
                        <span className="font-mono text-[10px] font-bold text-amber-600 mr-1.5">
                          {b.code}
                        </span>
                        {b.title}
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => jumpToSection('sec-modules', 'narrative')}
                      className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors leading-snug cursor-pointer"
                    >
                      <span className="font-mono text-[10px] font-bold text-slate-400 mr-1.5">
                        14
                      </span>
                      Arsitektur Modul
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <div className="px-2 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Bagian II · Teknis &amp; Rumus
                </div>
                <ul className="space-y-0.5">
                  {TECHNICAL_CHAPTERS.map((ch) => (
                    <li key={ch.id}>
                      <button
                        type="button"
                        onClick={() => jumpToSection(ch.id, 'technical')}
                        className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors leading-snug cursor-pointer"
                      >
                        <span className="font-mono text-[10px] font-bold text-amber-600 mr-1.5">
                          {ch.code}
                        </span>
                        {ch.title.split('(')[0].trim()}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="px-2 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Bagian III · Referensi
                </div>
                <ul className="space-y-0.5">
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        jumpToSection('sec-master-rules', 'reference')
                      }
                      className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      Master Rule of Thumb
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => jumpToSection('sec-sop', 'reference')}
                      className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      SOP 8 Langkah Desain
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        jumpToSection('sec-troubleshooting', 'reference')
                      }
                      className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      Troubleshooting
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        jumpToSection('sec-standards', 'reference')
                      }
                      className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      Matriks Standar Resmi
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => jumpToSection('sec-glossary', 'reference')}
                      className="w-full text-left px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      Glosarium A–Z
                    </button>
                  </li>
                </ul>
              </div>
            </nav>
          </aside>

          {/* Reading Column */}
          <div className="space-y-6 min-w-0">
            {totalMatches === 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-800">
                  Tidak ada bagian manual yang cocok dengan &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="text-xs text-slate-500">
                  Coba kata kunci seperti <em>ISO 1217</em>, <em>T1</em>,{' '}
                  <em>PUIL</em>, <em>Von Mises</em>, atau <em>V-belt</em>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                  }}
                  className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Hapus Pencarian
                </button>
              </div>
            )}

            {/* PART I: NARRATIVE */}
            {filteredNarratives.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                  <Compass className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-slate-800">
                    Bagian I — Narasi, Tujuan, Manfaat &amp; Kelebihan Platform
                  </h2>
                </div>

                {filteredNarratives.map((block) => (
                  <article
                    key={block.id}
                    id={block.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4 scroll-mt-4 break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-900 text-white font-mono text-[11px] font-bold">
                            {block.code}
                          </span>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900">
                            {block.title}
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-amber-700">
                          {block.lead}
                        </p>
                      </div>
                      {block.targetTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab(block.targetTab!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-slate-50 text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors shrink-0 cursor-pointer print:hidden"
                        >
                          <span>{block.targetLabel ?? 'Buka Modul'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-3 text-[13px] sm:text-sm text-slate-700 leading-relaxed">
                      {block.paragraphs.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>

                    {block.highlights && block.highlights.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        {block.highlights.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1"
                          >
                            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                              <span>{item.title}</span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </section>
            )}

            {/* MODULE ARCHITECTURE */}
            {filteredModules.length > 0 && (
              <section
                id="sec-modules"
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4 scroll-mt-4 break-inside-avoid"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-slate-700" />
                    <h3 className="text-base font-bold text-slate-900">
                      Arsitektur {MODULE_ARCHITECTURE.length} Modul Terintegrasi
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    Klik modul untuk langsung membuka tab aktif
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredModules.map((mod) => (
                    <button
                      key={mod.code}
                      type="button"
                      onClick={() => onNavigateTab(mod.tab)}
                      className="group text-left p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-400 hover:shadow-xs transition-all space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white shrink-0">
                            {mod.code}
                          </span>
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {mod.name}
                          </span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 shrink-0 transition-colors print:hidden" />
                      </div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                        {mod.role}
                      </div>
                      <p className="text-[11.5px] text-slate-600 leading-relaxed">
                        {mod.description}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* PART II: TECHNICAL CHAPTERS */}
            {filteredChapters.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                  <Calculator className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-slate-800">
                    Bagian II — Pembahasan Teknis, Parameter, Rumus &amp; Rule of Thumb
                  </h2>
                </div>

                {filteredChapters.map((ch) => (
                  <article
                    key={ch.id}
                    id={ch.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs scroll-mt-4"
                  >
                    {/* Chapter Header */}
                    <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                            {ch.code}
                          </span>
                          <span className="text-[11px] font-medium text-slate-300">
                            Acuan: {ch.standardTag}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold tracking-tight">
                          {ch.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateTab(ch.targetTab)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-white/10 text-white border border-white/20 rounded-lg hover:bg-amber-500 hover:text-slate-950 hover:border-amber-500 transition-colors shrink-0 cursor-pointer print:hidden"
                      >
                        <span>{ch.targetLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-5 sm:p-6 space-y-6">
                      {/* Process Narrative */}
                      <div className="space-y-2.5">
                        <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                          1. Narasi Proses &amp; Prinsip Kerja Fisik
                        </h4>
                        <div className="space-y-2.5 text-[13px] sm:text-sm text-slate-700 leading-relaxed">
                          {ch.processNarrative.map((p, idx) => (
                            <p key={idx}>{p}</p>
                          ))}
                        </div>
                      </div>

                      {/* Parameter Dictionary Table */}
                      <div className="space-y-2.5 break-inside-avoid">
                        <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                          2. Kamus Parameter — Maksud &amp; Tujuan Rekayasa
                        </h4>
                        <div className="overflow-x-auto border border-slate-200 rounded-lg">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                                  Simbol
                                </th>
                                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                                  Parameter
                                </th>
                                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                                  Satuan
                                </th>
                                <th className="py-2.5 px-3 font-bold min-w-[200px]">
                                  Maksud Fisik
                                </th>
                                <th className="py-2.5 px-3 font-bold min-w-[200px]">
                                  Tujuan Rekayasa
                                </th>
                                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                                  Rentang Normal
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                              {ch.parameters.map((param, idx) => (
                                <tr
                                  key={idx}
                                  className="hover:bg-slate-50/70 align-top"
                                >
                                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                                    {param.symbol}
                                  </td>
                                  <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                                    {param.name}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                                    {param.unit}
                                  </td>
                                  <td className="py-2.5 px-3 leading-relaxed">
                                    {param.meaning}
                                  </td>
                                  <td className="py-2.5 px-3 leading-relaxed">
                                    {param.purpose}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-[11px] text-amber-800 whitespace-nowrap">
                                    {param.typicalRange}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Formulas with MathJax */}
                      <div className="space-y-2.5 break-inside-avoid">
                        <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                          3. Rumus-Rumus Resmi &amp; Persamaan Matematis
                        </h4>
                        <div className="space-y-2.5">
                          {ch.formulas.map((f, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5"
                            >
                              <div className="text-xs font-bold text-slate-800">
                                {f.label}
                              </div>
                              <div className="bg-white border border-slate-200/80 rounded-md px-3 py-2 text-slate-900 overflow-x-auto">
                                <MathFormula
                                  tex={f.tex}
                                  display
                                  className="text-[13px] sm:text-sm"
                                />
                              </div>
                              <p className="text-[11.5px] text-slate-500 leading-snug">
                                Catatan: {f.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Rules of Thumb */}
                      <div className="space-y-2.5 break-inside-avoid">
                        <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-amber-700 flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5" />
                          <span>4. Rule of Thumb &amp; Praktik Terbaik Lapangan</span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {ch.rulesOfThumb.map((r, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200/90 space-y-1"
                            >
                              <div className="text-xs font-bold text-amber-950">
                                {r.rule}
                              </div>
                              <p className="text-[11.5px] text-amber-900/90 leading-relaxed">
                                {r.detail}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Standards */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
                          Standar:
                        </span>
                        {ch.standards.map((std, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium"
                          >
                            {std}
                          </span>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            )}

            {/* PART III: MASTER RULES, SOP, TROUBLESHOOTING, STANDARDS, GLOSSARY */}
            {(filteredMasterRules.length > 0 ||
              filteredSop.length > 0 ||
              filteredTroubleshooting.length > 0 ||
              filteredStandards.length > 0 ||
              filteredGlossary.length > 0) && (
              <section className="space-y-5">
                <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-slate-800">
                    Bagian III — Referensi Cepat, SOP, Troubleshooting &amp; Glosarium
                  </h2>
                </div>

                {/* Master Rules of Thumb */}
                {filteredMasterRules.length > 0 && (
                  <div
                    id="sec-master-rules"
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-3 scroll-mt-4 break-inside-avoid"
                  >
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-600" />
                      <h3 className="text-base font-bold text-slate-900">
                        Tabel Master Rule of Thumb (Ringkasan Eksekutif)
                      </h3>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                          <tr>
                            <th className="py-2.5 px-3 font-bold">Domain</th>
                            <th className="py-2.5 px-3 font-bold">Parameter</th>
                            <th className="py-2.5 px-3 font-bold">Nilai Patokan</th>
                            <th className="py-2.5 px-3 font-bold">
                              Implikasi Rekayasa
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {filteredMasterRules.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/70">
                              <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                                {row.domain}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                {row.metric}
                              </td>
                              <td className="py-2 px-3 font-mono font-semibold text-amber-800 whitespace-nowrap">
                                {row.ruleValue}
                              </td>
                              <td className="py-2 px-3 leading-relaxed">
                                {row.implication}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* SOP 8 Steps */}
                {filteredSop.length > 0 && (
                  <div
                    id="sec-sop"
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-3 scroll-mt-4 break-inside-avoid"
                  >
                    <div className="flex items-center gap-2">
                      <ListChecks className="w-4 h-4 text-slate-700" />
                      <h3 className="text-base font-bold text-slate-900">
                        SOP 8 Langkah Perancangan Paket Roots Blower
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredSop.map((s) => (
                        <div
                          key={s.step}
                          className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                                {s.step}
                              </span>
                              <span className="text-xs font-bold text-slate-900">
                                {s.title}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {s.detail}
                            </p>
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => onNavigateTab(s.tab)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-900 cursor-pointer print:hidden"
                            >
                              <span>Buka modul terkait</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Troubleshooting */}
                {filteredTroubleshooting.length > 0 && (
                  <div
                    id="sec-troubleshooting"
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-3 scroll-mt-4 break-inside-avoid"
                  >
                    <div className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-slate-700" />
                      <h3 className="text-base font-bold text-slate-900">
                        Troubleshooting Peringatan &amp; Gejala Lapangan
                      </h3>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                          <tr>
                            <th className="py-2.5 px-3 font-bold min-w-[180px]">
                              Gejala / Peringatan
                            </th>
                            <th className="py-2.5 px-3 font-bold min-w-[200px]">
                              Kemungkinan Penyebab
                            </th>
                            <th className="py-2.5 px-3 font-bold min-w-[220px]">
                              Tindakan Perbaikan
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {filteredTroubleshooting.map((row, idx) => (
                            <tr
                              key={idx}
                              className="hover:bg-slate-50/70 align-top"
                            >
                              <td className="py-2.5 px-3 font-semibold text-rose-800">
                                {row.symptom}
                              </td>
                              <td className="py-2.5 px-3 leading-relaxed">
                                {row.cause}
                              </td>
                              <td className="py-2.5 px-3 leading-relaxed text-slate-900">
                                {row.action}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Standards Matrix */}
                {filteredStandards.length > 0 && (
                  <div
                    id="sec-standards"
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-3 scroll-mt-4 break-inside-avoid"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-slate-700" />
                      <h3 className="text-base font-bold text-slate-900">
                        Matriks Standar Resmi &amp; Regulasi Acuan
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {filteredStandards.map((s, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-slate-50 border border-slate-200/90 space-y-0.5"
                        >
                          <div className="font-mono text-xs font-bold text-slate-900">
                            {s.code}
                          </div>
                          <p className="text-[11.5px] text-slate-600 leading-relaxed">
                            {s.scope}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Glossary A-Z */}
                {filteredGlossary.length > 0 && (
                  <div
                    id="sec-glossary"
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-3 scroll-mt-4 break-inside-avoid"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-slate-700" />
                      <h3 className="text-base font-bold text-slate-900">
                        Glosarium Teknis A–Z
                      </h3>
                    </div>
                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
                      {filteredGlossary.map((g, idx) => (
                        <div
                          key={idx}
                          className="py-2 border-b border-slate-100 space-y-0.5"
                        >
                          <dt className="font-bold text-slate-900">{g.term}</dt>
                          <dd className="text-slate-600 leading-relaxed">
                            {g.meaning}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </section>
            )}

            {/* License & Attribution Footer */}
            <footer className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-slate-600 break-inside-avoid">
              <div>
                <span className="font-semibold text-slate-900">
                  © 2026 Eko Sungkowo
                </span>{' '}
                · Hak cipta dilindungi (All Rights Reserved) · Kontak:{' '}
                <a
                  href="mailto:mediasarangtawon.com@gmail.com"
                  className="font-mono text-slate-800 hover:text-amber-700 underline decoration-slate-300 underline-offset-2"
                >
                  mediasarangtawon.com@gmail.com
                </a>
              </div>
              <div className="text-slate-500">
                Lihat <span className="font-mono">LICENSE</span>,{' '}
                <span className="font-mono">THIRD_PARTY_NOTICES.md</span> &amp;{' '}
                <span className="font-mono">README.md</span>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
