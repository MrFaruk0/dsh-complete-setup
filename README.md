# DSH Complete Setup

**Work in progress · Not a release candidate**

The goal is to connect DeepSeek, ChatGPT Plus via Codex and Google AI Pro via Gemini to one local second brain in [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). This draft stages the original Host integration and the required Usage bundle outside the checkout. No account, sign-in, personal prompt or populated vault is included.

| Component | Status |
| --- | --- |
| [dsh-usage](https://github.com/MrFaruk0/dsh-usage/tree/b43408cab7ed656c11961af2b6ae859b94a7e5d7) | Required. Upstream source pinned by commit, not a reimplementation. |
| [AvenoxBeyin](https://github.com/avenoxai/avenoxbeyin) | Independent project by avenoxai, [MIT](https://github.com/avenoxai/avenoxbeyin/blob/49b9bfdc65769538f1bded92f743a25565600f8b/LICENSE). No upstream code bundled. |
| Provider registrations, presets and Host bridge | Four sanitized presets and the original Host logic are included. The [upstream DSH CLI](https://github.com/avenoxai/avenoxbeyin/blob/49b9bfdc65769538f1bded92f743a25565600f8b/docs/v3/DSH.md) alone does not inject context. |
| Demo vault | Empty directory only. Not an initialized memory backend. |

## Components and trust boundaries

| Layer | Connection |
| --- | --- |
| DeepSeek | Built into DSH Desktop 0.3.0-rc.4. Use your own sign-in. |
| ChatGPT Plus / Codex | Built-in `@deepseek-ai/dsh-llm-pi-ai/provider` route, 11 declared model IDs. Availability depends on your account. No credential import. |
| Google AI Pro / Gemini | Install `@muou000/dsh-antigravity@2.3.0` separately from [its publisher](https://github.com/muou000/dsh-antigravity/tree/01267e38dde90da0991b0ce7b054784374b95167). No redistribution license was identified. Its code is not bundled. |
| Shared memory | One Host plugin listens to root-session events. It is not a separate memory store for each model. |

## Prepare an isolated test installation

This is a staging guide, not a one-click installer. Use an empty test profile only once a candidate has been reviewed. Do not install into an existing personal profile. A note selected as context can leave your machine when you send a model request.

1. Prepare Usage as described below. Keep the same external `DSH_SETUP_HOME` for subsequent steps.
2. Prepare a new disposable [AvenoxBeyin v3.28.0](https://github.com/avenoxai/avenoxbeyin/tree/v3.28.0) vault using upstream instructions, including its runtime state. The empty demo directory is not a substitute for initialization. Keep upstream license notices. Do not use a real vault.
3. Run `node prepare-hook.mjs`. This stages a verified copy of the upstream hook with `dsh` added to three client lists. Only in the new disposable vault, place the staged hook in the matching upstream template location (`.claude/scripts/beyin_v3_hook.py`). Other versions are not verified. Never replace a live hook.
4. Set `DSH_BRAIN_VAULT` locally to the disposable vault directory. The default Python command is `py -3`; set `DSH_BRAIN_PYTHON` to a Python executable for a different installation. Run `node prepare-bridge.mjs`. It requires a matching hook and initialized state directory. The generated `dsh-localbrain` directory contains private local settings. Never publish it.
5. In the isolated profile, install Antigravity from its publisher, then select the generated bridge directory in **Plugins → Add plugin**. Install Usage as well. Use the Gemini preset for Gemini. Provider sign-in and live tests are separate steps, not part of staging.

The bridge stages four presets with personal instructions removed. Their tool bindings are retained; behavior after prompt removal still needs live verification. The host can run local Python and provide selected notes to model sessions. Review the source before enabling it. For rollback, disable the generated bundle and Usage in the disposable profile. No live account or model verification is implied.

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
