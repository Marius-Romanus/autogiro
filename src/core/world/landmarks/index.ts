// Monumentos modelados aparte (cada uno en su archivo, con kit.ts). Landmarks.ts los construye
// cuando el aparato se acerca y quita los edificios de OSM que los representaban.

import type { LandmarkDef } from './kit.ts'
import { SEGOVIA_AQUEDUCT } from './segoviaAqueduct.ts'
import { ALCAZAR_SEGOVIA } from './alcazarSegovia.ts'
import { GIRALDA } from './giralda.ts'
import { CRIPTANA_WINDMILLS } from './criptanaWindmills.ts'
import { PENAFIEL_CASTLE } from './penafielCastle.ts'
import { CRISTO_REDENTOR, CRISTO_OTERO } from './christStatues.ts'
import { RONDA_BRIDGE } from './rondaBridge.ts'
import { PISA_TOWER } from './pisaTower.ts'
import { STATUE_OF_LIBERTY } from './statueOfLiberty.ts'
import { TOKYO_TOWER } from './tokyoTower.ts'
import { SAINT_BASIL } from './saintBasil.ts'
import { MONT_SAINT_MICHEL } from './montSaintMichel.ts'
import { ACROPOLIS } from './acropolis.ts'
import { SYDNEY_OPERA } from './sydneyOpera.ts'
import { RAPA_NUI_TONGARIKI } from './rapaNui.ts'
import { MIYAJIMA_TORII } from './miyajimaTorii.ts'
import { EL_CASTILLO, PYRAMID_OF_THE_SUN, PYRAMID_OF_THE_MOON } from './mesoPyramids.ts'
import { TOLEDO_CATHEDRAL } from './toledoCathedral.ts'
import { ALHAMBRA } from './alhambra.ts'
import { KHUFU_PYRAMID, KHAFRE_PYRAMID, MENKAURE_PYRAMID, GREAT_SPHINX } from './giza.ts'
import { NEUSCHWANSTEIN } from './neuschwanstein.ts'
import { PALMA_CATHEDRAL } from './palmaCathedral.ts'
import { CADIZ_CATHEDRAL } from './cadizCathedral.ts'
import { EDINBURGH_CASTLE } from './edinburghCastle.ts'
import { CARCASSONNE } from './carcassonne.ts'
import { JAEN_CATHEDRAL } from './jaenCathedral.ts'
import { PALENCIA_CATHEDRAL } from './palenciaCathedral.ts'
import { SHEIKH_ZAYED_MOSQUE } from './sheikhZayedMosque.ts'
import { VALENCIA_CAC } from './valenciaCAC.ts'
import { METEORA } from './meteora.ts'

export const LANDMARK_DEFS: LandmarkDef[] = [
  SEGOVIA_AQUEDUCT,
  ALCAZAR_SEGOVIA,
  GIRALDA,
  CRIPTANA_WINDMILLS,
  PENAFIEL_CASTLE,
  CRISTO_REDENTOR,
  CRISTO_OTERO,
  RONDA_BRIDGE,
  PISA_TOWER,
  STATUE_OF_LIBERTY,
  TOKYO_TOWER,
  SAINT_BASIL,
  MONT_SAINT_MICHEL,
  ACROPOLIS,
  SYDNEY_OPERA,
  RAPA_NUI_TONGARIKI,
  MIYAJIMA_TORII,
  EL_CASTILLO, PYRAMID_OF_THE_SUN, PYRAMID_OF_THE_MOON,
  TOLEDO_CATHEDRAL,
  ALHAMBRA,
  KHUFU_PYRAMID, KHAFRE_PYRAMID, MENKAURE_PYRAMID, GREAT_SPHINX,
  NEUSCHWANSTEIN,
  PALMA_CATHEDRAL,
  CADIZ_CATHEDRAL,
  EDINBURGH_CASTLE,
  CARCASSONNE,
  JAEN_CATHEDRAL,
  PALENCIA_CATHEDRAL,
  SHEIKH_ZAYED_MOSQUE,
  VALENCIA_CAC,
  METEORA,
]
