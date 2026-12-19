export type BlowerModelCode = 'RB-80' | 'RB-100' | 'RB-125' | 'RB-150';

export type DimLetter =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'J'
  | 'K'
  | 'L'
  | 'M'
  | 'N'
  | 'O'
  | 'P'
  | 'R'
  | 'S'
  | 'T'
  | 'U'
  | 'V'
  | 'W'
  | 'X';

export interface ModelDimensions {
  model: BlowerModelCode;
  boreLabel: string;
  flangeStd: string;
  flowRangeM3Min: string;
  values: Record<DimLetter, string>;
}

export const DIM_DESCRIPTIONS: Record<DimLetter, { name: string; category: string }> = {
  A: { name: 'Panjang / Lebar Total Casing Bare-Shaft', category: 'Casing Utama' },
  B: { name: 'Tinggi Total Unit Horizontal-Flow', category: 'Casing Utama' },
  C: { name: 'Lebar Tapak Kaki Luar (Horizontal-Flow)', category: 'Dudukan Kaki' },
  D: { name: 'Panjang Total Horizontal / Tinggi Casing Vertikal', category: 'Casing Utama' },
  E: { name: 'Jarak Baut Kaki / Tinggi Sumbu Tengah ke Flensa', category: 'Dudukan & Flensa' },
  F: { name: 'Tinggi Sumbu Poros ke Dasar Kaki', category: 'Poros & Ketinggian' },
  G: { name: 'Jarak Baut Kaki Arah Aksial (Horizontal-Flow)', category: 'Dudukan Kaki' },
  H: { name: 'Panjang Juluran Poros Input (Keyway Overhang)', category: 'Poros & Pasak' },
  J: { name: 'Lebar Alur Pasak Poros (Toleransi ISO h9)', category: 'Poros & Pasak' },
  K: { name: 'Diameter Poros Input (Toleransi ISO m6) / Tebal Kaki', category: 'Poros & Pasak' },
  L: { name: 'Tinggi Total Poros + Pasak / Lubang Baut Kaki', category: 'Poros & Pasak' },
  M: { name: 'Diameter Lubang Dalam Flensa (Nominal Bore ID)', category: 'Flensa JIS-10K' },
  N: { name: 'Jumlah & Diameter Lubang Baut Flensa', category: 'Flensa JIS-10K' },
  O: { name: 'Pitch Circle Diameter (PCD) Baut Flensa', category: 'Flensa JIS-10K' },
  P: { name: 'Diameter Luar Flensa (Flange OD)', category: 'Flensa JIS-10K' },
  R: { name: 'Tinggi Sumbu Flensa Bawah ke Dasar', category: 'Dudukan & Flensa' },
  S: { name: 'Diameter Lubang Baut Kaki / Jarak Baut Dalam', category: 'Dudukan Kaki' },
  T: { name: 'Jarak Tengah-ke-Tengah Baut Kaki (Vertical-Flow)', category: 'Dudukan Kaki' },
  U: { name: 'Lebar Keseluruhan Kaki Casing (Vertical-Flow)', category: 'Dudukan Kaki' },
  V: { name: 'Jarak Baut Aksial Dalam (Vertical-Flow)', category: 'Dudukan Kaki' },
  W: { name: 'Panjang Tapak Kaki Aksial Luar (Vertical-Flow)', category: 'Dudukan Kaki' },
  X: { name: 'Offset Sumbu Poros Penggerak terhadap Pusat Vertikal', category: 'Poros & Ketinggian' },
};

export const MODEL_DIMENSION_CATALOG: Record<BlowerModelCode, ModelDimensions> = {
  'RB-80': {
    model: 'RB-80',
    boreLabel: 'DN80 (3")',
    flangeStd: 'JIS 10K - 80A',
    flowRangeM3Min: '2.4 – 6.2 m³/min',
    values: {
      A: '560',
      B: '390',
      C: '310',
      D: '620',
      E: '165',
      F: '185',
      G: '220',
      H: '68',
      J: '10',
      K: 'Ø35',
      L: '38.0',
      M: 'Ø80',
      N: '8×Ø19',
      O: 'Ø150',
      P: 'Ø185',
      R: '140',
      S: 'Ø15',
      T: '340',
      U: '390',
      V: '210',
      W: '260',
      X: '78',
    },
  },
  'RB-100': {
    model: 'RB-100',
    boreLabel: 'DN100 (4")',
    flangeStd: 'JIS 10K - 100A',
    flowRangeM3Min: '4.1 – 10.5 m³/min',
    values: {
      A: '645',
      B: '450',
      C: '360',
      D: '710',
      E: '190',
      F: '215',
      G: '260',
      H: '82',
      J: '12',
      K: 'Ø42',
      L: '45.0',
      M: 'Ø100',
      N: '8×Ø19',
      O: 'Ø175',
      P: 'Ø210',
      R: '165',
      S: 'Ø18',
      T: '390',
      U: '445',
      V: '245',
      W: '305',
      X: '92',
    },
  },
  'RB-125': {
    model: 'RB-125',
    boreLabel: 'DN125 (5")',
    flangeStd: 'JIS 10K - 125A',
    flowRangeM3Min: '6.8 – 15.8 m³/min',
    values: {
      A: '740',
      B: '520',
      C: '415',
      D: '815',
      E: '220',
      F: '250',
      G: '305',
      H: '95',
      J: '14',
      K: 'Ø48',
      L: '51.5',
      M: 'Ø125',
      N: '8×Ø23',
      O: 'Ø210',
      P: 'Ø250',
      R: '195',
      S: 'Ø18',
      T: '455',
      U: '515',
      V: '285',
      W: '350',
      X: '108',
    },
  },
  'RB-150': {
    model: 'RB-150',
    boreLabel: 'DN150 (6")',
    flangeStd: 'JIS 10K - 150A',
    flowRangeM3Min: '10.2 – 24.5 m³/min',
    values: {
      A: '850',
      B: '590',
      C: '475',
      D: '925',
      E: '255',
      F: '285',
      G: '355',
      H: '110',
      J: '16',
      K: 'Ø55',
      L: '59.0',
      M: 'Ø150',
      N: '8×Ø23',
      O: 'Ø240',
      P: 'Ø280',
      R: '225',
      S: 'Ø22',
      T: '520',
      U: '590',
      V: '330',
      W: '405',
      X: '122',
    },
  },
};

export const DIM_LETTERS: DimLetter[] = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'R',
  'S',
  'T',
  'U',
  'V',
  'W',
  'X',
];
