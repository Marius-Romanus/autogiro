// El aire del día: temperatura, presión (QNH) y humedad → densidad, temperatura y punto de rocío a
// cualquier altitud, altitud de densidad y lo que marcan los instrumentos (altímetro calado al QNH,
// variómetro).
//
// Una sola columna de aire anclada en el suelo de la salida (sin cambios de un sitio a otro):
//  - temperatura: la del suelo de la salida y, hacia arriba, el gradiente estándar de 6,5 °C/km hasta
//    los −56,5 °C de la tropopausa (con mucho frío en el suelo se llega antes); por encima, constante;
//  - presión: la del suelo sale del QNH por su propia definición (el altímetro calado al QNH marca la
//    elevación del campo; `altimeterReading`) y, por encima o por debajo, de la ley hidrostática con
//    la temperatura de verdad (p ∝ T^5,2559; en la capa de temperatura constante, exponencial). Con
//    calor la presión cae más despacio al subir y el altímetro marca menos de la altura real («de
//    alto a bajo, cuidado abajo» al revés);
//  - humedad: el vapor de agua pesa menos que el aire (18 g/mol frente a 29), así que el aire húmedo es
//    menos denso: ρ = p/(R·T)·(1 − 0,378·e/p), con e la presión de vapor (la de saturación en el punto
//    de rocío). Un día de 30 °C con 24 °C de rocío, un 1,1 % menos: unos 120 m más de altitud de densidad;
//  - densidad: es lo que leen el rotor, la hélice y la resistencia. El motor no pierde potencia como
//    la densidad: ver `engineAir`.
// Con 15 °C a nivel del mar, QNH 1013,25 y aire seco sale exactamente la atmósfera estándar (ISA, que
// se define seca), y en modo ISA la densidad es la de `isaDensity`, la de siempre, bit a bit.
//
// Lo usa main.ts (`AirModel.fill` rellena el entorno de la física en cada fotograma) y el menú
// (altitud de densidad de la salida en el plan de vuelo).

import { isaDensity } from './atmosphere.ts'

/** Constantes de la atmósfera estándar (las mismas que `isaDensity`). */
export const ISA_T0 = 288.15
export const ISA_P0 = 101325
export const ISA_L = 0.0065
export const AIR_R = 287.05
/** g / (R·L) */
export const ISA_N = 5.2559
/** densidad ISA a nivel del mar (kg/m³) */
export const ISA_RHO0 = ISA_P0 / (AIR_R * ISA_T0)
/** QNH estándar (hPa) */
export const QNH_STD = 1013.25
/** diferencia entre temperatura y punto de rocío del modo ISA (humedad relativa ≈ 50 %) */
export const ISA_DEW_SPREAD = 10
/** el punto de rocío baja ~1,8 °C/km en una capa bien mezclada (base de cúmulos ≈ 125 m por °C de diferencia) */
const DEW_LAPSE = 0.0018
/** tropopausa: la temperatura no baja de aquí */
const T_MIN = 216.65

/** Temperatura ISA (°C) a la altitud h (m). */
export function isaTempC(h: number): number {
  return ISA_T0 - ISA_L * Math.max(-500, Math.min(h, 11000)) - 273.15
}

/** Presión ISA (Pa) a la altitud h (m). */
export function isaPressure(h: number): number {
  return ISA_P0 * Math.pow(1 - (ISA_L * h) / ISA_T0, ISA_N)
}

/** Altitud de densidad (m): la altitud ISA con esa densidad. */
export function densityAltitude(rho: number): number {
  return (ISA_T0 / ISA_L) * (1 - Math.pow(rho / ISA_RHO0, 1 / (ISA_N - 1)))
}

/** Altitud de presión (m): lo que marca un altímetro calado a 1013,25. */
export function pressureAltitude(p: number): number {
  return altimeterReading(p, QNH_STD)
}

/**
 * Lo que marca (m) un altímetro calado a `qnh` (hPa) con presión estática `p` (Pa). El aparato mide la
 * altitud de presión (la de la atmósfera estándar) y la ventanilla le resta la altitud de presión del
 * calaje: h = (T0/L)·[(QNH/P0)^(1/n) − (p/P0)^(1/n)].
 */
export function altimeterReading(p: number, qnh: number): number {
  return (ISA_T0 / ISA_L) * (Math.pow((qnh * 100) / ISA_P0, 1 / ISA_N) - Math.pow(p / ISA_P0, 1 / ISA_N))
}

/**
 * QNH (hPa) a partir de la presión en la estación (hPa) y su elevación (m): el calaje con el que el
 * altímetro marca esa elevación en el suelo (la reducción al nivel del mar con la atmósfera estándar
 * de la OACI; es la inversa de `altimeterReading`).
 */
