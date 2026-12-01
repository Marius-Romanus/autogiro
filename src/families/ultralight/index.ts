// Familia de los ultraligeros (ala fija con motor). Todavía sin aparatos: aquí irá lo que solo es suyo,
// con el mismo reparto que la de los autogiros (src/families/gyro):
//
//   catalog.ts    fichas del menú de cada aparato
//   liveries.ts   colores de catálogo
//   sim/          modelo de vuelo (ala, flaps, mandos de tres ejes o pendulares) y fichas de cada aparato;
//                 motor, combustible, tren y flotadores son los comunes de src/core/sim
//   ai/           piloto simulado del tráfico aéreo
//   school/       ejercicios de la escuela
//   fx/           efectos propios
//
// Modelos 3D: public/models/ultralight/ (miniaturas del menú en thumbs/).

import type { Family } from '../../core/family.ts'

export const ULTRALIGHT: Family = {
  id: 'ultralight',
  name: { es: 'Ultraligeros', en: 'Ultralights' },
  aircraft: [],
  airframe(aircraftId) {
    throw new Error(`Todavía no hay fichas de ultraligeros: ${aircraftId}`)
  },
}
