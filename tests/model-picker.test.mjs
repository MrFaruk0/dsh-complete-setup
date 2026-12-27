import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const source = readFileSync(new URL('../model-picker.client.js', import.meta.url), 'utf8')
  .replaceAll('__PACKAGE_NAME__', '@local/test-picker')
let registration
const reactStub = new Proxy({}, { get: () => () => {} })
vm.runInNewContext(source, {
  window: { __ModuleLoader__: { load(value) { registration = value } } },
  console,
})
assert.equal(registration.id, '@local/test-picker')
const plugin = registration.factory(name => {
  if (name === 'react') return reactStub
  throw new Error(`unexpected client module request: ${name}`)
})
const { providerPriority, gptVersion, sortedModels, orderedGroups, modelMatches } = plugin.__test

test('provider groups keep DeepSeek first and place Codex above Antigravity', () => {
  const groups = [
    { id: 'antigravity', name: 'Antigravity', models: [] },
    { id: 'openai-codex', name: 'ChatGPT Plus / Codex', models: [] },
    { id: 'other', name: 'Other', models: [] },
    { id: 'deepseek-official', name: 'DeepSeek API', models: [] },
    { id: 'deepseek-account', name: 'DeepSeek Account', models: [] },
  ]
  assert.deepEqual(orderedGroups(groups).map(group => group.id), [
    'deepseek-account', 'deepseek-official', 'openai-codex', 'antigravity', 'other',
  ])
  assert.equal(providerPriority('openai-codex') < providerPriority('antigravity'), true)
})

test('GPT models sort newest-first with stable order for the same version', () => {
  const catalog = [
    'gpt-5.6-luna', 'gpt-5.6-sol', 'gpt-5.6-terra',
    'gpt-6-astra', 'gpt-6-luna', 'gpt-6-sol',
    'gpt-6.1-sol', 'gpt-6.1-terra',
    'gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.3-astra',
  ].map(id => ({ id, name: id }))
  assert.deepEqual(sortedModels('openai-codex', catalog).map(model => model.id), [
    'gpt-6.3-astra',
    'gpt-6.2-astra', 'gpt-6.2-sol',
    'gpt-6.1-sol', 'gpt-6.1-terra',
    'gpt-6-astra', 'gpt-6-luna', 'gpt-6-sol',
    'gpt-5.6-luna', 'gpt-5.6-sol', 'gpt-5.6-terra',
  ])
  assert.deepEqual(Array.from(gptVersion('gpt-6.3-astra')), [6, 3])
})

test('non-Codex providers keep their catalog order', () => {
  const catalog = [{ id: 'gemini-4-neon' }, { id: 'gemini-helium' }, { id: 'gemini-4-carbon' }]
  assert.deepEqual(sortedModels('antigravity', catalog).map(model => model.id), [
    'gemini-4-neon', 'gemini-helium', 'gemini-4-carbon',
  ])
})

test('model search is case-insensitive and supports out-of-order terms', () => {
  const model = { id: 'gpt-6.3-astra', name: 'GPT-6.3 Astra' }
  assert.equal(modelMatches(model, ['astra', '6.3']), true)
  assert.equal(modelMatches(model, ['astra', '6.2']), false)
  assert.equal(modelMatches(model, []), true)
})
