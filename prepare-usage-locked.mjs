// Alternative for hosts without GitHub API quota. No API token is needed.
import { createHash } from 'node:crypto'
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const revision = 'b43408cab7ed656c11961af2b6ae859b94a7e5d7'
const blobs = {
  "CHANGELOG.md": "94ae81433c005f94ca9641ff7458cf3f792f5c8d",
  "LICENSE": "67762d79a1536a453be9727dab9aba776b4d96bd",
  "README.md": "cda91ab0389ae78f47dde58097df894cd7bf5ba4",
  "SECURITY.md": "1b55550b4a1a7786b518003be9170c714d13b5bc",
  "client.js": "843499d7a77245d27b68caed882202bac33caef8",
  "cordis.patch.yml": "8beb63e9ee6cc31efdf04e0a396b68201ce28d9f",
  "docs/demo.gif": "f4c4f8fb06bac8fe3d9c20b8e6b5fd0276cd4195",
  "docs/demo.html": "1709cf64cdbe5b1731f372cdfb0ec2bf7ca6c1aa",
  "docs/demo.png": "44b67279cabbd8cb482587dda4062a29239c8a9f",
  "icon.svg": "8a93949d8c4d33ba5ef3ebab7dbfbaa6a77896ae",
  "index.js": "4083ac9efa842485984648bc1113cd655d324b53",
  "locale/en.json": "af40d99d8162fa32e2d184fb96ce302ba59b1223",
  "locale/tr.json": "a293a5f5dc4cfb4dfa5f50db30f984b2934ecfe1",
  "options.js": "f7cd7590c0303d1abfeee129b54c989c0842cfd0",
  "package-lock.json": "192663f15b457921bdc2bf8339d239e383660728",
  "package.json": "a3b0419035582417a10a2bd39c02832143b85d60",
  "remote.js": "769c1eab90a0e52c115317e7f1b29e74daa96ef3",
  "test/host.test.js": "7cc7fd46403519591850cd5bb3350c9a9f4e2140",
  "test/options.test.js": "6394207791938a1b76939ba8fb139fa689394b79",
  "test/package.test.js": "373658ac5e3637821022a4bf57287eaa37eb59a2",
  "test/usage-core.test.js": "b2feba692f8289919406071b1a0043bb0c310488",
  "usage-core.js": "378bc45f23f0e6dc636110c9cdbbca69ca53b942"
}

async function stage() {
  const root = await realpath(fileURLToPath(new URL('.', import.meta.url)))
  const parent = await realpath(process.env.DSH_SETUP_HOME)
  const rel = relative(root, parent)
  if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`)) throw Error()
  const dest = join(parent, 'dsh-usage')
  await mkdir(dest, { mode: 0o700 })
  const dirs = new Set([dest])
  // Write the package manifest last so interrupted downloads are not installable.
  const names = Object.keys(blobs).filter(name => name !== 'package.json')
  for (const name of [...names, 'package.json']) {
    const res = await fetch(`https://raw.githubusercontent.com/MrFaruk0/dsh-usage/${revision}/${name}`,
      { redirect: 'error', signal: AbortSignal.timeout(30000) })
    if (!res.ok) throw Error()
    const data = Buffer.from(await res.arrayBuffer())
    const id = createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex')
    if (id !== blobs[name]) throw Error()
    const file = join(dest, name)
    const dir = dirname(file)
    if (!dirs.has(dir)) {
      await mkdir(dir, { mode: 0o700 })
      dirs.add(dir)
    }
    await writeFile(file, data, { flag: 'wx' })
  }
  console.log('Verified all 22 dsh-usage files. Install the staged directory in the isolated profile.')
}

stage().catch(() => {
  console.error('Usage staging failed. Check external DSH_SETUP_HOME, network and integrity. Use a fresh destination.')
  process.exitCode = 1
})
