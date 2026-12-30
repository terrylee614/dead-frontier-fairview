#!/usr/bin/env python3
"""
DEAD FRONTIER: FAIRVIEW HOLDOUT — Multiplayer Co-op & Marketplace Server
Zero-dependency Python 3 asyncio HTTP + RFC 6455 WebSocket + SQLite server.
"""

import asyncio
import base64
import hashlib
import json
import math
import mimetypes
import os
import random
import sqlite3
import struct
import sys
import time
import urllib.parse
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
DB_PATH = Path(os.environ.get("DB_PATH", str(BASE_DIR / "fairview.db")))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

WORLD_SIZE = 1600
MAX_GRID = 7  # 0..7 => 8x8 city blocks (64 zones); (0,0) is Nastya's Holdout Outpost


# ============================================================================
# Deterministic LCG & City Block Geometry (Bit-identical to public/js/world.js)
# ============================================================================
def create_lcg(seed: int):
    s = seed & 0xFFFFFFFF

    def rand() -> float:
        nonlocal s
        s = (1664525 * s + 1013904223) & 0xFFFFFFFF
        return s / 4294967296.0

    return rand


def roll_shop_def(roll: float):
    if roll < 0.24:
        return {"type": "supermarket", "name": "SAVEMART 超級市場", "lootPool": "supermarket"}
    elif roll < 0.44:
        return {"type": "furniture", "name": "FAIRVIEW 傢具鋪", "lootPool": "furniture"}
    elif roll < 0.62:
        return {"type": "toystore", "name": "WONDERLAND 玩具店", "lootPool": "toystore"}
    elif roll < 0.77:
        return {"type": "pharmacy", "name": "ST. MERCY 藥房診所", "lootPool": "pharmacy"}
    elif roll < 0.93:
        return {"type": "ruins", "name": "COLLAPSED 倒塌廢墟", "lootPool": "ruins"}
    else:
        return {"type": "gunshop", "name": "★ BULLSEYE 武器店 [稀有]", "lootPool": "gunshop"}


def js_round(val: float) -> int:
    return int(math.floor(val + 0.5))


def generate_zone_layout(gx: int, gy: int, session_seed: int = 0xDF2026):
    """Deterministic 4-lane main street & weighted shop layout shared bit-for-bit with world.js"""
    if gx == 0 and gy == 0:
        return {"isOutpost": True, "buildings": [], "walls": [], "lootSpots": []}

    s_seed = session_seed & 0xFFFFFFFF
    seed = ((gx * 73856093) ^ (gy * 19349663) ^ s_seed) & 0xFFFFFFFF
    rand = create_lcg(seed)

    quadrants = [
        {"qx": 0, "qy": 0, "bx": 60, "by": 60, "bw": 490, "bh": 490, "doorSide": "S"},
        {"qx": 1, "qy": 0, "bx": 1050, "by": 60, "bw": 490, "bh": 490, "doorSide": "S"},
        {"qx": 0, "qy": 1, "bx": 60, "by": 1050, "bw": 490, "bh": 490, "doorSide": "N"},
        {"qx": 1, "qy": 1, "bx": 1050, "by": 1050, "bw": 490, "bh": 490, "doorSide": "N"},
    ]

    buildings = []
    walls = []
    obstacles = []
    loot_spots = []
    wall_t = 22
    door_w = 96

    def add_wall(wx, wy, ww, wh):
        if ww <= 2 or wh <= 2:
            return
        walls.append({"x": js_round(wx), "y": js_round(wy), "w": js_round(ww), "h": js_round(wh)})

    for idx, q in enumerate(quadrants):
        shop_roll = rand()
        sinfo = roll_shop_def(shop_roll)
        bx = q["bx"]
        by = q["by"]
        bw = q["bw"]
        bh = q["bh"]
        door_side = q["doorSide"]
        alt_door = "E" if q["qx"] == 0 else "W"

        if sinfo["type"] == "ruins":
            buildings.append({
                "id": f"b_{gx}_{gy}_{idx}",
                "x": bx, "y": by, "w": bw, "h": bh,
                "type": "ruins", "name": sinfo["name"], "lootPool": "ruins",
            })
            add_wall(bx + 20, by + 20, 170, wall_t)
            add_wall(bx + 20, by + 42, wall_t, 150)
            add_wall(bx + bw - 190, by + bh - 42, 170, wall_t)
            obstacles.append({"x": bx + 180, "y": by + 170, "w": 88, "h": 44})
            obstacles.append({"x": bx + 130, "y": by + 310, "w": 72, "h": 28})
            obstacles.append({"x": bx + 310, "y": by + 140, "w": 28, "h": 72})
            for s_i in range(3):
                lx = bx + 70 + rand() * (bw - 140)
                ly = by + 70 + rand() * (bh - 140)
                loot_spots.append({
                    "id": f"loot_{gx}_{gy}_{idx}_{s_i}",
                    "x": round(lx, 1), "y": round(ly, 1),
                    "pool": "ruins", "buildingName": sinfo["name"],
                })
            continue

        buildings.append({
            "id": f"b_{gx}_{gy}_{idx}",
            "x": bx, "y": by, "w": bw, "h": bh,
            "type": sinfo["type"], "name": sinfo["name"], "lootPool": sinfo["lootPool"],
        })

        if door_side == "N":
            mid = bx + bw * 0.5
            add_wall(bx, by, mid - door_w / 2 - bx, wall_t)
            add_wall(mid + door_w / 2, by, bx + bw - (mid + door_w / 2), wall_t)
        else:
            add_wall(bx, by, bw, wall_t)

        if door_side == "S":
            mid = bx + bw * 0.5
            add_wall(bx, by + bh - wall_t, mid - door_w / 2 - bx, wall_t)
            add_wall(mid + door_w / 2, by + bh - wall_t, bx + bw - (mid + door_w / 2), wall_t)
        else:
            add_wall(bx, by + bh - wall_t, bw, wall_t)

        if alt_door == "W":
            mid = by + bh * 0.5
            add_wall(bx, by, wall_t, mid - door_w / 2 - by)
            add_wall(bx, mid + door_w / 2, wall_t, by + bh - (mid + door_w / 2))
        else:
            add_wall(bx, by, wall_t, bh)

        if alt_door == "E":
            mid = by + bh * 0.5
            add_wall(bx + bw - wall_t, by, wall_t, mid - door_w / 2 - by)
            add_wall(bx + bw - wall_t, mid + door_w / 2, wall_t, by + bh - (mid + door_w / 2))
        else:
            add_wall(bx + bw - wall_t, by, wall_t, bh)

        back_y = (by + 150) if door_side == "S" else (by + bh - 150)
        back_door_x = bx + int(bw * 0.68)
        add_wall(bx + wall_t, back_y - 9, back_door_x - 44 - (bx + wall_t), 18)
        add_wall(back_door_x + 44, back_y - 9, bx + bw - wall_t - (back_door_x + 44), 18)

        main_top = (back_y + 22) if door_side == "S" else (by + wall_t + 22)
        counter_y = (by + bh - 115) if door_side == "S" else (by + 82)

        stype = sinfo["type"]
        if stype == "supermarket":
            obstacles.extend([
                {"x": bx + 65, "y": main_top + 34, "w": 132, "h": 32},
                {"x": bx + 275, "y": main_top + 34, "w": 132, "h": 32},
                {"x": bx + 65, "y": main_top + 125, "w": 132, "h": 32},
                {"x": bx + 280, "y": counter_y, "w": 122, "h": 34},
            ])
        elif stype == "gunshop":
            obstacles.extend([
                {"x": bx + 180, "y": counter_y, "w": 130, "h": 36},
                {"x": bx + 55, "y": main_top + 28, "w": 124, "h": 34},
                {"x": bx + 305, "y": main_top + 28, "w": 124, "h": 34},
                {"x": bx + 70, "y": counter_y + 4, "w": 72, "h": 28},
            ])
        elif stype == "toystore":
            obstacles.extend([
                {"x": bx + 62, "y": main_top + 36, "w": 108, "h": 40},
                {"x": bx + 312, "y": main_top + 36, "w": 108, "h": 40},
                {"x": bx + 290, "y": counter_y, "w": 122, "h": 34},
            ])
        elif stype == "pharmacy":
            obstacles.extend([
                {"x": bx + 58, "y": main_top + 32, "w": 118, "h": 48},
                {"x": bx + 295, "y": main_top + 34, "w": 132, "h": 32},
                {"x": bx + 285, "y": counter_y, "w": 122, "h": 34},
            ])
        else:
            tbl_x = bx + 305
            tbl_y = main_top + 42
            obstacles.extend([
                {"x": bx + 38, "y": main_top + 18, "w": 108, "h": 146},
                {"x": tbl_x, "y": tbl_y, "w": 76, "h": 132},
                {"x": tbl_x - 36, "y": tbl_y + 24, "w": 28, "h": 28},
                {"x": tbl_x + 82, "y": tbl_y + 28, "w": 28, "h": 28},
                {"x": tbl_x + 80, "y": tbl_y + 88, "w": 28, "h": 28},
                {"x": bx + 52, "y": counter_y + 12, "w": 136, "h": 42},
            ])

        sink_y = (by + 34) if door_side == "S" else (by + bh - 68)
        obstacles.append({"x": bx + 56, "y": sink_y, "w": 48, "h": 36})
        obstacles.append({"x": bx + bw - 92, "y": sink_y, "w": 42, "h": 38})

        spot_count = 5 if stype == "gunshop" else (3 + int(rand() * 2))
        for s_i in range(spot_count):
            lx = bx + 55 + rand() * (bw - 110)
            ly = by + 55 + rand() * (bh - 110)
            loot_spots.append({
                "id": f"loot_{gx}_{gy}_{idx}_{s_i}",
                "x": round(lx, 1), "y": round(ly, 1),
                "pool": sinfo["lootPool"], "buildingName": sinfo["name"],
            })

    p_rand = create_lcg((seed ^ 0x55AA7711) & 0xFFFFFFFF)
    road_spots = [
        (645, 180, False), (895, 360, False), (650, 1160, False), (890, 1350, False),
        (180, 648, True), (370, 892, True), (1150, 648, True), (1350, 890, True),
    ]
    for sx, sy, horiz in road_spots:
        r = p_rand()
        if r < 0.60:
            _ = int(p_rand() * 3)
            obstacles.append({"x": sx, "y": sy, "w": 94 if horiz else 46, "h": 46 if horiz else 94})
        elif r < 0.85:
            obstacles.append({"x": sx, "y": sy, "w": 76 if horiz else 30, "h": 30 if horiz else 76})
        _ = p_rand()

    return {
        "isOutpost": False,
        "buildings": buildings,
        "walls": walls + obstacles,
        "lootSpots": loot_spots,
    }


