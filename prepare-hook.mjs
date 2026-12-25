// AvenoxBeyin (avenoxai, MIT): adapt only the DSH client lists in v3.28.0.
// Keep the upstream license with the external checkout. Never edit a running vault.
import { createHash } from 'node:crypto'
import { realpath, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const upstream = 'https://raw.githubusercontent.com/avenoxai/avenoxbeyin/v3.28.0/'
const source = 'template/.claude/scripts/beyin_v3_hook.py'
const digest = bytes => createHash('sha256').update(bytes).digest('hex')

async function prepare() {
  const parent = await realpath(process.env.DSH_SETUP_HOME)
  const root = await realpath(fileURLToPath(new URL('.', import.meta.url)))
  const rel = relative(root, parent)
  if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`)) throw Error()
  const response = await fetch(upstream + source, { redirect: 'error', signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw Error()
  const bytes = Buffer.from(await response.arrayBuffer())
  if (digest(bytes) !== '8aac2ac208b17b9529a8a1ccbf96b6d4a904b7b01a6697dc70425544a9f08cbf') throw Error()
  const lines = bytes.toString('latin1').split('\n')
  for (const [line, offset] of [[720, 61], [753, 66], [1868, 121]]) {
    const original = lines[line - 1]
    lines[line - 1] = original.slice(0, offset) + ', "dsh"' + original.slice(offset)
  }
  const result = Buffer.from(lines.join('\n'), 'latin1')
  if (digest(result) !== '28c5648d25d321827ae4e50428d5d8ca6bb2736e9b0ec85b934824ef8d00e6fa') throw Error()
  await writeFile(join(parent, 'beyin_v3_hook.py'), result, { flag: 'wx' })
  console.log('Verified DSH hook staged. No vault or profile was configured.')
}

prepare().catch(() => {
  console.error('Hook preparation failed. Check external DSH_SETUP_HOME, destination conflicts and upstream integrity.')
  process.exitCode = 1
})
