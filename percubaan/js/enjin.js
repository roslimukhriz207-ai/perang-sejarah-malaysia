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

globalThis.THREE = Object.assign({}, TT, {
  EffectComposer, Pass, ShaderPass, UnrealBloomPass, FXAAShader, PointLight, sRGBEncoding: SRGB, LinearEncoding: LINEAR
});