def resolve_circle_walls(x: float, y: float, r: float, walls: list):
    for w in walls:
        cx = max(w["x"], min(x, w["x"] + w["w"]))
        cy = max(w["y"], min(y, w["y"] + w["h"]))
        dx = x - cx
        dy = y - cy
        d2 = dx * dx + dy * dy
        if d2 < r * r:
            d = math.sqrt(d2) if d2 > 0.0001 else 0.01
            overlap = r - d
            x += (dx / d) * overlap
            y += (dy / d) * overlap
    return max(24.0, min(WORLD_SIZE - 24.0, x)), max(24.0, min(WORLD_SIZE - 24.0, y))


# ============================================================================
# Zombie Archetypes & Loot Tables
# ============================================================================
ZOMBIE_TYPES = {
    "t_zombie": {
        "name": "普通 T病毒喪屍", "hp": 72, "speed": 56, "dmg": 11, "xp": 18, "radius": 16,
        "minTier": 1, "isBoss": False,
    },
    "crimson_head": {
        "name": "狂暴變異喪屍", "hp": 96, "speed": 152, "dmg": 16, "xp": 36, "radius": 16,
        "minTier": 1, "isBoss": False,
    },
    "c_zombie": {
        "name": "C病毒腐化噴酸屍", "hp": 115, "speed": 108, "dmg": 15, "xp": 48, "radius": 16,
        "minTier": 3, "isBoss": False, "spitsAcid": True,
    },
    "whopper": {
        "name": "Whopper 龐然巨屍", "hp": 420, "speed": 50, "dmg": 24, "xp": 88, "radius": 26,
        "minTier": 2, "isBoss": False,
    },
    "bloodshot": {
        "name": "Bloodshot 充血突變體", "hp": 140, "speed": 96, "dmg": 20, "xp": 68, "radius": 17,
        "minTier": 2, "isBoss": False, "canPounce": True,
    },
    "cerberus": {
        "name": "喪屍犬／地獄犬", "hp": 56, "speed": 196, "dmg": 13, "xp": 32, "radius": 13,
        "minTier": 1, "isBoss": False,
    },
    # HIGH-DANGER BOSSES
    "boss_tyrant": {
        "name": "暴君 TYRANT T-103", "hp": 1850, "speed": 118, "dmg": 38, "xp": 620, "radius": 31,
        "minTier": 3, "isBoss": True,
    },
    "boss_nemesis": {
        "name": "追擊者 NEMESIS", "hp": 3200, "speed": 126, "dmg": 48, "xp": 1250, "radius": 36,
        "minTier": 5, "isBoss": True, "spitsAcid": True,
    },
}


