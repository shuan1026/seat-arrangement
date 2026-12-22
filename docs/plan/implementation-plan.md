# 實作計畫

| 項目 | 內容 |
|---|---|
| 版本 | v0.8（階段 3 加入發布頁滑過名字顯示部門或單位／頭銜，D-033） |
| 日期 | 2026-11-11 |
| 依據 | `docs/spec/`（正式規格）、`docs/architecture.md`（技術架構）、`docs/decision-record.md` |
| 讀者 | 使用者、主 agent、各線的實作與測試 agent |

只排順序與分工，不排時程。

## 1. 原則

- **先做共用、再分線平行。** 每條功能線都會用到的東西（資料表、共用型別、API 契約、App Shell、儲存佇列、UI 元件、登入、測試環境）由主 agent 一次做完（階段 1）。之後彼此不相關的功能才分線同時做（階段 2），最後由主 agent 整合（階段 3）。
- **用 git worktree 隔離、依檔案分工**（D-006）。每條線在自己的 worktree 開發，隨時可以跑全部測試；每條線只改自己擁有的檔案（第 4.2 節），要改共用檔案時先停下來回報，由主 agent 改，減少合併衝突。
- **每項功能都照同一個流程**（`AGENTS.md`）：
  1. `test-writer` 依該功能的規格寫測試。
  2. 實作。
  3. `test-runner` 跑測試並照實回報，有失敗就修實作，直到全部通過。
  4. 前端改動要截圖（至少 320 px 與 1280 px），對照 `ui-design-system/source-reference/html/` 的原型頁面。
- **階段結束時全部測試都要通過**，才進下一個階段。

## 2. 階段總覽

| 階段 | 內容 | 誰做 | 完成條件 |
|---|---|---|---|
| 0 規格定稿 | 把暫時規格轉成 `docs/spec/`，每個功能一份、寫出驗收條件 | 主 agent；使用者同時準備 aiborn | `docs/spec/` 可以直接拿來寫測試 |
| 1 地基 | 專案骨架、測試環境、資料表、API 契約、共用元件、App Shell、登入、部署 | 主 agent，依序 | 全部測試通過；本機 Docker 映像可執行；部署到 aiborn 一次 |
| 2 功能 | 四條線同時進行：員工名單、參與人員、座位安排、自動排座與匯出 | 每線一組 agent，平行 | 各線的測試通過、截圖對照原型 |
| 3 整合 | 接上跨線的功能，跑完整情境與全部測試 | 主 agent | 核心情境 E2E 通過；全部頁面在六種寬度截圖無問題 |
| 4 上線 | 正式環境、Google 登入、匯入真實名單、和承辦人演練 | 主 agent ＋ 使用者 | 承辦人用正式網址完成一次完整排座 |

## 3. 階段 0：規格定稿

把 `docs/product-spec.md`（v0.16）轉成正式規格，分檔讓各線只讀自己需要的部分：

| 檔案 | 內容 | 給哪條線 |
|---|---|---|
| `docs/spec/README.md` | 範圍、使用者、用語、共用規則：App Shell、立即儲存與儲存狀態、多人衝突（D-004）、登入與登出（D-003）、通用狀態、設計與文案規範 | 全部 |
| `docs/spec/employees.md` | 員工名單（EMP-01～06），含匯入通訊錄 | A |
| `docs/spec/participants.md` | 參與人員（PPL-01～08）與加入尾牙（EMP-03） | B |
| `docs/spec/seating.md` | 座位安排（SEAT-01～09、11）：座位圖、人員面板、桌次詳情、工作人員桌、復原 | C |
| `docs/spec/auto-arrange.md` | 自動排座（SEAT-10） | D |
| `docs/spec/export.md` | 匯出座位表（PLT-03） | D |
| `docs/spec/permissions.md` | 權限與座位發布（PRM-01、PRM-02），D-021 時新增 | 階段 3 由主 agent 做 |

- 每份都要有「驗收條件」，`test-writer` 直接照著寫測試。
- 暫時規格的確認事項都已有答案：Q3（Logo 與配色）、Q20（同仁都有公司 Google 帳號）已和承辦人確認，Q7（參與人員匯入格式）依 D-010。各功能規格自己列的待確認，依 D-008 照目前假設實作。
- 只有原型才有的內容（示範工具列、示範資料、確認點）不寫進正式規格。

