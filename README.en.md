# dsh-effort-cycle

English | [简体中文](README.md)

Adds a **thinking-level cycle button** to the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) composer: each click moves to the next thinking level the current model declares, wrapping around from the highest back to the lowest.

It is the companion to [dsh-thinking-toggle](https://github.com/CHENJIAMIAN/dsh-thinking-toggle) (which only flips on/off): this one walks every level.

```
off  →  low  →  high  →  max  →  off  →  …
```

## How it picks the next level

The level list is **not hard-coded**; it comes from whatever the current model declares (the same list the model menu shows):

- DeepSeek routes cycle through `off / low / high / max`;
- a gateway that only declares `off / high / max` cycles through exactly those three;
- a model that declares a single level shows **no button** — there is nothing to cycle.

The small ticks on the left of the button are the level gauge: how many are lit is which level you are on, so one glance tells you whether thinking is off, mid, or maxed without opening the menu.

## Usage

| Action | Result |
| --- | --- |
| One click | Moves to the model's next declared level; after the highest it returns to the first |

The tooltip spells out the next level ("Click for the next level: …"), so you do not have to open the model menu first.

## One state with the model menu

It reads the same per-session model directory the built-in model menu uses and submits through the same `session.selectModel` call, so:

- a switch here is immediately what the model menu shows, and vice versa;
- the choice is remembered as the default for later new sessions;
- after you pick a level by hand in the model menu, cycling continues from **that** level rather than restarting from the first.

## Install

Published on npm as `dsh-effort-cycle@1.0.0`. Pick one:

```powershell
# 1) install the npm package (recommended)
plugin_manager install_bundle --target dsh-effort-cycle

# 2) search "Effort cycle" in the plugin market / Discover

# 3) link a local checkout if you want to modify the code (hot-reloads on save)
plugin_manager install_bundle --target D:\GithubRepository\dsh-effort-cycle
```

Then **refresh the page once** (the browser half is plain JS, no build step).

## When the button is hidden

This is intentional, not a fault:

- the current model **declares no thinking levels** (not a reasoning model);
- the model declares only **one** level — cycling is meaningless;
- the session is an **addressed subagent** — that kind of session may not change the model route;
- no model has been chosen yet.

## How it works

A front-end-only bundle: no Host logic and no new session event types.

- Registers a React component into the `conversation.input.left` slot (`order: 6`, next to `dsh-thinking-toggle`'s `order: 5`);
- Reads the current session's model directory through the bundled `@deepseek-ai/dsh-client-ui-model-selection` service (`ctx.modelDirectories.directoryFor(sessionId)`);
- On click it takes the next level in that list and calls the directory's `select({ provider, model, reasoningEffort })`, which is `session.selectModel`.

Styles use only DSH theme tokens (`--dsw-alias-*`) and follow light/dark themes.

## Limitations

- Appears only in the Web GUI composer toolbar; terminal and headless surfaces do not have it.
- Depends on the bundled `dsh-client-ui-model-selection`; in a profile without it the button does not register (it never throws and blanks the slot).
- Level order is exactly the model's own declaration order, with no low-to-high re-sorting; for nearly every model that order already is low to high.
- Makes no network requests, reads no files, collects no data.

## Compatibility

Declares `engines.dsh: >=0.2.2-rc.5 <0.4.0`.

### Verification status (stated honestly)

- ✅ Syntax: `client.js` / `index.js` pass `node --check`; `package.json` and both locale files are valid JSON.
- ✅ Identity consistency: package name, the `cordis.patch.yml` id, and the `client.js` module id and slot id agree in all four places.
- ✅ Cycle logic: the algorithm was extracted and run against 5 cases, including the `max → off` wrap and a three-level model — all correct.
- ✅ Installation: installed into the local `desktop` profile and registered as a bundle without errors.
- ⚠️ **Not done: on-screen visual and click-through confirmation.** The development environment's DSH was restarting repeatedly with the port drifting, and the Web page needs a tokened URL, so no real screenshot of the button was captured and level cycling was not exercised in the UI. If what you see differs from the description above, please open an issue.

> For reference: the author's `dsh-thinking-toggle` and `dsh-session-switch` did receive on-screen verification.

## License

[MIT](LICENSE)
