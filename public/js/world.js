// ============================================================================
// DEAD FRONTIER: KWUN TONG HOLDOUT — 8-Sector Real Hong Kong Urban District Engine
// Authentic 4x2 Orthogonal Grid modeled after Kwun Tong Industrial/Business Area:
//   [0,0] 駿業街遊樂場・華鴻區      [1,0] 巧明街・開聯工廈區      [2,0] 開源道北・源成中心區   [3,0] 觀塘港鐵站・官塘工中死地
//   [0,1] 偉業街・海濱工廈區        [1,1] 📍KOHO 安全據點 (基地)  [2,1] 興業街・醫療商貿區     [3,1] 成業街・翠屏河封鎖區
// Bit-for-bit collision & loot geometry synchronized with server.py!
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

  // Pick 1 industrial building across the map each session to host a secret black-market armory!
  getSecretArmoryBuildingId(sSeed) {
    const candidates = [
      "kt_00_wahhung",
      "kt_10_hoiluen",
      "kt_20_yipfat1",
      "kt_01_hungmou",
      "kt_21_union",
      "kt_31_sunbeam",
    ];
    const rand = this.createLCG((sSeed ^ 0x9e3779b9) >>> 0);
    return candidates[Math.floor(rand() * candidates.length)];
  },

  // Declarative 8-Sector Kwun Tong Blueprints (100% mirrored in server.py)
  SECTOR_BLUEPRINTS: {
    "0,0": {
      roads: [
        { x: 60, y: 625, w: 1540, h: 340, dir: "h", lanes: 2, label: "駿業街 TSUN YIP ST" },
        { x: 625, y: 625, w: 350, h: 975, dir: "v", lanes: 2, label: "鴻圖道北 HUNG TO RD" },
        { x: 345, y: 60, w: 105, h: 565, dir: "v", lanes: 1, alley: true, label: "駿業里" },
      ],
      terrains: [
        { type: "park", x: 465, y: 65, w: 630, h: 530, label: "駿業街遊樂場 TSUN YIP ST PLAYGROUND" },
      ],
      buildings: [
        { id: "kt_00_wahhung", name: "華鴻工貿中心 Wah Hung Ctr", x: 60, y: 60, w: 275, h: 255, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "tile", doorSide: "E", altDoor: "S" },
        { id: "kt_00_microtron", name: "美科大廈 Microtron Bldg", x: 60, y: 395, w: 275, h: 205, sealed: true, signColor: "#7f8c8d" },
        { id: "kt_00_flames", name: "Flames 澳式餐廳", x: 1125, y: 65, w: 415, h: 235, kind: "restaurant", pool: "supermarket", signColor: "#e76f51", floor: "wood", doorSide: "S", altDoor: "W" },
        { id: "kt_00_spectrum", name: "威明中心 Spectrum Tower", x: 1125, y: 385, w: 415, h: 215, kind: "commercial", pool: "toystore", signColor: "#6c9a9e", floor: "tile", doorSide: "S", altDoor: "W" },
        { id: "kt_00_treasure", name: "華寶中心 Treasure Ctr", x: 60, y: 995, w: 530, h: 215, sealed: true, signColor: "#8a817c" },
        { id: "kt_00_southtex", name: "南達大廈 Southtex Bldg", x: 60, y: 1295, w: 530, h: 245, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "wood", doorSide: "E", altDoor: "N" },
        { id: "kt_00_garage", name: "鴻圖道車房街倉", x: 1010, y: 995, w: 240, h: 545, sealed: true, signColor: "#7a7267" },
        { id: "kt_00_market_ruin", name: "駿業熟食市場廢墟", x: 1340, y: 995, w: 200, h: 545, kind: "ruins", pool: "ruins", signColor: "#8a817c", floor: "asphalt", doorSide: "N" },
      ],
      extraObstacles: [
        // Park fence segments around Tsun Yip Playground (with N/S/W/E open gates)
        { id: " fence_00_sw", kind: "sandbag", x: 475, y: 580, w: 185, h: 20, blocksBullets: false },
        { id: "fence_00_se", kind: "sandbag", x: 890, y: 580, w: 195, h: 20, blocksBullets: false },
        { id: "park_bench_1", kind: "diningTable", x: 520, y: 260, w: 46, h: 110, blocksBullets: false },
        { id: "park_bench_2", kind: "diningTable", x: 1005, y: 260, w: 46, h: 110, blocksBullets: false },
      ],
      alleyLoot: [
        { id: "al_00_park1", x: 775, y: 315, pool: "ruins", buildingName: "駿業街遊樂場球場" },
        { id: "al_00_park2", x: 615, y: 155, pool: "pharmacy", buildingName: "遊樂場急救站" },
        { id: "al_00_lane1", x: 190, y: 355, pool: "ruins", buildingName: "美科大廈冷巷" },
        { id: "al_00_lane2", x: 310, y: 1252, pool: "furniture", buildingName: "華寶中心後巷" },
        { id: "al_00_lane3", x: 1295, y: 1260, pool: "ruins", buildingName: "鴻圖車房冷巷" },
      ],
      roadSpots: [
        { x: 240, y: 675, horiz: true },
        { x: 820, y: 710, horiz: true },
        { x: 1260, y: 865, horiz: true },
        { x: 675, y: 1160, horiz: false },
        { x: 875, y: 1380, horiz: false },
      ],
    },

    "1,0": {
      roads: [
        { x: 0, y: 635, w: 1600, h: 330, dir: "h", lanes: 2, label: "巧明街 HOW MING ST" },
        { x: 635, y: 55, w: 280, h: 1545, dir: "v", lanes: 2, label: "鴻圖道中 HUNG TO RD" },
        { x: 60, y: 245, w: 555, h: 85, dir: "h", lanes: 1, alley: true, label: "開聯後巷" },
        { x: 940, y: 340, w: 600, h: 85, dir: "h", lanes: 1, alley: true, label: "巧明里" },
      ],
      terrains: [],
      buildings: [
        { id: "kt_10_telecom", name: "電訊數碼大樓 Telecom Digital", x: 60, y: 55, w: 260, h: 190, sealed: true, signColor: "#6c9a9e" },
        { id: "kt_10_southasia", name: "南益商業大廈 South Asia Bldg", x: 365, y: 55, w: 250, h: 190, sealed: true, signColor: "#8a817c" },
        { id: "kt_10_hoiluen", name: "開聯工業中心 Hoi Luen Ind. Ctr", x: 60, y: 330, w: 555, h: 285, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "tile", doorSide: "S", altDoor: "E" },
        { id: "kt_10_futura", name: "富利廣場 Futura Plaza", x: 940, y: 55, w: 600, h: 285, kind: "commercial", pool: "toystore", signColor: "#b56576", floor: "wood", doorSide: "S", altDoor: "W" },
        { id: "kt_10_futura_annex", name: "巧明街工廈側座", x: 940, y: 425, w: 600, h: 190, sealed: true, signColor: "#7a7267" },
        { id: "kt_10_pangkwong", name: "鵬光大廈 Pang Kwong Bldg", x: 60, y: 990, w: 550, h: 210, sealed: true, signColor: "#8a817c" },
        { id: "kt_10_yard", name: "鴻圖道廢棄起卸場", x: 60, y: 1285, w: 550, h: 255, kind: "ruins", pool: "ruins", signColor: "#8a817c", floor: "asphalt", doorSide: "N" },
        { id: "kt_10_apec", name: "創貿廣場 Apec Plaza", x: 945, y: 990, w: 595, h: 315, kind: "commercial", pool: "supermarket", signColor: "#6b9e62", floor: "tile", doorSide: "N", altDoor: "W" },
        { id: "kt_10_substation", name: "創貿後巷配電站", x: 945, y: 1390, w: 595, h: 150, sealed: true, signColor: "#6c757d" },
      ],
      extraObstacles: [
        { id: "al_dump_10_1", kind: "sandbag", x: 260, y: 272, w: 64, h: 28, blocksBullets: false },
        { id: "al_dump_10_2", kind: "sandbag", x: 1180, y: 368, w: 68, h: 28, blocksBullets: false },
      ],
      alleyLoot: [
        { id: "al_10_1", x: 155, y: 286, pool: "ruins", buildingName: "電訊數碼後巷" },
        { id: "al_10_2", x: 1360, y: 382, pool: "toystore", buildingName: "富利廣場冷巷" },
        { id: "al_10_3", x: 310, y: 1242, pool: "furniture", buildingName: "鵬光大廈冷巷" },
        { id: "al_10_4", x: 1260, y: 1348, pool: "ruins", buildingName: "創貿廣場後巷" },
      ],
      roadSpots: [
        { x: 220, y: 690, horiz: true },
        { x: 430, y: 865, horiz: true },
        { x: 1120, y: 690, horiz: true },
        { x: 1340, y: 870, horiz: true },
        { x: 685, y: 220, horiz: false },
        { x: 825, y: 1170, horiz: false },
      ],
    },

    "2,0": {
      roads: [
        { x: 585, y: 50, w: 430, h: 1550, dir: "v", lanes: 4, label: "開源道 HOI YUEN RD" },
        { x: 0, y: 630, w: 1600, h: 340, dir: "h", lanes: 2, label: "巧明街東 HOW MING ST" },
      ],
      terrains: [],
      buildings: [
        { id: "kt_20_yipfat1", name: "業發工業大廈1座 Yip Fat Blk 1", x: 60, y: 60, w: 500, h: 320, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "tile", doorSide: "S", altDoor: "E" },
        { id: "kt_20_yipfat2", name: "業發工廈貨倉翼", x: 60, y: 465, w: 500, h: 145, sealed: true, signColor: "#7a7267" },
        { id: "kt_20_sushiro", name: "壽司郎 (源成中心 Sushiro)", x: 1040, y: 60, w: 500, h: 335, kind: "restaurant", pool: "supermarket", signColor: "#e63946", floor: "wood", doorSide: "S", altDoor: "W" },
        { id: "kt_20_yensheng_twr", name: "源成中心寫字樓大堂", x: 1040, y: 480, w: 500, h: 130, sealed: true, signColor: "#6c9a9e" },
        { id: "kt_20_police_post", name: "★ 開源道臨時軍警補給站", x: 60, y: 995, w: 500, h: 285, kind: "armory", pool: "gunshop", isRare: true, signColor: "#e63946", floor: "tile", doorSide: "N", altDoor: "E" },
        { id: "kt_20_oldmill", name: "開源道舊紡織廠", x: 60, y: 1365, w: 500, h: 175, sealed: true, signColor: "#7a7267" },
        { id: "kt_20_camel", name: "駱駝漆商場翼 Camel Paint", x: 1040, y: 995, w: 500, h: 320, kind: "commercial", pool: "toystore", signColor: "#d4a373", floor: "tile", doorSide: "N", altDoor: "W" },
        { id: "kt_20_camel_rear", name: "開源道冷巷凍肉倉", x: 1040, y: 1400, w: 500, h: 140, sealed: true, signColor: "#6c757d" },
      ],
      extraObstacles: [
        // Double-decker KMB buses stranded along Hoi Yuen Road!
        { id: "bus_20_1", kind: "kmb_bus", x: 635, y: 190, w: 58, h: 146, blocksBullets: false },
        { id: "bus_20_2", kind: "kmb_bus", x: 895, y: 400, w: 58, h: 146, blocksBullets: false },
        { id: "bus_20_3", kind: "kmb_bus", x: 645, y: 1150, w: 58, h: 146, blocksBullets: false },
      ],
      alleyLoot: [
        { id: "al_20_1", x: 280, y: 422, pool: "furniture", buildingName: "業發工廈冷巷" },
        { id: "al_20_2", x: 1290, y: 438, pool: "supermarket", buildingName: "源成中心後巷" },
        { id: "al_20_3", x: 290, y: 1322, pool: "ruins", buildingName: "舊紡織廠冷巷" },
        { id: "al_20_4", x: 1280, y: 1358, pool: "supermarket", buildingName: "駱駝漆後巷" },
      ],
      roadSpots: [
        { x: 210, y: 690, horiz: true },
        { x: 1180, y: 865, horiz: true },
        { x: 890, y: 1340, horiz: false },
        { x: 765, y: 785, horiz: false },
      ],
    },

    "3,0": {
      roads: [
        { x: 50, y: 55, w: 1500, h: 315, dir: "h", lanes: 4, label: "觀塘道高架橋 KWUN TONG RD" },
        { x: 0, y: 630, w: 1545, h: 340, dir: "h", lanes: 4, label: "觀塘站迴旋處 MTR PLAZA" },
        { x: 615, y: 370, w: 370, h: 1230, dir: "v", lanes: 4, label: "開源道北／成業街口" },
      ],
      terrains: [
        { type: "viaduct", x: 40, y: 45, w: 1520, h: 325, label: "觀塘港鐵高架橋 KWUN TONG MTR VIADUCT" },
      ],
      buildings: [
        { id: "kt_30_mtr", name: "★ 觀塘港鐵站大堂 (警務軍火庫)", x: 75, y: 75, w: 825, h: 275, kind: "armory", pool: "gunshop", isRare: true, signColor: "#e63946", floor: "tile", doorSide: "S", altDoor: "E" },
        { id: "kt_30_kohikona", name: "觀塘站 D出口天橋樓 & Kohikona", x: 1000, y: 75, w: 535, h: 265, sealed: true, signColor: "#9eb3c2" },
        { id: "kt_30_cafe", name: "翹楚冰室 Kwun Tong Diner", x: 70, y: 390, w: 520, h: 220, kind: "restaurant", pool: "supermarket", signColor: "#e76f51", floor: "wood", doorSide: "S", altDoor: "E" },
        { id: "kt_30_bus_ruin", name: "觀塘站巴士總站廢墟", x: 1010, y: 390, w: 525, h: 220, kind: "ruins", pool: "ruins", signColor: "#8a817c", floor: "asphalt", doorSide: "S" },
        { id: "kt_30_ktic1", name: "官塘工業中心1期 [封閘]", x: 70, y: 995, w: 520, h: 540, sealed: true, signColor: "#7a7267" },
        { id: "kt_30_ktic2", name: "官塘工業中心2期 KT Ind. Ctr P2", x: 1010, y: 995, w: 525, h: 540, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "tile", doorSide: "N", altDoor: "W" },
      ],
      extraObstacles: [
        // Heavy MTR elevated viaduct concrete pillars & burned double-decker buses
        { id: "mtr_pil_1", kind: "pillar", x: 932, y: 120, w: 36, h: 36, blocksBullets: true },
        { id: "mtr_pil_2", kind: "pillar", x: 932, y: 270, w: 36, h: 36, blocksBullets: true },
        { id: "bus_30_1", kind: "kmb_bus", x: 260, y: 685, w: 146, h: 58, blocksBullets: false },
        { id: "bus_30_2", kind: "kmb_bus", x: 1120, y: 855, w: 146, h: 58, blocksBullets: false },
        { id: "mtr_sb_1", kind: "sandbag", x: 720, y: 660, w: 90, h: 28, blocksBullets: false },
        { id: "mtr_sb_2", kind: "sandbag", x: 790, y: 910, w: 90, h: 28, blocksBullets: false },
      ],
      alleyLoot: [
        { id: "al_30_1", x: 950, y: 195, pool: "gunshop", buildingName: "觀塘站B2出口警崗箱" },
        { id: "al_30_2", x: 540, y: 980, pool: "ruins", buildingName: "官塘工中1期卸貨台" },
        { id: "al_30_3", x: 780, y: 785, pool: "pharmacy", buildingName: "迴旋處救護車殘骸" },
      ],
      roadSpots: [
        { x: 480, y: 860, horiz: true },
        { x: 675, y: 500, horiz: false },
        { x: 875, y: 1190, horiz: false },
        { x: 685, y: 1380, horiz: false },
      ],
    },

    "0,1": {
      roads: [
        { x: 585, y: 0, w: 430, h: 1545, dir: "v", lanes: 4, label: "偉業街 WAI YIP ST" },
        { x: 55, y: 635, w: 1545, h: 330, dir: "h", lanes: 2, label: "基業街 KEI YIP ST" },
      ],
      terrains: [],
      buildings: [
        { id: "kt_01_siufu", name: "兆富工廈 (巨貓森林貓Cafe)", x: 60, y: 60, w: 500, h: 310, kind: "restaurant", pool: "supermarket", signColor: "#4cc9f0", floor: "wood", doorSide: "S", altDoor: "E" },
        { id: "kt_01_hki", name: "香江國際工商大廈 HKI Bldg", x: 60, y: 455, w: 500, h: 160, sealed: true, signColor: "#7a7267" },
        { id: "kt_01_hungmou", name: "鴻懋工業大廈 Hung Mou Ind.", x: 1040, y: 60, w: 500, h: 555, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "tile", doorSide: "S", altDoor: "W" },
        { id: "kt_01_harbour", name: "One Harbour Square 海濱商廈", x: 60, y: 995, w: 500, h: 315, kind: "commercial", pool: "toystore", signColor: "#9eb3c2", floor: "tile", doorSide: "N", altDoor: "E" },
        { id: "kt_01_pier_wh", name: "海濱基業貨倉", x: 60, y: 1395, w: 500, h: 145, sealed: true, signColor: "#6c757d" },
        { id: "kt_01_maitak", name: "麥德工業大廈 Mai Tak Ind.", x: 1040, y: 995, w: 500, h: 265, sealed: true, signColor: "#8a817c" },
        { id: "kt_01_scrapyard", name: "偉業街廢車場遺址", x: 1040, y: 1345, w: 500, h: 195, kind: "ruins", pool: "ruins", signColor: "#8a817c", floor: "asphalt", doorSide: "N" },
      ],
      extraObstacles: [
        { id: "wy_med_1", kind: "sandbag", x: 786, y: 210, w: 28, h: 110, blocksBullets: false },
        { id: "wy_med_2", kind: "sandbag", x: 786, y: 1120, w: 28, h: 110, blocksBullets: false },
        { id: "bus_01_1", kind: "kmb_bus", x: 640, y: 380, w: 58, h: 146, blocksBullets: false },
      ],
      alleyLoot: [
        { id: "al_01_1", x: 285, y: 412, pool: "supermarket", buildingName: "兆富工廈後巷" },
        { id: "al_01_2", x: 285, y: 1352, pool: "toystore", buildingName: "海濱商廈冷巷" },
        { id: "al_01_3", x: 1290, y: 1302, pool: "furniture", buildingName: "麥德工廈冷巷" },
      ],
      roadSpots: [
        { x: 895, y: 220, horiz: false },
        { x: 655, y: 1240, horiz: false },
        { x: 895, y: 1390, horiz: false },
        { x: 230, y: 695, horiz: true },
        { x: 1220, y: 860, horiz: true },
      ],
    },

    "2,1": {
      roads: [
        { x: 635, y: 0, w: 330, h: 1545, dir: "v", lanes: 2, label: "興業街 HING YIP ST" },
        { x: 0, y: 635, w: 1600, h: 330, dir: "h", lanes: 2, label: "敬業街 KING YIP ST" },
      ],
      terrains: [],
      buildings: [
        { id: "kt_21_healthy", name: "盈康醫療復康專門店 Healthy Living", x: 60, y: 60, w: 545, h: 315, kind: "medical", pool: "pharmacy", signColor: "#2ec4b6", floor: "tile", doorSide: "S", altDoor: "E" },
        { id: "kt_21_hoiyuen_s", name: "開源道南工廈座", x: 60, y: 460, w: 545, h: 150, sealed: true, signColor: "#7a7267" },
        { id: "kt_21_boardgame", name: "屋棋人桌遊店 Board Game Family", x: 995, y: 60, w: 545, h: 315, kind: "commercial", pool: "toystore", signColor: "#f4a261", floor: "wood", doorSide: "S", altDoor: "W" },
        { id: "kt_21_poyip", name: "寶業大廈 Po Yip Bldg", x: 995, y: 460, w: 545, h: 150, sealed: true, signColor: "#8a817c" },
        { id: "kt_21_union", name: "聯合興業工業大廈 Union Hing Yip", x: 60, y: 995, w: 545, h: 540, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "tile", doorSide: "N", altDoor: "E" },
        { id: "kt_21_hingyip", name: "興業中心 Hing Yip Ctr", x: 995, y: 995, w: 545, h: 260, sealed: true, signColor: "#7f8c8d" },
        { id: "kt_21_lorry_ruin", name: "敬業里貨櫃車廢墟", x: 995, y: 1340, w: 545, h: 200, kind: "ruins", pool: "ruins", signColor: "#8a817c", floor: "asphalt", doorSide: "N" },
      ],
      extraObstacles: [
        { id: "al_dump_21_1", kind: "sandbag", x: 430, y: 405, w: 68, h: 26, blocksBullets: false },
        { id: "al_dump_21_2", kind: "sandbag", x: 1120, y: 405, w: 68, h: 26, blocksBullets: false },
      ],
      alleyLoot: [
        { id: "al_21_1", x: 220, y: 418, pool: "pharmacy", buildingName: "盈康醫療店後巷" },
        { id: "al_21_2", x: 1340, y: 418, pool: "toystore", buildingName: "寶業大廈冷巷" },
        { id: "al_21_3", x: 1260, y: 1298, pool: "furniture", buildingName: "興業中心冷巷" },
      ],
      roadSpots: [
        { x: 685, y: 210, horiz: false },
        { x: 860, y: 430, horiz: false },
        { x: 690, y: 1220, horiz: false },
        { x: 220, y: 695, horiz: true },
        { x: 1190, y: 865, horiz: true },
      ],
    },

    "3,1": {
      roads: [
        { x: 635, y: 0, w: 330, h: 1055, dir: "v", lanes: 2, label: "成業街 SHING YIP ST" },
        { x: 0, y: 635, w: 1545, h: 330, dir: "h", lanes: 2, label: "敬業街東 KING YIP ST" },
      ],
      terrains: [
        {
          type: "canal",
          x: 30,
          y: 1055,
          w: 1540,
          h: 130,
          bridges: [
            { x: 410, w: 170, label: "成業橋" },
            { x: 1020, w: 170, label: "翠屏行人橋" },
          ],
          label: "翠屏河明渠 TSUI PING RIVER",
        },
        { type: "park", x: 60, y: 1200, w: 1480, h: 345, label: "翠屏河花園 TSUI PING RIVER GARDEN" },
      ],
      buildings: [
        { id: "kt_31_autumn", name: "秋意餐廳 Autumn Feeling", x: 60, y: 60, w: 545, h: 250, kind: "restaurant", pool: "supermarket", signColor: "#e76f51", floor: "wood", doorSide: "S", altDoor: "E" },
        { id: "kt_31_winful", name: "華富工貿中心 Winful Ctr", x: 60, y: 395, w: 545, h: 220, kind: "industrial", pool: "furniture", signColor: "#c99b42", floor: "tile", doorSide: "S", altDoor: "E" },
        { id: "kt_31_sunbeam", name: "日昇中心 Sunbeam Ctr", x: 995, y: 60, w: 545, h: 315, kind: "industrial", pool: "furniture", signColor: "#9eb3c2", floor: "tile", doorSide: "S", altDoor: "W" },
        { id: "kt_31_levertech", name: "利華科技中心 Levertech Ctr", x: 995, y: 460, w: 545, h: 155, sealed: true, signColor: "#7f8c8d" },
        { id: "kt_31_mil_bunker", name: "★ 翠屏河軍方防疫封鎖哨站", x: 615, y: 1255, w: 370, h: 270, kind: "armory", pool: "gunshop", isRare: true, signColor: "#e63946", floor: "tile", doorSide: "N", altDoor: "W" },
      ],
      extraObstacles: [
        // Impassable Tsui Ping River Canal Water Segments (bullets fly across, zombies/players must cross the 2 bridges!)
        { id: "canal_w1", kind: "canal_water", x: 30, y: 1055, w: 380, h: 130, blocksBullets: false },
        { id: "canal_w2", kind: "canal_water", x: 580, y: 1055, w: 440, h: 130, blocksBullets: false },
        { id: "canal_w3", kind: "canal_water", x: 1190, y: 1055, w: 380, h: 130, blocksBullets: false },
        { id: "br_sb_1", kind: "sandbag", x: 455, y: 1015, w: 80, h: 26, blocksBullets: false },
        { id: "br_sb_2", kind: "sandbag", x: 1065, y: 1205, w: 80, h: 26, blocksBullets: false },
      ],
      alleyLoot: [
        { id: "al_31_1", x: 280, y: 352, pool: "supermarket", buildingName: "華富工貿冷巷" },
        { id: "al_31_2", x: 1280, y: 418, pool: "furniture", buildingName: "利華科技冷巷" },
        { id: "al_31_3", x: 230, y: 1365, pool: "pharmacy", buildingName: "翠屏河花園涼亭" },
        { id: "al_31_4", x: 1330, y: 1365, pool: "ruins", buildingName: "翠屏河畔物資箱" },
      ],
      roadSpots: [
        { x: 690, y: 240, horiz: false },
        { x: 860, y: 470, horiz: false },
        { x: 220, y: 695, horiz: true },
        { x: 1170, y: 865, horiz: true },
      ],
    },
  },

  generateZone(gx, gy, customSeed = null) {
    const W = window.DF_DATA.WORLD_SIZE;
    if (window.DF_DATA.isOutpostCoord(gx, gy)) {
      return this.generateOutpost(W);
    }

    const sSeed = (customSeed !== null ? customSeed : this.sessionSeed) >>> 0;
    const seed = ((gx * 73856093) ^ (gy * 19349663) ^ sSeed) >>> 0;
    const rand = this.createLCG(seed);
    const secretArmoryId = this.getSecretArmoryBuildingId(sSeed);

    const bp = this.SECTOR_BLUEPRINTS[`${gx},${gy}`] || this.SECTOR_BLUEPRINTS["1,0"];

    const buildings = [];
    const walls = [];
    const obstacles = [];
    const barrels = [];
    const lootSpots = [];
    const floorPickups = [];
    const roomDecor = [];
    const goreMassacres = [];

    const wallT = 22;
    const doorW = 92;

    bp.buildings.forEach((bSpec, idx) => {
      const bx = bSpec.x;
      const by = bSpec.y;
      const bw = bSpec.w;
      const bh = bSpec.h;

      // 1. Sealed Streetscape Building (Solid Exterior Block + Roller Shutters + Signboard)
      if (bSpec.sealed) {
        const seg = { x: Math.round(bx), y: Math.round(by), w: Math.round(bw), h: Math.round(bh), blocksBullets: true, isSealedBlock: true };
        walls.push(seg);
        buildings.push({
          id: bSpec.id,
          x: bx,
          y: by,
          w: bw,
          h: bh,
          type: "sealed",
          name: `${bSpec.name} [封閘]`,
          signColor: bSpec.signColor || "#7a7267",
          isSealed: true,
          doorSide: by < 800 ? "S" : "N",
          segments: [seg],
        });
        return;
      }

      // Check if this industrial building rolled the session's Secret Black-Market Armory!
      const isSecretArmory = bSpec.id === secretArmoryId;
      const kind = isSecretArmory ? "armory" : bSpec.kind;
      const pool = isSecretArmory ? "gunshop" : bSpec.pool;
      const bName = isSecretArmory ? `★ ${bSpec.name} [秘密軍火倉]` : bSpec.name;
      const signColor = isSecretArmory ? "#e63946" : (bSpec.signColor || "#c99b42");
      const isRare = Boolean(bSpec.isRare || isSecretArmory);

      // 2. Open-Air Collapsed Urban Lot / Scrapyard / Terminus Ruins
      if (kind === "ruins") {
        const rObj = {
          id: bSpec.id,
          x: bx,
          y: by,
          w: bw,
          h: bh,
          type: "ruins",
          name: bName,
          signColor,
          lootPool: "ruins",
          floor: "asphalt",
          isRuins: true,
          doorSide: bSpec.doorSide || "N",
          segments: [],
        };
        const addRuinWall = (wx, wy, ww, wh) => {
          if (ww <= 2 || wh <= 2) return;
          const seg = { x: Math.round(wx), y: Math.round(wy), w: Math.round(ww), h: Math.round(wh), blocksBullets: true };
          walls.push(seg);
          rObj.segments.push(seg);
        };
        addRuinWall(bx + 16, by + 16, Math.min(130, Math.floor(bw * 0.36)), wallT);
        addRuinWall(bx + 16, by + 38, wallT, Math.min(110, Math.floor(bh * 0.35)));
        addRuinWall(bx + bw - Math.min(140, Math.floor(bw * 0.38)) - 16, by + bh - 38, Math.min(140, Math.floor(bw * 0.38)), wallT);

        const vehW = Math.min(88, bw - 80);
        obstacles.push(
          { id: `ruin_veh_${idx}`, kind: "burned_sedan", x: bx + Math.floor(bw * 0.35), y: by + Math.floor(bh * 0.42), w: vehW, h: 44, blocksBullets: false },
          { id: `ruin_sb1_${idx}`, kind: "sandbag", x: bx + 44, y: by + bh - 76, w: 68, h: 26, blocksBullets: false }
        );

        buildings.push(rObj);
        goreMassacres.push({ x: bx + bw * 0.5, y: by + bh * 0.5, radius: 95, density: 135 });

        const ruinAnchors = [
          [bx + bw - 48, by + 54],
          [bx + bw - 48, by + Math.floor(bh * 0.64)],
        ];
        for (let s = 0; s < 2; s++) {
          const base = ruinAnchors[s];
          const lx = Math.round((base[0] + (rand() - 0.5) * 12) * 10) / 10;
          const ly = Math.round((base[1] + (rand() - 0.5) * 12) * 10) / 10;
          lootSpots.push({
            id: `loot_${gx}_${gy}_${idx}_${s}`,
            x: lx,
            y: ly,
            pool: "ruins",
            buildingName: bName,
          });
        }
        floorPickups.push({
          id: `pk_ammo_${gx}_${gy}_${idx}`,
          kind: "ammo",
          label: "Ammunition",
          x: bx + Math.round(bw * 0.65),
          y: by + Math.round(bh * 0.32),
        });
        return;
      }

      // 3. Enterable Kwun Tong Landmark Building (Industrial / Restaurant / Medical / Commercial / MTR Armory)
      const doorSide = bSpec.doorSide || "S";
      const altDoor = bSpec.altDoor || "E";

      const bObj = {
        id: bSpec.id,
        x: bx,
        y: by,
        w: bw,
        h: bh,
        type: kind,
        name: bName,
        signColor,
        isRare,
        lootPool: pool,
        floor: bSpec.floor || "tile",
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

      // Outer Perimeter with Main Street Door & Back-Alley Fire Exit Door
      if (doorSide === "N" || altDoor === "N") {
        const mid = bx + Math.floor(bw * 0.5);
        addWall(bx, by, mid - doorW / 2 - bx, wallT);
        addWall(mid + doorW / 2, by, bx + bw - (mid + doorW / 2), wallT);
      } else {
        addWall(bx, by, bw, wallT);
      }

      if (doorSide === "S" || altDoor === "S") {
        const mid = bx + Math.floor(bw * 0.5);
        addWall(bx, by + bh - wallT, mid - doorW / 2 - bx, wallT);
        addWall(mid + doorW / 2, by + bh - wallT, bx + bw - (mid + doorW / 2), wallT);
      } else {
        addWall(bx, by + bh - wallT, bw, wallT);
      }

      if (doorSide === "W" || altDoor === "W") {
        const mid = by + Math.floor(bh * 0.55);
        addWall(bx, by, wallT, mid - doorW / 2 - by);
        addWall(bx, mid + doorW / 2, wallT, by + bh - (mid + doorW / 2));
      } else {
        addWall(bx, by, wallT, bh);
      }

      if (doorSide === "E" || altDoor === "E") {
        const mid = by + Math.floor(bh * 0.55);
        addWall(bx + bw - wallT, by, wallT, mid - doorW / 2 - by);
        addWall(bx + bw - wallT, mid + doorW / 2, wallT, by + bh - (mid + doorW / 2));
      } else {
        addWall(bx + bw - wallT, by, wallT, bh);
      }

      // Optional Backroom Partition for tall buildings (bh >= 305) when no N/S conflict
      let mainTop = by + wallT + 20;
      let mainBot = by + bh - wallT - 20;
      if (bh >= 305 && doorSide !== "E" && doorSide !== "W") {
        const backDepth = Math.floor(bh * 0.3);
        const backY = doorSide === "S" ? by + backDepth : by + bh - backDepth;
        const backDoorX = bx + Math.floor(bw * 0.66);
        if (doorSide === "S" && altDoor !== "N") {
          addWall(bx + wallT, backY - 9, backDoorX - 42 - (bx + wallT), 18);
          addWall(backDoorX + 42, backY - 9, bx + bw - wallT - (backDoorX + 42), 18);
          bObj.bathroomRect = { x: bx + wallT, y: by + wallT, w: bw - wallT * 2, h: backDepth - wallT };
          mainTop = backY + 18;
          obstacles.push(
            { id: `br_snk_${idx}`, kind: "sink", x: bx + 48, y: by + 30, w: 46, h: 34, blocksBullets: false },
            { id: `br_tlt_${idx}`, kind: "toilet", x: bx + bw - 88, y: by + 30, w: 40, h: 36, blocksBullets: false }
          );
        } else if (doorSide === "N" && altDoor !== "S") {
          addWall(bx + wallT, backY - 9, backDoorX - 42 - (bx + wallT), 18);
          addWall(backDoorX + 42, backY - 9, bx + bw - wallT - (backDoorX + 42), 18);
          bObj.bathroomRect = { x: bx + wallT, y: backY, w: bw - wallT * 2, h: by + bh - wallT - backY };
          mainBot = backY - 18;
          obstacles.push(
            { id: `br_snk_${idx}`, kind: "sink", x: bx + 48, y: by + bh - 64, w: 46, h: 34, blocksBullets: false },
            { id: `br_tlt_${idx}`, kind: "toilet", x: bx + bw - 88, y: by + bh - 64, w: 40, h: 36, blocksBullets: false }
          );
        }
      }

      const hallH = mainBot - mainTop;
      const leftX = bx + 54;
      const rightX = bx + bw - 176;

      if (kind === "armory") {
        // MTR Police Armory / Military Checkpoint
        obstacles.push(
          { id: `ar_rk1_${idx}`, kind: "gunRack", x: leftX, y: mainTop + 14, w: 120, h: 32, blocksBullets: true },
          { id: `ar_rk2_${idx}`, kind: "gunRack", x: rightX, y: mainTop + 14, w: 120, h: 32, blocksBullets: true },
          { id: `ar_cnt_${idx}`, kind: "counter", x: bx + Math.floor(bw * 0.34), y: mainTop + Math.floor(hallH * 0.56), w: 126, h: 34, blocksBullets: false }
        );
        if (bw >= 650) {
          // Kwun Tong MTR Ticket Concourse Turnstile Gates!
          obstacles.push(
            { id: `mtr_gate1_${idx}`, kind: "sandbag", x: bx + 230, y: mainTop + Math.floor(hallH * 0.52), w: 72, h: 24, blocksBullets: false },
            { id: `mtr_gate2_${idx}`, kind: "sandbag", x: bx + 520, y: mainTop + Math.floor(hallH * 0.52), w: 72, h: 24, blocksBullets: false }
          );
        }
      } else if (kind === "medical") {
        // Healthy Living Medical & Rehab Store
        obstacles.push(
          { id: `md_gr_${idx}`, kind: "gurney", x: leftX, y: mainTop + 18, w: 114, h: 46, blocksBullets: false },
          { id: `md_sh_${idx}`, kind: "shelf", x: rightX, y: mainTop + 18, w: 122, h: 30, blocksBullets: true },
          { id: `md_cnt_${idx}`, kind: "counter", x: rightX - 10, y: mainBot - 48, w: 120, h: 32, blocksBullets: false }
        );
      } else if (kind === "restaurant") {
        // Sushiro / Flames / Cha Chaan Teng / Gentle Giant Cat Cafe / Autumn Feeling
        roomDecor.push({ type: "rugCircle", x: bx + Math.floor(bw * 0.42), y: mainTop + 18 });
        obstacles.push(
          { id: `rs_tb1_${idx}`, kind: "diningTable", x: leftX + 8, y: mainTop + 16, w: 68, h: Math.min(112, hallH - 36), blocksBullets: false },
          { id: `rs_ch1_${idx}`, kind: "chair", x: leftX + 82, y: mainTop + 30, w: 26, h: 26, rot: 3.0, blocksBullets: false },
          { id: `rs_cnt_${idx}`, kind: "counter", x: rightX - 6, y: mainTop + 18, w: 122, h: 34, blocksBullets: false }
        );
      } else if (kind === "commercial") {
        // Board Game Family / Futura Plaza / Apec Plaza / One Harbour Square / Spectrum Tower
        roomDecor.push({ type: "rugRect", x: leftX + 18, y: mainTop + 16 });
        obstacles.push(
          { id: `cm_d1_${idx}`, kind: "toyDisplay", x: leftX, y: mainTop + 18, w: 106, h: 38, blocksBullets: false },
          { id: `cm_d2_${idx}`, kind: "toyDisplay", x: rightX + 10, y: mainTop + 18, w: 106, h: 38, blocksBullets: false }
        );
        if (hallH >= 150) {
          obstacles.push({ id: `cm_cnt_${idx}`, kind: "counter", x: rightX, y: mainBot - 48, w: 118, h: 32, blocksBullets: false });
        }
      } else {
        // Kwun Tong Industrial Factory Floor (Hoi Luen, Yip Fat, KTIC Phase 2, Hung Mou, Wah Hung, Union, Sunbeam, Winful)
        obstacles.push(
          { id: `in_sh1_${idx}`, kind: "shelf", x: leftX, y: mainTop + 16, w: 124, h: 30, blocksBullets: true },
          { id: `in_dr1_${idx}`, kind: "dresser", x: rightX, y: mainTop + 16, w: 122, h: 36, blocksBullets: true }
        );
        if (hallH >= 170) {
          obstacles.push({ id: `in_cnt_${idx}`, kind: "counter", x: leftX, y: mainBot - 52, w: 118, h: 32, blocksBullets: false });
        }
      }

      buildings.push(bObj);
      goreMassacres.push({ x: bx + bw * 0.5, y: mainTop + hallH * 0.5, radius: 95, density: 140 });

      // Deterministic Unobstructed Interior Loot Spots (exact LCG match with server.py!)
      const spotCount = isRare ? 4 : 3;
      const anchorPts = [
        [bx + 44, mainBot - 22],
        [bx + bw - 44, mainBot - 22],
        [bx + Math.floor(bw * 0.5), mainTop + Math.floor(hallH * 0.45)],
        [bx + Math.floor(bw * 0.5), by + 44],
      ];
      for (let s = 0; s < spotCount; s++) {
        const base = anchorPts[s % anchorPts.length];
        const jx = (rand() - 0.5) * 24;
        const jy = (rand() - 0.5) * 18;
        const lx = Math.round(Math.max(bx + 36, Math.min(bx + bw - 36, base[0] + jx)) * 10) / 10;
        const ly = Math.round(Math.max(by + 36, Math.min(by + bh - 36, base[1] + jy)) * 10) / 10;
        lootSpots.push({
          id: `loot_${gx}_${gy}_${idx}_${s}`,
          x: lx,
          y: ly,
          pool,
          buildingName: bName,
        });
      }

      floorPickups.push({
        id: `pk_${kind === "medical" || idx % 2 === 0 ? "hp" : "ammo"}_${gx}_${gy}_${idx}`,
        kind: kind === "medical" || idx % 2 === 0 ? "health" : "ammo",
        label: kind === "medical" || idx % 2 === 0 ? "Health" : "Ammunition",
        x: bx + Math.round(bw * 0.5),
        y: Math.round(mainTop + hallH * 0.72),
      });
    });

    // 4. Sector-Specific Outdoor Obstacles (Canal Water, MTR Pillars, KMB Buses, Park Benches, Alley Barricades)
    (bp.extraObstacles || []).forEach((eo) => {
      if (eo.blocksBullets) {
        walls.push({ x: Math.round(eo.x), y: Math.round(eo.y), w: Math.round(eo.w), h: Math.round(eo.h), blocksBullets: true, kind: eo.kind });
      } else {
        obstacles.push({
          id: eo.id,
          kind: eo.kind,
          x: Math.round(eo.x),
          y: Math.round(eo.y),
          w: Math.round(eo.w),
          h: Math.round(eo.h),
          blocksBullets: false,
        });
      }
    });

    // 5. Exterior / Back-Alley / Park Loot Spots (around sealed streetscape buildings!)
    (bp.alleyLoot || []).forEach((al) => {
      lootSpots.push({
        id: al.id,
        x: al.x,
        y: al.y,
        pool: al.pool,
        buildingName: al.buildingName,
      });
    });

    // 6. Deterministic Road Vehicles, Barricades & Explosive Red Barrels
    const pRand = this.createLCG((seed ^ 0x55aa7711) >>> 0);
    (bp.roadSpots || []).forEach((sp, i) => {
      const r = pRand();
      if (r < 0.58) {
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
      } else if (r < 0.84) {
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

      if (pRand() < 0.55) {
        barrels.push({
          id: `brl_${gx}_${gy}_${i}`,
          x: sp.x + (sp.horiz ? 108 : 22),
          y: sp.y + (sp.horiz ? 20 : 108),
          r: 14,
          hp: 45,
          maxHp: 45,
          exploded: false,
        });
      }

      if (i % 2 === 0) {
        goreMassacres.push({ x: sp.x + 24, y: sp.y + 24, radius: 90, density: 115 });
      }
    });

    const streetLamps = [
      { x: 580, y: 610, flicker: false },
      { x: 1015, y: 610, flicker: true },
      { x: 580, y: 990, flicker: true },
      { x: 1015, y: 990, flicker: false },
      { x: 800, y: 800, flicker: true },
      { x: 300, y: 260, flicker: false, dimRoom: true },
      { x: 1280, y: 260, flicker: true, dimRoom: true },
      { x: 300, y: 1280, flicker: true, dimRoom: true },
      { x: 1280, y: 1280, flicker: false, dimRoom: true },
    ];

    return {
      gx,
      gy,
      key: `${gx},${gy}`,
      isOutpost: false,
      roads: bp.roads || [],
      terrains: bp.terrains || [],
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

  // ==========================================================================
  // [1,1] 📍 KOHO SURVIVOR SAFE HOLDOUT (75 Hung To Road, Kwun Tong)
  // Surrounded by authentic [1,1] streetscape: Westley Sq, Benson Twr, Kras Asia, Dorsett Hotel
  // Exits: North -> [1,0] 巧明街, West -> [0,1] 偉業街, East -> [2,1] 興業街
  // ==========================================================================
  generateOutpost(W) {
    const gx = window.DF_DATA.OUTPOST_X;
    const gy = window.DF_DATA.OUTPOST_Y;

    const roads = [
      { x: 635, y: 0, w: 330, h: 430, dir: "v", lanes: 2, label: "鴻圖道北上 HUNG TO RD" },
      { x: 0, y: 635, w: 420, h: 330, dir: "h", lanes: 2, label: "基業街往偉業街" },
      { x: 1180, y: 635, w: 420, h: 330, dir: "h", lanes: 2, label: "開源道南往興業街" },
    ];

    // KOHO Fortified Perimeter Walls (420..1180, 430..1170) with 3 Open Security Gates (N, W, E)
    const walls = [
      // North KOHO wall with North Gate (715..885)
      { x: 420, y: 430, w: 295, h: 24, blocksBullets: true },
      { x: 885, y: 430, w: 295, h: 24, blocksBullets: true },
      // South KOHO solid wall
      { x: 420, y: 1146, w: 760, h: 24, blocksBullets: true },
      // West KOHO wall with West Gate (715..885)
      { x: 420, y: 454, w: 24, h: 261, blocksBullets: true },
      { x: 420, y: 885, w: 24, h: 261, blocksBullets: true },
      // East KOHO wall with East Gate (715..885)
      { x: 1156, y: 454, w: 24, h: 261, blocksBullets: true },
      { x: 1156, y: 885, w: 24, h: 261, blocksBullets: true },
    ];

    // Surrounding [1,1] Sealed Kwun Tong Streetscape Landmarks around KOHO!
    const sealedSpecs = [
      { id: "kt_11_westley", name: "威利廣場 Westley Square [封閘]", x: 60, y: 60, w: 540, h: 320, signColor: "#8a817c", doorSide: "S" },
      { id: "kt_11_hoiyuen_corner", name: "開源道南商廈翼 [封閘]", x: 1000, y: 60, w: 540, h: 320, signColor: "#7f8c8d", doorSide: "S" },
      { id: "kt_11_benson", name: "明順大廈 Benson Tower [封閘]", x: 60, y: 1005, w: 315, h: 535, signColor: "#8a817c", doorSide: "N" },
      { id: "kt_11_kras", name: "嘉士亞洲工業大廈 Kras Asia [封閘]", x: 420, y: 1220, w: 520, h: 320, signColor: "#7a7267", doorSide: "N" },
      { id: "kt_11_dorsett", name: "香港觀塘帝盛酒店 Dorsett Hotel [封閘]", x: 995, y: 1005, w: 545, h: 535, signColor: "#b56576", doorSide: "N" },
    ];

    const buildings = [];
    sealedSpecs.forEach((sb) => {
      const seg = { x: sb.x, y: sb.y, w: sb.w, h: sb.h, blocksBullets: true, isSealedBlock: true };
      walls.push(seg);
      buildings.push({
        id: sb.id,
        x: sb.x,
        y: sb.y,
        w: sb.w,
        h: sb.h,
        type: "sealed",
        name: sb.name,
        signColor: sb.signColor,
        isSealed: true,
        doorSide: sb.doorSide,
        segments: [seg],
      });
    });

    const obstacles = [
      { id: "op_sb_n1", kind: "sandbag", x: 655, y: 472, w: 56, h: 24, blocksBullets: false },
      { id: "op_sb_n2", kind: "sandbag", x: 890, y: 472, w: 56, h: 24, blocksBullets: false },
      { id: "op_sb_w1", kind: "sandbag", x: 462, y: 665, w: 24, h: 54, blocksBullets: false },
      { id: "op_sb_e1", kind: "sandbag", x: 1114, y: 665, w: 24, h: 54, blocksBullets: false },
      { id: "op_tbl", kind: "diningTable", x: 762, y: 745, w: 76, h: 120, blocksBullets: false },
    ];

    const roomDecor = [
      { type: "rugCircle", x: 707, y: 713 },
      { type: "rugRect", x: 525, y: 540 },
    ];

    const stations = [
      { id: "market", x: 575, y: 585, label: "📈 KOHO 交易市場", tab: "market", color: "#c92a2a" },
      { id: "inventory", x: 800, y: 560, label: "🎒 安全倉庫 Storage", tab: "inventory", color: "#d4a373" },
      { id: "services", x: 1025, y: 585, label: "🏥 診所／護甲維修", tab: "services", color: "#a3b18a" },
      { id: "profile", x: 575, y: 1015, label: "⭐ 角色屬性升級", tab: "stats", color: "#cdb4db" },
      { id: "map", x: 1025, y: 1015, label: "🗺️ 觀塘街區地圖", tab: "map", color: "#4cc9f0" },
    ];

    const streetLamps = [
      { x: 580, y: 590, flicker: false, warm: true },
      { x: 800, y: 800, flicker: false, warm: true },
      { x: 1020, y: 590, flicker: false, warm: true },
      { x: 800, y: 440, flicker: false, warm: true },
      { x: 430, y: 800, flicker: false, warm: true },
      { x: 1170, y: 800, flicker: false, warm: true },
      { x: 800, y: 1030, flicker: false, warm: true },
    ];

    return {
      gx,
      gy,
      key: `${gx},${gy}`,
      isOutpost: true,
      outpostRect: { x: 420, y: 430, w: 760, h: 740, title: "📍 KOHO 安全總部 (鴻圖道 75 號)" },
      roads,
      terrains: [],
      buildings,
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
        { type: "fire_barrel", x: 700, y: 405 },
        { type: "fire_barrel", x: 900, y: 405 },
        { type: "fire_barrel", x: 395, y: 705 },
        { type: "fire_barrel", x: 1205, y: 705 },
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
      if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) {
        hitWall = true;
        const dL = x - w.x;
        const dR = w.x + w.w - x;
        const dT = y - w.y;
        const dB = w.y + w.h - y;
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) x = w.x - r;
        else if (m === dR) x = w.x + w.w + r;
        else if (m === dT) y = w.y - r;
        else y = w.y + w.h + r;
        continue;
      }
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
