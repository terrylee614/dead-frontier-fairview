// ============================================================================
// DEAD FRONTIER (2008 CLASSIC HORROR EDITION) — Photorealistic Texture & Prop Baker
// Loads real 90° overhead photographic horror floor textures + bakes shaded
// pre-rendered top-down furniture (stained beds, ornate Persian rugs, mahogany
// dining tables, cushioned chairs, porcelain sinks, toilets, side-profile guns)
// + Persistent 1600x1600 Coagulated Blood Massacre Canvas Painter!
// ============================================================================

class HorrorTextureAtlas {
  constructor() {
    this.patterns = {};
    this.sprites = {};
    this.weaponProfiles = {};
    this.baked = false;
    this.goreCanvas = document.createElement("canvas");
    this.goreCanvas.width = 1600;
    this.goreCanvas.height = 1600;
    this.goreCtx = this.goreCanvas.getContext("2d");
  }

  ensureBaked(mainCtx) {
    if (this.baked) return;
    this.baked = true;

    // Procedural fallback patterns immediately available on frame 0
    this.patterns.wood = mainCtx.createPattern(this._bakeWoodFallback(256), "repeat");
    this.patterns.asphalt = mainCtx.createPattern(this._bakeAsphaltFallback(256), "repeat");
    this.patterns.tile = mainCtx.createPattern(this._bakeBathroomTileFallback(192), "repeat");
    this.patterns.outpost = mainCtx.createPattern(this._bakeWoodFallback(256), "repeat");

    // Load real photorealistic 90° top-down textures generated in /assets/
    this._loadPhotoPattern(mainCtx, "/assets/dirty_wood_floor.jpg", "wood", 240, 0.72);
    this._loadPhotoPattern(mainCtx, "/assets/dirty_wood_floor.jpg", "outpost", 240, 0.78);
    this._loadPhotoPattern(mainCtx, "/assets/dirty_street_concrete.jpg", "asphalt", 280, 0.68);

    // Pre-bake shaded 2008 DF1 interior furniture, rugs & floor pickups
    this.sprites.bed = this._bakeStainedBed();
    this.sprites.rugCircle = this._bakeCircularPersianRug();
    this.sprites.rugRect = this._bakeRectPersianRug();
    this.sprites.diningTable = this._bakeDiningTable();
    this.sprites.chair = this._bakeDiningChair();
    this.sprites.sink = this._bakeBathroomSink();
    this.sprites.toilet = this._bakeToilet();
    this.sprites.dresser = this._bakeDarkDresser();
    this.sprites.gurney = this._bakeHospitalGurney();
    this.sprites.fan = this._bakeFloorFan();
    this.sprites.lamp = this._bakeBedsideLamp();
    this.sprites.shelf = this._bakeStoreShelf();
    this.sprites.counter = this._bakeShopCounter();
    this.sprites.gunRack = this._bakeGunRack();
    this.sprites.toyDisplay = this._bakeToyDisplay();
    this.sprites.pickupHealth = this._bakeHealthPickup();
    this.sprites.pickupAmmo = this._bakeAmmoPickup();
  }