export function qnhFromStation(pHpa: number, elev: number): number {
  return (ISA_P0 / 100) * Math.pow(Math.pow((pHpa * 100) / ISA_P0, 1 / ISA_N) + (ISA_L * elev) / ISA_T0, ISA_N)
}

/** Presión (Pa) en un campo de elevación `elev` (m) con ese QNH (hPa): la inversa de `qnhFromStation`. */
export function stationPressure(qnh: number, elev: number): number {
  return ISA_P0 * Math.pow(Math.max(1e-3, Math.pow((qnh * 100) / ISA_P0, 1 / ISA_N) - (ISA_L * elev) / ISA_T0), ISA_N)
}

/** Presión de vapor de saturación (Pa) a `tC` °C (Magnus, sobre agua): la del aire, con su punto de rocío. */
export function vaporPressure(tC: number): number {
  return 610.94 * Math.exp((17.625 * tC) / (243.04 + tC))
}

/**
 * Corrección de potencia por la temperatura del aire a igual presión: √(T_ISA/T), con T_ISA la de la
 * atmósfera estándar a esa presión. Es la de las curvas de Lycoming y Continental («1 % por cada 6 °C»)
 * y la de las normas SAE J1349 y DIN 70020: con calor la carga entra menos densa, pero el motor la
 * respira mejor (rendimiento volumétrico ∝ √T), así que pierde la mitad de lo que pierde la densidad:
 * unos −4 % a ISA+25. Vale igual para un turbo, que mantiene la presión de admisión pero no la
 * temperatura. Con la atmósfera estándar o sin temperatura (pruebas sin navegador), exactamente 1.
 */
export function turboTempFactor(oatC: number | undefined, pressure: number | undefined): number {
  if (oatC === undefined || pressure === undefined) return 1
  const r = (ISA_T0 * Math.pow(pressure / ISA_P0, 1 / ISA_N)) / (oatC + 273.15)
  return Math.abs(r - 1) < 1e-9 ? 1 : Math.sqrt(r)
}

/** Gagg y Farrar (1934): fracción de la potencia indicada que se va en rozamiento y bombeo. */
const GAGG_FARRAR = 0.117

/** Aire que respira el motor: factores del par respecto al de nivel del mar en atmósfera estándar. */
export interface EngineAir {
  /** motor atmosférico a pleno gas (y un turbo con el gas cerrado, que no sopla) */
  aspirated: number
  /** turbo a pleno gas: 1 hasta su altitud crítica */
  boosted: number
}

/**
 * Lo que le hace el aire del día al motor (no es lo mismo que le hace al rotor):
 *  - altura: un atmosférico pierde potencia algo más deprisa que la densidad, porque el rozamiento
 *    interno no baja con ella (Gagg y Farrar, 1934: P/P0 = (σ − 0,117)/0,883, con σ la densidad de la
 *    atmósfera estándar a esa altitud de presión; unos −3 % por cada 1000 ft, la regla de siempre);
 *  - temperatura: a igual presión, √(T_ISA/T) (`turboTempFactor`), no la densidad entera;
 *  - humedad: el vapor ocupa el sitio del oxígeno: (p − e)/p (la presión de aire seco de la SAE J1349);
 *    un día de 30 °C con 24 °C de rocío, −3 %;
 *  - turbo: mantiene la presión de admisión hasta su altitud crítica (densidad `rhoCrit`) y por encima
 *    cae con la densidad; por debajo solo nota la temperatura y la humedad.
 * Sin presión ni temperatura (pruebas sin navegador) se supone la atmósfera estándar con esa densidad.
 */
export function engineAir(env: AirEnv, rhoCrit: number, out: EngineAir): EngineAir {
  const p = env.pressure
  const sigma = p === undefined ? env.rho / ISA_RHO0 : Math.pow(p / ISA_P0, 1 - 1 / ISA_N)
  const temp = turboTempFactor(env.oatC, p)
  const dry = env.dryAir ?? 1
  out.aspirated = Math.max(0, (sigma - GAGG_FARRAR) / (1 - GAGG_FARRAR)) * temp * dry
  out.boosted = Math.min(temp, env.rho / rhoCrit) * dry
  return out
}

/** Humedad relativa (0..1) con temperatura y punto de rocío en °C (Magnus, sobre agua). */
export function relHumidity(tC: number, dewC: number): number {
  const es = (x: number) => Math.exp((17.625 * x) / (243.04 + x))
  return Math.min(1, es(Math.min(dewC, tC)) / es(tC))
}

/** Lo que el menú y la sala cuentan del aire (ajustes del jugador). */
export interface AirSettings {
  /** atmósfera estándar: 15 °C y 1013,25 hPa a nivel del mar */
  isa: boolean
  /** temperatura en el suelo de la salida (°C) */
  oatC: number
  /** QNH (hPa) */
  qnh: number
  /** punto de rocío en el suelo de la salida (°C) */
  dewPointC: number
}