使用者同時要做的事：在 aiborn 建立專案（動態網站）並建立 MySQL 資料庫，並告知用的是個人方案還是商務方案。

## 4. 階段 1：地基（主 agent 依序做）

這些檔案每條線都會用到，所以不平行。

### 4.1 工作項目

1. **專案骨架**：Next.js（App Router，`output: "standalone"`）、TypeScript strict、ESLint、Prettier、Tailwind CSS 接上 `tokens.css`、Lucide。
2. **測試環境**：
   - Vitest（單元、整合）與 Playwright（E2E，分 320 px 與 1280 px 兩組）。
   - `docker-compose.yml` 起 MySQL 8.4，所有 worktree 共用同一個 MySQL。測試資料庫名稱與 E2E 用的埠號都由環境變數指定，每條線用自己的一組，平行跑測試不會互相干擾。
   - `npm test` 跑全部測試，並把指令補進 `AGENTS.md` 的測試指令表。
3. **資料**：完整的 Prisma schema（三張表一次定好，避免平行時各自加 migration 而衝突）、第一個 migration（含 30 桌與工作人員桌的 INSERT）、seed 的骨架（`src/server/seed.ts`，伺服器啟動時由 `src/instrumentation.ts` 執行；員工表空且有資料檔時才匯入，D-007）、產生虛構測試資料的工具。
4. **共用程式**：
   - `src/domain/`：`types.ts`、`layout.ts`（30 桌排列）、`display.ts`（顯示名稱、分機、桌次部門標示）。
   - `src/contracts/`：**所有 API 的 zod 輸入格式與回應型別**。各線照契約各自實作前端與後端，不必等別條線。
   - `src/server/`：`db.ts`、`http.ts`（錯誤格式）、`log.ts`、`csv.ts`（編碼判斷與解析，A、B 線共用）。
   - `GET /api/state`。
5. **前端共用**：
   - 依設計系統調整的 shadcn/ui 元件：Button、Icon Button、Input、Checkbox、Badge、Dropdown Menu（action-menu、select、user-menu）、Dialog、Alert Dialog、Alert、Sonner、Tooltip、Skeleton、Tabs、Pagination、Table。
   - App Shell：Sidebar、Header、Mobile Drawer、使用者區塊。
   - `src/client/`：store、儲存佇列、復原、儲存狀態。
   - 找不到頁面、載入中、空狀態。
6. **登入**：Auth.js v4 + Google、公司網域檢查、`src/proxy.ts`（Next.js 16 的 proxy，舊名 middleware）、登入頁、登出；E2E 用的測試登入工具（只在測試環境）。
7. **部署**：Dockerfile、`docker-entrypoint.sh`、`/api/health`。先在本機用 Docker 跑起來連 compose 的 MySQL，再部署到 aiborn 一次，確認 SSL 連線與 migrate。部署後拿到正式網址，**使用者立刻在平台送 Google OAuth 用戶端申請**（人工審核要等）。

### 4.2 檔案歸屬（給階段 2 用）

主 agent 擁有、各線不能直接改的共用檔案：`prisma/`、`src/contracts/`、`src/domain/{layout,display,auth-policy}.ts`、`src/server/{db,database-config,http,log,csv,auth,seed,seed-startup}.ts`、`src/server/services/state.ts`、`src/client/`、`src/components/ui/`、`src/components/shell/`、`src/styles/`、`src/app/layout.tsx`、`src/app/not-found.tsx`、`src/app/(main)/layout.tsx`、`src/app/login/`、`src/app/api/{auth,state,health}/`、`src/app/dev/`、`src/proxy.ts`、`src/instrumentation.ts`、`tests/helpers/`、`tests/setup/`、`tests/e2e/helpers/`、`package.json`、`package-lock.json`、設定檔。

各線的頁面（`src/app/(main)/page.tsx`、`people/page.tsx`、`employees/page.tsx`）在階段 1 只有標題，由對應的線改寫。頁面內要用 store 時用 `src/client/app-provider.tsx` 的 `useAppStore`、`useMutation`；要新增共用元件或 store 欄位時先回報主 agent。

### 4.3 完成條件

