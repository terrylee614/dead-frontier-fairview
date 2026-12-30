# Dead Frontier: Fairview Holdout — Project Guide (`AGENTS.md`)

This file helps cloud **Remote Agents** and contributors immediately continue development with full design context.

## Vision & Aesthetic Direction
- Inspired by **2008 classic 2D Dead Frontier 1** (top-down 90° pre-rendered gritty horror) combined with **Resident Evil-style** mutated zombie archetypes.
- Palette: desaturated dirty wood/concrete floors, pitch-black structural walls (`#050505`) with AO shadows, persistent dense coagulated crimson blood splatters (`goreCanvas`), and classic top-left black serif `Weapon` / `Armour` HUD (with iconic `Steyr TMP`).
- Realistic gore: per-pixel 3D heightmap + Blinn-Phong normal-lit sprites for player, zombies, mutilated corpses (intact + decapitated), organic FBM blood pools, and severed limbs/skulls.

## Architecture (Zero External Dependencies)
- `server.py`: Python 3 `asyncio` HTTP + RFC 6455 WebSocket multiplayer server + SQLite marketplace (`fairview.db`). Supports `HOST` (default `0.0.0.0`), `PORT` (default `8080`), and `DB_PATH`.
- `public/js/data.js`: Professions (`soldier`, `police`, `athlete`, `doctor`, `scavenger`), weapons (including `wpn_tmp`), store loot pools, and zombie roster.
- `public/js/world.js`: Deterministic 8×8 city blocks with **4-lane wide main streets** and weighted random storefronts (**bit-identical LCG synced with `server.py`**):
  - Supermarket (~24%), Furniture (~20%), Toy Store (~18%), Pharmacy (~15%), Collapsed Ruins (~16%), Rare Gun Shop (~7%).
  - **Single-loot rule**: Each loot spot & floor pickup can only be looted **once per session** (no respawn) to force players to push across sectors.
- `public/js/textures.js`: Photo textures (`public/assets/dirty_wood_floor.jpg`, `dirty_street_concrete.jpg`), persistent `1600×1600` blood massacre `goreCanvas`, furniture sprites, and bootprints.
- `public/js/characters.js`: 3D normal-lit articulated survivor (armor tiers, lower-body independent legs, weapon stances, reload/melee animations), 8 zombie types, live limb severing, and mutilated corpses.
- `public/js/physics.js`: Multi-zone anatomical hitboxes (Headshot, Torso OBB, Limbs/Armor plates), swept ballistic projectiles (piercing + low cover shoot-over vs high walls), rigid-body impulse/mass, crowd separation, and explosive barrels.
- `public/js/audio.js`: Procedural Web Audio API soundscape — hollow desolate LFO wind with indoor/outdoor muffling, dread sub-drone, distant metal creaks/howls, slapback street echo, visceral flesh/skull-crack impacts, shotgun rack, footsteps, acid sizzle, and low-HP heartbeat.
- `public/js/renderer.js`, `public/js/game.js`, `public/js/ui.js`, `public/js/net.js`, `public/index.html`, `public/css/style.css`: Core loop, rendering, classic HUD, right-side 20-message Event Log (`#event-log-list`), and multiplayer WebSocket client (auto `wss://` on HTTPS).

## Zombie Roster (7 Core Archetypes + 2 Bosses)
- `t_zombie`: Standard slow T-Virus zombie (2.8× headshot weakspot; ~10% V-ACT mutation on non-headshot wounds).
- `crimson_head`: Fast mutated berserker (~8% spawn rate).
- `c_zombie`: C-Virus pale agile zombie that spits ranged gastric acid projectiles + corrosive ground puddles.
- `whopper`: Heavy high-HP tank resisting knockback.
- `bloodshot`: Mutates into raging speed on taking damage; performs high-speed pounce lunges.
- `cerberus`: Fast zombie dog/hellhound spawning in packs (3–4) on designated main road sectors.
- `boss_tyrant` / `boss_nemesis`: High-danger bosses with armored shoulders, charges, and ranged attacks.

## Important Rules When Editing
- Keep the deterministic LCG and wall/obstacle generation in `public/js/world.js` and `server.py` **strictly synchronized**.
- Do not commit `*.db` files or secrets (already listed in `.gitignore`).
- Deployment files: `Dockerfile`, `render.yaml`, `requirements.txt`.

## Verification Commands
- Python syntax: `python3 -m py_compile server.py`
- Run locally: `python3 server.py 8080`
- Health check: `GET /api/health`
