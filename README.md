# DSH Complete Setup

[![Windows](https://img.shields.io/badge/Windows-11-2563eb)](#requirements) [![DSH](https://img.shields.io/badge/DSH-0.4.0--rc.1-334155)](https://github.com/deepseek-ai/deepseek-harness) [![Memory](https://img.shields.io/badge/memory-AvenoxBeyin-8250df)](https://github.com/avenoxai/avenoxbeyin) [![Usage](https://img.shields.io/badge/dsh--usage-included-16876c)](https://github.com/MrFaruk0/dsh-usage)

**Three providers. One local notebook. Your usage limits next to the conversation.**

Use DeepSeek, ChatGPT via Codex, or Gemini via Antigravity in [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Keep project decisions in one Obsidian vault instead of starting from scratch when you change providers.

## Give this to your agent

```text
Install https://github.com/MrFaruk0/dsh-complete-setup for me.
Follow AGENTS.md. Install the full stack in a new profile with a new vault,
verify the setup, then show me how to launch it and where to sign in.
```

That is the whole request. Your agent needs a Windows terminal and permission to install software. You handle Windows approvals, licenses, Obsidian trust prompts and provider sign-ins. **Never paste tokens or passwords into the chat.**

<p align="center">
  <img src="https://raw.githubusercontent.com/MrFaruk0/dsh-usage/b43408cab7ed656c11961af2b6ae859b94a7e5d7/docs/demo.gif" width="860" alt="Synthetic dsh-usage preview showing Codex and Antigravity quota windows in the composer">
  <br><sub>Included <a href="https://github.com/MrFaruk0/dsh-usage">dsh-usage</a> panel · synthetic demo, not a real account.</sub>
</p>

## What gets installed

| Component | What you get |
| --- | --- |
| DeepSeek Harness | A separate web profile with DSH's shipped presets and the built-in DeepSeek provider. No Desktop replacement. |
| ChatGPT / Codex | The built-in PI provider configured for `openai-codex`, plus the Codex CLI. |
| Google AI / Gemini | [Antigravity provider 2.3.0](https://github.com/muou000/dsh-antigravity) from npm, a dedicated Gemini preset and the Google Antigravity CLI. |
| Obsidian + [AvenoxBeyin](https://github.com/avenoxai/avenoxbeyin/tree/v3.28.0) | A fresh Markdown vault, its local memory engine and a separate state directory. Obsidian opens the vault for editing; it does not have to stay running for recall. |
| Shared Host bridge | One bundle adds relevant context to root sessions, keeps shipped presets intact, routes fresh subagents to the lean Gemini preset at runtime, and provides the custom model picker. Delegated sessions don't get the same automatic injection. |
| [dsh-usage](https://github.com/MrFaruk0/dsh-usage) | Required bundle with composer **Usage**, **Settings → Usage & limits** and `/kotalar`. Reads Codex and Antigravity CLI quotas, not DeepSeek billing. |

## DSH compatibility

The generated bridge accepts DSH `>=0.4.0-rc.1 <1.0.0`. It no longer copies the shipped Standard, PTC, and Cordis preset lists, and the Codex route uses the installed pi-ai model catalog. Future DSH preset changes and model additions therefore reach the profile without an old snapshot overriding them, and a DSH update no longer hides the provider behind a bundle version gate. An explicit `agentPreset` on a subagent tool is always respected. The picker shadows the `conversation.input.model` client slot, so a DSH release that renames that slot, its model-directory service, or the Agent Teams projection may need a matching picker update. Other DSH preset and model additions remain independent. A future DSH release that breaks the bridge's runtime hook or plugin APIs may also require a reviewed update; DSH 1.0 is outside the declared range.

## Model picker

The included client bundle personalizes the composer's model seat without replacing DSH's `/model` command or model-selection service:

- Provider groups are ordered DeepSeek Account, DeepSeek API, ChatGPT Plus / Codex, then Antigravity; GPT models therefore appear above Gemini models.
- GPT rows sort by descending version number. With the current catalog the order starts `GPT-6.3 Astra`, `GPT-6.2 Astra`, `GPT-6.2 Sol`, `GPT-6.1 Sol`, `GPT-6.1 Terra`, then the `GPT-6` and `GPT-5.6` rows; equal versions keep catalog order.
- Choosing a model with reasoning support keeps the menu open and shows its effort bar at the bottom. Each level is a contribution-graph cluster of five green tiles: more tiles light up and the green gets brighter as effort rises. Clicking a level saves it; there is no separate effort drill-down menu.
- The menu keeps the Agent teamwork On/Off switch and its confirmation before disabling a session that already sent a model request. Search, keyboard navigation, loading/error states, and the current model check mark remain available.

## Requirements

Windows 11, WinGet, an internet connection and a user account allowed to install applications. Git is convenient for cloning; downloading the repository ZIP also works. The installer checks for Node.js 24, Python 3.12+ with the Windows launcher, Obsidian, Codex and `agy`. It uses WinGet for missing applications. If an existing runtime is incompatible, select a compatible version rather than removing your current one.

Account access is separate. A ChatGPT Plus or Google AI Pro subscription does not guarantee access to every listed model. The installer does not create accounts, buy plans or spend reset credits.

## Install manually

From a Windows PowerShell terminal:

```powershell
git clone https://github.com/MrFaruk0/dsh-complete-setup.git
cd dsh-complete-setup
powershell.exe -NoProfile -File .\install.ps1
```

Use `-CheckOnly` to inventory applications without installing anything. The default destination is `%LOCALAPPDATA%\DSH-Complete`. Pass `-Destination` with a **new absolute directory outside the checkout** to change it. An existing destination is never replaced. Keep the entire generated directory together and private.

## First session

1. Confirm the new vault in Obsidian. If the handoff does not open it, choose **Open folder as vault** and select `vault` inside the destination.
2. Double-click **Start DSH.cmd** inside the destination. Use the local web address printed by DSH. A normal Desktop shortcut opens a different profile.
3. Use each provider’s own sign-in flow. For quota reporting, sign in to Codex and Antigravity in their official CLIs as well. A missing login can make one quota view unavailable without affecting the other.
4. For Gemini, start a **new** conversation and choose the **Gemini** preset **before** your first message. Changing only the model does not change the active preset.
5. Optional: add a harmless project decision to the new vault, sync the memory index and ask for the decision in a fresh root session. Real prompts can use subscription quota.

## Privacy, recovery and limits

- This installs third-party software and a local Python hook. Review [the install plan](AGENTS.md) before running it. Application installs are shared with Windows; the DSH profile and vault are new. No existing notebook or account files are imported.
- Local storage does **not** mean offline inference. Retrieved notes and source references can be sent to the provider you choose. Keep sensitive content out of this vault.
- The pinned hook adds `dsh` to three client lists. A future upstream update can replace it. Review compatibility before updating. See [validation notes](VALIDATION.md) for test scope.
- If installation stops, note the failed stage. Do not delete an existing vault to retry. Correct the prerequisite and choose a fresh destination. If Windows blocks scripts, use your organization's approved signing or execution policy.
- To retire this setup, stop its terminal, close the vault, and back up your notes and state before removing the dedicated destination. Do not uninstall shared applications other projects need.

## Credits

[AvenoxBeyin](https://github.com/avenoxai/avenoxbeyin) is an independent project by **avenoxai**, not created by this repository. Its [MIT license](https://github.com/avenoxai/avenoxbeyin/blob/v3.28.0/LICENSE) is retained with the downloaded source. [dsh-usage](https://github.com/MrFaruk0/dsh-usage) is a separate MIT project. [muou000’s Antigravity integration](https://github.com/muou000/dsh-antigravity) is installed from its publisher, not redistributed here. Obsidian, DSH and the provider CLIs remain subject to their own terms.

Independent community setup. Not affiliated with DeepSeek, OpenAI, Google or Obsidian.