- 全部測試通過。
- 截圖：登入頁、App Shell 的三個頁面（先放空狀態），320 px 與 1280 px，和原型對照。
- 本機 Docker 映像可以啟動、`/api/health` 回 200。
- 部署到 aiborn 成功、資料庫連得上。
- 使用者 `git init`、確認 `.gitignore`（排除 `node_modules`、`.next`、`.env*`、`docs/glossary/` 的真實資料、測試產物），commit 基準版。

## 5. 階段 2：功能（四條線平行）

### 5.1 分線

| 線 | 範圍 | 擁有的檔案 | 測試重點 |
|---|---|---|---|
| A 員工名單 | EMP-01～06 | `src/domain/{employees,roster-import}.ts`、`src/server/services/employees.ts`、`src/app/api/employees/**`、`src/app/(main)/employees/**`、`src/components/features/employees/**`、對應的 `tests/**/employees*` | 匯入規則（略過設備列與「空位」、合併分機、N/A、以姓名加部門對應、錯誤列）；刪除已報名員工的連動；搜尋、篩選、分頁、勾選多筆 |
| B 參與人員 | PPL-01～07、加入尾牙（EMP-03 的 API） | `src/domain/{participants,registration-import}.ts`、`src/server/services/participants.ts`、`src/app/api/participants/**`、`src/app/(main)/people/**`、`src/components/features/people/**`、對應的 `tests/**/participants*` | 三種類別的規則；一位員工最多一位眷屬；取消報名與刪除的連動；工作人員勾選；匯入 |
| C 座位安排 | SEAT-01～09、11 | `src/domain/seating-rules.ts`、`src/server/services/seating.ts`、`src/app/api/{seating,tables}/**`、`src/app/(main)/page.tsx`、`src/components/features/seating/**`、對應的 `tests/**/seating*` | 每個指令的規則、回傳的復原資料與復原；兩人同時搶同一桌最後一個位子；拖移、縮放、找人的 E2E |
| D 自動排座與匯出 | SEAT-10 的演算法、PLT-03 | `src/domain/{auto-arrange,seating-sheet}.ts`、`src/server/excel.ts`、`src/app/api/export/**`、對應的 `tests/**/{auto-arrange,export}*` | 用示範資料驗證自動排座的結果（`docs/spec/auto-arrange.md` 5.2：211 位排進第 3–27 桌、拆開 5 組、只有第 26 桌空 1 位）；匯出版面模型每一格的位置與內容 |

- C 線最大、風險最高：**第一步先做縮放座位圖上的拖移最小驗證**（滑鼠、觸控、鍵盤），通過才繼續。
- D 線兩個都是純函式為主，彼此獨立，一條線做完兩個。

### 5.2 跨線的地方

照 `src/contracts/` 各做各的，留到階段 3 再接起來：

| 功能 | 誰做什麼 |
|---|---|
| 員工名單的「加入尾牙」 | A 做按鈕與對話框，呼叫 B 實作的 API |
| 自動排座 | D 做演算法；C 在座位異動 API 預留 `autoArrange` 指令與工具列按鈕；階段 3 接上 |
| 匯出座位表按鈕 | B 在參與人員頁放按鈕；D 做下載 API |
| 參與人員的「第 n 桌」徽章 | B 連到座位安排頁並標示那一桌；C 支援網址參數 |

### 5.3 平行時的規則

| 線 | 分支 | worktree | 測試資料庫 | E2E 埠號 |
|---|---|---|---|---|
| A | `lane/a-employees` | `.worktrees/a-employees` | `seat_test_a` | 3101 |
| B | `lane/b-participants` | `.worktrees/b-participants` | `seat_test_b` | 3102 |
| C | `lane/c-seating` | `.worktrees/c-seating` | `seat_test_c` | 3103 |
| D | `lane/d-arrange-export` | `.worktrees/d-arrange-export` | `seat_test_d` | 3104 |

- 每條線在自己的 worktree（從階段 2 開始時的主分支建立）開發，先 `npm ci`，再複製主目錄的 `.env` 並改成上表的資料庫與埠號。`.worktrees/` 在 `.gitignore` 裡，主目錄的型別檢查、lint 與建置都會略過它。
- 只改自己擁有的檔案。需要改共用檔案時停下來回報主 agent；主 agent 在主分支改好、使用者 commit 後，各線再合併主分支的更新。
- 每次改動都跑全部測試（`npm test`），全部通過才算完成那一步。
- agent 不 commit。線完成時回報：改了哪些檔案、測試結果、截圖與發現的問題；由使用者在該 worktree commit，再合併回主分支。
- 建議合併順序：D → A → B → C（由小到大，衝突最少）。每合併一條，主 agent 在主分支跑一次全部測試。

