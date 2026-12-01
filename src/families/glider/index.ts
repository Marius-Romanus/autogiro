// Familia de los planeadores (veleros). Todavía sin aparatos: aquí irá lo que solo es suyo, con el
// mismo reparto que la de los autogiros (src/families/gyro):
//
//   catalog.ts    fichas del menú de cada aparato
//   liveries.ts   colores de catálogo
//   sim/          modelo de vuelo (ala, aerofrenos, lastre de agua) y fichas de cada aparato
//   ai/           piloto simulado del tráfico aéreo
//   school/       ejercicios de la escuela (térmicas, ladera, circuito sin motor)
//   fx/           efectos propios: estelas de colores que enseñan las térmicas y la ladera a los
//                 principiantes (el campo de viento ya existe: src/core/sim/wind), torno y remolque
//
// Modelos 3D: public/models/glider/ (miniaturas del menú en thumbs/).

import type { Family } from '../../core/family.ts'

export const GLIDER: Family = {
  id: 'glider',
  name: { es: 'Planeadores', en: 'Gliders' },
  aircraft: [],
  airframe(aircraftId) {
    throw new Error(`Todavía no hay fichas de planeadores: ${aircraftId}`)
  },
}
