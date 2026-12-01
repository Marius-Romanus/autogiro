// Familia de los autogiros.
//
//   catalog.ts    fichas del menú de cada aparato
//   liveries.ts   colores de catálogo de cada fabricante
//   sim/          modelo de vuelo: rotor, célula y fichas de cada aparato (airframes.ts), compuesto de
//                 rotor frenado, juegos de flotadores, datos de planeo y ayuda de teclado
//   ai/           piloto simulado del tráfico aéreo y los aparatos que sabe llevar
//   school/       ejercicios de la escuela
//   fx/           efectos propios (fumigación del Gyro Tractor)
//
// Modelos 3D: public/models/gyro/ (miniaturas del menú en thumbs/). Fuentes de Blender: blender/.

import type { Family } from '../../core/family.ts'
import { GYRO_AIRCRAFT } from './catalog.ts'
import { GYRO_LIVERIES } from './liveries.ts'
import { airframeById } from './sim/airframes.ts'

export const GYRO: Family = {
  id: 'gyro',
  name: { es: 'Autogiros', en: 'Gyroplanes' },
  aircraft: GYRO_AIRCRAFT,
  liveries: GYRO_LIVERIES,
  airframe: airframeById,
}