## 6. 階段 3：整合（主 agent）

1. 接上第 5.2 節的跨線功能，補上對應的整合測試。
2. 端到端測試：
   - 核心情境全流程（`docs/spec/README.md` 第 1.2 節）：登入 → 設定編輯者 → 匯入員工 → 加入尾牙 → 自動排座 → 拖移微調 → 設定備註名稱 → 名單異動 → 匯出 → 發布並在發布頁找座位 → 手機查詢。
   - 多人衝突：兩個瀏覽器同時操作同一桌。
3. 全部頁面在 320、375、430、768、1024、1280 px 截圖，對照原型；檢查整頁水平捲動與元件裁切。
4. seed 匯入真實名單（D-007）：seed 依序用 A 線的 `roster-import.ts` 與 B 線的 `registration-import.ts` 匯入，再依 `staff.csv` 設工作人員、依 `tables.csv` 寫備註名稱（D-015）；測試用虛構的通訊錄與表單 CSV，涵蓋員工表已有資料時跳過、兩個執行個體同時啟動只匯入一次，以及工作人員對不到、沒報名、超過 10 位與桌號或備註名稱不符時略過。
5. 「不參加」報名狀態（D-014）：Prisma migration 加 `Employee.declined`、契約與 API（`PUT /api/employees/{id}/declined`）；員工名單的分頁、列操作、勾選；加入尾牙（含 bulk-join、參與人員頁新增、匯入報名表）時清掉標記；參與人員頁員工選項的「不參加」標示。照流程 test-writer 先補 `employees.md` 第 5.11 節與 PPL-AC84 的測試。
6. 匯出座位表按鈕在登入過期時回到登入頁（D-016、EXP-AC21）。
7. 每桌可以放到 12 位（D-018）：座位規則與 API 的兩種上限（`allowOverflow`）、「超過」徽章、統計列、展開卡片 12 列、加入人員上限、提示文案、匯出時超過的段改為十二列；自動排座維持 10 位。等「不參加」合併後做，先由 test-writer 補 `seating.md` 第 5.12 節、EXP-AC22、AC23 等測試，並更新和新規則衝突的既有測試。
8. 桌號改為 A1～A15、B1～B15（D-019）：畫面、文案、清單順序、網址參數、匯出、seed 的 `tables.csv`（seed 改成接受代碼後，再把本機的 `prisma/seed-data/tables.csv` 換成代碼：1→B1、2→A1、7→B2、22→A2、17→A3、12→B3、27→A4）；資料庫的內部編號與自動排座的填桌順序不變。等「每桌 12 位」合併後做，先由 test-writer 依新規格更新所有用到「第 n 桌」的測試。
9. 深色主題（D-020）：Header 的介面配色鈕與選單、localStorage 記住選擇、繪製前套用、深色時 Logo 用白色版；匯出不受影響。和桌號（第 8 項）改的檔案幾乎不重疊，可以同時做。
10. 權限與座位發布（D-021）：等桌號（第 8 項，D-019）與深色主題（第 9 項，D-020）兩條線都合併回主分支後再做，因為會改到同樣的 App Shell、Header、座位圖與三頁的按鈕。
    - 內容：Prisma migration 加 `Editor`、`Setting`（含 `Setting` 那一列的 INSERT）；啟動時依 `INITIAL_EDITOR_EMAILS` 寫入初始編輯者；`route()` 對寫入方法檢查編輯者、回 403 `NOT_EDITOR`；`/api/state` 回傳 `me.isEditor` 與 `seatsPublished`；`/api/editors`、`/api/publish`、`/api/seats`；權限頁、導覽第 4 項、Header 的「只能檢視」徽章、三頁只能檢視時隱藏的操作、儲存佇列處理 403；座位安排頁的「發布」對話框；發布頁 `/seats`（重用座位圖元件，不能拖移與修改）。做法見 `docs/architecture.md` 第 7.1、7.3、8、9.3、10.3、11.5 節。
    - 照流程先由 test-writer 依 `docs/spec/permissions.md`、`README.md` 的 COM-R19、COM-R20、AUTH-R11～R15，以及 SEAT-R90、PPL-R86、EMP-R67 補測試。正式環境登入後預設只能檢視；測試工具登入的預設帳號是編輯者（寫進 `Editor`），既有會修改資料的測試不必改，只能檢視的情境另用一個帳號。
    - **部署這一版前，使用者要先在 aiborn 的環境變數設定 `INITIAL_EDITOR_EMAILS`**（承辦人的公司帳號，逗號分隔），否則上線後沒有人能修改資料。
