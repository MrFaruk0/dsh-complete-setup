import { mkdir, realpath, readFile, writeFile, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = await realpath(fileURLToPath(new URL('.', import.meta.url)))
function inside(base, target) {
  const rel = relative(base, target)
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`)
}

async function prepare() {
  const home = await realpath(process.env.DSH_SETUP_HOME)
  const vault = await realpath(process.env.DSH_BRAIN_VAULT)
  if (inside(root, home) || inside(root, vault) || inside(vault, home)) throw Error()
  const hookScript = join(vault, '.claude', 'scripts', 'beyin_v3_hook.py')
  const digest = createHash('sha256').update((await readFile(hookScript, 'utf8')).replaceAll('\r\n', '\n')).digest('hex')
  if (digest !== '28c5648d25d321827ae4e50428d5d8ca6bb2736e9b0ec85b934824ef8d00e6fa') throw Error()
  const { state } = JSON.parse(await readFile(join(vault, '.beyin-runtime.json'), 'utf8'))
  if (!state || !isAbsolute(state) || !(await stat(state)).isDirectory()) throw Error()
  const name = '@local/dsh-localbrain'
  const manifest = {
    name, version: '1.3.0', private: true, type: 'module', license: 'MIT',
    engines: { dsh: '>=0.4.0-rc.1 <1.0.0' },
    exports: { '.': './bridge.mjs', './client': './client.js', './package.json': './package.json' },
    dsh: {
      bundle: { patch: './cordis.patch.yml' },
      client: {
        platform: 'web',
        immediately: true,
        inject: [
          '@deepseek-ai/dsh-api-session-controller',
          '@deepseek-ai/dsh-client-locale',
          '@deepseek-ai/dsh-client-commands',
          '@deepseek-ai/dsh-api-remotes',
          '@deepseek-ai/dsh-client-ui-responsive',
          '@deepseek-ai/dsh-client-ui-model-selection',
        ],
      },
    },
  }
  const host = { id: 'dsh-localbrain', name, config: {
    vault, python: process.env.DSH_BRAIN_PYTHON || 'py',
    pythonArgs: process.env.DSH_BRAIN_PYTHON ? [] : ['-3'], hookScript,
    injectContext: true, receiptReminder: true, timeoutMs: 9000, debug: false,
  } }
  const routes = await readFile(join(root, 'routes.patch.yml'), 'utf8')
  const code = await readFile(join(root, 'bridge.mjs'))
  const picker = (await readFile(join(root, 'model-picker.client.js'), 'utf8'))
    .replaceAll('__PACKAGE_NAME__', name)
  const dest = join(home, 'dsh-localbrain')
  await mkdir(dest, { mode: 0o700 })
  const put = (file, value) => writeFile(join(dest, file), value, { flag: 'wx', mode: 0o600 })
  await put('bridge.mjs', code)
  await put('client.js', picker)
  await put('cordis.patch.yml', routes.trimEnd() + '\n- insert:\n  - ' + JSON.stringify(host) + '\n')
  await put('package.json', JSON.stringify(manifest, null, 2) + '\n')
  console.log('Local bridge prepared. It contains local settings; do not share this generated folder.')
}

prepare().catch(() => {
  console.error('Bridge not prepared. Check external locations, initialized runtime, hook version and destination conflicts.')
  process.exitCode = 1
})
