// Protocolo del multijugador (compartido por el cliente y el servidor de salas).
//
// Cada cliente simula SU autogiro y difunde su estado ~15 veces por segundo; el
// servidor solo reparte mensajes dentro de cada sala. Las posiciones viajan en
// ECEF (WGS84, metros) porque cada cliente tiene su propio origen local flotante.

export const MP_PATH = '/mp'
export const MAX_PLAYERS = 8
/** sin I, O, 0 ni 1 para que se pueda dictar sin confusiones */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 4
export const NAME_MAX = 20
export const CHAT_MAX = 200

/** Normaliza lo que escribe el usuario: mayúsculas, sin espacios ni guiones. */
export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH)
}

export function isValidCode(code: string): boolean {
  if (code.length !== CODE_LENGTH) return false
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return false
  return true
}

export function cleanName(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, NAME_MAX)
  return s || 'Piloto'
}

export function cleanText(raw: unknown, max = CHAT_MAX): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max)
}

// ---------------------------------------------------------------------------
// Radio de voz (src/core/net/radio/). El audio va en mensajes BINARIOS del mismo WebSocket:
//   cliente → relé:  [BIN_VOICE][cuerpo]
//   relé → cliente:  [BIN_VOICE][id del emisor, u32 big-endian][cuerpo]
// El relé no mira el cuerpo (lo define el cliente: códec, marcas de inicio/fin, número de
// paquete y muestras); solo comprueba su tamaño, el ritmo del emisor y lo reparte a los de
// su sala que tienen la radio encendida. Igual en server/rooms.ts y src-tauri/src/rooms.rs.
// ---------------------------------------------------------------------------

/** bits del campo `radio` del perfil: escucha la radio (solo a esos se les reenvía audio) */
export const RADIO_ON = 1
/** …y sabe descodificar Opus (WebCodecs); si alguien de la sala no, se emite en μ-law */
export const RADIO_OPUS = 2
/** primer byte de un mensaje binario de voz */
export const BIN_VOICE = 1
/** cuerpo de un paquete de voz: mínimo (cabecera del cliente) y máximo en bytes */
export const VOICE_MIN = 4
export const VOICE_MAX = 1024
/** límite por cliente: paquetes/s sostenidos y ráfaga; bytes/s sostenidos y ráfaga (μ-law: 25 paquetes y ~8,1 kB/s) */
export const VOICE_RATE = 30
export const VOICE_BURST = 60
export const VOICE_BYTES = 12000
export const VOICE_BYTES_BURST = 24000

/** Campo `radio` del perfil: un entero 0…3 (lo demás, radio apagada). */
export function radioFlags(raw: unknown): number {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 3 ? raw : 0
}

/** Lo que ven los demás de un piloto. */
export interface PeerInfo {
  id: number
  name: string
  /** id del modelo 3D (src/core/aircraft/catalog.ts) */
  aircraft: string
  passenger: boolean
  /** con flotadores (otro modelo del mismo aparato; no llega de versiones anteriores) */
  floats?: boolean
  /** color de catálogo (id de aircraft/liveries.ts; vacío o ausente = el del modelo; no llega de versiones anteriores) */
  livery?: string
  /** radio de voz: bits RADIO_ON / RADIO_OPUS (no llega de versiones anteriores: apagada) */
  radio?: number
  /** puesto en la sala (0 = anfitrión original): separa los puntos de salida */
  slot: number
}