11. 檢視者權限（D-026）：權限分成編輯者、檢視者與沒有權限三種身分。
    - 內容：
      - Prisma migration 把 `Editor` 改名為 `Member` 並加 `role`，既有的列都成為編輯者。
      - `route()` 的讀取檢查：預設要在權限名單上，`GET /api/seats` 只要登入；寫入時沒有權限回 `NO_ACCESS`、檢視者回 `NOT_EDITOR`。
      - API 從 `/api/editors` 改成 `/api/members`，新增 `PATCH` 改權限；最後一位編輯者不能移除也不能降級。
      - 權限頁改成一份名單，有權限選單、改權限的確認與移除的確認。
      - `(main)/layout.tsx` 在沒有權限時，於同一個網址畫「沒有權限」頁。
      - 儲存佇列與匯出處理 403 `NO_ACCESS`。
      - 做法見 `docs/architecture.md` 第 7.1、8、9.3、11.5 節。
    - 照流程先由 test-writer 依 `docs/spec/permissions.md` v1.2、`README.md` 第 2、8 節（AUTH-R11～R17、AUTH-AC15～AC27）更新與補測試。測試工具的預設帳號仍是編輯者；檢視者的情境改用以 `VIEWER` 寫進 `Member` 的帳號，另用一個不在名單上的帳號測沒有權限。
    - **部署這一版後**，名單上只有原本的編輯者，其他同仁會立刻看不到三頁；使用者部署前先準備好要加的檢視者，部署後馬上在權限頁加入。
12. 桌子可以新增、刪除、搬動，場地旁加暫存區（D-027）。
    - 資料：Prisma migration 給 `SeatTable` 加 `position`（unique，null 是暫存區）與 `stagedAt`，既有 30 桌 `position = id`；新增的桌由服務層取最大 id 加 1（從 31 起）。
    - 指令：座位異動指令的 `swap` 改成 `moveTable`（含 `expectedTableId` 防止多人衝突），新增 `createTable`、`deleteTable`；`restore` 的快照包含桌子的位置與被刪除的桌；暫存的桌不能入座。
    - 畫面：座位圖畫「未放桌」與暫存區；拖桌子的把手到位置或暫存區；桌次詳情加「移到暫存區」「刪除桌」；暫存的桌的詳情與「放到…」；「未放桌」的面板與「新增桌」；人員面板與參與人員頁的「暫存」徽章。
    - 連動：統計列、選擇桌次與桌次篩選只算場上的桌；自動排座跳過「未放桌」、不動暫存區；匯出「未放桌」空白、暫存區的人列在未入座；發布頁不顯示「未放桌」與暫存區。
    - 照流程先由 test-writer 依 `docs/spec/seating.md` v1.7（SEAT-R01、R04、R23、R35～R39、R57、R64、R69、R75～R78、R82、R84、R85、R90～R98，SEAT-AC21、AC30、AC107～AC128）、`auto-arrange.md`（ARR-AC23～25）、`export.md`（EXP-R24、EXP-AC24、25）、`participants.md`（PPL-AC91～93）、`permissions.md`（PRM-AC45）補測試，並更新用到 `swap` 的既有測試。
