// Colores de carrocería de los autogiros que se pueden elegir en el menú: los que el fabricante de
// cada aparato ofrece (u ofrecía) de verdad. Un aparato sin lista aquí no tiene selector: los
// históricos (un Cierva es el de su museo), los prototipos únicos y los inventados.
//
// De dónde sale cada lista, y qué fiabilidad tiene, lo dice el comentario de cada una. Los nombres
// son los del fabricante; los tonos, cuando no da código RAL, están tomados de sus propias muestras.
// Cómo se pinta un modelo con ellos: src/core/aircraft/liveries.ts.

import { list, shade, type Livery, type Row } from '../../core/aircraft/liveries.ts'

// ELA Aviación: las muestras «COLOR» de la página de cada modelo (elaaviacion.com, diseño de 2021;
// solo las nombra en inglés). No da códigos RAL: los tonos son los de sus fotos de muestra.
// Un color liso va incluido; metalizado y bicolor eran opción de pago en el folleto del ELA 07.
const ELA_SPORT: Row[] = [
  ['bright-white', 'Blanco brillante', 'Bright White', 0xf0edeb, 'gloss'],
  ['bright-yellow', 'Amarillo brillante', 'Bright Yellow', 0xf5b300, 'gloss'],
  ['bright-red', 'Rojo brillante', 'Bright Red', 0xe30f0c, 'gloss'],
  ['matte-grey', 'Gris mate', 'Matte Grey', 0x6a6d72, 'matte'],
  ['matte-red', 'Rojo mate', 'Matte Red', 0xd81a3a, 'matte'],
  ['metallic-black', 'Negro metalizado', 'Metallic Black', 0x2a2a2c, 'metallic'],
  ['metallic-blue', 'Azul metalizado', 'Metallic Blue', 0x0262c3, 'metallic'],
  ['metallic-green', 'Verde metalizado', 'Metallic Green', 0x67a14e, 'metallic'],
  ['metallic-grey', 'Gris metalizado', 'Metallic Grey', 0xb0aaa4, 'metallic'],
  ['metallic-orange', 'Naranja metalizado', 'Metallic Orange', 0xf07719, 'metallic'],
  ['metallic-red', 'Rojo metalizado', 'Metallic Red', 0xc20812, 'metallic'],
  ['metallic-white', 'Blanco metalizado', 'Metallic White', 0xe8e6e3, 'metallic'],
  ['metallic-yellow', 'Amarillo metalizado', 'Metallic Yellow', 0xf2b62a, 'metallic'],
]
const elaSport = (stockId: string, extra?: (color: number) => Record<string, number>) =>
  list(ELA_SPORT.find((r) => r[0] === stockId)!, ELA_SPORT.filter((r) => r[0] !== stockId), extra)

// AutoGyro: de serie, sin sobreprecio, siempre blanco, rojo y amarillo (folletos de 2023 de MTOsport,
// Calidus y Cavalon: «Traffic White», «Corrida Red», «Racing Yellow»; el blanco es RAL 9016, los otros
// dos no tienen RAL y su tono sale de las fotos de fábrica). Cualquier otro color es un encargo de pago.
const AUTOGYRO: Row[] = [
  ['traffic-white', 'Blanco tráfico', 'Traffic White', 0xf1f0ea, 'gloss'],
  ['corrida-red', 'Rojo Corrida', 'Corrida Red', 0xd0141e, 'gloss'],
  ['racing-yellow', 'Amarillo Racing', 'Racing Yellow', 0xf2bd14, 'gloss'],
]

export const GYRO_LIVERIES: Record<string, Livery[]> = {
  // MT-03: el configurador de fábrica de 2007 («Version 2007»). Tres lisos de serie y dos metalizados
  // de pago (azul agua LC5U, un código de Volkswagen, y plata MB 744). Solo el blanco tiene RAL: el
  // tono de los demás es aproximado, y el del azul agua el que menos seguro. El modelo va en un verde
  // que no es de esa lista (un color especial, de pago).
  mt03: list(
    ['green', 'Verde (de encargo)', 'Green (special order)', 0x138368, 'metallic'],
    [
      ['white', 'Blanco tráfico RAL 9016', 'Traffic White RAL 9016', 0xf1f0ea, 'gloss'],
      ['milano-red', 'Rojo Milano', 'Milano Red', 0xc0102a, 'gloss'],
      ['yellow', 'Amarillo', 'Yellow', 0xf5c400, 'gloss'],
      ['aqua-blue', 'Azul agua metalizado', 'Aqua Blue metallic', 0x1f6680, 'metallic'],
      ['silver', 'Plata metalizado', 'Silver metallic', 0xb8bcbf, 'metallic'],
    ],
  ),
  // el modelo es el amarillo de serie
  calidus: list(AUTOGYRO[2], [AUTOGYRO[0], AUTOGYRO[1]]),
  // el modelo va en un naranja de encargo (no es de la lista de serie)
  cavalon: list(['orange', 'Naranja (de encargo)', 'Orange (special order)', 0xd15e21, 'metallic'], AUTOGYRO),
  // el demostrador de fábrica es el amarillo
  ela07: elaSport('bright-yellow'),
  // el demostrador de fábrica es el naranja; el pliegue del morro lleva el mismo color, más oscuro
  scorpion: elaSport('metallic-orange', (c) => ({ Crease: shade(c, 0.64) })),
  // ELA 10 Eclipse: las ocho muestras de su página (el bronce solo se ofrece en este)
  ela10: list(
    ['metallic-blue', 'Azul metalizado', 'Metallic Blue', 0x216fbf, 'metallic'],
    [
      ['bright-red', 'Rojo brillante', 'Bright Red', 0xe32424, 'gloss'],
      ['matte-grey', 'Gris mate', 'Matte Grey', 0x5a5a5a, 'matte'],
      ['matte-red', 'Rojo mate', 'Matte Red', 0xab3535, 'matte'],
      ['metallic-bronze', 'Bronce metalizado', 'Metallic Bronze', 0xb8785a, 'metallic'],
      ['metallic-green', 'Verde metalizado', 'Metallic Green', 0x73a744, 'metallic'],
      ['metallic-orange', 'Naranja metalizado', 'Metallic Orange', 0xf58a30, 'metallic'],
      ['metallic-yellow', 'Amarillo metalizado', 'Metallic Yellow', 0xe7b85b, 'metallic'],
    ],
  ),
  // DTA J-RO: la tarifa de fábrica (enero de 2016) trae de serie el blanco RAL 9003 y, sin sobreprecio,
  // cualquier RAL liso; el rojo y el azul son los de los aparatos de la propia fábrica en su ficha.
  jro: list(
    ['red', 'Rojo', 'Red', 0xc21c22, 'gloss'],
    [
      ['white', 'Blanco RAL 9003', 'White RAL 9003', 0xf4f4f4, 'gloss'],
      ['blue', 'Azul', 'Blue', 0x1f6fd1, 'gloss'],
    ],
  ),
  // Niki Lightning: se pinta por encargo, sin lista de colores; el marfil es el del otro aparato del
  // folleto de fábrica.
  niki: list(['red', 'Rojo metalizado', 'Metallic Red', 0x942056, 'metallic'], [['ivory', 'Blanco marfil', 'Ivory White', 0xece6d2, 'gloss']]),
}
