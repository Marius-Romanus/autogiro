// Familias de aparatos que lleva el juego (ver src/core/family.ts). Importar este archivo las registra:
// lo hace src/main.ts antes de nada, y cualquier otra entrada que use el catálogo (tools/panel-lab).
//
// Para añadir una familia: su carpeta aquí, su identificador en `FamilyId` (src/core/family.ts), sus
// modelos en public/models/<familia>/ y una línea en esta lista.

import { registerFamily } from '../core/family.ts'
import { GLIDER } from './glider/index.ts'
import { GYRO } from './gyro/index.ts'
import { ULTRALIGHT } from './ultralight/index.ts'

for (const f of [GYRO, GLIDER, ULTRALIGHT]) registerFamily(f)
