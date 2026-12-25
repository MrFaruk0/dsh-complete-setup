# DSH Complete Setup

**Work in progress · Not a release candidate**

The goal is to connect DeepSeek, ChatGPT Plus via Codex and Google AI Pro via Gemini to one local second brain in [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). This draft prepares the required Usage bundle only. It does not connect accounts or install a memory bridge.

| Component | Status |
| --- | --- |
| [dsh-usage](https://github.com/MrFaruk0/dsh-usage/tree/b43408cab7ed656c11961af2b6ae859b94a7e5d7) | Required. Upstream source pinned by commit, not a reimplementation. |
| [AvenoxBeyin](https://github.com/avenoxai/avenoxbeyin) | Independent project by avenoxai, [MIT](https://github.com/avenoxai/avenoxbeyin/blob/49b9bfdc65769538f1bded92f743a25565600f8b/LICENSE). No upstream code bundled. |
| Provider registrations, presets and Host bridge | Pending source and redistribution review. The [upstream DSH CLI](https://github.com/avenoxai/avenoxbeyin/blob/49b9bfdc65769538f1bded92f743a25565600f8b/docs/v3/DSH.md) alone does not inject context. |
| Demo vault | Empty directory only. Not an initialized memory backend. |

## Prepare the required Usage bundle

Use Node.js 24 and PowerShell. Choose a persistent, writable directory **outside this checkout** with no existing `dsh-usage` child. The directory is supplied locally, not saved to Git.

```powershell
$env:DSH_SETUP_HOME = Read-Host 'Existing external directory'
node prepare-usage.mjs
```

Continue only after the verification message. The helper downloads 22 selected public files from GitHub, checks their Git blob IDs against the pinned tree and creates a new `dsh-usage` directory. It never edits a DSH profile. If interrupted, use a fresh destination; do not load incomplete output.

For installation, select that child directory in **Plugins → Add plugin** on the intended target profile. DSH resolves dependencies. Reload if requested. Do not use a production profile for release testing.

The [upstream bundle](https://github.com/MrFaruk0/dsh-usage#requirements) is MIT-licensed and reports Windows testing with DSH 0.3.0-rc.4. It uses `codex` and `agy` on PATH; see [local overrides](https://github.com/MrFaruk0/dsh-usage#configure-cli-paths). The CLIs use your own sign-ins. Opening Usage can contact providers. Never spend a reset credit as a test.

## Verify without provider calls

After preparation, run the original upstream checks in the external copy:

```powershell
Push-Location (Join-Path $env:DSH_SETUP_HOME 'dsh-usage') -ErrorAction Stop
try {
  npm ci --ignore-scripts --no-audit --no-fund
  if ($LASTEXITCODE) { throw 'Dependency installation failed' }
  npm run check
  if ($LASTEXITCODE) { throw 'Syntax check failed' }
  node --test
  if ($LASTEXITCODE) { throw 'Tests failed' }
} finally { Pop-Location }
```

Dependency installation needs registry access. Synthetic tests do not establish that the DSH panel renders or that any model received context.

## Release checks still required

- Load the candidate in a fresh, isolated profile. Use a disposable vault with a unique synthetic marker, never personal notes.
- Verify startup and per-message delivery of the same marker in each of the three root sessions. Keep the marker out of the prompts. Require separate permission before any live call.
- Confirm Codex and Gemini group usage and reset times in the actual Usage panel. Check credit visibility only when reported. Never invoke reset.
- Review all historical trees, commit identities and packaged files. Keep credentials, local configuration, raw profiles, logs and real screenshots out of contributions.
