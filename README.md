# Skywake

A browser arcade flight game with five stages, upgrade choices and two graphics modes. Vanilla JavaScript, HTML Canvas and Web Audio. No build step or external dependencies.

## Run locally

From the repository root run `python3 -m http.server 8080 --bind 127.0.0.1` and open [Skywake](http://127.0.0.1:8080/). The repository root can also be served by a static web host.

## Fly

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | A/D or left/right | Drag sideways |
| Boost or brake | W/S or up/down | Drag up/down |
| Shoot | Space | Tap FIRE |
| Switch weapon | Q or 1–3 | Tap the weapon name |
| Pause | P or Escape | Tap pause |
| Switch graphics | G | Tap Retro or Realistic |

Pause and select **Quit Flight** to return to the main menu. Quitting discards the current run. High scores and preferences are stored locally in the browser.

Cyan fuel cells repair leaks and replenish fuel. Unshielded hits cause leaks. The fuel warning begins at 25% and becomes urgent at 10%. Choose Easy for fixed enemy lanes or Normal and Hard for moving enemies.

## Files

- `index.html` and `flight.css` provide the interface.
- `game.js` contains gameplay, retro rendering, music, input and sound effects.
- `realistic.js` draws the alternate landscape and aircraft using the included WebP assets.