# ============================================================================
# SQLite Marketplace Database
# ============================================================================
class MarketplaceDB:
    def __init__(self, db_path: Path):
        self.conn = sqlite3.connect(str(db_path))
        self.conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self):
        cur = self.conn.cursor()
        cur.execute("""
            CREATE TABLE IF NOT EXISTS market_listings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                seller_token TEXT NOT NULL,
                seller_name TEXT NOT NULL,
                item_json TEXT NOT NULL,
                category TEXT NOT NULL,
                price INTEGER NOT NULL,
                created_at INTEGER NOT NULL
            )
        """)
        cur.execute("""
            CREATE TABLE IF NOT EXISTS seller_payouts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                seller_token TEXT NOT NULL,
                buyer_name TEXT NOT NULL,
                item_name TEXT NOT NULL,
                amount INTEGER NOT NULL,
                created_at INTEGER NOT NULL
            )
        """)
        self.conn.commit()

        cur.execute("SELECT COUNT(*) AS cnt FROM market_listings")
        if cur.fetchone()["cnt"] == 0:
            self._seed_initial_listings()

    def _seed_initial_listings(self):
        now = int(time.time())
        seeds = [
            ("npc_nastya", "Nastya_Supply", {"itemId": "ammo_9mm", "name": "9mm Handgun Rounds", "category": "ammo", "qty": 60, "rarity": "common"}, 75),
            ("npc_nastya", "Nastya_Supply", {"itemId": "ammo_12g", "name": "12 Gauge Shells", "category": "ammo", "qty": 32, "rarity": "common"}, 95),
            ("npc_miller", "Sgt_Miller", {"itemId": "ammo_556", "name": "5.56mm Rifle Rounds", "category": "ammo", "qty": 90, "rarity": "uncommon"}, 165),
            ("npc_miller", "Sgt_Miller", {"itemId": "wpn_shotgun", "name": "M870 Pump Shotgun", "category": "weapon", "qty": 1, "rarity": "uncommon"}, 320),
            ("npc_miller", "Sgt_Miller", {"itemId": "wpn_mp5", "name": "HK MP5 Submachine Gun", "category": "weapon", "qty": 1, "rarity": "uncommon"}, 420),
            ("npc_vance", "Doc_Vance", {"itemId": "med_bandage", "name": "Sterile Bandages", "category": "medical", "qty": 2, "rarity": "common"}, 80),
            ("npc_vance", "Doc_Vance", {"itemId": "med_medkit", "name": "First Aid Kit", "category": "medical", "qty": 1, "rarity": "rare"}, 210),
            ("npc_chef", "Diner_Cook", {"itemId": "food_beans", "name": "Canned Baked Beans", "category": "food", "qty": 2, "rarity": "common"}, 65),
            ("npc_chef", "Diner_Cook", {"itemId": "food_mre", "name": "Military MRE Ration", "category": "food", "qty": 1, "rarity": "uncommon"}, 140),
            ("npc_runner", "RedZone_Ghost", {"itemId": "wpn_fireaxe", "name": "Firefighter Axe", "category": "weapon", "qty": 1, "rarity": "uncommon"}, 260),
            ("npc_runner", "RedZone_Ghost", {"itemId": "arm_kevlar", "name": "Police Kevlar Vest", "category": "armor", "qty": 1, "durability": 120, "maxDurability": 120, "rarity": "rare"}, 480),
            ("npc_runner", "RedZone_Ghost", {"itemId": "wpn_m4", "name": "M4A1 Assault Carbine", "category": "weapon", "qty": 1, "rarity": "rare"}, 850),
            ("npc_hunter", "SecronomHunter", {"itemId": "wpn_katana", "name": "Nodachi Katana", "category": "weapon", "qty": 1, "rarity": "rare"}, 720),
            ("npc_hunter", "SecronomHunter", {"itemId": "wpn_chainsaw", "name": "Grinder Ripper Saw", "category": "weapon", "qty": 1, "rarity": "epic"}, 1450),
            ("npc_hunter", "SecronomHunter", {"itemId": "arm_exomesh", "name": "Secronom Tactical Mesh", "category": "armor", "qty": 1, "durability": 220, "maxDurability": 220, "rarity": "epic"}, 1650),
        ]
        cur = self.conn.cursor()
        for token, sname, item, price in seeds:
            cur.execute(
                "INSERT INTO market_listings (seller_token, seller_name, item_json, category, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (token, sname, json.dumps(item), item["category"], price, now),
            )
        self.conn.commit()

    def get_listings(self, category: str = "all"):
        cur = self.conn.cursor()
        if category and category != "all":
            cur.execute(
                "SELECT * FROM market_listings WHERE category = ? ORDER BY created_at DESC, id DESC LIMIT 120",
                (category,),
            )
        else:
            cur.execute("SELECT * FROM market_listings ORDER BY created_at DESC, id DESC LIMIT 120")
        rows = cur.fetchall()
        out = []
        for r in rows:
            out.append({
                "id": r["id"],
                "sellerToken": r["seller_token"],
                "sellerName": r["seller_name"],
                "item": json.loads(r["item_json"]),
                "category": r["category"],
                "price": r["price"],
                "createdAt": r["created_at"],
            })
        return out

    def add_listing(self, seller_token: str, seller_name: str, item: dict, price: int):
        now = int(time.time())
        cat = item.get("category", "misc")
        cur = self.conn.cursor()
        cur.execute(
            "INSERT INTO market_listings (seller_token, seller_name, item_json, category, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (seller_token, seller_name, json.dumps(item), cat, price, now),
        )
        self.conn.commit()
        return cur.lastrowid

    def pop_listing(self, listing_id: int):
        cur = self.conn.cursor()
        cur.execute("SELECT * FROM market_listings WHERE id = ?", (listing_id,))
        row = cur.fetchone()
        if not row:
            return None
        cur.execute("DELETE FROM market_listings WHERE id = ?", (listing_id,))
        self.conn.commit()
        return {
            "id": row["id"],
            "sellerToken": row["seller_token"],
            "sellerName": row["seller_name"],
            "item": json.loads(row["item_json"]),
            "price": row["price"],
        }

    def queue_payout(self, seller_token: str, buyer_name: str, item_name: str, amount: int):
        if seller_token.startswith("npc_"):
            return
        cur = self.conn.cursor()
        cur.execute(
            "INSERT INTO seller_payouts (seller_token, buyer_name, item_name, amount, created_at) VALUES (?, ?, ?, ?, ?)",
            (seller_token, buyer_name, item_name, amount, int(time.time())),
        )
        self.conn.commit()

    def claim_payouts(self, seller_token: str):
        cur = self.conn.cursor()
        cur.execute("SELECT * FROM seller_payouts WHERE seller_token = ?", (seller_token,))
        rows = cur.fetchall()
        if rows:
            cur.execute("DELETE FROM seller_payouts WHERE seller_token = ?", (seller_token,))
            self.conn.commit()
        return [
            {"buyerName": r["buyer_name"], "itemName": r["item_name"], "amount": r["amount"]}
            for r in rows
        ]


