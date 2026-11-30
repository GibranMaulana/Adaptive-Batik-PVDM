import { useState } from 'react';
import image from '../assets/kawung-guide.webp';
import pairs from './kawung-pairs.json';

const names = ['Merah', 'Hijau', 'Biru'];

export function KawungTutorial() {
  const [pairIndex, selectPair] = useState(3);
  const [channel, selectChannel] = useState(0);
  const [word, setWord] = useState(16);
  const pair = pairs[pairIndex];
  const { low, high, bits, results } = pair.channels[channel];
  const modulus = 2 ** bits;
  const target = word % modulus;
  const binary = target.toString(2).padStart(bits, '0');
  const output = results[target];
  const recovered = ((output[0] + output[1]) % modulus).toString(2).padStart(bits, '0');

  function reset() {
    selectPair(3);
    selectChannel(0);
    setWord(16);
  }

  return <section id="tutorial" className="kw-tutorial">
    <h2>Laboratorium piksel Kawung</h2>
    <p>Pilih dua piksel bertetangga, lalu balik salah satu bit pesan. Amati warna, intensitas, dan bit yang terbaca kembali saat Skema 3 menyisipkan potongan pesanmu.</p>
    <div className="kw-panel">
      <div className="kw-specimen">
        <figure><img src={image} alt="Kawung 01, sumber delapan piksel dari ujung kiri baris teratas"/><figcaption>Kawung 01 · baris pertama</figcaption></figure>
        <div><h3>Pilih pasangan piksel</h3><p>Delapan kotak ini memperbesar kolom 0 sampai 7. Setiap pasangan mengambil dua warna asli dari gambar.</p>
        <div className="kw-strip">{pairs.map((sample,i) =>
          <button type="button" key={i} aria-label={'Kolom '+2*i+' dan '+(2*i+1)} aria-pressed={pairIndex===i} onClick={() => selectPair(i)}>
            <span>{[sample.p,sample.q].map((rgb,j) => <i key={j} style={{backgroundColor:'rgb('+rgb.join(',')+')'}}/>)}</span>
            {2*i}–{2*i+1}
          </button>)}</div></div>
      </div>
      <div className="kw-work">
        <h3>Kanal warna</h3><div className="kw-options">{names.map((name,i) => <button key={name} type="button" aria-pressed={channel===i} onClick={() => selectChannel(i)}>{name}</button>)}</div>
        <p>Selisih {Math.abs(pair.p[channel]-pair.q[channel])} masuk rentang {low}–{high}. Kanal ini memuat <strong>{bits} bit</strong>. Klik bit untuk mengganti nilainya.</p>
        <div className="kw-bits">{Array.from(binary,(bit,i) => {
          const weight = 2 ** (bits-1-i);
          return <button type="button" key={weight} aria-label={'Bit berbobot '+weight} aria-pressed={bit==='1'} onClick={() => setWord(target ^ weight)}>{bit}<small>× {weight}</small></button>;
        })}</div>
        <h3>Perubahan pada pasangan</h3>
        <div className="kw-readouts">{[pair.p,pair.q].map((rgb,i) => {
          const stego = rgb.map((v,c) => c===channel ? output[i] : v);
          const delta = output[i]-rgb[channel];
          return <div key={i}><small>Kolom {2*pairIndex+i} · {names[channel]}</small>
            <div className="kw-colors"><i style={{backgroundColor:'rgb('+rgb.join(',')+')'}}/><i style={{backgroundColor:'rgb('+stego.join(',')+')'}}/></div>
            <strong>{rgb[channel]} → {output[i]}</strong><span>Perubahan {delta>0?'+':''}{delta}</span>
            <div className="kw-meter" aria-hidden="true"><i style={{width:output[i]/255*100+'%'}}/></div>
          </div>;
        })}</div>
        <div className="kw-recovery" aria-live="polite"><h3>Bit yang dibaca dari hasil</h3><strong>{recovered}</strong>
        <p>Jumlah intensitas baru adalah {output[0]} + {output[1]} = {output[0]+output[1]}. Sisa pembagiannya dengan {modulus} adalah {target}, yang ditulis sebagai {recovered} dalam {bits} bit.</p></div>
        <button type="button" onClick={reset}>Pulihkan contoh huruf A</button>
      </div>
    </div>
  </section>;
}
