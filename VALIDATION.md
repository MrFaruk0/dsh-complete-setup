# Isolated validation: DSH 0.4.0-rc.1

Use a new external staging directory and a separate, empty profile. Never copy an existing profile, provider credentials or personal notes. Keep all generated files out of source control.

## Required Usage installation when the GitHub API is rate limited

Set `DSH_SETUP_HOME` to an existing empty directory outside the checkout. With Node 24, run `node prepare-usage-locked.mjs` **instead of** `node prepare-usage.mjs`. Both use the same [public MIT revision](https://github.com/MrFaruk0/dsh-usage/tree/b43408cab7ed656c11961af2b6ae859b94a7e5d7). The locked command verifies 22 Git blob IDs against the pinned list without a GitHub API request. It will not replace an existing directory. On failure start with a new empty directory; do not install partial output.

In the generated `dsh-usage` directory run `npm ci --ignore-scripts` and `node --test`. Select that directory in the isolated profile's plugin installer. Do not spend reset credits to test the panel.

## What was checked

- The original Usage suite passed 26 tests. These checks do not authenticate a user or render the panel.
- [AvenoxBeyin v3.28.0 by avenoxai](https://github.com/avenoxai/avenoxbeyin/tree/v3.28.0) is an external dependency under its [MIT license](https://github.com/avenoxai/avenoxbeyin/blob/v3.28.0/LICENSE). Retain the upstream copyright and license with copies. Five upstream DSH tests passed in a disposable environment. The staged hook changes only three client lists.
- A synthetic note was indexed in an isolated upstream installation. The original Host middleware invoked the staged Python hook. Three synthetic root events with DSH text blocks received the same marker and source reference. A delegated event did not. This tests the Host boundary, not three remote providers.
- The bridge declares DSH `>=0.4.0-rc.1 <1.0.0`, leaves the shipped Standard, PTC and Cordis presets untouched, reads Codex models from the installed pi-ai catalog, and routes default spawn subagents to the lean Gemini preset through the Loader runtime hook.
- A fresh isolated install and web boot on DSH 0.4.0-rc.1 composed the Antigravity, Usage and local bridge bundles. Runtime discovery reported the `openai-codex` provider with 11 models and the `antigravity` provider with 8 models. Standard, Chat, Gemini, PTC, Minimal and Cordis presets all loaded without a diagnostic. The bridge redirected the three stock spawn-subagent rows to the lean Gemini preset. No provider prompt was sent and no quota was spent.
- `node --test tests/model-picker.test.mjs` passed 4/4 ordering and search tests: DeepSeek before Codex before Antigravity, GPT version-descending with stable ties, non-Codex catalog order preserved.
- A headless Edge run against an isolated DSH 0.4.0-rc.1 web profile verified the picker rendered Codex above Antigravity and listed `GPT-6.3 Astra` first through `GPT-5.6 Terra`. Selecting `GPT-6.3 Astra` revealed the effort bar; `High` persisted after reopening the menu. The Agent teamwork switch toggled On, and selecting `Gemini Neon` changed the bar to that model's `Low`, `Medium`, `High`, `Extra` levels. No model request was sent and no quota was spent.

## Remaining acceptance checks

Sign in separately in the clean profile. Start a fresh root session for each provider and select the Gemini preset before starting Gemini. Ask for a unique value stored only in a synthetic note. Check for the value and its source, then verify read-only Usage reporting. Do not send personal context, expose sign-in material or use a live vault. Do not publish generated settings or test profiles.