# ============================================================================
# Shared Zone Room (Co-op Zombies, Aggro Horde & Loot State)
# ============================================================================
class ZoneRoom:
    def __init__(self, gx: int, gy: int, session_seed: int = 0xDF2026):
        self.gx = gx
        self.gy = gy
        self.key = f"{gx},{gy}"
        self.tier = gx + gy
        self.has_dog_pack = ((gx * 3 + gy * 5) % 3 == 0)
        self.layout = generate_zone_layout(gx, gy, session_seed)
        self.aggro = 8.0
        self.zombies = {}
        self.next_zid = 1
        # Strict Single-Loot Rule per game session: NEVER respawns!
        self.looted_spots = set()
        self.taken_pickups = set()
        self.exploded_barrels = set()
        self.boss_spawned_at = 0.0
        self.last_spawn_check = 0.0
        self.noise_x = WORLD_SIZE / 2
        self.noise_y = WORLD_SIZE / 2

        if not self.layout["isOutpost"]:
            self._seed_initial_zombies()

    def _pick_zombie_type(self, horde_mode: bool = False) -> str:
        t = max(1, self.tier)
        r = random.random()
        # 5-10% Crimson Head (V-ACT mutated berserker) across ALL zones!
        if r < (0.11 if horde_mode else 0.08):
            return "crimson_head"

        # Higher difficulty sectors introduce C-Virus Acid Spitter, Whopper, Bloodshot
        candidates = [("t_zombie", max(28, 74 - t * 7))]
        if t >= 2:
            candidates.append(("whopper", 5 + t))
            candidates.append(("bloodshot", 7 + t * 2))
        if t >= 3:
            candidates.append(("c_zombie", 10 + (t - 2) * 4))
        if self.has_dog_pack:
            candidates.append(("cerberus", 11 if horde_mode else 7))

        total = sum(w for _, w in candidates)
        pick = random.uniform(0, total)
        acc = 0
        for zkey, w in candidates:
            acc += w
            if pick <= acc:
                return zkey
        return "t_zombie"

    def _spawn_zombie(self, ztype: str = None, edge: bool = False, pos=None):
        if ztype is None:
            ztype = self._pick_zombie_type(self.aggro >= 82)
        zdef = ZOMBIE_TYPES[ztype]

        if pos:
            zx, zy = pos
        elif edge:
            side = random.randint(0, 3)
            if side == 0:
                zx, zy = random.uniform(595, 1005), 35
            elif side == 1:
                zx, zy = random.uniform(595, 1005), WORLD_SIZE - 35
            elif side == 2:
                zx, zy = 35, random.uniform(595, 1005)
            else:
                zx, zy = WORLD_SIZE - 35, random.uniform(595, 1005)
        else:
            zx = random.uniform(90, WORLD_SIZE - 90)
            zy = random.uniform(90, WORLD_SIZE - 90)

        zx, zy = resolve_circle_walls(zx, zy, zdef["radius"], self.layout["walls"])
        hp_scale = 1.0 + max(0, self.tier - 1) * 0.14
        max_hp = int(zdef["hp"] * hp_scale)

        zid = f"z{self.next_zid}"
        self.next_zid += 1
        self.zombies[zid] = {
            "id": zid,
            "type": ztype,
            "name": zdef["name"],
            "x": round(zx, 1),
            "y": round(zy, 1),
            "angle": random.uniform(-math.pi, math.pi),
            "hp": max_hp,
            "maxHp": max_hp,
            "speed": zdef["speed"] * random.uniform(0.93, 1.07),
            "dmg": int(zdef["dmg"] * (1.0 + max(0, self.tier - 1) * 0.08)),
            "xp": int(zdef["xp"] * (1.0 + max(0, self.tier - 1) * 0.1)),
            "radius": zdef["radius"],
            "isBoss": zdef["isBoss"],
            "explodes": False,
            "spitsAcid": zdef.get("spitsAcid", False),
            "canPounce": zdef.get("canPounce", False),
            "mutated": False,
            "crippled": False,
            "vx": 0.0,
            "vy": 0.0,
            "attackCd": 0.0,
            "specialCd": random.uniform(1.5, 3.8),
            "stun": 0.0,
            "wanderAngle": random.uniform(-math.pi, math.pi),
            "wanderTimer": random.uniform(1.0, 3.5),
        }
        return self.zombies[zid]

    def _seed_initial_zombies(self):
        base_count = min(30, 12 + self.tier * 2)
        for _ in range(base_count):
            self._spawn_zombie(edge=False)
        # Cerberus Dog Pack Ambush on designated main road sectors!
        if self.has_dog_pack:
            pack_x = random.choice([680, 910])
            pack_y = random.choice([300, 1280])
            for k in range(3):
                self._spawn_zombie(ztype="cerberus", pos=(pack_x + k * 28, pack_y + (k % 2) * 26))

    def add_noise(self, amount: float, x: float, y: float):
        if self.layout["isOutpost"]:
            return
        # Dampen noise buildup at high aggro so hordes require sustained heavy combat
        effective = amount * 0.65 if self.aggro >= 65.0 else amount
        self.aggro = min(100.0, self.aggro + effective)
        self.noise_x = x
        self.noise_y = y

    def tick(self, dt: float, players_in_zone: list, broadcast_cb):
        if self.layout["isOutpost"] or not players_in_zone:
            return

        now = time.time()
        # Natural aggro decay (faster cool-down between skirmishes)
        decay = 3.2 if self.aggro < 82 else 2.2
        self.aggro = max(4.0, self.aggro - decay * dt)

        # Target zombie population scales with Danger Tier + Aggro + Co-op player count
        coop_bonus = (len(players_in_zone) - 1) * 5
        aggro_bonus = int((self.aggro / 100.0) * 16)
        max_zombies = min(40, 10 + self.tier * 2 + aggro_bonus + coop_bonus)

        spawn_interval = max(0.85, 3.0 - (self.aggro / 100.0) * 1.9)
        if now - self.last_spawn_check >= spawn_interval:
            self.last_spawn_check = now
            if len(self.zombies) < max_zombies:
                # Occasional pack rush of 3 Cerberus Hellhounds on dog-pack streets
                if self.has_dog_pack and random.random() < 0.07 and len(self.zombies) + 3 <= max_zombies:
                    for _ in range(3):
                        self._spawn_zombie(ztype="cerberus", edge=True)
                else:
                    self._spawn_zombie(edge=True)

            # High-danger Tyrant / Nemesis Boss spawn check (rarer, longer cooldown)
            has_boss = any(z["isBoss"] for z in self.zombies.values())
            if not has_boss and (now - self.boss_spawned_at > 150.0):
                if (self.tier >= 3 and self.aggro >= 88 and random.random() < 0.06) or (
                    self.tier >= 5 and self.aggro >= 68 and random.random() < 0.05
                ):
                    btype = "boss_nemesis" if self.tier >= 5 and random.random() < 0.55 else "boss_tyrant"
                    boss = self._spawn_zombie(ztype=btype, edge=True)
                    self.boss_spawned_at = now
                    broadcast_cb({
                        "type": "boss_alert",
                        "zone": self.key,
                        "bossName": boss["name"],
                        "bossId": boss["id"],
                    })

        walls = self.layout["walls"]
        detect_range = 300.0 + (self.aggro / 100.0) * 680.0

        for z in list(self.zombies.values()):
            if z["attackCd"] > 0:
                z["attackCd"] = max(0.0, z["attackCd"] - dt)
            if z["specialCd"] > 0:
                z["specialCd"] = max(0.0, z["specialCd"] - dt)
            if z["stun"] > 0:
                z["stun"] = max(0.0, z["stun"] - dt)
                continue

            # Find nearest living player
            nearest_p = None
            best_d = 999999.0
            for p in players_in_zone:
                if p.hp <= 0:
                    continue
                d = math.hypot(p.x - z["x"], p.y - z["y"])
                if d < best_d:
                    best_d = d
                    nearest_p = p

            base_spd = z["speed"] * (1.68 if z.get("mutated") else 1.0)
            speed = base_spd * (0.62 if z.get("crippled") else 1.0)
            if self.aggro >= 85:
                speed *= 1.15  # Horde frenzy!

            # Decay knockback velocity
            z["vx"] *= math.exp(-8.5 * dt)
            z["vy"] *= math.exp(-8.5 * dt)

            if nearest_p and (best_d <= detect_range or z["isBoss"]):
                dx = nearest_p.x - z["x"]
                dy = nearest_p.y - z["y"]
                ang = math.atan2(dy, dx)
                z["angle"] = round(ang, 2)

                # C-Virus Zombie & Nemesis Ranged Gastric Acid Spit!
                if z.get("spitsAcid") and 145 <= best_d <= 375 and z["specialCd"] <= 0:
                    z["specialCd"] = 3.2 if not z["isBoss"] else 2.3
                    spit_spd = 340.0 if not z["isBoss"] else 410.0
                    broadcast_cb({
                        "type": "zombie_spit",
                        "zid": z["id"],
                        "x": round(z["x"] + math.cos(ang) * 18, 1),
                        "y": round(z["y"] + math.sin(ang) * 18, 1),
                        "vx": round(math.cos(ang) * spit_spd, 1),
                        "vy": round(math.sin(ang) * spit_spd, 1),
                        "dmg": 15 if not z["isBoss"] else 24,
                        "range": min(390, int(best_d + 45)),
                    })

                # Bloodshot (and Tyrant dash) High-Speed Pounce Lunge!
                if (z.get("canPounce") or z["type"] == "boss_tyrant") and 85 <= best_d <= 215 and z["specialCd"] <= 0 and not z.get("crippled"):
                    z["specialCd"] = 3.6
                    p_spd = 380.0 if z["type"] == "bloodshot" else 330.0
                    z["vx"] += math.cos(ang) * p_spd
                    z["vy"] += math.sin(ang) * p_spd
                    broadcast_cb({
                        "type": "zombie_pounce",
                        "zid": z["id"],
                        "vx": round(math.cos(ang) * p_spd, 1),
                        "vy": round(math.sin(ang) * p_spd, 1),
                    })

                attack_dist = z["radius"] + 16
                if best_d > attack_dist - 2:
                    nx = z["x"] + (math.cos(ang) * speed + z["vx"]) * dt
                    ny = z["y"] + (math.sin(ang) * speed + z["vy"]) * dt
                    rx, ry = resolve_circle_walls(nx, ny, z["radius"], walls)
                    # Simple wall slide assist around doorways & vehicle cover
                    if abs(rx - z["x"]) + abs(ry - z["y"]) < speed * dt * 0.25:
                        perp = ang + (math.pi / 2 if (hash(z["id"]) % 2 == 0) else -math.pi / 2)
                        rx, ry = resolve_circle_walls(
                            z["x"] + math.cos(perp) * speed * 0.85 * dt,
                            z["y"] + math.sin(perp) * speed * 0.85 * dt,
                            z["radius"],
                            walls,
                        )
                    z["x"], z["y"] = round(rx, 1), round(ry, 1)

                if best_d <= attack_dist + 6 and z["attackCd"] <= 0:
                    z["attackCd"] = 0.95 if not z["isBoss"] else 1.1
                    broadcast_cb({
                        "type": "zombie_attack",
                        "zid": z["id"],
                        "targetId": nearest_p.pid,
                        "dmg": z["dmg"],
                        "isBoss": z["isBoss"],
                    })
            else:
                # Wander slowly or drift toward last gunshot noise
                z["wanderTimer"] -= dt
                if z["wanderTimer"] <= 0:
                    z["wanderTimer"] = random.uniform(1.5, 4.0)
                    if self.aggro > 35:
                        z["wanderAngle"] = math.atan2(self.noise_y - z["y"], self.noise_x - z["x"]) + random.uniform(-0.5, 0.5)
                    else:
                        z["wanderAngle"] = random.uniform(-math.pi, math.pi)
                z["angle"] = round(z["wanderAngle"], 2)
                nx = z["x"] + (math.cos(z["wanderAngle"]) * (speed * 0.35) + z["vx"]) * dt
                ny = z["y"] + (math.sin(z["wanderAngle"]) * (speed * 0.35) + z["vy"]) * dt
                rx, ry = resolve_circle_walls(nx, ny, z["radius"], walls)
                z["x"], z["y"] = round(rx, 1), round(ry, 1)

        # Pairwise Zombie-vs-Zombie Crowd Separation Physics (no stacking into 1 pixel!)
        zlist = list(self.zombies.values())
        zn = len(zlist)
        for i in range(zn):
            za = zlist[i]
            for j in range(i + 1, zn):
                zb = zlist[j]
                min_d = (za["radius"] + zb["radius"]) * 0.88
                dx = zb["x"] - za["x"]
                dy = zb["y"] - za["y"]
                d2 = dx * dx + dy * dy
                if 0.001 < d2 < min_d * min_d:
                    d = math.sqrt(d2)
                    push = (min_d - d) * 0.45
                    nx_p = (dx / d) * push
                    ny_p = (dy / d) * push
                    if not za["isBoss"]:
                        za["x"] = round(za["x"] - nx_p, 1)
                        za["y"] = round(za["y"] - ny_p, 1)
                    if not zb["isBoss"]:
                        zb["x"] = round(zb["x"] + nx_p, 1)
                        zb["y"] = round(zb["y"] + ny_p, 1)

    def get_looted_ids(self):
        return list(self.looted_spots)


