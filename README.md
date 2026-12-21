# Skywake

**[Play Skywake in your browser](https://ddewaele.github.io/skywake/)**

![Skywake title screen showing a jet above a winding river at sunset](docs/screenshots/title.jpg)

**Five valleys. Three weapons. One leaking fuel tank, if you get hit.**

Fly low over the river, dodge incoming fire and make it to Midnight Delta. Every bend gives you a choice. Boost past a patrol, brake to line up a shot, or break away from the fight to catch a cyan fuel cell.

[Quick start](#quick-start) · [Graphics](#one-river-two-looks) · [Combat](#combat) · [Fuel emergencies](#fuel-emergencies) · [Menus](#between-flights) · [Controls](#controls)

## Quick start

Clone the project and run a local server with Python 3.

```sh
git clone https://github.com/ddewaele/skywake.git
cd skywake
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost:8080](http://127.0.0.1:8080/), choose **Start Flight** and press **Space** to fire. On a phone, drag to fly and tap **FIRE** with your other thumb. No packages or build step are required.

## One river, two looks

Press **G** or tap the graphics button during a flight. Both shots show the same bend in Sunset Pass at 710 metres. Your position, score, weapons and upgrades stay with you when you switch.

| Retro | Realistic |
| :---: | :---: |
| ![Retro Sunset Pass with neon palms and a striped sun](docs/screenshots/retro.jpg) | ![Realistic Sunset Pass with forested banks and mountain reflections](docs/screenshots/realistic.jpg) |
| Neon shorelines, angular peaks and a synthwave sunset | Textured aircraft, individual conifers and rippling reflections |

## Combat

![Twin cannons firing in Violet Narrows with an enemy aiming line, incoming rounds and an active shield](docs/screenshots/combat.jpg)

**Watch the targeting circle.** A gunner marks where it plans to shoot. Move away from the circle or take out the gunner before it fires. Your own rounds travel straight, even when the river turns.

| Key | Weapon | When to use it |
| :---: | --- | --- |
| **1** | Pulse | Fire fast, precise shots at a single target. |
| **2** | Twin | Cover a wider lane with two parallel shots. |
| **3** | Rail | Pierce armor or hit several targets in a line. Allow 0.8 seconds to recharge. |

Each press fires once. Hold boost for **178%** of cruising speed or brake down to **38%** to give yourself more time to aim.

## Fuel emergencies

| Fuel leak | Critical fuel |
| :---: | :---: |
| ![Amber fuel streaming from the left wing after a hit in Glacier Reach](docs/screenshots/leak.jpg) | ![Red alert overlay and a critical fuel warning at nine percent](docs/screenshots/alert.jpg) |

- **After a hit**, look for the amber trail from your wing. A leak drains an extra 1.8 percentage points per second. Shielded hits leave the tank intact.
- **At 25%**, a red overlay pulses across the screen and a two-tone alarm sounds. **At 10%**, the alarm speeds up.
- **Catch a cyan cell** to seal the leak and restore up to 32 fuel points. Reaching the next level also repairs the tank.

## Between flights

| Hangar | Difficulty |
| :---: | :---: |
| ![Hangar showing the aircraft preview, call sign, paint choices and starting weapons](docs/screenshots/hangar.jpg) | ![Difficulty menu with Easy, Normal and Hard patrol behavior](docs/screenshots/difficulty.jpg) |
| Set your call sign, paint and starting weapon. | Easy keeps enemies in their lanes. Normal adds patrols. Hard makes enemies weave faster and farther. |

| Level upgrades | Pause menu |
| :---: | :---: |
| ![Level clear menu offering Armor, Deflector, Heavy rounds and Fuel saver](docs/screenshots/upgrade.jpg) | ![Paused flight with Resume, Quit Flight, Hangar and High Scores](docs/screenshots/pause.jpg) |
| Pick an upgrade after each of the first four levels. | Choose **Quit Flight → Quit to menu** to abandon a run without recording its score. |

The campaign runs through **Sunset Pass → Glacier Reach → Ember Gorge → Violet Narrows → Midnight Delta**. Upgrades last for the current run. Your browser remembers your preferences and ten best scores for the site.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | A / D or ← / → | Drag sideways |
| Boost / brake | W / S or ↑ / ↓ | Drag up / down |
| Fire | Space | Tap FIRE |
| Cycle weapons | Q or select with 1–3 | Tap the weapon name |
| Pause / resume | P or Esc | Tap Ⅱ or Resume |
| Switch graphics | G | Tap Retro or Realistic |

## Under the hood

Skywake runs in a browser using Canvas 2D and Web Audio. The soundtrack, *Afterglow*, is a 64-bar synth arrangement played at 152 BPM. The browser synthesizes the drums, bass and lead as you fly.

| Files | What they do |
| --- | --- |
| [index.html](index.html) and [flight.css](flight.css) | Menus, flight instruments and touch controls |
| [game.js](game.js) | Flight physics, encounters, retro graphics, input and music |
| [realistic.js](realistic.js) | Perspective rendering, water reflections, terrain and aircraft |
| [vista.webp](vista.webp), [forest.webp](forest.webp), [trees.webp](trees.webp) and [jets.webp](jets.webp) | Artwork loaded for Realistic mode |

Serve the repository root on any static host. Keep the WebP files alongside the JavaScript files so the Realistic renderer can load them.
