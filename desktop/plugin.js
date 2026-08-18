/**
 * DeepSeek Balance — status-bar chip showing your DeepSeek API balance.
 *
 * Backend: ~/.hermes/plugins/deepseek-balance/ (plugin_api.py → GET /balance,
 * reads DEEPSEEK_API_KEY from the gateway environment, caches 5 min).
 *
 * Plain ESM, loaded uncompiled — UI is jsx() calls, not JSX syntax.
 * Only these imports resolve: @hermes/plugin-sdk, react, react/jsx-runtime.
 */

import { atom, cn, haptic, host, Tip, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'deepseek-balance'
const POLL_MS = 60_000 // light poll — the backend caches the API call for 5 min

// Module-level atom shared by the chip (and any future panel).
const $balance = atom(null) // { ok, balance, currency, error, checked_at }

function formatBalance(b) {
  if (!b || b.ok === false || b.balance == null) return '—'
  return `${b.currency} ${b.balance.toFixed(2)}`
}

function Chip() {
  const b = useValue($balance)

  const tone =
    !b || b.ok === false
      ? 'text-(--ui-text-quaternary)'
      : b.balance < 2
        ? 'text-(--ui-warning)'
        : 'text-(--ui-text-tertiary)'

  const tip = !b
    ? 'DeepSeek — carregando saldo…'
    : b.ok === false
      ? `DeepSeek — saldo indisponível: ${b.error || 'erro'}`
      : b.checked_at
        ? `DeepSeek API — saldo: ${formatBalance(b)} :: atualizado ${new Date(b.checked_at * 1000).toLocaleTimeString()}`
        : `DeepSeek API — saldo: ${formatBalance(b)}`

  return jsx(Tip, {
    label: tip,
    children: jsx('button', {
      className: cn(
        'inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem] transition-colors',
        tone,
        'hover:bg-(--chrome-action-hover) hover:text-foreground'
      ),
      type: 'button',
      onClick: () => {
        haptic('tap')
        host.notify({
          kind: b && b.ok === false ? 'error' : 'info',
          message:
            b && b.ok === false
              ? `DeepSeek: saldo indisponível (${b.error || 'erro'})`
              : `DeepSeek: saldo ${formatBalance(b)}`
        })
      },
      children: jsxs('span', {
        className: 'inline-flex items-center gap-1',
        children: [
          jsx('span', { className: 'opacity-70', children: 'DeepSeek ·' }),
          jsx('span', { children: formatBalance(b) })
        ]
      })
    })
  })
}

export default {
  id: ID, // must match the folder name
  name: 'DeepSeek Balance',
  register(ctx) {
    let timer = null
    let disposed = false

    const refresh = async () => {
      if (disposed) return
      try {
        const data = await ctx.rest('/balance', { timeoutMs: 20_000 })
        if (!disposed) $balance.set(data)
      } catch (e) {
        if (!disposed) $balance.set({ ok: false, error: String((e && e.message) || e) })
      }
    }

    // Refresh immediately on load, then every minute (backend caches 5 min,
    // so this is cheap). The timer is owned by this registration and torn
    // down on hot reload, so a reload always re-fetches against the current
    // gateway — no stale "backend not mounted yet" state survives.
    refresh()
    timer = setInterval(refresh, POLL_MS)

    ctx.onDispose(() => {
      disposed = true
      if (timer) clearInterval(timer)
    })

    // A status-bar chip, right side — next to the model/gateway pills.
    ctx.register({
      id: 'chip',
      area: 'statusBar.right',
      order: 120,
      render: () => jsx(Chip, {})
    })
  }
}
