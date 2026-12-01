// Comprueba la regla del reparto en núcleo y familias (src/core/family.ts):
//
//   · src/core no importa nada de src/families (ni de src/editions.ts, ni de src/main.ts);
//   · una familia no importa nada de otra familia.
//
//   node tools/check-core.mjs        (también dentro de `npm run typecheck` y `npm run build`)
//   node tools/check-core.mjs -v     lista además qué toma cada excepción
//
// PENDIENTES es lo que queda por desenganchar del autogiro: cada entrada es un archivo del núcleo y los
// archivos de la familia que todavía importa. Sale con error si aparece un import nuevo que no esté en
// la lista, y también si una entrada de la lista ya no hace falta (hay que borrarla: la lista solo mengua).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, posix, relative, resolve } from 'node:path'

const G = 'src/families/gyro'
const PENDIENTES = {
  // --- modelo de vuelo: el núcleo todavía recibe un `Autogyro` (hará falta un contrato de aparato común) ---
  'src/core/airtraffic/AirTraffic.ts': [`${G}/sim/autogyro.ts`, `${G}/sim/airframes.ts`, `${G}/ai/fleet.ts`, `${G}/ai/pilot.ts`],
  'src/core/airtraffic/sim.ts': [`${G}/sim/airframes.ts`, `${G}/ai/pilot.ts`],
  'src/core/camera/CameraRig.ts': [`${G}/sim/autogyro.ts`],
  'src/core/crash/CrashSystem.ts': [`${G}/sim/autogyro.ts`, `${G}/sim/airframes.ts`],
  'src/core/crash/wireStrike.ts': [`${G}/sim/autogyro.ts`],
  'src/core/fx/WaterFx.ts': [`${G}/sim/autogyro.ts`],
  'src/core/hud/engineUi.ts': [`${G}/sim/autogyro.ts`, `${G}/sim/glideData.ts`],
  'src/core/input/Input.ts': [`${G}/sim/autogyro.ts`, `${G}/sim/assist.ts`],
  'src/core/menu/controlsMenu.ts': [`${G}/sim/autogyro.ts`],
  'src/core/net/Multiplayer.ts': [`${G}/sim/autogyro.ts`, `${G}/sim/airframes.ts`],
  'src/core/replay/Replay.ts': [`${G}/sim/autogyro.ts`],
  'src/core/school/LandingRecorder.ts': [`${G}/sim/autogyro.ts`, `${G}/sim/glideData.ts`],
  'src/core/school/School.ts': [`${G}/sim/autogyro.ts`, `${G}/school/exercises.ts`],
  'src/core/school/schoolMenu.ts': [`${G}/school/exercises.ts`],
  'src/core/sim/hydro.ts': [`${G}/sim/airframes.ts`, `${G}/sim/autogyro.ts`],
  'src/core/sim/powerplant.ts': [`${G}/sim/airframes.ts`, `${G}/sim/autogyro.ts`],
  // --- ficha del aparato: el núcleo lee campos de la ficha del autogiro (hará falta una ficha base común) ---
  'src/core/aircraft/AircraftView.ts': [`${G}/sim/autogyro.ts`, `${G}/sim/airframes.ts`],
  'src/core/aircraft/Cockpit.ts': [`${G}/sim/autogyro.ts`],
  'src/core/aircraft/WreckModel.ts': [`${G}/sim/autogyro.ts`],
  'src/core/aircraft/panel/instruments.ts': [`${G}/sim/airframes.ts`],
  'src/core/hud/Hud.ts': [`${G}/sim/airframes.ts`],
  'src/core/menu/fuelMenu.ts': [`${G}/sim/airframes.ts`],
  'src/core/menu/menuUi.ts': [`${G}/sim/airframes.ts`, `${G}/sim/floatKit.ts`],
  'src/core/net/RemoteAircraft.ts': [`${G}/sim/airframes.ts`],
  'src/core/sim/fuel.ts': [`${G}/sim/airframes.ts`],
  'src/core/sim/wreck/Wreck.ts': [`${G}/sim/autogyro.ts`],
  'src/core/sim/wreck/parts.ts': [`${G}/sim/autogyro.ts`],
  'src/core/sim/wreck/shapes.ts': [`${G}/sim/autogyro.ts`],
}

const root = process.cwd()
const norm = (p) => p.split('\\').join('/')
const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
const files = walk('src')
  .filter((f) => /\.(ts|mts)$/.test(f))
  .map(norm)
const SPEC = /(?:import|export)\s+(?:type\s+)?(?:[^'"`;]*?from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g

/** Imports relativos de un archivo, ya resueltos (rutas desde la raíz). */
function importsOf(f) {
  const src = readFileSync(f, 'utf8')
  const out = new Set()
  let m
  while ((m = SPEC.exec(src))) {
    const spec = m[1] ?? m[2] ?? m[3]
    if (!spec?.startsWith('.')) continue
    let p = resolve(dirname(f), spec.split('?')[0])
    if (!existsSync(p) && existsSync(`${p}.ts`)) p += '.ts'
    out.add(norm(relative(root, p)))
  }
  return [...out]
}

const familyOf = (f) => /^src\/families\/([^/]+)\//.exec(f)?.[1] ?? null
const verbose = process.argv.includes('-v')
const found = {}
const bad = []
for (const f of files) {
  const fam = familyOf(f)
  for (const d of importsOf(f)) {
    const dFam = familyOf(d)
    if (f.startsWith('src/core/')) {
      if (!d.startsWith('src/families/') && d !== 'src/editions.ts' && d !== 'src/main.ts') continue
      ;(found[f] ??= []).push(d)
      if (!PENDIENTES[f]?.includes(d)) bad.push(`${f}  importa  ${d}`)
    } else if (fam && dFam && fam !== dFam) {
      bad.push(`${f}  importa de otra familia  ${d}`)
    }
  }
}
const stale = []
for (const [f, deps] of Object.entries(PENDIENTES)) for (const d of deps) if (!found[f]?.includes(d)) stale.push(`${f}  ya no importa  ${d}`)

const count = Object.values(found).reduce((n, l) => n + l.length, 0)
if (verbose) for (const [f, deps] of Object.entries(found)) console.log(`${f}\n${deps.map((d) => `    ${posix.relative('src/families', d)}`).join('\n')}`)
console.log(`núcleo → familias: ${count} imports pendientes en ${Object.keys(found).length} archivos`)
if (bad.length) console.error(`\nFALLA: el núcleo no puede importar de una familia (src/core/family.ts):\n  ${bad.join('\n  ')}`)
if (stale.length) console.error(`\nFALLA: borra de PENDIENTES (tools/check-core.mjs) lo que ya está resuelto:\n  ${stale.join('\n  ')}`)
process.exit(bad.length || stale.length ? 1 : 0)
