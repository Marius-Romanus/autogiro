// Catálogo común de aparatos (modelos 3D): los que se pueden elegir en el menú y los que se ven volar
// a otros (multijugador, tráfico aéreo).
//
// Las fichas las trae cada familia de aparatos (src/families/<familia>/catalog.ts) y se apuntan aquí al
// registrarla (src/core/family.ts). El `id` de un aparato es único entre todas las familias: es lo que
// viaja por la red y lo que se guarda en los ajustes.

import { canFly } from '../edition.ts'
import type { FamilyId } from '../family.ts'
import { addStrings, has, t } from '../i18n.ts'

/** Ficha de un aparato tal como la escribe su familia. */
export interface AircraftSpec {
  id: string
  /** nombre en el menú */
  name: string
  /** ruta del GLB relativa a public/ (models/<familia>/<archivo>.glb) */
  url: string
  /** año del primer vuelo o de su presentación (los inventados, el de su ficción, siempre futuro): el menú
   *  los ordena del más antiguo al más nuevo, así que los inventados quedan los últimos */
  year: number
  /** el mismo aparato con su juego de flotadores (menú «Con flotadores») */
  floatsUrl?: string
  /** línea de detalle bajo el selector */
  note: string
  /** etiqueta, descripción corta y fabricante de su tarjeta del menú (menu/menuUi.ts) */
  tag?: string
  short?: string
  maker?: string
  /** lo mismo en inglés (los aparatos anteriores lo llevan en i18n.ts) */
  en?: { name: string; note: string; tag: string; short: string; maker: string }
}

/** Un aparato del catálogo, con la familia a la que pertenece. */
export interface AircraftModel extends AircraftSpec {
  family: FamilyId
}

/** Todos los de las familias registradas, del más antiguo al más nuevo (`year`; a igual año, en el orden de su lista). */
export const AIRCRAFT: AircraftModel[] = []

/** Apunta los aparatos de una familia (lo llama `registerFamily`). */
export function registerAircraft(family: FamilyId, list: AircraftSpec[]): void {
  for (const spec of list) {
    if (AIRCRAFT.some((a) => a.id === spec.id)) throw new Error(`Aparato repetido en el catálogo: ${spec.id}`)
    const a: AircraftModel = { ...spec, family }
    AIRCRAFT.push(a)
    // textos de las tarjetas de los aparatos que los llevan en su ficha
    const es: Record<string, string> = {}
    if (a.tag) es[`ac.${a.id}.tag`] = a.tag
    if (a.short) es[`ac.${a.id}.short`] = a.short
    if (a.maker) es[`ac.${a.id}.maker`] = a.maker
    addStrings('es', es)
    if (a.en)
      addStrings('en', {
        [`ac.${a.id}`]: a.en.name,
        [`ac.${a.id}.note`]: a.en.note,
        [`ac.${a.id}.tag`]: a.en.tag,
        [`ac.${a.id}.short`]: a.en.short,
        [`ac.${a.id}.maker`]: a.en.maker,
      })
  }
  AIRCRAFT.sort((a, b) => a.year - b.year)
}

/** Los que se pueden volar en esta edición del juego (src/core/edition.ts): los del hangar del menú. */
export function hangar(): AircraftModel[] {
  return AIRCRAFT.filter((a) => canFly(a.family))
}

/** Nombre y nota en el idioma de la interfaz (los de AIRCRAFT están en español). */
export function aircraftName(a: AircraftModel): string {
  return has(`ac.${a.id}`) ? t(`ac.${a.id}`) : a.name
}
export function aircraftNote(a: AircraftModel): string {
  return has(`ac.${a.id}.note`) ? t(`ac.${a.id}.note`) : a.note
}

/** GLB que se ve: con flotadores, el del juego si el aparato lo tiene. */
export function aircraftUrl(a: AircraftModel, floats: boolean): string {
  return floats && a.floatsUrl ? a.floatsUrl : a.url
}

/** Miniatura de su tarjeta del menú, relativa a public/ (models/<familia>/thumbs/<id>.jpg). */
export function aircraftThumb(a: AircraftModel): string {
  return `models/${a.family}/thumbs/${a.id}.jpg`
}

export function aircraftById(id: string): AircraftModel {
  return AIRCRAFT.find((a) => a.id === id) ?? AIRCRAFT.find((a) => a.id === 'generic')!
}
