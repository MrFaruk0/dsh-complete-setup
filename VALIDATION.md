# Isolated validation: DSH 0.3.0-rc.4

Use a new external staging directory and a separate, empty profile. Never copy an existing profile, provider credentials or personal notes. Keep all generated files out of source control.

## Required Usage installation when the GitHub API is rate limited

Set `DSH_SETUP_HOME` to an existing empty directory outside the checkout. With Node 24, run `node prepare-usage-locked.mjs` **instead of** `node prepare-usage.mjs`. Both use the same [public MIT revision](https://github.com/MrFaruk0/dsh-usage/tree/b43408cab7ed656c11961af2b6ae859b94a7e5d7). The locked command verifies 22 Git blob IDs against the pinned list without a GitHub API request. It will not replace an existing directory. On failure start with a new empty directory; do not install partial output.

In the generated `dsh-usage` directory run `npm ci --ignore-scripts` and `node --test`. Select that directory in the isolated profile's plugin installer. Do not spend reset credits to test the panel.

## What was checked

- The original Usage suite passed 26 tests. These checks do not authenticate a user or render the panel.
- [AvenoxBeyin v3.28.0 by avenoxai](https://github.com/avenoxai/avenoxbeyin/tree/v3.28.0) is an external dependency under its [MIT license](https://github.com/avenoxai/avenoxbeyin/blob/v3.28.0/LICENSE). Retain the upstream copyright and license with copies. Five upstream DSH tests passed in a disposable environment. The staged hook changes only three client lists.
- A synthetic note was indexed in an isolated upstream installation. The original Host middleware invoked the staged Python hook. Three synthetic root events with DSH text blocks received the same marker and source reference. A delegated event did not. This tests the Host boundary, not three remote providers.
- DSH composed the Antigravity, Usage and local bridge patches together in an empty web profile. Configuration composition is not a running plugin or a successful model call.

## Remaining acceptance checks

Sign in separately in the clean profile. Start a fresh root session for each provider and select the Gemini preset before starting Gemini. Ask for a unique value stored only in a synthetic note. Check for the value and its source, then verify read-only Usage reporting. Do not send personal context, expose sign-in material or use a live vault. Do not publish generated settings or test profiles.
