import { useState } from 'react';

const pixels = [
  [219, 170, 110], [201, 153, 95], [203, 155, 99], [185, 138, 87],
  [155, 107, 58], [158, 111, 61], [178, 131, 80], [220, 175, 117],
];
const channels = ['Merah', 'Hijau', 'Biru'];
const steps = ['Amati piksel', 'Cari rentang', 'Sisipkan bit', 'Baca kembali'];

export function KawungTutorial() {
  const [step, setStep] = useState(0);
  const [channel, setChannel] = useState(0);
  const [range, setRange] = useState('');
  const [embedded, setEmbedded] = useState(false);
  const [decoded, setDecoded] = useState('');
  const p = pixels[6][channel];
  const q = pixels[7][channel];

  function restart() {
    setStep(0);
    setChannel(0);
    setRange('');
    setEmbedded(false);
    setDecoded('');
  }

  return <section id="tutorial" className="kw-tutorial">
    <h2>Tutorial interaktif</h2>
    <p>Ikuti lima bit dari huruf A saat Skema 3 menyimpannya di kanal merah Kawung 01. Gunakan langkah di bawah untuk melihat bagian dalam satu pasangan piksel.</p>
    <div className="kw-panel">
      <ol aria-label="Langkah tutorial" className="kw-path">{steps.map((name, i) =>
        <li key={name}><button type="button" aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}>{i + 1}. {name}</button></li>
      )}</ol>
      <div className="kw-stage" aria-live="polite">
        <h3>{steps[step]}</h3>
        {step === 0 && <>
          <p>Delapan kotak ini memperbesar delapan piksel pertama pada baris paling atas gambar. Garis tebal menandai kolom 6 dan 7. Pilih kanal untuk membandingkan intensitas kedua piksel itu.</p>
          <div className="kw-strip" aria-label="Delapan piksel asli, kolom 0 sampai 7">{pixels.map((rgb, i) =>
            <div key={i}><i style={{backgroundColor: 'rgb(' + rgb.join(',') + ')'}}/><small>{i}</small></div>
          )}</div>
          <div className="kw-options">{channels.map((name, i) => <button type="button" key={name} aria-pressed={channel === i} onClick={() => setChannel(i)}>{name}</button>)}</div>
          <p className="equation">{channels[channel]} · |{p} − {q}| = <strong>{Math.abs(p - q)}</strong></p>
          <p>Selanjutnya kita ikuti kanal merah, yang memiliki selisih 42.</p>
        </>}
        {step === 1 && <>
          <p>Kedua nilai merah adalah 178 dan 220. Di tabel standar merah, rentang mana yang memuat selisih 42?</p>
          <div className="kw-options">{['16–31','32–63','64–127'].map(option =>
            <button type="button" key={option} aria-pressed={range === option} onClick={() => setRange(option)}>{option}</button>)}</div>
          {range && <p role="status">{range === '32–63' ? 'Benar. Dari 32 sampai 63 ada 32 nilai. Karena 2⁵ = 32, pasangan ini bisa membawa lima bit.' : range === '16–31' ? '42 lebih besar dari batas atas 31. Coba rentang berikutnya.' : '42 lebih kecil dari batas bawah 64. Coba rentang sebelumnya.'}</p>}
        </>}
        {step === 2 && <>
          <p>Lima bit berikutnya adalah <code>10000</code>, bernilai 16. Jumlah awal 398 menyisakan 14 saat dibagi 32. Untuk mencapai sisa 16, program perlu menaikkan jumlahnya dua satuan.</p>
          <div className="kw-pair">{[178,220].map((value,i) => <div key={value}><small>Merah · kolom {6+i}</small><strong>{value + Number(embedded)}</strong></div>)}</div>
          <button type="button" onClick={() => setEmbedded(!embedded)}>{embedded ? 'Lihat nilai awal' : 'Terapkan pergeseran'}</button>
          <p className="equation">{embedded ? '(179 + 221) mod 32 = 16 → 10000' : '(178 + 220) mod 32 = 14'}</p>
        </>}
        {step === 3 && <>
          <p>Penerima membaca 179 dan 221 dari PNG hasil. Selisihnya 42, sehingga ia membaca lima bit. Jumlahnya 400. Setelah 12 × 32 = 384 dikurangi dari 400, tersisa 16. Manakah penulisan 16 dalam lima bit?</p>
          <div className="kw-options">{['01111','10000','00001'].map(option => <button type="button" key={option} aria-pressed={decoded === option} onClick={() => setDecoded(option)}>{option}</button>)}</div>
          {decoded && <p role="status">{decoded === '10000' ? 'Tepat. Nilai tempat kelima bit adalah 16, 8, 4, 2, 1. Gabungkan bit sebelumnya (0), hasil ini (10000), dan dua bit terakhir (01). Hasilnya 01000001, yaitu huruf A.' : 'Urutkan nilai tempat dari kiri: 16, 8, 4, 2, 1. Untuk mendapat 16, aktifkan hanya bit paling kiri.'}</p>}
        </>}
      </div>
      <div className="kw-controls"><button type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>Kembali</button>
        {step < 3 ? <button type="button" onClick={() => setStep(step + 1)}>Lanjut →</button> : <button type="button" onClick={restart}>Ulangi tutorial</button>}
      </div>
    </div>
  </section>;
}
