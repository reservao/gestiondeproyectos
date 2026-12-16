// Publica una rama de Operacion en https://reservao.github.io/gestiondeproyectos/.
//
//   npm run publicar                    → publica main
//   npm run publicar -- --desde Dev     → publica otra rama (solo si el responsable lo pide)
//   npm run publicar -- --prueba        → muestra qué se publicaría, sin subir nada
//
// La organización tiene el plan gratuito de GitHub, que no permite Pages en repos
// privados. Por eso la app se publica desde el repositorio PÚBLICO
// reservao/gestiondeproyectos. Este script sube ahí un solo commit con el código
// de la rama, SIN el historial de Operacion y SIN lo que es privado o interno
// (EXCLUIR). Al llegar, el workflow de Pages de ese repositorio publica la app.
//
// Necesita permiso de escritura en reservao/gestiondeproyectos con la cuenta de
// GitHub activa en este computador.
import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'

const PUBLICO = 'https://github.com/reservao/gestiondeproyectos.git'
const RAMA_PUBLICA = 'claude/determined-tesla-gfwxu1' // la rama que publica Pages
const EXCLUIR = ['solicitudes-diseno', 'scripts/actualizar-solicitudes.mjs', 'HISTORIAL.md', 'CLAUDE.md', '.claude', 'PRODUCT.md', 'DESIGN.md', '.impeccable']
// Sin estos archivos lo publicado no sería la app (por ejemplo, una rama aún vacía).
const OBLIGATORIOS = ['package.json', 'index.html', 'src/main.tsx', '.github/workflows/pages.yml']

const args = process.argv.slice(2)
const prueba = args.includes('--prueba')
const i = args.indexOf('--desde')
const rama = i >= 0 ? args[i + 1] : 'main'
if (!rama || rama.startsWith('--')) {
  console.error('Falta el nombre de la rama: npm run publicar -- --desde Dev')
  process.exit(1)
}

const raiz = join(import.meta.dirname, '..')
const indice = join(raiz, '.git', 'indice-publicar')
const git = (a, env = {}) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8', env: { ...process.env, ...env } }).trim()

git(['fetch', '--quiet', 'origin', rama])
const origen = git(['rev-parse', `origin/${rama}`])
git(['fetch', '--quiet', PUBLICO, RAMA_PUBLICA])
const padre = git(['rev-parse', 'FETCH_HEAD'])

const faltan = OBLIGATORIOS.filter((f) => !git(['ls-tree', '--name-only', origen, f]))
if (faltan.length) {
  console.error(`No se publica: la rama ${rama} no tiene la app (faltan ${faltan.join(', ')}).`)
  process.exit(1)
}

// Árbol de la rama sin lo excluido, armado en un índice aparte (no toca tu copia de trabajo).
const env = { GIT_INDEX_FILE: indice }
let arbol
try {
  git(['read-tree', origen], env)
  git(['rm', '--cached', '-r', '-f', '--quiet', '--ignore-unmatch', ...EXCLUIR], env)
  arbol = git(['write-tree'], env)
} finally {
  rmSync(indice, { force: true })
}

if (arbol === git(['rev-parse', `${padre}^{tree}`])) {
  console.log(`Nada que publicar: lo publicado ya es igual a ${rama}.`)
} else if (prueba) {
  console.log(git(['diff', '--stat', padre, arbol]))
  console.log(`Prueba (${rama} ${origen.slice(0, 7)}): no se subió nada.`)
} else {
  const asunto = git(['log', '-1', '--format=%s', origen])
  const commit = git(['commit-tree', arbol, '-p', padre, '-m', `Publicar ${rama} de Operacion (${origen.slice(0, 7)})\n\nÚltimo cambio: ${asunto}`])
  git(['push', '--quiet', PUBLICO, `${commit}:refs/heads/${RAMA_PUBLICA}`])
  console.log(`Publicado ${rama} ${origen.slice(0, 7)}. GitHub Pages termina en unos dos minutos:`)
  console.log('https://github.com/reservao/gestiondeproyectos/actions')
}
