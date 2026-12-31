// ============================================================================
// DEAD FRONTIER: FAIRVIEW HOLDOUT — HUD, Outpost Screens, Grid Inventory & Map
// ============================================================================

window.DF_UI = {
  game: null,
  activeTab: null,
  marketCategory: "all",
  selectedProf: "soldier",

  init(game) {
    this.game = game;
    this.minimapCanvas = document.getElementById("minimap-canvas");
    this.minimapCtx = this.minimapCanvas.getContext("2d");

    const form = document.getElementById("radio-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("radio-input");
      const text = inp.value.trim();
      if (!text) return;
      inp.value = "";
      inp.blur();
      if (!window.DF_NET.send({ type: "radio", text })) {
        this.addRadioLog(this.game.player.name, text, false);
      }
    });

    this.updateHUD();
  },

  isAnyModalOpen() {
    const m1 = !document.getElementById("modal-backdrop").classList.contains("hidden");
    const m2 = !document.getElementById("creator-backdrop").classList.contains("hidden");
    return m1 || m2;
  },

  closeAllModals() {
    document.getElementById("modal-backdrop").classList.add("hidden");
    this.activeTab = null;
  },

  togglePanel(tabName) {
    const backdrop = document.getElementById("modal-backdrop");
    if (!backdrop.classList.contains("hidden") && this.activeTab === tabName) {
      this.closeAllModals();
      return;
    }
    this.openOutpostTab(tabName);
  },

  openOutpostTab(tabName) {
    this.activeTab = tabName;
    document.getElementById("modal-backdrop").classList.remove("hidden");
    document.querySelectorAll(".mtab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
    const panel = document.getElementById(`panel-${tabName}`);
    if (panel) panel.classList.remove("hidden");

    if (tabName === "market") {
      window.DF_NET.send({ type: "market_get", category: this.marketCategory });
    }
    this.refreshAll();
  },

  refreshAll() {
    this.updateHUD();
    if (this.activeTab === "inventory") this.renderInventory();
    if (this.activeTab === "market") this.renderMarket();
    if (this.activeTab === "services") this.renderServices();
    if (this.activeTab === "stats") this.renderStats();
    if (this.activeTab === "map") this.renderSectorMap();
  },

  quickDeployOrInfo() {
    const g = this.game;
    if (g.zoneData.isOutpost) {
      g.enterZone(1, 0, 800, 1500);
    } else {
      this.openOutpostTab("map");
    }
  },

  toggleMute() {
    window.DF_AUDIO.init();
    window.DF_AUDIO.setMuted(!window.DF_AUDIO.muted);
    document.getElementById("btn-mute").textContent = window.DF_AUDIO.muted ? "🔇" : "🔊";
  },

  updateNetBadge(online, count) {
    const el = document.getElementById("net-badge");
    if (online) {
      el.className = "net-badge";
      el.textContent = `🟢 CO-OP 在線: ${count}`;
    } else {
      el.className = "net-badge offline";
      el.textContent = "⚪ 單機模式";
    }
    document.getElementById("roster-count").textContent = `${count || 1} 在線`;
  },

  // ==========================================================================
  // Live Combat HUD & Mini-map Radar
  // ==========================================================================
  updateHUD() {
    const g = this.game;
    const p = g.player;
    const zInfo = window.DF_DATA.getZoneDangerInfo(g.gx, g.gy);

    document.getElementById("hud-zone-name").textContent = zInfo.label;
    const badge = document.getElementById("hud-zone-badge");
    badge.textContent = zInfo.badge;
    badge.style.color = zInfo.color;

    const lootBadge = document.getElementById("hud-loot-rem");
    if (lootBadge) {
      if (g.zoneData.isOutpost) {
        lootBadge.textContent = "📦 KOHO 補給基地";
        lootBadge.style.color = "#4cc9f0";
      } else {
        const sec = g.visitedSectors[g.zoneData.key];
        const rem = sec ? sec.remaining : g.zoneData.lootSpots.length;
        const tot = sec ? sec.total : g.zoneData.lootSpots.length;
        lootBadge.textContent = rem === 0 ? "📦 已搜空! 請推進鄰近街區" : `📦 本區物資: ${rem}/${tot}`;
        lootBadge.style.color = rem === 0 ? "#e63946" : "#c99b42";
      }
    }

    const deployBtn = document.getElementById("btn-deploy-quick");
    deployBtn.textContent = g.zoneData.isOutpost ? "🚪 出發巧明街 [1,0]" : `🗺️ 觀塘 [${g.gx},${g.gy}]`;

    document.getElementById("btn-ai-bot").classList.toggle("active-bot", g.aiBotEnabled);
    const hbBtn = document.getElementById("btn-hitbox");
    if (hbBtn) hbBtn.classList.toggle("active-bot", g.showHitboxes);

    // Aggro Meter
    const aggro = Math.round(g.aggro);
    document.getElementById("hud-aggro-fill").style.width = `${Math.min(100, aggro)}%`;
    const aggLbl = document.getElementById("hud-aggro-label");
    if (g.zoneData.isOutpost) {
      aggLbl.textContent = "SAFE 安全";
      aggLbl.style.color = "#4cc9f0";
    } else if (aggro < 30) {
      aggLbl.textContent = `CALM 安靜 (${aggro}%)`;
      aggLbl.style.color = "#52b788";
    } else if (aggro < 62) {
      aggLbl.textContent = `ALERT 警戒 (${aggro}%)`;
      aggLbl.style.color = "#f9c74f";
    } else if (aggro < 88) {
      aggLbl.textContent = `SWARM 屍群 (${aggro}%)`;
      aggLbl.style.color = "#f8961e";
    } else {
      aggLbl.textContent = `🔥 HORDE 屍潮爆發 (${aggro}%)`;
      aggLbl.style.color = "#ff4d4d";
    }

    // Survivor Vitals
    const prof = window.DF_DATA.PROFESSIONS[p.profession] || window.DF_DATA.PROFESSIONS.soldier;
    document.getElementById("hud-player-name").textContent = p.name;
    document.getElementById("hud-player-class").textContent = `Lv.${p.level} ${prof.name}`;
    document.getElementById("hud-cash").textContent = p.cash;
    document.getElementById("hud-bank").textContent = p.bankCash || 0;

    document.getElementById("bar-hp").style.width = `${(p.hp / Math.max(1, p.maxHp)) * 100}%`;
    document.getElementById("val-hp").textContent = `${p.hp}`;

    const armDur = p.armor ? p.armor.durability : 0;
    const armMax = p.armor ? p.armor.maxDurability : 0;
    const armPct = armMax > 0 ? Math.round((armDur / armMax) * 100) : 0;
    document.getElementById("bar-armor").style.width = armMax > 0 ? `${armPct}%` : "0%";
    document.getElementById("val-armor").textContent = armMax > 0 ? `${armDur}` : "0";
    const pctEl = document.getElementById("val-armor-pct");
    if (pctEl) pctEl.textContent = `${armPct}%`;

    document.getElementById("bar-sta").style.width = `${(p.stamina / Math.max(1, p.maxStamina)) * 100}%`;
    document.getElementById("val-sta").textContent = `${Math.round(p.stamina)}`;

    const foodPct = Math.max(0, Math.min(100, Math.round(p.nourishment)));
    const foodBar = document.getElementById("bar-food");
    foodBar.style.width = `${foodPct}%`;
    foodBar.className = `df2008-vbar-fill food ${foodPct >= 75 ? "good" : foodPct < 20 ? "hungry" : ""}`.trim();
    document.getElementById("val-food").textContent = `${foodPct}%`;
    const foodState = document.getElementById("val-food-state");
    if (foodState) {
      if (foodPct >= 75) {
        foodState.textContent = "飽足 +25%";
        foodState.className = "food-state good";
      } else if (foodPct < 20) {
        foodState.textContent = "飢餓!";
        foodState.className = "food-state hungry";
      } else {
        foodState.textContent = "正常";
        foodState.className = "food-state mid";
      }
    }

    const xpPct = Math.min(100, (p.xp / Math.max(1, p.xpNext)) * 100);
    document.getElementById("bar-xp").style.width = `${xpPct}%`;
    document.getElementById("val-xp").textContent = `${p.xp}/${p.xpNext}`;

    const statDot = document.getElementById("hud-stat-dot");
    if (p.statPoints > 0) {
      statDot.textContent = p.statPoints;
      statDot.classList.remove("hidden");
    } else {
      statDot.classList.add("hidden");
    }

    // Classic 2008 Dead Frontier Active Weapon Silhouette & "18|15" Counter
    const actInst = p.loadout[p.activeSlot];
    const actDef = actInst
      ? window.DF_DATA.WEAPONS[actInst.itemId]
      : window.DF_DATA.WEAPONS.wpn_knife;
    const wpnCanvas = document.getElementById("hud-wpn-canvas");
    if (wpnCanvas && actDef) {
      window.DF_TEXTURES.drawHudWeaponSilhouette(wpnCanvas.getContext("2d"), actDef.id, wpnCanvas.width, wpnCanvas.height);
      document.getElementById("hud-wpn-name").textContent = actDef.name;
      if (actDef.type === "gun") {
        const reserve = g.getReserveAmmoCount(actDef.ammoType);
        document.getElementById("hud-wpn-ammo").textContent = `${p.magAmmo[p.activeSlot] || 0}|${reserve}`;
      } else {
        document.getElementById("hud-wpn-ammo").textContent = actDef.isChainsaw ? "MOTOR" : "MELEE";
      }
    }

    // Compact 1 / 2 / 3 Weapon Slot Buttons inside Classic HUD Box
    const wStrip = document.getElementById("hud-weapons");
    let wHtml = "";
    for (let i = 0; i < 3; i++) {
      const inst = p.loadout[i];
      const wdef = inst ? window.DF_DATA.WEAPONS[inst.itemId] : (i === 0 ? window.DF_DATA.WEAPONS.wpn_knife : null);
      const isAct = p.activeSlot === i;
      wHtml += `<div class="df-mini-slot ${isAct ? "active" : ""}" onclick="DF_GAME.switchWeaponSlot(${i})">[${i + 1}] ${wdef ? wdef.name.split(" ")[0] : "Empty"}</div>`;
    }
    wStrip.innerHTML = wHtml;

    this._drawMinimap();
  },

  _drawMinimap() {
    const ctx = this.minimapCtx;
    const g = this.game;
    const zone = g.zoneData;
    if (!ctx || !zone) return;

    const S = 124;
    const scale = S / window.DF_DATA.WORLD_SIZE;
    ctx.fillStyle = "#0b0f14";
    ctx.fillRect(0, 0, S, S);

    // Roads & alleys
    for (const r of zone.roads || []) {
      ctx.fillStyle = r.alley ? "#12161c" : "#1a2028";
      ctx.fillRect(r.x * scale, r.y * scale, r.w * scale, r.h * scale);
    }

    // Parks & Canal
    for (const tr of zone.terrains || []) {
      if (tr.type === "park") {
        ctx.fillStyle = "#162619";
        ctx.fillRect(tr.x * scale, tr.y * scale, tr.w * scale, tr.h * scale);
      } else if (tr.type === "canal") {
        ctx.fillStyle = "#0a252b";
        ctx.fillRect(tr.x * scale, tr.y * scale, tr.w * scale, tr.h * scale);
        ctx.fillStyle = "#2b333b";
        for (const br of tr.bridges || []) {
          ctx.fillRect(br.x * scale, (tr.y - 6) * scale, br.w * scale, (tr.h + 12) * scale);
        }
      }
    }

    // Buildings (Sealed dark grey vs Enterable slate blue vs Armory crimson)
    for (const b of zone.buildings || []) {
      ctx.fillStyle = b.isSealed ? "#1c2026" : b.isRare ? "#542328" : "#2d3a4a";
      ctx.fillRect(b.x * scale, b.y * scale, b.w * scale, b.h * scale);
    }

    if (!zone.isOutpost) {
      // Unlooted spots
      ctx.fillStyle = "#ffd166";
      for (const sp of zone.lootSpots) {
        if (!g.lootedSpots.has(sp.id)) {
          ctx.fillRect(sp.x * scale - 1.5, sp.y * scale - 1.5, 3, 3);
        }
      }

      // Zombies
      for (const z of g.getRenderZombies()) {
        ctx.fillStyle = z.b ? "#ff9f1c" : "#ff4d4d";
        const r = z.b ? 4 : 2;
        ctx.beginPath();
        ctx.arc(z.x * scale, z.y * scale, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (zone.outpostRect) {
      const op = zone.outpostRect;
      ctx.strokeStyle = "#4cc9f0";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(op.x * scale, op.y * scale, op.w * scale, op.h * scale);
    }

    // Co-op Survivors
    ctx.fillStyle = "#4cc9f0";
    for (const peer of g.getCoopSurvivors()) {
      ctx.beginPath();
      ctx.arc(peer.x * scale, peer.y * scale, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Local Player
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(g.player.x * scale, g.player.y * scale, 3.5, 0, Math.PI * 2);
    ctx.fill();
  },

  // ==========================================================================
  // TAB 1: Grid Inventory, Loadout & Outpost Storage Locker
  // ==========================================================================
  renderInventory() {
    const g = this.game;
    const p = g.player;
    const inOutpost = g.zoneData.isOutpost;

    // Equipped Weapons & Armor
    let eqHtml = "";
    for (let i = 0; i < 3; i++) {
      const it = p.loadout[i];
      const def = it ? window.DF_DATA.getItemDef(it.itemId) : null;
      eqHtml += `
        <div class="eq-card">
          <div class="item-title">武器欄 #${i + 1}: ${def ? `${def.icon} ${def.name}` : "空"}</div>
          <div class="item-meta">${def ? def.desc : "點擊右側背包武器即可裝備"}</div>
          ${it ? `<button class="mini-btn" onclick="DF_UI.unequipWeapon(${i})">卸下至背包</button>` : ""}
        </div>`;
    }
    const arm = p.armor;
    const armDef = arm ? window.DF_DATA.getItemDef(arm.itemId) : null;
    eqHtml += `
      <div class="eq-card">
        <div class="item-title">護甲欄: ${armDef ? `${armDef.icon} ${armDef.name} (${arm.durability}/${arm.maxDurability})` : "未穿護甲"}</div>
        <div class="item-meta">${armDef ? armDef.desc : "護甲可大幅吸收喪屍傷害"}</div>
        ${arm ? `<button class="mini-btn" onclick="DF_UI.unequipArmor()">卸下護甲</button>` : ""}
      </div>`;
    document.getElementById("inv-equipped").innerHTML = eqHtml;

    // Backpack (16 slots)
    document.getElementById("inv-bp-count").textContent = p.backpack.length;
    const bpEl = document.getElementById("inv-backpack");
    if (p.backpack.length === 0) {
      bpEl.innerHTML = `<div class="muted-sm">背包空空如也 — 去廢墟入屋按 [E] 搜刮物資啦！</div>`;
    } else {
      bpEl.innerHTML = p.backpack
        .map((it, idx) => {
          const def = window.DF_DATA.getItemDef(it.itemId) || {};
          const sellVal = Math.max(10, Math.round((def.value || 40) * 0.6 * (def.stackable ? it.qty / (def.defaultQty || 20) : 1)));
          let actBtn = "";
          if (["medical", "food"].includes(it.category)) {
            actBtn = `<button class="mini-btn" onclick="DF_GAME.useBackpackItem(${idx})">使用</button>`;
          } else if (["weapon", "armor"].includes(it.category)) {
            actBtn = `<button class="mini-btn" onclick="DF_GAME.useBackpackItem(${idx})">裝備</button>`;
          }
          const storeBtn = inOutpost ? `<button class="mini-btn" onclick="DF_UI.moveToStorage(${idx})">存倉</button>` : "";
          const vendorBtn = inOutpost ? `<button class="mini-btn sell" onclick="DF_UI.quickSellVendor(${idx}, ${sellVal})">賣商 $${sellVal}</button>` : "";
          const dropBtn = `<button class="mini-btn warn" onclick="DF_UI.dropItem(${idx})">丟棄</button>`;
          const qtyTag = it.qty > 1 ? ` x${it.qty}` : "";
          const durTag = it.maxDurability ? ` [${it.durability}/${it.maxDurability}]` : "";
          return `
            <div class="item-card ${it.rarity || "common"}">
              <div class="item-title">${def.icon || "📦"} ${it.name}${qtyTag}${durTag}</div>
              <div class="item-meta">${def.desc || ""}</div>
              <div class="item-actions">${actBtn}${storeBtn}${vendorBtn}${dropBtn}</div>
            </div>`;
        })
        .join("");
    }

    // Storage Locker (32 slots)
    document.getElementById("inv-st-count").textContent = p.storage.length;
    document.getElementById("inv-storage-lock").classList.toggle("hidden", inOutpost);
    const stEl = document.getElementById("inv-storage");
    if (p.storage.length === 0) {
      stEl.innerHTML = `<div class="muted-sm">Outpost 個人倉庫目前無存放物品。</div>`;
    } else {
      stEl.innerHTML = p.storage
        .map((it, idx) => {
          const def = window.DF_DATA.getItemDef(it.itemId) || {};
          const qtyTag = it.qty > 1 ? ` x${it.qty}` : "";
          return `
            <div class="item-card ${it.rarity || "common"}">
              <div class="item-title">${def.icon || "📦"} ${it.name}${qtyTag}</div>
              <div class="item-actions">
                ${inOutpost ? `<button class="mini-btn" onclick="DF_UI.takeFromStorage(${idx})">取出至背包</button>` : ""}
              </div>
            </div>`;
        })
        .join("");
    }
  },

  unequipWeapon(slot) {
    const p = this.game.player;
    if (!p.loadout[slot]) return;
    if (p.backpack.length >= 16) {
      this.toast("背包已滿！", "warn");
      return;
    }
    p.backpack.push(p.loadout[slot]);
    p.loadout[slot] = null;
    p.magAmmo[slot] = 0;
    this.game._recalcDerivedStats();
    this.game.savePlayer();
    this.refreshAll();
  },

  unequipArmor() {
    const p = this.game.player;
    if (!p.armor) return;
    if (p.backpack.length >= 16) {
      this.toast("背包已滿！", "warn");
      return;
    }
    p.backpack.push(p.armor);
    p.armor = null;
    this.game.savePlayer();
    this.refreshAll();
  },

  moveToStorage(bpIdx) {
    if (!this.game.zoneData.isOutpost) return;
    const p = this.game.player;
    if (p.storage.length >= 32) {
      this.toast("Outpost 倉庫 (32格) 已滿！", "warn");
      return;
    }
    const [it] = p.backpack.splice(bpIdx, 1);
    if (it) p.storage.push(it);
    this.game.savePlayer();
    this.refreshAll();
  },

  takeFromStorage(stIdx) {
    if (!this.game.zoneData.isOutpost) return;
    const p = this.game.player;
    if (p.backpack.length >= 16) {
      this.toast("隨身背包 (16格) 已滿！", "warn");
      return;
    }
    const [it] = p.storage.splice(stIdx, 1);
    if (it) p.backpack.push(it);
    this.game.savePlayer();
    this.refreshAll();
  },

  quickSellVendor(bpIdx, amount) {
    if (!this.game.zoneData.isOutpost) return;
    const p = this.game.player;
    const [it] = p.backpack.splice(bpIdx, 1);
    if (!it) return;
    p.cash += amount;
    window.DF_AUDIO.playLoot();
    this.toast(`💵 已向 Outpost 商人出售 ${it.name} (+$${amount})`, "success");
    this.game.savePlayer();
    this.refreshAll();
  },

  dropItem(bpIdx) {
    this.game.player.backpack.splice(bpIdx, 1);
    this.game.savePlayer();
    this.refreshAll();
  },

  // ==========================================================================
  // TAB 2: Player Marketplace (Trading Post)
  // ==========================================================================
  filterMarket(cat) {
    this.marketCategory = cat;
    document.querySelectorAll(".fbtn").forEach((b) => b.classList.toggle("active", b.dataset.cat === cat));
    this.renderMarket();
  },

  renderMarket() {
    const g = this.game;
    const p = g.player;
    const inOutpost = g.zoneData.isOutpost;

    document.getElementById("mkt-cash").textContent = p.cash;
    document.getElementById("mkt-zone-note").classList.toggle("hidden", inOutpost);

    const listEl = document.getElementById("market-list");
    const filtered = g.marketItems.filter((m) => this.marketCategory === "all" || m.category === this.marketCategory);

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="muted-sm">此分類暫時冇玩家掛單。</div>`;
    } else {
      listEl.innerHTML = filtered
        .map((m) => {
          const def = window.DF_DATA.getItemDef(m.item.itemId) || {};
          const isMine = m.sellerToken === p.token;
          const qtyStr = m.item.qty > 1 ? ` x${m.item.qty}` : "";
          return `
            <div class="mkt-row">
              <div>
                <div class="item-title">${def.icon || "📦"} ${m.item.name}${qtyStr}</div>
                <div class="item-meta">賣家：${m.sellerName} ${isMine ? "(你嘅掛單)" : ""} | ${def.desc || ""}</div>
              </div>
              <div>
                <span class="mkt-price">$${m.price}</span>
                <button class="mini-btn sell" ${!inOutpost ? "disabled" : ""} onclick="DF_UI.buyMarketListing(${m.id})">
                  ${isMine ? "下架取回" : "購買"}
                </button>
              </div>
            </div>`;
        })
        .join("");
    }

    // List My Backpack Items for Sale
    const sellEl = document.getElementById("market-sell-items");
    if (p.backpack.length === 0) {
      sellEl.innerHTML = `<div class="muted-sm">背包冇可上架嘅物品。</div>`;
    } else {
      sellEl.innerHTML = p.backpack
        .map((it, idx) => {
          const def = window.DF_DATA.getItemDef(it.itemId) || {};
          const recPrice = def.value || 100;
          const qtyStr = it.qty > 1 ? ` x${it.qty}` : "";
          return `
            <div class="mkt-row">
              <div class="item-title">${def.icon || "📦"} ${it.name}${qtyStr}</div>
              <div>
                $<input id="sell-price-${idx}" class="price-input" type="number" min="5" max="99999" value="${recPrice}" />
                <button class="mini-btn" ${!inOutpost ? "disabled" : ""} onclick="DF_UI.listItemOnMarket(${idx})">上架</button>
              </div>
            </div>`;
        })
        .join("");
    }
  },

  buyMarketListing(listingId) {
    if (!this.game.zoneData.isOutpost) {
      this.toast("請先返回 📍KOHO 安全據點 [1,1] 使用交易市場！", "warn");
      return;
    }
    window.DF_NET.send({
      type: "market_buy",
      listingId,
      cash: this.game.player.cash,
    });
  },

  listItemOnMarket(bpIdx) {
    if (!this.game.zoneData.isOutpost) {
      this.toast("請先返回 📍KOHO 安全據點 [1,1] 上架物品！", "warn");
      return;
    }
    const inp = document.getElementById(`sell-price-${bpIdx}`);
    const price = Math.max(5, parseInt(inp ? inp.value : "100", 10) || 100);
    const [item] = this.game.player.backpack.splice(bpIdx, 1);
    if (!item) return;

    if (window.DF_NET.send({ type: "market_sell", item, price })) {
      this.game.savePlayer();
      this.toast(`📈 已將 ${item.name} 以 $${price} 放上玩家交易市場！`, "success");
      this.refreshAll();
    } else {
      this.game.player.backpack.push(item);
      this.toast("目前處於離線模式，無法連線至玩家市場伺服器。", "error");
    }
  },

  // ==========================================================================
  // TAB 3: Outpost Services (Medical Clinic, Armourer, Diner, Safe Bank)
  // ==========================================================================
  renderServices() {
    const g = this.game;
    const p = g.player;
    const inOutpost = g.zoneData.isOutpost;

    document.getElementById("srv-lock-banner").classList.toggle("hidden", inOutpost);

    const missingHp = p.maxHp - p.hp;
    const healCost = Math.max(0, Math.ceil(missingHp * 0.7));

    const arm = p.armor;
    const missingArm = arm ? arm.maxDurability - arm.durability : 0;
    const armCost = Math.max(0, Math.ceil(missingArm * 1.1));

    const missingFood = 100 - p.nourishment;
    const foodCost = Math.max(0, Math.ceil(missingFood * 0.5));

    document.getElementById("services-cards").innerHTML = `
      <div class="srv-card">
        <div>
          <h4>🏥 Outpost 醫療診所</h4>
          <p class="muted-sm">由營地駐診軍醫立即治療所有創傷，回復至滿血 (${p.hp}/${p.maxHp})。</p>
        </div>
        <button class="srv-btn" ${!inOutpost || missingHp <= 0 || p.cash < healCost ? "disabled" : ""} onclick="DF_UI.serviceHeal(${healCost})">
          ${missingHp <= 0 ? "生命值已滿" : `立即治療 ($${healCost})`}
        </button>
      </div>

      <div class="srv-card">
        <div>
          <h4>🛠️ 軍械師護甲維修</h4>
          <p class="muted-sm">${arm ? `修補已裝備嘅 ${arm.name} (${arm.durability}/${arm.maxDurability})` : "目前未穿戴任何護甲"}。</p>
        </div>
        <button class="srv-btn" ${!inOutpost || !arm || missingArm <= 0 || p.cash < armCost ? "disabled" : ""} onclick="DF_UI.serviceRepair(${armCost})">
          ${!arm ? "未穿護甲" : missingArm <= 0 ? "護甲完好" : `修復護甲 ($${armCost})`}
        </button>
      </div>

      <div class="srv-card">
        <div>
          <h4>🍲 Holdout 熱食餐廳</h4>
          <p class="muted-sm">補充飽食度至 100%（飽食度 ≥75% 打怪可獲 125% 經驗值加成！）。</p>
        </div>
        <button class="srv-btn" ${!inOutpost || missingFood <= 0 || p.cash < foodCost ? "disabled" : ""} onclick="DF_UI.serviceEat(${foodCost})">
          ${missingFood <= 0 ? "已經非常飽足" : `享用熱餐 ($${foodCost})`}
        </button>
      </div>

      <div class="srv-card">
        <div>
          <h4>🏦 Outpost 保險銀行</h4>
          <p class="muted-sm">喺廢墟陣亡會損失 25% 隨身現金！出發去紅區前記得先將現金存入銀行。<br/>目前存款：<strong>$${p.bankCash || 0}</strong></p>
        </div>
        <div style="display:flex; gap:6px;">
          <button class="srv-btn" style="flex:1" ${!inOutpost || p.cash <= 0 ? "disabled" : ""} onclick="DF_UI.bankDepositAll()">存入全部 ($${p.cash})</button>
          <button class="srv-btn" style="flex:1" ${!inOutpost || !p.bankCash ? "disabled" : ""} onclick="DF_UI.bankWithdrawAll()">全數提出</button>
        </div>
      </div>
    `;
  },

  serviceHeal(cost) {
    const p = this.game.player;
    p.cash -= cost;
    p.hp = p.maxHp;
    window.DF_AUDIO.playLoot();
    this.game.savePlayer();
    this.refreshAll();
  },

  serviceRepair(cost) {
    const p = this.game.player;
    if (!p.armor) return;
    p.cash -= cost;
    p.armor.durability = p.armor.maxDurability;
    window.DF_AUDIO.playLoot();
    this.game.savePlayer();
    this.refreshAll();
  },

  serviceEat(cost) {
    const p = this.game.player;
    p.cash -= cost;
    p.nourishment = 100;
    window.DF_AUDIO.playLoot();
    this.game.savePlayer();
    this.refreshAll();
  },

  bankDepositAll() {
    const p = this.game.player;
    p.bankCash = (p.bankCash || 0) + p.cash;
    p.cash = 0;
    this.toast("🏦 已將所有隨身現金安全存入 Outpost 銀行！", "success");
    this.game.savePlayer();
    this.refreshAll();
  },

  bankWithdrawAll() {
    const p = this.game.player;
    p.cash += p.bankCash || 0;
    p.bankCash = 0;
    this.game.savePlayer();
    this.refreshAll();
  },

  // ==========================================================================
  // TAB 4: Character Profile & DF1 Stat Allocation
  // ==========================================================================
  renderStats() {
    const p = this.game.player;
    const prof = window.DF_DATA.PROFESSIONS[p.profession] || window.DF_DATA.PROFESSIONS.soldier;

    document.getElementById("stats-profile-summary").innerHTML = `
      <h3 style="margin-top:0;color:#4cc9f0">${p.name}</h3>
      <p class="muted-sm">職業：<strong>${prof.name}</strong><br/>${prof.desc}</p>
      <hr style="border-color:#26303d"/>
      <p style="font-size:13px;line-height:1.8">
        等級：<strong>Level ${p.level}</strong> (${p.xp} / ${p.xpNext} XP)<br/>
        擊殺喪屍：<strong>${p.kills}</strong>（爆頭 Headshots：<strong>${p.headshots || 0}</strong>）<br/>
        擊殺變異 Boss：<strong>${p.bossKills}</strong><br/>
        飽食度經驗倍率：<strong>${p.nourishment >= 75 ? "125% (飽足加成)" : p.nourishment < 20 ? "65% (飢餓)" : "100%"}</strong>
      </p>
      <button class="mini-btn warn" style="margin-top:10px" onclick="DF_UI.openCharacterCreator()">重新創立新角色／轉職</button>
    `;

    document.getElementById("stats-avail-pts").textContent = p.statPoints;

    const defs = [
      { key: "strength", label: "力量 Strength", desc: "提升近戰武器傷害與擊退威力" },
      { key: "endurance", label: "耐力 Endurance", desc: "提升最大生命值 (Max HP) 與衝刺體力上限" },
      { key: "agility", label: "敏捷 Agility", desc: "提升移動與 Shift 衝刺跑圖速度（風箏喪屍必點）" },
      { key: "accuracy", label: "精準 Accuracy", desc: "收窄射擊準星擴散，提升遠距離命中率" },
      { key: "critical", label: "暴擊 Critical Hit", desc: "提升所有槍械與近戰打出 2.2x CRITICAL 爆頭機率" },
      { key: "reloading", label: "換彈 Reloading", desc: "縮短所有槍械換彈時間" },
    ];

    document.getElementById("stats-rows").innerHTML = defs
      .map(
        (d) => `
      <div class="stat-item">
        <div>
          <div style="font-weight:800;font-size:13px">${d.label}: <span style="color:#4cc9f0">${p.stats[d.key]}</span></div>
          <div style="font-size:11px;color:#9aa5b1">${d.desc}</div>
        </div>
        <button class="mini-btn sell" ${p.statPoints <= 0 ? "disabled" : ""} onclick="DF_UI.spendStat('${d.key}')">+1 升級</button>
      </div>`
      )
      .join("");
  },

  spendStat(key) {
    const p = this.game.player;
    if (p.statPoints <= 0 || p.stats[key] === undefined) return;
    p.statPoints -= 1;
    p.stats[key] += 1;
    this.game._recalcDerivedStats(false);
    this.game.savePlayer();
    this.refreshAll();
  },

  // ==========================================================================
  // TAB 5: Kwun Tong 4x2 (8-District) Urban Map & Co-op Roster
  // ==========================================================================
  renderSectorMap() {
    const g = this.game;
    const gridEl = document.getElementById("sector-grid");
    let html = "";
    for (let y = 0; y <= window.DF_DATA.MAX_GRID_Y; y++) {
      for (let x = 0; x <= window.DF_DATA.MAX_GRID_X; x++) {
        const info = window.DF_DATA.getZoneDangerInfo(x, y);
        const isCur = g.gx === x && g.gy === y;
        const isOp = window.DF_DATA.isOutpostCoord(x, y);
        const playersHere = g.onlineRoster.filter((r) => r.zone === `${x},${y}`).length;
        const vSec = g.visitedSectors[`${x},${y}`];
        let lootTag = "";
        if (isOp) {
          lootTag = `<span class="sec-loot safe">🛡️ 倉庫 · 市場 · 診所</span>`;
        } else if (vSec) {
          lootTag =
            vSec.remaining === 0
              ? `<span class="sec-loot empty">📦 已搜空</span>`
              : `<span class="sec-loot">${vSec.hasGunShop ? "★軍火 · " : ""}📦 剩餘 ${vSec.remaining}/${vSec.total}</span>`;
        } else {
          lootTag = `<span class="sec-loot muted">📦 未探索街區</span>`;
        }
        html += `
          <div class="sector-cell ${isCur ? "current" : ""}" style="background:${info.color}19; border-color:${info.color}88">
            <div class="sec-top">
              <span class="sec-coord" style="color:${info.color}">[${x},${y}]</span>
              <span class="sec-badge" style="color:${info.color}">${info.badge}</span>
            </div>
            <div class="sec-title">${info.shortName || info.label}</div>
            <div class="sec-roads">🛣️ ${info.roads || ""}</div>
            <div class="sec-landmarks">${info.landmarks || ""}</div>
            <div class="sec-foot">
              ${lootTag}
              ${isCur ? `<span class="sec-here">📍 目前位置</span>` : ""}
              ${playersHere > 0 ? `<span class="sec-peers">👤×${playersHere}</span>` : ""}
            </div>
          </div>`;
      }
    }
    gridEl.innerHTML = html;
    this.renderRoster(g.onlineRoster);
  },

  renderRoster(list) {
    const el = document.getElementById("online-roster-list");
    if (!el) return;
    if (!list || list.length === 0) {
      const zInfo = window.DF_DATA.getZoneDangerInfo(this.game.gx, this.game.gy);
      el.innerHTML = `<div class="roster-item"><span>${this.game.player.name} (你)</span><span>[${this.game.gx},${this.game.gy}] ${(zInfo.shortName || "").split("・")[0]}</span></div>`;
      return;
    }
    el.innerHTML = list
      .map((r) => {
        const parts = String(r.zone || "1,1").split(",");
        const zInfo = window.DF_DATA.getZoneDangerInfo(Number(parts[0]) || 0, Number(parts[1]) || 0);
        return `
      <div class="roster-item">
        <span><strong>${r.name}</strong> (Lv.${r.level})</span>
        <span style="color:#4cc9f0">[${r.zone}] ${(zInfo.shortName || "").split("・")[0]}</span>
      </div>`;
      })
      .join("");
  },

  // ==========================================================================
  // Character Creator Modal & Notifications
  // ==========================================================================
  openCharacterCreator() {
    this.closeAllModals();
    document.getElementById("creator-backdrop").classList.remove("hidden");
    document.getElementById("creator-name").value = this.game.player.name || "Survivor_KT";
    this.selectedProf = this.game.player.profession || "soldier";
    this._renderProfCards();
  },

  _renderProfCards() {
    const grid = document.getElementById("creator-prof-grid");
    grid.innerHTML = Object.values(window.DF_DATA.PROFESSIONS)
      .map(
        (pr) => `
      <div class="prof-card ${this.selectedProf === pr.id ? "selected" : ""}" onclick="DF_UI.selectProfession('${pr.id}')">
        <h4>${pr.name}</h4>
        <p>${pr.desc}</p>
        <p style="margin-top:6px;color:#ffd166;font-weight:700">起始資金: $${pr.startCash}</p>
      </div>`
      )
      .join("");
  },

  selectProfession(profId) {
    this.selectedProf = profId;
    this._renderProfCards();
  },

  confirmCreateCharacter() {
    const rawName = document.getElementById("creator-name").value.trim() || "Survivor_KT";
    window.DF_AUDIO.init();
    this.game.player = this.game.createFreshCharacter(rawName, this.selectedProf);
    this.game.player.created = true;
    this.game._recalcDerivedStats(true);
    this.game.savePlayer();
    document.getElementById("creator-backdrop").classList.add("hidden");

    const ox = window.DF_DATA.OUTPOST_X;
    const oy = window.DF_DATA.OUTPOST_Y;
    this.game.enterZone(ox, oy, 800, 820);
    window.DF_NET.send({
      type: "hello",
      token: this.game.player.token,
      name: this.game.player.name,
      profession: this.game.player.profession,
      level: 1,
      zone: `${ox},${oy}`,
    });
    this.toast(`歡迎來到觀塘 📍KOHO 安全據點，${rawName}！可由北門(巧明街)、西門(偉業街)或東門(興業街)出發搜刮！`, "success");
    this.refreshAll();
  },

  // Right-Side 20-Message Survival, Special Zombie & Loot Event Log
  logEvent(text, category = "combat") {
    const list = document.getElementById("event-log-list");
    if (!list) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");

    const row = document.createElement("div");
    row.className = `ev-line ev-${category}`;
    const safe = String(text).replace(/</g, "&lt;");
    row.innerHTML = `<span class="ev-time">${hh}:${mm}:${ss}</span>${safe}`;
    list.appendChild(row);

    // Keep strictly the latest 15 key messages!
    while (list.children.length > 15) {
      list.removeChild(list.firstChild);
    }
    list.scrollTop = list.scrollHeight;

    const cnt = document.getElementById("eventbox-count");
    if (cnt) cnt.textContent = `${list.children.length} / 15`;
  },

  addRadioLog(sender, text, isSystem = false) {
    const box = document.getElementById("radio-log");
    if (!box) return;
    const div = document.createElement("div");
    div.className = "radio-msg" + (isSystem ? " sys" : "");
    const safeSender = sender.replace(/</g, "&lt;");
    const safeText = text.replace(/</g, "&lt;");
    div.innerHTML = `<strong>[${safeSender}]</strong> ${safeText}`;
    box.appendChild(div);
    while (box.children.length > 40) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  },

  showBossBanner(text) {
    const el = document.getElementById("boss-banner");
    el.textContent = text;
    el.classList.remove("hidden");
    clearTimeout(this._bossTimer);
    this._bossTimer = setTimeout(() => el.classList.add("hidden"), 5500);
  },

  toast(message, level = "info") {
    const wrap = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${level}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.35s";
      setTimeout(() => el.remove(), 360);
    }, 3200);
  },
};
