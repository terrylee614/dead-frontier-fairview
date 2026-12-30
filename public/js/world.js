// ============================================================================
// DEAD FRONTIER: FAIRVIEW HOLDOUT — Main Streets, Weighted Shops & Ruins Engine
// Deterministic per-session city layout shared bit-for-bit with server.py:
//   - Wide 4-Lane Main Streets & Crossroads (x: 560..1040, y: 560..1040)
//   - Weighted Procedural Commercial Storefronts & Ruined Lots:
//       * 超級市場 Supermarket (24%)
//       * 傢具鋪 Furniture Store (20%)
//       * 玩具店 Toy Store (18%)
//       * 藥房診所 Pharmacy (15%)
//       * 倒塌廢墟 Collapsed Ruins (16%)
//       * ★ 武器店 Gun Shop (7% RARE!)
// ============================================================================

window.DF_WORLD = {
  sessionSeed: 0xdf2026,

  createLCG(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  },

  rollShopDef(roll) {
    if (roll < 0.24) {
      return { type: "supermarket", name: "SAVEMART 超級市場", lootPool: "supermarket", signColor: "#6b9e62", floor: "tile" };
    } else if (roll < 0.44) {
      return { type: "furniture", name: "FAIRVIEW 傢具鋪", lootPool: "furniture", signColor: "#c99b42", floor: "wood" };
    } else if (roll < 0.62) {
      return { type: "toystore", name: "WONDERLAND 玩具店", lootPool: "toystore", signColor: "#b56576", floor: "wood" };
    } else if (roll < 0.77) {
      return { type: "pharmacy", name: "ST. MERCY 藥房診所", lootPool: "pharmacy", signColor: "#6c9a9e", floor: "tile" };
    } else if (roll < 0.93) {
      return { type: "ruins", name: "COLLAPSED 倒塌廢墟", lootPool: "ruins", signColor: "#8a817c", floor: "asphalt" };
    } else {
      return { type: "gunshop", name: "★ BULLSEYE 武器店 [稀有]", lootPool: "gunshop", signColor: "#e63946", floor: "tile", isRare: true };
    }
  },

  generateZone(gx, gy, customSeed = null) {
    const W = window.DF_DATA.WORLD_SIZE;
    if (gx === 0 && gy === 0) {
      return this.generateOutpost(W);
    }

    const sSeed = (customSeed !== null ? customSeed : this.sessionSeed) >>> 0;
    const seed = ((gx * 73856093) ^ (gy * 19349663) ^ sSeed) >>> 0;
    const rand = this.createLCG(seed);

    // 4 Roadside Commercial Lots flanking the wide 4-Lane Main Streets (550..1050 = 500px wide!)
    const quadrants = [
      { qx: 0, qy: 0, bx: 60, by: 60, bw: 490, bh: 490, doorSide: "S" },
      { qx: 1, qy: 0, bx: 1050, by: 60, bw: 490, bh: 490, doorSide: "S" },
      { qx: 0, qy: 1, bx: 60, by: 1050, bw: 490, bh: 490, doorSide: "N" },
      { qx: 1, qy: 1, bx: 1050, by: 1050, bw: 490, bh: 490, doorSide: "N" },
    ];

    const buildings = [];
    const walls = [];
    const obstacles = [];
    const barrels = [];
    const lootSpots = [];
    const floorPickups = [];
    const roomDecor = [];
    const goreMassacres = [];

    const wallT = 22;
    const doorW = 96;

    quadrants.forEach((q, idx) => {
      const shopRoll = rand();
      const sinfo = this.rollShopDef(shopRoll);
      const bx = q.bx;
      const by = q.by;
      const bw = q.bw;
      const bh = q.bh;
      const doorSide = q.doorSide;
      const altDoor = q.qx === 0 ? "E" : "W";

      if (sinfo.type === "ruins") {
        // Open-Air Collapsed Urban Ruins flanking the main road!
        const rObj = {
          id: `b_${gx}_${gy}_${idx}`,
          x: bx,
          y: by,
          w: bw,
          h: bh,
          type: "ruins",
          name: sinfo.name,
          signColor: sinfo.signColor,
          lootPool: "ruins",
          floor: "asphalt",
          isRuins: true,
          doorSide,
          segments: [],
        };
        const addRuinWall = (wx, wy, ww, wh) => {
          const seg = { x: Math.round(wx), y: Math.round(wy), w: Math.round(ww), h: Math.round(wh), blocksBullets: true };
          walls.push(seg);
          rObj.segments.push(seg);
        };
        // Broken shattered L-walls & pillars
        addRuinWall(bx + 20, by + 20, 170, wallT);
        addRuinWall(bx + 20, by + 42, wallT, 150);
        addRuinWall(bx + bw - 190, by + bh - 42, 170, wallT);

        obstacles.push(
          { id: `ruin_veh_${idx}`, kind: "burned_sedan", x: bx + 180, y: by + 170, w: 88, h: 44, blocksBullets: false },
          { id: `ruin_sb1_${idx}`, kind: "sandbag", x: bx + 130, y: by + 310, w: 72, h: 28, blocksBullets: false },
          { id: `ruin_sb2_${idx}`, kind: "sandbag", x: bx + 310, y: by + 140, w: 28, h: 72, blocksBullets: false }
        );

        buildings.push(rObj);
        goreMassacres.push({ x: bx + 230, y: by + 240, radius: 115, density: 150 });

        const spotCount = 3;
        for (let s = 0; s < spotCount; s++) {
          const lx = Math.round((bx + 70 + rand() * (bw - 140)) * 10) / 10;
          const ly = Math.round((by + 70 + rand() * (bh - 140)) * 10) / 10;
          lootSpots.push({
            id: `loot_${gx}_${gy}_${idx}_${s}`,
            x: lx,
            y: ly,
            pool: "ruins",
            buildingName: sinfo.name,
          });
        }
        floorPickups.push({
          id: `pk_ammo_${gx}_${gy}_${idx}`,
          kind: "ammo",
          label: "Ammunition",
          x: bx + 250,
          y: by + 290,
        });
        return;
      }

      // Commercial Storefront Building facing the Main Street!
      const bObj = {
        id: `b_${gx}_${gy}_${idx}`,
        x: bx,
        y: by,
        w: bw,
        h: bh,
        type: sinfo.type,
        name: sinfo.name,
        signColor: sinfo.signColor,
        isRare: Boolean(sinfo.isRare),
        lootPool: sinfo.lootPool,
        floor: sinfo.floor,
        doorSide,
        altDoor,
        bathroomRect: null,
        segments: [],
      };

      const addWall = (wx, wy, ww, wh) => {
        if (ww <= 2 || wh <= 2) return;
        const seg = { x: Math.round(wx), y: Math.round(wy), w: Math.round(ww), h: Math.round(wh), blocksBullets: true };
        walls.push(seg);
        bObj.segments.push(seg);
      };

      // Outer Storefront Perimeter with Main Street Entrance & Side Alley Door
      if (doorSide === "N") {
        const mid = bx + bw * 0.5;
        addWall(bx, by, mid - doorW / 2 - bx, wallT);
        addWall(mid + doorW / 2, by, bx + bw - (mid + doorW / 2), wallT);
      } else {
        addWall(bx, by, bw, wallT);
      }

      if (doorSide === "S") {
        const mid = bx + bw * 0.5;
        addWall(bx, by + bh - wallT, mid - doorW / 2 - bx, wallT);
        addWall(mid + doorW / 2, by + bh - wallT, bx + bw - (mid + doorW / 2), wallT);
      } else {
        addWall(bx, by + bh - wallT, bw, wallT);
      }

      if (altDoor === "W") {
        const mid = by + bh * 0.5;
        addWall(bx, by, wallT, mid - doorW / 2 - by);
        addWall(bx, mid + doorW / 2, wallT, by + bh - (mid + doorW / 2));
      } else {
        addWall(bx, by, wallT, bh);
      }

      if (altDoor === "E") {
        const mid = by + bh * 0.5;
        addWall(bx + bw - wallT, by, wallT, mid - doorW / 2 - by);
        addWall(bx + bw - wallT, mid + doorW / 2, wallT, by + bh - (mid + doorW / 2));
      } else {
        addWall(bx + bw - wallT, by, wallT, bh);
      }

      // Backroom / Washroom Partition Wall inside Shop
      const backY = doorSide === "S" ? by + 150 : by + bh - 150;
      const backDoorX = bx + Math.floor(bw * 0.68);
      addWall(bx + wallT, backY - 9, backDoorX - 44 - (bx + wallT), 18);
      addWall(backDoorX + 44, backY - 9, bx + bw - wallT - (backDoorX + 44), 18);

      bObj.bathroomRect =
        doorSide === "S"
          ? { x: bx + wallT, y: by + wallT, w: bw - wallT * 2, h: 150 - wallT }
          : { x: bx + wallT, y: backY, w: bw - wallT * 2, h: by + bh - wallT - backY };

      // Store-Specific Interior Layout & Hitboxes!
      const mainTop = doorSide === "S" ? backY + 22 : by + wallT + 22;
      const counterY = doorSide === "S" ? by + bh - 115 : by + 82;

      if (sinfo.type === "supermarket") {
        // Parallel grocery shelving aisles + checkout counter
        obstacles.push(
          { id: `sm_sh1_${idx}`, kind: "shelf", x: bx + 65, y: mainTop + 34, w: 132, h: 32, blocksBullets: true },
          { id: `sm_sh2_${idx}`, kind: "shelf", x: bx + 275, y: mainTop + 34, w: 132, h: 32, blocksBullets: true },
          { id: `sm_sh3_${idx}`, kind: "shelf", x: bx + 65, y: mainTop + 125, w: 132, h: 32, blocksBullets: true },
          { id: `sm_cnt_${idx}`, kind: "counter", x: bx + 280, y: counterY, w: 122, h: 34, blocksBullets: false }
        );
      } else if (sinfo.type === "gunshop") {
        // Armored Gun Shop: Heavy counter cage, military gun racks & sandbags!
        obstacles.push(
          { id: `gs_cnt_${idx}`, kind: "counter", x: bx + 180, y: counterY, w: 130, h: 36, blocksBullets: false },
          { id: `gs_rk1_${idx}`, kind: "gunRack", x: bx + 55, y: mainTop + 28, w: 124, h: 34, blocksBullets: true },
          { id: `gs_rk2_${idx}`, kind: "gunRack", x: bx + 305, y: mainTop + 28, w: 124, h: 34, blocksBullets: true },
          { id: `gs_sb_${idx}`, kind: "sandbag", x: bx + 70, y: counterY + 4, w: 72, h: 28, blocksBullets: false }
        );
      } else if (sinfo.type === "toystore") {
        // Toy Store: Display tables, toy shelves, gift counter & circular Persian rug!
        roomDecor.push({ type: "rugCircle", x: bx + 152, y: mainTop + 32 });
        obstacles.push(
          { id: `ty_d1_${idx}`, kind: "toyDisplay", x: bx + 62, y: mainTop + 36, w: 108, h: 40, blocksBullets: false },
          { id: `ty_d2_${idx}`, kind: "toyDisplay", x: bx + 312, y: mainTop + 36, w: 108, h: 40, blocksBullets: false },
          { id: `ty_cnt_${idx}`, kind: "counter", x: bx + 290, y: counterY, w: 122, h: 34, blocksBullets: false }
        );
      } else if (sinfo.type === "pharmacy") {
        // Pharmacy / Clinic: Prescription counter, bloodied gurneys & medicine shelf
        obstacles.push(
          { id: `ph_gr1_${idx}`, kind: "gurney", x: bx + 58, y: mainTop + 32, w: 118, h: 48, blocksBullets: false },
          { id: `ph_sh1_${idx}`, kind: "shelf", x: bx + 295, y: mainTop + 34, w: 132, h: 32, blocksBullets: true },
          { id: `ph_cnt_${idx}`, kind: "counter", x: bx + 285, y: counterY, w: 122, h: 34, blocksBullets: false }
        );
      } else {
        // Furniture Store: Classic 2008 DF1 Showroom (Stained Bed, Persian Rugs, Mahogany Table & Chairs, Dresser!)
        roomDecor.push(
          { type: "rugCircle", x: bx + 225, y: mainTop + 26 },
          { type: "rugRect", x: bx + 152, y: mainTop + 28 },
          { type: "lamp", x: bx + 155, y: mainTop + 12 },
          { type: "curtains", x: bx + 180, y: by + wallT },
          { type: "air_vent", x: bx + bw - 125, y: by + 6 }
        );
        const tblX = bx + 305;
        const tblY = mainTop + 42;
        obstacles.push(
          { id: `fn_bed_${idx}`, kind: "bed", x: bx + 38, y: mainTop + 18, w: 108, h: 146, blocksBullets: false },
          { id: `fn_tbl_${idx}`, kind: "diningTable", x: tblX, y: tblY, w: 76, h: 132, blocksBullets: false },
          { id: `fn_ch1_${idx}`, kind: "chair", x: tblX - 36, y: tblY + 24, w: 28, h: 28, rot: 0.15, blocksBullets: false },
          { id: `fn_ch2_${idx}`, kind: "chair", x: tblX + 82, y: tblY + 28, w: 28, h: 28, rot: 3.05, blocksBullets: false },
          { id: `fn_ch3_${idx}`, kind: "chair", x: tblX + 80, y: tblY + 88, w: 28, h: 28, rot: 2.85, blocksBullets: false },
          { id: `fn_drs_${idx}`, kind: "dresser", x: bx + 52, y: counterY + 12, w: 136, h: 42, blocksBullets: true }
        );
      }

      // Backroom Washroom Sink & Toilet
      const sinkY = doorSide === "S" ? by + 34 : by + bh - 68;
      obstacles.push(
        { id: `br_snk_${idx}`, kind: "sink", x: bx + 56, y: sinkY, w: 48, h: 36, blocksBullets: false },
        { id: `br_tlt_${idx}`, kind: "toilet", x: bx + bw - 92, y: sinkY, w: 42, h: 38, blocksBullets: false }
      );

      buildings.push(bObj);

      // Visceral Blood Massacre Splatters inside Shop & Entrance
      goreMassacres.push(
        { x: bx + bw * 0.5, y: counterY - 12, radius: 105, density: 155 },
        { x: backDoorX, y: backY, radius: 95, density: 140 }
      );

      // Store-Specific Searchable Loot Containers (One-Time Only per Game Session!)
      const spotCount = sinfo.type === "gunshop" ? 5 : 3 + Math.floor(rand() * 2);
      for (let s = 0; s < spotCount; s++) {
        const lx = Math.round((bx + 55 + rand() * (bw - 110)) * 10) / 10;
        const ly = Math.round((by + 55 + rand() * (bh - 110)) * 10) / 10;
        lootSpots.push({
          id: `loot_${gx}_${gy}_${idx}_${s}`,
          x: lx,
          y: ly,
          pool: sinfo.lootPool,
          buildingName: sinfo.name,
        });
      }

      floorPickups.push({
        id: `pk_${sinfo.type === "pharmacy" || idx % 2 === 0 ? "hp" : "ammo"}_${gx}_${gy}_${idx}`,
        kind: sinfo.type === "pharmacy" || idx % 2 === 0 ? "health" : "ammo",
        label: sinfo.type === "pharmacy" || idx % 2 === 0 ? "Health" : "Ammunition",
        x: bx + Math.round(bw * 0.48),
        y: mainTop + 95,
      });
    });

    // ========================================================================
    // Wide 4-Lane Main Street & Crossroads Vehicles, Median Barriers & Barrels
    // ========================================================================
    const pRand = this.createLCG((seed ^ 0x55aa7711) >>> 0);
    const roadSpots = [
      { x: 645, y: 180, horiz: false },
      { x: 895, y: 360, horiz: false },
      { x: 650, y: 1160, horiz: false },
      { x: 890, y: 1350, horiz: false },
      { x: 180, y: 648, horiz: true },
      { x: 370, y: 892, horiz: true },
      { x: 1150, y: 648, horiz: true },
      { x: 1350, y: 890, horiz: true },
    ];

    roadSpots.forEach((sp, i) => {
      const r = pRand();
      if (r < 0.6) {
        const vehTypes = ["police_car", "burned_sedan", "rust_pickup"];
        const vkind = vehTypes[Math.floor(pRand() * vehTypes.length)];
        obstacles.push({
          id: `veh_${gx}_${gy}_${i}`,
          kind: vkind,
          x: sp.x,
          y: sp.y,
          w: sp.horiz ? 94 : 46,
          h: sp.horiz ? 46 : 94,
          blocksBullets: false,
        });
      } else if (r < 0.85) {
        obstacles.push({
          id: `barricade_${gx}_${gy}_${i}`,
          kind: "sandbag",
          x: sp.x,
          y: sp.y,
          w: sp.horiz ? 76 : 30,
          h: sp.horiz ? 30 : 76,
          blocksBullets: false,
        });
      }

      if (pRand() < 0.52) {
        barrels.push({
          id: `brl_${gx}_${gy}_${i}`,
          x: sp.x + (sp.horiz ? 106 : 23),
          y: sp.y + (sp.horiz ? 20 : 106),
          r: 14,
          hp: 45,
          maxHp: 45,
          exploded: false,
        });
      }

      if (i % 2 === 0) {
        goreMassacres.push({ x: sp.x + 25, y: sp.y + 25, radius: 95, density: 120 });
      }
    });

    const streetLamps = [
      { x: 585, y: 585, flicker: false },
      { x: 1015, y: 585, flicker: true },
      { x: 585, y: 1015, flicker: true },
      { x: 1015, y: 1015, flicker: false },
      { x: 800, y: 800, flicker: true },
      { x: 305, y: 305, flicker: false, dimRoom: true },
      { x: 1295, y: 305, flicker: true, dimRoom: true },
      { x: 305, y: 1295, flicker: true, dimRoom: true },
      { x: 1295, y: 1295, flicker: false, dimRoom: true },
    ];

    return {
      gx,
      gy,
      key: `${gx},${gy}`,
      isOutpost: false,
      buildings,
      walls,
      obstacles,
      moveColliders: walls.concat(obstacles),
      barrels,
      lootSpots,
      floorPickups,
      roomDecor,
      goreMassacres,
      goreProps: [],
      props: [],
      streetLamps,
      stations: [],
    };
  },

  generateOutpost(W) {
    const walls = [
      { x: 240, y: 240, w: 1120, h: 26, blocksBullets: true },
      { x: 240, y: 240, w: 26, h: 1120, blocksBullets: true },
      { x: 1334, y: 240, w: 26, h: 460, blocksBullets: true },
      { x: 1334, y: 900, w: 26, h: 460, blocksBullets: true },
      { x: 240, y: 1334, w: 460, h: 26, blocksBullets: true },
      { x: 900, y: 1334, w: 460, h: 26, blocksBullets: true },
    ];

    const obstacles = [
      { id: "op_sb_1", kind: "sandbag", x: 1260, y: 650, w: 60, h: 26, blocksBullets: false },
      { id: "op_sb_2", kind: "sandbag", x: 1260, y: 924, w: 60, h: 26, blocksBullets: false },
      { id: "op_tbl", kind: "diningTable", x: 760, y: 740, w: 76, h: 132, blocksBullets: false },
    ];

    const roomDecor = [
      { type: "rugCircle", x: 707, y: 713 },
      { type: "rugRect", x: 460, y: 460 },
    ];

    const stations = [
      { id: "market", x: 520, y: 520, label: "📈 交易市場 Trading Post", tab: "market", color: "#c92a2a" },
      { id: "inventory", x: 800, y: 460, label: "🎒 倉庫裝備 Storage", tab: "inventory", color: "#d4a373" },
      { id: "services", x: 1080, y: 520, label: "🏥 診所／維修 Services", tab: "services", color: "#a3b18a" },
      { id: "profile", x: 520, y: 1040, label: "⭐ 角色屬性 Character", tab: "stats", color: "#cdb4db" },
    ];

    const streetLamps = [
      { x: 520, y: 520, flicker: false, warm: true },
      { x: 800, y: 800, flicker: false, warm: true },
      { x: 1080, y: 520, flicker: false, warm: true },
      { x: 1290, y: 800, flicker: false, warm: true },
      { x: 800, y: 1290, flicker: false, warm: true },
    ];

    return {
      gx: 0,
      gy: 0,
      key: "0,0",
      isOutpost: true,
      buildings: [],
      walls,
      obstacles,
      moveColliders: walls.concat(obstacles),
      barrels: [],
      lootSpots: [],
      floorPickups: [],
      roomDecor,
      goreMassacres: [],
      goreProps: [],
      props: [
        { type: "fire_barrel", x: 1285, y: 715 },
        { type: "fire_barrel", x: 1285, y: 885 },
      ],
      streetLamps,
      stations,
    };
  },

  resolveCircleWalls(x, y, r, colliders) {
    const W = window.DF_DATA.WORLD_SIZE;
    let hitWall = false;
    for (let i = 0; i < colliders.length; i++) {
      const w = colliders[i];
      const cx = Math.max(w.x, Math.min(x, w.x + w.w));
      const cy = Math.max(w.y, Math.min(y, w.y + w.h));
      const dx = x - cx;
      const dy = y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        hitWall = true;
        const d = d2 > 0.0001 ? Math.sqrt(d2) : 0.01;
        const overlap = r - d;
        x += (dx / d) * overlap;
        y += (dy / d) * overlap;
      }
    }
    return {
      x: Math.max(18, Math.min(W - 18, x)),
      y: Math.max(18, Math.min(W - 18, y)),
      hitWall,
    };
  },
};
