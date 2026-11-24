/**
 * dsh-effort-cycle: one composer-toolbar button that cycles the current model's
 * thinking level through every level the model itself declares
 * (off → low → high → max → off …), instead of only flipping two states.
 *
 * It reads the same per-session ModelDirectory the built-in model menu uses, so
 * a change here is what the model seat shows next, and it submits through the
 * same `session.selectModel` call. Levels are never hard-coded: each provider
 * declares its own list, so the button always walks that list and wraps around.
 */
window.__ModuleLoader__.load({
  id: 'dsh-effort-cycle',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'effortCycle'

    const DICT = {
      zh: {
        /** Shown when no explicit effort is selected and the model has no default. */
        auto: '自动',
        label: '思考档位循环',
        next: '点击切到下一档：{next}',
        failed: '切换失败：{message}',
        /** Accessible name of the whole control. */
        aria: '思考档位：{current}',
      },
      en: {
        auto: 'Auto',
        label: 'Effort cycle',
        next: 'Click for the next level: {next}',
        failed: 'Switch failed: {message}',
        aria: 'Thinking level: {current}',
      },
    }

    // One chip that matches the sibling composer controls (same 28px height and
    // 13/20 label as the model seat), plus a row of ticks that reads as a level
    // gauge without inventing a colour language of its own.
    const CSS = [
      '.dsh-ec-btn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 9px;',
      'border:none;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);',
      'font-size:13px;line-height:20px;font-weight:400;white-space:nowrap;cursor:pointer;',
      'font-family:inherit;transition:background-color .12s ease}',
      '.dsh-ec-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.dsh-ec-btn:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}',
      '.dsh-ec-btn:disabled{opacity:.5;cursor:default}',
      '.dsh-ec-btn.dsh-ec-active{color:var(--dsw-alias-label-primary)}',
      '.dsh-ec-btn.dsh-ec-err{color:var(--dsw-alias-state-error-primary)}',
      '.dsh-ec-gauge{display:inline-flex;align-items:flex-end;gap:2px;flex:none}',
      '.dsh-ec-tick{width:3px;border-radius:1px;background:var(--dsw-alias-label-dimmed);transition:background-color .12s ease}',
      '.dsh-ec-btn.dsh-ec-active .dsh-ec-tick.dsh-ec-lit{background:var(--dsw-alias-state-business-primary)}',
    ].join('')

    /** Find one provider's exact model entry in the loaded catalog groups. */
    function findModel(groups, provider, model) {
      if (!Array.isArray(groups)) return undefined
      for (const group of groups) {
        if (group.id !== provider) continue
        const models = group.models || []
        for (const entry of models) if (entry.id === model) return entry
      }
      return undefined
    }

    /** Display text of one effort level: the catalog name when it has one, else its id. */
    function levelName(level) {
      return level && (level.name || level.id) ? (level.name || level.id) : ''
    }

    function EffortCycle(props) {
      const sessionId = props.targetSessionId !== undefined ? props.targetSessionId : props.sessionId
      const getDirectory = props.getDirectory
      const t = props.t

      // Addressed subagent sessions may not touch the model route.
      let isSubagent = false
      try {
        if (typeof props.useSession === 'function') {
          isSubagent = props.useSession(snapshot => Boolean(snapshot && snapshot.subagent))
        }
      } catch (_error) { isSubagent = false }

      const dir = React.useMemo(() => {
        try { return getDirectory(sessionId) } catch (_error) { return null }
      }, [sessionId, getDirectory])

      const subscribe = React.useCallback(cb => (dir ? dir.store.subscribe(cb) : () => {}), [dir])
      const getSnapshot = React.useCallback(() => (dir ? dir.store.getSnapshot() : null), [dir])
      const snap = React.useSyncExternalStore(subscribe, getSnapshot)

      React.useEffect(() => {
        if (!dir) return
        try { Promise.resolve(dir.load()).catch(() => {}) } catch (_error) { /* surfaced on the store */ }
      }, [dir])

      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)

      if (isSubagent || !dir || !snap) return null
      const current = snap.current
      if (!current || !current.provider || !current.model) return null

      const modelEntry = findModel(snap.groups, current.provider, current.model)
      const reasoning = modelEntry && modelEntry.reasoning
      const efforts = reasoning && Array.isArray(reasoning.efforts) ? reasoning.efforts : []
      // Nothing to cycle with fewer than two declared levels.
      if (efforts.length < 2) return null

      const declared = current.reasoningEffort
      const effective = declared !== undefined ? declared : reasoning.defaultEffort
      // Where the gauge sits: an explicit level wins; the model default also marks
      // a position when the catalog names it; "no preference" leaves it unmarked.
      let index = efforts.findIndex(level => level.id === effective)
      if (declared === undefined && index < 0) index = -1

      const currentLevel = index >= 0 ? efforts[index] : undefined
      const currentText = currentLevel
        ? levelName(currentLevel)
        : (t ? t('auto') : '自动')

      const nextIndex = index < 0 ? 0 : (index + 1) % efforts.length
      const nextLevel = efforts[nextIndex]
      const nextText = levelName(nextLevel)

      const selecting = busy || snap.status === 'selecting'
      const cycle = () => {
        if (selecting || !nextLevel) return
        setBusy(true)
        setError(null)
        const selection = { provider: current.provider, model: current.model, reasoningEffort: nextLevel.id }
        Promise.resolve(dir.select(selection)).then((result) => {
          if (result && result.ok === false) {
            const message = result.error && result.error.message ? result.error.message : String(result.error)
            setError(message)
          }
        }).catch((failure) => {
          setError(failure && failure.message ? failure.message : String(failure))
        }).finally(() => { setBusy(false) })
      }

      const hint = error
        ? (t ? t('failed', { message: error }) : '切换失败：' + error)
        : (t ? t('next', { next: nextText }) : '点击切到下一档：' + nextText)
      const ariaLabel = (t ? t('aria', { current: currentText }) : '思考档位：' + currentText)
        + ' · ' + hint

      // Gauge height grows with the level's position, so the chip's shape alone
      // says whether thinking is off, mid, or maxed.
      const ticks = efforts.map((level, i) => h('span', {
        key: 'tick' + i,
        className: 'dsh-ec-tick' + (index >= 0 && i <= index ? ' dsh-ec-lit' : ''),
        'aria-hidden': true,
        style: { height: (4 + Math.round(6 * (i / Math.max(1, efforts.length - 1)))) + 'px' },
      }))

      return h(React.Fragment, null,
        h('style', { key: 'style' }, CSS),
        h('button', {
          key: 'btn',
          type: 'button',
          className: 'dsh-ec-btn'
            + (currentLevel ? ' dsh-ec-active' : '')
            + (error ? ' dsh-ec-err' : ''),
          'aria-label': ariaLabel,
          title: hint,
          disabled: selecting,
          onMouseDown: event => event.preventDefault(),
          onClick: cycle,
        },
          h('span', { key: 'gauge', className: 'dsh-ec-gauge' }, ticks),
          h('span', { key: 'text', className: 'dsh-ec-text' }, currentText),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), 'effort-cycle: dictionaries')
        ctx.inject(['slots', 'modelDirectories'], (scope) => {
          scope.slots.inject('conversation.input.left', () => scope.slots.register({
            name: 'conversation.input.left',
            id: 'dsh-effort-cycle',
            // Right after dsh-thinking-toggle (order 5) when both are installed.
            order: 6,
            locale: NS,
            inject: (sessionId) => ({
              targetSessionId: sessionId,
              getDirectory: (sid) => scope.modelDirectories.directoryFor(sid),
            }),
          }, EffortCycle))
        })
      },
    }
  },
})
