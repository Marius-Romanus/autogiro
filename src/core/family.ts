// Familias de aparatos: autogiros, planeadores, ultraligeros…
//
// El juego se reparte en tres partes:
//
//  · src/core      lo común a todos los juegos: el mundo, los gráficos, el tiempo y el viento, la red,
//                  el tráfico, los menús, la realidad virtual, la repetición…
//  · src/families  una carpeta por familia de aparatos, con lo que solo es suyo: el modelo de vuelo,
//                  las fichas y los colores de sus aparatos, su piloto simulado (tráfico aéreo), sus
//                  ejercicios de la escuela y sus efectos propios.
//  · src/editions.ts  cada juego que se publica (Autogiro, Planeador…): su nombre y qué familias trae.
//
// Todas las ediciones llevan el código de todas las familias: así un aparato de otra familia se puede
// ver en el tráfico o en una sala multijugador aunque no esté en el hangar de esta edición.
//
// REGLA: src/core no importa nada de src/families. Lo que el núcleo necesita de una familia lo recibe
// por este registro; lo comprueba `npm run check-core` (tools/check-core.mjs), que lleva la lista de las
// excepciones que quedan por quitar.

import { aircraftById, registerAircraft, type AircraftSpec } from './aircraft/catalog.ts'
import { registerLiveries, type Livery } from './aircraft/liveries.ts'
import { getLang } from './i18n.ts'
import type { AirframeBase } from './sim/airframe.ts'

/** Identificador de cada familia: es también el nombre de su carpeta en src/families y en public/models. */
export type FamilyId = 'gyro' | 'glider' | 'ultralight'

/** Lo que una familia aporta al juego. Crece a medida que el núcleo deja de depender del autogiro. */
export interface Family {
  id: FamilyId
  /** nombre de la familia en el hangar */
  name: { es: string; en: string }
  /** sus aparatos (fichas del menú); cada `id` es único entre todas las familias */
  aircraft: AircraftSpec[]
  /** colores de catálogo por aparato (los que no tienen lista no llevan selector) */
  liveries?: Record<string, Livery[]>
  /** ficha de uno de sus aparatos (pesos, motor, tren…), con su juego de flotadores si se pide */
  airframe(aircraftId: string, floats: boolean): AirframeBase
}

const FAMILIES = new Map<FamilyId, Family>()

/** Apunta una familia: sus aparatos pasan al catálogo común y sus colores al selector. */
export function registerFamily(f: Family): void {
  if (FAMILIES.has(f.id)) throw new Error(`Familia repetida: ${f.id}`)
  FAMILIES.set(f.id, f)
  registerAircraft(f.id, f.aircraft)
  if (f.liveries) registerLiveries(f.liveries)
}

/** Las familias registradas, en el orden en que se apuntaron. */
export function families(): Family[] {
  return [...FAMILIES.values()]
}

export function familyById(id: FamilyId): Family | undefined {
  return FAMILIES.get(id)
}

/** Ficha de un aparato del catálogo (la del genérico si el `id` no existe), de la familia que sea. */
export function airframeOf(aircraftId: string, floats = false): AirframeBase {
  const a = aircraftById(aircraftId)
  return FAMILIES.get(a.family)!.airframe(a.id, floats)
}

export function familyName(f: Family): string {
  return getLang() === 'en' ? f.name.en : f.name.es
}
