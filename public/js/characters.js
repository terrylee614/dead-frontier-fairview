// ============================================================================
// DEAD FRONTIER (2008 CLASSIC HORROR EDITION) — 3D Normal-Lit Character & Gore Engine
// Bakes true alpha-transparent, per-pixel 3D heightmap + surface-normal-lit
// top-down human & zombie anatomical sprites (diffuse + AO + wet gore specular),
// plus live battle-damage wounds, severable arms, weapon stances & bloody corpses!
// ============================================================================

class RealisticCharacterRenderer {
  constructor() {
    this.baked = false;
    this.survivorTorsos = {}; // none, arm_jacket, arm_kevlar, arm_exomesh
    this.survivorHead = null;
    this.bootSprite = null;
    this.zombieSprites = {}; // t_zombie, crimson_head, c_zombie, whopper, bloodshot, cerberus, boss_tyrant, boss_nemesis
    this.corpseSprites = {}; // type -> { posesIntact: [p0, p1], posesHeadless: [p0, p1] }
    this.bloodPoolSprites = []; // 4 organic FBM-warped dark coagulated arterial blood pools
    this.toxicPoolSprite = null;
    this.gibSprites = {}; // skull, limb, ribs, viscera
  }

  ensureBaked() {
    if (this.baked) return;
    this.baked = true;

    // Bake 3D-lit Survivor Torsos (4 armor tiers) & Head + Combat Boot
    this.survivorTorsos.none = this._bake3DTorso(64, [62, 58, 52], "shirt");
    this.survivorTorsos.arm_jacket = this._bake3DTorso(64, [30, 25, 22], "leather");
    this.survivorTorsos.arm_kevlar = this._bake3DTorso(64, [48, 54, 42], "kevlar");
    this.survivorTorsos.arm_exomesh = this._bake3DTorso(64, [40, 44, 48], "exo");
    this.survivorHead = this._bake3DHumanHead(44);
    this.bootSprite = this._bakeCombatBoot();

    // Bake 3D-lit Anatomical Zombie Bodies, Heads & Mutilated Corpses (7 RE x DF Archetypes + 2 Bosses)
    const zConfigs = {
      t_zombie: { size: 72, r: 16, skin: [116, 120, 104], cloth: [44, 48, 44], mode: "tattered" },
      crimson_head: { size: 72, r: 16, skin: [162, 46, 40], cloth: [52, 26, 26], mode: "flayed" },
      c_zombie: { size: 74, r: 16, skin: [152, 158, 150], cloth: [48, 54, 58], mode: "cvirus" },
      whopper: { size: 104, r: 26, skin: [138, 122, 102], cloth: [56, 48, 40], mode: "bloater" },
      bloodshot: { size: 76, r: 17, skin: [175, 24, 30], cloth: [68, 16, 20], mode: "crimson" },
      cerberus: { size: 68, r: 13, skin: [118, 38, 32], cloth: [78, 22, 18], mode: "hound" },
      boss_tyrant: { size: 122, r: 31, skin: [136, 142, 136], cloth: [24, 26, 29], mode: "tyrant" },
      boss_nemesis: { size: 140, r: 36, skin: [112, 56, 52], cloth: [20, 18, 19], mode: "behemoth" },
    };

    for (const [zkey, cfg] of Object.entries(zConfigs)) {
      this.zombieSprites[zkey] = {
        torso: this._bake3DZombieTorso(cfg),
        head: this._bake3DZombieHead(cfg),
        armL: this._bake3DZombieArm(cfg, -1),
        armR: this._bake3DZombieArm(cfg, 1),
        cfg,
      };
      this.corpseSprites[zkey] = {
        posesIntact: [this._bake3DCorpse(cfg, false, 0), this._bake3DCorpse(cfg, false, 1)],
        posesHeadless: [this._bake3DCorpse(cfg, true, 0), this._bake3DCorpse(cfg, true, 1)],
      };
    }

    for (let i = 0; i < 4; i++) {
      this.bloodPoolSprites.push(this._bakeOrganicBloodPool(96, i * 37 + 11, false));
    }
    this.toxicPoolSprite = this._bakeOrganicBloodPool(96, 99, true);
    this.gibSprites = {
      skull: this._bake3DGib("skull"),
      limb: this._bake3DGib("limb"),
      viscera: this._bake3DGib("viscera"),
    };
  }