  _loadPhotoPattern(mainCtx, url, key, tileSize, brightness = 0.75) {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = tileSize;
      c.height = tileSize;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, tileSize, tileSize);
      // Darken & desaturate slightly to match 2008 DF1 oppressive gloom
      ctx.fillStyle = `rgba(10, 9, 8, ${1 - brightness})`;
      ctx.fillRect(0, 0, tileSize, tileSize);
      this.patterns[key] = mainCtx.createPattern(c, "repeat");
    };
    img.src = url;
  }

  _hash(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  // ==========================================================================
  // Persistent 1600x1600 Coagulated Blood Massacre Layer (Zero FPS overhead!)
  // Reproduces the lush, dense, dark-crimson blood splatters of 2008 DF1
  // ==========================================================================
  resetZoneGore(zone) {
    const gctx = this.goreCtx;
    gctx.clearRect(0, 0, 1600, 1600);
    if (!zone || zone.isOutpost) return;

    const seed = ((zone.gx * 918273) ^ (zone.gy * 517263) ^ 0xdf2008) >>> 0;
    let s = seed;
    const rand = () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };

    // Paint authentic 2008 DF1 room massacre blood patches in rooms, doorways & halls
    for (const gp of zone.goreMassacres || []) {
      this.paintBloodMassacre(gp.x, gp.y, gp.radius || 95, gp.density || 140, rand, false);
    }
  }

  paintBloodMassacre(cx, cy, radius = 90, droplets = 120, randFn = Math.random, toxicGreen = false) {
    const gctx = this.goreCtx;
    const colors = toxicGreen
      ? ["rgba(42, 95, 24, 0.45)", "rgba(65, 145, 35, 0.52)", "rgba(25, 62, 14, 0.6)"]
      : [
          "rgba(58, 3, 5, 0.62)",
          "rgba(88, 5, 8, 0.58)",
          "rgba(36, 1, 3, 0.68)",
          "rgba(112, 8, 11, 0.48)",
        ];

    // Deep dark coagulated core stain
    const coreG = gctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 0.82);
    coreG.addColorStop(0, toxicGreen ? "rgba(38, 90, 20, 0.62)" : "rgba(48, 2, 4, 0.72)");
    coreG.addColorStop(0.6, toxicGreen ? "rgba(30, 70, 16, 0.32)" : "rgba(68, 4, 7, 0.38)");
    coreG.addColorStop(1, "rgba(0,0,0,0)");
    gctx.fillStyle = coreG;
    gctx.beginPath();
    gctx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
    gctx.fill();

    // Organic feathered splatter tendrils & fine arterial speckles (exact 2008 DF1 texture!)
    for (let i = 0; i < droplets; i++) {
      const ang = randFn() * Math.PI * 2;
      const dist = Math.pow(randFn(), 0.68) * radius;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      const r = (1.6 + randFn() * 7.5) * (1 - (dist / radius) * 0.55);

      gctx.save();
      gctx.translate(px, py);
      gctx.rotate(ang + (randFn() - 0.5) * 0.6);
      gctx.fillStyle = colors[i % colors.length];
      gctx.beginPath();
      gctx.ellipse(0, 0, r * (1.2 + randFn() * 1.4), r * 0.68, 0, 0, Math.PI * 2);
      gctx.fill();
      gctx.restore();

      // Fine outer blood mist satellites
      if (i % 2 === 0) {
        const mx = px + Math.cos(ang) * (4 + randFn() * 18);
        const my = py + Math.sin(ang) * (4 + randFn() * 18);
        gctx.fillStyle = colors[(i + 1) % colors.length];
        gctx.beginPath();
        gctx.arc(mx, my, 0.9 + randFn() * 2.3, 0, Math.PI * 2);
        gctx.fill();
      }
    }
  }

  paintDirectionalSplatter(x, y, angle, strength = 16, toxicGreen = false) {
    const gctx = this.goreCtx;
    const colors = toxicGreen
      ? ["rgba(56, 142, 30, 0.65)", "rgba(82, 190, 44, 0.55)"]
      : ["rgba(86, 5, 8, 0.76)", "rgba(52, 2, 4, 0.8)", "rgba(124, 9, 13, 0.64)"];

    const count = Math.min(48, Math.floor(strength * 2.4));
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.92;
      const dist = Math.pow(Math.random(), 0.6) * (14 + strength * 3.8);
      const px = x + Math.cos(angle + spread) * dist;
      const py = y + Math.sin(angle + spread) * dist;
      const r = 1.4 + Math.random() * (2.5 + strength * 0.22);

      gctx.save();
      gctx.translate(px, py);
      gctx.rotate(angle + spread);
      gctx.fillStyle = colors[i % colors.length];
      gctx.beginPath();
      gctx.ellipse(0, 0, r * (1.4 + Math.random() * 1.5), r * 0.62, 0, 0, Math.PI * 2);
      gctx.fill();
      gctx.restore();
    }
  }

  paintBootprint(x, y, angle, side, alpha = 0.45) {
    const gctx = this.goreCtx;
    const latX = -Math.sin(angle) * (side * 5.2);
    const latY = Math.cos(angle) * (side * 5.2);
    gctx.save();
    gctx.translate(x + latX, y + latY);
    gctx.rotate(angle);
    gctx.fillStyle = `rgba(62, 3, 5, ${alpha})`;
    // Boot sole & heel tread
    gctx.beginPath();
    gctx.ellipse(2.5, 0, 4.2, 2.3, 0, 0, Math.PI * 2);
    gctx.fill();
    gctx.beginPath();
    gctx.ellipse(-3.5, 0, 2.4, 2.0, 0, 0, Math.PI * 2);
    gctx.fill();
    gctx.restore();
  }

  // ==========================================================================
  // Pre-Rendered 2008 DF1 Shaded Top-Down Furniture & Rugs
  // ==========================================================================
  _bakeStainedBed() {
    const c = document.createElement("canvas");
    c.width = 126;
    c.height = 164;
    const ctx = c.getContext("2d");

    // Ambient Occlusion floor shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.68)";
    ctx.fillRect(2, 4, 122, 158);

    // Dark wooden headboard & bedframe
    ctx.fillStyle = "#261810";
    ctx.fillRect(6, 6, 114, 150);
    ctx.fillStyle = "#382419";
    ctx.fillRect(6, 6, 114, 12);

    // Dirty stained off-white mattress
    const mg = ctx.createLinearGradient(10, 16, 116, 152);
    mg.addColorStop(0, "#9c9688");
    mg.addColorStop(0.45, "#878173");
    mg.addColorStop(1, "#706a5d");
    ctx.fillStyle = mg;
    ctx.fillRect(10, 16, 106, 136);

    // Filth / mold / sweat blotches & quilt creases
    for (let i = 0; i < 28; i++) {
      const sx = 18 + this._hash(i, 3) * 90;
      const sy = 24 + this._hash(i, 7) * 120;
      const sr = 8 + this._hash(i, 13) * 18;
      const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr);
      sg.addColorStop(0, "rgba(52, 46, 38, 0.34)");
      sg.addColorStop(1, "rgba(52, 46, 38, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Folded sheet line & mattress tufting
    ctx.strokeStyle = "rgba(40, 36, 30, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(11, 56, 104, 95);
    ctx.beginPath();
    ctx.moveTo(10, 56);
    ctx.lineTo(116, 59);
    ctx.stroke();

    // Two crumpled stained pillows
    const drawPillow = (px, py) => {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(px + 2, py + 3, 44, 26);
      ctx.fillStyle = "#9e988a";
      ctx.fillRect(px, py, 44, 25);
      ctx.strokeStyle = "rgba(48,44,38,0.5)";
      ctx.strokeRect(px, py, 44, 25);
    };
    drawPillow(15, 21);
    drawPillow(66, 22);

    return c;
  }

  _bakeCircularPersianRug() {
    const S = 186;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d");
    const cx = S / 2;
    const cy = S / 2;
    const R = 86;

    // Outer dark frayed rim
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 2, R + 2, 0, Math.PI * 2);
    ctx.fill();

    // Rich aged ochre-umber-burgundy concentric Persian mandala (matches user screenshot!)
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
    rg.addColorStop(0, "#9c9484");
    rg.addColorStop(0.18, "#4c473e");
    rg.addColorStop(0.36, "#785738");
    rg.addColorStop(0.62, "#63432b");
    rg.addColorStop(0.82, "#4a2c20");
    rg.addColorStop(0.94, "#6e563c");
    rg.addColorStop(1, "#38291e");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Intricate floral mandala petals & geometric rings
    [76, 64, 46, 28, 15].forEach((rad, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? "rgba(175, 148, 108, 0.36)" : "rgba(32, 20, 14, 0.52)";
      ctx.lineWidth = idx === 1 ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    });

    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const px = cx + Math.cos(ang) * 54;
      const py = cy + Math.sin(ang) * 54;
      ctx.fillStyle = a % 2 === 0 ? "rgba(158, 128, 88, 0.28)" : "rgba(74, 28, 22, 0.36)";
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Grime & wear noise pass so it blends naturally into the dirty floorboards
    for (let i = 0; i < 900; i++) {
      const a = this._hash(i, 1) * Math.PI * 2;
      const d = Math.sqrt(this._hash(i, 2)) * R;
      ctx.fillStyle = i % 3 === 0 ? "rgba(0,0,0,0.18)" : "rgba(140,125,100,0.08)";
      ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 2);
    }
    return c;
  }

  _bakeRectPersianRug() {
    const W = 118;
    const H = 162;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.fillRect(2, 2, W - 2, H - 2);

    // Aged taupe-burgundy border & floral medallion center
    ctx.fillStyle = "#5c4e43";
    ctx.fillRect(0, 0, W - 2, H - 2);
    ctx.strokeStyle = "#362720";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, W - 14, H - 14);
    ctx.strokeStyle = "#8a7866";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, W - 26, H - 26);

    ctx.fillStyle = "#593332";
    ctx.fillRect(16, 16, W - 34, H - 34);

    // Center dusty rose/ochre oval medallion
    const g = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, 48);
    g.addColorStop(0, "#7d5b54");
    g.addColorStop(0.6, "#613938");
    g.addColorStop(1, "rgba(89, 51, 50, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(W / 2 - 1, H / 2 - 1, 34, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.16)" : "rgba(170,155,138,0.09)";
      ctx.fillRect(this._hash(i, 9) * (W - 4), this._hash(i, 15) * (H - 4), 2, 2);
    }
    return c;
  }

  _bakeDiningTable() {
    const W = 82;
    const H = 138;
    const c = document.createElement("canvas");
    c.width = W + 10;
    c.height = H + 10;
    const ctx = c.getContext("2d");

    // Floor shadow
    ctx.fillStyle = "rgba(0,0,0,0.68)";
    ctx.fillRect(6, 7, W, H);

    // Polished dark mahogany wood top
    const tg = ctx.createLinearGradient(2, 2, W, H);
    tg.addColorStop(0, "#42271b");
    tg.addColorStop(0.5, "#4f3022");
    tg.addColorStop(1, "#331d13");
    ctx.fillStyle = tg;
    ctx.fillRect(2, 2, W, H);

    ctx.strokeStyle = "#1f110a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(2, 2, W, H);
    ctx.strokeStyle = "rgba(120, 82, 58, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(6, 6, W - 8, H - 8);

    // White ceramic scalloped dinner plate on table (matches user screenshot!)
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.arc(25, H - 25, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b5b2ab";
    ctx.beginPath();
    ctx.arc(24, H - 26, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a7770";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(24, H - 26, 8, 0, Math.PI * 2);
    ctx.stroke();

    return c;
  }

  _bakeDiningChair() {
    const c = document.createElement("canvas");
    c.width = 40;
    c.height = 40;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "rgba(0,0,0,0.58)";
    ctx.fillRect(6, 7, 29, 29);

    // Off-white dirty fabric seat cushion
    ctx.fillStyle = "#8f8b82";
    ctx.fillRect(6, 6, 26, 26);
    ctx.strokeStyle = "#45382e";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(6, 6, 26, 26);

    // Dark curved wooden backrest on left edge (orientable via rotation)
    ctx.fillStyle = "#2b1a12";
    ctx.fillRect(3, 4, 6, 30);
    return c;
  }

  _bakeBathroomSink() {
    const c = document.createElement("canvas");
    c.width = 56;
    c.height = 44;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.beginPath();
    ctx.arc(29, 22, 22, 0, Math.PI * 2);
    ctx.fill();

    // Dirty porcelain basin
    ctx.fillStyle = "#9c9e99";
    ctx.beginPath();
    ctx.arc(28, 22, 20, Math.PI, 0);
    ctx.lineTo(48, 36);
    ctx.lineTo(8, 36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#767873";
    ctx.beginPath();
    ctx.arc(28, 22, 13, 0, Math.PI * 2);
    ctx.fill();

    // Drain hole & chrome taps
    ctx.fillStyle = "#1c1e1c";
    ctx.beginPath();
    ctx.arc(28, 23, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c4c7c2";
    ctx.fillRect(26, 30, 4, 6);
    return c;
  }

  _bakeToilet() {
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 44;
    const ctx = c.getContext("2d");

    // Cistern tank
    ctx.fillStyle = "#4a3222";
    ctx.fillRect(32, 6, 13, 32);

    // Oval wooden toilet lid (exact match to bottom-right of user screenshot!)
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(19, 23, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5c3824";
    ctx.beginPath();
    ctx.ellipse(18, 22, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2b180e";
    ctx.lineWidth = 2;
    ctx.stroke();
    return c;
  }

  _bakeDarkDresser() {
    const c = document.createElement("canvas");
    c.width = 148;
    c.height = 52;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(4, 5, 142, 45);
    ctx.fillStyle = "#161413";
    ctx.fillRect(2, 2, 140, 44);
    ctx.strokeStyle = "#2c2825";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 140, 44);
    // Scattered papers on dresser
    ctx.fillStyle = "#6e6a63";
    ctx.fillRect(26, 14, 18, 12);
    ctx.fillRect(72, 16, 22, 10);
    return c;
  }

  _bakeHospitalGurney() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 58;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(4, 5, 120, 48);
    ctx.fillStyle = "#7c7e7a";
    ctx.fillRect(4, 4, 118, 46);
    ctx.strokeStyle = "#3f464d";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 118, 46);
    // Heavy dried blood stain on sheet
    const g = ctx.createRadialGradient(58, 26, 4, 58, 26, 32);
    g.addColorStop(0, "rgba(88, 6, 9, 0.85)");
    g.addColorStop(1, "rgba(88, 6, 9, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(8, 8, 110, 38);
    return c;
  }

  _bakeFloorFan() {
    const c = document.createElement("canvas");
    c.width = 36;
    c.height = 36;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.arc(19, 19, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#686c70";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(18, 18, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#494d52";
    for (let a = 0; a < 3; a++) {
      ctx.save();
      ctx.translate(18, 18);
      ctx.rotate((a * Math.PI * 2) / 3 + 0.4);
      ctx.fillRect(0, -2.5, 11, 5);
      ctx.restore();
    }
    return c;
  }

  _bakeBedsideLamp() {
    const c = document.createElement("canvas");
    c.width = 34;
    c.height = 34;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.beginPath();
    ctx.arc(18, 19, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9e9b93";
    ctx.beginPath();
    ctx.arc(17, 17, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#57544e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(17, 17, 6, 0, Math.PI * 2);
    ctx.stroke();
    return c;
  }

  _bakeHealthPickup() {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.beginPath();
    ctx.arc(17, 17, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9c9a92";
    ctx.beginPath();
    ctx.arc(16, 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a4842";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Red cross
    ctx.fillStyle = "#b81414";
    ctx.fillRect(14, 9, 4, 14);
    ctx.fillRect(9, 14, 14, 4);
    return c;
  }

  _bakeAmmoPickup() {
    const c = document.createElement("canvas");
    c.width = 34;
    c.height = 26;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(5, 6, 25, 16);
    ctx.fillStyle = "#333633";
    ctx.fillRect(4, 15, 24, 5);
    for (let i = 0; i < 5; i++) {
      const bx = 6 + i * 4.5;
      ctx.fillStyle = "#b89c58";
      ctx.fillRect(bx, 7, 3, 10);
      ctx.fillStyle = "#cfd2c8";
      ctx.fillRect(bx + 0.5, 4, 2, 3);
    }
    return c;
  }

  _bakeStoreShelf() {
    const W = 136;
    const H = 36;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.fillRect(4, 5, W - 4, H - 4);
    ctx.fillStyle = "#2d3033";
    ctx.fillRect(2, 2, W - 6, H - 6);
    ctx.strokeStyle = "#17181a";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 6, H - 6);
    // Scattered cans / boxes on metal shelving
    const itemCols = ["#6e3b2e", "#3d5a45", "#7a683a", "#4a5268", "#5c2828"];
    for (let x = 8; x < W - 14; x += 13) {
      if (this._hash(x, 7) > 0.25) {
        ctx.fillStyle = itemCols[(x / 13) % itemCols.length | 0];
        ctx.fillRect(x, 6, 8, 9);
      }
      if (this._hash(x, 19) > 0.3) {
        ctx.fillStyle = itemCols[((x / 13) + 2) % itemCols.length | 0];
        ctx.fillRect(x + 1, 18, 8, 9);
      }
    }
    return c;
  }

  _bakeShopCounter() {
    const W = 128;
    const H = 38;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(4, 5, W - 4, H - 4);
    ctx.fillStyle = "#33271e";
    ctx.fillRect(2, 2, W - 6, H - 6);
    ctx.strokeStyle = "#1a130e";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 6, H - 6);
    // Cash register terminal on counter
    ctx.fillStyle = "#4d5254";
    ctx.fillRect(24, 7, 24, 20);
    ctx.fillStyle = "#1e2224";
    ctx.fillRect(27, 10, 14, 10);
    return c;
  }

  _bakeGunRack() {
    const W = 128;
    const H = 38;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(4, 5, W - 4, H - 4);
    ctx.fillStyle = "#1e2220";
    ctx.fillRect(2, 2, W - 6, H - 6);
    ctx.strokeStyle = "#424a45";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 6, H - 6);
    // Steel wire mesh & rifle barrels
    ctx.fillStyle = "#6c757d";
    for (let x = 14; x < W - 16; x += 18) {
      ctx.fillRect(x, 7, 10, 22);
      ctx.fillStyle = "#3b281c";
      ctx.fillRect(x + 2, 18, 6, 9);
      ctx.fillStyle = "#6c757d";
    }
    return c;
  }

  _bakeToyDisplay() {
    const W = 112;
    const H = 44;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.68)";
    ctx.fillRect(4, 5, W - 4, H - 4);
    ctx.fillStyle = "#3d3038";
    ctx.fillRect(2, 2, W - 6, H - 6);
    ctx.strokeStyle = "#21191e";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 6, H - 6);
    // Faded horror gift boxes & plush toys on table
    const cols = ["#7a3030", "#355c6e", "#78642c", "#593869"];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(10 + i * 15, 9 + (i % 2) * 8, 11, 12);
    }
    return c;
  }

  // ==========================================================================
  // Classic 2008 DF1 Side-Profile Metallic Weapon & Tactical Vest HUD Canvas
  // ==========================================================================
  drawHudWeaponSilhouette(ctx, weaponId, w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    const grad = ctx.createLinearGradient(0, 8, 0, h - 8);
    grad.addColorStop(0, "#aeb4ba");
    grad.addColorStop(0.5, "#6c7278");
    grad.addColorStop(1, "#32363b");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#181a1d";
    ctx.lineWidth = 1.2;

    if (weaponId === "wpn_tmp" || weaponId === "wpn_mp5") {
      // Iconic Steyr TMP / SMG metallic side profile (matches user's top-left HUD!)
      ctx.fillRect(22, 16, 78, 12); // upper receiver
      ctx.fillRect(100, 19, 18, 5); // barrel / suppressor lug
      ctx.fillRect(8, 18, 16, 6); // rear stock cap
      // Angled pistol grip & extended magazine
      ctx.beginPath();
      ctx.moveTo(58, 28);
      ctx.lineTo(68, 28);
      ctx.lineTo(76, 54);
      ctx.lineTo(66, 55);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(82, 28, 7, 15); // foregrip
      ctx.fillStyle = "#2b2f33";
      ctx.fillRect(32, 18, 38, 4);
    } else if (weaponId === "wpn_shotgun") {
      ctx.fillRect(36, 18, 82, 6);
      ctx.fillRect(46, 24, 52, 5);
      ctx.fillStyle = "#5c3a24";
      ctx.beginPath();
      ctx.moveTo(36, 18);
      ctx.lineTo(10, 34);
      ctx.lineTo(14, 43);
      ctx.lineTo(42, 25);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(62, 24, 28, 7);
    } else if (weaponId === "wpn_m4" || weaponId === "wpn_minigun") {
      ctx.fillRect(12, 18, 22, 10);
      ctx.fillRect(34, 15, 62, 13);
      ctx.fillRect(96, 19, 26, 4);
      ctx.fillRect(52, 28, 8, 16);
      ctx.beginPath();
      ctx.moveTo(68, 28);
      ctx.lineTo(78, 28);
      ctx.lineTo(84, 49);
      ctx.lineTo(73, 49);
      ctx.closePath();
      ctx.fill();
    } else if (weaponId === "wpn_pistol" || weaponId === "wpn_magnum") {
      ctx.fillRect(36, 16, 54, 12);
      ctx.beginPath();
      ctx.moveTo(38, 28);
      ctx.lineTo(50, 28);
      ctx.lineTo(44, 49);
      ctx.lineTo(32, 48);
      ctx.closePath();
      ctx.fill();
    } else {
      // Melee blade / axe / chainsaw side profile
      ctx.fillStyle = weaponId === "wpn_chainsaw" ? "#a84424" : "#5c3c24";
      ctx.fillRect(14, 26, 30, 8);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(44, 23);
      ctx.lineTo(116, 21);
      ctx.lineTo(122, 29);
      ctx.lineTo(44, 33);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Procedural fallbacks before JPGs finish decoding (~30ms)
  _bakeWoodFallback(size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#332e27";
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 22) {
      ctx.fillStyle = (x / 22) % 2 === 0 ? "#38322a" : "#2e2923";
      ctx.fillRect(x, 0, 21, size);
      ctx.fillStyle = "#171411";
      ctx.fillRect(x + 21, 0, 1, size);
    }
    return c;
  }

  _bakeAsphaltFallback(size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#222325";
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  _bakeBathroomTileFallback(size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const grain = this._hash(x, y) * 20 - 10;
        const blotch = this._hash(x >> 3, y >> 3) * 22 - 11;
        const grout = x % 32 === 0 || y % 32 === 0 ? -24 : 0;
        const v = Math.max(24, Math.min(118, 76 + grain + blotch + grout));
        d[i] = v;
        d[i + 1] = v + 1;
        d[i + 2] = v - 2;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // Grimy water & rust stains on bathroom floor
    const g = ctx.createRadialGradient(80, 96, 4, 80, 96, 56);
    g.addColorStop(0, "rgba(32, 30, 25, 0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return c;
  }
}

window.DF_TEXTURES = new HorrorTextureAtlas();
