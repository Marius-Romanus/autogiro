// Los juegos que se publican. Todos salen de este mismo código: cambia el nombre, el icono y las
// familias de aparatos que trae cada uno en el hangar (src/core/edition.ts).
//
// Se elige al compilar con la variable VITE_EDITION (por defecto, autogiro):
//   npm run edition -- planeador dev      servidor de desarrollo de esa edición
//   npm run edition -- planeador build    su versión web
// Una edición con `ready: false` aún no tiene aparatos que volar: se puede abrir en desarrollo, pero
// `vite build` se niega a compilarla.
//
// Solo datos: este archivo lo lee también vite.config.ts.

import type { Edition } from './core/edition.ts'

export const DEFAULT_EDITION = 'autogiro'

export const EDITIONS: Record<string, Edition> = {
  autogiro: {
    id: 'autogiro',
    name: 'Autogiro',
    families: ['gyro'],
    ready: true,
  },
  // Los dos siguientes llevan nombre provisional hasta que se publiquen.
  planeador: {
    id: 'planeador',
    name: 'Planeador',
    title: { es: 'Planeador · Simulador sobre el mundo real', en: 'Planeador · Glider simulator over the real world' },
    families: ['glider'],
    ready: false,
  },
  ultraligero: {
    id: 'ultraligero',
    name: 'Ultraligero',
    title: { es: 'Ultraligero · Simulador sobre el mundo real', en: 'Ultraligero · Ultralight simulator over the real world' },
    families: ['ultralight'],
    ready: false,
  },
}