/** Campos del entorno de la física que rellena `AirModel.fill` (ver `Environment` en autogyro.ts). */
export interface AirEnv {
  rho: number
  oatC?: number
  dewPointC?: number
  pressure?: number
  /** fracción de aire seco, (p − e)/p: lo que respira el motor; 1 en la atmósfera estándar */
  dryAir?: number
}

/** El aire del día: una columna anclada en el suelo de la salida. */
export class AirModel {
  isa = true
  /** temperatura (°C) y punto de rocío en el suelo de la salida */
  tempC = 15
  dewC = 15 - ISA_DEW_SPREAD
  qnh = QNH_STD
  /** altitud (m sobre el nivel del mar) del suelo de la salida */
  private elevM = 0

  set(s: AirSettings): void {
    this.isa = s.isa
    this.tempC = s.oatC
    this.qnh = s.qnh
    this.dewC = Math.min(s.dewPointC, s.oatC)
  }

  /** Suelo de la salida (m sobre el nivel del mar): ahí está la temperatura del menú. */
  get elev(): number {
    return this.elevM
  }
  set elev(h: number) {
    this.elevM = Number.isFinite(h) ? h : 0
  }

  /** temperatura en el suelo de la salida (°C) */
  groundTempC(): number {
    return this.isa ? isaTempC(this.elevM) : this.tempC
  }

  groundDewC(): number {
    return this.isa ? isaTempC(this.elevM) - ISA_DEW_SPREAD : this.dewC
  }

  /** Temperatura (K) a la altitud h (m). */
  tempK(h: number): number {
    if (this.isa) return isaTempC(h) + 273.15
    const tg = this.tempC + 273.15
    return Math.max(Math.min(T_MIN, tg), tg - ISA_L * (h - this.elevM))
  }

  /** Presión estática (Pa) a la altitud h (m). */
  pressure(h: number): number {
    if (this.isa) return isaPressure(h)
    const tg = this.tempC + 273.15
    const pg = stationPressure(this.qnh, this.elevM)
    const t = tg - ISA_L * (h - this.elevM)
    const tMin = Math.min(T_MIN, tg)
    if (t >= tMin) return pg * Math.pow(t / tg, ISA_N)
    // por encima de donde la temperatura deja de bajar: capa isoterma, la presión sigue cayendo (g/R = n·L)
    const hTop = this.elevM + (tg - tMin) / ISA_L
    return pg * Math.pow(tMin / tg, ISA_N) * Math.exp((-ISA_N * ISA_L * (h - hTop)) / tMin)
  }

  /** Fracción de aire seco (p − e)/p a la altitud h: 1 en la atmósfera estándar, que es seca. */
  dryAir(h: number): number {
    if (this.isa) return 1
    return Math.max(0.5, 1 - vaporPressure(this.dewPointC(h)) / this.pressure(h))
  }

  /** Densidad (kg/m³) a la altitud h (m): la del aire húmedo del día. */
  density(h: number): number {
    if (this.isa) return isaDensity(h)
    const p = this.pressure(h)
    // (el vapor pesa 0,622 veces lo que el aire seco: 1 − 0,378·e/p)
    return (p / (AIR_R * this.tempK(h))) * (1 - (0.378 * vaporPressure(this.dewPointC(h))) / p)
  }

  /** Punto de rocío (°C) a la altitud h (m): nunca por encima de la temperatura. */
  dewPointC(h: number): number {
    return Math.min(this.tempK(h) - 273.15, this.groundDewC() - DEW_LAPSE * (h - this.elevM))
  }

  /** Rellena el entorno de la física a la altitud h (m sobre el nivel del mar). */
  fill(env: AirEnv, h: number): void {
    env.rho = this.density(h)
    env.oatC = this.tempK(h) - 273.15
    env.dewPointC = this.dewPointC(h)
    env.pressure = this.pressure(h)
    env.dryAir = this.dryAir(h)
  }

  /** Lo que marca (m) el altímetro calado al QNH del día a la altitud h. */
  altimeter(h: number): number {
    return this.isa ? h : altimeterReading(this.pressure(h), this.qnh)
  }

  /**
   * Variómetro: mide cómo cambia la presión, así que marca la velocidad vertical «de altímetro»:
   * la verdadera × T_ISA(a esa presión) / T real (con calor marca algo menos de lo que se sube).
   */
  vsiFactor(h: number): number {
    if (this.isa) return 1
    return (ISA_T0 * Math.pow(this.pressure(h) / ISA_P0, 1 / ISA_N)) / this.tempK(h)
  }

  /** Altitud de densidad (m) a la altitud h. */
  densityAltitude(h: number): number {
    return densityAltitude(this.density(h))
  }
}