# ============================================================================
# Connected Player Session & WebSocket Transport
# ============================================================================
class PlayerClient:
    def __init__(self, pid: str, writer: asyncio.StreamWriter):
        self.pid = pid
        self.writer = writer
        self.token = pid
        self.name = f"Survivor_{pid[-4:]}"
        self.profession = "soldier"
        self.level = 1
        self.zone = "0,0"
        self.x = 800.0
        self.y = 800.0
        self.angle = 0.0
        self.hp = 100
        self.maxHp = 100
        self.weaponId = "wpn_pistol"
        self.sprinting = False
        self.connected = True

    def to_public_dict(self):
        return {
            "id": self.pid,
            "name": self.name,
            "profession": self.profession,
            "level": self.level,
            "zone": self.zone,
            "x": round(self.x, 1),
            "y": round(self.y, 1),
            "angle": round(self.angle, 2),
            "hp": self.hp,
            "maxHp": self.maxHp,
            "weaponId": self.weaponId,
            "sprinting": self.sprinting,
        }


class GameServer:
    def __init__(self):
        self.db = MarketplaceDB(DB_PATH)
        self.clients = {}  # pid -> PlayerClient
        self.zones = {}  # "gx,gy" -> ZoneRoom
        self.next_pid = 1000
        self.session_seed = random.randint(10000, 0x7FFFFFFF)

    def get_zone(self, zone_key: str) -> ZoneRoom:
        if zone_key not in self.zones:
            try:
                gx, gy = [max(0, min(MAX_GRID, int(v))) for v in zone_key.split(",")]
            except Exception:
                gx, gy = 0, 0
            zone_key = f"{gx},{gy}"
            if zone_key not in self.zones:
                self.zones[zone_key] = ZoneRoom(gx, gy, self.session_seed)
        return self.zones[zone_key]

    async def send_ws(self, client: PlayerClient, payload: dict):
        if not client.connected:
            return
        try:
            raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
            n = len(raw)
            if n < 126:
                header = struct.pack("!BB", 0x81, n)
            elif n < 65536:
                header = struct.pack("!BBH", 0x81, 126, n)
            else:
                header = struct.pack("!BBQ", 0x81, 127, n)
            client.writer.write(header + raw)
            await client.writer.drain()
        except Exception:
            client.connected = False

    def send_ws_nowait(self, client: PlayerClient, payload: dict):
        if not client.connected:
            return
        try:
            raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
            n = len(raw)
            if n < 126:
                header = struct.pack("!BB", 0x81, n)
            elif n < 65536:
                header = struct.pack("!BBH", 0x81, 126, n)
            else:
                header = struct.pack("!BBQ", 0x81, 127, n)
            client.writer.write(header + raw)
        except Exception:
            client.connected = False

    def broadcast_all(self, payload: dict, exclude_pid: str = None):
        for pid, c in list(self.clients.items()):
            if pid != exclude_pid and c.connected:
                self.send_ws_nowait(c, payload)

    def broadcast_zone(self, zone_key: str, payload: dict, exclude_pid: str = None):
        for pid, c in list(self.clients.items()):
            if c.connected and c.zone == zone_key and pid != exclude_pid:
                self.send_ws_nowait(c, payload)

    async def simulation_loop(self):
        tick_rate = 1.0 / 15.0  # 15 Hz server tick
        last = time.time()
        bcast_counter = 0
        while True:
            await asyncio.sleep(tick_rate)
            now = time.time()
            dt = min(0.15, now - last)
            last = now
            bcast_counter += 1

            # Group connected players by zone
            by_zone = {}
            for c in list(self.clients.values()):
                if c.connected:
                    by_zone.setdefault(c.zone, []).append(c)

            for zkey, plist in by_zone.items():
                room = self.get_zone(zkey)
                events = []
                room.tick(dt, plist, lambda ev: events.append(ev))
                for ev in events:
                    self.broadcast_zone(zkey, ev)

                state_msg = {
                    "type": "zone_state",
                    "zone": zkey,
                    "aggro": round(room.aggro, 1),
                    "players": [p.to_public_dict() for p in plist],
                    "zombies": [
                        {
                            "id": z["id"],
                            "t": z["type"],
                            "x": z["x"],
                            "y": z["y"],
                            "a": z["angle"],
                            "hp": z["hp"],
                            "mhp": z["maxHp"],
                            "b": 1 if z["isBoss"] else 0,
                            "cr": 1 if z.get("crippled") else 0,
                        }
                        for z in room.zombies.values()
                    ],
                    "looted": room.get_looted_ids(),
                    "takenPickups": list(room.taken_pickups),
                    "explodedBarrels": list(room.exploded_barrels),
                    "onlineCount": len(self.clients),
                }
                for p in plist:
                    self.send_ws_nowait(p, state_msg)

            # Every ~3 seconds broadcast global online roster summary
            if bcast_counter % 45 == 0:
                roster = [
                    {"id": c.pid, "name": c.name, "zone": c.zone, "level": c.level, "profession": c.profession}
                    for c in self.clients.values() if c.connected
                ]
                self.broadcast_all({"type": "roster", "players": roster})

    async def handle_ws_message(self, client: PlayerClient, msg: dict):
        mtype = msg.get("type")

        if mtype == "hello":
            client.token = str(msg.get("token") or client.pid)[:48]
            client.name = str(msg.get("name") or client.name)[:22]
            client.profession = str(msg.get("profession") or "soldier")
            client.level = int(msg.get("level") or 1)
            client.zone = str(msg.get("zone") or "0,0")
            self.get_zone(client.zone)

            payouts = self.db.claim_payouts(client.token)
            await self.send_ws(client, {
                "type": "welcome",
                "playerId": client.pid,
                "sessionSeed": self.session_seed,
                "onlineCount": len(self.clients),
                "market": self.db.get_listings("all"),
                "payouts": payouts,
            })
            self.broadcast_all({
                "type": "radio",
                "sender": "OUTPOST RADIO",
                "text": f"{client.name} connected to Fairview Radio Network.",
                "system": True,
            })

        elif mtype == "state":
            client.x = float(msg.get("x", client.x))
            client.y = float(msg.get("y", client.y))
            client.angle = float(msg.get("angle", client.angle))
            client.hp = int(msg.get("hp", client.hp))
            client.maxHp = int(msg.get("maxHp", client.maxHp))
            client.weaponId = str(msg.get("weaponId", client.weaponId))
            client.sprinting = bool(msg.get("sprinting", False))
            client.level = int(msg.get("level", client.level))
            if "name" in msg:
                client.name = str(msg["name"])[:22]

        elif mtype == "enter_zone":
            old_zone = client.zone
            new_zone = str(msg.get("zone", "0,0"))
            room = self.get_zone(new_zone)
            client.zone = room.key
            client.x = float(msg.get("x", 800))
            client.y = float(msg.get("y", 800))
            if old_zone != client.zone:
                self.broadcast_zone(old_zone, {"type": "player_left", "playerId": client.pid}, exclude_pid=client.pid)
            await self.send_ws(client, {
                "type": "zone_joined",
                "zone": room.key,
                "aggro": round(room.aggro, 1),
                "looted": room.get_looted_ids(),
            })

        elif mtype == "shoot":
            room = self.get_zone(client.zone)
            noise = float(msg.get("noise", 0.0))
            if noise > 0:
                room.add_noise(noise, client.x, client.y)
            self.broadcast_zone(client.zone, {
                "type": "peer_shoot",
                "playerId": client.pid,
                "x": client.x,
                "y": client.y,
                "angle": float(msg.get("angle", client.angle)),
                "weaponId": str(msg.get("weaponId", client.weaponId)),
                "melee": bool(msg.get("melee", False)),
            }, exclude_pid=client.pid)

        elif mtype == "barrel_explode":
            room = self.get_zone(client.zone)
            bid = str(msg.get("barrelId", ""))
            if bid and bid not in room.exploded_barrels:
                room.exploded_barrels.add(bid)
                room.add_noise(18.0, float(msg.get("x", client.x)), float(msg.get("y", client.y)))
                self.broadcast_zone(client.zone, {
                    "type": "barrel_exploded",
                    "barrelId": bid,
                    "x": float(msg.get("x", client.x)),
                    "y": float(msg.get("y", client.y)),
                }, exclude_pid=client.pid)

        elif mtype == "hit_zombie":
            room = self.get_zone(client.zone)
            zid = str(msg.get("zid", ""))
            dmg = max(1, int(msg.get("dmg", 10)))
            crit = bool(msg.get("crit", False))
            headshot = bool(msg.get("headshot", False))
            cripple = bool(msg.get("cripple", False))
            kill_angle = float(msg.get("killAngle", 0.0))
            force = int(msg.get("force", 220))
            kx = float(msg.get("kx", 0.0))
            ky = float(msg.get("ky", 0.0))
            z = room.zombies.get(zid)
            if z:
                z["hp"] -= dmg
                z["stun"] = min(0.32, 0.08 + (0.16 if headshot or crit else 0.0))
                if cripple and not z["isBoss"]:
                    z["crippled"] = True

                # Bloodshot rage mutation upon taking damage!
                if z["type"] == "bloodshot" and not z.get("mutated") and z["hp"] > 0:
                    z["mutated"] = True

                # Ordinary T-Virus Zombie secondary V-ACT mutation (~10% chance when wounded without headshot!)
                if z["type"] == "t_zombie" and not headshot and 0 < z["hp"] < z["maxHp"] * 0.45 and random.random() < 0.10:
                    z["type"] = "crimson_head"
                    z["name"] = ZOMBIE_TYPES["crimson_head"]["name"]
                    z["speed"] = 152.0
                    z["dmg"] = 16

                if not z["isBoss"] and z["type"] != "whopper":
                    z["vx"] += kx * 4.5
                    z["vy"] += ky * 4.5
                    rx, ry = resolve_circle_walls(z["x"] + kx, z["y"] + ky, z["radius"], room.layout["walls"])
                    z["x"], z["y"] = round(rx, 1), round(ry, 1)
                else:
                    # Whopper & Bosses resist knockback due to massive body weight!
                    rx, ry = resolve_circle_walls(z["x"] + kx * 0.18, z["y"] + ky * 0.18, z["radius"], room.layout["walls"])
                    z["x"], z["y"] = round(rx, 1), round(ry, 1)

                if z["hp"] <= 0:
                    dead = room.zombies.pop(zid, None)
                    if dead:
                        cash_drop = 0
                        if dead["isBoss"]:
                            cash_drop = random.randint(250, 550)
                            self.broadcast_all({
                                "type": "radio",
                                "sender": "ALERT",
                                "text": f"🔥 {client.name} slew {dead['name']} in Sector [{room.key}]!",
                                "system": True,
                            })
                        elif random.random() < 0.35:
                            cash_drop = random.randint(6, 22 + room.tier * 6)

                        self.broadcast_zone(client.zone, {
                            "type": "zombie_killed",
                            "zid": zid,
                            "killerId": client.pid,
                            "x": dead["x"],
                            "y": dead["y"],
                            "xp": dead["xp"],
                            "cash": cash_drop,
                            "isBoss": dead["isBoss"],
                            "explodes": dead["explodes"],
                            "ztype": dead["type"],
                            "headshot": headshot,
                            "killAngle": kill_angle,
                            "force": force,
                        })
                else:
                    self.broadcast_zone(client.zone, {
                        "type": "zombie_damaged",
                        "zid": zid,
                        "hp": z["hp"],
                        "dmg": dmg,
                        "crit": crit,
                        "crippled": z.get("crippled", False),
                        "attackerId": client.pid,
                    })

        elif mtype == "loot_spot":
            room = self.get_zone(client.zone)
            spot_id = str(msg.get("spotId", ""))
            if spot_id in room.looted_spots:
                await self.send_ws(client, {"type": "loot_denied", "spotId": spot_id})
            else:
                room.looted_spots.add(spot_id)  # Permanent per-session: NO respawn!
                await self.send_ws(client, {
                    "type": "loot_granted",
                    "spotId": spot_id,
                    "tier": max(1, room.tier),
                    "pool": str(msg.get("pool", "ruins")),
                })

        elif mtype == "take_pickup":
            room = self.get_zone(client.zone)
            pk_id = str(msg.get("pickupId", ""))
            if pk_id:
                room.taken_pickups.add(pk_id)

        elif mtype == "radio":
            text = str(msg.get("text", "")).strip()[:160]
            if text:
                self.broadcast_all({
                    "type": "radio",
                    "sender": f"{client.name} [{client.zone}]",
                    "text": text,
                    "system": False,
                })

        elif mtype == "market_get":
            cat = str(msg.get("category", "all"))
            await self.send_ws(client, {"type": "market_list", "items": self.db.get_listings(cat)})

        elif mtype == "market_sell":
            item = msg.get("item")
            price = max(1, min(999999, int(msg.get("price", 50))))
            if isinstance(item, dict) and item.get("itemId"):
                lid = self.db.add_listing(client.token, client.name, item, price)
                self.broadcast_all({
                    "type": "market_list",
                    "items": self.db.get_listings("all"),
                    "toast": f"{client.name} listed {item.get('name')} for ${price}",
                })

        elif mtype == "market_buy":
            lid = int(msg.get("listingId", 0))
            buyer_cash = int(msg.get("cash", 0))
            cur = self.db.conn.cursor()
            cur.execute("SELECT * FROM market_listings WHERE id = ?", (lid,))
            row = cur.fetchone()
            if not row:
                await self.send_ws(client, {"type": "market_error", "message": "Item was already purchased or removed."})
                return
            price = int(row["price"])
            is_own = row["seller_token"] == client.token
            effective_cost = 0 if is_own else price
            if buyer_cash < effective_cost:
                await self.send_ws(client, {"type": "market_error", "message": "Not enough cash ($)."})
                return

            popped = self.db.pop_listing(lid)
            if not popped:
                await self.send_ws(client, {"type": "market_error", "message": "Listing unavailable."})
                return

            await self.send_ws(client, {
                "type": "market_bought",
                "item": popped["item"],
                "cost": effective_cost,
                "cancelled": is_own,
            })

            # Credit online seller immediately or queue offline payout
            if not is_own and not popped["sellerToken"].startswith("npc_"):
                paid_online = False
                for c in self.clients.values():
                    if c.connected and c.token == popped["sellerToken"]:
                        await self.send_ws(c, {
                            "type": "market_payout",
                            "buyerName": client.name,
                            "itemName": popped["item"].get("name", "Item"),
                            "amount": price,
                        })
                        paid_online = True
                        break
                if not paid_online:
                    self.db.queue_payout(
                        popped["sellerToken"],
                        client.name,
                        popped["item"].get("name", "Item"),
                        price,
                    )

            self.broadcast_all({"type": "market_list", "items": self.db.get_listings("all")})


