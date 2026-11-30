// Sombra de las palas en giro (rotor y hélice del aparato que se pilota) sobre todo lo que se
// ilumina con luces reales: el propio aparato, la cabina y la sombra del suelo.
//
// Un mapa de sombras solo sabe de siluetas nítidas en un instante: con las piezas del rotor
// girando 35° por fotograma (y la hélice más de media vuelta) su sombra saltaba de sitio en cada
// imagen, sin relación con las palas borrosas que se ven. Aquí la sombra se calcula como el disco
// (`BladeDisc`): desde cada punto se sigue el rayo hacia el sol hasta el plano de las palas y el
// sol se atenúa por la fracción de la exposición en la que hay una pala en ese punto del disco.
// Es la sombra de lo mismo que se dibuja, a la vez que ello: cuñas borrosas que pasan al ritmo
// del rotor (el parpadeo que se ve en una cabina de verdad con el sol detrás), o un velo uniforme
// y tenue bajo una hélice con gas.

import { ClampToEdgeWrapping, DataTexture, HalfFloatType, LinearFilter, Matrix4, RGBAFormat, Uniform, Vector4 } from 'three'

/** discos que dan sombra: 0, el rotor; 1, la hélice */
export const BLADE_SHADOW_SLOTS = 2
/** tramos radiales del perfil (los de `BladeDisc`) */
export const BLADE_SHADOW_BINS = 256

const map = new DataTexture(new Uint16Array(BLADE_SHADOW_BINS * BLADE_SHADOW_SLOTS * 4), BLADE_SHADOW_BINS, BLADE_SHADOW_SLOTS, RGBAFormat, HalfFloatType)
map.magFilter = map.minFilter = LinearFilter
map.wrapS = map.wrapT = ClampToEdgeWrapping
map.generateMipmaps = false
map.needsUpdate = true

const each = <T>(make: () => T): T[] => Array.from({ length: BLADE_SHADOW_SLOTS }, make)

export const bsUniforms = {
  /** perfil de cada disco, una fila por disco: cuerda (m), desfase (rad), canto (m) */
  bsMap: new Uniform(map),
  /** mundo → ejes del disco (z: eje de giro) */
  bsMatrix: new Uniform(each(() => new Matrix4())),
  /** inicio del barrido, barrido, ángulo entre palas (rad), radio (m) */
  bsBlade: new Uniform(each(() => new Vector4(0, 0, 1, 1))),
  /** x: tangente de la conicidad, y: da sombra (0/1) */
  bsDim: new Uniform(each(() => new Vector4())),
}

/** Guarda el perfil de un disco (medias precisiones, `BLADE_SHADOW_BINS` × 4) en su fila. */
export function setBladeShadowProfile(slot: number, shape: Uint16Array): void {
  ;(map.image.data as Uint16Array).set(shape, slot * BLADE_SHADOW_BINS * 4)
  map.needsUpdate = true
}

/**
 * `bsLight(p, l)`: fracción del sol que llega a p (mundo) a través de los discos; l: hacia el sol
 * (mundo). Las mismas cuentas que el disco que se ve (BladeDisc, FRAG_COVER).
 */
export const BS_GLSL = /* glsl */ `
uniform sampler2D bsMap;
uniform mat4 bsMatrix[${BLADE_SHADOW_SLOTS}];
uniform vec4 bsBlade[${BLADE_SHADOW_SLOTS}];
uniform vec4 bsDim[${BLADE_SHADOW_SLOTS}];

float bsCum(float x, float a, float p) {
  float u = x + 0.5 * a;
  float k = floor(u / p);
  return k * a + min(u - k * p, a);
}

float bsDisc(mat4 m, vec4 blade, vec4 dim, float row, vec3 p, vec3 l) {
  if (dim.y < 0.5) return 1.0;
  vec3 q = (m * vec4(p, 1.0)).xyz;
  // lejos del disco no hay nada que calcular
  if (dot(q, q) > 900.0 * blade.w * blade.w) return 1.0;
  vec3 d = mat3(m) * l;
  if (abs(d.z) < 1e-4) return 1.0;
  // rayo hacia el sol hasta el plano de las palas, y otra vez con la altura que da la conicidad
  vec2 h = q.xy - (q.z / d.z) * d.xy;
  float t = (dim.x * length(h) - q.z) / d.z;
  if (t <= 0.0) return 1.0;
  h = q.xy + t * d.xy;
  float r = length(h);
  if (r >= blade.w || r < 1e-3) return 1.0;
  // el buje y las raíces de las palas están en el propio disco: no se dan sombra a sí mismos
  float gap = abs(dim.x * r - q.z);
  float near = smoothstep(0.1, 0.25, gap);
  if (near <= 0.0) return 1.0;
  vec4 shp = texture2D(bsMap, vec2(r / blade.w, row));
  vec2 er = h / r;
  // silueta de la pala vista desde el sol: la cuerda más el canto que asoma
  float slant = abs(dot(d.xy, vec2(-er.y, er.x))) / abs(d.z);
  float width = sqrt(shp.r * shp.r + shp.b * shp.b * slant * slant);
  float per = blade.z;
  float a = min(width / r, per);
  float th = atan(h.y, h.x) - shp.g;
  float sweep = max(blade.y, 1e-5);
  float x0 = blade.x - th;
  float exact = (bsCum(x0 + sweep, a, per) - bsCum(x0, a, per)) / sweep;
  float cover = mix(exact, a / per, smoothstep(0.5, 1.0, sweep / per));
  return 1.0 - clamp(cover, 0.0, 1.0) * near;
}

float bsLight(vec3 p, vec3 l) {
  return bsDisc(bsMatrix[0], bsBlade[0], bsDim[0], 0.25, p, l) * bsDisc(bsMatrix[1], bsBlade[1], bsDim[1], 0.75, p, l);
}
`
