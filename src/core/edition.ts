// Edición del juego que está en marcha: Autogiro, Planeador, Ultraligero…
//
// Cada edición es el mismo programa con otra portada: su nombre, su icono y las familias de aparatos
// que trae en el hangar. La lista está en src/editions.ts y la elige la compilación (VITE_EDITION);
// src/main.ts la fija al arrancar. Sin edición fijada (bancos de pruebas) se puede volar todo.

import type { FamilyId } from './family.ts'

export interface Edition {
  /** identificador: el de su instalador y su repositorio público */
  id: string
  /** nombre del juego, como sale en la barra de arriba y en la ventana */
  name: string
  /** título de la página en cada idioma (si falta, el de i18n.ts: el de Autogiro) */
  title?: { es: string; en: string }
  /** familias de aparatos que trae para volar; las demás se ven en el tráfico y en multijugador */
  families: FamilyId[]
  /** false: todavía no tiene aparatos que volar; no se compila para publicar */
  ready: boolean
}

let current: Edition | null = null

export function setEdition(e: Edition): void {
  current = e
}

/** La edición en marcha (null en los bancos de pruebas, que no fijan ninguna). */
export function edition(): Edition | null {
  return current
}

/** ¿Se pueden volar en esta edición los aparatos de esa familia? */
export function canFly(family: FamilyId): boolean {
  return current === null || current.families.includes(family)
}