# ============================================================================
# Raw asyncio HTTP + RFC 6455 WebSocket Connection Handler
# ============================================================================
async def read_ws_frame(reader: asyncio.StreamReader):
    hdr = await reader.readexactly(2)
    b1, b2 = hdr[0], hdr[1]
    opcode = b1 & 0x0F
    masked = (b2 & 0x80) != 0
    length = b2 & 0x7F
    if length == 126:
        length = struct.unpack("!H", await reader.readexactly(2))[0]
    elif length == 127:
        length = struct.unpack("!Q", await reader.readexactly(8))[0]
    if length > 2 * 1024 * 1024:
        raise ValueError("WS frame too large")
    mask_key = await reader.readexactly(4) if masked else None
    payload = await reader.readexactly(length)
    if masked and mask_key:
        payload = bytes(b ^ mask_key[i & 3] for i, b in enumerate(payload))
    return opcode, payload


async def handle_http_or_ws(server: GameServer, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
    try:
        raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=10.0)
    except Exception:
        writer.close()
        return

    head_text = raw_head.decode("latin-1", errors="replace")
    lines = head_text.split("\r\n")
    if not lines:
        writer.close()
        return

    req_parts = lines[0].split(" ")
    if len(req_parts) < 2:
        writer.close()
        return

    method, raw_path = req_parts[0], req_parts[1]
    headers = {}
    for line in lines[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            headers[k.strip().lower()] = v.strip()

    # Check WebSocket Upgrade
    if headers.get("upgrade", "").lower() == "websocket" and "sec-websocket-key" in headers:
        ws_key = headers["sec-websocket-key"]
        accept = base64.b64encode(hashlib.sha1((ws_key + WS_GUID).encode("ascii")).digest()).decode("ascii")
        resp = (
            "HTTP/1.1 101 Switching Protocols\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
        )
        writer.write(resp.encode("ascii"))
        await writer.drain()

        server.next_pid += 1
        pid = f"p{server.next_pid}"
        client = PlayerClient(pid, writer)
        server.clients[pid] = client

        try:
            while client.connected:
                opcode, data = await read_ws_frame(reader)
                if opcode == 0x8:  # Close
                    break
                elif opcode == 0x9:  # Ping -> Pong
                    writer.write(struct.pack("!BB", 0x8A, len(data)) + data)
                    await writer.drain()
                elif opcode == 0x1:  # Text JSON
                    msg = json.loads(data.decode("utf-8"))
                    await server.handle_ws_message(client, msg)
        except (asyncio.IncompleteReadError, ConnectionResetError, BrokenPipeError):
            pass
        except Exception as exc:
            print(f"[WS Error {pid}] {exc}", file=sys.stderr)
        finally:
            client.connected = False
            server.clients.pop(pid, None)
            server.broadcast_zone(client.zone, {"type": "player_left", "playerId": pid})
            writer.close()
        return

    # Standard HTTP Request
    parsed = urllib.parse.urlparse(raw_path)
    url_path = urllib.parse.unquote(parsed.path)

    if url_path == "/api/health":
        body = json.dumps({
            "status": "ok",
            "onlinePlayers": len(server.clients),
            "activeZones": len(server.zones),
        }).encode("utf-8")
        writer.write(
            b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
            + f"Content-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode("ascii")
            + body
        )
        await writer.drain()
        writer.close()
        return

    if url_path == "/api/market":
        body = json.dumps({"items": server.db.get_listings("all")}).encode("utf-8")
        writer.write(
            b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
            + f"Content-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode("ascii")
            + body
        )
        await writer.drain()
        writer.close()
        return

    if url_path == "/" or url_path == "":
        url_path = "/index.html"

    target = (PUBLIC_DIR / url_path.lstrip("/")).resolve()
    if not str(target).startswith(str(PUBLIC_DIR)) or not target.is_file():
        body = b"404 Not Found"
        writer.write(
            b"HTTP/1.1 404 Not Found\r\nContent-Type: text/plain\r\n"
            + f"Content-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode("ascii")
            + body
        )
        await writer.drain()
        writer.close()
        return

    content = target.read_bytes()
    ctype, _ = mimetypes.guess_type(str(target))
    if not ctype:
        ctype = "application/octet-stream"
    if ctype.startswith("text/") or ctype == "application/javascript":
        ctype += "; charset=utf-8"

    resp_hdr = (
        f"HTTP/1.1 200 OK\r\n"
        f"Content-Type: {ctype}\r\n"
        f"Content-Length: {len(content)}\r\n"
        f"Cache-Control: no-cache\r\n"
        f"Connection: close\r\n\r\n"
    ).encode("ascii")
    writer.write(resp_hdr)
    if method != "HEAD":
        writer.write(content)
    await writer.drain()
    writer.close()


async def main():
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8080"))
    if len(sys.argv) > 1:
        port = int(sys.argv[1])

    game_server = GameServer()
    asyncio.create_task(game_server.simulation_loop())

    srv = await asyncio.start_server(
        lambda r, w: handle_http_or_ws(game_server, r, w),
        host=host,
        port=port,
    )
    print(f"============================================================")
    print(f" DEAD FRONTIER: FAIRVIEW HOLDOUT Server Online")
    print(f" Listen: http://{host}:{port}  (Local: http://localhost:{port})")
    print(f" Database: {DB_PATH}")
    print(f"============================================================", flush=True)

    async with srv:
        await srv.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nServer stopped.")
