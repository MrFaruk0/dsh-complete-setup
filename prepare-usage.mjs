import { createHash } from 'node:crypto'
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const revision = 'b43408cab7ed656c11961af2b6ae859b94a7e5d7'
const repo = 'MrFaruk0/dsh-usage'
const files = [
  'LICENSE', 'README.md', 'CHANGELOG.md', 'SECURITY.md',
  'package.json', 'package-lock.json', 'cordis.patch.yml', 'icon.svg',
  'client.js', 'index.js', 'options.js', 'remote.js', 'usage-core.js',
  'locale/en.json', 'locale/tr.json', 'docs/demo.html', 'docs/demo.gif', 'docs/demo.png',
  'test/host.test.js', 'test/options.test.js', 'test/package.test.js', 'test/usage-core.test.js',
]

async function get(url) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw Error()
  return response
}

async function prepare() {
  const parent = await realpath(process.env.DSH_SETUP_HOME)
  const root = await realpath(fileURLToPath(new URL('.', import.meta.url)))
  const rel = relative(root, parent)
  if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`)) throw Error()

  const tree = await (await get(`https://api.github.com/repos/${repo}/git/trees/${revision}?recursive=1`)).json()
  if (tree.sha !== revision || tree.truncated) throw Error()
  const verified = new Map()
  for (const name of files) {
    const blob = tree.tree.find(item => item.path === name && item.mode === '100644')
    if (!blob) throw Error()
    const response = await get(`https://raw.githubusercontent.com/${repo}/${revision}/${name}`)
    const bytes = Buffer.from(await response.arrayBuffer())
    const id = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
    if (id !== blob.sha) throw Error()
    verified.set(name, bytes)
  }
  const dest = join(parent, 'dsh-usage')
  await mkdir(dest)
  for (const folder of ['docs', 'locale', 'test']) await mkdir(join(dest, folder))
  for (const [name, bytes] of verified) await writeFile(join(dest, name), bytes, { flag: 'wx' })
  console.log(`Verified ${verified.size} upstream files at ${revision}. Add dsh-usage in DSH Plugins.`)
}

prepare().catch(() => {
  console.error('Preparation failed. Check DSH_SETUP_HOME, a fresh destination, GitHub access and file integrity. Do not install partial output.')
  process.exitCode = 1
})
