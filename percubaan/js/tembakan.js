// Apa yang pemain nampak ialah apa yang dikenakan. Dalam enjin, tembakan dari pinggul tersebar sehingga separuh daripadanya terlepas pada 35 m
// walaupun silang tepat pada dada, dan Sten memerlukan tiga kena tanpa sebarang tanda. Pemain melihat musuh terus berjalan seperti tidak ditembak.
// Nilai ini hanya untuk misi Bukit Kepong; misi lain mengekalkan nilai asalnya.
const NYATA = {
  raifel: { seraknya: 0.007 },            // dari pinggul; membidik masih lebih tepat
  sten: { seraknya: 0.012, rosak: 100 }   // satu kena menumpaskan, sama seperti raifel
};
// Enjin mengira tinggi badan sebagai 1.85 m ketika berdiri dan 1.0 m ketika tunduk penuh, tetapi kepala orang yang mencangkung berada pada 1.0 hingga 1.25 m.
// Gaya mencangkung sudah penuh pada 0.5 (orang.js), jadi had ini tidak mengubah gambar.
const TUNDUK = 0.72;

const S = window.SENJATA_DEF, asal = {};
for (const n in NYATA) asal[n] = Object.fromEntries(Object.keys(NYATA[n]).map((k) => [k, S[n][k]]));

const tetap = (nilai) => { for (const n in nilai) Object.assign(S[n], nilai[n]); };
function kemaskini(G) { for (const m of G.musuh) if (m.tunduk > TUNDUK) m.tunduk = TUNDUK; }

export const Tembakan = { pasang: () => tetap(NYATA), tanggal: () => tetap(asal), kemaskini };