/** Condiciones comunes de la sala, las fija el anfitrión. */
export interface RoomConditions {
  locationId: string
  customLat: number
  customLon: number
  /** rumbo y nombre de la salida personalizada (mapa del mundo); no llegan de versiones anteriores */
  customHeading?: number
  customName?: string
  hour: number
  dayOfYear: number
  windFrom: number
  windSpeed: number
  turbulence: number
  /** viento del terreno y térmicas (no llega de versiones anteriores: viento uniforme) */
  terrainWind?: boolean
  clouds: string
  /**
   * Aire del día (no llegan de versiones anteriores: atmósfera estándar): ISA o temperatura en el
   * suelo (°C) y QNH (hPa); y lo que trae el tiempo real: punto de rocío (°C), visibilidad (m),
   * precipitación (mm/h), código de tiempo WMO (−1 sin datos) y rachas (nudos).
   */
  isa?: boolean
  oatC?: number
  qnh?: number
  dewPointC?: number
  visibility?: number
  precip?: number
  weatherCode?: number
  windGustKt?: number
  /** fecha simulada del anfitrión (ms UTC) en el momento de enviarla */
  simTime: number
  /** choques entre aparatos */
  collisions: boolean
}

/** Estado de vuelo difundido por cada cliente. */
export interface StateMsg {
  t: 's'
  /** id del emisor (lo pone el servidor) */
  id?: number
  /** reloj del emisor (ms, performance.now) */
  ts: number
  /** contador de apariciones: si cambia, el receptor no interpola desde lo anterior */
  sq: number
  /** 0 cargando · 1 volando · 2 accidentado · 3 en el menú (pausa) */
  st: number
  /** posición del CG en ECEF (m) */
  p: [number, number, number]
  /** orientación cuerpo → ECEF (x, y, z, w) */
  q: [number, number, number, number]
  /** velocidad en ECEF (m/s) */
  v: [number, number, number]
  /** normal del plano de puntas del rotor en ECEF */
  n: [number, number, number]
  /** buje respecto al CG, ejes cuerpo (m) */
  hb: [number, number, number]
  /** rpm de rotor y de motor */
  rr: number
  er: number
  /** cabeza del rotor (cabeceo, alabeo), timón y rueda de morro (rad) */
  hp: number
  hr: number
  rd: number
  ns: number
  /** palanca (cabeceo, alabeo) */
  sp: number
  sr: number
  /** en el suelo */
  g: 0 | 1
  /** altura del CG sobre el suelo del emisor (m): el receptor la aplica sobre SU relieve cerca del suelo */
  ag: number
  /** luces exteriores encendidas (los clientes anteriores no lo mandan: apagadas) */
  li?: 0 | 1
  /** gas 0..1 y freno de ruedas 0..1, para las palancas de cabina (opcionales: clientes anteriores) */
  th?: number
  wb?: number
}

export type ClientMsg =
  | { t: 'create'; name: string; aircraft: string; passenger: boolean; floats?: boolean; livery?: string; radio?: number }
  | { t: 'join'; code: string; name: string; aircraft: string; passenger: boolean; floats?: boolean; livery?: string; radio?: number }
  | { t: 'leave' }
  | { t: 'profile'; name: string; aircraft: string; passenger: boolean; floats?: boolean; livery?: string; radio?: number }
  | { t: 'cond'; c: RoomConditions }
  | { t: 'chat'; text: string }
  | { t: 'ev'; k: 'crash'; text: string }
  | StateMsg

export type ServerMsg =
  | {
      t: 'welcome'
      code: string
      id: number
      hostId: number
      slot: number
      peers: PeerInfo[]
      /** condiciones actuales (null si el anfitrión aún no las ha enviado) */
      c: RoomConditions | null
      /** antigüedad de esas condiciones (ms) para adelantar su reloj */
      age: number
    }
  | { t: 'error'; code: 'noroom' | 'full' | 'badcode' | 'proto'; msg: string }
  | { t: 'join'; peer: PeerInfo }
  | { t: 'leave'; id: number }
  | { t: 'host'; id: number }
  | { t: 'profile'; id: number; name: string; aircraft: string; passenger: boolean; floats?: boolean; livery?: string; radio?: number }
  | { t: 'cond'; c: RoomConditions }
  | { t: 'chat'; id: number; text: string }
  | { t: 'ev'; id: number; k: 'crash'; text: string }
  | (StateMsg & { id: number })
