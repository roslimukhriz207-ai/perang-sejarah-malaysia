// Enjin 3D baharu (three.js 0.188) yang dipakai oleh kod permainan lama melalui THREE global, seperti r128.
import * as TT from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

const SRGB = 3001, LINEAR = 3000; // nilai r128

// Dunia.linearkan sudah menukar warna sRGB kepada linear, jadi enjin tidak boleh menukarnya sekali lagi.
TT.ColorManagement.enabled = false;

Object.defineProperty(TT.Texture.prototype, 'encoding', {
  get() { return this.colorSpace === TT.SRGBColorSpace ? SRGB : LINEAR; },
  set(v) { this.colorSpace = v === SRGB ? TT.SRGBColorSpace : TT.NoColorSpace; }
});

// Kekuatan cahaya r128: semua cahaya didarab PI, dan lampu titik lama malap secara linear hingga jaraknya.
const PI = '3.141592653589793';
function ganti(potongan, asal, baharu) {
  const teks = TT.ShaderChunk[potongan];
  if (!teks.includes(asal)) throw new Error('enjin.js: teks shader dalam ' + potongan + ' sudah berubah: ' + asal);
  TT.ShaderChunk[potongan] = teks.replace(asal, baharu);
}
const terus = 'vec3 irradiance = dotNL * directLight.color;';
for (const potongan of ['lights_physical_pars_fragment', 'lights_lambert_pars_fragment']) ganti(potongan, terus, terus.replace(';', ' * PI;'));
for (const teks of [
  'vec3 irradiance = ambientLightColor;',
  'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );'
]) ganti('lights_pars_begin', teks, teks.replace(';', ' * ' + PI + ';'));
ganti('lights_pars_begin', 'float distanceFalloff = 1.0',
  'if ( decayExponent < 0.0 ) return cutoffDistance > 0.0 ? pow( saturate( 1.0 - lightDistance / cutoffDistance ), - decayExponent ) : 1.0;\n\tfloat distanceFalloff = 1.0');

// decay negatif = malap cara lama. Lampu dengan decay positif malap cara sebenar (songsang kuasa dua jarak).
class PointLight extends TT.PointLight {
  constructor(warna, kuat, jarak, decay = 1) { super(warna, kuat, jarak, -decay); }
}

// Cara r128 mengira cahaya pada permukaan, untuk lima misi lain. Enjin baharu menambah cahaya yang tiada dalam r128, jadi bayang misi itu menjadi pudar.
// Bukit Kepong dibuat dengan cara baharu. Setiap misi membina pelukis dan shadernya sendiri, jadi caranya dipilih sebelum misi dibina (sambung.js).
// Diuji dalam cahaya.spec.js.
const CARA_LAMA = [
  // gambar langit (peta persekitaran) untuk kilauan sahaja, bukan cahaya pada setiap permukaan
  ['lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', ''],
  // cahaya langit dan tanah (HemisphereLight) tidak berkilau
  ['lights_fragment_begin', 'vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );', 'vec3 radiance = vec3( 0.0 );'],
  // kilauan tidak mengurangkan warna permukaan, dan tidak dikuatkan pada permukaan kasar
  ['lights_physical_pars_fragment', 'BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering )', 'BRDF_Lambert( material.diffuseContribution )'],
  ['lights_physical_pars_fragment', 'irradiance * diffuseBRDF * ( 1.0 - F )', 'irradiance * diffuseBRDF'],
  ['lights_physical_pars_fragment', 'irradiance * specularBRDF * material.multiScatteringCompensation', 'irradiance * specularBRDF'],
  ['lights_physical_pars_fragment', 'radiance * ( singleScattering + multiScattering )', 'radiance * singleScattering']
];
const cahayaBaharu = { ...TT.ShaderChunk }, cahayaLama = { ...TT.ShaderChunk };
for (const [potongan, asal, baharu] of CARA_LAMA) {
  if (cahayaLama[potongan].split(asal).length !== 2) throw new Error('enjin.js: teks shader dalam ' + potongan + ' sudah berubah: ' + asal);
  cahayaLama[potongan] = cahayaLama[potongan].replace(asal, baharu);
}
let caraLama = false;
export function pilihCara(lama) { caraLama = lama; Object.assign(TT.ShaderChunk, lama ? cahayaLama : cahayaBaharu); }

// r128 mengecilkan gambar tekstur dahulu, kemudian menukar warnanya kepada linear. Enjin baharu menukarnya dahulu, jadi rumput dan daun yang jauh menjadi
// lebih cerah. Enjin menyimpan cara r128 itu untuk video sahaja, maka tekstur kanvas misi lama mengaku sebagai video yang tidak bergerak.
Object.defineProperty(TT.CanvasTexture.prototype, 'isVideoTexture', { get() { return caraLama && this.colorSpace === TT.SRGBColorSpace; } });
TT.CanvasTexture.prototype.update = () => {};

// Cahaya kembang r128 (bulan, matahari, lampu). Kesan dalam enjin baharu tiga kali lebih kuat, lebih lebar dan tiada had: lampu yang enam kali
// lebih cerah kembang enam kali lebih kuat. Dalam r128 setiap langkah disimpan dalam gambar 8 bit, jadi kembangnya berhenti pada putih.
// Bukit Kepong memakai kesan baharu (lihat pasca.js). Diuji dalam cahaya.spec.js.
class KembangLama extends UnrealBloomPass {
  constructor(...a) {
    super(...a);
    for (const s of [this.renderTargetBright, ...this.renderTargetsHorizontal, ...this.renderTargetsVertical]) s.texture.type = TT.UnsignedByteType;
    tukarTeks(this.materialHighPassFilter, 'luminance( texel.xyz )', 'dot( texel.xyz, vec3( 0.299, 0.587, 0.114 ) )');
  }
  // dipanggil oleh enjin dengan jejari 6, 10, 14, 18, 22; r128 memakai separuh daripadanya, dengan sisihan piawai sama dengan jejari
  _getSeparableBlurMaterial(jejari) {
    const m = super._getSeparableBlurMaterial(jejari), r = jejari / 2, berat = Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (r * r)));
    const jumlah = 2 * berat.reduce((a, b) => a + b) - 1;
    m.defines.KERNEL_PAIRS = r - 1;
    m.uniforms.centerWeight.value = 1 / jumlah;
    m.uniforms.gaussianOffsets.value = berat.slice(1).map((_, i) => i + 1);
    m.uniforms.gaussianWeights.value = berat.slice(1).map((b) => b / jumlah);
    return m;
  }
  _getCompositeMaterial(n) { return tukarTeks(super._getCompositeMaterial(n), '3.0 * bloomStrength', 'bloomStrength'); }
}
function tukarTeks(bahan, asal, baharu) {
  if (!bahan.fragmentShader.includes(asal)) throw new Error('enjin.js: shader cahaya kembang sudah berubah: ' + asal);
  bahan.fragmentShader = bahan.fragmentShader.replace(asal, baharu);
  return bahan;
}

globalThis.THREE = Object.assign({}, TT, {
  EffectComposer, Pass, ShaderPass, UnrealBloomPass: KembangLama, FXAAShader, PointLight, sRGBEncoding: SRGB, LinearEncoding: LINEAR
});
