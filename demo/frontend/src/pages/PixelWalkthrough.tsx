import { useState } from 'react';
import cover from '../assets/kawung-guide.webp';
import pairs from './kawung-pairs.json';
import { readLetter, sealLetter } from './kawungMission';

const stages = ['Temukan piksel', 'Titipkan bit', 'Buka PNG'];

function Mission({ letter, replay }: { letter: string; replay: () => void }) {
  const [stage, setStage] = useState(0);
  const [position, move] = useState(0);
  const [shift, adjust] = useState(0);
  const [png, setPng] = useState('');
  const [decoded, setDecoded] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const chunk = letter.charCodeAt(0).toString(2).padStart(8,'0').slice(1,6);
  const goal = parseInt(chunk,2);
  const remainder = (398+2*shift)%32;

  async function processImage() {
    setBusy(true);
    setError('');
    try {
      if (stage === 1) {
        setPng(await sealLetter(letter,shift));
        setStage(2);
      } else {
        setDecoded(await readLetter(png));
      }
    } catch {
      setError('Gambar belum berhasil diproses. Coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="kw-mission">
    <ol className="kw-track" aria-label="Kemajuan misi">{stages.map((name,i) =>
      <li key={name} aria-current={stage===i ? 'step' : undefined}>{i<stage || decoded ? '✓' : i+1} {name}</li>)}</ol>
    <div className="kw-board" key={stage}>
      <div className="kw-photo"><img src={png || cover} alt="Motif Kawung 01"/><span>{stage===2 ? 'PNG hasil penyisipan' : 'Kawung 01 · citra asli'}</span></div>
      <div className="kw-play" aria-live="polite">
      {stage===0 && <>
        <h3>Telusuri baris pertama</h3>
        <p>Geser penanda sampai kolom 6–7. Di sanalah lima bit dari huruf <b>{letter}</b> akan ditulis pada kanal merah.</p>
        <div className="kw-map">{pairs.map((pair,i) =>
          <button key={i} type="button" aria-pressed={position===i} aria-label={'Periksa kolom '+2*i+' dan '+(2*i+1)} onClick={() => move(i)}>
            <span>{[pair.p,pair.q].map((rgb,j) => <i key={j} style={{backgroundColor:'rgb('+rgb.join(',')+')'}}/>)}</span>{2*i}–{2*i+1}</button>)}</div>
        <label>Posisi penanda <input type="range" min="0" max="3" value={position} onChange={e => move(Number(e.target.value))}/></label>
        <p>{position===3 ? 'Lokasi ditemukan. Merah 178 dan 220 berselisih 42. Rentang 32–63 menyediakan ruang untuk lima bit.' : 'Merah di sini bernilai '+pairs[position].p[0]+' dan '+pairs[position].q[0]+'. Tujuanmu ada di sebelah kanan.'}</p>
        <button disabled={position!==3} onClick={() => setStage(1)}>Gunakan pasangan ini →</button>
      </>}
      {stage===1 && <>
        <h3>Atur dua piksel bersama</h3>
        <p>Potongan <b>{chunk}</b> bernilai <b>{goal}</b>. Geser kendali hingga jumlah kedua intensitas, setelah dibagi 32, menyisakan {goal}. Keduanya bergeser sama jauh agar selisih 42 tetap terjaga.</p>
        <div className="kw-dials">{[178,220].map((v,i) => <div key={v}><small>Kolom {6+i}</small><strong>{v+shift}</strong><span>merah awal {v}</span></div>)}</div>
        <label>Pergeseran tiap piksel · +{shift}<input type="range" min="0" max="6" value={shift} onChange={e => adjust(Number(e.target.value))}/></label>
        <p className="equation">{178+shift} + {220+shift} = {398+2*shift}<br/>Sisa {remainder} · target {goal}</p>
        <p>{remainder===goal ? 'Pas! Kelima bit sudah terwakili. Simpan pasangan ini bersama sisa pesan ke PNG.' : remainder<goal ? 'Geser ke kanan. Satu langkah menaikkan jumlah sebesar dua.' : 'Geser sedikit ke kiri untuk menurunkan sisanya.'}</p>
        <button disabled={busy || remainder!==goal} onClick={processImage}>Simpan ke PNG →</button>
      </>}
      {stage===2 && <>
        <h3>{decoded ? 'Pesan berhasil ditemukan' : 'Terima gambar dan buka pesannya'}</h3>
        <p>{decoded ? 'Pembaca mengambil header panjang satu byte, lalu menyambungkan delapan bit dari kanal yang dipakai.' : 'Sekarang kamu menjadi penerima. Buka PNG untuk membaca nilai piksel hasil dan menyusun kembali hurufnya.'}</p>
        {decoded ? <><p className="kw-prize">{decoded} → <b>{String.fromCharCode(parseInt(decoded,2))}</b></p>
          <button onClick={replay}>Main lagi</button></> : <button disabled={busy} onClick={processImage}>Pindai piksel PNG</button>}
        <a download={'kawung-'+letter+'.png'} href={png}>Unduh PNG untuk dicoba di converter</a>
      </>}
      {error && <p role="alert">{error}</p>}
      </div>
    </div>
  </div>;
}

export function PixelWalkthrough() {
  const [letter, setLetter] = useState('A');
  const [round, restart] = useState(0);
  return <div><h3>Simpan satu huruf langkah demi langkah</h3>
    <p>Sembunyikan satu huruf di dalam batik, lalu baca kembali dari gambar yang kamu buat.</p>
    <label className="kw-letter">Pesan untuk misi ini <select value={letter} onChange={e => setLetter(e.target.value)}>{['A','H','Z'].map(c => <option key={c}>{c}</option>)}</select></label>
    <Mission key={letter+round} letter={letter} replay={() => restart(round+1)}/>
  </div>;
}
