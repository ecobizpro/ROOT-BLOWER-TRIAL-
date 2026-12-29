import {
  Activity,
  BookMarked,
  BookOpen,
  Box,
  Calculator,
  CircleDot,
  Cog,
  FileDown,
  FileSpreadsheet,
  Flame,
  Gauge,
  Layers,
  Volume2,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { ActiveTab } from './blowerPhysics';

export type NavGroupId = 'design' | 'simulation' | 'drive' | 'tools' | 'docs';

export interface SubTabItem {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

export interface NavGroup {
  id: NavGroupId;
  label: string;
  mobileLabel: string;
  description: string;
  icon: LucideIcon;
  defaultTab: ActiveTab;
  tabs: SubTabItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'design',
    label: 'Desain & 3D',
    mobileLabel: 'Desain',
    description: 'Model 3D interaktif, katalog ukuran, part detail, dan gambar teknik 2D.',
    icon: Box,
    defaultTab: 'viewport',
    tabs: [
      {
        id: 'viewport',
        label: 'CAD 3D',
        shortLabel: 'CAD 3D',
        description: 'Rakitan 3D, section view, explode, dan kontur CAE',
        icon: Box,
      },
      {
        id: 'catalog',
        label: 'Katalog DN40–300',
        shortLabel: 'DN40–300',
        description: 'Sizing 10 kelas bore, debit, daya motor, dan dimensi skid',
        icon: Gauge,
      },
      {
        id: 'exploded',
        label: 'Exploded 1–22',
        shortLabel: 'Exploded',
        description: 'Urutan pembongkaran & perakitan komponen internal',
        icon: Layers,
      },
      {
        id: 'parts',
        label: 'Detail Parts 3D/2D',
        shortLabel: 'Parts',
        description: 'Inspeksi 3D & 2D terskala untuk 31 komponen (#1–#31)',
        icon: Wrench,
      },
      {
        id: 'drawing',
        label: 'Gambar 2D ISO',
        shortLabel: '2D ISO',
        description: 'Lembar gambar kerja 2D, potongan rotor, dan etiket',
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    id: 'simulation',
    label: 'Simulasi CAE',
    mobileLabel: 'Simulasi',
    description: 'Analisis fluida, kekuatan struktur, dinamika mekanis, panas, dan akustik.',
    icon: Activity,
    defaultTab: 'cfd',
    tabs: [
      {
        id: 'cfd',
        label: 'Aliran CFD',
        shortLabel: 'CFD',
        description: 'Reynolds, Mach, kecepatan pipa, rugi tekan, dan pulsasi 360°',
        icon: Wind,
      },
      {
        id: 'fea',
        label: 'Struktur FEA',
        shortLabel: 'FEA',
        description: 'Tegangan Von Mises, Safety Factor, defleksi, dan vibrasi modal',
        icon: Activity,
      },
      {
        id: 'mbd',
        label: 'Multibody (MBD)',
        shortLabel: 'MBD',
        description: 'Gaya timing gear, belt whip, umur bearing ISO 281, dan isolator',
        icon: Cog,
      },
      {
        id: 'thermo',
        label: 'Termodinamika',
        shortLabel: 'Termo',
        description: 'Diagram P–V / T–s, suhu buang aktual, dan eksergi',
        icon: Flame,
      },
      {
        id: 'noise',
        label: 'Kebisingan K3',
        shortLabel: 'Noise',
        description: 'Spektrum oktaf, silencer, enclosure, dan batas Permenaker 5/2018',
        icon: Volume2,
      },
    ],
  },
  {
    id: 'drive',
    label: 'Penggerak',
    mobileLabel: 'Drive',
    description: 'Perhitungan transmisi sabuk V-belt dan sistem motor listrik PUIL 2020.',
    icon: Cog,
    defaultTab: 'pulley',
    tabs: [
      {
        id: 'pulley',
        label: 'Pulley & V-Belt',
        shortLabel: 'V-Belt',
        description: 'Animasi puli, profil SPZ–SPC, defleksi, dan limitasi tegangan T₁',
        icon: CircleDot,
      },
      {
        id: 'motor',
        label: 'Electric Motor',
        shortLabel: 'Motor',
        description: 'Motor IEC IE1–IE4, starter, kabel & ΔV PUIL 2020, estimasi PLN',
        icon: Zap,
      },
    ],
  },
  {
    id: 'tools',
    label: 'Kalkulator',
    mobileLabel: 'Rumus',
    description: 'Persamaan simbolik MathJax live, kalkulator ilmiah, serta BOM & metodologi.',
    icon: Calculator,
    defaultTab: 'calculator',
    tabs: [
      {
        id: 'calculator',
        label: 'Rumus MathJax',
        shortLabel: 'Rumus',
        description: '16 rumus tersubstitusi live & kalkulator ekspresi aman',
        icon: Calculator,
      },
      {
        id: 'specs',
        label: 'BOM & Metode',
        shortLabel: 'BOM',
        description: 'Daftar material komponen rakitan & metodologi simulasi',
        icon: BookOpen,
      },
    ],
  },
  {
    id: 'docs',
    label: 'Dokumen',
    mobileLabel: 'Dokumen',
    description: 'Manual panduan lengkap A–Z serta generator laporan PDF & HTML offline.',
    icon: BookMarked,
    defaultTab: 'manual',
    tabs: [
      {
        id: 'manual',
        label: 'Manual A–Z',
        shortLabel: 'Manual',
        description: 'Narasi platform, T1–T8, rumus, Rule of Thumb, SOP & glosarium',
        icon: BookMarked,
      },
      {
        id: 'report',
        label: 'Report & Export',
        shortLabel: 'PDF/HTML',
        description: 'Unduh laporan PDF A4 (A–N) dan WebApp HTML standalone offline',
        icon: FileDown,
      },
    ],
  },
];

export const INITIAL_LAST_TAB_BY_GROUP: Record<NavGroupId, ActiveTab> = {
  design: 'viewport',
  simulation: 'cfd',
  drive: 'pulley',
  tools: 'calculator',
  docs: 'manual',
};

export function getGroupForTab(tab: ActiveTab): NavGroup {
  return (
    NAV_GROUPS.find((g) => g.tabs.some((t) => t.id === tab)) ?? NAV_GROUPS[0]
  );
}
