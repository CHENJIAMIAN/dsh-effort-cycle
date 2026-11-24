/** Host half of the dsh-effort-cycle bundle; the Client module owns the button. */
export const name = 'dsh-effort-cycle'

/** Matches package.json. */
export const VERSION = '1.0.0'

/**
 * Host entry: nothing to do here — the button lives in the browser half.
 * @param ctx - Cordis context.
 */
export function apply(ctx) {
  ctx.logger?.('dsh-effort-cycle')?.info?.('[dsh-effort-cycle] host half is an empty shell; the UI is in the browser half')
}
