// ============================================================================
// DEAD FRONTIER: FAIRVIEW HOLDOUT — Multi-Zone Hitbox & Rigid-Body Physics Engine
// Anatomical Hitboxes (Head / Torso OBB / Limbs / Armor), Swept Ballistics,
// Surface Normal Ricochets, Crowd Separation, Impulse/Mass & Ragdoll Gibs
// ============================================================================

window.DF_PHYSICS = {
  ZOMBIE_MASS: {
    cerberus: 0.68,
    t_zombie: 1.0,
    crimson_head: 1.05,
    c_zombie: 1.05,
    bloodshot: 1.35,
    whopper: 4.6,
    boss_tyrant: 8.5,
    boss_nemesis: 11.5,
  },

  getMass(ztype) {
    return this.ZOMBIE_MASS[ztype] || 1.0;
  },

  // Build world-space anatomical hitboxes for a zombie at (z.x, z.y, angle z.a)
  getZombieHitboxes(z) {
    const zdef = window.DF_DATA.ZOMBIES[z.t] || window.DF_DATA.ZOMBIES.t_zombie;
    const r = zdef.radius;
    const ang = z.a || 0;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const px = -sin;
    const py = cos;

    // 1. Head Hitbox (T-Virus zombies take massive 2.8x Headshot damage!)
    const headOffset = zdef.isHound ? r * 0.62 : r * 0.34;
    const headR = z.b ? r * 0.38 : r * 0.45;
    const head = {
      zone: "head",
      shape: "circle",
      x: z.x + cos * headOffset,
      y: z.y + sin * headOffset,
      r: headR,
      mult: zdef.headMult || 2.5,
      label: "HEADSHOT!",
    };

    // 2. Torso Oriented Bounding Box (OBB)
    const torso = {
      zone: "torso",
      shape: "obb",
      x: z.x - cos * (r * 0.12),
      y: z.y - sin * (r * 0.12),
      angle: ang,
      halfL: r * 0.58,
      halfW: r * 0.56,
      mult: z.t === "whopper" ? 0.9 : 1.0,
      label: "",
    };

    // 3. Left & Right Outstretched Limb / Armored Trenchcoat Shoulder Hitboxes
    const isArmored = z.t === "boss_tyrant" || z.t === "boss_nemesis";
    const armFwd = r * 0.48;
    const armSide = r * 0.76;
    const armR = r * 0.34;

    const limbL = {
      zone: isArmored ? "armor" : "limb",
      side: "L",
      shape: "circle",
      x: z.x + cos * armFwd - px * armSide,
      y: z.y + sin * armFwd - py * armSide,
      r: armR,
      mult: isArmored ? 0.55 : 0.72,
      label: isArmored ? "ARMOR" : "CRIPPLE",
    };

    const limbR = {
      zone: isArmored ? "armor" : "limb",
      side: "R",
      shape: "circle",
      x: z.x + cos * armFwd + px * armSide,
      y: z.y + sin * armFwd + py * armSide,
      r: armR,
      mult: isArmored ? 0.55 : 0.72,
      label: isArmored ? "ARMOR" : "CRIPPLE",
    };

    return { head, torso, limbL, limbR, boundR: r * 1.35 };
  },

  // Swept Line Segment (x1,y1)->(x2,y2) vs Circle (cx,cy,r)
  // Returns { t: [0..1], x, y, nx, ny } or null
  segmentVsCircle(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const fx = x1 - cx;
    const fy = y1 - cy;

    const a = dx * dx + dy * dy;
    if (a < 0.00001) return null;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;

    let disc = b * b - 4 * a * c;
    if (disc < 0) return null;

    disc = Math.sqrt(disc);
    const t1 = (-b - disc) / (2 * a);
    const t2 = (-b + disc) / (2 * a);

    let t = null;
    if (t1 >= 0 && t1 <= 1) t = t1;
    else if (t1 < 0 && t2 >= 0) t = 0;

    if (t === null) return null;
    const hx = x1 + dx * t;
    const hy = y1 + dy * t;
    const len = Math.hypot(hx - cx, hy - cy) || 1;
    return { t, x: hx, y: hy, nx: (hx - cx) / len, ny: (hy - cy) / len };
  },

  // Swept Line Segment vs Axis-Aligned Bounding Box (Slab method)
  // Returns { t: [0..1], x, y, nx, ny } or null
  segmentVsAABB(x1, y1, x2, y2, rect) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const minX = rect.x;
    const maxX = rect.x + rect.w;
    const minY = rect.y;
    const maxY = rect.y + rect.h;

    let tmin = 0;
    let tmax = 1;
    let nx = 0;
    let ny = 0;

    if (Math.abs(dx) < 1e-6) {
      if (x1 < minX || x1 > maxX) return null;
    } else {
      const inv = 1 / dx;
      let t1 = (minX - x1) * inv;
      let t2 = (maxX - x1) * inv;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = s;
        ny = 0;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }

    if (Math.abs(dy) < 1e-6) {
      if (y1 < minY || y1 > maxY) return null;
    } else {
      const inv = 1 / dy;
      let t1 = (minY - y1) * inv;
      let t2 = (maxY - y1) * inv;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = 0;
        ny = s;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }

    return {
      t: tmin,
      x: x1 + dx * tmin,
      y: y1 + dy * tmin,
      nx,
      ny,
    };
  },

  // Swept Line Segment vs Oriented Bounding Box (OBB)
  segmentVsOBB(x1, y1, x2, y2, obb) {
    const cos = Math.cos(-obb.angle);
    const sin = Math.sin(-obb.angle);

    const tx1 = x1 - obb.x;
    const ty1 = y1 - obb.y;
    const lx1 = tx1 * cos - ty1 * sin;
    const ly1 = tx1 * sin + ty1 * cos;

    const tx2 = x2 - obb.x;
    const ty2 = y2 - obb.y;
    const lx2 = tx2 * cos - ty2 * sin;
    const ly2 = tx2 * sin + ty2 * cos;

    const localRect = { x: -obb.halfL, y: -obb.halfW, w: obb.halfL * 2, h: obb.halfW * 2 };
    const hit = this.segmentVsAABB(lx1, ly1, lx2, ly2, localRect);
    if (!hit) return null;

    const wCos = Math.cos(obb.angle);
    const wSin = Math.sin(obb.angle);
    return {
      t: hit.t,
      x: x1 + (x2 - x1) * hit.t,
      y: y1 + (y2 - y1) * hit.t,
      nx: hit.nx * wCos - hit.ny * wSin,
      ny: hit.nx * wSin + hit.ny * wCos,
    };
  },

  // Test a swept bullet segment against a zombie's anatomical hitboxes
  // Priority: Headshot (if ray intersects head AND aim/elevation aligns) -> Torso OBB -> Limbs/Armor
  testSegmentVsZombie(x1, y1, x2, y2, z, aimTargetX = null, aimTargetY = null) {
    const hb = this.getZombieHitboxes(z);
    // Broadphase bounding circle
    if (!this.segmentVsCircle(x1, y1, x2, y2, z.x, z.y, hb.boundR)) {
      return null;
    }

    // 1. Check Head Hitbox first (reward skilled crosshair placement on head!)
    const headHit = this.segmentVsCircle(x1, y1, x2, y2, hb.head.x, hb.head.y, hb.head.r);
    if (headHit) {
      // If aim cursor was placed deliberately near the zombie's head (or close range), guaranteed anatomical headshot
      let cursorNearHead = true;
      if (aimTargetX !== null && aimTargetY !== null) {
        const dCursor = Math.hypot(aimTargetX - hb.head.x, aimTargetY - hb.head.y);
        // Either cursor is placed over zombie head/upper body OR ray passes dead-center of head circle
        const centerDist = Math.hypot(headHit.x - hb.head.x, headHit.y - hb.head.y);
        cursorNearHead = dCursor <= hb.head.r * 2.4 || centerDist <= hb.head.r * 0.65;
      }
      if (cursorNearHead) {
        return { ...headHit, part: hb.head };
      }
    }

    // 2. Check Torso OBB & Limbs, pick earliest contact along segment (with Torso preferred over grazing limb)
    const torsoHit = this.segmentVsOBB(x1, y1, x2, y2, hb.torso);
    const limbLHit = this.segmentVsCircle(x1, y1, x2, y2, hb.limbL.x, hb.limbL.y, hb.limbL.r);
    const limbRHit = this.segmentVsCircle(x1, y1, x2, y2, hb.limbR.x, hb.limbR.y, hb.limbR.r);

    let best = null;
    if (torsoHit) best = { ...torsoHit, part: hb.torso };
    if (limbLHit && (!best || limbLHit.t < best.t - 0.12)) best = { ...limbLHit, part: hb.limbL };
    if (limbRHit && (!best || limbRHit.t < best.t - 0.12)) best = { ...limbRHit, part: hb.limbR };
    if (!best && headHit) best = { ...headHit, part: hb.torso };

    return best;
  },

  // Pairwise Soft-Rigid Crowd Separation so zombies never stack on one pixel
  resolveCrowdSeparation(zombies, colliders) {
    const n = zombies.length;
    for (let i = 0; i < n; i++) {
      const a = zombies[i];
      const ra = (window.DF_DATA.ZOMBIES[a.t] || window.DF_DATA.ZOMBIES.t_zombie).radius;
      const ma = this.getMass(a.t);

      for (let j = i + 1; j < n; j++) {
        const b = zombies[j];
        const rb = (window.DF_DATA.ZOMBIES[b.t] || window.DF_DATA.ZOMBIES.t_zombie).radius;
        const minDist = (ra + rb) * 0.88;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;

        if (d2 < minDist * minDist && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const overlap = minDist - d;
          const mb = this.getMass(b.t);
          const totalM = ma + mb;
          const nx = dx / d;
          const ny = dy / d;

          a.x -= nx * overlap * (mb / totalM) * 0.55;
          a.y -= ny * overlap * (mb / totalM) * 0.55;
          b.x += nx * overlap * (ma / totalM) * 0.55;
          b.y += ny * overlap * (ma / totalM) * 0.55;
        }
      }

      const res = window.DF_WORLD.resolveCircleWalls(a.x, a.y, ra, colliders);
      a.x = res.x;
      a.y = res.y;
    }
  },

  // Physical Player-vs-Zombie Body Collision (heavy zombies physically block/push you!)
  resolvePlayerVsZombies(player, zombies, colliders, isDodging = false) {
    if (isDodging) return; // Dodge roll slips past zombie bodies!
    const pr = 14.5;
    for (let i = 0; i < zombies.length; i++) {
      const z = zombies[i];
      const zr = (window.DF_DATA.ZOMBIES[z.t] || window.DF_DATA.ZOMBIES.t_zombie).radius;
      const minDist = (pr + zr) * 0.84;
      const dx = player.x - z.x;
      const dy = player.y - z.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minDist * minDist && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const overlap = minDist - d;
        const zm = this.getMass(z.t);
        const playerShare = zm / (1.3 + zm);
        player.x += (dx / d) * overlap * playerShare;
        player.y += (dy / d) * overlap * playerShare;
      }
    }
    const res = window.DF_WORLD.resolveCircleWalls(player.x, player.y, 15, colliders);
    player.x = res.x;
    player.y = res.y;
  },
};
