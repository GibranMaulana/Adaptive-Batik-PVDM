export interface SlideSpec {
  id: number;
  chapter: string;
  title: string;
  lead: string;
  formulaLabel: string;
  formula: string;
}

export const SLIDES: SlideSpec[] = [
  {
    id: 1,
    chapter: 'Citra ke Piksel',
    title: 'Dari Citra Batik ke Pasangan Piksel (P, Q)',
    lead: 'Citra Kawung 512 × 512 dipindai baris demi baris dari kiri ke kanan dalam pasangan dua piksel bertetangga (P, Q).',
    formulaLabel: 'Pasangan Kawung 01 · Baris 0, Kolom 6–7',
    formula: 'P = (178, 131, 80)   |   Q = (220, 175, 117)',
  },
  {
    id: 2,
    chapter: 'Bitstream & Kanal RGB',
    title: 'Pesan → Bitstream & Pemisahan Kanal R / G / B',
    lead: 'Teks "A" dikodekan menjadi header panjang 32-bit plus 8-bit UTF-8 (40 bit), lalu disisipkan ke tiap pasangan dalam urutan R → G → B.',
    formulaLabel: 'Aliran Bitstream',
    formula: 'Header 32-bit (000…0001) + "A" (01000001) → R → G → B',
  },
  {
    id: 3,
    chapter: 'Dari Selisih ke Kapasitas',
    title: 'Menghitung d, Tabel Rentang, w, & t',
    lead: 'Dari dua intensitas piksel bertetangga (P, Q), kita hitung selisih d = |P − Q|, lalu mencocokkannya ke Tabel Rentang untuk menentukan lebar interval w dan jumlah bit t yang boleh disisipkan.',
    formulaLabel: 'Rumus Kapasitas PVDM',
    formula: 'd = |P − Q|  →  w = u − l + 1  →  t = ⌊log₂(w)⌋',
  },
  {
    id: 4,
    chapter: 'Tabel Asimetris HVS',
    title: 'Area Halus vs. Tepi Motif (Tabel Asimetris HVS)',
    lead: 'Mata manusia paling peka terhadap Hijau (58,7%) dan paling toleran terhadap Biru (11,4%). Area tepi motif menampung jauh lebih banyak bit daripada area halus.',
    formulaLabel: 'Luminansi ITU-R BT.601-7',
    formula: 'Y = 0,299R + 0,587G + 0,114B',
  },
  {
    id: 5,
    chapter: 'Penyisipan & Perbandingan',
    title: 'Penyisipan PVDM & Bandingkan Cover vs. Stego',
    lead: 'FREM adalah sisa bagi jumlah piksel (P + Q) mod 2ᵗ, sedangkan b adalah nilai desimal dari t bit pesan. Jarak terpendek m = |FREM − b| dibagi rata (+1, +1) ke kedua piksel agar d tetap dan distorsi minimal.',
    formulaLabel: 'Rumus Pergeseran PVDM',
    formula: "FREM = (P+Q) mod 2ᵗ · m = |FREM − b| · P' = P+⌈m/2⌉, Q' = Q+⌊m/2⌋",
  },
  {
    id: 6,
    chapter: 'Penjaga Batas Warna',
    title: 'Penjaga Batas Warna (FOBP & Sub-Range Guard)',
    lead: 'FOBP mencegah intensitas piksel keluar dari [0, 255], sedangkan Sub-Range Guard menjaga selisih stego tetap berada di rentang kuantisasi asalnya.',
    formulaLabel: 'Koreksi Aman',
    formula: 'FOBP: (−1, 0) ⇒ (1, 2)   |   Guard: (104, 101) ⇒ (105, 100)',
  },
  {
    id: 7,
    chapter: 'Ekstraksi Buta',
    title: 'Ekstraksi Buta (Stego PNG → Zoom Piksel → Pesan Utuh)',
    lead: 'Penerima cukup membuka berkas Stego PNG lossless tanpa citra cover asli. Selisih |P′ − Q′| memberi jumlah bit t, lalu (P′ + Q′) mod 2ᵗ memulihkan pesan 100% utuh.',
    formulaLabel: 'Pemulihan Tanpa Cover',
    formula: '(179 + 221) mod 2⁵ = 16 = 10000₂ · gabung bit → 01000001₂ = "A" (BER = 0,0%)',
  },
];
