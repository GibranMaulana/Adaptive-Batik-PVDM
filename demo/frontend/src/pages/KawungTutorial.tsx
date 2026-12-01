import { useState } from 'react';
import samples from './kawung-challenges.json';
import { PixelWalkthrough } from './PixelWalkthrough';

const names = ['Bidang rata', 'Lengkung motif', 'Tepi kontras'];
const messages = ['Pesan rahasia di dalam motif Kawung ini.', 'BATIK'] as const;
type Result = { png: string; heat: string; changed: number; green: number; message: string };
type Scheme = { cap: number; runs: Record<string, Result | undefined> };
const crops: { x: number; y: number; contrast: number; cover: string; schemes: Scheme[] }[] = samples;
type Attempt = { area: number; scheme: number };

export function KawungTutorial() {
  const [mission, setMission] = useState(0);
  const [area, setArea] = useState(0);
  const [scheme, setScheme] = useState(2);
  const [history, setHistory] = useState<Attempt[]>([]);
  const [showDecoded, decode] = useState(false);
  const message = messages[mission];
  const tries = history.map(a => {
    const data = crops[a.area].schemes[a.scheme-1];
    return { ...a, cap: data.cap, result: data.runs[message] };
  });
  const last = tries.at(-1);
  const compared = tries.some(t => t.scheme===2) && tries.some(t => t.scheme===3);
  const complete = !!last?.result && showDecoded && (mission===0 || (compared && last.scheme===3));
  function changeMission(next: number) {
    setMission(next);
    setArea(next===0 ? 0 : 1);
    setScheme(2);
    setHistory([]);
    decode(false);
  }
  function select(nextArea: number, nextScheme: number) {
    setArea(nextArea);
    setScheme(nextScheme);
    decode(false);
  }
  const current = last?.area===area && last.scheme===scheme ? last : undefined;
  return <section id="tutorial"><h2>Misi pesan Kawung</h2>
    <p>Berapa banyak pesan yang bisa dititipkan pada 64 piksel? Ambil potongan batik, coba metode penyisipan, lalu periksa jejak yang tertinggal.</p>
    <div className="kg-game">
      <div className="kg-tabs" role="group" aria-label="Pilih tantangan">{['1 · Cari ruang','2 · Jaga warna'].map((label,i) =>
        <button key={label} aria-pressed={mission===i} onClick={() => changeMission(i)}>{label}</button>)}</div>
      <div className="kg-body"><h3>{mission===0 ? 'Kirim pesan 40 byte' : 'Lindungi kanal hijau'}</h3>
      <p>{mission===0 ? 'Ketiga potongan Kawung ini sama besar, 8 × 8 piksel. Temukan kombinasi area dan skema yang cukup untuk mengirim seluruh pesan.' : 'Pakai potongan dan pesan yang sama. Coba kedua skema, lalu kirim dengan skema yang menghasilkan total perubahan hijau paling kecil.'}</p>
      <blockquote>{message}</blockquote>
      <div className="kg-crops">{crops.map((crop,i) =>
        <button key={crop.x} disabled={mission===1 && i!==1} aria-pressed={area===i} onClick={() => select(i,scheme)}>
          <img src={crop.cover} alt=""/>{names[i]}</button>)}</div>
      <p><b>{names[area]}</b> · kolom {crops[area].x}, baris {crops[area].y}. Rata-rata selisih intensitas piksel bertetangga <b>{crops[area].contrast}</b>. Semakin besar selisih, semakin kontras potongannya.</p>
      <label>Aturan warna <select value={scheme} onChange={e => select(area,Number(e.target.value))}>
        <option value="2">Skema 2 · tabel RGB sama</option><option value="3">Skema 3 · hijau lebih ketat</option>
      </select></label>
      <button className="kg-action" onClick={() => {
        setHistory([...history.filter(t => t.area!==area || t.scheme!==scheme),{area,scheme}]);
        decode(false);
      }}>Coba sisipkan pesan</button>
      {current && <div className="kg-outcome" aria-live="polite">
        <b>{current.result ? 'Pesan muat' : 'Ruang belum cukup'}</b>
        <p>{message.length} byte diperlukan · {current.cap} byte tersedia sesudah header.</p>
        <progress max={Math.max(current.cap,message.length)} value={Math.min(current.cap,message.length)} aria-label="Bagian pesan yang muat"/>
        {current.result ? <>
          <div className="kg-images">{[[crops[area].cover,'Sebelum'],[current.result.png,'Sesudah'],[current.result.heat,'Jejak perubahan']].map(([src,title]) =>
            <figure key={title}><img src={src} alt={title+' penyisipan pada '+names[area]}/><figcaption>{title}</figcaption></figure>)}</div>
          <p>{current.result.changed} dari 64 piksel berubah. Pada peta jejak, hitam berarti tetap. Perbedaan terbesar tiap piksel diperterang 16× agar terlihat.</p>
          <button onClick={() => decode(true)}>Buka pesan hasil ekstraksi</button>
          {showDecoded && <p><b>Pesan pulih</b> · {current.result.message}</p>}
          <a href={current.result.png} download={'kawung-skema-'+scheme+'.png'}>Unduh potongan PNG</a>
        </> : <p>Kurang {message.length-current.cap} byte. Coba potongan yang selisih pikselnya lebih besar atau ubah aturan warna. PVDM memakai selisih itu untuk menentukan jatah bit tiap pasangan.</p>}
      </div>}
      {tries.length>0 && <table><caption>Catatan percobaanmu</caption><thead><tr><th>Potongan</th><th>Skema</th><th>Kapasitas</th><th>Total perubahan hijau¹</th></tr></thead>
        <tbody>{tries.map(t => <tr key={t.area+'-'+t.scheme}><th>{names[t.area]}</th><td>{t.scheme}</td><td>{t.cap} B</td><td>{t.result?.green ?? 'Gagal muat'}</td></tr>)}</tbody></table>}
      {tries.length>0 && <p><small>¹ Jumlah selisih mutlak intensitas hijau sebelum dan sesudah pada 64 piksel. Semakin kecil angkanya, semakin sedikit perubahan hijau.</small></p>}
      {mission===1 && current && !complete && <p>{!compared ? 'Uji skema satunya untuk membandingkan perubahan hijau di tabel.' : 'Pilih hasil dengan perubahan hijau terkecil, lalu buka pesan yang dipulihkan.'}</p>}
      {complete && current && <div className="kg-finish" role="status"><b>Tantangan selesai.</b> {mission===0 ? 'Pesan utuh berhasil disimpan dalam 64 piksel pilihanmu.' : 'Untuk BATIK pada potongan ini, Skema 3 menghasilkan perubahan hijau 13 satuan, dibanding 24 pada Skema 2.'}
        <button onClick={() => changeMission(mission===0 ? 1 : 0)}>{mission===0 ? 'Lanjut · Jaga warna' : 'Main lagi'}</button></div>}
      </div></div>
    <p><small>Angka, gambar hasil, dan teks pulih berasal dari percobaan mesin PVDM proyek pada potongan Kawung 01. Setiap percobaan memakai header panjang pesan 32 bit.</small></p>
    <details><summary>Telusuri hitungannya pada satu pasangan piksel</summary><PixelWalkthrough/></details>
  </section>;
}