  _hash(x, y) {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  _fbm(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = this._hash(ix, iy);
    const b = this._hash(ix + 1, iy);
    const c = this._hash(ix, iy + 1);
    const d = this._hash(ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // Generic per-pixel 3D heightmap -> normal -> Blinn-Phong + Wet Specular baker
  _shadeHeightmap(size, evalPixel) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(size, size);
    const data = img.data;

    const hMap = new Float32Array(size * size);
    const mask = new Uint8Array(size * size);
    const rMap = new Float32Array(size * size);
    const gMap = new Float32Array(size * size);
    const bMap = new Float32Array(size * size);
    const glossMap = new Float32Array(size * size);

    const half = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const res = evalPixel(x - half, y - half, x, y);
        if (res && res.a > 0) {
          mask[idx] = Math.min(255, Math.round(res.a * 255));
          hMap[idx] = res.h;
          rMap[idx] = res.r;
          gMap[idx] = res.g;
          bMap[idx] = res.b;
          glossMap[idx] = res.gloss || 0;
        }
      }
    }

    // Key light from top-front-left (classic 2008 DF1 pre-rendered 3D lighting)
    const lx = 0.38;
    const ly = -0.44;
    const lz = 0.81;

    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const idx = y * size + x;
        const a = mask[idx];
        if (a === 0) continue;

        const dhdx = (hMap[idx + 1] - hMap[idx - 1]) * 0.5;
        const dhdy = (hMap[idx + size] - hMap[idx - size]) * 0.5;
        let nx = -dhdx * 1.55;
        let ny = -dhdy * 1.55;
        let nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        // Diffuse + deep crevice ambient occlusion
        const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
        const ao = Math.min(1, 0.35 + Math.max(0, hMap[idx]) * 0.065);
        const diff = (0.22 + ndotl * 0.88) * ao;

        // Wet blood / leather specular highlight
        let spec = 0;
        if (glossMap[idx] > 0) {
          const hz = (lz + 1.0);
          const hLen = Math.hypot(lx, ly, hz);
          const ndoth = Math.max(0, (nx * lx + ny * ly + nz * hz) / hLen);
          spec = Math.pow(ndoth, 16) * glossMap[idx] * 145;
        }

        const p = idx * 4;
        data[p] = Math.min(255, Math.max(0, rMap[idx] * diff + spec));
        data[p + 1] = Math.min(255, Math.max(0, gMap[idx] * diff + spec * 0.82));
        data[p + 2] = Math.min(255, Math.max(0, bMap[idx] * diff + spec * 0.82));
        data[p + 3] = a;
      }
    }

    ctx.putImageData(img, 0, 0);
    return c;
  }

  // ==========================================================================
  // 3D-Lit Survivor Anatomical Sprites
  // ==========================================================================
  _bake3DTorso(size, baseRGB, style) {
    return this._shadeHeightmap(size, (dx, dy) => {
      // Facing +X: dx is front-back (-11..+11), dy is left-right shoulders (-17..+17)
      const rx = 11.5;
      const ry = 16.5;
      // Anatomical shoulder curve (wider at deltoids, tapered slightly at waist/chest)
      const taper = 1 - Math.max(0, -dx) * 0.015;
      const norm = (dx * dx) / (rx * rx) + (dy * dy) / ((ry * taper) * (ry * taper));
      if (norm > 1.0) return null;

      const edge = Math.min(1, (1 - norm) * 5.5);
      const wrinkle = this._fbm(dx * 0.35 + 20, dy * 0.35 + 20) * 2.4;
      // Muscular deltoid & trapezius height domes
      const shoulderBump = Math.exp(-((Math.abs(dy) - 10.5) ** 2) / 18) * 3.2;
      let h = Math.sqrt(Math.max(0, 1 - norm)) * 11 + shoulderBump + wrinkle;

      let [r, g, b] = baseRGB;
      let gloss = style === "leather" ? 0.38 : 0.08;

      if (style === "kevlar") {
        // Ribbed horizontal ballistic vest plates + dark harness straps
        const plate = Math.sin(dy * 0.9) * 0.8;
        h += plate;
        if (Math.abs(dy) > 12.5) {
          // Dark undershirt sleeves on outer deltoids
          r = 28; g = 28; b = 30;
        } else if (Math.abs(Math.abs(dy) - 6.5) < 1.6) {
          // Webbing straps
          r = 26; g = 29; b = 24;
          h += 1.1;
        }
      } else if (style === "exo") {
        const panel = Math.cos(dx * 0.65) * Math.cos(dy * 0.55);
        h += panel * 1.4;
        gloss = 0.48;
        if (panel > 0.35) {
          r += 18; g += 22; b += 26;
        }
      } else if (style === "leather") {
        // Worn leather jacket collar & seam along spine
        if (dx < -3 && Math.abs(dy) < 1.2) h += 1.2;
        if (dx > 3 && Math.abs(dy) < 6.5) {
          // Dark shirt under open jacket collar
          r = 44; g = 42; b = 38;
          h -= 1.8;
        }
      }

      // Grime & dried blood specks on survivor shoulders
      const grime = this._fbm(dx * 0.7 + 9, dy * 0.7 + 3);
      if (grime > 0.74) {
        r = r * 0.55 + 32;
        g *= 0.45;
        b *= 0.45;
      }

      return { r, g, b, h, a: edge, gloss };
    });
  }

  _bake3DHumanHead(size) {
    return this._shadeHeightmap(size, (dx, dy) => {
      // Cranium + subtle nose bridge facing +X
      const nose = dy > -2.4 && dy < 2.4 && dx > 6 && dx < 10.2 ? 1 - Math.abs(dy) / 2.4 : 0;
      const r = 8.4 + nose * 1.4;
      const d2 = dx * dx + dy * dy;
      if (d2 > r * r) return null;

      const norm = d2 / (r * r);
      const edge = Math.min(1, (1 - norm) * 6);
      let h = Math.sqrt(Math.max(0, 1 - norm)) * 9.5;

      // Hair covers top/back of cranium; forehead & nose skin visible at front (+dx)
      const hairLine = 3.8 + (this._fbm(dy * 0.8, dx * 0.8) - 0.5) * 2.2;
      if (dx < hairLine) {
        // Textured dark tousled hair strands
        const strands = this._fbm(dx * 1.3 + 40, dy * 1.3 + 40);
        h += strands * 1.8;
        const shade = 26 + strands * 22;
        return { r: shade + 4, g: shade, b: shade - 3, h, a: edge, gloss: 0.16 };
      } else {
        // Gritty weathered skin tone on forehead/brow/nose
        const pores = this._fbm(dx * 1.1, dy * 1.1) * 10;
        return { r: 158 + pores, g: 126 + pores * 0.8, b: 102 + pores * 0.7, h, a: edge, gloss: 0.12 };
      }
    });
  }

  _bakeCombatBoot() {
    const c = document.createElement("canvas");
    c.width = 22;
    c.height = 14;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#141312";
    ctx.beginPath();
    ctx.ellipse(11, 7, 8.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b2723";
    ctx.beginPath();
    ctx.ellipse(12, 7, 6.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }

  // ==========================================================================
  // 3D-Lit Mutated Horror Zombie Anatomical Sprites
  // ==========================================================================
  _bake3DZombieTorso(cfg) {
    const S = cfg.size;
    const R = cfg.r;
    return this._shadeHeightmap(S, (dx, dy) => {
      if (cfg.mode === "hound") {
        // Elongated quadruped ribcage & haunches along X axis!
        const rx = R * 1.35;
        const ry = R * 0.68 * (1 + Math.sin(dx * 0.18) * 0.16);
        const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (norm > 1) return null;
        const edge = Math.min(1, (1 - norm) * 5.5);
        // Exposed spine vertebrae bumps & rib striations!
        const ribs = Math.cos(dx * 1.15) * (Math.abs(dy) > 2 ? 1.8 : 0.4);
        const spine = Math.abs(dy) < 2.2 ? 2.6 + Math.cos(dx * 1.4) * 1.1 : 0;
        const h = Math.sqrt(Math.max(0, 1 - norm)) * 8.5 + ribs + spine;

        let r = cfg.skin[0], g = cfg.skin[1], b = cfg.skin[2];
        if (spine > 2.2 && Math.cos(dx * 1.4) > 0.2) {
          // Exposed bloody white bone vertebrae!
          r = 175; g = 158; b = 140;
        }
        return { r, g, b, h, a: edge, gloss: 0.55 };
      }

      // Bipedal hunched zombie torso
      const warp = (this._fbm(dx * 0.16 + 7, dy * 0.16 + 11) - 0.5) * (cfg.mode === "bloater" ? 0.34 : 0.16);
      const rx = R * (cfg.mode === "bloater" ? 0.96 : 0.76) * (1 + warp);
      const ry = R * 1.04 * (1 - warp * 0.6);
      const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (norm > 1) return null;

      const edge = Math.min(1, (1 - norm) * 5.5);
      const fleshNoise = this._fbm(dx * 0.38 + 31, dy * 0.38 + 17);
      let h = Math.sqrt(Math.max(0, 1 - norm)) * (R * 0.62) + fleshNoise * 3.2;

      let [r, g, b] = cfg.cloth;
      let gloss = 0.15;

      // Torn ragged shirt revealing necrotic skin, blood & ribs
      if (fleshNoise > 0.52 || cfg.mode === "flayed" || cfg.mode === "bloater" || cfg.mode === "flaming") {
        [r, g, b] = cfg.skin;
        gloss = 0.42;
      }

      // Deep coagulated arterial blood soaking front chest & shoulders
      const bloodPatch = this._fbm(dx * 0.28 + 88, dy * 0.28 + 44);
      if (bloodPatch > 0.48 && cfg.mode !== "bloater" && cfg.mode !== "flaming") {
        r = 78 + bloodPatch * 32;
        g = 6;
        b = 9;
        gloss = 0.72; // Wet glistening blood specular!
      }

      if (cfg.mode === "bloater") {
        // Whopper: Massive thick folds of heavy flesh & stretch marks!
        const fold = Math.sin(dx * 0.35) * Math.cos(dy * 0.35);
        h += fold * 3.8;
        gloss = 0.45;
      } else if (cfg.mode === "cvirus") {
        // Bleached decaying C-Virus flesh with glowing green-yellow acid veins!
        const vein = this._fbm(dx * 0.52 + 12, dy * 0.52 + 19);
        if (vein > 0.65) {
          r = 135; g = 198; b = 62;
          gloss = 0.82;
        }
      } else if (cfg.mode === "tyrant") {
        // T-103 Tyrant dark heavy leather trenchcoat + exposed beating heart core!
        r = 24; g = 26; b = 28;
        gloss = 0.48;
        if (dx > 2 && dy > 2 && dy < 9) {
          // Exposed Tyrant heart weakspot on chest!
          r = 175; g = 24; b = 28;
          h += 2.6;
          gloss = 0.88;
        }
      } else if (cfg.mode === "crimson" || cfg.mode === "behemoth") {
        // Bloodshot raw striated red muscle fibers OR Nemesis black bio-leather coat + stitches
        if (cfg.mode === "behemoth") {
          r = 22; g = 20; b = 22;
          if (Math.abs(dy) > R * 0.52) {
            h += 3.8;
            r = 46; g = 42; b = 44;
          }
          if (Math.abs(dx - 3) < 2) {
            // Surgical staples / bio-harness
            r = 135; g = 115; b = 90;
          }
          gloss = 0.58;
        } else {
          // Bloodshot glistening skinless red muscle fibers!
          const muscle = Math.sin(dy * 1.2 + dx * 0.45) * 1.6;
          h += muscle;
          gloss = 0.82;
        }
      }

      return { r, g, b, h, a: edge, gloss };
    });
  }

  _bake3DZombieHead(cfg) {
    const headR = cfg.r * (cfg.r >= 30 ? 0.42 : 0.48);
    const S = Math.ceil(headR * 3.2);
    return this._shadeHeightmap(S, (dx, dy) => {
      const rx = cfg.mode === "hound" ? headR * 1.38 : headR * 1.05;
      const ry = cfg.mode === "hound" ? headR * 0.76 : headR * 0.95;
      const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (norm > 1) return null;

      const edge = Math.min(1, (1 - norm) * 6);
      const rot = this._fbm(dx * 0.55 + 13, dy * 0.55 + 29);
      let h = Math.sqrt(Math.max(0, 1 - norm)) * headR * 0.95 + rot * 1.8;

      let [r, g, b] = cfg.skin;
      let gloss = 0.28;

      // Sunken dark necrotic eye sockets & bloody jaw at front (+dx)
      const eyeDistL = Math.hypot(dx - rx * 0.48, dy + ry * 0.38);
      const eyeDistR = Math.hypot(dx - rx * 0.48, dy - ry * 0.38);
      if (eyeDistL < headR * 0.24 || eyeDistR < headR * 0.24) {
        h -= 2.8;
        r = cfg.mode === "flaming" ? 255 : 22;
        g = cfg.mode === "flaming" ? 180 : 8;
        b = 8;
      } else if (dx > rx * 0.55) {
        // Blood-drenched mouth / bared teeth
        r = 88; g = 8; b = 10;
        gloss = 0.75;
      } else if (dx < 0 && rot > 0.52 && cfg.mode !== "crimson") {
        // Patchy matted filthy hair & exposed skull scalp patches
        r = 26; g = 24; b = 21;
      }

      return { r, g, b, h, a: edge, gloss };
    });
  }

  _bake3DZombieArm(cfg, side) {
    const len = Math.round(cfg.r * 1.35);
    const W = len + 14;
    const H = Math.max(18, Math.round(cfg.r * 0.95));
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    const cy = H / 2;
    const thick = Math.max(3.5, cfg.r * 0.26);
    const [sr, sg, sb] = cfg.skin;

    // Drop shadow
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = thick + 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(4, cy + 1);
    ctx.quadraticCurveTo(len * 0.55, cy + side * 3, len, cy + side * 1);
    ctx.stroke();

    // Muscle/bone shaded limb
    ctx.strokeStyle = `rgb(${sr},${sg},${sb})`;
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(4, cy);
    ctx.quadraticCurveTo(len * 0.55, cy + side * 2.5, len, cy);
    ctx.stroke();

    // Highlight ridge along upper forearm
    ctx.strokeStyle = `rgba(${Math.min(255, sr + 40)},${Math.min(255, sg + 35)},${Math.min(255, sb + 30)},0.45)`;
    ctx.lineWidth = thick * 0.38;
    ctx.stroke();

    // Splayed bloody clawed fingers!
    ctx.strokeStyle = "#5c0508";
    ctx.lineWidth = 1.6;
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(len - 1, cy + f * 1.8);
      ctx.lineTo(len + 5.5, cy + f * 3.2 - side * 0.8);
      ctx.stroke();
    }
    return c;
  }

  // Point-to-segment distance helper for 3D anatomical capsule heightmaps
  _segDist(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const len2 = vx * vx + vy * vy;
    let t = len2 > 0.0001 ? (wx * vx + wy * vy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + vx * t;
    const cy = ay + vy * t;
    return { d: Math.hypot(px - cx, py - cy), t };
  }

  // ==========================================================================
  // Photorealistic 3D Normal-Lit Sprawled Mutilated Cadaver & Gore Baker
  // Uses per-pixel 3D capsule anatomy + multi-octave FBM flesh tearing + wet
  // Blinn-Phong blood specular — ZERO flat cartoon circles or stick lines!
  // ==========================================================================
  _bake3DCorpse(cfg, headless, poseVariant = 0) {
    const R = cfg.r;
    const S = Math.min(168, Math.ceil(R * 4.8 + 20));
    const seedOff = (poseVariant * 53 + R * 7) % 97;
    const flip = poseVariant === 1 ? -1 : 1;

    return this._shadeHeightmap(S, (dx, dy) => {
      const n1 = this._fbm(dx * 0.22 + seedOff, dy * 0.22 + 17);
      const n2 = this._fbm(dx * 0.55 + 41 + seedOff, dy * 0.55 + 23);
      const warpX = dx + (n1 - 0.5) * (R * 0.28);
      const warpY = dy + (n2 - 0.5) * (R * 0.28);

      // Quadruped Cerberus / Hellhound Mutilated Carcass
      if (cfg.mode === "hound") {
        const body = this._segDist(warpX, warpY, -R * 0.9, 0, R * 0.75, flip * 1.5);
        const leg1 = this._segDist(dx, dy, -R * 0.7, R * 0.2, -R * 1.45, R * 0.95);
        const leg2 = this._segDist(dx, dy, -R * 0.5, -R * 0.2, -R * 1.2, -R * 0.85);
        const leg3 = this._segDist(dx, dy, R * 0.5, R * 0.2, R * 1.25, R * 0.98);
        const leg4 = this._segDist(dx, dy, R * 0.4, -R * 0.2, R * 1.05, -R * 0.8);
        const snout = headless
          ? { d: 999 }
          : this._segDist(warpX, warpY, R * 0.75, flip * 1.5, R * 1.48, flip * 2.5);

        let h = 0;
        let r = cfg.skin[0] * 0.72;
        let g = cfg.skin[1] * 0.65;
        let b = cfg.skin[2] * 0.65;
        let gloss = 0.62;
        let alpha = 0;

        const bodyR = R * 0.66;
        if (body.d < bodyR) {
          const u = 1 - (body.d / bodyR) ** 2;
          h = Math.sqrt(u) * (R * 0.55) + n2 * 2.2;
          alpha = Math.min(1, u * 5);
          // Exposed shattered white ribcage & dark arterial gore cavity
          if (body.d < bodyR * 0.58 && Math.abs(dx) < R * 0.65) {
            const ribWave = Math.cos(dx * 1.25);
            if (ribWave > 0.38 && n2 > 0.35) {
              r = 168; g = 148; b = 132; // Bloody bone rib
              h += 1.5;
              gloss = 0.35;
            } else {
              r = 62 + n2 * 28; g = 4; b = 7; // Wet dark viscera
              h *= 0.62;
              gloss = 0.92;
            }
          }
        }

        const limbR = R * 0.22;
        for (const lg of [leg1, leg2, leg3, leg4]) {
          if (lg.d < limbR) {
            const u = 1 - (lg.d / limbR) ** 2;
            const lh = Math.sqrt(u) * 3.8 + n2;
            if (lh > h) {
              h = lh;
              r = 68; g = 16; b = 16;
              gloss = 0.55;
            }
            alpha = Math.max(alpha, Math.min(1, u * 5));
          }
        }

        const headR = R * 0.42;
        if (snout.d < headR) {
          const u = 1 - (snout.d / headR) ** 2;
          const hh = Math.sqrt(u) * 5.2 + n1 * 1.4;
          if (hh > h) {
            h = hh;
            r = 82; g = 24; b = 22;
          }
          alpha = Math.max(alpha, Math.min(1, u * 5));
        } else if (headless) {
          // Shattered bloody neck stump & skull splinters
          const neckD = Math.hypot(warpX - R * 0.85, warpY - flip * 1.5);
          if (neckD < R * 0.45 && n2 > 0.28) {
            alpha = Math.max(alpha, 0.92);
            h = Math.max(h, 2.6 * n2);
            if (n2 > 0.68) {
              r = 172; g = 154; b = 138;
            } else {
              r = 76; g = 4; b = 7; gloss = 0.95;
            }
          }
        }

        if (alpha <= 0.02) return null;
        return { r, g, b, h, a: alpha, gloss };
      }

      // Bipedal Humanoid / Mutant / Boss Sprawled Cadaver
      // Asymmetric bent knees, twisted hips, splayed arms & torn open torso
      const hipX = -R * 0.35;
      const shX = R * 0.42;
      const torsoSeg = this._segDist(warpX, warpY, hipX, -flip * 1.2, shX, flip * 1.4);

      // Left & Right Bent Legs (thigh -> knee -> boot)
      const kneeLX = -R * 0.98, kneeLY = -R * 0.56 * flip;
      const footLX = -R * 1.62, footLY = -R * 0.34 * flip;
      const kneeRX = -R * 1.05, kneeRY = R * 0.48 * flip;
      const footRX = -R * 1.58, footRY = R * 0.88 * flip;

      const thighL = this._segDist(dx, dy, hipX, -R * 0.26 * flip, kneeLX, kneeLY);
      const shinL = this._segDist(dx, dy, kneeLX, kneeLY, footLX, footLY);
      const thighR = this._segDist(dx, dy, hipX, R * 0.26 * flip, kneeRX, kneeRY);
      const shinR = this._segDist(dx, dy, kneeRX, kneeRY, footRX, footRY);

      // Left & Right Contorted Arms (elbow bend)
      const elbLX = R * 0.68, elbLY = -R * 0.86 * flip;
      const handLX = R * 1.24, handLY = -R * 0.64 * flip;
      const elbRX = R * 0.25, elbRY = R * 0.94 * flip;
      const handRX = -R * 0.22, handRY = R * 1.28 * flip;

      const uArmL = this._segDist(dx, dy, shX, -R * 0.46 * flip, elbLX, elbLY);
      const fArmL = this._segDist(dx, dy, elbLX, elbLY, handLX, handLY);
      const uArmR = this._segDist(dx, dy, shX, R * 0.46 * flip, elbRX, elbRY);
      const fArmR = poseVariant === 1 ? { d: 999 } : this._segDist(dx, dy, elbRX, elbRY, handRX, handRY);

      let alpha = 0;
      let h = 0;
      let r = 30, g = 28, b = 26;
      let gloss = 0.18;

      // 1. Legs (frayed blood-stained trousers + dark boots)
      const legR = Math.max(3.6, R * 0.25);
      for (const seg of [thighL, shinL, thighR, shinR]) {
        if (seg.d < legR) {
          const u = 1 - (seg.d / legR) ** 2;
          const lh = Math.sqrt(u) * (legR * 1.1) + n2 * 1.3;
          if (lh > h) {
            h = lh;
            const isBoot = (seg === shinL || seg === shinR) && seg.t > 0.72;
            if (isBoot) {
              r = 18; g = 17; b = 16; gloss = 0.3;
            } else {
              // Tattered dark trousers with coagulated blood smears
              const tear = n1 > 0.66;
              r = tear ? cfg.skin[0] * 0.68 : 28 + n2 * 12;
              g = tear ? cfg.skin[1] * 0.55 : 29 + n2 * 10;
              b = tear ? cfg.skin[2] * 0.55 : 31 + n2 * 10;
              if (n2 > 0.62) { r = 56; g = 5; b = 7; gloss = 0.65; }
            }
          }
          alpha = Math.max(alpha, Math.min(1, u * 5.5));
        }
      }

      // 2. Arms (necrotic mottled flesh & bloody hands / severed bone stump)
      const armR = Math.max(3.0, R * 0.2);
      for (const seg of [uArmL, fArmL, uArmR, fArmR]) {
        if (seg.d < armR) {
          const u = 1 - (seg.d / armR) ** 2;
          const ah = Math.sqrt(u) * (armR * 1.05) + n2 * 1.1;
          if (ah > h) {
            h = ah;
            r = cfg.skin[0] * 0.74;
            g = cfg.skin[1] * 0.72;
            b = cfg.skin[2] * 0.7;
            gloss = 0.32;
            if (seg.t > 0.68 || n1 > 0.58) {
              // Blood-drenched forearm/claws
              r = 72; g = 6; b = 9; gloss = 0.78;
            }
          }
          alpha = Math.max(alpha, Math.min(1, u * 5.5));
        }
      }

      // 3. Sprawled Shredded Torso & Gaping Eviscerated Chest/Abdomen Cavity!
      const torsoR = R * (cfg.mode === "bloater" ? 0.88 : 0.64);
      if (torsoSeg.d < torsoR) {
        const u = 1 - (torsoSeg.d / torsoR) ** 2;
        let th = Math.sqrt(u) * (torsoR * 0.82) + n1 * 2.6 + n2 * 1.4;
        let tr = cfg.cloth[0] * 0.82;
        let tg = cfg.cloth[1] * 0.82;
        let tb = cfg.cloth[2] * 0.82;
        let tGloss = 0.16;

        // Shredded shirt revealing necrotic skin
        if (n1 > 0.48 || cfg.mode === "flayed" || cfg.mode === "crimson" || cfg.mode === "bloater") {
          tr = cfg.skin[0] * 0.75;
          tg = cfg.skin[1] * 0.72;
          tb = cfg.skin[2] * 0.7;
          tGloss = 0.38;
        }

        // Visceral irregular blown-open chest/gut cavity (NO straight cartoon bars!)
        const cavDist = Math.hypot((warpX - R * 0.05) * 0.85, (warpY - flip * 0.8) * 1.15);
        if (cavDist < torsoR * 0.68) {
          th *= 0.55 + n2 * 0.35; // Collapsed sunken chest cavity!
          const ribArc = Math.sin(dx * 1.18 + warpY * 0.18);
          if (cavDist > torsoR * 0.36 && ribArc > 0.45 && n2 > 0.34) {
            // Jagged broken blood-stained rib bone tips protruding from flesh!
            tr = 174; tg = 152; tb = 134;
            th += 2.1;
            tGloss = 0.35;
          } else if (cfg.mode === "cvirus") {
            // C-Virus pale necrotic acid-corroded viscera
            tr = 74 + n2 * 45; tg = 118 + n2 * 55; tb = 32;
            tGloss = 0.9;
          } else {
            // Coiled glistening dark-crimson viscera & clotted arterial blood!
            const coil = Math.sin(dx * 0.85 + n1 * 5) * Math.cos(dy * 0.85 + n2 * 5);
            th += coil * 1.6;
            tr = 54 + (coil + 1) * 26;
            tg = 3 + Math.max(0, coil) * 6;
            tb = 5 + Math.max(0, coil) * 8;
            tGloss = 0.95;
          }
        }

        if (th > h) {
          h = th; r = tr; g = tg; b = tb; gloss = tGloss;
        }
        alpha = Math.max(alpha, Math.min(1, u * 6));
      }

      // 4. Necrotic Head OR Brutal Shattered Cranial Base / Brain Splatter (Headshot!)
      const headCX = shX + R * 0.56;
      const headCY = flip * 2.2;
      const headR = R * 0.42;

      if (!headless) {
        const hd = Math.hypot((warpX - headCX) * 0.95, (warpY - headCY) * 1.08);
        if (hd < headR) {
          const u = 1 - (hd / headR) ** 2;
          const hh = Math.sqrt(u) * (headR * 0.92) + n2 * 1.4;
          if (hh >= h) {
            h = hh;
            r = cfg.skin[0] * 0.74;
            g = cfg.skin[1] * 0.72;
            b = cfg.skin[2] * 0.7;
            gloss = 0.28;
            // Sunken dark hollow eye & blood-pooled jaw turned sideways
            if (Math.hypot(dx - headCX - headR * 0.25, dy - headCY + headR * 0.22) < headR * 0.26) {
              h -= 2.2; r = 16; g = 4; b = 5;
            } else if (n1 > 0.54) {
              r = 68; g = 5; b = 8; gloss = 0.82;
            }
          }
          alpha = Math.max(alpha, Math.min(1, u * 6));
        }
      } else {
        // Shattered decapitated neck stump + jagged skull splinters & blown-out gore fan!
        const stumpD = Math.hypot(warpX - (shX + R * 0.34), warpY - flip * 1.8);
        if (stumpD < headR * 1.15) {
          const splatterMask = n1 * 0.6 + n2 * 0.55 - (stumpD / (headR * 1.15)) * 0.72;
          if (splatterMask > 0.16) {
            const sh = Math.max(1.2, splatterMask * 5.5);
            if (sh > h) {
              h = sh;
              if (n2 > 0.72 && stumpD > headR * 0.35) {
                // Jagged white skull bone shard
                r = 178; g = 158; b = 140; gloss = 0.3;
              } else if (n1 > 0.62) {
                // Greyish-pink brain tissue pulp
                r = 128; g = 56; b = 62; gloss = 0.88;
              } else {
                // Deep clotted arterial neck gore
                r = 58; g = 3; b = 5; gloss = 0.96;
              }
            }
            alpha = Math.max(alpha, Math.min(1, splatterMask * 4.2));
          }
        }
      }

      if (alpha <= 0.02) return null;
      return { r, g, b, h, a: alpha, gloss };
    });
  }

  // Organic FBM-warped Coagulating Arterial Blood Pool (replaces flat cartoon ellipses!)
  _bakeOrganicBloodPool(size, seed, toxic) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = size / 2;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / (half * 0.86);
        const dy = (y - half) / (half * 0.72);
        const n1 = this._fbm(x * 0.075 + seed, y * 0.075 + seed * 1.7);
        const n2 = this._fbm(x * 0.19 + seed * 2.3, y * 0.19 + 13);
        const dist = Math.hypot(dx, dy) + (n1 - 0.5) * 0.48 + (n2 - 0.5) * 0.24;

        if (dist < 0.92) {
          const edge = Math.min(1, (0.92 - dist) * 6.5);
          const depth = Math.max(0, 1 - dist);
          // Subtle wet specular highlight near upper-left meniscus of blood pool!
          const meniscus = dist > 0.72 && dist < 0.86 && dx < 0.2 && dy < 0.2 ? 26 : 0;
          const p = (y * size + x) * 4;
          if (toxic) {
            data[p] = Math.min(255, 34 + depth * 36 + meniscus);
            data[p + 1] = Math.min(255, 78 + depth * 64 + meniscus);
            data[p + 2] = 18 + meniscus * 0.4;
            data[p + 3] = Math.round(edge * 195);
          } else {
            // Deep near-black venous core (#1c0102) -> rich dark arterial crimson rim (#540407)
            data[p] = Math.min(255, 24 + (1 - depth) * 54 + meniscus);
            data[p + 1] = Math.min(255, 2 + meniscus * 0.55);
            data[p + 2] = Math.min(255, 4 + meniscus * 0.55);
            data[p + 3] = Math.round(edge * 232);
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  _bake3DGib(kind) {
    return this._shadeHeightmap(28, (dx, dy) => {
      const n = this._fbm(dx * 0.45 + (kind === "skull" ? 10 : 50), dy * 0.45 + 22);
      if (kind === "limb") {
        const seg = this._segDist(dx, dy, -7, -1, 7, 1.5);
        const r = 3.2 + (n - 0.5) * 1.4;
        if (seg.d > r) return null;
        const u = 1 - (seg.d / r) ** 2;
        const isStump = seg.t < 0.28;
        return {
          r: isStump ? 92 : 108,
          g: isStump ? 6 : 98,
          b: isStump ? 9 : 86,
          h: Math.sqrt(u) * 3.8 + n,
          a: Math.min(1, u * 5),
          gloss: isStump ? 0.9 : 0.3,
        };
      }
      const rad = (kind === "skull" ? 5.2 : 5.8) + (n - 0.5) * 2.6;
      const d = Math.hypot(dx, dy * 1.18);
      if (d > rad) return null;
      const u = 1 - (d / rad) ** 2;
      if (kind === "skull") {
        const bloody = n > 0.56;
        return {
          r: bloody ? 86 : 176,
          g: bloody ? 7 : 158,
          b: bloody ? 10 : 138,
          h: Math.sqrt(u) * 4.5 + n,
          a: Math.min(1, u * 5),
          gloss: bloody ? 0.85 : 0.25,
        };
      }
      return {
        r: 68 + n * 34,
        g: 4,
        b: 7,
        h: Math.sqrt(u) * 4.2 + n * 1.6,
        a: Math.min(1, u * 5),
        gloss: 0.92,
      };
    });
  }

  // ==========================================================================
  // Runtime Articulated Drawing: Survivor (Legs + Torso + Weapon Stance + Head)
  // ==========================================================================
  drawSurvivor(ctx, sx, sy, p, isLocal, game) {
    this.ensureBaked();

    const aimAng = p.angle || 0;
    const legAng = p.legAngle !== undefined ? p.legAngle : aimAng;
    const walkPhase = p.walkPhase || 0;
    const recoil = isLocal ? p.recoilOffset || 0 : 0;
    const wdef = window.DF_DATA.WEAPONS[p.weaponId] || window.DF_DATA.WEAPONS.wpn_tmp;

    // 1. Deep soft ground contact shadow
    const sg = ctx.createRadialGradient(sx + 2, sy + 4, 3, sx + 2, sy + 4, 21);
    sg.addColorStop(0, "rgba(0,0,0,0.82)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx + 2, sy + 4, 21, 0, Math.PI * 2);
    ctx.fill();

    // 2. Lower Body: Stepping Combat Boots oriented along WASD movement direction!
    const stride = Math.sin(walkPhase) * 6.5;
    if (Math.abs(stride) > 0.4) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(legAng);
      ctx.drawImage(this.bootSprite, -10 + stride, -11);
      ctx.drawImage(this.bootSprite, -10 - stride, -3);
      ctx.restore();
    }

    // 3. Upper Body Torso + Articulated Arms + Detailed Top-Down Weapon + Head
    ctx.save();
    ctx.translate(sx, sy);

    // Subtle melee torso swing rotation!
    const swingRot = isLocal && game ? game.meleeSwingAngle || 0 : 0;
    ctx.rotate(aimAng + swingRot);

    // Pick 3D-lit armor torso variant
    let armorKey = "none";
    if (p.armor && p.armor.durability > 0 && this.survivorTorsos[p.armor.itemId]) {
      armorKey = p.armor.itemId;
    } else if (!isLocal) {
      armorKey = "arm_kevlar";
    }
    const torsoImg = this.survivorTorsos[armorKey] || this.survivorTorsos.arm_jacket;

    // Articulated Arms & Detailed Top-Down Metallic Weapon Stance
    const reloading = isLocal && game && game.reloadTimer > 0;
    const reloadT = reloading ? Math.sin((1 - game.reloadTimer / game.reloadDuration) * Math.PI) : 0;

    this._drawSurvivorArmsAndWeapon(ctx, wdef, recoil, reloadT, isLocal && game && game.muzzleFlashTimer > 0);

    // 3D-Lit Shaded Torso / Shoulders
    ctx.drawImage(torsoImg, -32, -32);

    // Progressive blood splatters on survivor's shoulders when wounded!
    const hpRatio = (p.hp || 100) / Math.max(1, p.maxHp || 100);
    if (hpRatio < 0.78) {
      ctx.fillStyle = `rgba(92, 5, 8, ${Math.min(0.85, (1 - hpRatio) * 1.1)})`;
      ctx.beginPath();
      ctx.ellipse(-2, -7, 6, 4, 0.4, 0, Math.PI * 2);
      ctx.ellipse(2, 8, 5, 3.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D-Lit Shaded Human Head / Hair
    ctx.drawImage(this.survivorHead, -21, -22);

    ctx.restore();

    // Nameplate / Looting / Reloading HUD bar
    if (!isLocal) {
      ctx.fillStyle = "#c8c2b8";
      ctx.font = "bold 11px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(p.name, sx, sy - 24);
    } else if (game && game.lootingState) {
      const pct = Math.min(1, game.lootingState.progress / game.lootingState.duration);
      ctx.fillStyle = "rgba(0,0,0,0.92)";
      ctx.fillRect(sx - 32, sy - 31, 64, 7);
      ctx.fillStyle = "#b81414";
      ctx.fillRect(sx - 31, sy - 30, 62 * pct, 5);
    } else if (reloading) {
      const pct = 1 - game.reloadTimer / Math.max(0.1, game.reloadDuration);
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.fillRect(sx - 24, sy - 29, 48, 5);
      ctx.fillStyle = "#b89f6d";
      ctx.fillRect(sx - 24, sy - 29, 48 * pct, 5);
    }
  }

  _drawSurvivorArmsAndWeapon(ctx, wdef, recoil, reloadT, showFlame) {
    const drawArm = (shX, shY, elX, elY, hdX, hdY) => {
      // Sleeve shadow + shaded forearm + dark tactical glove + fingers
      ctx.strokeStyle = "#161718";
      ctx.lineWidth = 6.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(elX, elY);
      ctx.lineTo(hdX, hdY);
      ctx.stroke();

      ctx.strokeStyle = "#2d2f33";
      ctx.lineWidth = 4.4;
      ctx.stroke();

      // Gloved hand & exposed fingers
      ctx.fillStyle = "#1c1c1e";
      ctx.beginPath();
      ctx.arc(hdX, hdY, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b89274";
      ctx.beginPath();
      ctx.arc(hdX + 1.4, hdY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    };

    if (wdef.type === "melee") {
      // Two-handed melee / chainsaw combat grip
      drawArm(2, -12, 10, -7, 15 - recoil, 1);
      drawArm(1, 12, 9, 9, 14 - recoil, 4);

      if (wdef.isChainsaw) {
        // Grinder Ripper Chainsaw: bloodied motor housing + serrated guide bar!
        const vib = (Math.random() - 0.5) * 1.4;
        ctx.fillStyle = "#7a2c14";
        ctx.fillRect(10 - recoil, -3 + vib, 13, 9);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(10 - recoil, -3 + vib, 13, 9);
        // Guide bar & bloody chain teeth
        ctx.fillStyle = "#6e757c";
        ctx.fillRect(23 - recoil, -0.5 + vib, 21, 4.2);
        ctx.fillStyle = "#6b0509";
        ctx.fillRect(26 - recoil, -1 + vib, 17, 2.2);
      } else {
        // Detailed top-down Blade / Fire Axe / Spiked Bat
        const reach = wdef.id === "wpn_katana" ? 36 : wdef.id === "wpn_knife" ? 16 : 26;
        ctx.strokeStyle = wdef.id === "wpn_bat" ? "#593a22" : "#9aa3ab";
        ctx.lineWidth = wdef.id === "wpn_bat" ? 4.2 : 2.6;
        ctx.beginPath();
        ctx.moveTo(13 - recoil, 2.5);
        ctx.lineTo(13 + reach - recoil, 3.5);
        ctx.stroke();

        if (wdef.id === "wpn_fireaxe") {
          // Crimson fire-axe head with bloody edge
          ctx.fillStyle = "#8c1619";
          ctx.beginPath();
          ctx.moveTo(32 - recoil, -2);
          ctx.lineTo(39 - recoil, -5);
          ctx.lineTo(39 - recoil, 9);
          ctx.lineTo(32 - recoil, 5);
          ctx.closePath();
          ctx.fill();
        } else if (wdef.id === "wpn_katana") {
          ctx.strokeStyle = "rgba(120, 8, 12, 0.85)";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(22 - recoil, 2.8);
          ctx.lineTo(48 - recoil, 3.5);
          ctx.stroke();
        }
      }
      return;
    }

    // Firearm Stances (Compact Weaver Stance vs Long Rifle/Shotgun/Minigun)
    const isCompact = wdef.id === "wpn_pistol" || wdef.id === "wpn_tmp" || wdef.id === "wpn_magnum";
    const gx = (isCompact ? 13 : 10) - recoil;

    // Left support arm pulls back to swap mag during reload!
    const leftHandX = reloading(reloadT) ? gx + 3 - reloadT * 7 : isCompact ? gx + 3 : gx + 14;
    const leftHandY = reloading(reloadT) ? -2 - reloadT * 4 : isCompact ? 1.5 : 2.2;

    function reloading(t) {
      return t > 0.02;
    }

    drawArm(2, -12, 10, -8, leftHandX, leftHandY);
    drawArm(1, 12, 9, 9, gx + 2, 4.2);

    // Metallic Top-Down Receiver, Barrel, Sights & Magazine
    const barrelTip = isCompact ? gx + 18 : wdef.id === "wpn_minigun" ? gx + 30 : gx + 27;

    if (wdef.id === "wpn_minigun") {
      ctx.fillStyle = "#22262a";
      ctx.fillRect(gx - 2, -2, 16, 9);
      ctx.fillStyle = "#5c636a";
      ctx.fillRect(gx + 14, -1, 16, 2);
      ctx.fillRect(gx + 14, 2, 16, 2);
      ctx.fillRect(gx + 14, 5, 16, 2);
    } else {
      // Stock + brushed steel receiver + barrel
      if (!isCompact) {
        ctx.fillStyle = wdef.id === "wpn_shotgun" ? "#4a2e1b" : "#181a1c";
        ctx.fillRect(gx - 7, 1.2, 9, 3.6);
      }
      const rg = ctx.createLinearGradient(gx, 0, barrelTip, 5);
      rg.addColorStop(0, "#4b5157");
      rg.addColorStop(0.5, "#7e858c");
      rg.addColorStop(1, "#2f3338");
      ctx.fillStyle = rg;
      ctx.fillRect(gx, 0.8, barrelTip - gx, isCompact ? 3.8 : 4.2);
      ctx.strokeStyle = "#111315";
      ctx.lineWidth = 0.9;
      ctx.strokeRect(gx, 0.8, barrelTip - gx, isCompact ? 3.8 : 4.2);
    }

    // Authentic 2008 DF1 Bright Tear-Drop Muzzle Flame!
    if (showFlame) {
      const fg = ctx.createRadialGradient(barrelTip + 7, 2.8, 1, barrelTip + 7, 2.8, 13);
      fg.addColorStop(0, "#ffffff");
      fg.addColorStop(0.4, "#ffe28a");
      fg.addColorStop(0.75, "rgba(255, 125, 20, 0.7)");
      fg.addColorStop(1, "rgba(255, 80, 0, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(barrelTip + 8, 2.8, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ==========================================================================
  // Runtime Articulated Drawing: Mutated Zombies (Live Wounds & Severed Limbs!)
  // ==========================================================================
  drawZombie(ctx, sx, sy, z, now) {
    this.ensureBaked();
    const spr = this.zombieSprites[z.t] || this.zombieSprites.t_zombie;
    const zdef = window.DF_DATA.ZOMBIES[z.t] || window.DF_DATA.ZOMBIES.t_zombie;
    const r = zdef.radius;

    // 1. Deep dark contact shadow
    const sg = ctx.createRadialGradient(sx + 2, sy + 4, 3, sx + 2, sy + 4, r * 1.25);
    sg.addColorStop(0, "rgba(0,0,0,0.82)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx + 2, sy + 4, r * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Boss Flame Aura
    if (z.b || zdef.isBoss) {
      const auraR = r + 15 + Math.sin(now * 0.015) * 4;
      const grad = ctx.createRadialGradient(sx, sy, r * 0.25, sx, sy, auraR);
      grad.addColorStop(0, "rgba(235, 85, 12, 0.65)");
      grad.addColorStop(1, "rgba(120, 10, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(sx, sy);

    const gaitFreq = z.cr ? 0.007 : z.t === "crimson_head" || z.t === "bloodshot" || z.t === "cerberus" ? 0.021 : 0.011;
    const gait = Math.sin(now * gaitFreq + (z.phaseSeed || z.x * 0.1));
    const sway = gait * (z.cr ? 0.14 : 0.07);
    const hitTwist = z.hitTwist || 0;
    const lunge = z.attackLunge || 0;

    ctx.rotate((z.a || 0) + sway + hitTwist);
    ctx.translate(lunge, 0);

    // Nemesis NE-alpha writhing parasites!
    if (z.t === "boss_nemesis") {
      for (let side = -1; side <= 1; side += 2) {
        for (let k = 0; k < 2; k++) {
          const wave = Math.sin(now * 0.012 + k * 2.1 + side) * 9;
          ctx.strokeStyle = k === 0 ? "#4f0c1d" : "#78142e";
          ctx.lineWidth = (z.b ? 6 : 3.6) - k;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-4, side * r * 0.35);
          ctx.quadraticCurveTo(-r * 0.75, side * (r * 1.3 + wave), r * 0.65, side * (r * 1.15 - wave * 0.7));
          ctx.stroke();
        }
      }
    }

    // Quadruped galloping legs for Zombie Hound vs Reaching Clawed Arms for Bipedal Zombies
    if (z.t === "cerberus") {
      ctx.strokeStyle = "#4d1814";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      const legStride = gait * 7;
      ctx.beginPath();
      ctx.moveTo(7, -6); ctx.lineTo(14 + legStride, -11);
      ctx.moveTo(7, 6); ctx.lineTo(14 - legStride, 11);
      ctx.moveTo(-8, -5); ctx.lineTo(-15 - legStride, -10);
      ctx.moveTo(-8, 5); ctx.lineTo(-15 + legStride, 10);
      ctx.stroke();
    } else {
      // Left Arm (or Spurting Bloody Severed Stump if blown off!)
      if (z.severedL) {
        this._drawBloodySeveredStump(ctx, 2, -r * 0.68, -1);
      } else {
        ctx.save();
        ctx.translate(1, -r * 0.68);
        ctx.rotate(0.16 + gait * 0.16 - lunge * 0.04);
        ctx.drawImage(spr.armL, -4, -spr.armL.height / 2);
        ctx.restore();
      }

      // Right Arm (or Spurting Bloody Severed Stump if blown off!)
      if (z.severedR) {
        this._drawBloodySeveredStump(ctx, 2, r * 0.68, 1);
      } else {
        ctx.save();
        ctx.translate(1, r * 0.68);
        ctx.rotate(-0.16 - gait * 0.16 + lunge * 0.04);
        ctx.drawImage(spr.armR, -4, -spr.armR.height / 2);
        ctx.restore();
      }
    }

    // 3D-Lit Anatomical Zombie Torso
    ctx.drawImage(spr.torso, -spr.torso.width / 2 - 2, -spr.torso.height / 2);

    // LIVE PROGRESSIVE GORE WOUNDS on Torso as HP drops!
    const hpPct = z.hp / Math.max(1, z.mhp);
    if (hpPct < 0.75) {
      // Wet gaping bullet/slash flesh wound
      ctx.fillStyle = "#4f0205";
      ctx.beginPath();
      ctx.ellipse(-2, -r * 0.22, r * 0.28, r * 0.18, 0.4, 0, Math.PI * 2);
      ctx.fill();
      if (hpPct < 0.42) {
        // Exposed white bone ribs & deep arterial cavity!
        ctx.fillStyle = "#3b0103";
        ctx.beginPath();
        ctx.ellipse(-3, r * 0.18, r * 0.34, r * 0.24, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(198, 184, 166, 0.85)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-5, r * 0.04); ctx.lineTo(-5, r * 0.3);
        ctx.moveTo(-2, r * 0.04); ctx.lineTo(-2, r * 0.3);
        ctx.stroke();
      }
    }

    // 3D-Lit Necrotic Zombie Head (aligned with Head Hitbox!)
    const headOffset = z.t === "cerberus" ? r * 0.64 : r * 0.34;
    ctx.drawImage(spr.head, headOffset - spr.head.width / 2, -spr.head.height / 2);

    // Damage crimson-white flash tint overlay
    if (z.hitFlash > 0) {
      ctx.fillStyle = "rgba(180, 25, 25, 0.38)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Subtle dark horror HP bar on damaged zombies / Bosses
    if (z.hp < z.mhp || z.b) {
      const bw = z.b ? 78 : 28;
      ctx.fillStyle = "rgba(0,0,0,0.88)";
      ctx.fillRect(sx - bw / 2, sy - r - 12, bw, z.b ? 5.5 : 3.5);
      ctx.fillStyle = "#9e0e12";
      ctx.fillRect(sx - bw / 2, sy - r - 12, bw * Math.max(0, hpPct), z.b ? 5.5 : 3.5);
      if (z.b) {
        ctx.fillStyle = "#d94848";
        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(zdef.name, sx, sy - r - 16);
      }
    }
  }

  _drawBloodySeveredStump(ctx, x, y, side) {
    ctx.fillStyle = "#5e0407";
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Jagged white humerus bone shard sticking out of shoulder stump!
    ctx.fillStyle = "#cfc2b2";
    ctx.fillRect(x + 1, y + side * 1 - 1, 3.5, 2);
  }

  // ==========================================================================
  // Runtime Drawing: Photorealistic 3D-Lit Cadaver & Organic Blood Pool
  // ==========================================================================
  drawCorpse(ctx, sx, sy, c) {
    this.ensureBaked();
    const entry = this.corpseSprites[c.ztype] || this.corpseSprites.t_zombie;
    const poseIdx = (c.poseIdx || 0) % 2;
    const img = c.headPopped ? entry.posesHeadless[poseIdx] : entry.posesIntact[poseIdx];

    // Organic FBM-warped Coagulating Arterial Blood Pool expanding beneath cadaver
    const poolImg = c.toxic
      ? this.toxicPoolSprite
      : this.bloodPoolSprites[(c.poolVariant || 0) % this.bloodPoolSprites.length];
    if (poolImg) {
      const pw = c.poolR * 3.1;
      const ph = c.poolR * 2.5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(c.poolAngle !== undefined ? c.poolAngle : c.angle);
      ctx.drawImage(poolImg, -pw / 2, -ph / 2, pw, ph);
      ctx.restore();
    }

    // Soft dark ground AO directly under the torso & limbs
    const aoG = ctx.createRadialGradient(sx + 1, sy + 2, 3, sx + 1, sy + 2, c.r * 1.45);
    aoG.addColorStop(0, "rgba(0,0,0,0.78)");
    aoG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aoG;
    ctx.beginPath();
    ctx.arc(sx + 1, sy + 2, c.r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Subtle post-mortem nerve twitch for 1.1s after hitting the floor
    const twitch = c.twitchTimer > 0 ? Math.sin(c.twitchTimer * 40) * 0.035 : 0;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(c.angle + twitch);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  }

  drawGib(ctx, sx, sy, g) {
    this.ensureBaked();
    const spr =
      g.kind === "skull"
        ? this.gibSprites.skull
        : g.kind === "limb"
        ? this.gibSprites.limb
        : this.gibSprites.viscera;
    if (!spr) return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(g.rot);
    ctx.drawImage(spr, -14, -14);
    ctx.restore();
  }
}

window.DF_CHARS = new RealisticCharacterRenderer();
