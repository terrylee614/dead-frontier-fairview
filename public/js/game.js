// ============================================================================
// DEAD FRONTIER: FAIRVIEW HOLDOUT — Core Gameplay, Physics Combat & Co-op Sync
// ============================================================================

class DeadFrontierGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new window.GameRenderer(this.canvas);

    this.keys = {};
    this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, down: false, worldX: 800, worldY: 800 };

    this.saveKey = "df_fairview_survivor_v1";
    this.player = this._loadOrCreatePlayer();
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.recoilOffset = 0;
    this.player.legAngle = 0;
    this.player.walkPhase = 0;
    this.player.bloodyBoots = 0;
    this.player.lastStepSign = 1;
    this.meleeSwingAngle = 0;
    this.meleeSwingDir = 1;

    this.gx = 0;
    this.gy = 0;
    window.DF_WORLD.sessionSeed = (Math.floor(Math.random() * 0x7fffffff) ^ 0xdf2026) >>> 0;
    this.zoneData = window.DF_WORLD.generateZone(0, 0);
    window.DF_TEXTURES.resetZoneGore(this.zoneData);
    this.aggro = 5.0;
    this.lootedSpots = new Set();
    this.sessionLootedSpots = new Set();
    this.sessionTakenPickups = new Set();
    this.visitedSectors = {};
    // Event Log tracking for special zombie sightings, horde waves & aggro thresholds
    this.announcedSpecials = new Set();
    this.lastHordeWarnAt = 0;
    this.lastAggroStage = 0;
    this.lastLootBuildingName = "廢墟鋪頭";

    // Entities & Physics Objects
    this.serverZombies = new Map();
    this.localZombies = [];
    this.peerPlayers = new Map();
    this.aiBotEnabled = false;
    this.aiBot = null;

    // Projectiles, Gore Ragdolls, Gibs, Casings & Sparks
    this.projectiles = []; // Finite-velocity swept ballistic projectiles
    this.slashEffects = [];
    this.bloodDecals = []; // Directional splatters & arterial pools
    this.corpses = []; // Persistent sliding ragdoll dead zombies
    this.gibs = []; // Bouncing dismembered limbs & skull chunks
    this.casings = []; // Spinning ejected brass shell casings
    this.sparks = []; // Wall ricochet sparks, concrete dust & explosion embers
    this.explosions = []; // Shockwave rings & fireballs
    this.acidSpits = []; // C-Virus & Nemesis ranged gastric acid projectiles
    this.acidPuddles = []; // Corrosive ground acid pools
    this.acidTickCd = 0;
    this.ashParticles = this._initAshParticles();
    this.floatingTexts = [];

    this.marketItems = [];
    this.onlineRoster = [];

    // Hitbox & Physics Debug Visualizer Toggle [H]
    this.showHitboxes = false;

    // Timers
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.reloadDuration = 1.5;
    this.dodgeCooldown = 0;
    this.dodgeTimer = 0;
    this.dodgeVec = { x: 0, y: 0 };
    this.muzzleFlashTimer = 0;
    this.muzzleFlashPos = { x: 800, y: 800 };
    this.cameraShake = 0;
    this.reticleSpread = 0.04;
    this.flashlightOn = true;
    this.lootingState = null;
    this.zoneTransitionLock = 0;
    this.netStateTimer = 0;
    this.hungerTimer = 0;

    this._recalcDerivedStats(true);
    this._bindInputs();
    this._bindNetwork();
  }

  _initAshParticles() {
    const arr = [];
    for (let i = 0; i < 55; i++) {
      arr.push({
        x: Math.random() * 1600,
        y: Math.random() * 1600,
        vx: -12 - Math.random() * 18,
        vy: 6 + Math.random() * 14,
        r: 1 + Math.random() * 2.2,
        alpha: 0.15 + Math.random() * 0.3,
      });
    }
    return arr;
  }

  _loadOrCreatePlayer() {
    try {
      const raw = localStorage.getItem(this.saveKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.name && parsed.stats && Array.isArray(parsed.loadout)) {
          parsed.x = 820;
          parsed.y = 820;
          parsed.angle = 0;
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Save load failed, creating fresh survivor", e);
    }
    return this.createFreshCharacter("Survivor_" + Math.floor(100 + Math.random() * 899), "soldier");
  }

  createFreshCharacter(name, profId) {
    const prof = window.DF_DATA.PROFESSIONS[profId] || window.DF_DATA.PROFESSIONS.soldier;
    const token = "tok_" + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);

    const loadout = [null, null, null];
    const magAmmo = [0, 0, 0];
    prof.startWeapons.forEach((wid, idx) => {
      if (wid) {
        loadout[idx] = window.DF_DATA.createItemInstance(wid, 1);
        const wdef = window.DF_DATA.WEAPONS[wid];
        magAmmo[idx] = wdef && wdef.magSize ? wdef.magSize : 0;
      }
    });

    const armor = prof.startArmor ? window.DF_DATA.createItemInstance(prof.startArmor, 1) : null;
    const backpack = [
      window.DF_DATA.createItemInstance("ammo_9mm", 72),
      window.DF_DATA.createItemInstance("med_bandage", 2),
      window.DF_DATA.createItemInstance("food_beans", 2),
    ];
    if (profId === "police") {
      backpack.push(window.DF_DATA.createItemInstance("ammo_12g", 24));
    } else if (profId === "doctor") {
      backpack.push(window.DF_DATA.createItemInstance("med_medkit", 2));
    }

    return {
      token,
      name: name || "FairviewSurvivor",
      profession: prof.id,
      created: false,
      level: 1,
      xp: 0,
      xpNext: 150,
      statPoints: 0,
      cash: prof.startCash,
      bankCash: 0,
      nourishment: 95,
      stats: { ...prof.bonuses },
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      activeSlot: 1,
      loadout,
      magAmmo,
      armor,
      backpack,
      storage: [],
      kills: 0,
      bossKills: 0,
      headshots: 0,
      x: 820,
      y: 820,
      vx: 0,
      vy: 0,
      recoilOffset: 0,
      angle: 0,
      weaponId: loadout[1] ? loadout[1].itemId : (loadout[0] ? loadout[0].itemId : "wpn_knife"),
      sprinting: false,
    };
  }

  savePlayer() {
    try {
      localStorage.setItem(this.saveKey, JSON.stringify(this.player));
    } catch (e) {
      // ignore
    }
  }

  _recalcDerivedStats(healToMax = false) {
    const s = this.player.stats;
    this.player.maxHp = 90 + Math.floor(s.endurance * 2.5) + (this.player.level - 1) * 6;
    this.player.maxStamina = 85 + Math.floor(s.endurance * 1.6 + s.agility * 1.2);
    if (healToMax) {
      this.player.hp = this.player.maxHp;
      this.player.stamina = this.player.maxStamina;
    } else {
      this.player.hp = Math.min(this.player.hp, this.player.maxHp);
      this.player.stamina = Math.min(this.player.stamina, this.player.maxStamina);
    }
    const activeItem = this.player.loadout[this.player.activeSlot];
    this.player.weaponId = activeItem ? activeItem.itemId : "wpn_knife";
  }

  start() {
    window.DF_UI.init(this);

    window.DF_NET.connect({
      token: this.player.token,
      name: this.player.name,
      profession: this.player.profession,
      level: this.player.level,
      zone: "0,0",
    });

    if (!this.player.created) {
      window.DF_UI.openCharacterCreator();
    } else {
      window.DF_UI.addRadioLog("OUTPOST", `歡迎返嚟 Nastya's Holdout，${this.player.name}！`, true);
      window.DF_UI.logEvent(`進入安全區 Nastya's Holdout [0,0]，準備好彈藥即可踏上大馬路搜刮。`, "loot");
    }

    this.lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.06, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.renderer.render(this);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  isModalOpen() {
    return window.DF_UI && window.DF_UI.isAnyModalOpen();
  }

  toggleHitboxDebug() {
    this.showHitboxes = !this.showHitboxes;
    window.DF_UI.toast(
      this.showHitboxes
        ? "🎯 已開啟 Hitbox & 物理碰撞視圖（黃=爆頭區 | 橙=軀幹OBB | 紫=四肢致殘 | 紅框=擋彈高牆 | 綠框=可越射低掩體）"
        : "已關閉 Hitbox 除錯視圖",
      "info"
    );
    window.DF_UI.updateHUD();
  }

  _bindInputs() {
    window.addEventListener("keydown", (e) => {
      window.DF_AUDIO.init();
      if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
        if (e.key === "Escape") document.activeElement.blur();
        return;
      }

      const k = e.key.toLowerCase();
      this.keys[k] = true;

      if (k === "1") this.switchWeaponSlot(0);
      if (k === "2") this.switchWeaponSlot(1);
      if (k === "3") this.switchWeaponSlot(2);
      if (k === "r") this.triggerReload();
      if (k === "q") this.quickUseMedical();
      if (k === "f") this.quickUseFood();
      if (k === "l") this.flashlightOn = !this.flashlightOn;
      if (k === "h") this.toggleHitboxDebug();
      if (k === "i" || e.key === "Tab") {
        e.preventDefault();
        window.DF_UI.togglePanel("inventory");
      }
      if (k === "m") window.DF_UI.togglePanel("map");
      if (e.key === "Escape") window.DF_UI.closeAllModals();
      if (e.code === "Space" && !this.isModalOpen()) {
        e.preventDefault();
        this.triggerDodge();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    this.canvas.addEventListener("mousemove", (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button === 0 && !this.isModalOpen()) {
        window.DF_AUDIO.init();
        this.mouse.down = true;
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) this.mouse.down = false;
    });

    this.canvas.addEventListener("wheel", (e) => {
      if (this.isModalOpen()) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = (this.player.activeSlot + dir + 3) % 3;
      this.switchWeaponSlot(next);
    });
  }

  _bindNetwork() {
    const net = window.DF_NET;

    net.on("status", (online) => {
      window.DF_UI.updateNetBadge(online, net.onlineCount);
    });

    net.on("welcome", (msg) => {
      window.DF_UI.updateNetBadge(true, msg.onlineCount);
      if (msg.sessionSeed) {
        window.DF_WORLD.sessionSeed = msg.sessionSeed >>> 0;
        if (!this.zoneData.isOutpost) {
          this.zoneData = window.DF_WORLD.generateZone(this.gx, this.gy);
          window.DF_TEXTURES.resetZoneGore(this.zoneData);
        }
      }
      if (Array.isArray(msg.market)) {
        this.marketItems = msg.market;
        window.DF_UI.renderMarket();
      }
      if (Array.isArray(msg.payouts) && msg.payouts.length > 0) {
        msg.payouts.forEach((p) => {
          this.player.cash += p.amount;
          window.DF_UI.toast(`💰 離線交易收益：${p.buyerName} 購買咗你嘅 ${p.itemName} (+$${p.amount})`, "success");
        });
        this.savePlayer();
      }
    });

    net.on("zone_state", (msg) => {
      if (msg.zone !== `${this.gx},${this.gy}`) return;
      this.aggro = msg.aggro;
      (msg.looted || []).forEach((id) => this.sessionLootedSpots.add(id));
      (msg.takenPickups || []).forEach((id) => this.sessionTakenPickups.add(id));
      this.lootedSpots = new Set(
        this.zoneData.lootSpots.filter((s) => this.sessionLootedSpots.has(s.id)).map((s) => s.id)
      );
      this._updateSectorLootProgress();
      window.DF_UI.updateNetBadge(true, msg.onlineCount || 1);

      // Sync exploded barrels in zone
      if (Array.isArray(msg.explodedBarrels)) {
        for (const bid of msg.explodedBarrels) {
          const b = this.zoneData.barrels.find((item) => item.id === bid);
          if (b) b.exploded = true;
        }
      }

      const seenPeers = new Set();
      (msg.players || []).forEach((p) => {
        if (p.id === net.playerId) return;
        seenPeers.add(p.id);
        const existing = this.peerPlayers.get(p.id);
        if (existing) {
          existing.tx = p.x;
          existing.ty = p.y;
          existing.angle = p.angle;
          existing.hp = p.hp;
          existing.maxHp = p.maxHp;
          existing.weaponId = p.weaponId;
          existing.name = p.name;
          existing.level = p.level;
        } else {
          this.peerPlayers.set(p.id, { ...p, tx: p.x, ty: p.y });
        }
      });
      for (const pid of this.peerPlayers.keys()) {
        if (!seenPeers.has(pid)) this.peerPlayers.delete(pid);
      }

      const seenZ = new Set();
      (msg.zombies || []).forEach((z) => {
        seenZ.add(z.id);
        const ex = this.serverZombies.get(z.id);
        if (ex) {
          if (ex.t === "t_zombie" && z.t === "crimson_head") {
            window.DF_UI.logEvent(`⚡ 警告：普通喪屍受創後產生二次 V-ACT 突變，化為狂暴喪屍！`, "horde");
          }
          ex.t = z.t;
          ex.tx = z.x;
          ex.ty = z.y;
          ex.a = z.a;
          ex.hp = z.hp;
          ex.mhp = z.mhp;
          ex.b = z.b;
          ex.cr = z.cr || ex.cr || 0;
        } else {
          this.serverZombies.set(z.id, { ...z, tx: z.x, ty: z.y, vx: 0, vy: 0, hitFlash: 0, cr: z.cr || 0 });
        }
      });
      for (const zid of this.serverZombies.keys()) {
        if (!seenZ.has(zid)) this.serverZombies.delete(zid);
      }
    });

    net.on("peer_shoot", (msg) => {
      const wdef = window.DF_DATA.WEAPONS[msg.weaponId] || window.DF_DATA.WEAPONS.wpn_pistol;
      window.DF_AUDIO.playShot(wdef.id);
      if (msg.melee) {
        this.slashEffects.push({ x: msg.x, y: msg.y, angle: msg.angle, range: wdef.range || 70, arc: wdef.arc || 1.2, alpha: 0.85 });
      } else {
        this._spawnBallisticProjectile(msg.x, msg.y, msg.angle, wdef, false);
      }
    });

    net.on("zombie_damaged", (msg) => {
      const z = this.serverZombies.get(msg.zid);
      if (z) {
        z.hp = msg.hp;
        z.hitFlash = 0.14;
        z.hitTwist = (Math.random() > 0.5 ? 1 : -1) * 0.28;
        if (msg.crippled) z.cr = 1;
        if (msg.attackerId !== net.playerId) {
          this.spawnDirectionalGore(z.x, z.y, z.a + Math.PI, msg.crit ? 14 : 7, z.t === "c_zombie");
          this.addFloatingText(z.x, z.y - 18, msg.crit ? `HEADSHOT ${msg.dmg}!` : `-${msg.dmg}`, msg.crit ? "#ffb703" : "#e0e0e0", msg.crit);
        }
      }
    });

    net.on("zombie_killed", (msg) => {
      const deadZ = this.serverZombies.get(msg.zid);
      this.serverZombies.delete(msg.zid);

      const killAngle = msg.killAngle !== undefined ? msg.killAngle : this.player.angle;
      const force = msg.force || 240;
      const headshot = Boolean(msg.headshot);
      const ztype = msg.ztype || (deadZ ? deadZ.t : "t_zombie");
      if (msg.killerId !== net.playerId) {
        window.DF_AUDIO.playHit(headshot, { headshot });
      }

      // Spawn physical sliding ragdoll corpse + severed gibs!
      this.spawnCorpseAndGibs(msg.x, msg.y, ztype, killAngle, force, headshot, msg.explodes);

      if (msg.explodes) {
        this._spawnExplosionVFX(msg.x, msg.y, 95, "#7dff59");
        this.addFloatingText(msg.x, msg.y - 28, "☢️ 腐屍毒爆!", "#7dff59", true);
        const d = Math.hypot(this.player.x - msg.x, this.player.y - msg.y);
        if (d < 95) {
          const pushAng = Math.atan2(this.player.y - msg.y, this.player.x - msg.x);
          this.player.vx += Math.cos(pushAng) * 260;
          this.player.vy += Math.sin(pushAng) * 260;
          this.applyDamageToPlayer(22, "Irradiated Explosion");
        }
      }

      const isKiller = msg.killerId === net.playerId || msg.killerId === "ai_bot";
      const xpShare = isKiller ? msg.xp : Math.ceil(msg.xp * 0.6);
      this.awardXP(xpShare, msg.x, msg.y);
      if (isKiller) {
        this.player.kills += 1;
        if (headshot) this.player.headshots = (this.player.headshots || 0) + 1;
        if (msg.isBoss) this.player.bossKills += 1;
        const zdef = window.DF_DATA.ZOMBIES[ztype] || window.DF_DATA.ZOMBIES.t_zombie;
        if (msg.isBoss || ztype !== "t_zombie" || headshot) {
          window.DF_UI.logEvent(
            `${headshot ? "💀 爆頭擊殺" : "🩸 擊殺"}【${zdef.name}】(+${xpShare} XP${msg.cash > 0 ? `, +$${msg.cash}` : ""})`,
            msg.isBoss ? "rare" : "combat"
          );
        }
        if (msg.cash > 0) {
          this.player.cash += msg.cash;
          this.addFloatingText(msg.x, msg.y - 38, `+$${msg.cash}`, "#52b788", true);
        }
        this.savePlayer();
      }
    });

    net.on("barrel_exploded", (msg) => {
      const brl = this.zoneData.barrels.find((b) => b.id === msg.barrelId);
      if (brl && !brl.exploded) {
        brl.exploded = true;
        this._triggerBarrelExplosionLocalEffects(brl.x, brl.y);
      }
    });

    net.on("zombie_attack", (msg) => {
      const zAttacker = this.serverZombies.get(msg.zid);
      if (zAttacker) {
        zAttacker.attackLunge = 9.5;
      }
      if (msg.targetId === net.playerId) {
        const z = zAttacker;
        if (z) {
          const ang = Math.atan2(this.player.y - z.y, this.player.x - z.x);
          const push = msg.isBoss ? 320 : 145;
          this.player.vx += Math.cos(ang) * push;
          this.player.vy += Math.sin(ang) * push;
        }
        this.player.bloodyBoots = Math.max(this.player.bloodyBoots || 0, 6);
        this.applyDamageToPlayer(msg.dmg, msg.isBoss ? "BOSS 猛擊" : "喪屍抓擊");
      }
    });

    net.on("zombie_spit", (msg) => {
      window.DF_AUDIO.playAcidSizzle();
      this.acidSpits.push({
        x: msg.x,
        y: msg.y,
        vx: msg.vx,
        vy: msg.vy,
        dmg: msg.dmg || 15,
        maxDist: msg.range || 390,
        traveled: 0,
      });
    });

    net.on("zombie_pounce", (msg) => {
      const z = this.serverZombies.get(msg.zid);
      if (z) {
        z.vx = (z.vx || 0) + msg.vx;
        z.vy = (z.vy || 0) + msg.vy;
        z.attackLunge = 14;
      }
    });

    net.on("boss_alert", (msg) => {
      window.DF_AUDIO.playBossSiren();
      this.cameraShake = 18;
      window.DF_UI.showBossBanner(`⚠️ 警告：特級變異首領 ${msg.bossName} 已闖入街區！瞄準頭部或弱點射擊！`);
      window.DF_UI.addRadioLog("WARNING", `街區 [${msg.zone}] 偵測到特級變異體 ${msg.bossName}！`, true);
      window.DF_UI.logEvent(`☠️ 高危 BOSS【${msg.bossName}】已闖入本街區！`, "horde");
    });

    net.on("loot_granted", (msg) => {
      this.sessionLootedSpots.add(msg.spotId);
      this.lootedSpots.add(msg.spotId);
      this._updateSectorLootProgress();
      this._grantLootReward(msg.tier, msg.pool);
    });

    net.on("loot_denied", (msg) => {
      this.sessionLootedSpots.add(msg.spotId);
      this.lootedSpots.add(msg.spotId);
      this._updateSectorLootProgress();
      window.DF_UI.toast("呢個物資點本局已經被搜刮過（唔會再重生），請推進去其他鋪頭或街區！", "warn");
    });

    net.on("market_list", (msg) => {
      this.marketItems = msg.items || [];
      window.DF_UI.renderMarket();
      if (msg.toast) window.DF_UI.addRadioLog("MARKET", msg.toast, true);
    });

    net.on("market_bought", (msg) => {
      if (this.player.backpack.length < 16) {
        this.player.cash -= msg.cost;
        const inst = { ...msg.item, uid: "itm_" + Math.random().toString(36).slice(2, 9) };
        this.player.backpack.push(inst);
        this.savePlayer();
        window.DF_UI.toast(
          msg.cancelled ? `已取回上架物品：${inst.name}` : `成功購買 ${inst.name} (-$${msg.cost})`,
          "success"
        );
      } else if (this.player.storage.length < 32) {
        this.player.cash -= msg.cost;
        this.player.storage.push({ ...msg.item, uid: "itm_" + Math.random().toString(36).slice(2, 9) });
        this.savePlayer();
        window.DF_UI.toast(`背包已滿，購買嘅 ${msg.item.name} 已自動存入 Outpost 倉庫！`, "success");
      }
      window.DF_UI.refreshAll();
    });

    net.on("market_payout", (msg) => {
      this.player.cash += msg.amount;
      this.savePlayer();
      window.DF_AUDIO.playLoot();
      window.DF_UI.toast(`💰 ${msg.buyerName} 買咗你上架嘅 ${msg.itemName}！收到 +$${msg.amount}`, "success");
      window.DF_UI.refreshAll();
    });

    net.on("market_error", (msg) => {
      window.DF_UI.toast(msg.message || "交易失敗", "error");
    });

    net.on("radio", (msg) => {
      window.DF_UI.addRadioLog(msg.sender, msg.text, msg.system);
    });

    net.on("roster", (msg) => {
      this.onlineRoster = msg.players || [];
      window.DF_UI.renderRoster(this.onlineRoster);
    });
  }

  // ==========================================================================
  // Zone Navigation
  // ==========================================================================
  enterZone(newGx, newGy, entryX = 800, entryY = 800) {
    const MAX_G = window.DF_DATA.MAX_GRID;
    this.gx = Math.max(0, Math.min(MAX_G, newGx));
    this.gy = Math.max(0, Math.min(MAX_G, newGy));
    this.zoneData = window.DF_WORLD.generateZone(this.gx, this.gy);
    window.DF_TEXTURES.resetZoneGore(this.zoneData);
    this.player.x = entryX;
    this.player.y = entryY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.renderer.camX = entryX;
    this.renderer.camY = entryY;

    this.serverZombies.clear();
    this.localZombies = [];
    this.peerPlayers.clear();
    this.bloodDecals = [];
    this.corpses = [];
    this.gibs = [];
    this.casings = [];
    this.sparks = [];
    this.explosions = [];
    this.acidSpits = [];
    this.acidPuddles = [];
    this.projectiles = [];
    this.lootingState = null;
    this.zoneTransitionLock = 0.8;
    this.announcedSpecials.clear();
    this.lastAggroStage = 0;

    this.lootedSpots = new Set(
      this.zoneData.lootSpots.filter((s) => this.sessionLootedSpots.has(s.id)).map((s) => s.id)
    );
    this._updateSectorLootProgress();

    if (this.zoneData.isOutpost) {
      this.aggro = 0;
      window.DF_UI.toast("🛡️ 已返回安全區 Nastya's Holdout！", "success");
      window.DF_UI.logEvent("🛡️ 安全返回 Nastya's Holdout [0,0]。", "loot");
    } else {
      const info = window.DF_DATA.getZoneDangerInfo(this.gx, this.gy);
      const hasGun = this.zoneData.buildings.some((b) => b.type === "gunshop");
      const shopNames = this.zoneData.buildings.map((b) => b.name.split(" ")[1] || b.name).join(" · ");
      window.DF_UI.toast(
        hasGun
          ? `🔥 發現稀有【武器店】街區！(${info.label})`
          : `進入 ${info.label}（本區店鋪：${shopNames}）`,
        hasGun ? "success" : "info"
      );
      window.DF_UI.logEvent(`🏙️ 踏入 [${this.gx},${this.gy}] 大街：${shopNames}`, hasGun ? "rare" : "combat");
      if (hasGun) {
        window.DF_UI.logEvent(`★ 本街區發現稀有【BULLSEYE 武器店】，快入內搜刮軍火！`, "rare");
      }
      if (!window.DF_NET.connected) {
        this._spawnOfflineZombies();
      }
    }

    if (this.aiBotEnabled && !this.zoneData.isOutpost) {
      this.aiBot = {
        id: "ai_bot",
        name: "Sgt. Carver [AI 隊友]",
        level: Math.max(2, this.player.level),
        x: entryX + 45,
        y: entryY + 35,
        angle: 0,
        hp: 160,
        maxHp: 160,
        weaponId: "wpn_mp5",
        fireCd: 0,
      };
    } else {
      this.aiBot = null;
    }

    window.DF_NET.send({
      type: "enter_zone",
      zone: `${this.gx},${this.gy}`,
      x: this.player.x,
      y: this.player.y,
    });

    window.DF_UI.updateHUD();
  }

  toggleSquadBot() {
    this.aiBotEnabled = !this.aiBotEnabled;
    if (this.aiBotEnabled && !this.zoneData.isOutpost) {
      this.aiBot = {
        id: "ai_bot",
        name: "Sgt. Carver [AI 隊友]",
        level: Math.max(2, this.player.level),
        x: this.player.x + 48,
        y: this.player.y + 32,
        angle: this.player.angle,
        hp: 160,
        maxHp: 160,
        weaponId: "wpn_mp5",
        fireCd: 0,
      };
      window.DF_UI.toast("🤖 AI 戰術隊友 Sgt. Carver 已加入同場掩護！", "success");
    } else {
      this.aiBot = null;
      window.DF_UI.toast(
        this.aiBotEnabled ? "🤖 AI 隊友已待命（踏出 Outpost 進入廢墟時自動隨行）" : "已解散 AI 隊友",
        "info"
      );
    }
    window.DF_UI.updateHUD();
  }

  // ==========================================================================
  // Main Physics & Simulation Step
  // ==========================================================================
  update(dt) {
    if (this.zoneTransitionLock > 0) this.zoneTransitionLock -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer -= dt;
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 36);
    if (this.player.recoilOffset > 0) this.player.recoilOffset = Math.max(0, this.player.recoilOffset - dt * 32);
    if (Math.abs(this.meleeSwingAngle) > 0.005) {
      this.meleeSwingAngle *= Math.exp(-14 * dt);
    } else {
      this.meleeSwingAngle = 0;
    }

    if (!this.zoneData.isOutpost) {
      this.hungerTimer += dt;
      if (this.hungerTimer >= 9.0) {
        this.hungerTimer = 0;
        this.player.nourishment = Math.max(0, this.player.nourishment - 1);
      }
    }

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this._finishReload();
    }

    // Exact cursor world position for anatomical headshot targeting
    this.mouse.worldX = this.mouse.x - this.renderer.width / 2 + this.renderer.camX;
    this.mouse.worldY = this.mouse.y - this.renderer.height / 2 + this.renderer.camY;
    this.player.angle = Math.atan2(this.mouse.worldY - this.player.y, this.mouse.worldX - this.player.x);

    // Input Movement + Rigid-body Momentum Integration
    let mx = 0;
    let my = 0;
    if (!this.isModalOpen()) {
      if (this.keys["w"] || this.keys["arrowup"]) my -= 1;
      if (this.keys["s"] || this.keys["arrowdown"]) my += 1;
      if (this.keys["a"] || this.keys["arrowleft"]) mx -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) mx += 1;
    }

    const moving = mx !== 0 || my !== 0;
    if (moving) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
    }

    const agiFactor = 1 + this.player.stats.agility * 0.009;
    let moveSpeed = 164 * agiFactor;
    this.player.sprinting = false;

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      mx = this.dodgeVec.x;
      my = this.dodgeVec.y;
      moveSpeed = 435;
    } else if (moving && this.keys["shift"] && this.player.stamina > 4) {
      this.player.sprinting = true;
      moveSpeed *= 1.52;
      this.player.stamina = Math.max(0, this.player.stamina - 26 * dt);
    } else {
      const regen = moving ? 13 : 25;
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + regen * dt);
    }

    // Apply player velocity + external knockback impulse (vx, vy) with surface friction
    const totalVx = mx * moveSpeed + (this.player.vx || 0);
    const totalVy = my * moveSpeed + (this.player.vy || 0);
    this.player.vx *= Math.exp(-10 * dt);
    this.player.vy *= Math.exp(-10 * dt);

    if (Math.abs(totalVx) > 0.5 || Math.abs(totalVy) > 0.5) {
      const prevX = this.player.x;
      const prevY = this.player.y;
      const nx = this.player.x + totalVx * dt;
      const ny = this.player.y + totalVy * dt;
      const resolved = window.DF_WORLD.resolveCircleWalls(nx, ny, 15, this.zoneData.moveColliders);
      this.player.x = resolved.x;
      this.player.y = resolved.y;

      // Update lower-body leg orientation & stride animation + bloody bootprints!
      const movedDist = Math.hypot(this.player.x - prevX, this.player.y - prevY);
      if (moving && movedDist > 0.1) {
        const targetLeg = Math.atan2(my, mx);
        let diff = targetLeg - (this.player.legAngle || 0);
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.legAngle = (this.player.legAngle || 0) + diff * Math.min(1, dt * 14);
        this.player.walkPhase = (this.player.walkPhase || 0) + movedDist * 0.13;

        // Check if stepping through a corpse blood pool
        for (const c of this.corpses) {
          if (Math.hypot(this.player.x - c.x, this.player.y - c.y) < c.poolR + 10) {
            this.player.bloodyBoots = 10;
            break;
          }
        }

        const stepSign = Math.sin(this.player.walkPhase) >= 0 ? 1 : -1;
        if (stepSign !== this.player.lastStepSign) {
          this.player.lastStepSign = stepSign;
          let stepSurface = "asphalt";
          for (const b of this.zoneData.buildings) {
            if (!b.isRuins && this.player.x >= b.x && this.player.x <= b.x + b.w && this.player.y >= b.y && this.player.y <= b.y + b.h) {
              stepSurface = b.floor === "wood" ? "wood" : "asphalt";
              break;
            }
          }
          window.DF_AUDIO.playFootstep(stepSurface, this.player.bloodyBoots > 0);
          if (!this.zoneData.isOutpost && this.player.bloodyBoots > 0) {
            window.DF_TEXTURES.paintBootprint(
              this.player.x,
              this.player.y,
              this.player.legAngle,
              stepSign,
              Math.min(0.55, this.player.bloodyBoots * 0.06)
            );
            this.player.bloodyBoots -= 1;
          }
        }
      }
      if (moving && this.lootingState) this.lootingState = null;
    } else {
      this.player.walkPhase = 0;
    }

    // Barrel circular obstacle collision for player
    for (const brl of this.zoneData.barrels) {
      if (brl.exploded) continue;
      const dx = this.player.x - brl.x;
      const dy = this.player.y - brl.y;
      const minD = 15 + brl.r;
      const d = Math.hypot(dx, dy);
      if (d < minD && d > 0.01) {
        this.player.x += (dx / d) * (minD - d);
        this.player.y += (dy / d) * (minD - d);
      }
    }

    // Dynamic DF1 Crosshair Reticle Spread
    const accStat = this.player.stats.accuracy;
    const baseSpread = Math.max(0.012, 0.08 - accStat * 0.0014);
    const targetSpread = baseSpread + (moving ? 0.042 : 0) + (this.player.sprinting ? 0.048 : 0);
    this.reticleSpread += (targetSpread - this.reticleSpread) * 0.16;

    if (this.mouse.down && !this.isModalOpen() && !this.zoneData.isOutpost) {
      this.tryFireWeapon();
    }

    this._updateInteraction(dt, moving);
    this._checkFloorPickups();
    this._checkZoneExits();

    // Update Server Zombies with local knockback velocity + crowd separation physics!
    const activeZombies = this.getRenderZombies();
    for (const z of this.serverZombies.values()) {
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.hitTwist) z.hitTwist *= Math.exp(-12 * dt);
      if (z.attackLunge > 0) z.attackLunge = Math.max(0, z.attackLunge - dt * 34);
      z.vx = (z.vx || 0) * Math.exp(-9 * dt);
      z.vy = (z.vy || 0) * Math.exp(-9 * dt);
      z.x += (z.tx - z.x) * Math.min(1, dt * 13) + z.vx * dt;
      z.y += (z.ty - z.y) * Math.min(1, dt * 13) + z.vy * dt;

      // Wounded or dismembered zombies drip arterial blood drops as they shamble!
      if ((z.severedL || z.severedR || z.hp < z.mhp * 0.5) && Math.random() < 0.08) {
        window.DF_TEXTURES.paintDirectionalSplatter(z.x, z.y, z.a + Math.PI, 4, z.t === "c_zombie");
      }
      if (Math.random() < 0.003) window.DF_AUDIO.playZombieGroan(z.t);
    }

    // Apply physical crowd separation, player-vs-zombie body collision & live Event Log detections!
    if (!this.zoneData.isOutpost && activeZombies.length > 0) {
      window.DF_PHYSICS.resolveCrowdSeparation(activeZombies, this.zoneData.moveColliders);
      window.DF_PHYSICS.resolvePlayerVsZombies(
        this.player,
        activeZombies,
        this.zoneData.moveColliders,
        this.dodgeTimer > 0
      );
      this._scanZombieThreatsForEventLog(activeZombies);
    }

    for (const peer of this.peerPlayers.values()) {
      const dxp = peer.tx - peer.x;
      const dyp = peer.ty - peer.y;
      const dStep = Math.hypot(dxp, dyp);
      peer.x += dxp * Math.min(1, dt * 14);
      peer.y += dyp * Math.min(1, dt * 14);
      if (dStep > 0.6) {
        peer.legAngle = Math.atan2(dyp, dxp);
        peer.walkPhase = (peer.walkPhase || 0) + dStep * 0.14;
      } else {
        peer.walkPhase = 0;
      }
    }

    if (!window.DF_NET.connected && !this.zoneData.isOutpost) {
      this._updateOfflineZombies(dt);
    }

    if (this.aiBot && !this.zoneData.isOutpost) {
      this._updateAIBot(dt);
    }

    // Step Swept Finite-Velocity Ballistic Projectiles & C-Virus Gastric Acid!
    this._updateProjectiles(dt, activeZombies);
    this._updateAcidAttacks(dt);

    // Step Ragdoll Corpses, Dismembered Gibs, Brass Casings, Sparks & Ash Fog
    this._updateGoreAndPhysicsProps(dt);
    window.DF_AUDIO.updateAmbience(this);

    // Send local player state @ 15 Hz
    this.netStateTimer += dt;
    if (this.netStateTimer >= 0.066) {
      this.netStateTimer = 0;
      window.DF_NET.send({
        type: "state",
        x: Math.round(this.player.x * 10) / 10,
        y: Math.round(this.player.y * 10) / 10,
        angle: Math.round(this.player.angle * 100) / 100,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        weaponId: this.player.weaponId,
        sprinting: this.player.sprinting,
        level: this.player.level,
        name: this.player.name,
      });
      window.DF_UI.updateHUD();
    }
  }

  // ==========================================================================
  // Swept Ballistic Projectiles, Multi-Zone Hitboxes & Ricochet Physics
  // ==========================================================================
  _spawnBallisticProjectile(ox, oy, angle, wdef, isOwner, aimX = null, aimY = null) {
    const speed = wdef.pellets > 1 ? 1280 + Math.random() * 160 : 1620;
    const pierce = wdef.id === "wpn_magnum" ? 2 : wdef.id === "wpn_m4" || wdef.id === "wpn_minigun" ? 1 : 0;
    const muzzleX = ox + Math.cos(angle) * 24;
    const muzzleY = oy + Math.sin(angle) * 24;

    this.projectiles.push({
      x: muzzleX,
      y: muzzleY,
      prevX: ox + Math.cos(angle) * 12,
      prevY: oy + Math.sin(angle) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      speed,
      traveled: 0,
      maxRange: wdef.range || 650,
      dmg: wdef.dmg,
      critChance: wdef.critChance,
      knockback: wdef.knockback * 15, // Impulse force
      pierceLeft: pierce,
      hitIds: new Set(),
      isOwner,
      aimX,
      aimY,
      heavy: wdef.id === "wpn_magnum" || wdef.id === "wpn_m4" || wdef.id === "wpn_minigun",
    });
  }

  _updateProjectiles(dt, zombies) {
    // High-cover colliders that block bullets (walls + tall ambulances/shelves; NOT low cars/sandbags!)
    const bulletBlockers = this.zoneData.moveColliders.filter((c) => c.blocksBullets);

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      b.prevX = b.x;
      b.prevY = b.y;

      const stepDist = b.speed * dt;
      let nx = b.x + b.vx * dt;
      let ny = b.y + b.vy * dt;

      // 1. Check earliest High-Wall / Tall-Vehicle intersection
      let wallHit = null;
      for (let w = 0; w < bulletBlockers.length; w++) {
        const h = window.DF_PHYSICS.segmentVsAABB(b.x, b.y, nx, ny, bulletBlockers[w]);
        if (h && (!wallHit || h.t < wallHit.t)) {
          wallHit = { ...h, rect: bulletBlockers[w] };
        }
      }

      if (wallHit) {
        nx = wallHit.x;
        ny = wallHit.y;
      }

      // 2. Check Shootable Explosive Red Fuel Barrels along segment [b.x,b.y -> nx,ny]
      let barrelHit = null;
      for (const brl of this.zoneData.barrels) {
        if (brl.exploded) continue;
        const h = window.DF_PHYSICS.segmentVsCircle(b.x, b.y, nx, ny, brl.x, brl.y, brl.r + 2);
        if (h && (!barrelHit || h.t < barrelHit.t)) {
          barrelHit = { ...h, barrel: brl };
        }
      }

      // 3. Check Zombies' Multi-Zone Anatomical Hitboxes along segment [b.x,b.y -> nx,ny]
      const zHits = [];
      for (let zIdx = 0; zIdx < zombies.length; zIdx++) {
        const z = zombies[zIdx];
        if (b.hitIds.has(z.id)) continue;
        const zh = window.DF_PHYSICS.testSegmentVsZombie(b.x, b.y, nx, ny, z, b.aimX, b.aimY);
        if (zh) {
          zHits.push({ ...zh, zombie: z });
        }
      }
      zHits.sort((a, c) => a.t - c.t);

      // Process barrel hit if earlier than zombie
      if (barrelHit && (!zHits.length || barrelHit.t <= zHits[0].t)) {
        this._spawnWallSparks(barrelHit.x, barrelHit.y, barrelHit.nx, barrelHit.ny, true);
        window.DF_AUDIO.playRicochet(true);
        if (b.isOwner) {
          barrelHit.barrel.hp -= b.dmg;
          if (barrelHit.barrel.hp <= 0 && !barrelHit.barrel.exploded) {
            this.detonateBarrel(barrelHit.barrel);
          }
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      // Process anatomical zombie hits (supporting over-penetration / piercing!)
      let consumed = false;
      for (const hit of zHits) {
        b.hitIds.add(hit.zombie.id);
        if (b.isOwner) {
          this._applyAnatomicalBulletHit(b, hit.zombie, hit.part, hit.x, hit.y);
        } else {
          this.spawnDirectionalGore(hit.x, hit.y, b.angle, 7, hit.zombie.t === "c_zombie");
        }

        if (b.pierceLeft > 0 && hit.part.zone !== "armor") {
          b.pierceLeft -= 1;
          b.dmg = Math.round(b.dmg * 0.68); // Reduced kinetic energy after piercing through flesh
        } else {
          b.x = hit.x;
          b.y = hit.y;
          consumed = true;
          break;
        }
      }

      if (consumed) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (wallHit) {
        // Concrete dust & metal ricochet sparks along reflected normal!
        const isMetal = Boolean(wallHit.rect.kind);
        this._spawnWallSparks(wallHit.x, wallHit.y, wallHit.nx, wallHit.ny, isMetal);
        window.DF_AUDIO.playRicochet(isMetal);
        this.projectiles.splice(i, 1);
        continue;
      }

      b.x = nx;
      b.y = ny;
      b.traveled += stepDist;
      if (b.traveled >= b.maxRange) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _applyAnatomicalBulletHit(bullet, z, part, hitX, hitY) {
    const critStatBonus = this.player.stats.critical * 0.0045;
    const isHeadshot = part.zone === "head";
    const isArmor = part.zone === "armor";
    const isLimb = part.zone === "limb";
    const isRandomCrit = !isArmor && Math.random() < bullet.critChance + critStatBonus;

    let mult = part.mult;
    if (!isHeadshot && isRandomCrit) mult *= 1.75;

    const finalDmg = Math.max(2, Math.round(bullet.dmg * mult));
    const mass = window.DF_PHYSICS.getMass(z.t);
    const impulse = (bullet.knockback * (isHeadshot ? 1.35 : 1.0)) / mass;
    const kx = Math.cos(bullet.angle) * (impulse * 0.11);
    const ky = Math.sin(bullet.angle) * (impulse * 0.11);

    // Local immediate rigid-body velocity reaction + live limb dismemberment!
    z.vx = (z.vx || 0) + Math.cos(bullet.angle) * impulse;
    z.vy = (z.vy || 0) + Math.sin(bullet.angle) * impulse;
    z.hitFlash = 0.14;
    z.hitTwist = (part.side === "L" ? 0.34 : -0.34);

    if (isLimb && !z.b) {
      z.cr = 1;
      // Blow the zombie's arm clean off on solid limb shots!
      if (part.side === "L" && !z.severedL && (finalDmg >= 22 || Math.random() < 0.65)) {
        z.severedL = true;
        this._spawnSeveredLimbGib(hitX, hitY, bullet.angle, z.t);
        const zdef = window.DF_DATA.ZOMBIES[z.t] || window.DF_DATA.ZOMBIES.t_zombie;
        window.DF_UI.logEvent(`🦵 射斷咗【${zdef.name}】手臂，令其流血致殘減速！`, "combat");
      } else if (part.side === "R" && !z.severedR && (finalDmg >= 22 || Math.random() < 0.65)) {
        z.severedR = true;
        this._spawnSeveredLimbGib(hitX, hitY, bullet.angle, z.t);
        const zdef = window.DF_DATA.ZOMBIES[z.t] || window.DF_DATA.ZOMBIES.t_zombie;
        window.DF_UI.logEvent(`🦵 射斷咗【${zdef.name}】手臂，令其流血致殘減速！`, "combat");
      }
    }

    if (isArmor) {
      window.DF_AUDIO.playRicochet(true);
      this._spawnWallSparks(hitX, hitY, -Math.cos(bullet.angle), -Math.sin(bullet.angle), true);
      this.addFloatingText(hitX, hitY - 16, `🛡️ 護甲彈開 ${finalDmg}`, "#94a3b8", false);
    } else if (isHeadshot) {
      window.DF_AUDIO.playHit(true, { headshot: true });
      this.spawnDirectionalGore(hitX, hitY, bullet.angle, 18, z.t === "c_zombie");
      this.addFloatingText(hitX, hitY - 22, `💀 HEADSHOT! ${finalDmg}`, "#ffbe0b", true);
    } else if (isLimb) {
      window.DF_AUDIO.playHit(false, { sever: true });
      this.spawnDirectionalGore(hitX, hitY, bullet.angle, 9, z.t === "c_zombie");
      this.addFloatingText(hitX, hitY - 18, `🦵 致殘! ${finalDmg}`, "#c77dff", false);
    } else {
      window.DF_AUDIO.playHit(isRandomCrit, { headshot: isRandomCrit });
      this.spawnDirectionalGore(hitX, hitY, bullet.angle, isRandomCrit ? 13 : 8, z.t === "c_zombie");
      this.addFloatingText(
        hitX,
        hitY - 18,
        isRandomCrit ? `CRITICAL! ${finalDmg}` : `${finalDmg}`,
        isRandomCrit ? "#ff9f1c" : "#f8f9fa",
        isRandomCrit
      );
    }

    this._sendOrApplyZombieDamage(z, finalDmg, isHeadshot || isRandomCrit, kx, ky, isHeadshot, isLimb, bullet.angle, impulse);
  }

  detonateBarrel(brl) {
    brl.exploded = true;
    this._triggerBarrelExplosionLocalEffects(brl.x, brl.y);
    window.DF_NET.send({ type: "barrel_explode", barrelId: brl.id, x: brl.x, y: brl.y });

    // Damage & blast back all nearby zombies (and player if too close!)
    const blastR = 175;
    for (const z of this.getRenderZombies()) {
      const dx = z.x - brl.x;
      const dy = z.y - brl.y;
      const d = Math.hypot(dx, dy);
      if (d <= blastR) {
        const falloff = 1 - (d / blastR) * 0.65;
        const dmg = Math.round(210 * falloff);
        const ang = Math.atan2(dy, dx);
        const impulse = (520 * falloff) / window.DF_PHYSICS.getMass(z.t);
        z.vx = (z.vx || 0) + Math.cos(ang) * impulse;
        z.vy = (z.vy || 0) + Math.sin(ang) * impulse;
        this._sendOrApplyZombieDamage(z, dmg, true, Math.cos(ang) * 48, Math.sin(ang) * 48, true, true, ang, impulse);
      }
    }

    const pd = Math.hypot(this.player.x - brl.x, this.player.y - brl.y);
    if (pd < 145) {
      const ang = Math.atan2(this.player.y - brl.y, this.player.x - brl.x);
      this.player.vx += Math.cos(ang) * 340;
      this.player.vy += Math.sin(ang) * 340;
      this.applyDamageToPlayer(Math.round(36 * (1 - pd / 155)), "油桶爆炸衝擊");
    }
  }

  _triggerBarrelExplosionLocalEffects(x, y) {
    window.DF_AUDIO.playExplosion();
    this.cameraShake = 20;
    this.muzzleFlashTimer = 0.14;
    this.muzzleFlashPos = { x, y };
    this._spawnExplosionVFX(x, y, 165, "#ff5400");
    this.addFloatingText(x, y - 32, "💥 燃油桶引爆! (+噪音)", "#ff6b35", true);
    for (let s = 0; s < 26; s++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 340;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.35,
        color: s % 2 === 0 ? "#ff9f1c" : "#ff4d00",
        size: 3.2,
      });
    }
  }

  // ==========================================================================
  // Gore Physics: Persistent Sliding Corpses, Severed Gibs, Casings & Sparks
  // ==========================================================================
  spawnDirectionalGore(x, y, angle, count = 10, toxicGreen = false) {
    // Paint permanent multi-layered coagulated blood splatter directly onto 1600x1600 goreCanvas!
    window.DF_TEXTURES.paintDirectionalSplatter(x, y, angle, count, toxicGreen);

    // Flying blood droplets
    for (let p = 0; p < count; p++) {
      const a = angle + (Math.random() - 0.5) * 0.95;
      const spd = 85 + Math.random() * 240;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.16 + Math.random() * 0.18,
        color: toxicGreen ? "#62b536" : "#8f070b",
        size: 2.3,
      });
    }
  }

  spawnCorpseAndGibs(x, y, ztype, killAngle, force, headshot, exploded) {
    const zdef = window.DF_DATA.ZOMBIES[ztype] || window.DF_DATA.ZOMBIES.t_zombie;
    const toxic = ztype === "c_zombie";
    window.DF_TEXTURES.paintBloodMassacre(x, y, headshot ? 72 : 52, headshot ? 95 : 62, Math.random, toxic);
    this.spawnDirectionalGore(x, y, killAngle, headshot ? 22 : 14, toxic);

    if (!exploded) {
      if (this.corpses.length > 65) this.corpses.shift();
      const mass = window.DF_PHYSICS.getMass(ztype);
      const slideSpd = Math.min(340, (force || 220) / Math.sqrt(mass));
      this.corpses.push({
        x,
        y,
        vx: Math.cos(killAngle) * slideSpd,
        vy: Math.sin(killAngle) * slideSpd,
        angle: killAngle + (Math.random() - 0.5) * 0.5,
        vRot: (Math.random() - 0.5) * 6,
        ztype,
        r: zdef.radius,
        color: zdef.color,
        skin: zdef.skin,
        headPopped: headshot,
        missingArm: force > 280 || Math.random() < 0.35,
        poseIdx: Math.floor(Math.random() * 2),
        poolVariant: Math.floor(Math.random() * 4),
        poolAngle: Math.random() * Math.PI * 2,
        poolR: 5,
        maxPoolR: zdef.radius * (headshot ? 1.5 : 1.2),
        twitchTimer: 1.15,
        toxic,
      });
    }

    // Physical bouncing dismembered meat/bone gibs
    const gibCount = exploded ? 11 : headshot ? 6 : 3;
    for (let g = 0; g < gibCount; g++) {
      if (this.gibs.length > 90) this.gibs.shift();
      const a = exploded ? Math.random() * Math.PI * 2 : killAngle + (Math.random() - 0.5) * 1.3;
      const spd = 90 + Math.random() * 250;
      this.gibs.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        kind: g === 0 && headshot ? "skull" : g % 2 === 0 ? "limb" : "meat",
        color: toxic ? "#5ec435" : "#8c1418",
        skin: zdef.skin,
        life: 14.0,
      });
    }
  }

  _ejectShellCasing(wdef) {
    if (this.casings.length > 85) this.casings.shift();
    const rightAng = this.player.angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.45;
    const spd = 65 + Math.random() * 75;
    this.casings.push({
      x: this.player.x + Math.cos(this.player.angle) * 12,
      y: this.player.y + Math.sin(this.player.angle) * 12,
      vx: Math.cos(rightAng) * spd,
      vy: Math.sin(rightAng) * spd,
      rot: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 18,
      color: wdef.ammoType === "ammo_12g" ? "#c92a2a" : "#e9c46a",
    });
  }

  _spawnWallSparks(x, y, nx, ny, isMetal = false) {
    const baseAng = Math.atan2(ny, nx);
    for (let i = 0; i < 7; i++) {
      const a = baseAng + (Math.random() - 0.5) * 1.2;
      const spd = 70 + Math.random() * 170;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.14 + Math.random() * 0.14,
        color: isMetal ? "#ffd166" : "#adb5bd",
        size: isMetal ? 2.2 : 2.6,
      });
    }
  }

  _spawnExplosionVFX(x, y, maxR, color) {
    this.explosions.push({ x, y, r: 10, maxR, alpha: 0.95, color });
  }

  _updateGoreAndPhysicsProps(dt) {
    const colliders = this.zoneData.moveColliders;

    // Sliding ragdoll corpses with asphalt friction, nerve twitch & arterial blood pooling
    for (const c of this.corpses) {
      if (c.twitchTimer > 0) c.twitchTimer = Math.max(0, c.twitchTimer - dt);
      const spd = Math.hypot(c.vx, c.vy);
      if (spd > 2) {
        const res = window.DF_WORLD.resolveCircleWalls(c.x + c.vx * dt, c.y + c.vy * dt, c.r * 0.7, colliders);
        c.x = res.x;
        c.y = res.y;
        if (res.hitWall) {
          c.vx *= -0.25;
          c.vy *= -0.25;
        }
        c.vx *= Math.exp(-6.5 * dt);
        c.vy *= Math.exp(-6.5 * dt);
        c.angle += c.vRot * dt;
        c.vRot *= Math.exp(-8 * dt);
      } else if (c.poolR < c.maxPoolR) {
        c.poolR = Math.min(c.maxPoolR, c.poolR + dt * 4.5);
      }
    }

    // Bouncing severed gibs leaving blood streaks
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i];
      const spd = Math.hypot(g.vx, g.vy);
      if (spd > 8) {
        const res = window.DF_WORLD.resolveCircleWalls(g.x + g.vx * dt, g.y + g.vy * dt, 5, colliders);
        g.x = res.x;
        g.y = res.y;
        if (res.hitWall) {
          g.vx *= -0.4;
          g.vy *= -0.4;
        }
        g.vx *= Math.exp(-5.5 * dt);
        g.vy *= Math.exp(-5.5 * dt);
        g.rot += g.vRot * dt;
        if (Math.random() < 0.22 && this.bloodDecals.length < 220) {
          this.bloodDecals.push({ x: g.x, y: g.y, r: 2.8, stretch: 1.1, angle: g.rot, color: "rgba(110, 12, 15, 0.65)" });
        }
      }
      g.life -= dt;
      if (g.life <= 0) this.gibs.splice(i, 1);
    }

    // Ejected brass shell casings
    for (const cs of this.casings) {
      if (Math.abs(cs.vx) + Math.abs(cs.vy) > 3) {
        cs.x += cs.vx * dt;
        cs.y += cs.vy * dt;
        cs.vx *= Math.exp(-8 * dt);
        cs.vy *= Math.exp(-8 * dt);
        cs.rot += cs.vRot * dt;
      }
    }

    // Sparks & droplets
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }

    // Shockwave explosions
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.r += (ex.maxR - ex.r) * Math.min(1, dt * 14);
      ex.alpha -= dt * 2.4;
      if (ex.alpha <= 0) this.explosions.splice(i, 1);
    }

    for (let i = this.slashEffects.length - 1; i >= 0; i--) {
      this.slashEffects[i].alpha -= dt * 4.5;
      if (this.slashEffects[i].alpha <= 0) this.slashEffects.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 30 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // Drifting horror ash / embers across Fairview
    const W = window.DF_DATA.WORLD_SIZE;
    for (const a of this.ashParticles) {
      a.x = (a.x + a.vx * dt + W) % W;
      a.y = (a.y + a.vy * dt + W) % W;
    }
  }

  // ==========================================================================
  // Weapon Firing, Melee Anatomical Cleave & Reloading
  // ==========================================================================
  switchWeaponSlot(slotIdx) {
    if (slotIdx < 0 || slotIdx > 2) return;
    this.player.activeSlot = slotIdx;
    this.reloadTimer = 0;
    const item = this.player.loadout[slotIdx];
    this.player.weaponId = item ? item.itemId : "wpn_knife";
    window.DF_UI.updateHUD();
  }

  triggerDodge() {
    if (this.dodgeCooldown > 0 || this.player.stamina < 22) return;
    let dx = 0;
    let dy = 0;
    if (this.keys["w"]) dy -= 1;
    if (this.keys["s"]) dy += 1;
    if (this.keys["a"]) dx -= 1;
    if (this.keys["d"]) dx += 1;
    if (dx === 0 && dy === 0) {
      dx = -Math.cos(this.player.angle);
      dy = -Math.sin(this.player.angle);
    } else {
      const l = Math.hypot(dx, dy);
      dx /= l;
      dy /= l;
    }
    this.player.stamina -= 22;
    this.dodgeVec = { x: dx, y: dy };
    this.dodgeTimer = 0.19;
    this.dodgeCooldown = 1.2;
  }

  tryFireWeapon() {
    if (this.fireCooldown > 0 || this.reloadTimer > 0) return;

    const slot = this.player.activeSlot;
    const item = this.player.loadout[slot];
    const wdef = window.DF_DATA.WEAPONS[item ? item.itemId : "wpn_knife"] || window.DF_DATA.WEAPONS.wpn_knife;

    if (wdef.type === "gun") {
      const curMag = this.player.magAmmo[slot] || 0;
      if (curMag <= 0) {
        this.triggerReload();
        return;
      }
      this.player.magAmmo[slot] = curMag - 1;
    }

    this.fireCooldown = wdef.fireRate;
    window.DF_AUDIO.playShot(wdef.id);

    if (!window.DF_NET.connected) {
      this.aggro = Math.min(100, this.aggro + wdef.noise);
    }
    window.DF_NET.send({
      type: "shoot",
      noise: wdef.noise,
      angle: this.player.angle,
      weaponId: wdef.id,
      melee: wdef.type === "melee",
    });

    const critBonus = this.player.stats.critical * 0.0045;
    const strBonus = 1 + this.player.stats.strength * 0.012;
    const zombies = this.getRenderZombies();

    if (wdef.type === "melee") {
      this.player.recoilOffset = -5; // Forward lunge!
      this.meleeSwingDir *= -1;
      this.meleeSwingAngle = wdef.isChainsaw ? (Math.random() - 0.5) * 0.12 : this.meleeSwingDir * 0.52;
      this.slashEffects.push({
        x: this.player.x,
        y: this.player.y,
        angle: this.player.angle,
        range: wdef.range,
        arc: wdef.arc,
        alpha: 0.9,
      });

      // Check melee cleave against barrels too!
      for (const brl of this.zoneData.barrels) {
        if (brl.exploded) continue;
        if (Math.hypot(brl.x - this.player.x, brl.y - this.player.y) <= wdef.range + brl.r) {
          brl.hp -= wdef.dmg;
          if (brl.hp <= 0) this.detonateBarrel(brl);
        }
      }

      for (const z of zombies) {
        const hb = window.DF_PHYSICS.getZombieHitboxes(z);
        const dx = z.x - this.player.x;
        const dy = z.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        const zdef = window.DF_DATA.ZOMBIES[z.t] || window.DF_DATA.ZOMBIES.t_zombie;

        if (dist <= wdef.range + zdef.radius) {
          let diff = Math.atan2(dy, dx) - this.player.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= wdef.arc * 0.64 || dist < 30) {
            // Check if melee swing aimed directly onto Head Hitbox!
            const cursorHeadDist = Math.hypot(this.mouse.worldX - hb.head.x, this.mouse.worldY - hb.head.y);
            const isHeadCleave = cursorHeadDist <= hb.head.r * 1.85 && Math.abs(diff) <= 0.35;
            const isCrit = isHeadCleave || Math.random() < wdef.critChance + critBonus;
            const dmg = Math.round(wdef.dmg * strBonus * (isHeadCleave ? 2.35 : isCrit ? 1.9 : 1.0));
            const mass = window.DF_PHYSICS.getMass(z.t);
            const impulse = (wdef.knockback * 14) / mass;
            const hitAng = Math.atan2(dy, dx);

            z.vx = (z.vx || 0) + Math.cos(hitAng) * impulse;
            z.vy = (z.vy || 0) + Math.sin(hitAng) * impulse;
            z.hitFlash = 0.14;
            z.hitTwist = this.meleeSwingDir * 0.35;
            this.player.bloodyBoots = Math.max(this.player.bloodyBoots || 0, 8);
            // Heavy blades / axes / chainsaws can cleave off an arm mid-fight!
            if (!z.b && wdef.dmg >= 28 && Math.random() < 0.38) {
              if (!z.severedL) {
                z.severedL = true;
                this._spawnSeveredLimbGib(z.x, z.y, hitAng - 0.5, z.t);
              } else if (!z.severedR) {
                z.severedR = true;
                this._spawnSeveredLimbGib(z.x, z.y, hitAng + 0.5, z.t);
              }
            }

            window.DF_AUDIO.playHit(isCrit, { headshot: isHeadCleave, melee: true, sever: isCrit });
            this.spawnDirectionalGore(z.x, z.y, hitAng, isCrit ? 15 : 9, z.t === "c_zombie");
            this.addFloatingText(
              z.x,
              z.y - 22,
              isHeadCleave ? `💀 斬首暴擊! ${dmg}` : isCrit ? `CRITICAL! ${dmg}` : `${dmg}`,
              isCrit ? "#ffbe0b" : "#f8f9fa",
              isCrit
            );

            this._sendOrApplyZombieDamage(
              z,
              dmg,
              isCrit,
              Math.cos(hitAng) * wdef.knockback,
              Math.sin(hitAng) * wdef.knockback,
              isHeadCleave,
              false,
              hitAng,
              impulse
            );
          }
        }
      }
    } else {
      // Firearm Ballistics + Physical Recoil + Brass Shell Ejection
      this.muzzleFlashTimer = 0.065;
      this.muzzleFlashPos = {
        x: this.player.x + Math.cos(this.player.angle) * 24,
        y: this.player.y + Math.sin(this.player.angle) * 24,
      };
      this.player.recoilOffset = wdef.pellets > 1 ? 7 : 3.5;
      const recoilPush = wdef.pellets > 1 ? 68 : wdef.id === "wpn_magnum" ? 52 : 16;
      this.player.vx -= Math.cos(this.player.angle) * recoilPush;
      this.player.vy -= Math.sin(this.player.angle) * recoilPush;

      this.cameraShake = Math.min(12, this.cameraShake + (wdef.pellets > 1 ? 6.0 : 2.3));
      this.reticleSpread = Math.min(0.22, this.reticleSpread + 0.017);
      this._ejectShellCasing(wdef);

      const pellets = wdef.pellets || 1;
      for (let p = 0; p < pellets; p++) {
        const spreadAngle = (Math.random() - 0.5) * 2 * (wdef.spread + this.reticleSpread * 0.52);
        const shotAngle = this.player.angle + spreadAngle;
        this._spawnBallisticProjectile(
          this.player.x,
          this.player.y,
          shotAngle,
          wdef,
          true,
          this.mouse.worldX,
          this.mouse.worldY
        );
      }
    }
  }

  _sendOrApplyZombieDamage(z, dmg, isCrit, kx, ky, headshot, cripple, killAngle, force) {
    if (window.DF_NET.connected) {
      window.DF_NET.send({
        type: "hit_zombie",
        zid: z.id,
        dmg,
        crit: isCrit,
        headshot: Boolean(headshot),
        cripple: Boolean(cripple),
        kx,
        ky,
        killAngle: Math.round(killAngle * 100) / 100,
        force: Math.round(force),
      });
    } else {
      z.hp -= dmg;
      if (cripple && !z.b) z.cr = 1;
      if (z.hp <= 0) {
        this.localZombies = this.localZombies.filter((item) => item.id !== z.id);
        this.spawnCorpseAndGibs(z.x, z.y, z.t, killAngle, force, headshot, false);
        this.player.kills += 1;
        if (headshot) this.player.headshots = (this.player.headshots || 0) + 1;
        this.awardXP(z.xp || 25, z.x, z.y);
      }
    }
  }

  triggerReload() {
    if (this.reloadTimer > 0) return;
    const slot = this.player.activeSlot;
    const item = this.player.loadout[slot];
    if (!item) return;
    const wdef = window.DF_DATA.WEAPONS[item.itemId];
    if (!wdef || wdef.type !== "gun") return;

    const cur = this.player.magAmmo[slot] || 0;
    if (cur >= wdef.magSize) return;

    const totalReserve = this.getReserveAmmoCount(wdef.ammoType);
    if (totalReserve <= 0) {
      window.DF_UI.toast(`彈藥不足！背包冇 ${window.DF_DATA.ITEMS[wdef.ammoType].name}`, "warn");
      return;
    }

    const reloadSpeedMult = Math.max(0.45, 1 - this.player.stats.reloading * 0.011);
    this.reloadDuration = wdef.reloadTime * reloadSpeedMult;
    this.reloadTimer = this.reloadDuration;
    window.DF_AUDIO.playReload();
  }

  _finishReload() {
    const slot = this.player.activeSlot;
    const item = this.player.loadout[slot];
    if (!item) return;
    const wdef = window.DF_DATA.WEAPONS[item.itemId];
    if (!wdef || wdef.type !== "gun") return;

    let needed = wdef.magSize - (this.player.magAmmo[slot] || 0);
    for (let i = this.player.backpack.length - 1; i >= 0 && needed > 0; i--) {
      const bItem = this.player.backpack[i];
      if (bItem.itemId === wdef.ammoType) {
        const take = Math.min(needed, bItem.qty);
        bItem.qty -= take;
        needed -= take;
        this.player.magAmmo[slot] = (this.player.magAmmo[slot] || 0) + take;
        if (bItem.qty <= 0) this.player.backpack.splice(i, 1);
      }
    }
    window.DF_AUDIO.playReload();
    this.savePlayer();
    window.DF_UI.refreshAll();
  }

  getReserveAmmoCount(ammoType) {
    return this.player.backpack
      .filter((it) => it.itemId === ammoType)
      .reduce((s, it) => s + (it.qty || 0), 0);
  }

  // ==========================================================================
  // Player Vitals, Progression & Looting
  // ==========================================================================
  applyDamageToPlayer(rawDmg) {
    if (this.dodgeTimer > 0 || this.zoneData.isOutpost) return;

    let hpLoss = rawDmg;
    const armor = this.player.armor;
    if (armor && armor.durability > 0) {
      const adef = window.DF_DATA.ITEMS[armor.itemId];
      if (adef) {
        const absorbed = Math.round(rawDmg * adef.absorb);
        const actualAbsorb = Math.min(armor.durability, absorbed);
        armor.durability -= actualAbsorb;
        hpLoss = Math.max(2, rawDmg - actualAbsorb);
      }
    }

    this.player.hp = Math.max(0, this.player.hp - hpLoss);
    window.DF_AUDIO.playPlayerHurt();
    this.cameraShake = 11;
    this.lootingState = null;
    this.spawnDirectionalGore(this.player.x, this.player.y, Math.random() * Math.PI * 2, 10, false);
    this.addFloatingText(this.player.x, this.player.y - 24, `-${hpLoss} HP`, "#ff4d4d", true);

    if (this.player.hp <= 0) {
      const lostCash = Math.floor(this.player.cash * 0.25);
      this.player.cash = Math.max(0, this.player.cash - lostCash);
      this.player.hp = Math.floor(this.player.maxHp * 0.4);
      this.savePlayer();
      this.enterZone(0, 0, 800, 820);
      window.DF_UI.toast(`💀 你喺廢墟重傷倒地！救援隊將你救返 Outpost（損失隨身現金 $${lostCash}）`, "error");
    }
    window.DF_UI.updateHUD();
  }

  awardXP(baseXp, wx, wy) {
    const mult = this.player.nourishment >= 75 ? 1.25 : this.player.nourishment < 20 ? 0.65 : 1.0;
    const gain = Math.round(baseXp * mult);
    this.player.xp += gain;
    this.addFloatingText(wx, wy - 8, `+${gain} XP`, "#72efdd", false);

    while (this.player.xp >= this.player.xpNext) {
      this.player.xp -= this.player.xpNext;
      this.player.level += 1;
      this.player.statPoints += 5;
      this.player.xpNext = Math.round(150 * Math.pow(1.26, this.player.level - 1));
      this._recalcDerivedStats(true);
      window.DF_AUDIO.playLoot();
      window.DF_UI.toast(`🎉 升上 Level ${this.player.level}！獲得 +5 屬性點可於角色介面分配！`, "success");
    }
    this.savePlayer();
  }

  useBackpackItem(index) {
    const it = this.player.backpack[index];
    if (!it) return;
    const def = window.DF_DATA.getItemDef(it.itemId);
    if (!def) return;
    const prof = window.DF_DATA.PROFESSIONS[this.player.profession] || window.DF_DATA.PROFESSIONS.soldier;

    if (def.category === "medical") {
      if (this.player.hp >= this.player.maxHp) {
        window.DF_UI.toast("生命值已經滿咗！", "info");
        return;
      }
      const heal = Math.round((def.healHp || 35) * (prof.healBonus || 1.0));
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      if (def.staminaBoost) this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + def.staminaBoost);
      it.qty -= 1;
      if (it.qty <= 0) this.player.backpack.splice(index, 1);
      window.DF_AUDIO.playLoot();
      this.addFloatingText(this.player.x, this.player.y - 25, `+${heal} HP`, "#52b788", true);
    } else if (def.category === "food") {
      this.player.nourishment = Math.min(100, this.player.nourishment + (def.nourish || 30));
      if (def.healHp) this.player.hp = Math.min(this.player.maxHp, this.player.hp + def.healHp);
      if (def.staminaBoost) this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + def.staminaBoost);
      it.qty -= 1;
      if (it.qty <= 0) this.player.backpack.splice(index, 1);
      window.DF_AUDIO.playLoot();
      this.addFloatingText(this.player.x, this.player.y - 25, `+飽食度`, "#f9c74f", false);
    } else if (def.category === "weapon") {
      let targetSlot = this.player.loadout.findIndex((s) => s === null);
      if (targetSlot === -1) targetSlot = this.player.activeSlot;
      const prev = this.player.loadout[targetSlot];
      this.player.loadout[targetSlot] = it;
      this.player.backpack.splice(index, 1);
      if (prev) this.player.backpack.push(prev);
      this.player.magAmmo[targetSlot] = def.magSize || 0;
      this.switchWeaponSlot(targetSlot);
      window.DF_UI.toast(`已裝備 ${def.name} 至武器欄 #${targetSlot + 1}`, "success");
    } else if (def.category === "armor") {
      const prev = this.player.armor;
      this.player.armor = it;
      this.player.backpack.splice(index, 1);
      if (prev) this.player.backpack.push(prev);
      window.DF_UI.toast(`已穿上護甲 ${def.name}`, "success");
    }
    this.savePlayer();
    window.DF_UI.refreshAll();
  }

  quickUseMedical() {
    const idx = this.player.backpack.findIndex((it) => it.category === "medical");
    if (idx === -1) {
      window.DF_UI.toast("背包入面冇醫療用品！", "warn");
      return;
    }
    this.useBackpackItem(idx);
  }

  quickUseFood() {
    const idx = this.player.backpack.findIndex((it) => it.category === "food");
    if (idx === -1) {
      window.DF_UI.toast("背包入面冇食物！", "warn");
      return;
    }
    this.useBackpackItem(idx);
  }

  _updateInteraction(dt, moving) {
    if (!this.keys["e"] || this.isModalOpen()) {
      this.lootingState = null;
      return;
    }

    if (this.zoneData.isOutpost) {
      for (const st of this.zoneData.stations) {
        if (Math.hypot(this.player.x - st.x, this.player.y - st.y) < 78) {
          this.keys["e"] = false;
          window.DF_UI.openOutpostTab(st.tab);
          return;
        }
      }
      return;
    }

    if (moving) return;

    let nearest = null;
    let bestD = 64;
    for (const sp of this.zoneData.lootSpots) {
      if (this.lootedSpots.has(sp.id)) continue;
      const d = Math.hypot(this.player.x - sp.x, this.player.y - sp.y);
      if (d < bestD) {
        bestD = d;
        nearest = sp;
      }
    }

    if (!nearest) {
      this.lootingState = null;
      return;
    }

    const prof = window.DF_DATA.PROFESSIONS[this.player.profession] || window.DF_DATA.PROFESSIONS.soldier;
    const searchDuration = 1.45 / (prof.lootSpeedBonus || 1.0);

    if (!this.lootingState || this.lootingState.spot.id !== nearest.id) {
      this.lootingState = { spot: nearest, progress: 0, duration: searchDuration };
    }

    this.lootingState.progress += dt;
    if (this.lootingState.progress >= this.lootingState.duration) {
      const finishedSpot = this.lootingState.spot;
      this.lastLootBuildingName = finishedSpot.buildingName || "商店";
      this.lootingState = null;
      this.keys["e"] = false;

      if (window.DF_NET.connected) {
        window.DF_NET.send({ type: "loot_spot", spotId: finishedSpot.id, pool: finishedSpot.pool });
      } else {
        this.sessionLootedSpots.add(finishedSpot.id);
        this.lootedSpots.add(finishedSpot.id);
        this._updateSectorLootProgress();
        this._grantLootReward(Math.max(1, this.gx + this.gy), finishedSpot.pool);
      }
    }
  }

  _grantLootReward(tier, pool) {
    const prof = window.DF_DATA.PROFESSIONS[this.player.profession];
    const rareBonus = prof && prof.id === "scavenger" ? 1.35 : 1.0;
    const reward = window.DF_DATA.rollLoot(tier, pool, rareBonus);

    window.DF_AUDIO.playLoot();
    const shopTag = this.lastLootBuildingName ? `[${this.lastLootBuildingName}] ` : "";
    if (reward.type === "cash") {
      this.player.cash += reward.amount;
      this.addFloatingText(this.player.x, this.player.y - 30, `搜刮到 $${reward.amount}!`, "#52b788", true);
      window.DF_UI.toast(`💵 搜刮獲得現金 $${reward.amount}`, "success");
      window.DF_UI.logEvent(`💵 於 ${shopTag}搜刮到現金 $${reward.amount}`, "loot");
    } else if (reward.item) {
      const def = window.DF_DATA.getItemDef(reward.item.itemId);
      const isRare = reward.item.rarity === "rare" || reward.item.rarity === "epic";
      if (def && def.stackable) {
        const existing = this.player.backpack.find((b) => b.itemId === reward.item.itemId);
        if (existing) {
          existing.qty += reward.item.qty;
          this.addFloatingText(this.player.x, this.player.y - 30, `+${reward.item.name} x${reward.item.qty}`, "#ffe082", true);
          window.DF_UI.toast(`🎒 搜刮獲得：${reward.item.name} x${reward.item.qty}`, "success");
          window.DF_UI.logEvent(`🎒 於 ${shopTag}執到：${reward.item.name} x${reward.item.qty}`, "loot");
          this.savePlayer();
          window.DF_UI.refreshAll();
          return;
        }
      }
      if (this.player.backpack.length >= 16) {
        window.DF_UI.toast("⚠️ 背包 (16格) 已滿！請先回 Outpost 存入倉庫或使用／出售物品！", "warn");
        window.DF_UI.logEvent(`⚠️ 背包已滿，無法拾取 ${reward.item.name}！`, "special");
        return;
      }
      this.player.backpack.push(reward.item);
      this.addFloatingText(this.player.x, this.player.y - 30, `獲得 ${reward.item.name}!`, "#ffd166", true);
      window.DF_UI.toast(`🎒 搜刮獲得：${reward.item.name}`, "success");
      window.DF_UI.logEvent(
        `${isRare ? "★ 稀有發現！" : "🎒 "}於 ${shopTag}執到：${reward.item.name}`,
        isRare ? "rare" : "loot"
      );
    }
    this.savePlayer();
    window.DF_UI.refreshAll();
  }

  _checkFloorPickups() {
    if (this.zoneData.isOutpost || !this.zoneData.floorPickups) return;
    for (const pk of this.zoneData.floorPickups) {
      if (pk.taken || this.sessionTakenPickups.has(pk.id)) continue;
      if (Math.hypot(this.player.x - pk.x, this.player.y - pk.y) < 28) {
        if (pk.kind === "health") {
          if (this.player.hp < this.player.maxHp) {
            pk.taken = true;
            this.sessionTakenPickups.add(pk.id);
            window.DF_NET.send({ type: "take_pickup", pickupId: pk.id });
            this._updateSectorLootProgress();
            const heal = 35;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
            window.DF_AUDIO.playLoot();
            this.addFloatingText(pk.x, pk.y - 16, `+${heal} Health`, "#cc1414", true);
            window.DF_UI.logEvent(`✚ 執到地面急救品：Health (+${heal} 生命值)`, "loot");
            this.savePlayer();
          }
        } else if (pk.kind === "ammo") {
          pk.taken = true;
          this.sessionTakenPickups.add(pk.id);
          window.DF_NET.send({ type: "take_pickup", pickupId: pk.id });
          this._updateSectorLootProgress();
          const activeItem = this.player.loadout[this.player.activeSlot];
          const wdef = activeItem ? window.DF_DATA.WEAPONS[activeItem.itemId] : null;
          const ammoId = wdef && wdef.ammoType ? wdef.ammoType : "ammo_9mm";
          const qty = ammoId === "ammo_12g" ? 12 : 24;
          const stack = this.player.backpack.find((b) => b.itemId === ammoId);
          if (stack) stack.qty += qty;
          else if (this.player.backpack.length < 16) {
            this.player.backpack.push(window.DF_DATA.createItemInstance(ammoId, qty));
          }
          window.DF_AUDIO.playReload();
          this.addFloatingText(pk.x, pk.y - 16, `+${qty} Ammunition`, "#d4a373", true);
          window.DF_UI.logEvent(`🔸 執到地面彈藥：${window.DF_DATA.ITEMS[ammoId].name} x${qty}`, "loot");
          this.savePlayer();
        }
      }
    }
  }

  _updateSectorLootProgress() {
    if (this.zoneData.isOutpost) return;
    const totalSpots = this.zoneData.lootSpots.length;
    const remSpots = this.zoneData.lootSpots.filter((s) => !this.sessionLootedSpots.has(s.id)).length;
    const totalPk = (this.zoneData.floorPickups || []).length;
    const remPk = (this.zoneData.floorPickups || []).filter((p) => !this.sessionTakenPickups.has(p.id)).length;
    const total = totalSpots + totalPk;
    const remaining = remSpots + remPk;
    const prev = this.visitedSectors[this.zoneData.key];

    this.visitedSectors[this.zoneData.key] = {
      total,
      remaining,
      hasGunShop: this.zoneData.buildings.some((b) => b.type === "gunshop"),
      shops: this.zoneData.buildings.map((b) => b.type),
    };

    if (prev && prev.remaining > 0 && remaining === 0) {
      window.DF_UI.toast("📦 此街區所有商店物資已徹底搜空！請沿大馬路推進其他未知街區！", "warn");
      window.DF_UI.logEvent(`📦 街區 [${this.zoneData.key}] 所有鋪頭物資已搜空，請沿大馬路推進！`, "rare");
    }
  }

  _scanZombieThreatsForEventLog(zombies) {
    const now = performance.now();

    // 1. Aggro Horde stage transitions
    const stage = this.aggro >= 80 ? 3 : this.aggro >= 58 ? 2 : 0;
    if (stage > this.lastAggroStage) {
      if (stage === 2) {
        window.DF_UI.logEvent(`⚠️ 槍聲引來街區大量喪屍聚集！(Aggro ${Math.round(this.aggro)}%)`, "special");
      } else if (stage === 3) {
        window.DF_UI.logEvent(`🩸 屍潮大爆發！四面八方湧出大量狂奔感染者！`, "horde");
      }
    }
    this.lastAggroStage = stage;

    // 2. Nearby zombie crowd density warning + Special Zombie / Dog Pack sightings!
    let nearbyCount = 0;
    for (const z of zombies) {
      const d = Math.hypot(z.x - this.player.x, z.y - this.player.y);
      if (d < 460) nearbyCount++;

      if (d < 500 && z.t !== "t_zombie" && !this.announcedSpecials.has(z.id)) {
        this.announcedSpecials.add(z.id);
        if (z.t === "cerberus") {
          if (!this.announcedSpecials.has("pack_cerberus")) {
            this.announcedSpecials.add("pack_cerberus");
            window.DF_UI.logEvent(`🐕 警覺：大馬路出現【喪屍犬／地獄犬群】高速突襲！`, "horde");
          }
        } else if (z.t === "crimson_head") {
          window.DF_UI.logEvent(`☣️ 發現強化個體【狂暴變異喪屍 V-ACT】高速逼近！`, "special");
        } else if (z.t === "c_zombie") {
          window.DF_UI.logEvent(`🧪 發現【C病毒腐化噴酸屍】——小心遠程胃酸噴射！`, "special");
        } else if (z.t === "whopper") {
          window.DF_UI.logEvent(`🥩 沉重腳步：發現耐打巨屍【Whopper 龐然大物】！`, "special");
        } else if (z.t === "bloodshot") {
          window.DF_UI.logEvent(`🩸 發現【Bloodshot 充血突變體】——受創後會突變飛撲！`, "special");
        } else if (z.b) {
          const zdef = window.DF_DATA.ZOMBIES[z.t] || { name: "高危 BOSS" };
          window.DF_UI.logEvent(`☠️ 目擊高危 BOSS【${zdef.name}】！`, "horde");
        }
      }
    }

    if (nearbyCount >= 8 && now - this.lastHordeWarnAt > 15000) {
      this.lastHordeWarnAt = now;
      window.DF_UI.logEvent(`⚠️ 周圍出現大量喪屍包圍（附近偵測到 ${nearbyCount} 隻喪屍）！`, "horde");
    }
  }

  _updateAcidAttacks(dt) {
    if (this.acidTickCd > 0) this.acidTickCd -= dt;
    const blockers = this.zoneData.moveColliders.filter((c) => c.blocksBullets);

    for (let i = this.acidSpits.length - 1; i >= 0; i--) {
      const sp = this.acidSpits[i];
      const nx = sp.x + sp.vx * dt;
      const ny = sp.y + sp.vy * dt;
      const step = Math.hypot(sp.vx * dt, sp.vy * dt);
      sp.traveled += step;

      let hitWall = false;
      for (const w of blockers) {
        if (nx >= w.x && nx <= w.x + w.w && ny >= w.y && ny <= w.y + w.h) {
          hitWall = true;
          break;
        }
      }

      const hitPlayer = this.dodgeTimer <= 0 && Math.hypot(this.player.x - nx, this.player.y - ny) < 19;
      if (hitPlayer) {
        window.DF_AUDIO.playAcidSizzle();
        this.applyDamageToPlayer(sp.dmg);
        this.addFloatingText(this.player.x, this.player.y - 30, "🧪 胃酸腐蝕!", "#b8f23a", true);
      }

      if (hitPlayer || hitWall || sp.traveled >= sp.maxDist) {
        this.acidPuddles.push({ x: nx, y: ny, r: 28, life: 3.6 });
        this.acidSpits.splice(i, 1);
      } else {
        sp.x = nx;
        sp.y = ny;
      }
    }

    for (let i = this.acidPuddles.length - 1; i >= 0; i--) {
      const ap = this.acidPuddles[i];
      ap.life -= dt;
      if (ap.life <= 0) {
        this.acidPuddles.splice(i, 1);
        continue;
      }
      if (
        this.acidTickCd <= 0 &&
        this.dodgeTimer <= 0 &&
        Math.hypot(this.player.x - ap.x, this.player.y - ap.y) < ap.r
      ) {
        this.acidTickCd = 0.65;
        this.applyDamageToPlayer(6);
      }
    }
  }

  _checkZoneExits() {
    if (this.zoneTransitionLock > 0) return;
    const W = window.DF_DATA.WORLD_SIZE;
    const MAX_G = window.DF_DATA.MAX_GRID;
    const px = this.player.x;
    const py = this.player.y;

    if (this.zoneData.isOutpost) {
      if (px > 1385 && py > 690 && py < 910) this.enterZone(1, 0, 95, 800);
      else if (py > 1385 && px > 690 && px < 910) this.enterZone(0, 1, 800, 95);
      return;
    }

    if (px < 48 && py > 660 && py < 940 && this.gx > 0) {
      const toOutpost = this.gx - 1 === 0 && this.gy === 0;
      this.enterZone(this.gx - 1, this.gy, toOutpost ? 1275 : W - 95, 800);
    } else if (px > W - 48 && py > 660 && py < 940 && this.gx < MAX_G) {
      this.enterZone(this.gx + 1, this.gy, 95, 800);
    } else if (py < 48 && px > 660 && px < 940 && this.gy > 0) {
      const toOutpost = this.gx === 0 && this.gy - 1 === 0;
      this.enterZone(this.gx, this.gy - 1, 800, toOutpost ? 1275 : W - 95);
    } else if (py > W - 48 && px > 660 && px < 940 && this.gy < MAX_G) {
      this.enterZone(this.gx, this.gy + 1, 800, 95);
    }
  }

  _updateAIBot(dt) {
    const bot = this.aiBot;
    const distToPlayer = Math.hypot(this.player.x - bot.x, this.player.y - bot.y);
    if (distToPlayer > 115) {
      const ang = Math.atan2(this.player.y - bot.y, this.player.x - bot.x);
      const res = window.DF_WORLD.resolveCircleWalls(
        bot.x + Math.cos(ang) * 165 * dt,
        bot.y + Math.sin(ang) * 165 * dt,
        15,
        this.zoneData.moveColliders
      );
      bot.x = res.x;
      bot.y = res.y;
      bot.angle = ang;
    }

    if (bot.fireCd > 0) bot.fireCd -= dt;
    const zombies = this.getRenderZombies();
    let nearestZ = null;
    let bestD = 430;
    for (const z of zombies) {
      const d = Math.hypot(z.x - bot.x, z.y - bot.y);
      if (d < bestD) {
        bestD = d;
        nearestZ = z;
      }
    }

    if (nearestZ) {
      bot.angle = Math.atan2(nearestZ.y - bot.y, nearestZ.x - bot.x);
      if (bot.fireCd <= 0) {
        bot.fireCd = 0.28;
        const wdef = window.DF_DATA.WEAPONS.wpn_mp5;
        window.DF_AUDIO.playShot("wpn_mp5");
        this._spawnBallisticProjectile(bot.x, bot.y, bot.angle, wdef, true, nearestZ.x, nearestZ.y);
      }
    }
  }

  _spawnOfflineZombies() {
    const tier = Math.max(1, this.gx + this.gy);
    const count = 15 + tier * 2;
    const hasDogPack = (this.gx * 3 + this.gy * 5) % 3 === 0;
    for (let i = 0; i < count; i++) {
      let t = "t_zombie";
      const r = Math.random();
      if (hasDogPack && i < 4) t = "cerberus";
      else if (r < 0.08) t = "crimson_head";
      else if (tier >= 3 && r < 0.24) t = "c_zombie";
      else if (tier >= 2 && r < 0.34) t = "whopper";
      else if (tier >= 2 && r < 0.45) t = "bloodshot";

      const hpMap = { t_zombie: 75, crimson_head: 95, c_zombie: 110, whopper: 420, bloodshot: 135, cerberus: 55 };
      const spdMap = { t_zombie: 56, crimson_head: 148, c_zombie: 110, whopper: 52, bloodshot: 158, cerberus: 195 };
      const hp = hpMap[t] || 75;
      this.localZombies.push({
        id: "lz_" + i + "_" + Date.now(),
        t,
        x: 120 + Math.random() * 1360,
        y: 120 + Math.random() * 1360,
        a: 0,
        vx: 0,
        vy: 0,
        cr: 0,
        hp,
        mhp: hp,
        speed: spdMap[t] || 58,
        xp: t === "whopper" ? 85 : 26,
        atkCd: 0,
        spitCd: 2.5,
      });
    }
  }

  _updateOfflineZombies(dt) {
    this.aggro = Math.max(5, this.aggro - 2.0 * dt);
    for (const z of this.localZombies) {
      if (z.atkCd > 0) z.atkCd -= dt;
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      z.vx = (z.vx || 0) * Math.exp(-8 * dt);
      z.vy = (z.vy || 0) * Math.exp(-8 * dt);
      const d = Math.hypot(this.player.x - z.x, this.player.y - z.y);
      const spd = z.speed * (z.cr ? 0.62 : 1.0);
      if (d < 360 + this.aggro * 5) {
        z.a = Math.atan2(this.player.y - z.y, this.player.x - z.x);
        if (d > 28) {
          const res = window.DF_WORLD.resolveCircleWalls(
            z.x + (Math.cos(z.a) * spd + z.vx) * dt,
            z.y + (Math.sin(z.a) * spd + z.vy) * dt,
            16,
            this.zoneData.moveColliders
          );
          z.x = res.x;
          z.y = res.y;
        } else if (z.atkCd <= 0) {
          z.atkCd = 1.0;
          this.applyDamageToPlayer(12);
        }
      }
    }
    window.DF_PHYSICS.resolveCrowdSeparation(this.localZombies, this.zoneData.moveColliders);
  }

  getRenderZombies() {
    if (window.DF_NET.connected) {
      return Array.from(this.serverZombies.values());
    }
    return this.localZombies;
  }

  getCoopSurvivors() {
    const list = Array.from(this.peerPlayers.values());
    if (this.aiBot && !this.zoneData.isOutpost) list.push(this.aiBot);
    return list;
  }

  _spawnSeveredLimbGib(x, y, angle, ztype) {
    const zdef = window.DF_DATA.ZOMBIES[ztype] || window.DF_DATA.ZOMBIES.t_zombie;
    const a = angle + (Math.random() - 0.5) * 0.8;
    const spd = 130 + Math.random() * 160;
    this.gibs.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 16,
      kind: "limb",
      color: "#6e0508",
      skin: zdef.skin,
      life: 18.0,
    });
  }

  addFloatingText(x, y, text, color = "#ffffff", big = false) {
    this.floatingTexts.push({ x, y, text, color, big, life: big ? 1.1 : 0.78, maxLife: big ? 1.1 : 0.78 });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.DF_GAME = new DeadFrontierGame();
  window.DF_GAME.start();
});
