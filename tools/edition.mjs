// Lanza un script de npm para una edición del juego (src/editions.ts), en Windows y en Linux:
//
//   npm run edition -- planeador dev          servidor de desarrollo de esa edición
//   npm run edition -- planeador build        su versión web (solo si la edición está lista)
//
// Sin esto vale la edición por defecto (autogiro). Lo único que hace es fijar VITE_EDITION.
import { spawnSync } from 'node:child_process'

const [id, script = 'dev', ...rest] = process.argv.slice(2)
if (!id) {
  console.error('Uso: npm run edition -- <edición> [dev|build|…] [argumentos]   (ediciones: src/editions.ts)')
  process.exit(1)
}
const args = ['run', script, ...(rest.length ? ['--', ...rest] : [])]
const r = spawnSync('npm', args, { stdio: 'inherit', shell: true, env: { ...process.env, VITE_EDITION: id } })
process.exit(r.status ?? 1)
