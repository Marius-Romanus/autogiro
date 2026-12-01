// Contrato de vuelo común: lo que el núcleo da a cualquier aparato para volar (el aire y el suelo)
// y lo que lee de él (dónde está, cómo va, su motor, si se ha accidentado).
//
// Cada familia tiene su modelo de vuelo (el del autogiro: src/families/gyro/sim/autogyro.ts) y este
// lo cumple. El núcleo recibe un `FlightModel`, nunca el de una familia concreta.
//
// Marco del mundo: X este, Y arriba, Z sur (plano tangente local).
// Marco del cuerpo: x adelante, y arriba, z derecha; origen en el CG.

import type { Quaternion, Vector3 } from 'three'
import type { AirframeBase } from './airframe.ts'
import type { Hydro } from './hydro.ts'
import type { Powerplant } from './powerplant.ts'

export interface GroundProvider {
  /** altura del terreno (Y del mundo) bajo (x, z) y su normal */
  heightAt(x: number, z: number, outNormal: Vector3): number
  /**
   * Profundidad del agua bajo (x, z) (m); 0 o falta: tierra. Donde hay agua, `heightAt` es su
   * superficie y el fondo queda esa profundidad más abajo (sim/hydro.ts).
   */
  waterDepth?(x: number, z: number): number
}

export interface Environment {
  /** densidad del aire a la altura del aparato (kg/m³): la que sale de la temperatura y el QNH del día */
  rho: number
  /**
   * Temperatura del aire (°C), punto de rocío (°C) y presión estática (Pa) a la altura del aparato
   * (`AirModel.fill` en sim/airMass.ts, desde main.ts). Las pruebas sin navegador no los ponen:
   * si faltan, ISA a la altitud que toque.
   */
  oatC?: number
  dewPointC?: number
  pressure?: number
  /** fracción de aire seco (p − e)/p que respira el motor; si falta, aire seco */
  dryAir?: number
  /**
   * Agarre de las ruedas respecto al asfalto seco: multiplica el μ de frenada y el lateral
   * (`SURFACE_GRIP` en sim/weather.ts: mojado ≈ 0,66, nieve ≈ 0,38). Si falta, seco.
   */
  grip?: number
  /** viento en la posición del aparato (mundo) */
  wind: Vector3
  ground: GroundProvider
}

export type CrashCause = 'gear' | 'nose' | 'tail' | 'structure' | 'rotor' | 'prop' | 'flapping' | 'rpm' | 'obstacle' | 'water'

export interface CrashInfo {
  title: string
  detail: string
  /** qué falló (para empezar la simulación del accidente con esa pieza rota) */
  cause?: CrashCause
  /** nombre del punto de contacto que falló */
  part?: string
}

/** Lo que el núcleo lee (y, en lo del motor, gobierna) de un aparato en vuelo, sea de la familia que sea. */
export interface FlightModel {
  /** CG en el mundo */
  readonly pos: Vector3
  /** velocidad (mundo, m/s) */
  readonly vel: Vector3
  /** cuerpo → mundo */
  readonly quat: Quaternion
  /** velocidad angular (cuerpo, rad/s) */
  readonly omega: Vector3
  /** su ficha */
  af: AirframeBase
  /** masa total ahora (kg) */
  mass: number
  /** desplazamiento del CG por la carga (ejes cuerpo, m) */
  readonly cgOff: Vector3

  /** altura sobre el suelo (m) y si apoya en él o flota en el agua */
  agl: number
  onGround: boolean
  onWater: boolean
  /** velocidades (m/s): indicada, verdadera, vertical y respecto al suelo; factor de carga (g) */
  ias: number
  tas: number
  vs: number
  groundSpeed: number
  gLoad: number
  /** velocidad de rodadura en suelo (m/s), para el sonido */
  wheelRolling: number
  /** fuerza máxima de impacto en el último paso */
  hardness: number

  /** motor: en marcha, potencia que da ahora (W), vueltas y potencia máxima (W) */
  engineOn: boolean
  enginePower: number
  engineRpm: number
  maxPower: number
  /** combustible, temperaturas y fallos del motor */
  readonly pp: Powerplant
  /** flotación en el agua */
  readonly hydro: Hydro

  /** timón y rueda de morro (rad) y tren (1 abajo … 0 recogido) */
  rudder: number
  noseSteer: number
  gearPos: number

  /** accidente (null mientras vuela) y avisos al piloto */
  crash: CrashInfo | null
  warnings: string[]

  /** actitud y altura del CG con el aparato parado sobre su tren */
  restAttitude(): { pitch: number; height: number }
  /** fija el combustible a bordo (kg) */
  setFuel(kg: number): void
}
