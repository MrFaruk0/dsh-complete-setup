// FarukOS model picker: shadows the composer's model seat so GPT sits above
// Gemini, GPT models read newest-first, and reasoning effort is chosen from a
// contribution-graph style bar instead of a second drill-down selector.
// __PACKAGE_NAME__ is replaced by prepare-bridge.mjs for generated bundles.
window.__ModuleLoader__.load({
  id: '__PACKAGE_NAME__',
  factory(require) {
    const React = require('react')
    const {
      createElement: h,
      Fragment,
      useCallback,
      useEffect,
      useId,
      useLayoutEffect,
      useRef,
      useState,
      useSyncExternalStore,
    } = React

    const FALLBACK_TEXT = {
      'provider.account': 'DeepSeek Account',
      'trigger.fallback': 'Select model',
      'trigger.loading': 'Loading models…',
      'trigger.selectAria': 'Select model',
      'trigger.aria': 'Select model, current {model}',
      'trigger.ariaEffort': 'Select model, current {model}, reasoning effort {effort}',
      'menu.aria': 'Model and reasoning effort',
      'menu.model': 'Model',
      'menu.effort': 'Effort',
      'effort.providerDefault': 'Default',
      'status.loading': 'Refreshing model list…',
      'error.action': 'Model operation failed: {message}',
      'error.sessionInUse': 'This session is already in use, possibly by another running DSH instance (such as dsh web or the desktop app). Quit other running DSH instances and try again.',
      'action.reload': 'Reload',
      'warning.groupLoad': '{name} failed to load: {message}',
      'search.placeholder': 'Search models…',
      'search.clear': 'Clear search',
      'search.empty': 'No matching models.',
      'empty.models': 'No models available.',
      'empty.efforts': 'This model provides no reasoning effort levels.',
    }

    function translate(t, key, params) {
      if (typeof t === 'function') {
        try {
          const value = t(key, params)
          if (typeof value === 'string' && value !== '' && value !== key) return value
        } catch {}
      }
      let text = FALLBACK_TEXT[key] ?? key
      if (params && typeof params === 'object') {
        for (const [name, value] of Object.entries(params)) text = text.split(`{${name}}`).join(String(value))
      }
      return text
    }

    function providerPriority(id) {
      if (id === 'deepseek-account') return 0
      if (id === 'deepseek-official') return 1
      if (id === 'openai-codex') return 2
      if (id === 'antigravity') return 3
      return 10
    }

    function gptVersion(id) {
      const match = /^gpt-(\d+(?:\.\d+)*)/i.exec(id)
      return match ? match[1].split('.').map(Number) : undefined
    }

    function compareVersion(a, b) {
      const length = Math.max(a.length, b.length)
      for (let index = 0; index < length; index++) {
        const difference = (a[index] ?? 0) - (b[index] ?? 0)
        if (difference !== 0) return difference
      }
      return 0
    }

    function sortedModels(providerId, models) {
      if (providerId !== 'openai-codex') return models
      return models
        .map((model, index) => ({ model, index }))
        .sort((a, b) => {
          const aVersion = gptVersion(a.model.id)
          const bVersion = gptVersion(b.model.id)
          if (aVersion && bVersion) {
            const difference = compareVersion(bVersion, aVersion)
            if (difference !== 0) return difference
          } else if (aVersion) {
            return -1
          } else if (bVersion) {
            return 1
          }
          return a.index - b.index
        })
        .map(entry => entry.model)
    }

    function orderedGroups(groups, t) {
      return groups
        .map((group, index) => ({ group, index }))
        .sort((a, b) => providerPriority(a.group.id) - providerPriority(b.group.id) || a.index - b.index)
        .map(({ group }) => ({
          ...group,
          name: group.id === 'deepseek-account' ? translate(t, 'provider.account') : group.name,
          models: sortedModels(group.id, group.models),
        }))
    }

    function modelMatches(model, terms) {
      if (terms.length === 0) return true
      const haystack = `${model.name ?? ''} ${model.id ?? ''}`.toLowerCase()
      return terms.every(term => haystack.includes(term))
    }

    function SvgIcon({ size = 16, className, strokeWidth = 1.8, children }) {
      return h('svg', {
        className,
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
      }, children)
    }

    function ModelIcon({ size = 16, className }) {
      return h(SvgIcon, { size, className },
        h('rect', { x: 4, y: 4, width: 6, height: 6, rx: 1.6 }),
        h('rect', { x: 14, y: 4, width: 6, height: 6, rx: 1.6 }),
        h('rect', { x: 4, y: 14, width: 6, height: 6, rx: 1.6 }),
        h('rect', { x: 14, y: 14, width: 6, height: 6, rx: 1.6 }))
    }

    function ChevronIcon({ className }) {
      return h(SvgIcon, { size: 12, className }, h('path', { d: 'M6 9l6 6 6-6' }))
    }

    function CheckIcon() {
      return h(SvgIcon, { size: 15, strokeWidth: 2.2 }, h('path', { d: 'M5 12.5l4.5 4.5L19 7' }))
    }

    function SearchIcon() {
      return h(SvgIcon, { size: 14 }, h('circle', { cx: 11, cy: 11, r: 6.5 }), h('path', { d: 'M16 16l4.5 4.5' }))
    }

    function CloseIcon() {
      return h(SvgIcon, { size: 13, strokeWidth: 2 }, h('path', { d: 'M6 6l12 12M18 6L6 18' }))
    }

    function TeamIcon({ size = 14 }) {
      return h(SvgIcon, { size },
        h('circle', { cx: 9, cy: 8, r: 2.6 }),
        h('path', { d: 'M3.8 18c.5-3 2.4-4.6 5.2-4.6s4.7 1.6 5.2 4.6' }),
        h('path', { d: 'M15.5 5.8a2.3 2.3 0 0 1 0 4.4M16.5 13.6c2 .4 3.3 1.8 3.7 4.1' }))
    }

    const EFFORT_COLORS = ['#1f6f43', '#2b8a50', '#35a85e', '#46c775', '#6be39a', '#9bf5be']

    const STYLE = `
.fmp-root { position: relative; display: inline-flex; min-width: 0; max-width: 100%; }
.fmp-trigger {
  display: flex; align-items: center; gap: 5px; min-width: 0;
  max-width: min(360px, 45vw); height: 28px; padding: 0 6px 0 8px;
  border: 0; border-radius: var(--dsw-radius-sm, 8px); outline: none;
  background: transparent; color: var(--dsw-alias-label-secondary, #9aa0a6);
  font: inherit; font-size: 13px; line-height: 20px; font-weight: 400;
  cursor: pointer; transition: background .14s ease, color .14s ease, box-shadow .14s ease;
}
.fmp-trigger:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12));
  color: var(--dsw-alias-label-primary, #f3f3f5);
}
.fmp-trigger:focus-visible { box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, #4d9fff); }
.fmp-trigger:disabled { opacity: .48; cursor: default; }
.fmp-trigger-icon { display: var(--dsh-composer-model-icon-display, none); flex: 0 0 auto; line-height: 0; }
.fmp-trigger-label {
  display: var(--dsh-composer-model-text-display, inline-block); min-width: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.fmp-chevron { flex: 0 0 auto; color: var(--dsw-alias-label-caption, #7f8792); transition: transform .12s ease; }
.fmp-chevron-open { transform: rotate(180deg); }
.fmp-spinner {
  display: inline-block; flex: 0 0 auto; width: 12px; height: 12px; box-sizing: border-box;
  border: 1.5px solid currentColor; border-right-color: transparent; border-radius: 50%;
  animation: fmpSpin .75s linear infinite; opacity: .8;
}
.fmp-menu {
  position: fixed; z-index: 1250; box-sizing: border-box; display: flex; flex-direction: column;
  padding: 6px; overflow: hidden; outline: none;
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1, #232324));
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%));
  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%));
  color: var(--dsw-alias-label-primary, #f3f3f5);
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.2));
  border-radius: 14px;
  box-shadow: var(--dsw-elevation-prominent, 0 18px 52px rgba(0,0,0,.38)), 0 16px 44px rgba(0,0,0,.22);
  animation: fmpMenuIn .16s ease-out both;
}
.fmp-search-wrap { position: relative; flex: 0 0 auto; margin: 2px 2px 6px; }
.fmp-search {
  display: block; box-sizing: border-box; width: 100%; height: 34px; padding: 0 32px 0 31px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2)); border-radius: 10px;
  outline: none; background: rgba(127,127,127,.13);
  color: var(--dsw-alias-label-primary, #f3f3f5); font: inherit; font-size: 12px; line-height: 18px;
  transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;
}
.fmp-search::placeholder { color: var(--dsw-alias-label-secondary, #9aa0a6); opacity: .82; }
.fmp-search:focus {
  border-color: rgba(57,211,83,.58); background: rgba(127,127,127,.09);
  box-shadow: 0 0 0 2px rgba(57,211,83,.13);
}
.fmp-search-icon {
  position: absolute; left: 10px; top: 50%; transform: translateY(-50%);
  display: inline-flex; color: var(--dsw-alias-label-secondary, #9aa0a6); opacity: .76;
  pointer-events: none; line-height: 0;
}
.fmp-search-clear {
  position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
  display: inline-flex; align-items: center; justify-content: center; width: 23px; height: 23px;
  padding: 0; border: 0; border-radius: 50%; background: transparent;
  color: var(--dsw-alias-label-secondary, #9aa0a6); cursor: pointer;
}
.fmp-search-clear:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); color: var(--dsw-alias-label-primary, #f3f3f5); }
.fmp-search-clear:focus-visible { outline: none; box-shadow: 0 0 0 2px rgba(57,211,83,.45); }
.fmp-groups {
  flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  padding: 2px 2px 4px; scrollbar-width: thin;
}
.fmp-group-heading {
  position: sticky; top: 0; z-index: 2; padding: 7px 8px 4px;
  background: var(--dsw-alias-bg-layer-2, #2c2c2e);
  color: var(--dsw-alias-label-secondary, #9aa0a6); font-size: 11px; line-height: 14px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.fmp-option {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  box-sizing: border-box; width: 100%; min-height: 32px; padding: 6px 8px;
  border: 0; border-radius: 8px; outline: none; background: transparent;
  color: var(--dsw-alias-label-primary, #f3f3f5); font: inherit; font-size: 13px; line-height: 18px;
  text-align: left; cursor: pointer; transition: background .12s ease, color .12s ease, box-shadow .12s ease;
}
.fmp-option:hover:not([aria-disabled="true"]), .fmp-option[data-highlighted] {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12));
}
.fmp-option[aria-checked="true"] { background: rgba(57,211,83,.08); }
.fmp-option[aria-checked="true"] .fmp-option-name { font-weight: 500; }
.fmp-option:focus-visible { box-shadow: inset 0 0 0 1px rgba(57,211,83,.55); }
.fmp-option[aria-disabled="true"]:not(.fmp-option-pending) { opacity: .55; cursor: default; }
.fmp-option-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fmp-option-mark { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 16px; height: 16px; color: #56d887; }
.fmp-status { padding: 16px 10px; text-align: center; color: var(--dsw-alias-label-secondary, #9aa0a6); font-size: 12px; line-height: 18px; }
.fmp-banner {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 7px;
  margin: 0 2px 6px; padding: 7px 8px; border-radius: 8px;
  background: rgba(248,81,73,.1); border: 1px solid rgba(248,81,73,.24);
  color: var(--dsw-alias-state-error-primary, #f87171); font-size: 11px; line-height: 16px;
}
.fmp-banner-warning {
  background: rgba(210,153,34,.09); border-color: rgba(210,153,34,.22);
  color: var(--dsw-alias-state-warn-primary, #d29922);
}
.fmp-retry {
  flex: 0 0 auto; padding: 0; border: 0; background: transparent; color: inherit;
  font: inherit; font-weight: 600; cursor: pointer;
}
.fmp-retry:hover { text-decoration: underline; }
.fmp-effort {
  flex: 0 0 auto; margin-top: 4px; padding: 10px 8px 8px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));
  border-radius: 0 0 10px 10px;
  background: linear-gradient(180deg, rgba(57,211,83,.02), rgba(57,211,83,.055));
  animation: fmpEffortIn .2s ease-out both;
}
.fmp-effort-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 2px 6px; }
.fmp-effort-title {
  color: var(--dsw-alias-label-secondary, #9aa0a6); font-size: 10px; line-height: 14px;
  font-weight: 600; letter-spacing: .09em; text-transform: uppercase;
}
.fmp-effort-current {
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: var(--dsw-alias-state-success-primary, #56d887); font-size: 11px; line-height: 14px; font-weight: 600;
}
.fmp-effort-strip { display: flex; align-items: flex-start; justify-content: space-between; gap: 4px; }
.fmp-effort-step {
  flex: 1 1 0; min-width: 0; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 5px;
  padding: 5px 2px 4px; border: 1px solid transparent; border-radius: 9px; outline: none;
  background: transparent; color: var(--dsw-alias-label-secondary, #9aa0a6); font: inherit; cursor: pointer;
  transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease, opacity .16s ease;
}
.fmp-effort-step:hover:not([aria-disabled="true"]) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1));
  color: var(--dsw-alias-label-primary, #f3f3f5); transform: translateY(-1px);
}
.fmp-effort-step[aria-checked="true"] {
  color: var(--dsw-alias-label-primary, #f3f3f5);
  background: rgba(57,211,83,.085); border-color: rgba(57,211,83,.34);
}
.fmp-effort-step:focus-visible { border-color: rgba(57,211,83,.72); box-shadow: 0 0 0 2px rgba(57,211,83,.16); }
.fmp-effort-step[aria-disabled="true"] { opacity: .55; cursor: default; }
.fmp-effort-cells { display: flex; gap: 2px; flex: 0 0 auto; }
.fmp-effort-cell {
  display: block; width: 8px; height: 8px; border-radius: 2.5px;
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.16));
  box-shadow: inset 0 0 0 1px rgba(127,127,127,.18);
  transition: background .18s ease, box-shadow .18s ease;
}
.fmp-effort-cell[data-lit] {
  background: var(--fmp-effort-color, #39d353);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.1), 0 0 7px color-mix(in srgb, var(--fmp-effort-color, #39d353) 24%, transparent);
}
.fmp-effort-name {
  max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: 10px; line-height: 12px; font-weight: 500;
}
.fmp-team {
  flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin-top: 4px; padding: 8px 8px 7px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));
}
.fmp-team + .fmp-effort { margin-top: 0; border-top: 0; }
.fmp-team-copy { display: flex; align-items: center; gap: 8px; min-width: 0; }
.fmp-team-name {
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: var(--dsw-alias-label-secondary, #cfd3d6); font-size: 11px; line-height: 14px;
}
.fmp-team-state {
  flex: 0 0 auto; color: var(--dsw-alias-label-primary, #f9fafb);
  font-size: 11px; line-height: 14px; font-weight: 600;
}
.fmp-team-state[data-on="false"] {
  color: var(--dsw-alias-label-secondary, #cfd3d6); font-weight: 500; opacity: .8;
}
.fmp-switch {
  position: relative; flex: 0 0 auto; width: 32px; height: 18px; box-sizing: border-box;
  padding: 0; border: 0; border-radius: 999px; outline: none; cursor: pointer;
  background: var(--dsw-alias-bg-layer-2, #2c2c2e);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l2, rgba(127,127,127,.24));
  transition: background .18s ease, box-shadow .18s ease, opacity .18s ease;
}
.fmp-switch::after {
  content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px;
  border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.35);
  transition: transform .18s ease;
}
.fmp-switch[aria-checked="true"] {
  background: rgba(57,211,83,.72); box-shadow: inset 0 0 0 1px rgba(57,211,83,.4);
}
.fmp-switch[aria-checked="true"]::after { transform: translateX(14px); }
.fmp-switch:focus-visible {
  box-shadow: inset 0 0 0 1px rgba(57,211,83,.6), 0 0 0 2px rgba(57,211,83,.18);
}
.fmp-switch[aria-disabled="true"] { opacity: .5; cursor: default; }
.fmp-team-indicator {
  display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center;
  color: var(--dsw-alias-button-info-fill, #4d9fff); line-height: 0;
}
.fmp-confirm-backdrop {
  position: fixed; inset: 0; z-index: 1300; display: flex; align-items: center; justify-content: center;
  box-sizing: border-box; padding: 24px; background: rgba(0,0,0,.44);
  animation: fmpMenuIn .15s ease-out both;
}
.fmp-confirm {
  box-sizing: border-box; width: min(420px, 100%); padding: 18px;
  border-radius: 16px; color: var(--dsw-alias-label-primary, #f9fafb);
  background: var(--dsw-alias-bg-layer-1, #232324);
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.24));
  box-shadow: 0 22px 60px rgba(0,0,0,.45);
}
.fmp-confirm-title { margin: 0 0 7px; font-size: 15px; line-height: 20px; font-weight: 600; }
.fmp-confirm-text {
  margin: 0; color: var(--dsw-alias-label-secondary, #cfd3d6);
  font-size: 12px; line-height: 18px;
}
.fmp-confirm-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.fmp-button {
  height: 30px; padding: 0 12px; border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.24));
  background: transparent; color: var(--dsw-alias-label-primary, #f9fafb);
  font: inherit; font-size: 12px; line-height: 20px; font-weight: 500; cursor: pointer;
}
.fmp-button:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); }
.fmp-button:focus-visible { outline: none; box-shadow: 0 0 0 2px rgba(57,211,83,.28); }
.fmp-button-primary {
  color: var(--dsw-alias-state-success-primary, #22c55e);
  background: rgba(57,211,83,.12); border-color: rgba(57,211,83,.38);
}
@keyframes fmpSpin { to { transform: rotate(360deg); } }
@keyframes fmpMenuIn { from { opacity: 0; transform: translateY(5px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes fmpEffortIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) {
  .fmp-menu, .fmp-effort, .fmp-spinner { animation: none !important; }
  .fmp-chevron, .fmp-option, .fmp-effort-step, .fmp-effort-cell { transition: none !important; }
}
`

    function describeError(error, t) {
      if (error?.code === 'session/writer-held') return translate(t, 'error.sessionInUse')
      return translate(t, 'error.action', { message: `${error?.code ?? 'error'}: ${error?.message ?? String(error)}` })
    }

    function FarukModelPicker({
      sessionId, locked, available, directory, load, select, setTeamMode, t,
      useDocumentPortal, useProjection, useSession, useSessions,
    }) {
      const state = useSyncExternalStore(
        useCallback(listener => directory.subscribe(listener), [directory]),
        useCallback(() => directory.getSnapshot(), [directory]),
      )
      const [open, setOpen] = useState(false)
      const [query, setQuery] = useState('')
      const [highlighted, setHighlighted] = useState(null)
      const [actionError, setActionError] = useState(null)
      const [submitting, setSubmitting] = useState(false)
      const [teamBusy, setTeamBusy] = useState(false)
      const [teamConfirmOpen, setTeamConfirmOpen] = useState(false)
      const [placement, setPlacement] = useState({ left: 12, width: 340, maxHeight: 420, above: true, top: 12, bottom: 12 })
      const rootRef = useRef(null)
      const triggerRef = useRef(null)
      const menuRef = useRef(null)
      const searchRef = useRef(null)
      const groupsRef = useRef(null)
      const rowRefs = useRef([])
      const teamSwitchRef = useRef(null)
      const menuId = useId()
      const Portal = typeof useDocumentPortal === 'function' ? useDocumentPortal() : ({ children }) => children
      const teamMode = useProjection('agentTeam')
      const modelSelection = useProjection('modelSelection')
      const addressedChild = useSession(snapshot => snapshot.subagent !== null)
      const listedChild = useSessions(state => state.byId[sessionId]?.origin === 'subagent')
      const showTeam = !addressedChild && !listedChild && teamMode !== undefined
      const teamEnabled = showTeam && teamMode.enabled === true

      const groups = orderedGroups(state.groups, t)
      const totalModels = groups.reduce((total, group) => total + group.models.length, 0)
      const showSearch = totalModels > 4
      const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
      const filteredGroups = groups
        .map(group => ({ ...group, models: group.models.filter(model => modelMatches(model, terms)) }))
        .filter(group => group.models.length > 0)
      const flatModels = filteredGroups.flatMap(group => group.models.map(model => ({ group, model })))
      const selectedModelIndex = flatModels.findIndex(entry =>
        entry.group.id === state.current?.provider && entry.model.id === state.current?.model)
      const baseIndex = selectedModelIndex >= 0 ? selectedModelIndex : 0
      const activeIndex = flatModels.length === 0
        ? -1
        : Math.min(Math.max(highlighted === null ? baseIndex : highlighted, 0), flatModels.length - 1)

      let currentChoice
      for (const group of groups) {
        const model = group.models.find(candidate =>
          candidate.id === state.current?.model && group.id === state.current?.provider)
        if (model) {
          currentChoice = { group, model }
          break
        }
      }
      const reasoning = currentChoice?.model.reasoning
      const effectiveEffort = state.current?.reasoningEffort ?? reasoning?.defaultEffort
      const hidesOff = currentChoice !== undefined && (currentChoice.group.id === 'deepseek-account' || currentChoice.group.id === 'deepseek-official')
      const rawEfforts = reasoning
        ? reasoning.efforts.filter(effort => !(hidesOff && effort.id === 'off' && effort.id !== reasoning.defaultEffort))
        : []
      const effortSteps = []
      if (reasoning) {
        if (reasoning.defaultEffort === undefined) {
          effortSteps.push({ key: 'provider-default', effort: undefined, label: translate(t, 'effort.providerDefault'), color: '#52675b', lit: 1, neutral: true })
        }
        rawEfforts.forEach((effort, index) => {
          const isOff = effort.id === 'off'
          const strength = rawEfforts.length === 0 ? 1 : (index + 1) / rawEfforts.length
          effortSteps.push({
            key: `effort:${effort.id}`,
            effort: effort.id,
            label: effort.name,
            color: isOff ? '#52675b' : EFFORT_COLORS[Math.min(index, EFFORT_COLORS.length - 1)],
            lit: isOff ? 1 : Math.max(1, Math.ceil(strength * 5)),
            neutral: isOff,
          })
        })
      }
      const showEffort = reasoning !== undefined && effortSteps.length > 0
      const effortLabel = currentChoice === undefined
        ? undefined
        : reasoning === undefined
          ? state.retainedEffort
          : effectiveEffort === undefined
            ? translate(t, 'effort.providerDefault')
            : reasoning.efforts.find(level => level.id === effectiveEffort)?.name ?? effectiveEffort
      const waiting = currentChoice === undefined && state.status === 'loading'
      const busy = submitting || state.pending !== null
      const triggerLabel = waiting
        ? translate(t, 'trigger.loading')
        : currentChoice?.model.name ?? translate(t, 'trigger.fallback')
      const triggerAria = waiting
        ? triggerLabel
        : currentChoice === undefined
          ? translate(t, 'trigger.selectAria')
          : effortLabel === undefined
            ? translate(t, 'trigger.aria', { model: triggerLabel })
            : translate(t, 'trigger.ariaEffort', { model: triggerLabel, effort: effortLabel })
      const errorText = actionError ?? (state.status === 'error' ? state.error : null)

      const updatePosition = useCallback(() => {
        const trigger = triggerRef.current
        if (!trigger) return
        const rect = trigger.getBoundingClientRect()
        const gap = 8
        const margin = 12
        const viewportWidth = window.innerWidth
        const viewportHeight = window.innerHeight
        const width = Math.max(264, Math.min(400, viewportWidth - margin * 2))
        const spaceAbove = rect.top - gap - margin
        const spaceBelow = viewportHeight - rect.bottom - gap - margin
        const above = spaceAbove >= 300 || spaceAbove >= spaceBelow
        const availableSpace = above ? spaceAbove : spaceBelow
        setPlacement({
          left: Math.max(margin, Math.min(rect.right - width, viewportWidth - margin - width)),
          width,
          maxHeight: Math.min(520, Math.max(140, availableSpace)),
          above,
          top: rect.bottom + gap,
          bottom: viewportHeight - rect.top + gap,
        })
      }, [])

      const close = useCallback((restoreFocus = true) => {
        setOpen(false)
        setQuery('')
        setHighlighted(null)
        setTeamConfirmOpen(false)
        if (restoreFocus) queueMicrotask(() => triggerRef.current?.focus())
      }, [])

      const show = () => {
        setQuery('')
        setHighlighted(null)
        setActionError(null)
        setTeamConfirmOpen(false)
        setOpen(true)
        load()
      }

      useEffect(() => {
        if (!open) return
        const outside = event => {
          const target = event.target
          if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
          setOpen(false)
        }
        document.addEventListener('pointerdown', outside)
        document.addEventListener('mousedown', outside)
        return () => {
          document.removeEventListener('pointerdown', outside)
          document.removeEventListener('mousedown', outside)
        }
      }, [open])

      useLayoutEffect(() => {
        if (!open) return
        updatePosition()
        window.addEventListener('resize', updatePosition)
        window.addEventListener('scroll', updatePosition, true)
        window.visualViewport?.addEventListener('resize', updatePosition)
        return () => {
          window.removeEventListener('resize', updatePosition)
          window.removeEventListener('scroll', updatePosition, true)
          window.visualViewport?.removeEventListener('resize', updatePosition)
        }
      }, [open, updatePosition])

      useEffect(() => {
        if (!open || !available || locked) return
        const frame = requestAnimationFrame(() => {
          const groupsElement = groupsRef.current
          if (groupsElement) groupsElement.scrollTop = 0
          const selected = selectedModelIndex >= 0 ? rowRefs.current[selectedModelIndex] : null
          selected?.scrollIntoView({ block: 'nearest' })
          if (showSearch) searchRef.current?.focus()
        })
        return () => cancelAnimationFrame(frame)
      }, [open])

      useEffect(() => {
        if (open && highlighted !== null) rowRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
      }, [open, highlighted, activeIndex])

      useEffect(() => {
        if (open && (locked || !available)) setOpen(false)
      }, [open, locked, available])

      const chooseModel = async (group, model) => {
        if (busy) return
        if (state.current?.provider === group.id && state.current?.model === model.id) {
          close(true)
          return
        }
        setActionError(null)
        setSubmitting(true)
        try {
          const result = await select({ provider: group.id, model: model.id })
          if (result === undefined) {
            close(false)
            return
          }
          if (!result.ok) {
            setActionError(describeError(result.error, t))
            return
          }
          if (!model.reasoning) close(true)
        } finally {
          setSubmitting(false)
        }
      }

      const chooseEffort = async effort => {
        if (busy || state.current === null) return
        if (effectiveEffort === effort) {
          close(true)
          return
        }
        setActionError(null)
        setSubmitting(true)
        try {
          const selection = {
            provider: state.current.provider,
            model: state.current.model,
            ...(effort === undefined ? {} : { reasoningEffort: effort }),
          }
          const result = await select(selection)
          if (result === undefined) {
            close(false)
            return
          }
          if (!result.ok) {
            setActionError(describeError(result.error, t))
            return
          }
          close(true)
        } finally {
          setSubmitting(false)
        }
      }

      const applyTeamMode = async enabled => {
        if (teamBusy || locked || busy) return
        if (typeof setTeamMode !== 'function') {
          setActionError('Agent teamwork controls are not available.')
          return
        }
        setActionError(null)
        setTeamBusy(true)
        try {
          const warning = await setTeamMode(enabled)
          setTeamConfirmOpen(false)
          if (warning) setActionError(warning)
        } catch (error) {
          setActionError(`Agent teamwork failed: ${error?.message ?? String(error)}`)
        } finally {
          setTeamBusy(false)
        }
      }

      const toggleTeamMode = () => {
        if (!showTeam || teamBusy || locked || busy) return
        const next = !teamMode.enabled
        if (!next && modelSelection !== undefined && modelSelection.lastUsed !== null) {
          setTeamConfirmOpen(true)
          return
        }
        void applyTeamMode(next)
      }

      const cancelTeamConfirm = () => {
        setTeamConfirmOpen(false)
        queueMicrotask(() => teamSwitchRef.current?.focus())
      }

      const onSearchKeyDown = event => {
        if (event.nativeEvent?.isComposing) return
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          if (busy || flatModels.length === 0) return
          const direction = event.key === 'ArrowDown' ? 1 : -1
          setHighlighted(current => {
            const from = current === null ? baseIndex : current
            return (from + direction + flatModels.length) % flatModels.length
          })
          return
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          const entry = activeIndex >= 0 ? flatModels[activeIndex] : undefined
          if (!busy && entry) void chooseModel(entry.group, entry.model)
        }
      }

      const onRootKeyDown = event => {
        if (event.nativeEvent?.isComposing) return
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          event.stopPropagation()
          if (teamConfirmOpen) cancelTeamConfirm()
          else close(true)
        }
      }

      const onRootBlur = event => {
        if (!open || teamConfirmOpen) return
        const next = event.relatedTarget
        if (next === null) return
        if (rootRef.current?.contains(next) || menuRef.current?.contains(next)) return
        setOpen(false)
      }

      if (!available) return null

      let modelNumber = 0
      const optionRows = filteredGroups.map(group => h(
        'div',
        { key: group.id, className: 'fmp-group', role: 'group', 'aria-label': group.name },
        h('div', { className: 'fmp-group-heading', role: 'presentation' }, group.name),
        group.models.map(model => {
          const index = modelNumber++
          const selected = state.current?.provider === group.id && state.current?.model === model.id
          const pendingModel = state.pending?.provider === group.id && state.pending?.model === model.id
          return h('button', {
            key: `${group.id}/${model.id}`,
            id: `${menuId}-model-${index}`,
            ref: node => { rowRefs.current[index] = node },
            type: 'button',
            role: 'menuitemradio',
            'aria-checked': selected,
            'aria-disabled': busy ? 'true' : undefined,
            'data-highlighted': index === activeIndex ? '' : undefined,
            className: `fmp-option${selected ? ' fmp-option-selected' : ''}${pendingModel ? ' fmp-option-pending' : ''}`,
            title: model.name,
            onFocus: () => { setHighlighted(index) },
            onMouseEnter: () => { if (!busy) setHighlighted(index) },
            onClick: () => { void chooseModel(group, model) },
          },
          h('span', { className: 'fmp-option-name' }, model.name),
          h('span', { className: 'fmp-option-mark' },
            pendingModel
              ? h('span', { className: 'fmp-spinner', 'aria-hidden': true })
              : selected ? h(CheckIcon) : null))
        }),
      ))

      const menu = open && h(Portal, null,
        h('div', {
          ref: menuRef,
          id: menuId,
          className: 'fmp-menu',
          role: 'dialog',
          'aria-label': translate(t, 'menu.aria'),
          'aria-busy': busy || state.status === 'loading',
          tabIndex: -1,
          style: {
            left: placement.left,
            width: placement.width,
            maxHeight: placement.maxHeight,
            ...(placement.above ? { bottom: placement.bottom } : { top: placement.top }),
          },
          onMouseDown: event => {
            const target = event.target
            if (target && typeof target.closest === 'function' &&
                target.closest('button, input, a, [role="button"], [contenteditable], [tabindex]') === null) {
              event.preventDefault()
            }
          },
        },
        showSearch && h('div', { className: 'fmp-search-wrap' },
          h('span', { className: 'fmp-search-icon' }, h(SearchIcon)),
          h('input', {
            ref: searchRef,
            className: 'fmp-search',
            type: 'text',
            role: 'searchbox',
            'aria-label': translate(t, 'search.placeholder'),
            'aria-controls': `${menuId}-models`,
            'aria-activedescendant': activeIndex >= 0 ? `${menuId}-model-${activeIndex}` : undefined,
            placeholder: translate(t, 'search.placeholder'),
            value: query,
            readOnly: busy,
            onChange: event => {
              setQuery(event.target.value)
              setHighlighted(null)
            },
            onKeyDown: onSearchKeyDown,
          }),
          query !== '' && h('button', {
            type: 'button',
            className: 'fmp-search-clear',
            'aria-label': translate(t, 'search.clear'),
            onClick: () => {
              setQuery('')
              setHighlighted(null)
              requestAnimationFrame(() => searchRef.current?.focus())
            },
          }, h(CloseIcon))),
        errorText && h('div', { className: 'fmp-banner', role: 'alert' },
          h('span', null, errorText),
          h('button', { type: 'button', className: 'fmp-retry', onClick: () => { setActionError(null); load() } }, translate(t, 'action.reload'))),
        state.failures.length > 0 && state.failures.map(failure => h('div', { key: failure.id, className: 'fmp-banner fmp-banner-warning', role: 'status' },
          h('span', null, translate(t, 'warning.groupLoad', {
            name: failure.id === 'deepseek-account' ? translate(t, 'provider.account') : failure.name,
            message: failure.message,
          })),
          h('button', { type: 'button', className: 'fmp-retry', onClick: () => { setActionError(null); load() } }, translate(t, 'action.reload')))),
        h('div', { ref: groupsRef, id: `${menuId}-models`, className: 'fmp-groups scrollable', role: 'group', 'aria-label': translate(t, 'menu.model') },
          modelNumber === 0 && (state.status === 'loading'
            ? h('div', { className: 'fmp-status', role: 'status' }, translate(t, 'status.loading'))
            : h('div', { className: 'fmp-status', role: 'status' }, translate(t, totalModels === 0 ? 'empty.models' : 'search.empty'))),
          optionRows),
        showTeam && h('div', { className: 'fmp-team', 'aria-busy': teamBusy },
          h('div', { className: 'fmp-team-copy' },
            h('span', { className: 'fmp-team-name' }, 'Agent teamwork'),
            h('span', { className: 'fmp-team-state', 'data-on': teamMode.enabled ? 'true' : 'false' }, teamMode.enabled ? 'On' : 'Off')),
          h('button', {
            ref: teamSwitchRef,
            type: 'button',
            role: 'switch',
            'aria-checked': teamMode.enabled,
            'aria-label': 'Agent teamwork',
            'aria-disabled': locked || busy || teamBusy ? 'true' : undefined,
            className: 'fmp-switch',
            onClick: toggleTeamMode,
          })),
        showEffort && h('div', { className: 'fmp-effort', role: 'group', 'aria-label': translate(t, 'menu.effort') },
          h('div', { className: 'fmp-effort-head' },
            h('span', { className: 'fmp-effort-title' }, translate(t, 'menu.effort')),
            h('span', { className: 'fmp-effort-current' }, effortLabel ?? translate(t, 'effort.providerDefault'))),
          h('div', { className: 'fmp-effort-strip' },
            effortSteps.map(step => {
              const active = effectiveEffort === step.effort
              const pendingStep = state.pending !== null && state.pending.provider === state.current?.provider &&
                state.pending.model === state.current?.model && (state.pending.reasoningEffort ?? undefined) === step.effort
              return h('button', {
                key: step.key,
                type: 'button',
                role: 'menuitemradio',
                'aria-checked': active,
                'aria-disabled': busy ? 'true' : undefined,
                'aria-label': `${translate(t, 'menu.effort')}: ${step.label}`,
                title: step.label,
                className: 'fmp-effort-step',
                style: { '--fmp-effort-color': step.color },
                onClick: () => { void chooseEffort(step.effort) },
              },
              h('span', { className: 'fmp-effort-cells', 'aria-hidden': true },
                Array.from({ length: 5 }, (_, cell) => h('span', {
                  key: cell,
                  className: 'fmp-effort-cell',
                  'data-lit': cell < step.lit ? '' : undefined,
                }))),
              h('span', { className: 'fmp-effort-name' }, step.label),
              pendingStep ? h('span', { className: 'fmp-spinner', 'aria-hidden': true }) : null)
            })))))

      const teamConfirm = open && teamConfirmOpen && h(Portal, null,
        h('div', {
          className: 'fmp-confirm-backdrop',
          role: 'presentation',
          onMouseDown: event => { event.stopPropagation() },
          onPointerDown: event => { event.stopPropagation() },
        },
        h('div', {
          className: 'fmp-confirm',
          role: 'alertdialog',
          'aria-modal': 'true',
          'aria-labelledby': `${menuId}-team-confirm-title`,
        },
        h('div', { className: 'fmp-confirm-title', id: `${menuId}-team-confirm-title` }, 'Turn off Agent teamwork?'),
        h('p', { className: 'fmp-confirm-text' }, 'This session has already sent a model request. Turning teamwork off changes the available collaboration tools and can affect prompt caching. Existing tasks and subagents are kept.'),
        h('div', { className: 'fmp-confirm-actions' },
          h('button', { type: 'button', className: 'fmp-button', autoFocus: true, onClick: cancelTeamConfirm }, 'Cancel'),
          h('button', { type: 'button', className: 'fmp-button fmp-button-primary', onClick: () => { void applyTeamMode(false) } }, 'Turn off')))))

      return h(Fragment, null,
        h('style', null, STYLE),
        h('div', {
          ref: rootRef,
          className: 'fmp-root',
          onKeyDown: onRootKeyDown,
          onBlur: onRootBlur,
        },
        h('button', {
          ref: triggerRef,
          type: 'button',
          className: 'fmp-trigger',
          'aria-label': triggerAria,
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'aria-controls': open ? menuId : undefined,
          'aria-busy': busy,
          title: triggerLabel,
          disabled: locked || !available,
          onClick: () => { if (open) close(true); else show() },
        },
        h('span', { className: 'fmp-trigger-icon' }, h(ModelIcon, { size: 16 })),
        h('span', { className: 'fmp-trigger-label' }, triggerLabel),
        teamEnabled && h('span', { className: 'fmp-team-indicator', title: 'Agent teamwork' }, h(TeamIcon, { size: 14 })),
        busy
          ? h('span', { className: 'fmp-spinner', 'aria-hidden': true })
          : h(ChevronIcon, { className: `fmp-chevron${open ? ' fmp-chevron-open' : ''}` })),
        menu, teamConfirm))
    }

    return {
      inject: ['slots', 'modelDirectories', 'sessions'],
      apply(ctx) {
        const models = ctx.modelDirectories
        const sessions = ctx.sessions
        const teamBridge = { setEnabled: null }
        ctx.inject(['remote', 'remote:agentTeams'], scope => {
          teamBridge.setEnabled = async (sessionId, enabled) => {
            const response = await scope.remote.agentTeams.setEnabled(sessionId, enabled)
            if (!response.ok) throw response.error
            const settings = scope.get('configForms')?.get('agent-team')
            const saved = await settings?.set('defaultEnabled', enabled).catch(error => {
              scope.logger?.warn?.(error)
              return false
            })
            return saved === false ? 'Agent teamwork changed for this Session, but saving it as the default failed.' : null
          }
        })
        ctx.slots.inject('conversation.input.model', () => ctx.slots.register({
          name: 'conversation.input.model',
          priority: -100,
          locale: 'model',
          inject: sessionId => {
            const directory = models.directoryFor(sessionId)
            const address = sessions.subagentAddress(sessionId)
            const available = address === undefined || address.mode === 'continuable'
            return {
              available,
              directory: directory.store,
              load: () => { if (available) directory.load().catch(() => {}) },
              select: selection => available ? directory.select(selection) : Promise.resolve(undefined),
              setTeamMode: enabled => typeof teamBridge.setEnabled === 'function'
                ? teamBridge.setEnabled(sessionId, enabled)
                : Promise.reject(new Error('Agent teamwork controls are not available.')),
            }
          },
        }, FarukModelPicker))
      },
      __test: { providerPriority, gptVersion, sortedModels, orderedGroups, modelMatches },
    }
  },
})