13. 座位操作可以復原與重做最近 20 步（D-028）：座位安排頁工具列加「復原」「重做」（Tooltip 寫那一步的提示，檢視者沒有）；前端的復原與重做紀錄（最多 20 步，重新整理、衝突後重新載入、被移除權限時清掉）；重做用 `restore` 回傳的快照；Sonner「已重做。」。照流程先由 test-writer 依 `docs/spec/seating.md` v1.8（SEAT-R76、R77、R79、R90、R99、R100，SEAT-AC129～AC138）補測試，並更新「只能復原最近一次」的既有測試。
14. 參與人員可以設定在發布頁只顯示「貴賓」（D-030）。
    - 資料：Prisma migration 給 `Participant` 加 `hideOnSeats`（預設 false）；契約、參與人員的新增與編輯 API、`/api/state` 帶這個欄位。勾選多位一次加入與匯入報名表不設、重複匯入不改。
    - 發布頁：`toPublishedTables` 把自己勾了、或所屬員工勾了的眷屬換成「貴賓」並標 `masked`，回應不含真實姓名與部門；`searchPublishedSeats` 略過 `masked`；部門標示與備註名稱不變。做法見 `docs/architecture.md` 第 7.1、11.5 節。
    - 參與人員頁：新增、編輯對話框三種類別的「素食」下方加勾選框（從員工名單「加入尾牙」也有）、眷屬跟著所屬員工的說明；標示欄加「只顯示貴賓」徽章。座位安排頁與匯出不變。
    - 照流程先由 test-writer 依 `docs/spec/permissions.md` v1.5（PRM-R26、R27、R30、R37，PRM-AC49～AC52）與 `participants.md` v1.7（PPL-R32、R87～R89，PPL-AC94～AC98）補測試。
15. 發布頁不顯示工作人員桌（D-031）：`PublishedSeating` 的 `tables` 只留場上的桌（`position` 不再是 null），另加 `staff`（只有顯示名稱與部門，不含勾了只顯示「貴賓」的人）；`searchPublishedSeats` 把工作人員排在最後、結果是「{顯示名稱}：工作人員」且沒有桌次可標示；發布頁元件拿掉工作人員桌的分支。照流程先由 test-writer 依 `docs/spec/permissions.md` v1.6（PRM-R24、R25、R27、R30、R31，PRM-AC24、AC29、AC33、AC53、AC54）更新與補測試。
16. 參與人員頁批次編輯標示與標示篩選（D-032）：表格加勾選欄、工具列加「編輯標示（{n} 位）」與標示篩選、編輯標示對話框；`PATCH /api/participants/bulk-marks`；資料庫不變。依 `docs/spec/participants.md` v1.8（PPL-R90～R95，PPL-AC99～AC104）。
17. 發布頁滑過名字顯示部門或單位／頭銜（D-033）：`PublishedPerson` 加 `affiliation`（部門，或外部貴賓的單位／頭銜；只顯示「貴賓」的人是空字串）；展開卡片有人的名單列滑過時加淡色底與 Tooltip，桌次名單每一位加第二行；搜尋不變、資料庫不變。照流程先由 test-writer 依 `docs/spec/permissions.md` v1.8（PRM-R26、R27、R37、R38，PRM-AC26、AC49、AC59～AC62）更新與補測試。
18. 全部測試通過。


## 7. 階段 4：上線

1. 使用者：OAuth 用戶端核准後在平台按「帶入環境變數」；設定 `ALLOWED_EMAIL_DOMAIN=program.com.tw`，以及第一位編輯者 `INITIAL_EDITOR_EMAILS`（D-021）。部署後在權限頁加入需要看排座資料的檢視者（D-026）。

2. 部署正式版，用公司帳號登入，再用非公司帳號確認會被擋。
3. 用 seed 匯入真實名單（D-007）：第一次部署的手動 ZIP 帶上 `prisma/seed-data/roster.csv`（通訊錄加「組別」欄）與 `registrations.csv`（Google 表單報名表），以及 `staff.csv`、`tables.csv`（D-015）；看 Log 的匯入摘要確認筆數、工作人員與七桌的備註名稱；成功後刪掉本機資料檔。再匯出座位表，和 2025 年的座位表比對版面。
4. 和承辦人實際演練一次完整排座，手機上也試一次。

## 8. 成本與注意事項

- 階段 2 同時有四條線，每條線各有寫測試、實作、跑測試的 agent，token 用量明顯比依序做高。
- `AGENTS.md` 規定 git 操作由使用者自己做：基準版 commit、各線 commit 與合併都由使用者執行，agent 只改工作目錄裡的檔案。
- 每個 worktree 都要各自 `npm ci`，會多佔一些磁碟空間與安裝時間。
