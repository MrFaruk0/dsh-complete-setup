import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'

export const name = 'localbrain'
export const inject = ['agents']

const EDIT_TOOLS = new Set(['write', 'edit', 'apply_patch'])
const SHELL_WRITE = /(?:^|[\\/\s"'])(?:beyin\.py)(?:["'\s]|$)/i
const SHELL_WRITE_SUBCOMMAND = /\b(?:note-edit|note-create|task-create|task-update|homepage-create|feedback|observation|checkpoint|ingest)\b/i

function textOf(content) {
  if (!Array.isArray(content)) return ''
  return content
    .filter(block => block && block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('')
}

function readState(vault) {
  try {
    const raw = JSON.parse(readFileSync(join(vault, '.beyin-runtime.json'), 'utf8'))
    return typeof raw?.state === 'string' && raw.state.trim() ? raw.state : undefined
  } catch {
    return undefined
  }
}

function isRootAgent(agent) {
  const header = agent?.session?.header
  if (!header) return false
  if (typeof header.delegationDepth === 'number' && header.delegationDepth > 0) return false
  return header.origin !== 'subagent' && header.origin !== 'side'
}

function contextText(result) {
  const text = result?.hookSpecificOutput?.additionalContext
  return typeof text === 'string' ? text : ''
}

function makeMessage(text, source) {
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source,
  }
}

function makeSnapshot(parts, sections) {
  return makeMessage(parts.join('\n\n'), {
    kind: 'localbrain',
    form: 'snapshot',
    sections: sections.map(({ name: sectionName, text }) => ({ name: sectionName, text })),
  })
}

function makeNotice(text) {
  return makeMessage(text, {
    kind: 'localbrain',
    form: 'notice',
    summary: 'LocalBrain receipt reminder',
  })
}

function editFromExecution(exec) {
  if (!EDIT_TOOLS.has(exec?.name)) return undefined
  const args = exec?.arguments
  if (!args || typeof args !== 'object' || Array.isArray(args)) return undefined
  if (exec.name === 'apply_patch') {
    if (typeof args.input !== 'string' || !args.input.includes('*** Begin Patch')) return undefined
    return { tool_name: 'apply_patch', tool_input: { command: args.input } }
  }
  const path = args.file_path ?? args.path
  if (typeof path !== 'string' || !path.trim()) return undefined
  return { tool_name: exec.name, tool_input: { file_path: path } }
}

function shellEditFromExecution(exec) {
  if (exec?.name !== 'pwsh' && exec?.name !== 'bash') return undefined
  const command = exec?.arguments?.command
  if (typeof command !== 'string' || !SHELL_WRITE.test(command)) return undefined
  if (!SHELL_WRITE_SUBCOMMAND.test(command)) return undefined
  return { tool_name: exec.name, tool_input: { command } }
}

export function apply(ctx, rawConfig = {}) {
  const config = {
    vault: '',
    python: 'py',
    pythonArgs: ['-3'],
    hookScript: '',
    injectContext: true,
    receiptReminder: true,
    routeSubagents: true,
    timeoutMs: 9000,
    debug: false,
    debugLog: '',
    ...rawConfig,
  }
  const vault = String(config.vault || '').trim()
  const state = String(config.state || readState(vault) || '').trim()
  const hookScript = String(config.hookScript || '').trim()
  const python = String(config.python || 'py').trim()
  const pythonArgs = Array.isArray(config.pythonArgs) ? config.pythonArgs.map(String) : ['-3']
  const timeoutMs = Number.isFinite(config.timeoutMs) && config.timeoutMs >= 1000 ? config.timeoutMs : 9000
  const debug = config.debug === true

  const log = (message, ...args) => {
    if (!debug) return
    try {
      appendFileSync(config.debugLog, `${new Date().toISOString()} ${format(message, ...args)}\n`, 'utf8')
    } catch {}
    ;(ctx.logger?.info ?? console.log).call(ctx.logger ?? console, `[localbrain] ${message}`, ...args)
  }
  const warn = (message, ...args) => {
    ;(ctx.logger?.warn ?? console.warn).call(ctx.logger ?? console, `[localbrain] ${message}`, ...args)
  }

  // Keep shipped preset compositions intact across DSH releases. The default
  // spawn tool inherits its parent (often a full root preset such as Standard);
  // send fresh children to the lean Gemini preset so Antigravity does not
  // reject the parent's large system prompt. An explicit agentPreset wins.
  if (config.routeSubagents !== false) {
    ctx.on('internal/config', (fiber, next) => {
      const candidate = next()
      if (!candidate || typeof candidate !== 'object' || candidate.provider !== 'spawn' ||
          candidate.toolName !== 'subagent' || candidate.agentPreset !== undefined) return candidate
      log('routing subagent tool %s to Gemini preset', fiber?.entry?.options?.id ?? 'unknown')
      return { ...candidate, agentPreset: 'gemini' }
    })
  }

  if (!vault || !existsSync(vault) || !hookScript || !existsSync(hookScript) || !state) {
    warn('LocalBrain bridge is inactive: vault, hook script, or runtime state is missing.')
    return
  }

  const quoteArg = value => `"${String(value).replace(/"/g, '\\"')}"`
  const commandPrefix = [python, ...pythonArgs, quoteArg(hookScript), '--vault', quoteArg(vault), '--state', quoteArg(state)]
  const stateRead = state
  const started = new Set()
  const pendingPostToolUse = new Map()
  let disposed = false

  function adaptText(text) {
    if (typeof text !== 'string' || !text) return ''
    return text
      .replace(/python3\s+beyin\.py/g, commandPrefix.join(' '))
      .replace(/--harness\s+CLIENT\b/g, '--harness dsh')
  }

  function sessionCwd(agent) {
    const fromHeader = agent?.session?.header?.cwd
    if (typeof fromHeader === 'string' && fromHeader.trim()) return fromHeader
    try {
      const fromService = ctx.get?.('workingDirectory')?.get?.(agent?.session)
      if (typeof fromService === 'string' && fromService.trim()) return fromService
    } catch {}
    return process.cwd()
  }

  function rootFor(agent) {
    if (!agent) return undefined
    try {
      return ctx.get?.('subagents')?.rootOf?.(agent) ?? agent
    } catch {
      return agent
    }
  }

  function runHook(event, payload, budget = timeoutMs) {
    return new Promise(resolve => {
      if (disposed) return resolve(undefined)
      const argv = [
        ...pythonArgs,
        hookScript,
        '--vault', vault,
        '--state', state,
        '--harness', 'dsh',
        '--event', event,
      ]
      let settled = false
      let stdout = ''
      let stderr = ''
      const child = spawn(python, argv, {
        cwd: payload.cwd || process.cwd(),
        env: {
          ...process.env,
          BEYIN_INVOKED_BY: 'dsh',
          PYTHONIOENCODING: 'utf-8',
          PYTHONUTF8: '1',
        },
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
      const finish = value => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve(value)
      }
      const timer = setTimeout(() => {
        log('hook %s timed out after %dms', event, budget)
        try { child.kill() } catch {}
        finish(undefined)
      }, budget)
      child.stdout.setEncoding('utf8')
      child.stdout.on('data', chunk => {
        stdout += chunk
        if (stdout.length > 8 * 1024 * 1024) {
          try { child.kill() } catch {}
          finish(undefined)
        }
      })
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', chunk => {
        stderr = (stderr + chunk).slice(-8192)
      })
      child.on('error', error => {
        log('hook %s could not start: %s', event, error.message)
        finish(undefined)
      })
      child.on('close', code => {
        if (settled) return
        if (code !== 0) {
          log('hook %s exited %s: %s', event, code, stderr.trim().slice(0, 400))
          finish(undefined)
          return
        }
        try {
          const parsed = JSON.parse(stdout.trim() || '{}')
          finish(parsed && typeof parsed === 'object' ? parsed : undefined)
        } catch {
          log('hook %s returned non-JSON output: %s', event, stdout.slice(0, 200))
          finish(undefined)
        }
      })
      try {
        child.stdin.end(JSON.stringify(payload))
      } catch (error) {
        log('hook %s stdin write failed: %s', event, error.message)
        try { child.kill() } catch {}
        finish(undefined)
      }
    })
  }

  function humanPrompt(messages) {
    const texts = []
    for (const message of Array.isArray(messages) ? messages : []) {
      if (message?.role === 'user' && message?.source?.kind === 'user') {
        const value = textOf(message.content).trim()
        if (value) texts.push(value)
      }
    }
    return texts.join('\n\n')
  }

  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next()
    log('pre-step agent=%s root=%s decision=%s depth=%s origin=%s', payload.agent?.id, isRootAgent(payload.agent), decision.kind, payload.agent?.session?.header?.delegationDepth, payload.agent?.session?.header?.origin)
    if (!config.injectContext || decision.kind !== 'enter' || !isRootAgent(payload.agent)) return decision
    if (payload.signal?.aborted) return decision

    const agent = payload.agent
    const cwd = sessionCwd(agent)
    const parts = []
    const sections = []

    if (!started.has(agent.id)) {
      started.add(agent.id)
      const start = await runHook('SessionStart', {
        hook_event_name: 'SessionStart',
        session_id: agent.id,
        cwd,
        source: 'startup',
        event_id: `dsh-start-${randomUUID()}`,
      })
      const context = adaptText(contextText(start)).trim()
      if (context) {
        parts.push(context)
        sections.push({ name: 'LocalBrain continuity', text: context })
      }
    }

    const prompt = humanPrompt(payload.messages)
    if (prompt && !payload.signal?.aborted) {
      const turn = await runHook('UserPromptSubmit', {
        hook_event_name: 'UserPromptSubmit',
        session_id: agent.id,
        cwd,
        prompt: prompt.slice(0, 16000),
        event_id: `dsh-prompt-${randomUUID()}`,
      })
      const context = adaptText(contextText(turn)).trim()
      if (context) {
        parts.push(context)
        sections.push({ name: 'LocalBrain relevant memory', text: context })
      }
    }

    if (!parts.length || payload.signal?.aborted) return decision
    log('injected %d context section(s) for %s (chars=%d)', sections.length, agent.id, parts.join('\n\n').length)
    return { ...decision, messages: [...decision.messages, makeSnapshot(parts, sections)] }
  })

  if (config.receiptReminder) {
    ctx.on('tools/result', (exec, result) => {
      if (disposed || result?.isError) return
      const edit = editFromExecution(exec) ?? shellEditFromExecution(exec)
      log('tools/result name=%s error=%s edit=%s agent=%s', exec?.name, Boolean(result?.isError), Boolean(edit), exec?.agent?.id)
      if (!edit) return
      const root = rootFor(exec.agent)
      if (!root) return
      const cwd = sessionCwd(root)

      const observation = runHook('PostToolUse', {
        hook_event_name: 'PostToolUse',
        session_id: root.id,
        cwd,
        tool_name: edit.tool_name,
        tool_input: edit.tool_input,
        event_id: `dsh-post-${randomUUID()}`,
      }, Math.min(timeoutMs, 6000)).then(() => undefined, () => undefined)
      const list = pendingPostToolUse.get(root.id) ?? []
      list.push(observation)

      pendingPostToolUse.set(root.id, list.slice(-32))
    })

    ctx.on('agent/turn-stopping', async ({ agent, signal }) => {
      log('turn-stopping agent=%s root=%s pending=%d', agent?.id, isRootAgent(agent), pendingPostToolUse.get(agent?.id)?.length ?? 0)
      if (disposed || !isRootAgent(agent) || signal?.aborted) return
      const cwd = sessionCwd(agent)
      const observations = pendingPostToolUse.get(agent.id) ?? []
      pendingPostToolUse.delete(agent.id)
      await Promise.allSettled(observations)

      if (signal?.aborted) return
      const stop = await runHook('Stop', {
        hook_event_name: 'Stop',
        session_id: agent.id,
        cwd,
        stop_hook_active: false,
        event_id: `dsh-stop-${randomUUID()}`,
      }, Math.min(timeoutMs, 7000))
      if (stop?.decision === 'block' && typeof stop.reason === 'string' && stop.reason.trim()) {
        try {
          agent.steer(makeNotice(adaptText(stop.reason)))
        } catch (error) {
          log('could not steer receipt reminder: %s', error?.message || String(error))
        }
      }
    })
  }

  ctx.on('agent/disposed', ({ agent }) => {
    started.delete(agent.id)
    pendingPostToolUse.delete(agent.id)
  })

  log('LocalBrain bridge active (vault=%s, state=%s)', vault, stateRead)
}
