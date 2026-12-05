export interface SlideSpec {
  id: number;
  chapter: string;
  title: string;
  lead: string;
  detail: string;
  pills: string[];
  equation?: string;
}

export const SLIDES: SlideSpec[] = [
  {
    id: 1,
    chapter: 'Konteks & Masalah',
    title: 'Mengapa Citra Batik & Masalah Steganografi',
    lead: 'Menyisipkan pesan rahasia ke dalam motif Batik bukan sekadar menyembunyikan bit—melainkan menguji batas algoritma pada tekstur yang sangat kontras.',
    detail:
      'Motif tradisional seperti Kawung dan Parang memiliki transisi tepi tajam sekaligus bidang warna halus (duality), sementara Megamendung sarat gradasi biru. Kombinasi ini memicu tantangan luapan batas piksel (FOBP), distorsi kanal biru, sekaligus membuka peluang perlindungan hak cipta digital.',
    pills: [
      'Dualitas Tekstur',
      'Stress-Test FOBP',
      'Chroma Skewness Biru',
      'Hak Cipta Digital',
    ],
  },
  {
    id: 2,
    chapter: 'Representasi Data',
    title: 'Pesan Teks → Header 32-bit + Bitstream',
    lead: 'Sebelum menyentuh piksel, teks dikodekan menjadi biner UTF-8 dan diawali header 32-bit agar penerima tahu persis panjang pesan yang harus diekstrak.',
    detail:
      'Karakter "A" dikodekan menjadi 1 byte UTF-8 (01000001). Di depannya ditambahkan 32 bit big-endian bernilai panjang pesan (31 angka nol diikuti 1). Total 40 bit ini disisipkan berurutan hingga habis.',
    pills: ['Header 32-bit Big-Endian', 'UTF-8 Payload', 'Total 40 bit ("A")'],
    equation: 'Header (32 bit) + "A" (01000001) = 40 bit bitstream',
  },
  {
    id: 3,
    chapter: 'Struktur Citra',
    title: 'Pemisahan Kanal RGB & Pemindaian Pasangan Piksel',
    lead: 'Setiap piksel citra cover 512 × 512 menyimpan tiga intensitas [0–255] untuk kanal Merah (R), Hijau (G), dan Biru (B).',
    detail:
      'Citra dipindai baris demi baris dari kiri ke kanan dalam pasangan dua piksel horizontal (P, Q). Pada Skema 3, setiap pasangan dikunjungi dalam urutan R → G → B sampai seluruh bitstream tertulis.',
    pills: ['3 Kanal (R, G, B)', 'Pasangan Horizontal (P, Q)', 'Scan Baris demi Baris'],
  },
  {
    id: 4,
    chapter: 'Wawasan HVS',
    title: 'Wawasan HVS (ITU-R BT.601-7) & 3 Skema RGB',
    lead: 'Sistem penglihatan manusia (HVS) paling peka terhadap kanal Hijau (58,7%) dan paling toleran terhadap kanal Biru (11,4%).',
    detail:
      'Skema 1 (Pixel Indicator) menyisakan >83% kapasitas kanal tak terpakai karena indikator LSB melewatkan ~50% pasangan dan hanya mengaktifkan 1 dari 3 kanal. Skema 2 memakai 6 rentang simetris di semua kanal. Skema 3 memanfaatkan bobot luminansi ITU-R BT.601-7 dengan tabel asimetris: Hijau 7-level protektif, Merah 6-level standar, dan Biru 5-level ekspansif.',
    pills: [
      'Hijau 58,7% · 7-Level',
      'Merah 29,9% · 6-Level',
      'Biru 11,4% · 5-Level',
    ],
    equation: 'Y = 0,299R + 0,587G + 0,114B',
  },
  {
    id: 5,
    chapter: 'Mekanika PVDM',
    title: 'Perhitungan PVDM pada 1 Pasangan Piksel Kawung',
    lead: 'Ikuti 4 langkah eksak penyisipan pada pasangan nyata Kawung 01 (baris 0, kolom 6–7) di kanal Merah dengan target 5 bit b = 16.',
    detail:
      'Selisih d = |178 − 220| = 42 jatuh di rentang [32, 63] dengan lebar w = 32 (t = 5 bit). Sisa bagi awal FREM = (178 + 220) mod 32 = 14. Jarak terpendek ke target b = 16 adalah m = 2, sehingga kedua piksel dinaikkan (+1, +1) menjadi (179, 221).',
    pills: ['d = 42 → [32, 63]', 't = 5 bit', 'FREM = 14 → b = 16', '(179, 221)'],
    equation: '(179 + 221) mod 32 = 16 = 10000₂',
  },
  {
    id: 6,
    chapter: 'Proteksi Batas',
    title: 'Proteksi Batas: FOBP & Sub-Range Guard',
    lead: 'Pergeseran piksel tidak boleh menembus batas [0, 255] ataupun menggeser selisih keluar dari rentang kuantisasi asalnya.',
    detail:
      'Falling-Off-Boundary Protection (FOBP) mendeteksi luapan seperti (0, 0) → (−1, 0) dan mengoreksinya ke (1, 2) sehingga (1 + 2) mod 4 = 3 tetap valid. Sub-Range Guard menjaga pasangan seperti (104, 100) agar tidak turun ke d = 3, memilih kandidat sah (105, 100) dengan d = 5.',
    pills: ['FOBP: (−1,0) ⇒ (1,2)', 'Sub-Range Guard: (105,100)', '0 Piksel Rusak'],
  },
  {
    id: 7,
    chapter: 'Ekstraksi Buta',
    title: 'Ekstraksi Buta (Blind Extraction)',
    lead: 'Penerima memulihkan pesan 100% utuh hanya dari berkas stego PNG lossless—tanpa memerlukan citra cover asli.',
    detail:
      'Ekstraktor menelusuri pasangan dan kanal dengan urutan identik, membaca t dari selisih |P′ − Q′|, lalu menghitung (P′ + Q′) mod 2ᵗ. Header 32-bit pertama memberi tahu panjang pesan (1 byte), sehingga 8 bit berikutnya (01000001) langsung pulih sebagai "A".',
    pills: ['PNG Lossless', 'Header 32-bit', "(P' + Q') mod 2ᵗ", 'BER = 0,0%'],
  },
  {
    id: 8,
    chapter: 'Bukti Eksperimen',
    title: 'Bukti Eksperimen (45 Citra Batik) & Live Demo',
    lead: 'Pengujian pada 15 Parang, 15 Kawung, dan 15 Megamendung (512 × 512 px) membuktikan Skema 3 unggul jauh dalam kapasitas sekaligus menjaga fidelitas.',
    detail:
      'Kapasitas meningkat +519%–566% dibanding Skema 1 (mencapai 171,5 KB atau 5,23 bpp pada Kawung) dengan korelasi proporsi tepi r = 0,9574, PSNR kanal hijau tertinggi (40,43–53,09 dB), SSIM_Y 0,9969–0,9981, serta BER 0,0%.',
    pills: [
      '45 Citra Batik 512×512',
      '+519%–566% Kapasitas',
      'BER = 0,0%',
    ],
  },
];
