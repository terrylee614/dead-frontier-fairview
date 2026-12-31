// ============================================================================
// DEAD FRONTIER: FAIRVIEW HOLDOUT — Core Game Database (Shops, Weapons, Zombies)
// ============================================================================

window.DF_DATA = {
  WORLD_SIZE: 1600,
  MAX_GRID_X: 3, // 0..3 => 4 columns (West: Tsun Yip/Wai Yip -> East: Kwun Tong MTR/Tsui Ping River)
  MAX_GRID_Y: 1, // 0..1 => 2 rows (North: How Ming/MTR -> South: KOHO/Hing Yip/River)
  MAX_GRID: 3,
  OUTPOST_X: 1,
  OUTPOST_Y: 1,

  PROFESSIONS: {
    soldier: {
      id: "soldier",
      name: "軍人 Soldier",
      desc: "受過正規軍事訓練，換彈與衝鋒槍操控極快，自帶經典 Steyr TMP 衝鋒手槍。",
      bonuses: { strength: 15, endurance: 12, agility: 8, accuracy: 10, critical: 8, reloading: 18 },
      startWeapons: ["wpn_knife", "wpn_tmp", "wpn_mp5"],
      startArmor: "arm_kevlar",
      startCash: 160,
      lootSpeedBonus: 1.0,
      healBonus: 1.0,
    },
    police: {
      id: "police",
      name: "警員 Police Officer",
      desc: "精準射擊與爆頭壓制專家，暴擊率與準星穩定度高，自帶 Steyr TMP 及 M870 霰彈槍。",
      bonuses: { strength: 10, endurance: 10, agility: 10, accuracy: 18, critical: 15, reloading: 12 },
      startWeapons: ["wpn_crowbar", "wpn_tmp", "wpn_shotgun"],
      startArmor: "arm_jacket",
      startCash: 180,
      lootSpeedBonus: 1.0,
      healBonus: 1.0,
    },
    athlete: {
      id: "athlete",
      name: "運動員 Athlete",
      desc: "極高移動與衝刺耐力，最適合沿大馬路跨區推進與閃避地獄犬／追擊者。",
      bonuses: { strength: 8, endurance: 18, agility: 24, accuracy: 8, critical: 10, reloading: 8 },
      startWeapons: ["wpn_bat", "wpn_pistol", null],
      startArmor: "arm_jacket",
      startCash: 200,
      lootSpeedBonus: 1.1,
      healBonus: 1.0,
    },
    doctor: {
      id: "doctor",
      name: "醫生 Doctor",
      desc: "醫療用品回復效果 +35%，開局擁有較多醫療物資與現金。",
      bonuses: { strength: 6, endurance: 12, agility: 10, accuracy: 12, critical: 12, reloading: 10 },
      startWeapons: ["wpn_knife", "wpn_pistol", null],
      startArmor: null,
      startCash: 360,
      lootSpeedBonus: 1.0,
      healBonus: 1.35,
    },
    scavenger: {
      id: "scavenger",
      name: "拾荒者 Scavenger",
      desc: "搜刮速度 +30% 並提升武器店／玩具店稀有物資發現率，自帶無聲消防斧。",
      bonuses: { strength: 14, endurance: 12, agility: 14, accuracy: 8, critical: 14, reloading: 8 },
      startWeapons: ["wpn_fireaxe", "wpn_pistol", null],
      startArmor: "arm_jacket",
      startCash: 220,
      lootSpeedBonus: 1.3,
      healBonus: 1.0,
    },
  },

  WEAPONS: {
    wpn_knife: {
      id: "wpn_knife",
      name: "Pen Knife 摺刀",
      category: "weapon",
      type: "melee",
      dmg: 25,
      fireRate: 0.34,
      range: 64,
      arc: 1.0,
      noise: 0.4,
      critChance: 0.18,
      knockback: 10,
      rarity: "common",
      value: 45,
      icon: "🗡️",
      desc: "極安靜近戰武器，幾乎唔會增加噪音 Aggro。",
    },
    wpn_crowbar: {
      id: "wpn_crowbar",
      name: "Steel Crowbar 鋼製撬棍",
      category: "weapon",
      type: "melee",
      dmg: 34,
      fireRate: 0.42,
      range: 72,
      arc: 1.2,
      noise: 0.6,
      critChance: 0.22,
      knockback: 18,
      rarity: "common",
      value: 85,
      icon: "🔧",
      desc: "傢具鋪常見硬物武器，攻速快而且爆頭率高。",
    },
    wpn_bat: {
      id: "wpn_bat",
      name: "Spiked Bat 狼牙棒",
      category: "weapon",
      type: "melee",
      dmg: 42,
      fireRate: 0.52,
      range: 76,
      arc: 1.35,
      noise: 0.8,
      critChance: 0.2,
      knockback: 24,
      rarity: "common",
      value: 110,
      icon: "🏏",
      desc: "揮擊範圍闊並附帶強大擊退效果，無聲清怪首選。",
    },
    wpn_fireaxe: {
      id: "wpn_fireaxe",
      name: "Firefighter Axe 消防斧",
      category: "weapon",
      type: "melee",
      dmg: 66,
      fireRate: 0.64,
      range: 82,
      arc: 1.25,
      noise: 1.0,
      critChance: 0.28,
      knockback: 28,
      rarity: "uncommon",
      value: 250,
      icon: "🪓",
      desc: "高暴擊重型劈砍，容易砍斷普通 T 病毒喪屍手臂。",
    },
    wpn_katana: {
      id: "wpn_katana",
      name: "Nodachi Katana 野太刀",
      category: "weapon",
      type: "melee",
      dmg: 96,
      fireRate: 0.44,
      range: 92,
      arc: 1.5,
      noise: 0.8,
      critChance: 0.36,
      knockback: 24,
      rarity: "rare",
      value: 720,
      icon: "⚔️",
      desc: "武器店罕見神級近戰！極高攻速與斬首暴擊，完全靜音。",
    },
    wpn_chainsaw: {
      id: "wpn_chainsaw",
      name: "Grinder Ripper 電鋸",
      category: "weapon",
      type: "melee",
      isChainsaw: true,
      dmg: 30,
      fireRate: 0.1,
      range: 74,
      arc: 1.1,
      noise: 1.1,
      critChance: 0.2,
      knockback: 8,
      rarity: "epic",
      value: 1400,
      icon: "🪚",
      desc: "免彈藥持續絞殺 Whopper 巨屍，但引擎巨響會迅速引爆屍潮！",
    },
    wpn_pistol: {
      id: "wpn_pistol",
      name: "Beretta 9mm",
      category: "weapon",
      type: "gun",
      ammoType: "ammo_9mm",
      dmg: 32,
      pellets: 1,
      spread: 0.04,
      fireRate: 0.25,
      reloadTime: 1.3,
      magSize: 15,
      range: 650,
      noise: 1.5,
      critChance: 0.2,
      knockback: 9,
      rarity: "common",
      value: 115,
      icon: "🔫",
      desc: "精準度高，早期瞄準普通 T 病毒喪屍爆頭最慳彈。",
    },
    wpn_tmp: {
      id: "wpn_tmp",
      name: "Steyr TMP",
      category: "weapon",
      type: "gun",
      ammoType: "ammo_9mm",
      dmg: 29,
      pellets: 1,
      spread: 0.06,
      fireRate: 0.095,
      reloadTime: 1.35,
      magSize: 18,
      range: 590,
      noise: 1.2,
      critChance: 0.19,
      knockback: 8,
      rarity: "uncommon",
      value: 340,
      icon: "🔫",
      desc: "2008 初代 DF1 經典戰術衝鋒手槍！極高射速應對狂暴屍與地獄犬。",
    },
    wpn_magnum: {
      id: "wpn_magnum",
      name: ".44 Anaconda 麥林",
      category: "weapon",
      type: "gun",
      ammoType: "ammo_9mm",
      dmg: 92,
      pellets: 1,
      spread: 0.028,
      fireRate: 0.52,
      reloadTime: 1.8,
      magSize: 6,
      range: 740,
      noise: 4.2,
      critChance: 0.4,
      knockback: 24,
      rarity: "rare",
      value: 420,
      icon: "🔫",
      desc: "高穿透大口徑左輪，一槍爆頭貫穿兩隻普通喪屍！",
    },
    wpn_shotgun: {
      id: "wpn_shotgun",
      name: "M870 Pump 霰彈槍",
      category: "weapon",
      type: "gun",
      ammoType: "ammo_12g",
      dmg: 23,
      pellets: 7,
      spread: 0.22,
      fireRate: 0.78,
      reloadTime: 2.0,
      magSize: 8,
      range: 440,
      noise: 6.8,
      critChance: 0.14,
      knockback: 17,
      rarity: "uncommon",
      value: 330,
      icon: "💥",
      desc: "近距離轟退 Bloodshot 飛撲與喪屍犬群！槍聲極大。",
    },
    wpn_mp5: {
      id: "wpn_mp5",
      name: "HK MP5 衝鋒槍",
      category: "weapon",
      type: "gun",
      ammoType: "ammo_9mm",
      dmg: 28,
      pellets: 1,
      spread: 0.075,
      fireRate: 0.11,
      reloadTime: 1.55,
      magSize: 30,
      range: 590,
      noise: 1.3,
      critChance: 0.16,
      knockback: 7,
      rarity: "uncommon",
      value: 410,
      icon: "🔫",
      desc: "穩定連發 30 發大彈匣衝鋒槍。",
    },
    wpn_m4: {
      id: "wpn_m4",
      name: "M4A1 突擊步槍",
      category: "weapon",
      type: "gun",
      ammoType: "ammo_556",
      dmg: 52,
      pellets: 1,
      spread: 0.052,
      fireRate: 0.12,
      reloadTime: 1.7,
      magSize: 30,
      range: 780,
      noise: 2.2,
      critChance: 0.24,
      knockback: 13,
      rarity: "rare",
      value: 860,
      icon: "🎯",
      desc: "高穿透突擊步槍，對抗 C 病毒喪屍、Whopper 與暴君主力。",
    },
    wpn_minigun: {
      id: "wpn_minigun",
      name: "Vulcan Gattling 重機槍",
      category: "weapon",
      type: "gun",
      ammoType: "ammo_556",
      dmg: 45,
      pellets: 1,
      spread: 0.12,
      fireRate: 0.065,
      reloadTime: 2.8,
      magSize: 120,
      range: 730,
      noise: 1.4,
      critChance: 0.18,
      knockback: 12,
      rarity: "epic",
      value: 1950,
      icon: "🔥",
      desc: "武器店終極大獎！正面壓制暴君（Tyrant）與追擊者（Nemesis）！",
    },
  },

  ITEMS: {
    // Armors
    arm_jacket: {
      id: "arm_jacket",
      name: "Leather Jacket 厚皮褸",
      category: "armor",
      absorb: 0.40,
      maxDurability: 70,
      rarity: "common",
      value: 140,
      icon: "🧥",
      desc: "吸收 40% 傷害，耐久度可喺 Outpost 修理。",
    },
    arm_kevlar: {
      id: "arm_kevlar",
      name: "Police Kevlar 警用防彈衣",
      category: "armor",
      absorb: 0.58,
      maxDurability: 120,
      rarity: "rare",
      value: 460,
      icon: "🦺",
      desc: "吸收 58% 傷害並減輕 C 病毒胃酸腐蝕。",
    },
    arm_exomesh: {
      id: "arm_exomesh",
      name: "Secronom Mesh 重型戰術甲",
      category: "armor",
      absorb: 0.74,
      maxDurability: 220,
      rarity: "epic",
      value: 1550,
      icon: "🛡️",
      desc: "吸收 74% 傷害，硬扛暴君與追擊者重擊嘅頂級護甲。",
    },

    // Ammo
    ammo_9mm: {
      id: "ammo_9mm",
      name: "9mm Handgun Rounds",
      category: "ammo",
      stackable: true,
      defaultQty: 36,
      rarity: "common",
      value: 55,
      icon: "🔸",
      desc: "適用於 Beretta 9mm、Steyr TMP、.44 左輪及 MP5。",
    },
    ammo_12g: {
      id: "ammo_12g",
      name: "12 Gauge Shotgun Shells",
      category: "ammo",
      stackable: true,
      defaultQty: 20,
      rarity: "common",
      value: 75,
      icon: "🟥",
      desc: "適用於 M870 霰彈槍。",
    },
    ammo_556: {
      id: "ammo_556",
      name: "5.56mm NATO Rifle Ammo",
      category: "ammo",
      stackable: true,
      defaultQty: 45,
      rarity: "uncommon",
      value: 120,
      icon: "🟨",
      desc: "適用於 M4A1 步槍及 Vulcan 重機槍。",
    },

    // Medical (Pharmacy / Clinic)
    med_bandage: {
      id: "med_bandage",
      name: "Sterile Bandages 止血繃帶",
      category: "medical",
      healHp: 35,
      rarity: "common",
      value: 60,
      icon: "🩹",
      desc: "藥房常見醫療品，立即回復 35 點生命值。",
    },
    med_painkiller: {
      id: "med_painkiller",
      name: "Morphine 嗎啡止痛針",
      category: "medical",
      healHp: 65,
      staminaBoost: 55,
      rarity: "uncommon",
      value: 120,
      icon: "💊",
      desc: "回復 65 點生命值並補充體力。",
    },
    med_medkit: {
      id: "med_medkit",
      name: "First Aid Kit 急救箱",
      category: "medical",
      healHp: 115,
      rarity: "rare",
      value: 210,
      icon: "🧰",
      desc: "立即回復 115 點生命值。",
    },

    // Food (Supermarket)
    food_beans: {
      id: "food_beans",
      name: "Canned Beans 超市罐頭豆",
      category: "food",
      nourish: 35,
      healHp: 5,
      rarity: "common",
      value: 45,
      icon: "🥫",
      desc: "超級市場主要物資，回復 35% 飽食度。",
    },
    food_energy: {
      id: "food_energy",
      name: "Energy Chocolate 能量朱古力",
      category: "food",
      nourish: 22,
      staminaBoost: 100,
      rarity: "common",
      value: 50,
      icon: "🍫",
      desc: "超市與玩具店零食，回復 22% 飽食度並瞬間回滿衝刺體力。",
    },
    food_whiskey: {
      id: "food_whiskey",
      name: "Old Bourbon 威士忌",
      category: "food",
      nourish: 28,
      staminaBoost: 90,
      rarity: "common",
      value: 60,
      icon: "🥃",
      desc: "回復 28% 飽食度並大幅回氣。",
    },
    food_mre: {
      id: "food_mre",
      name: "Military MRE 軍用口糧",
      category: "food",
      nourish: 80,
      healHp: 25,
      rarity: "uncommon",
      value: 135,
      icon: "🍱",
      desc: "回復 80% 飽食度及 25 點生命值。",
    },

    // Store-Specific Valuables (Toy Store, Furniture Store, Pharmacy, Ruins)
    val_plush: {
      id: "val_plush",
      name: "Collector Bear 絕版泰迪熊",
      category: "valuable",
      rarity: "common",
      value: 95,
      icon: "🧸",
      desc: "玩具店搜刮物資，保存完好可於 Outpost 換取現金。",
    },
    val_figure: {
      id: "val_figure",
      name: "Limited Figure 限量合金模型",
      category: "valuable",
      rarity: "uncommon",
      value: 165,
      icon: "🤖",
      desc: "玩具店高價收藏品，倖存者商人高價收購。",
    },
    val_console: {
      id: "val_console",
      name: "Retro Handheld 復古掌機",
      category: "valuable",
      rarity: "rare",
      value: 260,
      icon: "🎮",
      desc: "玩具店稀有電子零件與掌機，極具交易價值！",
    },
    val_clock: {
      id: "val_clock",
      name: "Antique Brass Clock 古董座鐘",
      category: "valuable",
      rarity: "uncommon",
      value: 155,
      icon: "🕰️",
      desc: "傢具鋪精緻黃銅鐘錶，可帶回 Outpost 變賣。",
    },
    val_watch: {
      id: "val_watch",
      name: "Vintage Gold Watch 金錶",
      category: "valuable",
      rarity: "common",
      value: 85,
      icon: "⌚",
      desc: "廢墟常見貴重品。",
    },
    val_antigen: {
      id: "val_antigen",
      name: "T/C-Virus Antigen 病毒抗原",
      category: "valuable",
      rarity: "rare",
      value: 240,
      icon: "🧪",
      desc: "藥房診所罕見科研樣本。",
    },
    val_secronom: {
      id: "val_secronom",
      name: "Umbrella/Secronom 機密硬碟",
      category: "valuable",
      rarity: "epic",
      value: 520,
      icon: "💾",
      desc: "高危區極高價值生化實驗數據。",
    },
  },

  // ==========================================================================
  // 7 Core Zombie Archetypes & High-Danger Bosses (RE x Dead Frontier Roster)
  // ==========================================================================
  ZOMBIES: {
    t_zombie: {
      name: "普通 T病毒喪屍",
      color: "#333833",
      skin: "#75786a",
      radius: 16,
      headMult: 2.8, // Signature counter: headshots!
      desc: "行動偏慢、靠群體包圍壓迫，瞄準頭部爆頭 (2.8x) 為最佳應對方式。",
    },
    crimson_head: {
      name: "狂暴變異喪屍 (V-ACT)",
      color: "#4a1e1e",
      skin: "#a83832",
      radius: 16,
      headMult: 2.4,
      desc: "二次變異強化個體 (~8% 出現或受創突變)，皮膚赤紅、移動與揮爪極快！",
    },
    c_zombie: {
      name: "C病毒腐化噴酸屍",
      color: "#3a3e42",
      skin: "#9ea39e",
      radius: 16,
      headMult: 2.4,
      spitsAcid: true,
      desc: "褪色腐化但動作靈活，能遠程噴射腐蝕胃酸彈！",
    },
    whopper: {
      name: "Whopper 龐然巨屍",
      color: "#453d34",
      skin: "#8f7e6a",
      radius: 26,
      headMult: 2.1,
      desc: "體型極度厚重肥大、超高血量且抗擊退，會塞住商店走廊。",
    },
    bloodshot: {
      name: "Bloodshot 充血突變體",
      color: "#5c1418",
      skin: "#ba1e26",
      radius: 17,
      headMult: 2.5,
      canPounce: true,
      desc: "受創後外皮爆裂充血加速，並會遠距離高速飛撲突襲！",
    },
    cerberus: {
      name: "喪屍犬／地獄犬",
      color: "#4a1c18",
      skin: "#7d2822",
      radius: 13,
      headMult: 2.5,
      isHound: true,
      desc: "速度極快，常於特定大馬路街區成群 (3-4隻) 突襲！",
    },
    boss_tyrant: {
      name: "☣️ 暴君 TYRANT T-103",
      color: "#222528",
      skin: "#8c928e",
      radius: 31,
      headMult: 2.5,
      isBoss: true,
      desc: "高危 BOSS！身穿黑色防彈風衣，軀幹具重甲減傷，需瞄準頭部或心臟弱點！",
    },
    boss_nemesis: {
      name: "☠️ 追擊者 NEMESIS",
      color: "#1c1718",
      skin: "#6e3b3a",
      radius: 36,
      headMult: 2.4,
      isBoss: true,
      desc: "極危 BOSS！寄生觸手巨獸，具衝鋒重擊與遠程生化噴射攻擊！",
    },
  },

  getItemDef(itemId) {
    return this.WEAPONS[itemId] || this.ITEMS[itemId] || null;
  },

  createItemInstance(itemId, customQty = null) {
    const def = this.getItemDef(itemId);
    if (!def) return null;
    const inst = {
      uid: "itm_" + Math.random().toString(36).slice(2, 9) + "_" + Date.now().toString(36),
      itemId: def.id,
      name: def.name,
      category: def.category,
      rarity: def.rarity || "common",
      qty: customQty !== null ? customQty : (def.defaultQty || 1),
    };
    if (def.category === "armor") {
      inst.durability = def.maxDurability;
      inst.maxDurability = def.maxDurability;
    }
    return inst;
  },

  // ==========================================================================
  // Store-Specific Loot Tables (Supermarket / Toy Store / Furniture / Gun Shop)
  // ==========================================================================
  rollLoot(tier, pool, rareBonus = 1.0) {
    const r = Math.random();
    if (r < 0.14 && pool !== "gunshop") {
      return { type: "cash", amount: Math.floor((20 + tier * 15 + Math.random() * 40) * rareBonus) };
    }

    const candidates = [];
    const add = (id, weight, qty = null) => candidates.push({ id, weight, qty });

    if (pool === "supermarket") {
      // 超級市場: Food, Drinks, Energy bars, occasional knife
      add("food_beans", 38);
      add("food_energy", 28);
      add("food_whiskey", 22);
      add("food_mre", (tier >= 2 ? 22 : 8) * rareBonus);
      add("med_bandage", 10);
      add("wpn_knife", 6);
    } else if (pool === "toystore") {
      // 玩具店: High-value collectible toys/consoles + candy energy bars + light ammo
      add("val_plush", 34);
      add("val_figure", 28 * rareBonus);
      add("val_console", (10 + tier * 4) * rareBonus);
      add("food_energy", 20);
      add("ammo_9mm", 12, 18);
    } else if (pool === "furniture") {
      // 傢具鋪: Blunt/Blade hardware melee weapons (Crowbar, Bat, Fire Axe), Antique Clock, Jacket
      add("wpn_crowbar", 28);
      add("wpn_bat", 24);
      add("val_clock", 26 * rareBonus);
      if (tier >= 2) add("wpn_fireaxe", 18 * rareBonus);
      add("arm_jacket", 14);
      add("ammo_12g", 10, 12);
    } else if (pool === "gunshop") {
      // 武器店 (稀有鋪頭!): Rich firearms, tactical armor & ammunition boxes!
      add("ammo_9mm", 24, 48);
      add("ammo_12g", 22, 24);
      add("ammo_556", 22, 50);
      add("wpn_tmp", 16 * rareBonus);
      add("wpn_shotgun", 15 * rareBonus);
      add("wpn_magnum", 12 * rareBonus);
      add("wpn_mp5", 13 * rareBonus);
      add("arm_kevlar", 12 * rareBonus);
      if (tier >= 2) add("wpn_m4", 11 * rareBonus);
      if (tier >= 3) add("wpn_katana", 8 * rareBonus);
      if (tier >= 4) add("wpn_chainsaw", 7 * rareBonus);
      if (tier >= 4) add("arm_exomesh", 6 * rareBonus);
      if (tier >= 5) add("wpn_minigun", 5 * rareBonus);
    } else if (pool === "pharmacy") {
      // 藥房／診所: Medical supplies & virus antigens
      add("med_bandage", 34);
      add("med_painkiller", 26 * rareBonus);
      add("med_medkit", (12 + tier * 3) * rareBonus);
      add("val_antigen", (10 + tier * 3) * rareBonus);
    } else {
      // 廢墟／舊公寓 (ruins / civilian)
      add("ammo_9mm", 24, 24);
      add("med_bandage", 20);
      add("food_beans", 20);
      add("val_watch", 18 * rareBonus);
      add("wpn_crowbar", 10);
      if (tier >= 3) add("val_secronom", 9 * rareBonus);
    }

    const total = candidates.reduce((s, c) => s + c.weight, 0);
    let pick = Math.random() * total;
    for (const c of candidates) {
      pick -= c.weight;
      if (pick <= 0) {
        return { type: "item", item: this.createItemInstance(c.id, c.qty) };
      }
    }
    return { type: "item", item: this.createItemInstance("ammo_9mm", 24) };
  },

  SECTORS: {
    "0,0": {
      gx: 0, gy: 0, tier: 2, hasDogPack: true, isOutpost: false,
      name: "駿業街遊樂場・華鴻區",
      roads: "駿業街 · 鴻圖道北",
      landmarks: "🌳駿業街遊樂場 · 🍔Flames · 華鴻工貿 · 威明中心",
      color: "#c99b42",
      badge: "TIER 2 中危 · 🐕喪屍犬出沒",
    },
    "1,0": {
      gx: 1, gy: 0, tier: 1, hasDogPack: false, isOutpost: false,
      name: "巧明街・開聯工廈區",
      roads: "巧明街 · 鴻圖道中",
      landmarks: "開聯工業中心 · 創貿廣場 · 富利廣場 · 電訊數碼",
      color: "#6b9e62",
      badge: "TIER 1 低危 · 工廈冷巷",
    },
    "2,0": {
      gx: 2, gy: 0, tier: 3, hasDogPack: false, isOutpost: false,
      name: "開源道北・源成中心區",
      roads: "開源道大道 · 巧明街東",
      landmarks: "🍣壽司郎(源成) · 業發工廈1座 · 雙層巴士陣",
      color: "#d96b27",
      badge: "TIER 3 高危 · 噴酸屍",
    },
    "3,0": {
      gx: 3, gy: 0, tier: 5, hasDogPack: false, isOutpost: false,
      name: "觀塘港鐵站・官塘工中死地",
      roads: "觀塘道高架橋 · 開源道北",
      landmarks: "🚇觀塘站(警崗軍火) · 官塘工中2期 · ☕翹楚冰室",
      color: "#a855f7",
      badge: "TIER 5 死地 · 暴君/NEMESIS",
    },
    "0,1": {
      gx: 0, gy: 1, tier: 1, hasDogPack: true, isOutpost: false,
      name: "偉業街・海濱工廈區",
      roads: "偉業街四線大道 · 基業街",
      landmarks: "🐱巨貓森林(兆富) · One Harbour Sq · 鴻懋工廈",
      color: "#6b9e62",
      badge: "TIER 1 低危 · 🐕喪屍犬出沒",
    },
    "1,1": {
      gx: 1, gy: 1, tier: 0, hasDogPack: false, isOutpost: true,
      name: "📍KOHO 安全據點 (鴻圖道)",
      roads: "鴻圖道 · 開源道南",
      landmarks: "📍KOHO基地 · 威利廣場 · 明順大廈 · 帝盛酒店",
      color: "#4cc9f0",
      badge: "SAFE ZONE 安全據點",
    },
    "2,1": {
      gx: 2, gy: 1, tier: 2, hasDogPack: false, isOutpost: false,
      name: "興業街・醫療商貿區",
      roads: "興業街 · 敬業街",
      landmarks: "💊盈康醫療店 · 🎲屋棋人桌遊 · 聯合興業 · 寶業",
      color: "#c99b42",
      badge: "TIER 2 中危 · 醫療/桌遊",
    },
    "3,1": {
      gx: 3, gy: 1, tier: 4, hasDogPack: false, isOutpost: false,
      name: "成業街・翠屏河封鎖區",
      roads: "成業街 · 敬業街 · 翠屏河橋",
      landmarks: "🌊翠屏河花園雙橋 · 日昇中心 · 🍱秋意 · 華富工貿",
      color: "#cc1414",
      badge: "TIER 4 極危 · 暴君封鎖橋",
    },
  },

  isOutpostCoord(gx, gy) {
    return gx === this.OUTPOST_X && gy === this.OUTPOST_Y;
  },

  getZoneDangerInfo(gx, gy) {
    const sec = this.SECTORS[`${gx},${gy}`];
    if (sec) {
      return {
        tier: sec.tier,
        label: sec.isOutpost ? sec.name : `${sec.name} [${gx},${gy}]`,
        shortName: sec.name,
        roads: sec.roads,
        landmarks: sec.landmarks,
        color: sec.color,
        badge: sec.badge,
        isOutpost: sec.isOutpost,
        hasDogPack: sec.hasDogPack,
      };
    }
    return { tier: 1, label: `觀塘街區 [${gx},${gy}]`, color: "#6b9e62", badge: "TIER 1" };
  },
};
