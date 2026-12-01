// Colores de carrocería que se pueden elegir en el menú. Las listas las trae cada familia de aparatos
// (src/families/<familia>/liveries.ts) y se apuntan aquí al registrarla; un aparato sin lista no tiene
// selector.
//
// El primero de cada lista es el color con el que está hecho el modelo (`stock`): no cambia nada.
// Los demás repintan el material `Paint_White`, que en todos los modelos es el color principal de la
// carrocería (el nombre viene del primer aparato, que era blanco), con el acabado que toque, y los
// materiales de `extra` (piezas que acompañan al color: un pliegue más oscuro, un rótulo que sobre
// ese fondo no se leería).

import { Color, type Mesh, type MeshStandardMaterial, type Object3D } from 'three'
import { getLang } from '../i18n.ts'

export type Finish = 'gloss' | 'metallic' | 'matte'

export interface Livery {
  id: string
  /** nombre en español y en inglés (el del fabricante, si lo publica en ese idioma) */
  es: string
  en: string
  /** color de la carrocería (sRGB) */
  color: number
  finish: Finish
  /** el color con el que está hecho el modelo */
  stock?: boolean
  /** otros materiales del modelo que cambian con este color: nombre → sRGB */
  extra?: Record<string, number>
}

/** material de la carrocería en todos los modelos */
const BODY = 'Paint_White'

/** metalizado y rugosidad de cada acabado (los mismos con los que están hechos los modelos) */
const FINISH: Record<Finish, { metalness: number; roughness: number }> = {
  gloss: { metalness: 0, roughness: 0.16 },
  metallic: { metalness: 0.5, roughness: 0.22 },
  matte: { metalness: 0, roughness: 0.62 },
}

export type Row = [id: string, es: string, en: string, color: number, finish: Finish]

/** Lista de colores de un aparato: el del modelo y los demás. */
export function list(stock: Row, rows: Row[], extra?: (color: number) => Record<string, number>): Livery[] {
  const one = ([id, es, en, color, finish]: Row, isStock: boolean): Livery => ({
    id,
    es,
    en,
    color,
    finish,
    ...(isStock ? { stock: true } : extra ? { extra: extra(color) } : {}),
  })
  return [one(stock, true), ...rows.map((r) => one(r, false))]
}

/** el mismo color, oscurecido (k < 1) */
export function shade(color: number, k: number): number {
  const c = new Color(color).multiplyScalar(k)
  return c.getHex()
}

/** colores por aparato, de todas las familias registradas */
const LIVERIES: Record<string, Livery[]> = {}

/** Apunta los colores de los aparatos de una familia (src/core/family.ts). */
export function registerLiveries(byAircraft: Record<string, Livery[]>): void {
  Object.assign(LIVERIES, byAircraft)
}

/** Colores de un aparato (el primero, el del modelo); vacío si no tiene selector. */
export function liveriesFor(aircraftId: string): Livery[] {
  return LIVERIES[aircraftId] ?? []
}

/** El color elegido para un aparato; null = el del modelo (también si el aparato no tiene ese color). */
export function liveryOf(aircraftId: string, liveryId: string | undefined): Livery | null {
  if (!liveryId) return null
  const l = LIVERIES[aircraftId]?.find((x) => x.id === liveryId)
  return l && !l.stock ? l : null
}

/** Uno de los colores del aparato, siempre el mismo para la misma semilla (tráfico aéreo). */
export function liveryBySeed(aircraftId: string, seed: number): Livery | null {
  const all = LIVERIES[aircraftId]
  if (!all?.length) return null
  const l = all[Math.abs(Math.floor(seed * 7919)) % all.length]
  return l.stock ? null : l
}

export function liveryName(l: Livery): string {
  return getLang() === 'en' ? l.en : l.es
}

interface Base {
  color: Color
  metalness: number
  roughness: number
}

/**
 * Pinta un modelo cargado con un color (null: lo deja como está hecho). Los valores originales de
 * cada material se guardan la primera vez, así que se puede cambiar de color las veces que haga falta.
 */
export function paintLivery(root: Object3D, livery: Livery | null): void {
  const paint: Record<string, number> = livery ? { ...livery.extra, [BODY]: livery.color } : {}
  const seen = new Set<MeshStandardMaterial>()
  root.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
      const mat = x as MeshStandardMaterial
      if (!mat.isMeshStandardMaterial || seen.has(mat)) continue
      seen.add(mat)
      const hex = paint[mat.name]
      let base = mat.userData.liveryBase as Base | undefined
      if (hex === undefined) {
        // sin pintar en este color: como vino en el modelo
        if (base) {
          mat.color.copy(base.color)
          mat.metalness = base.metalness
          mat.roughness = base.roughness
        }
        continue
      }
      if (!base) {
        base = { color: mat.color.clone(), metalness: mat.metalness, roughness: mat.roughness }
        mat.userData.liveryBase = base
      }
      mat.color.setHex(hex)
      if (mat.name === BODY) {
        const f = FINISH[livery!.finish]
        mat.metalness = f.metalness
        mat.roughness = f.roughness
      }
    }
  })
}
