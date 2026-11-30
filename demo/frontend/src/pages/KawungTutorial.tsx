import { useState } from 'react';
import pairs from './kawung-pairs.json';

const pair = pairs[3];
const red = pair.channels[0];
const modulus = 2 ** red.bits;

export function KawungTutorial() {
  const [letter, setLetter] = useState('A');
  const [stage, setStage] = useState(0);
  const byte = letter.charCodeAt(0).toString(2).padStart(8, '0');
  const chunk = byte.slice(1, 6);
  const target = parseInt(chunk, 2);
  const original = [pair.p[0], pair.q[0]];
  const written = red.results[target];
  const displayed = stage === 0 ? original : written;
  const sum = displayed[0] + displayed[1];
  const recovered = (sum % modulus).toString(2).padStart(red.bits, '0');
  const restored = byte[0] + recovered + byte.slice(6);
  const delta = written[0] + written[1] - original[0] - original[1];

  function reset() {
    setLetter('A');
    setStage(0);
  }

  return <section id="tutorial">
    <h2>Bagaimana huruf masuk ke gambar?</h2>
    <p>Coba titipkan satu huruf ke motif Kawung. Kita akan mengikuti dua piksel pada kolom 6 dan 7, tepat saat program menyimpan sebagian huruf di warna merahnya.</p>
    <div className="kw-panel kw-story">
      <label>Huruf yang disimpan <select value={letter} onChange={event => {
        setLetter(event.target.value);
        setStage(0);
      }}>{['A', 'H', 'Z'].map(char => <option key={char}>{char}</option>)}</select></label>
      <p>Komputer membaca huruf {letter} sebagai delapan angka biner. Lima yang disorot mendapat tempat di pasangan piksel ini. Tiga sisanya dibawa bagian gambar lain.</p>
      <div className="kw-byte" aria-label={'Delapan bit '+byte+', bagian yang disimpan '+chunk}>
        <span>{byte[0]}</span><mark>{chunk}</mark><span>{byte.slice(6)}</span>
      </div>
      <details><summary>Mengapa muat lima bit?</summary><p>Nilai merah awalnya 178 dan 220. Selisih 42 masuk rentang 32–63 di tabel merah. Rentang itu memiliki 32 nilai. Lima bit juga punya 32 kombinasi, dari 00000 sampai 11111.</p></details>
      <div className="kw-scene" aria-live="polite">
        <h3>{['Sebelum pesan disimpan', 'Pesan sudah tersimpan', 'Pesan dibaca kembali'][stage]}</h3>
        <div className="kw-readouts">{[pair.p, pair.q].map((rgb,i) =>
          <div key={i}><small>Piksel kolom {6+i}</small>
            <div className="kw-colors"><i style={{backgroundColor:'rgb('+[displayed[i],rgb[1],rgb[2]].join(',')+')'}}/></div>
            <strong>{stage > 0 && <small>{original[i]} → </small>}{displayed[i]}</strong><span>Intensitas merah</span>
          </div>)}</div>
        {stage === 0 && <p>Lima bit <b>{chunk}</b> bernilai <b>{target}</b>. Agar angka itu bisa diambil lagi, program menyimpannya sebagai sisa pembagian jumlah kedua piksel dengan 32. Saat ini jumlahnya 398, dan sisanya 14.</p>}
        {stage === 1 && <><p>Program {delta >= 0 ? 'menaikkan' : 'menurunkan'} jumlah kedua nilai merah sebesar {Math.abs(delta)}. Warna kedua kotak ikut berubah sesuai nilai barunya.</p>
          <p className="equation">{displayed[0]} + {displayed[1]} = {sum}<br/>{sum} = {Math.floor(sum/modulus)} × 32 + <b>{target}</b></p>
          <p>Sisanya sekarang <b>{target}</b>. Itulah angka yang hendak kita simpan.</p></>}
        {stage === 2 && <><p>Penerima cukup membaca dua nilai merah pada PNG hasil. Selisihnya masih dalam rentang 32–63, jadi penerima mengambil lima bit. Jumlah {sum} dibagi 32 menyisakan <b>{sum % modulus}</b>, atau <b>{recovered}</b> dalam lima bit.</p>
          <div className="kw-byte"><span>{byte[0]}</span><mark>{recovered}</mark><span>{byte.slice(6)}</span><b> → {String.fromCharCode(parseInt(restored,2))}</b></div>
          <p>Setelah potongan dari kanal lain disambungkan, delapan bit itu membentuk huruf {letter} lagi.</p></>}
      </div>
      <div className="kw-actions">
        {stage > 0 && <button type="button" onClick={() => setStage(stage-1)}>Kembali</button>}
        <button className="kw-primary" type="button" onClick={() => stage < 2 ? setStage(stage+1) : reset()}>
          {['Simpan lima bit ke piksel →','Baca pesan dari piksel →','Ulangi dari awal'][stage]}
        </button>
      </div>
    </div>
  </section>;
}
