# DEAD FRONTIER: FAIRVIEW HOLDOUT (Web 2.5D Multiplayer ARPG)

受經典喪屍生存網遊 **Dead Frontier 1** 啟發打造嘅網頁版俯視角／2.5D 立體透視多人連線生存射擊搜刮遊戲（零外部依賴，即開即玩）。

## 核心系統（完整還原 DF1 經典玩法）

1. **核心戰鬥、體力與噪音引屍系統（Aggro System）**
   - 支援 **近戰靜音暗殺**（摺刀、狼牙棒、消防斧、野太刀）同 **高火力槍械／重武器**（9mm 手槍、.44 左輪、M870 霰彈槍、MP5、M4A1、電鋸、Vulcan 重機槍）。
   - **動態準星擴散（Reticle Spread）** 同 **暴擊爆頭（CRITICAL! 2.2x）**。
   - 開槍噪音會推高街區 **Aggro 仇恨值**：當衝上紅線 `HORDE SPIKE` 時會引嚟大批狂奔屍潮同特級 **Boss 變異體（烈焰泰坦 Flaming Titan / 毀滅巨獸 Secronom Behemoth）**！

2. **8×8 廢墟城市街區探索與入屋揭頂搜刮**
   - 由 `[0,0]` 安全區 **Nastya's Holdout** 出發，越深入東南面（Green → Yellow → Orange → Red → Black Zone），喪屍強度同神裝掉落率越高。
   - **2.5D 立體透視建築**：行入診所、警署、超市、軍火店或公寓時，屋頂會自動平滑揭開顯示室內格局同發光物資點，按住 `E` 讀條搜刮（移動或受擊會打斷）。
   - **動態恐怖手電筒光影**：黑暗街區中依靠滑鼠指向手電筒同槍口火光照明，並即時顯示同場隊友嘅手電筒光束。

3. **Nastya's Holdout 安全區系統**
   - **5 大經典職業**：軍人（Soldier）、警員（Police）、運動員（Athlete）、醫生（Doctor）、拾荒者（Scavenger）。
   - **16 格隨身背包 + 32 格安全區倉庫 + 3 武器欄切換 + 護甲耐久度吸收**。
   - **6 大 DF1 屬性配點**：力量、耐力、敏捷、精準、暴擊、換彈。
   - **飽食度系統（Nourishment）**：飽食度 ≥75% 獲得 125% 經驗加成；Outpost 設有診所、護甲維修、熱食餐廳同保險銀行。

4. **多人連線 Co-op 與 SQLite 玩家交易市場**
   - 內建 Python `asyncio` WebSocket 伺服器 + `sqlite3` 資料庫（`fairview.db`）。
   - 開啟多個瀏覽器分頁（或區域網絡連線）進入同一街區 `[X,Y]` 即可即時同場打屍、共享仇恨值同無線電聊天；單人測試亦可一鍵召喚 **AI 戰術隊友**。
   - **玩家交易市場（Trading Post）**：可將搜刮到嘅稀有武器、彈藥或貴重品自訂價格上架，其他玩家即時購買後收益自動入帳（支援離線收益領取）。

## 啟動方式

```bash
cd /Users/leetszwai/.gemini/antigravity/scratch/dead-frontier-web
python3 server.py 8080
```

然後喺瀏覽器打開：`http://localhost:8080`（開兩個分頁即可測試雙人即時 Co-op 同市場買賣！）。
