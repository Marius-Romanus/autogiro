// Ficha de un aparato: lo que el núcleo necesita saber de cualquiera, sea de la familia que sea.
//
// Cada familia amplía esta ficha con lo suyo (la de los autogiros, con el rotor, la cabeza y la cola:
// src/families/gyro/sim/airframes.ts) y la entrega al núcleo por el registro de familias
// (`airframeOf` en src/core/family.ts).
//
// Coordenadas respecto al origen del modelo 3D (x adelante, y arriba, z derecha), las mismas que usa
// el GLB.

import type { Vector3 } from 'three'
import type { EngineSpec } from './engines.ts'
import type { FloatSpec, HullElement } from './hydro.ts'
import type { WreckZones } from './wreck/parts.ts'

/** masa del piloto y del pasajero, equipados (kg) */
export const PILOT_MASS = 85
export const PASSENGER_MASS = 83

export interface CrashPoint {
  /** nombre de la pieza (se muestra en el parte de accidente) */
  name: string
  p: Vector3
}

export interface AirframeBase {
  id: string
  /** centro de gravedad */
  cg: Vector3
  /** buje del rotor, en los aparatos que lo tienen */
  hub?: Vector3
  prop: Vector3
  propRadius: number
  /** palas de la hélice (3) y sentido de giro visto desde atrás (1 horario, −1 antihorario) */
  propBlades?: number
  propSpin?: 1 | -1
  /**
   * Puntos de contacto de las ruedas con el suelo (en los triciclo, y = −1.05). Un
   * aparato lleva rueda de morro (triciclo) o rueda de cola (el Cierva C.30A).
   */
  noseWheel?: Vector3
  tailWheel?: Vector3
  mainL: Vector3
  mainR: Vector3
  /** punto más bajo de la cola (patín; en los de rueda de cola, lo que toca si se aplasta) */
  tail: Vector3
  /** rueda de cola: grados de giro con los pedales a fondo (0 = loca) */
  tailWheelSteer?: number
  /** radio de las ruedas principales (para que giren a la velocidad del suelo) */
  wheelRadius?: number
  /** centro aerodinámico (25 % de la cuerda media) y superficie en planta del estabilizador */
  stab: Vector3
  stabArea: number
  /** centro aerodinámico y superficie vertical total (derivas + timón) */
  fin: Vector3
  finArea: number
  /**
   * masa en vacío (kg, con aceite y refrigerante) y combustible de referencia (kg): el que llevan los
   * bancos de pruebas y con el que vale el CG de la ficha. En el juego se sale con el del menú;
   * capacidad, consumo y dónde va el depósito: sim/fuel.ts
   */
  emptyMass: number
  fuelMass: number
  /** masa máxima al despegue (kg) */
  mtow: number
  engine: EngineSpec
  /** puntos de la célula que no deben tocar el suelo */
  crashPoints: CrashPoint[]
  /** zonas del modelo 3D para el despiece de los accidentes (si no, las del genérico) */
  wreck?: WreckZones
  /** plazas (2 si falta): un monoplaza no admite pasajero */
  seats?: number
  /**
   * Asientos lado a lado: posición lateral del piloto y del acompañante (m, + a la derecha). El
   * peso de cada uno desplaza el centro de gravedad hacia su lado: volando solo, el aparato
   * cuelga algo ladeado y pide palanca (o compensador) al lado contrario.
   */
  seatZ?: { pilot: number; passenger: number }
  /** escala del velocímetro (km/h) si el aparato pasa de la normal (0-200: arco verde 45-150, amarillo hasta 180) */
  asi?: AsiSpec
  /**
   * Equipo de fumigación (Gyro Tractor): tolva y barras. Las boquillas son los nodos `spray_NN` del
   * modelo; la tecla U abre y cierra el paso y el producto que sale aligera el aparato.
   */
  sprayer?: SprayerSpec
  /**
   * Flotadores (hidros): cascos estancos que flotan, planean a velocidad y llevan timón de agua
   * en la popa (sim/hydro.ts). Sin ellos, en el agua solo flotan un rato la góndola y los neumáticos.
   */
  floats?: FloatSpec[]
  /** casco para el agua hecho a mano (si falta, `hullFor` lo saca de los puntos de la célula) */
  hull?: HullElement[]
  /**
   * Hidro sin ruedas: los apoyos de la ficha (`mainL`, `mainR`, `noseWheel`) son las quillas de
   * los flotadores. En tierra no ruedan: patinan (y en el agua ni tocan el fondo).
   */
  keelGear?: boolean
  /** más quillas (proas y popas de los flotadores) que apoyan si el tren no lo hace */
  keels?: Vector3[]
  /**
   * Tren anfibio (flotadores con ruedas): los apoyos de la ficha son las ruedas bajadas;
   * al recogerlas suben `retract` metros dentro del flotador. `wheels`: apoyo de cada rueda (para el
   * agua, si se amariza con ellas fuera) y su radio.
   */
  amphib?: { retract: number; wheels: Vector3[]; radius: number; noses?: Vector3[] }
  /**
   * Tren retráctil (Sigilo): la tecla del tren (T) lo sube o lo baja en `time` s. Recogido, las ruedas no
   * tocan (se toma sobre la panza: sus puntos de choque) y la célula pierde `dragSave` m² de resistencia.
   * `parts`: nodos del modelo que giran al recogerlo (patas con su rueda, compuertas): eje en ejes del
   * modelo (x adelante, y arriba, z derecha) y grados de abajo/abierto a recogido/cerrado; `late` = la
   * compuerta se cierra al final, cuando la pata ya está dentro (y se abre la primera al bajarlo).
   */
  retractGear?: RetractGearSpec
}

export interface RetractGearSpec {
  time: number
  lift: number
  dragSave: number
  parts: { node: string; axis: [number, number, number]; angle: number; late?: boolean }[]
}

/** Escala del velocímetro: fondo, marca grande cada `step` y pequeña cada `minor`, arcos de color (km/h). */
export interface AsiSpec {
  max: number
  step: number
  minor: number
  green: [number, number]
  yellow: [number, number]
  red: number
}

export interface SprayerSpec {
  /** capacidad de la tolva (l) y lo que se carga al salir (l: hasta el peso máximo) */
  hopper: number
  load: number
  /** densidad del caldo (kg/l) */
  density: number
  /** dosis (l/ha) y anchura de pasada (m): el caudal sigue a la velocidad respecto al suelo */
  rate: number
  swath: number
}
