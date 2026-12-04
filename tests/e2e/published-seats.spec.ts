// 發布頁 /seats：docs/spec/permissions.md v1.4 第 2.3 節（版面、主題橫幅、工具列、搜尋、座位圖、桌次名單、未發布、狀態、手機）、
// 2.3.1（尾牙主題 token）、2.3.2（主題外觀）、PRM-R21～R34、第 4.3 節文案；驗收條件 PRM-AC23～AC36、PRM-AC45～AC48；
// 待確認 PRM-Q01（已報名但未入座的人搜尋自己 → 目前假設「找不到「{關鍵字}」。」）；
// docs/spec/README.md AUTH-R15、AUTH-AC20（發布頁也要登入，登入後回到 /seats）、COM-R18（發布頁固定用尾牙主題配色，不看這個瀏覽器的
// 淺色／深色選擇，也沒有介面配色鈕）；D-021。
// D-026（permissions.md v1.2 PRM-R21）：編輯者、檢視者與沒有權限的公司帳號看到的內容相同。PRM-AC23 是甲（編輯者）、丙（檢視者）與丁（沒有權限），
// PRM-AC24 是丙（檢視者）與丁（沒有權限）；驗收條件裡沒寫到權限的人不在名單上（沒有權限），所以 PRM-AC32 的丙用沒有權限的帳號。
// 其他發布頁的內容測試用檢視者（signInAsViewer），三種身分看到的相同。
// D-025（發布頁預設全部展開、搜尋框移進工具列、不顯示人數）：
// - 開啟或重新整理時全部展開（D-031 之後只有場上的桌）、比例 100%、場地圖水平置中、從最上方開始；展開狀態與比例都不記住（PRM-R25）。
// - 工具列新增「全部展開／全部收合」：收合換回圓形並適合視窗；展開回到開啟時的樣子。桌面一列依序是縮小、比例、放大、適合視窗、
//   搜尋框（320 px）、切換鈕；767 px 以下第一列是縮放與切換鈕、第二列是滿版搜尋框。搜尋結果在工具列下方、座位圖區上方（第 2.3 節）。
// - 座位圖、名單卡片、桌次名單與桌次的無障礙名稱都不顯示人數與「已滿」「超過」（PRM-R24、PRM-AC25、PRM-AC36）；
//   名單卡片的列只有座號與顯示名稱，沒有「賓」、兒童椅、素食徽章；空位列與空桌的虛線保留（PRM-AC26）。
// - 載入中是 30 張展開卡片形狀的 Skeleton（第 2.3 節「狀態」）。
// - 座位安排頁不變（seating.md）：「座位安排頁不變」那一組測試確認同一份資料在座位安排頁仍顯示人數與狀態。
// D-029（permissions.md v1.4，尾牙主題「THE BIGWIN」）：互動、版面順序、文案與無障礙名稱照 D-025，只換外觀、加上裝飾。
// - 整頁（含未發布、載入中）固定用尾牙主題配色，第一次繪製就是；不看這個瀏覽器選的淺色／深色，回到其他頁照舊（PRM-AC34、2.3.1）。
// - 最上方是滿版的主題橫幅（<header>，role banner）：英文小標、H1、標語，右邊是拉霸機（767 px 以下不顯示）（PRM-AC46）。
// - 座位圖區有金框與「SEATING CHART」金牌；展開卡片金底、紅色桌號牌；收合是金色籌碼；空桌沒有金底、維持虛線（PRM-AC46、2.3.2）。
// - 搜尋結果改成一張張票券，可以換行排列：順序由左到右、由上到下（同一列 x 遞增，換列時在上一張下面）（PRM-R31、PRM-AC28、PRM-AC47）。
//   原本「每位一行」（y 遞增）的檢查改成 expectTicketsInOrder，是規格改變，不是放寬。
// - 搜尋標示仍是 2 px --accent（主題的 --accent 是 #FFF3DC），另加光暈與閃爍的燈泡框；減少動態效果時不閃（PRM-AC47）。
// - 未發布是布幕面板；桌次名單的面板與 Dialog 用主題的 --popover，標頭紅底、標題是金色桌號牌（PRM-AC48）。
// - 載入中照常顯示主題橫幅與 H1（第 2.3 節「狀態」）。
// D-031（permissions.md v1.6 PRM-R24、PRM-R25、PRM-R27、PRM-R30～R32；PRM-AC24、AC29、AC33、AC53）：發布頁不畫工作人員桌。
// - 座位圖沒有 group「工作人員桌」，也沒有名稱以「工作人員桌」開頭的按鈕；控台下方（B 外那一欄的第 0 列，B4 桌正上方、和 B1 桌同一列）
//   那個位置空著：沒有桌次、沒有虛線框、沒有文字，看得到的是座位圖區的地板（--bigwin-floor）。不能開工作人員桌的名單。
// - 「全部展開」「全部收合」「適合視窗」與無障礙名稱的檢查只有場上的 30 桌；原本包含工作人員桌的檢查（名單卡片 10 列、圓形、
//   在座位圖區內、「工作人員桌・總務部」、金色籌碼、名單標題「工作人員桌」）依新規格改成「沒有工作人員桌」，不是放寬。
// - 搜尋工作人員：票券「{顯示名稱}：工作人員」，存根是「工作人員」；排在所有桌次的結果之後；工作人員沒有桌次，結果只有工作人員時
//   座位圖不標示也不捲動。同名區分也跨工作人員（「王小明（研發一部）：B4 桌」「王小明（總務部）：工作人員」）。
// - 伺服器回傳的資料（GET /api/seats）沒有工作人員桌（tables 沒有 id 0），工作人員在 staff（{ displayName, group }）。
// - 座位安排頁的工作人員桌不變（「座位安排頁不變」那一組）。PRM-AC54（勾了只顯示「貴賓」的工作人員）在 published-seats-masked.spec.ts。
// 主題裝飾的掛勾（data-bigwin-decor、燈泡框的 ::after）見 helpers/permissions-page.ts 開頭。「金色」「紅色」從計算後的
// background-image（漸層裡的色標）或底色判斷色調（surfaceTone），不比對漸層的實際色碼（規格只寫了 token 名稱）。
// 桌號（D-019）：測試資料用內部編號（1 = B1、2 = A1、3 = B4、5 = B10、6 = B13、7 = B2、9 = B8、12 = B3、17 = A3），畫面上用桌號。
// 座位圖、桌次、工具列與桌次名單的無障礙結構和座位安排頁相同（helpers/seating-page.ts 開頭）；發布頁的其他假設見 helpers/permissions-page.ts 開頭。
// 另外假設：region「座位圖」本身（或它裡面第一個 overflow 是 auto、scroll 的元素）是座位圖區的捲動容器，「水平置中」「從最上方開始」
// 用它的 scrollLeft、scrollTop 判斷；地標「舞台」在 A 內、B 內兩欄上方（seating.md 2.1.4），正好在場地圖左右的正中間。
import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { CODES_IN_LIST_ORDER } from '../helpers/table-codes';
import { BING, DING, signIn, signInAsViewer, signInWithoutAccess, VIEWER_USER } from './helpers/auth';
import { expectNoHorizontalScroll, fetchFromPage, isMobileWidth, requireBaseURL } from './helpers/page-checks';
import { STAFF_TABLE, withDb } from './helpers/participants-db';
import { setNoteName, setPublished } from './helpers/permissions-db';
import {
  BIGWIN_SUBTITLE,
  BIGWIN_SUBTITLE_MOBILE,
  BIGWIN_TAGLINE,
  CHART_PLATE_TEXT,
  chartPlate,
  CHECK_PATH,
  CURTAIN_TAGLINE,
  gotoSeats,
  notFoundLine,
  NOT_PUBLISHED,
  notPublishedPanel,
  recordWrites,
  resultLine,
  resultList,
  resultTickets,
  SEATS_TITLE,
  seatSearch,
  seatsBanner,
  slotReels,
  ticketOf,
  ticketStub,
} from './helpers/permissions-page';
import {
  blankPointIn,
  cardRows,
  circleBadge,
  detailRows,
  dragAndDrop,
  expandAll,
  expectRoster,
  expectSameBadgePlace,
  hasBorderColor,
  hasDashedBorder,
  isInside,
  landmark,
  mapTable,
  openSeating,
  openTableDetail,
  peoplePanel,
  seatMap,
  showMap,
  staffDetail,
  staffTable,
  styleOfText,
  tableButton,
  tableDetail,
  tokenColor,
  toolbarButton,
  TRIANGLE_ALERT_PATH,
  zoomText,
  zoomToCompact,
  zoomToRegular,
  zoomValue,
  type CircleBadge,
} from './helpers/seating-page';
import {
  anyThemeButton,
  backgroundAt,
  BIGWIN_FOREGROUND,
  blockAppScripts,
  chooseTheme,
  expectBigwinFirstFrame,
  expectBigwinPage,
  expectedPageColors,
  expectFirstFrame,
  expectPageTheme,
  htmlTheme,
  lookOf,
  pageColors,
  recordFirstFrame,
} from './helpers/theme-page';

const B1 = 1;
const A1 = 2;
const B4 = 3;
const B10 = 5;
const B13 = 6;
const B2 = 7;
const B8 = 9;
const B3 = 12;
const A3 = 17;

/** B10 桌：10 位研發一部的員工，沒有備註名稱（PRM-AC25、PRM-AC36） */
const B10_NAMES = Array.from({ length: 10 }, (_, i) => `研一同仁${i + 1}`);
/** B13 桌：11 位外部貴賓（participants-db 的 fillTable：「佔位貴賓6-{序號}」），部門標示是「貴賓」 */
const B13_NAMES = Array.from({ length: 11 }, (_, i) => `佔位貴賓${B13}-${i + 1}`);

const desktopOnly = (page: Page) => test.skip(isMobileWidth(page), '桌面才有滑過的 Tooltip、拖移與鍵盤');

/**
 * 驗收條件的資料：B4 桌依序是王小明（研發一部，分機 1234、素食、備註「需要靠走道」）、王小明_眷屬（配偶、兒童椅）、林董（外部貴賓，測試科技 董事長）；
 * B2 桌備註名稱「主桌」、張主任（研發一部）；B10 桌 10 位研發一部的員工；B13 桌 11 位外部貴賓；B8 桌沒有人；
 * 工作人員是陳大華（總務部）與 9 位工作人員（總務部，「工作人員1」～「工作人員9」），共 10 位（座位安排頁的工作人員桌已滿；
 * 發布頁不畫工作人員桌，工作人員只用在搜尋，D-031）；陳大文已報名但未入座。已發布。
 */
async function seedSeats(published = true) {
  await withDb(async (db) => {
    await db.reset();
    const { participantId: wang } = await db.registerNew(
      { name: '王小明', department: '研發一部', extension: '1234' },
      { tableId: B4, vegetarian: true, note: '需要靠走道' },
    );
    await db.dependent(wang, { relation: '配偶', childSeat: true, tableId: B4 });
    await db.guest('林董', { organization: '測試科技 董事長', tableId: B4 });
    await db.registerNew({ name: '張主任', department: '研發一部' }, { tableId: B2 });
    for (const name of B10_NAMES) await db.registerNew({ name, department: '研發一部' }, { tableId: B10 });
    await db.fillTable(B13, 11);
    await db.registerNew({ name: '陳大華', department: '總務部' }, { tableId: STAFF_TABLE });
    await db.fillStaff(9);
    await db.registerNew({ name: '陳大文', department: '研發一部' });
  });
  await setNoteName(B2, '主桌');
  await setPublished(published);
}

/** 檢視者登入（VIEWER_USER，以 VIEWER 寫進權限名單） */
async function asViewer(context: BrowserContext, baseURL: string | undefined) {
  await signInAsViewer(context, requireBaseURL(baseURL));
}

/** 沒有權限的同仁（丁，不在權限名單上）登入 */
async function asNoAccess(context: BrowserContext, baseURL: string | undefined) {
  await signInWithoutAccess(context, requireBaseURL(baseURL), DING);
}

/** 開已發布的 /seats，等座位圖量好大小、工具列顯示比例（畫好、可以操作）之後才繼續 */
async function openSeatsMap(page: Page) {
  await gotoSeats(page);
  await expect(seatMap(page)).toBeVisible();
  await expect(zoomText(page)).toBeVisible();
}

/** 重新整理已發布的 /seats，等座位圖畫好 */
async function reloadSeats(page: Page) {
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
  await expect(seatMap(page)).toBeVisible();
  await expect(zoomText(page)).toBeVisible();
}

/** 按「全部收合」：換回圓形並適合視窗，按鈕變「全部展開」（PRM-R25） */
async function collapseAll(page: Page) {
  await toolbarButton(page, '全部收合').click();
  await expect(toolbarButton(page, '全部展開')).toBeVisible();
}

/** 「全部展開」／「全部收合」（文字依目前狀態切換） */
const toggleButton = (page: Page) => page.getByRole('button', { name: /^全部(展開|收合)$/ });

/** 頁面左右留白：內容全寬，左右 24 px（767 px 以下 16 px，第 2.3 節「版面」） */
const sideOf = (page: Page) => (isMobileWidth(page) ? 16 : 24);

/** 元素畫面上的文字，去掉所有空白（換行、空格） */
const textOf = async (loc: Locator) => (await loc.innerText()).replace(/\s+/g, '');

/** 元素畫面上的第一行文字 */
const firstLine = async (loc: Locator) =>
  (await loc.innerText())
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line) ?? '';

/** 人數與狀態的寫法：「{n}/10」（含桌次名單副標「{n}/10 人」）、「已滿」「超過」；D-025 之後發布頁都不顯示 */
const COUNT_OR_STATUS = /\d+\s*\/\s*10|已滿|超過/;

/**
 * 搜尋結果的票券依序排列（第 2.3 節「搜尋」、PRM-R31、D-029）：list「搜尋結果」正好有這幾張、依這個順序；
 * 畫面上由左到右、由上到下：和上一張在同一列時在它右邊，換列時在它下面。每張的文字（含視覺上隱藏的「：」）正好是給的文字。
 * D-029 之前是「每位一行」（y 遞增）；票券可以換行排列後，同一列的票券 y 相同，所以改成這個檢查（規格改變，不是放寬）。
 */
async function expectTicketsInOrder(page: Page, tickets: readonly string[]) {
  for (const t of tickets) await expect(resultLine(page, t), `票券「${t}」`).toBeVisible();
  await expect(resultTickets(page), '每位一張票券').toHaveCount(tickets.length);
  const texts = (await resultTickets(page).allTextContents()).map((s) => s.replace(/\s+/g, ' ').trim());
  expect(texts, '票券的順序').toEqual([...tickets]);
  let prev: Named | null = null;
  for (let i = 0; i < tickets.length; i++) {
    const name = tickets[i] ?? '';
    const box = await boxOf(resultTickets(page).nth(i), `票券「${name}」`);
    if (prev) {
      if (sameRow(prev.box, box)) {
        expect(box.x, `「${name}」和「${prev.name}」在同一列，要在它右邊`).toBeGreaterThanOrEqual(prev.box.x + prev.box.width - 1);
      } else {
        expect(box.y, `「${name}」換到下一列，要在「${prev.name}」下面`).toBeGreaterThanOrEqual(prev.box.y + prev.box.height - 1);
      }
    }
    prev = { name, box };
  }
}

const highlighted = (page: Page, n: number) => hasBorderColor(page, mapTable(page, n), '--accent', '2px');

/**
 * 以 2 px --accent 標示的桌次（group 的名稱，例如「B4 桌」）。逐桌檢查每個元素，
 * 不用 hasBorderColor(seatMap)：展開卡片的元素超過 subtreeStyles 的 600 個上限，整個座位圖一起查會漏掉後面的桌次。
 */
async function highlightedTables(page: Page): Promise<string[]> {
  const accent = await tokenColor(page, '--accent');
  return seatMap(page).evaluate(
    (root, color) =>
      Array.from(root.querySelectorAll('[role="group"]'))
        .filter((group) =>
          [group, ...Array.from(group.querySelectorAll('*'))].some((el) => {
            const s = getComputedStyle(el);
            return s.borderTopColor === color && s.borderTopStyle !== 'none' && s.borderTopWidth === '2px';
          }),
        )
        .map(
          (group) =>
            group.getAttribute('aria-label') ??
            (group.getAttribute('aria-labelledby') ?? '')
              .split(/\s+/)
              .map((id) => document.getElementById(id)?.textContent ?? '')
              .join(' ')
              .trim(),
        ),
    accent,
  );
}

// ---- 版面量測

type Box = { x: number; y: number; width: number; height: number };
type Named = { name: string; box: Box };

async function boxOf(loc: Locator, label: string): Promise<Box> {
  const box = await loc.boundingBox();
  if (!box) throw new Error(`量不到${label}`);
  return box;
}

/** 兩個元素在同一列：上下範圍重疊超過較矮那個的一半 */
function sameRow(a: Box, b: Box): boolean {
  const overlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return overlap > Math.min(a.height, b.height) / 2;
}

/** 這幾個元素在同一列，由左到右依序排列 */
function expectRowInOrder(items: readonly Named[], label: string) {
  const first = items[0];
  if (!first) throw new Error(`${label}：沒有要比較的元素`);
  for (let i = 1; i < items.length; i++) {
    const prev = items[i - 1]!;
    const item = items[i]!;
    expect(sameRow(first.box, item.box), `${label}：「${item.name}」和「${first.name}」在同一列`).toBe(true);
    expect(item.box.x, `${label}：「${item.name}」在「${prev.name}」右邊`).toBeGreaterThanOrEqual(prev.box.x + prev.box.width - 1);
  }
}

/** 工具列各項的位置：縮小、比例、放大、適合視窗、搜尋框、「全部展開／全部收合」 */
async function toolbarBoxes(page: Page) {
  return {
    zoomOut: await boxOf(toolbarButton(page, '縮小'), '縮小'),
    pct: await boxOf(zoomText(page), '比例'),
    zoomIn: await boxOf(toolbarButton(page, '放大'), '放大'),
    fit: await boxOf(toolbarButton(page, '適合視窗'), '適合視窗'),
    search: await boxOf(seatSearch(page), '搜尋框'),
    toggle: await boxOf(toggleButton(page), '全部展開／全部收合'),
  };
}

/** 工具列（含搜尋框）最下緣 */
const toolbarBottom = (bar: Record<string, Box>) => Math.max(...Object.values(bar).map((b) => b.y + b.height));

/** 搜尋結果（或找不到的提示）在工具列下方、座位圖區上方，從頁面左邊開始（第 2.3 節「搜尋」、D-025） */
async function expectBetweenToolbarAndMap(page: Page, loc: Locator, side: number, label: string) {
  await expect(loc, label).toBeVisible();
  const box = await boxOf(loc, label);
  const bottom = toolbarBottom(await toolbarBoxes(page));
  const map = await boxOf(seatMap(page), '座位圖區');
  expect(box.y, `${label}在工具列（含搜尋框）下方`).toBeGreaterThanOrEqual(bottom - 1);
  expect(box.y + box.height, `${label}在座位圖區上方`).toBeLessThanOrEqual(map.y + 1);
  expect(Math.abs(box.x - side), `${label}從頁面左邊開始（左邊留 ${side} px，量到 ${box.x.toFixed(1)} px）`).toBeLessThanOrEqual(2);
}

// ---- 座位圖的捲動位置與開啟時的樣子（PRM-R25、D-025）

/** 座位圖區的捲動位置（region「座位圖」本身，或它裡面第一個可以捲動的元素） */
async function mapScroll(page: Page) {
  return seatMap(page).evaluate((root) => {
    const scrolls = (el: Element) => /(auto|scroll)/.test(`${getComputedStyle(el).overflowX} ${getComputedStyle(el).overflowY}`);
    const el = scrolls(root) ? root : (Array.from(root.querySelectorAll('*')).find(scrolls) ?? root);
    return { left: el.scrollLeft, top: el.scrollTop, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
  });
}

/** 把座位圖區捲到指定位置（模擬使用者平移；超出範圍時瀏覽器會停在邊上） */
async function scrollMapTo(page: Page, to: { left: number; top: number }) {
  await seatMap(page).evaluate((root, p) => {
    const scrolls = (el: Element) => /(auto|scroll)/.test(`${getComputedStyle(el).overflowX} ${getComputedStyle(el).overflowY}`);
    const el = scrolls(root) ? root : (Array.from(root.querySelectorAll('*')).find(scrolls) ?? root);
    el.scrollTo(p.left, p.top);
  }, to);
}

/** 場地圖水平置中（scrollLeft 約為可左右捲動距離的一半）、從最上方開始（scrollTop 為 0） */
async function expectCenteredAtTop(page: Page, label: string) {
  await expect
    .poll(
      async () => {
        const s = await mapScroll(page);
        return Math.abs(s.left - (s.scrollWidth - s.clientWidth) / 2);
      },
      { message: `${label}：場地圖水平置中（scrollLeft 約為 (scrollWidth - clientWidth) / 2）` },
    )
    .toBeLessThanOrEqual(4);
  const s = await mapScroll(page);
  expect(s.scrollWidth, `${label}：100% 的場地圖比座位圖區寬，置中要靠捲動位置`).toBeGreaterThan(s.clientWidth);
  expect(s.top, `${label}：從最上方開始`).toBeLessThanOrEqual(1);
}

/** 看得到舞台：上下完整在座位圖區內；左右看得到的寬度是舞台寬與座位圖區寬中較小的那個，而且舞台在座位圖區的正中間 */
async function expectStageVisible(page: Page, label: string) {
  const stage = await boxOf(landmark(page, '舞台'), '舞台');
  const area = await boxOf(seatMap(page), '座位圖區');
  const shown = Math.min(stage.x + stage.width, area.x + area.width) - Math.max(stage.x, area.x);
  expect(shown, `${label}：看得到舞台（左右看得到 ${shown.toFixed(1)} px）`).toBeGreaterThanOrEqual(Math.min(stage.width, area.width) - 24);
  expect(stage.y, `${label}：舞台的上緣在座位圖區內`).toBeGreaterThanOrEqual(area.y - 1);
  expect(stage.y + stage.height, `${label}：舞台的下緣在座位圖區內`).toBeLessThanOrEqual(area.y + area.height + 1);
  const offCenter = stage.x + stage.width / 2 - (area.x + area.width / 2);
  expect(Math.abs(offCenter), `${label}：舞台在座位圖區左右的正中間（差 ${offCenter.toFixed(1)} px）`).toBeLessThanOrEqual(12);
}

/** 發布頁沒有工作人員桌（PRM-R24、D-031）：座位圖沒有 group「工作人員桌」，也沒有名稱以「工作人員桌」開頭的按鈕 */
async function expectNoStaffTable(page: Page, label: string) {
  await expect(staffTable(page), `${label}：沒有工作人員桌`).toHaveCount(0);
  await expect(seatMap(page).getByRole('group', { name: /工作人員/ }), `${label}：沒有名稱含「工作人員」的桌次`).toHaveCount(0);
  await expect(seatMap(page).getByRole('button', { name: /^工作人員桌/ }), `${label}：沒有工作人員桌的按鈕`).toHaveCount(0);
}

/** 30 桌都是名單卡片：10 列（B13 桌 11 位，12 列）；沒有工作人員桌（D-031） */
async function expectAllCards(page: Page, label: string) {
  for (const code of CODES_IN_LIST_ORDER) {
    await expect(cardRows(page, code), `${label}：${code} 桌是名單卡片`).toHaveCount(code === 'B13' ? 12 : 10);
  }
  await expectNoStaffTable(page, label);
}

/** 30 桌都是圓形：沒有名單列；沒有工作人員桌（D-031） */
async function expectAllCircles(page: Page, label: string) {
  for (const code of CODES_IN_LIST_ORDER) {
    await expect(cardRows(page, code), `${label}：${code} 桌是圓形（沒有名單列）`).toHaveCount(0);
  }
  await expectNoStaffTable(page, label);
  const round = await tableButton(page, B4).evaluate(
    (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) >= (el as HTMLElement).offsetWidth / 2 - 1,
  );
  expect(round, `${label}：B4 桌是圓形`).toBe(true);
}

/** 30 桌都在座位圖區內（適合視窗，SEAT-R64；發布頁沒有工作人員桌，D-031） */
async function expectAllInside(page: Page, label: string) {
  const area = await boxOf(seatMap(page), '座位圖區');
  for (const code of CODES_IN_LIST_ORDER) {
    expect(await isInside(mapTable(page, code), area), `${label}：${code} 桌在座位圖區內`).toBe(true);
  }
}

/** 開啟時的樣子（PRM-R25、PRM-AC33）：30 桌全部展開（沒有工作人員桌）、比例 100%、按鈕「全部收合」、水平置中、從最上方開始、看得到舞台 */
async function expectOpeningState(page: Page, label: string) {
  await expect.poll(() => zoomValue(page), { message: `${label}：比例 100%` }).toBe(100);
  await expect(toolbarButton(page, '全部收合'), `${label}：按鈕是「全部收合」`).toBeVisible();
  await expect(toolbarButton(page, '全部展開'), `${label}：沒有「全部展開」`).toHaveCount(0);
  await expectAllCards(page, label);
  await expectCenteredAtTop(page, label);
  await expectStageVisible(page, label);
}

/** 整頁畫面上的文字、30 桌按鈕的無障礙名稱與描述，都沒有人數與「已滿」「超過」（PRM-R24、D-025；沒有工作人員桌，D-031） */
async function expectNoCounts(page: Page, label: string) {
  expect(await page.locator('body').innerText(), `${label}：畫面上的文字`).not.toMatch(COUNT_OR_STATUS);
  const buttons = CODES_IN_LIST_ORDER.map((code) => ({ name: `${code} 桌`, loc: tableButton(page, code) }));
  await expectNoStaffTable(page, label);
  for (const { name, loc } of buttons) {
    await expect(loc, `${label}：${name}的按鈕`).toHaveCount(1);
    await expect(loc, `${label}：${name}的無障礙名稱`).not.toHaveAccessibleName(COUNT_OR_STATUS);
    await expect(loc, `${label}：${name}的無障礙描述`).not.toHaveAccessibleDescription(COUNT_OR_STATUS);
  }
}

/**
 * 精簡顯示的圓形裡的桌號：文字正好是桌號、沒有被截斷、在圓形裡。用 circleBadge 量（找文字正好是 code 的元素；
 * 桌號沒有底色，量到的就是桌號文字本身），長度是未縮放的版面 px，回傳給標示前後比較位置與寬度。
 */
async function expectWholeCode(page: Page, n: number, code: string, label: string): Promise<CircleBadge> {
  const m = await circleBadge(page, n, code);
  if (!m) throw new Error(`${label}：${code} 桌的圓形裡找不到桌號「${code}」`);
  expect(m.text, `${label}：桌號`).toBe(code);
  expect(m.scrollWidth, `${label}：桌號「${code}」被截斷（文字要 ${m.scrollWidth} px，只有 ${m.clientWidth} px）`).toBeLessThanOrEqual(
    m.clientWidth,
  );
  // 圓形左右的邊框加內距相同：內容框左緣加右緣就是圓形的寬
  const circleWidth = m.contentLeft + m.contentRight;
  expect(m.x, `${label}：桌號超出圓形左緣`).toBeGreaterThanOrEqual(-0.5);
  expect(m.x + m.width, `${label}：桌號超出圓形右緣`).toBeLessThanOrEqual(circleWidth + 0.5);
  return m;
}

/** 開 from 桌的名單，再換成 to 桌：桌面直接點另一桌；手機的名單是 Dialog，先關掉再點。回傳 to 桌的名單 */
async function switchDetail(page: Page, from: number, to: number, label: string): Promise<Locator> {
  const first = await openTableDetail(page, from);
  if (isMobileWidth(page)) {
    await first.getByRole('button', { name: '關閉' }).first().click();
    await expect(tableDetail(page, from), `${label}：按關閉鈕關閉`).toHaveCount(0);
    await tableButton(page, to).click();
  } else {
    await tableButton(page, to).click();
    await expect(tableDetail(page, from), `${label}：點另一桌換成那一桌`).toHaveCount(0);
  }
  const second = tableDetail(page, to);
  await expect(second, label).toBeVisible();
  return second;
}

/** 桌次名單開著就按關閉鈕關掉 */
async function closeDetailIfOpen(page: Page, n: number) {
  const detail = tableDetail(page, n);
  if (await detail.isVisible()) {
    await detail.getByRole('button', { name: '關閉' }).first().click();
    await expect(detail).toHaveCount(0);
  }
}

/**
 * 30 桌的中心點，換成 0～1 的相對位置（不受縮放比例影響）。發布頁沒有工作人員桌（D-031），兩頁都只量 30 桌；
 * 工作人員桌在 B 外那一欄的第 0 列（和 B1、A1 同一列、和 B4 同一欄），不在 30 桌的範圍外，拿掉它不改變相對位置的基準。
 */
async function normalizedCenters(page: Page): Promise<Map<string, { x: number; y: number }>> {
  const names = CODES_IN_LIST_ORDER.map((c) => `${c} 桌`);
  const raw = new Map<string, { x: number; y: number }>();
  for (const name of names) {
    const box = await seatMap(page).getByRole('group', { name, exact: true }).boundingBox();
    if (!box) throw new Error(`量不到 ${name}`);
    raw.set(name, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  }
  const xs = [...raw.values()].map((p) => p.x);
  const ys = [...raw.values()].map((p) => p.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return new Map([...raw].map(([name, p]) => [name, { x: (p.x - minX) / (maxX - minX), y: (p.y - minY) / (maxY - minY) }]));
}

/**
 * 工作人員桌原本的位置（seating.md 2.1.4：B 外那一欄的第 0 列，也就是控台下方、B4 桌正上方，和 B1 桌同一列）的中心點：
 * x 取 B4 桌的中心、y 取 B1 桌的中心。
 */
async function staffSpot(page: Page): Promise<{ x: number; y: number }> {
  const b4 = await boxOf(mapTable(page, B4), 'B4 桌');
  const b1 = await boxOf(mapTable(page, B1), 'B1 桌');
  return { x: b4.x + b4.width / 2, y: b1.y + b1.height / 2 };
}

/**
 * 工作人員桌原本的位置空著（PRM-R24、PRM-AC29，D-031）：這一點在座位圖區內；最上層的元素不在任何桌次（group）裡；
 * 蓋住這一點、而且裡面沒有桌次的元素（也就是不是包住整張場地圖的容器）都沒有虛線框、沒有文字；看到的底色是地板 --bigwin-floor。
 */
async function expectStaffSpotEmpty(page: Page, label: string) {
  const spot = await staffSpot(page);
  const area = await boxOf(seatMap(page), '座位圖區');
  expect(
    spot.x >= area.x && spot.x <= area.x + area.width && spot.y >= area.y && spot.y <= area.y + area.height,
    `${label}：工作人員桌原本的位置在座位圖區內，才量得到`,
  ).toBe(true);
  const found = await seatMap(page).evaluate((root, p) => {
    const top = document.elementFromPoint(p.x, p.y);
    const covering = [root, ...Array.from(root.querySelectorAll('*'))].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
    });
    const marks = covering
      .filter((el) => !el.querySelector('[role="group"]') && !el.closest('[role="group"]'))
      .map((el) => {
        const s = getComputedStyle(el);
        const dashed = [s.borderTopStyle, s.borderRightStyle, s.borderBottomStyle, s.borderLeftStyle].some((v) => v === 'dashed' || v === 'dotted');
        return { tag: el.tagName, dashed, text: ((el as HTMLElement).innerText ?? '').trim(), label: el.getAttribute('aria-label') ?? '' };
      });
    return {
      inMap: !!top && root.contains(top),
      inGroup: !!top?.closest('[role="group"]'),
      groupsCovering: covering.filter((el) => el.getAttribute('role') === 'group').map((el) => el.getAttribute('aria-label') ?? el.textContent ?? ''),
      marks,
    };
  }, spot);
  expect(found.inMap, `${label}：工作人員桌原本的位置最上層是座位圖區裡的元素`).toBe(true);
  expect(found.inGroup, `${label}：工作人員桌原本的位置沒有桌次`).toBe(false);
  expect(found.groupsCovering, `${label}：沒有任何桌次蓋到工作人員桌原本的位置`).toEqual([]);
  for (const m of found.marks) {
    expect(m.dashed, `${label}：工作人員桌原本的位置沒有虛線框（${m.tag}${m.label ? ` ${m.label}` : ''}）`).toBe(false);
    expect(m.text, `${label}：工作人員桌原本的位置沒有文字（${m.tag}）`).toBe('');
  }
  expect(await backgroundAt(page, spot), `${label}：工作人員桌原本的位置看得到地板（--bigwin-floor）`).toBe(FLOOR);
}

// ---- 尾牙主題「THE BIGWIN」的外觀（第 2.3 節、2.3.1、2.3.2，D-029）

/** 2.3.1 表上的色碼 */
const INK = '#4A0610'; // --bigwin-ink：金底上的文字
const INK_MUTED = '#8E0B1F'; // --bigwin-ink-muted：座號、部門與空位
const TABLE_EDGE = '#FFF1BF'; // --bigwin-table-edge：展開卡片與籌碼的 1 px 邊框
const STAGE_FOREGROUND = '#4A3424'; // --bigwin-stage-foreground：舞台的字
const PINK = '#F6A9B8'; // --bigwin-pink：標語
const PRIMARY = '#F7CB5E'; // --primary：英文小標、搜尋框邊框
const MUTED = '#4A3F3F'; // --muted：領獎區、控台、名單的空位列
const MUTED_FOREGROUND = '#D8B7A6'; // --muted-foreground：次要文字、空桌
const CARD = '#2A0B11'; // --card：搜尋結果票券
const POPOVER = '#3B0A14'; // --popover：桌次名單、Dialog、Tooltip
const FLOOR = '#1C1012'; // --bigwin-floor：座位圖區底色
/** 字型名稱：直接寫 "Playfair Display"，或用 next/font 時的 "__Playfair_Display_…" 都算 */
const PLAYFAIR = /Playfair[ _]Display/i;
/** lucide armchair 圖示特有的 path（未發布的招牌） */
const ARMCHAIR_PATH = 'M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3';

/** 計算後的 CSS 顏色（Chrome 會把 color-mix 的結果寫成 color(srgb …) 或 oklab(…)，不能直接比字串） */
const COLOR_FN = /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)/g;

type Rgba = { r: number; g: number; b: number; a: number };
type Tone = 'red' | 'gold' | 'other';

/** 在瀏覽器裡用 canvas 把 CSS 顏色換成 0–255 的 RGB 與透明度（看不懂的顏色是全透明） */
async function rgbaOf(page: Page, css: readonly string[]): Promise<Rgba[]> {
  if (!css.length) return [];
  return page.evaluate((list) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('瀏覽器沒有 canvas 2D');
    return list.map((value) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return { r: d[0] ?? 0, g: d[1] ?? 0, b: d[2] ?? 0, a: (d[3] ?? 0) / 255 };
    });
  }, [...css]);
}

/** 這個顏色疊在白底上的結果（不透明，沒有預乘透明度的誤差）：用來比對半透明的底色 */
async function overWhite(page: Page, css: string): Promise<[number, number, number]> {
  return page.evaluate((value) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('瀏覽器沒有 canvas 2D');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0] as [number, number, number];
  }, css);
}

const toHex = (c: Rgba) => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** 計算後的不透明顏色換成 '#RRGGBB' */
async function hexIn(page: Page, css: string): Promise<string> {
  const [c] = await rgbaOf(page, [css]);
  return c ? toHex(c) : css;
}

/**
 * 一組顏色（不透明度 0.5 以上的才算）的平均色調：紅（--bigwin-plate、深紅光環、深紅字）、金（--bigwin-gold、--bigwin-table、--bigwin-chip、
 * --bigwin-stage）或其他。規格只寫了漸層的 token 名稱，沒有色碼，所以只分色調、不比對實際數值。
 */
function toneOf(colors: readonly Rgba[]): Tone | null {
  const solid = colors.filter((c) => c.a >= 0.5);
  if (!solid.length) return null;
  const avg = (k: 'r' | 'g' | 'b') => solid.reduce((sum, c) => sum + c[k], 0) / solid.length;
  const [r, g, b] = [avg('r'), avg('g'), avg('b')];
  if (r >= 60 && g <= r * 0.45 && b <= r * 0.6) return 'red';
  if (r >= 150 && g >= r * 0.6 && b <= g * 0.9) return 'gold';
  return 'other';
}

const STYLE_KEYS = [
  'backgroundImage',
  'backgroundColor',
  'borderTopWidth',
  'borderTopStyle',
  'borderTopColor',
  'borderTopLeftRadius',
  'borderBottomWidth',
  'borderBottomStyle',
  'borderBottomColor',
  'boxShadow',
  'outlineStyle',
  'outlineWidth',
  'outlineColor',
  'color',
  'fontSize',
  'lineHeight',
  'fontWeight',
  'fontStyle',
  'fontFamily',
  'letterSpacing',
] as const;
type Styles = Record<(typeof STYLE_KEYS)[number], string>;

/** 背景的色調：有漸層時看漸層裡的色標（看不出來再看底色），沒有漸層時看底色；沒有底色時是 null */
async function surfaceTone(page: Page, s: Pick<Styles, 'backgroundImage' | 'backgroundColor'>): Promise<Tone | null> {
  if (s.backgroundImage.includes('gradient')) {
    const tone = toneOf(await rgbaOf(page, s.backgroundImage.match(COLOR_FN) ?? []));
    if (tone) return tone;
  }
  if (s.backgroundColor === 'rgba(0, 0, 0, 0)' || s.backgroundColor === 'transparent') return null;
  return toneOf(await rgbaOf(page, [s.backgroundColor]));
}

/** 外圈 3 px 的光環（box-shadow 0 0 0 3px，或 3 px 的 outline）的顏色 */
async function ringsOf(page: Page, s: Styles): Promise<Rgba[]> {
  const shadows = [...s.boxShadow.matchAll(new RegExp(`(${COLOR_FN.source}) 0px 0px 0px 3px`, 'g'))].map((m) => m[1] ?? '');
  const outline = s.outlineStyle !== 'none' && s.outlineWidth === '3px' ? [s.outlineColor] : [];
  return (await rgbaOf(page, [...shadows, ...outline])).filter((c) => c.a > 0);
}

/** 元素本身的計算樣式 */
async function stylesOf(loc: Locator): Promise<Styles> {
  const v = await loc.first().evaluate(
    (el, keys) => {
      const s = getComputedStyle(el) as unknown as Record<string, string>;
      return Object.fromEntries(keys.map((k) => [k, String(s[k] ?? '')]));
    },
    [...STYLE_KEYS],
  );
  return v as Styles;
}

/** loc 裡（含本身）每個元素的計算樣式，依文件順序（一張桌次或一張票券的元素不多） */
async function stylesInside(loc: Locator): Promise<Styles[]> {
  const v = await loc.first().evaluate(
    (root, keys) =>
      [root, ...Array.from(root.querySelectorAll('*'))].slice(0, 400).map((el) => {
        const s = getComputedStyle(el) as unknown as Record<string, string>;
        return Object.fromEntries(keys.map((k) => [k, String(s[k] ?? '')]));
      }),
    [...STYLE_KEYS],
  );
  return v as Styles[];
}

/** 外框：loc 裡（含本身）依文件順序第一個有邊框的元素，也就是最外層的框（展開卡片、圓形籌碼、票券） */
async function frameOf(loc: Locator, label: string): Promise<Styles> {
  const frame = (await stylesInside(loc)).find((s) => s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0);
  if (!frame) throw new Error(`${label}：找不到有邊框的外框`);
  return frame;
}

/** loc 裡（含本身）有沒有符合 match 的 3 px 光環 */
async function hasRing(page: Page, loc: Locator, match: (c: Rgba) => boolean): Promise<boolean> {
  for (const s of await stylesInside(loc)) if ((await ringsOf(page, s)).some(match)) return true;
  return false;
}
const isRed = (c: Rgba) => toneOf([c]) === 'red';
const isForeground = (c: Rgba) => toHex(c) === BIGWIN_FOREGROUND;

/** loc 裡（含本身）有沒有這個色調的底（漸層或底色），或這個色調的邊框 */
async function hasTone(page: Page, loc: Locator, tone: Tone): Promise<boolean> {
  for (const s of await stylesInside(loc)) {
    if ((await surfaceTone(page, s)) === tone) return true;
    if (s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0 && toneOf(await rgbaOf(page, [s.borderTopColor])) === tone) return true;
  }
  return false;
}

/** 元素（或往上最多 4 層）第一個有底（漸層或底色）的元素的背景：地標的底色可能在文字外面那一層 */
async function nearestSurface(loc: Locator): Promise<Pick<Styles, 'backgroundImage' | 'backgroundColor'>> {
  return loc.first().evaluate((el) => {
    let n: Element | null = el;
    for (let i = 0; n && i < 5; i++, n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== 'none' || (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent')) {
        return { backgroundImage: s.backgroundImage, backgroundColor: s.backgroundColor };
      }
    }
    return { backgroundImage: 'none', backgroundColor: 'rgba(0, 0, 0, 0)' };
  });
}

/** scope 裡自己的文字（直接的文字節點合起來，去掉前後空白）正好是 text 的元素的樣式；找不到時丟出錯誤 */
async function ownText(scope: Locator, text: string, label: string): Promise<Styles> {
  const v = await scope.first().evaluate(
    (root, { wanted, keys }) => {
      const el = [root, ...Array.from(root.querySelectorAll('*'))].find(
        (e) =>
          Array.from(e.childNodes)
            .filter((n) => n.nodeType === Node.TEXT_NODE)
            .map((n) => n.textContent ?? '')
            .join('')
            .trim() === wanted,
      );
      if (!el) return null;
      const s = getComputedStyle(el) as unknown as Record<string, string>;
      return Object.fromEntries(keys.map((k) => [k, String(s[k] ?? '')]));
    },
    { wanted: text, keys: [...STYLE_KEYS] },
  );
  if (!v) throw new Error(`${label}：找不到文字「${text}」`);
  return v as Styles;
}

/**
 * scope 裡畫面上的文字（innerText，空白合併）正好是 text、而且看得到的最內層元素：位置與樣式。
 * 英文小標可能由好幾段組成（767 px 以下少一段），所以用畫面上的文字找，不用文字節點。找不到時丟出錯誤。
 */
async function shownText(scope: Locator, text: string, label: string): Promise<Styles & { box: Box }> {
  const v = await scope.first().evaluate(
    (root, { wanted, keys }) => {
      const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
      const match = (e: Element) => e instanceof HTMLElement && e.checkVisibility() && norm(e.innerText) === wanted;
      const el = [root, ...Array.from(root.querySelectorAll('*'))].find((e) => match(e) && !Array.from(e.children).some(match));
      if (!el) return null;
      const s = getComputedStyle(el) as unknown as Record<string, string>;
      const r = el.getBoundingClientRect();
      return { styles: Object.fromEntries(keys.map((k) => [k, String(s[k] ?? '')])), box: { x: r.x, y: r.y, width: r.width, height: r.height } };
    },
    { wanted: text, keys: [...STYLE_KEYS] },
  );
  if (!v) throw new Error(`${label}：找不到畫面上的文字「${text}」`);
  return { ...(v.styles as Styles), box: v.box };
}

/** 視窗的內容寬（不含捲軸） */
const viewWidth = (page: Page) => page.evaluate(() => document.documentElement.clientWidth);

/**
 * 主題橫幅（第 2.3 節「版面」「主題橫幅」、第 4.3 節、PRM-AC46）：
 * - 只有這一個 banner，H1 在裡面；英文小標與標語不是標題。
 * - 滿版、在最上方；底色是紅色放射光（--bigwin-sunburst，漸層）；下緣 1 px --border；上下內距 20 px（767 px 以下 16 px）。
 * - 左邊由上而下：英文小標（Cinzel 700、13 px、字距 0.24em、--primary；767 px 以下「THE BIGWIN · ANNUAL PARTY」、11 px）、
 *   H1（900、48/56 px，767 px 以下 32/40 px；金色漸層字 --bigwin-gold-text）、標語（Playfair Display 斜體 700、18 px，
 *   767 px 以下 14 px，--bigwin-pink）；文字左邊留 24 px（767 px 以下 16 px）。
 * - 右邊垂直置中是拉霸機：aria-hidden，金框（--bigwin-gold）裡三格各一個「1」；767 px 以下不顯示。
 */
async function expectBannerLook(page: Page) {
  const mobile = isMobileWidth(page);
  const side = sideOf(page);
  const pad = mobile ? 16 : 20;
  const width = await viewWidth(page);
  const top = seatsBanner(page);
  await expect(top, '只有主題橫幅一個 banner（沒有 App Shell 的 Header）').toHaveCount(1);
  await expect(top.getByRole('heading', { level: 1, name: SEATS_TITLE }), 'H1 在主題橫幅裡').toBeVisible();
  await expect(top.getByRole('heading'), '英文小標與標語不是標題').toHaveCount(1);

  const subtitle = mobile ? BIGWIN_SUBTITLE_MOBILE : BIGWIN_SUBTITLE;
  const shown = (await top.innerText()).replace(/\s+/g, ' ');
  expect(shown, '英文小標').toContain(subtitle);
  if (mobile) expect(shown, '767 px 以下的英文小標沒有 MICROPROGRAM').not.toContain('MICROPROGRAM');
  expect(shown, '標語').toContain(BIGWIN_TAGLINE);

  const banner = await boxOf(top, '主題橫幅');
  expect(banner.y, '主題橫幅在最上方').toBeLessThanOrEqual(1);
  expect(Math.abs(banner.x), '主題橫幅滿版（左緣）').toBeLessThanOrEqual(1);
  expect(Math.abs(banner.width - width), '主題橫幅滿版（寬）').toBeLessThanOrEqual(1);
  const look = await stylesOf(top);
  expect(look.backgroundImage, '底色是紅色放射光（--bigwin-sunburst，漸層）').toContain('gradient');
  expect(look.borderBottomWidth, '下緣 1 px').toBe('1px');
  expect(look.borderBottomColor, '下緣是 --border').toBe(await tokenColor(page, '--border'));

  // 由上而下：英文小標、H1、標語，左邊對齊留白
  const sub = await shownText(top, subtitle, '英文小標');
  const title = await shownText(top, SEATS_TITLE, 'H1');
  const tag = await shownText(top, BIGWIN_TAGLINE, '標語');
  expect(sub.box.y + sub.box.height, '英文小標在 H1 上面').toBeLessThanOrEqual(title.box.y + 1);
  expect(title.box.y + title.box.height, '標語在 H1 下面').toBeLessThanOrEqual(tag.box.y + 1);
  for (const [name, t] of [
    ['英文小標', sub],
    ['H1', title],
    ['標語', tag],
  ] as const) {
    expect(Math.abs(t.box.x - side), `${name}左邊留 ${side} px（量到 ${t.box.x.toFixed(1)} px）`).toBeLessThanOrEqual(2);
  }

  expect(sub.fontFamily, '英文小標用 Cinzel').toMatch(/Cinzel/);
  expect(sub.fontWeight, '英文小標 700').toBe('700');
  expect(sub.fontSize, '英文小標字級').toBe(mobile ? '11px' : '13px');
  const spacing = parseFloat(sub.letterSpacing) - parseFloat(sub.fontSize) * 0.24;
  expect(Math.abs(spacing), `英文小標字距 0.24em（量到 ${sub.letterSpacing}）`).toBeLessThanOrEqual(0.1);
  expect(await hexIn(page, sub.color), '英文小標是 --primary').toBe(PRIMARY);

  expect(title.fontWeight, 'H1 900').toBe('900');
  expect(title.fontSize, 'H1 字級').toBe(mobile ? '32px' : '48px');
  expect(title.lineHeight, 'H1 行高').toBe(mobile ? '40px' : '56px');
  const goldText = await top.getByRole('heading', { level: 1 }).evaluate((h) =>
    [h, ...Array.from(h.querySelectorAll('*'))]
      .map((e) => getComputedStyle(e))
      .filter(
        (s) =>
          s.backgroundImage.includes('gradient') &&
          [s.getPropertyValue('background-clip'), s.getPropertyValue('-webkit-background-clip')].includes('text'),
      )
      .map((s) => s.backgroundImage),
  );
  expect(goldText.length, 'H1 是漸層字（background-clip: text）').toBeGreaterThan(0);
  expect(
    await surfaceTone(page, { backgroundImage: goldText[0] ?? 'none', backgroundColor: 'rgba(0, 0, 0, 0)' }),
    'H1 是金色漸層字（--bigwin-gold-text）',
  ).toBe('gold');

  expect(tag.fontFamily, '標語用 Playfair Display').toMatch(PLAYFAIR);
  expect(tag.fontStyle, '標語是斜體').toBe('italic');
  expect(tag.fontWeight, '標語 700').toBe('700');
  expect(tag.fontSize, '標語字級').toBe(mobile ? '14px' : '18px');
  expect(await hexIn(page, tag.color), '標語是 --bigwin-pink').toBe(PINK);

  let contentTop = sub.box.y;
  let contentBottom = tag.box.y + tag.box.height;
  const reels = slotReels(page);
  if (mobile) {
    await expect(reels, '767 px 以下不顯示拉霸機').toBeHidden();
  } else {
    await expect(reels).toHaveCount(1);
    await expect(top.locator('[data-bigwin-decor="reels"]'), '拉霸機在主題橫幅裡').toHaveCount(1);
    await expect(reels).toBeVisible();
    await expect(reels, '拉霸機是裝飾').toHaveAttribute('aria-hidden', 'true');
    const ones = await reels.evaluate(
      (el) =>
        [el, ...Array.from(el.querySelectorAll('*'))].filter((e) =>
          Array.from(e.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() === '1'),
        ).length,
    );
    expect(ones, '三格滾輪各一個「1」').toBe(3);
    expect((await reels.innerText()).replace(/\s+/g, ''), '拉霸機是「111」').toBe('111');
    expect(await hasTone(page, reels, 'gold'), '拉霸機有金框（--bigwin-gold）').toBe(true);
    const r = await boxOf(reels, '拉霸機');
    expect(r.x, '拉霸機在右半邊').toBeGreaterThan(width / 2);
    expect(r.x + r.width, `拉霸機不超出右邊留白 ${side} px`).toBeLessThanOrEqual(width - side + 2);
    const offCenter = r.y + r.height / 2 - (banner.y + banner.height / 2);
    expect(Math.abs(offCenter), `拉霸機垂直置中（差 ${offCenter.toFixed(1)} px）`).toBeLessThanOrEqual(4);
    contentTop = Math.min(contentTop, r.y);
    contentBottom = Math.max(contentBottom, r.y + r.height);
  }
  const above = contentTop - banner.y;
  const below = banner.y + banner.height - contentBottom;
  expect(above, `上內距 ${pad} px（量到 ${above.toFixed(1)} px）`).toBeGreaterThanOrEqual(pad - 1);
  expect(above, `上內距 ${pad} px（量到 ${above.toFixed(1)} px）`).toBeLessThanOrEqual(pad + 3);
  expect(below, `下內距 ${pad} px 加 1 px 下緣（量到 ${below.toFixed(1)} px）`).toBeGreaterThanOrEqual(pad - 1);
  expect(below, `下內距 ${pad} px 加 1 px 下緣（量到 ${below.toFixed(1)} px）`).toBeLessThanOrEqual(pad + 4);
}

/** 座位圖區裡看得到地板的一點：這一點最上層的元素是包住桌次的容器（場地圖或捲動區），不是桌次、地標或其他裝飾 */
async function floorPoint(page: Page): Promise<{ x: number; y: number }> {
  const point = await seatMap(page).evaluate((root) => {
    const r = root.getBoundingClientRect();
    for (let fy = 0.1; fy < 0.95; fy += 0.03) {
      for (let fx = 0.05; fx < 0.96; fx += 0.015) {
        const x = r.left + r.width * fx;
        const y = r.top + r.height * fy;
        const el = document.elementFromPoint(x, y);
        if (el && root.contains(el) && el.querySelector('[role="group"]')) return { x, y };
      }
    }
    return null;
  });
  if (!point) throw new Error('座位圖區裡找不到看得到地板的點');
  return point;
}

/** 「SEATING CHART」金牌不蓋到工具列（含搜尋框）與 others（搜尋結果或找不到的提示）：金牌上緣在它們下緣的下面（2.3.2、PRM-AC46） */
async function expectPlateClear(page: Page, others: readonly Locator[], label: string) {
  const plate = await boxOf(chartPlate(page), `${label}：「SEATING CHART」金牌`);
  let bottom = toolbarBottom(await toolbarBoxes(page));
  for (const o of others) {
    const b = await boxOf(o, label);
    bottom = Math.max(bottom, b.y + b.height);
  }
  expect(
    plate.y,
    `${label}：金牌不蓋到工具列與搜尋結果（金牌上緣 ${plate.y.toFixed(1)} px，上方內容下緣 ${bottom.toFixed(1)} px）`,
  ).toBeGreaterThanOrEqual(bottom - 1);
}

/**
 * 搜尋標示（2 px --accent 邊框的那個元素）與它的燈泡框（::after，2.3.2）；這一桌沒有標示時是 null。
 * 實作的掛勾：燈泡框是這個元素的 ::after，閃爍的動畫名稱是 bigwin-bulbs，減少動態效果時 animation-name 是 none。
 */
async function bulbsOf(page: Page, n: number) {
  const accent = await tokenColor(page, '--accent');
  return mapTable(page, n).evaluate((group, color) => {
    const el = [group, ...Array.from(group.querySelectorAll('*'))].find((e) => {
      const s = getComputedStyle(e);
      return s.borderTopColor === color && s.borderTopStyle !== 'none' && s.borderTopWidth === '2px';
    });
    if (!el) return null;
    const a = getComputedStyle(el, '::after');
    return {
      boxShadow: getComputedStyle(el).boxShadow,
      after: {
        content: a.content,
        borderTopWidth: a.borderTopWidth,
        borderTopStyle: a.borderTopStyle,
        animationName: a.animationName,
        animationIterationCount: a.animationIterationCount,
        animationPlayState: a.animationPlayState,
      },
    };
  }, accent);
}

/**
 * 桌次名單（桌面的面板或手機的 Dialog）的主題外觀（第 2.3 節「桌次名單」、PRM-AC48）：底色 --popover；標頭紅底（--bigwin-plate）；
 * 標題是金色桌號牌（--bigwin-gold 底、--bigwin-ink 字、Cinzel 900）；關閉鈕米白；標頭下緣是 2 px 金色虛線（票券的撕線）；
 * 空位列底色 --muted、座號 --muted-foreground。detail 是 B4 桌的名單（3 位，第 10 列是空位）。
 */
async function expectDetailLook(page: Page, detail: Locator, title: string, label: string) {
  await expect
    .poll(async () => hexIn(page, (await stylesOf(detail)).backgroundColor), { message: `${label}：底色是主題的 --popover` })
    .toBe(POPOVER);
  const heading = detail.getByRole('heading', { name: title, exact: true });
  await expect(heading, `${label}：標題「${title}」`).toBeVisible();
  const plate = await stylesOf(heading);
  expect(plate.backgroundImage, `${label}：標題的桌號牌是漸層`).toContain('linear-gradient');
  expect(await surfaceTone(page, plate), `${label}：標題是金色桌號牌（--bigwin-gold）`).toBe('gold');
  const text = await ownText(heading, title, `${label}：標題`);
  expect(await hexIn(page, text.color), `${label}：桌號牌的字是 --bigwin-ink`).toBe(INK);
  expect(text.fontFamily, `${label}：桌號牌用 Cinzel`).toMatch(/Cinzel/);
  expect(text.fontWeight, `${label}：桌號牌 900`).toBe('900');

  // 標頭：標題往上（到名單的外框為止）第一個有底的元素是紅色
  const header = await detail.evaluate((root, t) => {
    const h = Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')).find((e) => (e.textContent ?? '').trim() === t);
    for (let n = h?.parentElement ?? null; n && n !== root; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== 'none' || s.backgroundColor !== 'rgba(0, 0, 0, 0)') {
        return { backgroundImage: s.backgroundImage, backgroundColor: s.backgroundColor };
      }
    }
    return null;
  }, title);
  expect(header, `${label}：標頭有自己的底色`).not.toBeNull();
  expect(header ? await surfaceTone(page, header) : null, `${label}：標頭紅底（--bigwin-plate）`).toBe('red');

  const close = await stylesOf(detail.getByRole('button', { name: '關閉' }).first());
  expect(await hexIn(page, close.color), `${label}：關閉鈕米白`).toBe(BIGWIN_FOREGROUND);

  const tear = await detail.evaluate((root) => {
    for (const e of [root, ...Array.from(root.querySelectorAll('*'))]) {
      const s = getComputedStyle(e);
      if (s.borderBottomStyle === 'dashed' && s.borderBottomWidth === '2px') return s.borderBottomColor;
      if (s.borderTopStyle === 'dashed' && s.borderTopWidth === '2px') return s.borderTopColor;
    }
    return null;
  });
  expect(tear, `${label}：標頭下緣是 2 px 虛線（票券的撕線）`).not.toBeNull();
  expect(toneOf(await rgbaOf(page, [tear ?? 'transparent'])), `${label}：撕線是金色`).toBe('gold');

  const rows = detailRows(detail);
  await expect(rows).toHaveCount(10);
  expect((await lookOf(rows.nth(9))).background, `${label}：空位列的底色是 --muted`).toBe(MUTED);
  const seat = await ownText(rows.first(), '1', `${label}：座號`);
  expect(await hexIn(page, seat.color), `${label}：座號是 --muted-foreground`).toBe(MUTED_FOREGROUND);
}

/** 圓形籌碼（收合、精簡顯示，2.3.2）：金底（--bigwin-chip）、1 px --bigwin-table-edge 邊框、外圈 3 px 深紅光環 */
async function expectGoldChip(page: Page, table: Locator, label: string) {
  const frame = await frameOf(table, label);
  expect(await surfaceTone(page, frame), `${label}：金色籌碼（--bigwin-chip）`).toBe('gold');
  expect(frame.borderTopWidth, `${label}：1 px 邊框`).toBe('1px');
  expect(await hexIn(page, frame.borderTopColor), `${label}：邊框是 --bigwin-table-edge`).toBe(TABLE_EDGE);
  expect(await hasRing(page, table, isRed), `${label}：外圈 3 px 深紅光環`).toBe(true);
}

test.describe('登入（AUTH-R15、AUTH-AC20）', () => {
  test('沒登入開 /seats → 導到登入頁，網址帶著 /seats；用公司帳號登入後回到 /seats', async ({ page, context, baseURL }) => {
    await seedSeats();
    await page.goto('/seats');
    await expect(page).toHaveURL(/\/login(\?|$)/);
    await expect(page.getByRole('heading', { level: 1, name: '用公司帳號登入' })).toBeVisible();
    const url = new URL(page.url());
    const target = [...url.searchParams.values()]
      .filter((v) => v.startsWith('/') || v.startsWith(url.origin))
      .map((v) => new URL(v, url.origin))
      .find((u) => u.origin === url.origin);
    expect(target?.pathname).toBe('/seats');

    await asViewer(context, baseURL);
    await page.goto(`${target?.pathname ?? ''}${target?.search ?? ''}`);
    await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
  });

  test('沒登入呼叫 GET /api/seats → 401，不回傳任何資料', async ({ page }) => {
    await seedSeats();
    await page.goto('/login');
    const res = await fetchFromPage(page, '/api/seats');
    expect(res.status).toBe(401);
    expect(JSON.stringify(res.body)).not.toContain('王小明');
  });
});

test.describe('未發布（PRM-R22、PRM-AC23）', () => {
  test('甲（編輯者）、丙（檢視者）與丁（沒有權限）分別開 /seats → 都只有 H1 與「座位表還沒有發布，請稍後再看。」，沒有搜尋框與座位圖；回應不含座位資料', async ({
    page,
    context,
    baseURL,
    browser,
  }) => {
    await seedSeats(false);
    await signIn(context, requireBaseURL(baseURL));

    const viewerContext = await browser.newContext({ baseURL, viewport: page.viewportSize() ?? undefined });
    const noAccessContext = await browser.newContext({ baseURL, viewport: page.viewportSize() ?? undefined });
    try {
      await signInAsViewer(viewerContext, requireBaseURL(baseURL), BING);
      await asNoAccess(noAccessContext, baseURL);
      const viewerPage = await viewerContext.newPage();
      const noAccessPage = await noAccessContext.newPage();
      for (const [label, p] of [
        ['編輯者', page],
        ['檢視者', viewerPage],
        ['沒有權限', noAccessPage],
      ] as const) {
        await gotoSeats(p);
        await expect(p.getByText(NOT_PUBLISHED, { exact: true }), label).toBeVisible();
        await expect(seatSearch(p), label).toHaveCount(0);
        await expect(seatMap(p), label).toHaveCount(0);
        // 空狀態沒有按鈕；也沒有 App Shell（第 2.3 節）
        await expect(p.getByRole('button'), label).toHaveCount(0);
        await expect(p.getByRole('navigation', { name: '主要導覽' }), label).toHaveCount(0);

        const html = await (await p.request.get('/seats')).text();
        for (const name of ['王小明', '林董', '張主任', '陳大華', '主桌']) expect(html, `${label}：頁面不含 ${name}`).not.toContain(name);
        const api = await fetchFromPage(p, '/api/seats');
        expect(api.status, label).toBe(200);
        expect(api.body, label).toEqual({ published: false });
      }
    } finally {
      await viewerContext.close();
      await noAccessContext.close();
    }
  });
});

test.describe('已發布：版面（PRM-R21、PRM-R23、PRM-R24、PRM-AC24）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('PRM-AC24：丙開 /seats → 有主題橫幅與 H1、工具列（縮小、比例、放大、適合視窗、提示「輸入姓名找座位」的搜尋框、「全部收合」）與座位圖；沒有 Sidebar、Header、導覽、使用者選單、介面配色鈕與儲存狀態；整頁是尾牙主題配色', async ({
    page,
  }) => {
    await openSeatsMap(page);
    // 最上方是主題橫幅（<header>，role banner），H1 在橫幅裡；沒有 App Shell 的 Header，所以只有這一個 banner（第 2.3 節「版面」、D-029）
    await expect(seatsBanner(page)).toHaveCount(1);
    await expect(seatsBanner(page).getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
    // 沒選過配色（這個瀏覽器是淺色）也是尾牙主題配色（PRM-R23、2.3.1）
    await expectBigwinPage(page);
    await expect(seatSearch(page)).toBeVisible();
    await expect(seatSearch(page)).toHaveAttribute('placeholder', '輸入姓名找座位');
    await expect(seatMap(page)).toBeVisible();
    await expect(seatMap(page).getByRole('group', { name: /^[AB]\d{1,2} 桌$/ })).toHaveCount(30);
    // 30 桌，沒有工作人員桌（PRM-AC24，D-031）
    await expectNoStaffTable(page, 'PRM-AC24');

    await expect(page.getByRole('navigation', { name: '主要導覽' })).toHaveCount(0);
    await expect(page.getByRole('complementary')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '收合或展開側選單' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '開啟選單' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: new RegExp(VIEWER_USER.name) })).toHaveCount(0);
    await expect(anyThemeButton(page)).toHaveCount(0);
    await expect(page.getByText(/^(已儲存|儲存中…)/)).toHaveCount(0);
    await expect(page.getByText('只能檢視', { exact: true })).toHaveCount(0);
    // 工具列：縮小、比例、放大、適合視窗、搜尋框與切換鈕；開啟時全部展開，切換鈕是「全部收合」（第 2.3 節、D-025）；
    // 沒有座位安排頁的其他按鈕
    for (const name of ['縮小', '放大', '適合視窗', '全部收合']) await expect(toolbarButton(page, name), name).toBeVisible();
    await expect(zoomText(page)).toBeVisible();
    for (const name of ['全部展開', '自動排座', '新增人員', '匯出座位表', '發布', '顯示人員面板']) {
      await expect(toolbarButton(page, name), name).toHaveCount(0);
    }
  });

  test('PRM-AC24：丙（檢視者）與丁（沒有權限）開 /seats → 兩人看到的相同：主題橫幅與 H1、工具列（含搜尋框）與座位圖；都沒有 Sidebar、Header、導覽與介面配色鈕', async ({
    page,
    browser,
    baseURL,
  }) => {
    const dingContext = await browser.newContext({
      baseURL,
      viewport: page.viewportSize() ?? undefined,
      isMobile: isMobileWidth(page),
      hasTouch: isMobileWidth(page),
    });
    try {
      await asNoAccess(dingContext, baseURL);
      const ding = await dingContext.newPage();
      const seen: { tables: string[]; staff: number; text: string; api: unknown }[] = [];
      for (const p of [page, ding]) {
        await openSeatsMap(p);
        await expect(seatsBanner(p)).toHaveCount(1);
        await expect(seatsBanner(p).getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
        await expect(seatSearch(p)).toHaveAttribute('placeholder', '輸入姓名找座位');
        for (const name of ['縮小', '放大', '適合視窗', '全部收合']) await expect(toolbarButton(p, name), name).toBeVisible();
        await expect(p.getByRole('navigation', { name: '主要導覽' })).toHaveCount(0);
        await expect(p.getByRole('complementary')).toHaveCount(0);
        await expect(p.getByRole('button', { name: '收合或展開側選單' })).toHaveCount(0);
        await expect(p.getByRole('button', { name: '開啟選單' })).toHaveCount(0);
        await expect(anyThemeButton(p)).toHaveCount(0);
        await expect(p.getByText(/^(已儲存|儲存中…)/)).toHaveCount(0);
        await expect(p.getByRole('heading', { level: 1, name: '你沒有檢視權限' })).toHaveCount(0);
        const groups = seatMap(p).getByRole('group', { name: /^[AB]\d{1,2} 桌$/ });
        await expect(groups).toHaveCount(30);
        const tables: string[] = [];
        for (const g of await groups.all()) tables.push((await g.getAttribute('aria-label')) ?? (await g.innerText()));
        seen.push({
          tables: tables.sort(),
          staff: await staffTable(p).count(),
          text: (await seatMap(p).innerText()).replace(/\s+/g, ' '),
          api: (await fetchFromPage(p, '/api/seats')).body,
        });
      }
      expect(seen[1]?.tables, '桌次相同').toEqual(seen[0]?.tables);
      // 兩人都沒有工作人員桌（D-031）
      expect(seen.map((s) => s.staff), '沒有工作人員桌').toEqual([0, 0]);
      expect(seen[1]?.text, '座位圖的內容相同').toBe(seen[0]?.text);
      expect(seen[1]?.api, '伺服器回傳的資料相同').toEqual(seen[0]?.api);
    } finally {
      await dingContext.close();
    }
  });

  test('30 桌的位置和座位安排頁相同（座位安排頁照常有工作人員桌，發布頁沒有，D-031）', async ({ page }) => {
    desktopOnly(page);
    await openSeating(page);
    // 座位安排頁的工作人員桌不變（D-031 只改發布頁）
    await expect(staffTable(page)).toBeVisible();
    const seating = await normalizedCenters(page);
    await openSeatsMap(page);
    await expectNoStaffTable(page, '發布頁');
    const seats = await normalizedCenters(page);
    expect(seats.size).toBe(30);
    for (const [name, p] of seating) {
      const q = seats.get(name);
      expect(q, name).toBeDefined();
      expect(Math.abs((q?.x ?? -1) - p.x), `${name} 的左右位置`).toBeLessThanOrEqual(0.02);
      expect(Math.abs((q?.y ?? -1) - p.y), `${name} 的上下位置`).toBeLessThanOrEqual(0.02);
    }
  });
});

test.describe('已發布：座位圖與桌次名單（PRM-R24～R28、D-025）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('PRM-AC25：開啟時（全部展開）B2 卡片有「B2 桌」與「主桌」；B10（10 位）、B13（11 位）卡片的標頭只有桌號、沒有人數與「已滿」「超過」，B13 列出 12 列；按「全部收合」→ B2 顯示「主桌」，B10、B13 只有桌號與部門，B8 是虛線的空桌；縮小到 80% 以下 → 每桌只有桌號；都沒有拖移把手', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await openSeatsMap(page);
    await expect.poll(() => zoomValue(page)).toBe(100);
    const muted = await tokenColor(page, '--muted-foreground');

    // 全部展開（開啟時）
    await expect(mapTable(page, B2)).toContainText('B2 桌');
    await expect(mapTable(page, B2)).toContainText('主桌');
    for (const [n, title] of [
      [B10, 'B10 桌'],
      [B13, 'B13 桌'],
    ] as const) {
      expect(await firstLine(mapTable(page, n)), `展開：${title}卡片的標頭`).toBe(title);
      await expect(mapTable(page, n), `展開：${title}卡片沒有人數、「已滿」「超過」`).not.toContainText(COUNT_OR_STATUS);
      await expect(mapTable(page, n).locator(`svg path[d="${TRIANGLE_ALERT_PATH}"]`), `展開：${title}卡片沒有「超過」徽章的圖示`).toHaveCount(0);
      await expect(mapTable(page, n).locator(`svg path[d="${CHECK_PATH}"]`), `展開：${title}卡片沒有「已滿」徽章的圖示`).toHaveCount(0);
    }
    await expectRoster(cardRows(page, B10), B10_NAMES);
    // 11 位：12 列（11 位與 1 個空位，D-018）
    await expectRoster(cardRows(page, B13), B13_NAMES, 12);
    expect(await hasDashedBorder(mapTable(page, B8)), '展開：B8 是虛線的空桌').toBe(true);
    expect((await styleOfText(mapTable(page, B8), 'B8 桌'))?.color, '展開：空桌的桌號變淡').toBe(muted);
    await expect(seatMap(page).getByRole('button', { name: '拖移調換桌次' }), '展開：沒有拖移把手').toHaveCount(0);
    await expectNoCounts(page, '展開');

    // 全部收合：一般顯示（80% 以上）只有桌號與備註名稱或部門
    await collapseAll(page);
    await zoomToRegular(page);
    expect(await textOf(tableButton(page, B2)), '收合：B2 顯示桌號與「主桌」').toBe('B2主桌');
    expect(await textOf(tableButton(page, B10)), '收合：B10 只有桌號與部門').toBe('B10研發一部');
    expect(await textOf(tableButton(page, B13)), '收合：B13 只有桌號與部門').toBe('B13貴賓');
    await expect(mapTable(page, B8)).toContainText('空桌');
    expect(await hasDashedBorder(mapTable(page, B8)), '收合：B8 是虛線的空桌').toBe(true);
    expect((await styleOfText(mapTable(page, B8), 'B8'))?.color, '收合：空桌的桌號變淡').toBe(muted);
    await expect(seatMap(page).getByRole('button', { name: '拖移調換桌次' }), '收合：沒有拖移把手').toHaveCount(0);
    await expectNoCounts(page, '收合');

    // 精簡顯示（低於 80%）：每桌只有桌號
    await zoomToCompact(page);
    for (const code of CODES_IN_LIST_ORDER) {
      expect(await textOf(tableButton(page, code)), `精簡顯示：${code} 桌只有桌號`).toBe(code);
    }
    // 發布頁沒有工作人員桌（D-031；原本檢查「精簡顯示：工作人員桌沒有人數」）
    await expectNoStaffTable(page, '精簡顯示');
    expect(await hasDashedBorder(mapTable(page, B8)), '精簡顯示：B8 是虛線的空桌').toBe(true);
    await expectNoCounts(page, '精簡顯示');
  });

  test('PRM-AC25、PRM-R28：沒有拖移把手；滑過 B2 的 Tooltip 有部門；拖名單卡片的列與標頭、拖桌次、拖桌次名單的列都不會改變任何資料，也不送出任何寫入', async ({
    page,
  }) => {
    desktopOnly(page);
    const writes = recordWrites(page);
    await openSeatsMap(page);
    const snapshot = () =>
      withDb(async (db) => ({ b4: await db.seatedNames(B4), b3: await db.seatedNames(B3), b8: await db.seatedNames(B8) }));
    const before = await snapshot();

    // 全部展開（開啟時）：B4 卡片第 1 列拖到同一張卡片的空位列、拖到 B3 桌的卡片；卡片標頭拖到 B3 桌
    await expect(seatMap(page).getByRole('button', { name: '拖移調換桌次' })).toHaveCount(0);
    await dragAndDrop(page, cardRows(page, B4).first(), cardRows(page, B4).nth(4));
    // 放開的位置和按下的位置在同一張卡片裡時可能算一次點擊、開啟 B4 桌的名單；關掉再拖下一次
    await closeDetailIfOpen(page, B4);
    await dragAndDrop(page, cardRows(page, B4).first(), mapTable(page, B3));
    await closeDetailIfOpen(page, B4);
    await dragAndDrop(page, tableButton(page, B4), mapTable(page, B3));
    await closeDetailIfOpen(page, B4);
    await expectRoster(cardRows(page, B4), ['王小明', '王小明_眷屬', '林董']);

    // 全部收合：滑過 B2 有部門；拖桌次到 B8 桌、拖桌次名單的列到 B8 桌
    await collapseAll(page);
    await zoomToRegular(page);
    await expect(seatMap(page).getByRole('button', { name: '拖移調換桌次' })).toHaveCount(0);
    await tableButton(page, B2).hover();
    await expect(page.getByRole('tooltip').first()).toContainText('主桌・研發一部');
    await dragAndDrop(page, tableButton(page, B4), mapTable(page, B8));
    const detail = await openTableDetail(page, B4);
    await dragAndDrop(page, detailRows(detail).first(), mapTable(page, B8));
    await page.waitForTimeout(500);
    expect(await snapshot()).toEqual(before);
    expect(writes).toEqual([]);
  });

  test('PRM-AC36：聚焦 B10 桌（10 位、研發一部、沒有備註名稱）→ 無障礙名稱「B10 桌，研發一部」；B2 桌 →「B2 桌，主桌，研發一部」；展開、收合與精簡顯示都一樣，不含人數與「已滿」「超過」；沒有「工作人員桌・總務部」（D-031）', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const expected: readonly { loc: Locator; name: string }[] = [
      { loc: tableButton(page, B10), name: 'B10 桌，研發一部' },
      { loc: tableButton(page, B2), name: 'B2 桌，主桌，研發一部' },
      { loc: tableButton(page, B4), name: 'B4 桌，研發一部＋貴賓' },
      { loc: tableButton(page, B13), name: 'B13 桌，貴賓' },
    ];
    const check = async (label: string) => {
      for (const { loc, name } of expected) {
        await loc.focus();
        await expect(loc, `${label}：${name} 取得焦點`).toBeFocused();
        await expect(loc, `${label}：無障礙名稱`).toHaveAccessibleName(name);
      }
      // 原本工作人員桌的無障礙名稱是「工作人員桌・總務部」；發布頁不畫工作人員桌，整頁都沒有這個名稱的元素
      await expectNoStaffTable(page, label);
      await expect(page.getByRole('button', { name: /工作人員桌/ }), `${label}：整頁沒有名稱含「工作人員桌」的按鈕`).toHaveCount(0);
    };

    await check('展開');
    await collapseAll(page);
    await zoomToRegular(page);
    await check('收合');
    await zoomToCompact(page);
    await check('精簡顯示');
  });

  test('PRM-AC26：B4 卡片的名單 1～3 列是「王小明」「王小明_眷屬」「林董」，沒有「賓」、兒童椅、素食徽章；點 B4 桌 → 標題「B4 桌」、沒有人數副標、「部門：研發一部＋貴賓」，1～3 列是三個人、4～10 列「空位」；畫面沒有分機、素食、兒童椅、備註、「貴賓」徽章、單位頭銜與操作按鈕；回應也不含這些', async ({
    page,
  }) => {
    await openSeatsMap(page);

    // 開啟時全部展開：B4 的名單卡片每列只有座號與顯示名稱（第 2.3 節「座位圖」、D-025）
    const cardList = cardRows(page, B4);
    await expect(cardList).toHaveCount(10);
    const cardTexts = (await cardList.allInnerTexts()).map((t) => t.replace(/\s+/g, ''));
    expect(cardTexts).toEqual(['1王小明', '2王小明_眷屬', '3林董', ...Array.from({ length: 7 }, (_, i) => `${i + 4}空位`)]);
    await expect(cardList.getByText('賓', { exact: true }), '沒有「賓」徽章').toHaveCount(0);
    await expect(cardList.getByLabel(/兒童椅|素食|貴賓/), '沒有兒童椅、素食、貴賓的標示').toHaveCount(0);
    await expect(cardList.locator('svg'), '名單列沒有圖示徽章').toHaveCount(0);
    for (const hidden of ['1234', '素食', '兒童椅', '需要靠走道', '測試科技', '董事長', '配偶']) {
      await expect(seatMap(page).getByText(hidden), `座位圖沒有「${hidden}」`).toHaveCount(0);
    }

    const detail = await openTableDetail(page, B4);
    await expect(detail.getByRole('heading', { name: 'B4 桌', exact: true })).toBeVisible();
    // 沒有副標：不顯示人數（D-025）
    await expect(detail, '沒有人數副標').not.toContainText(/\d+\s*\/\s*10|\d+\s*人/);
    await expect(detail).toContainText('部門：研發一部＋貴賓');
    const rows = detailRows(detail);
    await expect(rows).toHaveCount(10);
    const texts = (await rows.allInnerTexts()).map((t) => t.replace(/\s+/g, ''));
    expect(texts).toEqual(['1王小明', '2王小明_眷屬', '3林董', ...Array.from({ length: 7 }, (_, i) => `${i + 4}空位`)]);
    for (const hidden of ['1234', '素食', '兒童椅', '需要靠走道', '測試科技', '董事長', '配偶']) {
      await expect(detail.getByText(hidden), hidden).toHaveCount(0);
    }
    await expect(detail.getByRole('img', { name: /兒童椅|素食/ })).toHaveCount(0);
    const buttons = detail.getByRole('button');
    const count = await buttons.count();
    expect(count, '有關閉鈕').toBeGreaterThan(0);
    for (let i = 0; i < count; i++) await expect(buttons.nth(i)).toHaveAccessibleName('關閉');

    const api = await fetchFromPage(page, '/api/seats');
    const text = JSON.stringify(api.body);
    for (const hidden of ['1234', '需要靠走道', '測試科技', '董事長', '配偶', 'vegetarian', 'childSeat', 'extension']) {
      expect(text, hidden).not.toContain(hidden);
    }
  });

  test('點另一桌換成那一桌；按關閉鈕關閉；展開的卡片與收合的圓形都可以點（PRM-R26）', async ({ page }) => {
    await openSeatsMap(page);
    // 展開的卡片（開啟時）：B2 桌換成 A3 桌（A 區內側那一欄，桌面時不會被從右側浮出的名單蓋住）
    const a3 = await switchDetail(page, B2, A3, '展開的卡片');
    await a3.getByRole('button', { name: '關閉' }).first().click();
    await expect(tableDetail(page, A3)).toHaveCount(0);

    // 收合的圓形
    await collapseAll(page);
    const b2 = await switchDetail(page, B4, B2, '收合的圓形');
    await expect(b2).toContainText('主桌');
    await b2.getByRole('button', { name: '關閉' }).first().click();
    await expect(tableDetail(page, B2)).toHaveCount(0);
  });

  test('用鍵盤聚焦桌次後按 Enter 也開啟那一桌的名單：展開的卡片與收合的圓形都可以（PRM-R26）', async ({ page }) => {
    desktopOnly(page);
    await openSeatsMap(page);
    await tableButton(page, B4).focus();
    await page.keyboard.press('Enter');
    await expect(tableDetail(page, B4)).toBeVisible();
    await expect(detailRows(tableDetail(page, B4)).first()).toContainText('王小明');
    await tableDetail(page, B4).getByRole('button', { name: '關閉' }).first().click();
    await expect(tableDetail(page, B4)).toHaveCount(0);

    await collapseAll(page);
    await tableButton(page, B2).focus();
    await page.keyboard.press('Enter');
    await expect(tableDetail(page, B2)).toBeVisible();
    await expect(detailRows(tableDetail(page, B2)).first()).toContainText('張主任');
  });

  // D-031 之前這裡檢查「工作人員桌的名單標題是「工作人員桌」，沒有人數副標」；發布頁不畫工作人員桌，改成不能開工作人員桌的名單
  test('不能開工作人員桌的名單（D-031）：展開與收合都沒有工作人員桌可以點；點控台下方那個空著的位置也不會開啟任何名單；畫面上沒有「工作人員桌」與工作人員的名字', async ({
    page,
  }) => {
    await openSeatsMap(page);
    await expectNoStaffTable(page, '展開');
    await expect(staffDetail(page), '展開：沒有工作人員桌的名單').toHaveCount(0);

    await collapseAll(page);
    await expectNoStaffTable(page, '收合');
    const spot = await staffSpot(page);
    await page.mouse.click(spot.x, spot.y);
    await page.waitForTimeout(300);
    await expect(staffDetail(page), '點那個位置：沒有工作人員桌的名單').toHaveCount(0);
    await expect(page.getByRole('dialog'), '點那個位置：沒有開啟任何 Dialog').toHaveCount(0);
    await expect(page.getByRole('region', { name: /桌$/ }), '點那個位置：沒有開啟任何桌次名單').toHaveCount(0);

    // 畫面上的文字（innerText，不含頁面裡的 script）沒有「工作人員桌」，座位圖也沒有工作人員（陳大華、工作人員1～9）
    expect(await page.locator('body').innerText(), '畫面上沒有「工作人員桌」').not.toContain('工作人員桌');
    const mapText = await seatMap(page).innerText();
    expect(mapText, '座位圖沒有陳大華').not.toContain('陳大華');
    expect(mapText, '座位圖沒有「工作人員」').not.toContain('工作人員');
  });

  test('PRM-AC27：沒有人員面板、未入座名單與統計列；搜尋「陳大文」（已報名但未入座）→「找不到「陳大文」。」（PRM-Q01 目前假設）', async ({ page }) => {
    await openSeatsMap(page);
    await expect(peoplePanel(page)).toHaveCount(0);
    await expect(page.getByText(/已入座|未入座/)).toHaveCount(0);
    await seatSearch(page).fill('陳大文');
    await expect(notFoundLine(page, '陳大文')).toBeVisible();
    await expect(page.getByText(/陳大文：/)).toHaveCount(0);
  });
});

// D-027（permissions.md v1.3）：發布頁不顯示「未放桌」的位置（沒有虛線框與位置代碼），也不畫暫存區；暫存區的桌上的人搜尋不到
test.describe('已發布：「未放桌」與暫存區（PRM-R24、PRM-R30、PRM-AC45、D-027）', () => {
  test('PRM-AC45：B8 是「未放桌」、暫存區有一桌坐陳大文 → /seats 的 B8 位置什麼都沒有、沒有暫存區；搜尋「陳大文」→「找不到「陳大文」。」；伺服器回傳的資料不含 B8 與暫存的桌', async ({
    page,
    context,
    baseURL,
  }) => {
    const staged = await withDb(async (db) => {
      await db.reset();
      await db.registerNew({ name: '王小明', department: '研發一部' }, { tableId: B4 });
      await db.emptyPosition(B8);
      const id = await db.stagedTable('暫放');
      await db.registerNew({ name: '陳大文', department: '研發一部' }, { tableId: id });
      return id;
    });
    await setPublished(true);
    await asViewer(context, baseURL);
    await openSeatsMap(page);

    await expect(seatMap(page).getByRole('group', { name: 'B8 桌', exact: true })).toHaveCount(0);
    await expect(seatMap(page).getByText('B8', { exact: true })).toHaveCount(0);
    await expect(page.getByText('未放桌')).toHaveCount(0);
    await expect(page.getByRole('region', { name: '暫存區', exact: true })).toHaveCount(0);
    await expect(page.getByText('暫存區')).toHaveCount(0);
    await expect(page.getByText('暫存', { exact: true })).toHaveCount(0);
    await expect(seatMap(page).getByRole('group', { name: /^[AB]\d{1,2} 桌$/ })).toHaveCount(29);
    await expect(seatMap(page).getByRole('group', { name: 'B4 桌', exact: true })).toBeVisible();

    await seatSearch(page).fill('陳大文');
    await expect(notFoundLine(page, '陳大文')).toBeVisible();
    await expect(page.getByText(/陳大文：/)).toHaveCount(0);

    const { status, body } = await fetchFromPage(page, '/api/seats');
    expect(status).toBe(200);
    const tables = (body as { tables: { id: number; position: number | null }[] }).tables;
    expect(tables.map((t) => t.id)).not.toContain(staged);
    expect(tables.map((t) => t.id)).not.toContain(B8);
    expect(tables.map((t) => t.position)).not.toContain(B8);
    expect(JSON.stringify(body)).not.toContain('陳大文');
  });

  test('場地圖的寬度和沒有暫存區時相同：暫存區有一桌時，座位圖的捲動寬度不變（PRM-R24）', async ({ page, context, baseURL }) => {
    desktopOnly(page);
    await withDb(async (db) => {
      await db.reset();
      await db.registerNew({ name: '王小明', department: '研發一部' }, { tableId: B4 });
    });
    await setPublished(true);
    await asViewer(context, baseURL);
    await openSeatsMap(page);
    const widthWithout = await seatMap(page).evaluate((el) => el.scrollWidth);

    await withDb(async (db) => {
      const id = await db.stagedTable('暫放');
      await db.registerNew({ name: '陳大文', department: '研發一部' }, { tableId: id });
    });
    await reloadSeats(page);
    expect(await seatMap(page).evaluate((el) => el.scrollWidth)).toBe(widthWithout);
  });
});

test.describe('已發布：找座位（PRM-R30～R33）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('PRM-AC28：搜尋「王小明」→ 工具列下方的搜尋結果依序是「王小明：B4 桌」「王小明_眷屬：B4 桌」兩張票券；B4 的名單卡片以 2 px --accent 標示並捲到座位圖區內看得到；過了 4 秒仍標示；清空 → 結果與標示都消失', async ({
    page,
  }) => {
    await openSeatsMap(page);
    await expect(seatSearch(page)).toHaveAttribute('placeholder', '輸入姓名找座位');
    await expect.poll(() => zoomValue(page)).toBe(100);
    // 開啟時（100%、水平置中）B4 桌在 B 區最外側那一欄，卡片沒有完整在座位圖區內；搜尋要把它捲到看得到的位置
    expect(await isInside(mapTable(page, B4), seatMap(page)), '搜尋前 B4 桌的卡片沒有完整在座位圖區內').toBe(false);

    await seatSearch(page).fill('王小明');
    await expectTicketsInOrder(page, ['王小明：B4 桌', '王小明_眷屬：B4 桌']);
    await expectBetweenToolbarAndMap(page, resultLine(page, '王小明：B4 桌'), sideOf(page), '搜尋結果');
    await expect.poll(() => highlightedTables(page)).toEqual(['B4 桌']);
    await expect(cardRows(page, B4), '標示的是名單卡片').toHaveCount(10);
    await expect.poll(() => isInside(mapTable(page, B4), seatMap(page))).toBe(true);

    await page.waitForTimeout(4500);
    expect(await highlighted(page, B4), '過了 4 秒仍標示').toBe(true);

    await seatSearch(page).fill('');
    await expect(resultLine(page, '王小明：B4 桌')).toHaveCount(0);
    await expect(resultLine(page, '王小明_眷屬：B4 桌')).toHaveCount(0);
    await expect(resultTickets(page), '清空後沒有票券').toHaveCount(0);
    await expect.poll(() => highlightedTables(page)).toEqual([]);
  });

  test('關鍵字去掉前後空白、英文不分大小寫；不比對分機、部門與單位', async ({ page }) => {
    await openSeatsMap(page);
    await seatSearch(page).fill('  林董 ');
    await expect(resultLine(page, '林董：B4 桌')).toBeVisible();
    await seatSearch(page).fill('研發一部');
    await expect(notFoundLine(page, '研發一部')).toBeVisible();
    await seatSearch(page).fill('測試科技');
    await expect(notFoundLine(page, '測試科技')).toBeVisible();
  });

  // D-031 之前是「陳大華：工作人員桌」（存根「工作人員桌」）並標示工作人員桌；依新規格改寫
  test('PRM-AC29：陳大華是工作人員 → 搜尋「陳大華」→ 一張票券「陳大華：工作人員」，存根是金色的「工作人員」；座位圖沒有桌次被標示，也不捲動', async ({
    page,
  }) => {
    await openSeatsMap(page);
    await expectCenteredAtTop(page, '搜尋前');
    const before = await mapScroll(page);

    await seatSearch(page).fill('陳大華');
    await expectTicketsInOrder(page, ['陳大華：工作人員']);
    await expectBetweenToolbarAndMap(page, resultLine(page, '陳大華：工作人員'), sideOf(page), '搜尋結果');
    // 票券右邊的存根是「工作人員」（第 2.3 節「搜尋」、D-029、D-031）
    const stub = ticketStub(ticketOf(page, '陳大華：工作人員'));
    await expect(stub).toHaveText('工作人員');
    expect(await hasTone(page, stub, 'gold'), '存根是金色（--bigwin-gold）').toBe(true);
    await expect(resultLine(page, '陳大華：工作人員桌'), '不再是「工作人員桌」').toHaveCount(0);

    // 工作人員沒有桌次：不標示、不捲動（PRM-R31）。等一下再量，確認不是還沒標示
    await page.waitForTimeout(800);
    expect(await highlightedTables(page), '沒有桌次被標示').toEqual([]);
    const after = await mapScroll(page);
    expect(Math.abs(after.left - before.left), '座位圖沒有左右捲動').toBeLessThanOrEqual(1);
    expect(Math.abs(after.top - before.top), '座位圖沒有上下捲動').toBeLessThanOrEqual(1);
  });

  test('PRM-AC31：搜尋「xyz」→「找不到「xyz」。」，沒有桌次被標示；用王小明的分機「1234」搜尋 → 也是找不到', async ({ page }) => {
    await openSeatsMap(page);
    await seatSearch(page).fill('xyz');
    await expect(notFoundLine(page, 'xyz')).toBeVisible();
    expect(await highlightedTables(page)).toEqual([]);

    await seatSearch(page).fill('1234');
    await expect(notFoundLine(page, '1234')).toBeVisible();
    expect(await highlightedTables(page)).toEqual([]);
  });
});

test.describe('精簡顯示時的搜尋標示：只有桌號，沒有人數與「已滿」「超過」（PRM-R24、PRM-R31、D-025；seating.md 2.1.6、2.1.9）', () => {
  // 發布頁不顯示人數與狀態（D-025），全部收合後比例低於 80% 的精簡顯示只有桌號。標示是 2 px 的 --accent 邊框（2.1.9），
  // 邊框加粗時內距同步少 1 px：桌號仍完整顯示、在圓形裡，位置與寬度和標示前相同。桌面與手機 320 px 都跑。
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  for (const { n, code, count, keyword } of [
    { n: B10, code: 'B10', count: 10, keyword: '研一同仁10' },
    { n: B13, code: 'B13', count: 11, keyword: `佔位貴賓${B13}-11` },
  ] as const) {
    test(`${count} 位的 ${code} 桌：全部收合、比例低於 80% 時圓形只有桌號「${code}」；搜尋「${keyword}」以 2 px --accent 標示時仍只有桌號、沒有「已滿」「超過」，桌號完整顯示，位置與寬度和標示前相同`, async ({
      page,
    }) => {
      await openSeatsMap(page);
      await collapseAll(page);
      await zoomToCompact(page);

      expect(await textOf(tableButton(page, n)), `標示前：${code} 桌只有桌號`).toBe(code);
      const before = await expectWholeCode(page, n, code, '標示前');

      await seatSearch(page).fill(keyword);
      await expect(resultLine(page, `${keyword}：${code} 桌`)).toBeVisible();
      await expect.poll(() => highlighted(page, n)).toBe(true);
      expect(await zoomValue(page), '搜尋後仍是精簡顯示').toBeLessThan(80);

      expect(await textOf(tableButton(page, n)), `標示中：${code} 桌只有桌號`).toBe(code);
      await expect(mapTable(page, n), '標示中：沒有人數與「已滿」「超過」').not.toContainText(COUNT_OR_STATUS);
      const during = await expectWholeCode(page, n, code, '標示中');
      expectSameBadgePlace(before, during, '標示前後的桌號');
      // 標示一直留著（PRM-R31），量的時候仍在標示中
      expect(await highlighted(page, n), '量的時候仍在標示中').toBe(true);
    });
  }
});

test.describe('同名（PRM-R32、PRM-AC30）', () => {
  test('研發一部的王小明在 B4、業務部的王小明在 A3；「貴賓席」兩位在 B1、A1 → 結果加部門或「（貴賓）」，依 A 區、B 區的順序；所在的桌都被標示', async ({
    page,
    context,
    baseURL,
  }) => {
    await withDb(async (db) => {
      await db.reset();
      await db.registerNew({ name: '王小明', department: '研發一部' }, { tableId: B4 });
      await db.registerNew({ name: '王小明', department: '業務部' }, { tableId: A3 });
      await db.guest('貴賓席', { tableId: B1 });
      await db.guest('貴賓席', { tableId: A1 });
    });
    await setPublished(true);
    await asViewer(context, baseURL);
    await openSeatsMap(page);

    await seatSearch(page).fill('王小明');
    await expectTicketsInOrder(page, ['王小明（業務部）：A3 桌', '王小明（研發一部）：B4 桌']);
    await expect(resultLine(page, '王小明：B4 桌')).toHaveCount(0);
    await expect.poll(() => highlighted(page, A3)).toBe(true);
    await expect.poll(() => highlighted(page, B4)).toBe(true);

    await seatSearch(page).fill('貴賓席');
    await expectTicketsInOrder(page, ['貴賓席（貴賓）：A1 桌', '貴賓席（貴賓）：B1 桌']);
    await expect.poll(() => highlighted(page, A1)).toBe(true);
    await expect.poll(() => highlighted(page, B1)).toBe(true);
    await expect.poll(() => highlighted(page, A3)).toBe(false);
  });
});

// D-031（permissions.md v1.6）：發布頁不畫工作人員桌；工作人員只用在搜尋
test.describe('工作人員（PRM-R24、PRM-R27、PRM-R30～R32、PRM-AC29、PRM-AC53、D-031）', () => {
  test('PRM-AC29：陳大華（總務部）是工作人員 → /seats 的座位圖沒有工作人員桌，控台下方的位置空著（沒有桌次、虛線框與文字，看得到地板）；伺服器回傳的資料沒有工作人員桌，陳大華只在 staff', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSeats();
    await asViewer(context, baseURL);
    await openSeatsMap(page);
    await expectNoStaffTable(page, '開啟時（全部展開）');
    await expect(seatMap(page).getByRole('group', { name: /^[AB]\d{1,2} 桌$/ })).toHaveCount(30);

    // 全部收合、適合視窗：30 桌都看得到，工作人員桌原本的位置（控台下方）也在座位圖區內
    await collapseAll(page);
    await expect(async () => {
      await expectAllInside(page, '全部收合');
    }).toPass({ timeout: 5_000 });
    await expect(landmark(page, '控台')).toBeVisible();
    const controlDesk = await boxOf(landmark(page, '控台'), '控台');
    const spot = await staffSpot(page);
    expect(spot.y, '工作人員桌原本的位置在控台下方').toBeGreaterThan(controlDesk.y + controlDesk.height);
    await expectStaffSpotEmpty(page, '全部收合');

    const { status, body } = await fetchFromPage(page, '/api/seats');
    expect(status).toBe(200);
    const data = body as { tables: { id: number; position: number; people: { displayName: string }[] }[]; staff: { displayName: string; group: string }[] };
    expect(Object.keys(data).sort(), '回應只有 published、tables、staff').toEqual(['published', 'staff', 'tables']);
    expect(data.tables.map((t) => t.id), '沒有工作人員桌（id 0）').not.toContain(STAFF_TABLE);
    expect(data.tables).toHaveLength(30);
    for (const t of data.tables) expect(typeof t.position, `桌次 ${t.id} 的 position`).toBe('number');
    expect(data.tables.flatMap((t) => t.people.map((p) => p.displayName)), '陳大華不在任何一桌的名單裡').not.toContain('陳大華');
    expect(data.staff, '工作人員只有顯示名稱與部門').toContainEqual({ displayName: '陳大華', group: '總務部' });
    for (const s of data.staff) expect(Object.keys(s).sort()).toEqual(['displayName', 'group']);
  });

  test('PRM-AC53：陳大華是工作人員、陳大華_眷屬在 A3；研發一部的王小明在 B4、總務部的王小明是工作人員 → 搜尋「陳大華」依序是「陳大華_眷屬：A3 桌」「陳大華：工作人員」，只有 A3 被標示並在座位圖區內看得到；搜尋「王小明」依序是「王小明（研發一部）：B4 桌」「王小明（總務部）：工作人員」，只有 B4 被標示', async ({
    page,
    context,
    baseURL,
  }) => {
    await withDb(async (db) => {
      await db.reset();
      const { participantId: chen } = await db.registerNew({ name: '陳大華', department: '總務部' }, { tableId: STAFF_TABLE });
      await db.dependent(chen, { tableId: A3 });
      await db.registerNew({ name: '王小明', department: '研發一部' }, { tableId: B4 });
      await db.registerNew({ name: '王小明', department: '總務部' }, { tableId: STAFF_TABLE });
    });
    await setPublished(true);
    await asViewer(context, baseURL);
    await openSeatsMap(page);

    await seatSearch(page).fill('陳大華');
    await expectTicketsInOrder(page, ['陳大華_眷屬：A3 桌', '陳大華：工作人員']);
    await expect(ticketStub(ticketOf(page, '陳大華_眷屬：A3 桌'))).toHaveText('A3 桌');
    await expect(ticketStub(ticketOf(page, '陳大華：工作人員'))).toHaveText('工作人員');
    await expect.poll(() => highlightedTables(page)).toEqual(['A3 桌']);
    await expect.poll(() => isInside(mapTable(page, A3), seatMap(page)), { message: 'A3 桌捲到座位圖區內看得到' }).toBe(true);

    await seatSearch(page).fill('王小明');
    await expectTicketsInOrder(page, ['王小明（研發一部）：B4 桌', '王小明（總務部）：工作人員']);
    await expect(ticketStub(ticketOf(page, '王小明（總務部）：工作人員'))).toHaveText('工作人員');
    await expect(resultLine(page, '王小明：B4 桌'), '同名要加部門').toHaveCount(0);
    await expect.poll(() => highlightedTables(page)).toEqual(['B4 桌']);
    await expect.poll(() => isInside(mapTable(page, B4), seatMap(page)), { message: 'B4 桌捲到座位圖區內看得到' }).toBe(true);
    await expectNoHorizontalScroll(page);
  });

  test('搜尋結果只有工作人員時不捲動：先搜尋「王小明」把 B4 捲進來，再改搜尋「陳大華」→ 標示消失，座位圖停在原地', async ({ page, context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
    await openSeatsMap(page);
    await seatSearch(page).fill('王小明');
    await expect.poll(() => highlightedTables(page)).toEqual(['B4 桌']);
    await expect.poll(() => isInside(mapTable(page, B4), seatMap(page))).toBe(true);
    await page.waitForTimeout(800);
    const before = await mapScroll(page);

    await seatSearch(page).fill('陳大華');
    await expectTicketsInOrder(page, ['陳大華：工作人員']);
    await expect.poll(() => highlightedTables(page), { message: '關鍵字改變，原本的標示消失；工作人員沒有桌次可以標示' }).toEqual([]);
    await page.waitForTimeout(800);
    const after = await mapScroll(page);
    expect(Math.abs(after.left - before.left), '座位圖沒有左右捲動').toBeLessThanOrEqual(1);
    expect(Math.abs(after.top - before.top), '座位圖沒有上下捲動').toBeLessThanOrEqual(1);
  });
});

test.describe('內容是開啟當下的資料（PRM-R29、PRM-AC32）', () => {
  test('丙（沒有權限）開著 /seats，甲停止發布 → 丙的頁面不變；丙重新整理 →「座位表還沒有發布，請稍後再看。」', async ({ page, context, baseURL }) => {
    await seedSeats();
    await signInWithoutAccess(context, requireBaseURL(baseURL), BING);
    await openSeatsMap(page);

    await setPublished(false); // 甲在對話框取消打勾
    await page.waitForTimeout(1000);
    await expect(seatMap(page)).toBeVisible();
    await seatSearch(page).fill('王小明');
    await expect(resultLine(page, '王小明：B4 桌')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
    await expect(page.getByText(NOT_PUBLISHED, { exact: true })).toBeVisible();
    await expect(seatSearch(page)).toHaveCount(0);
  });
});

test.describe('開啟時全部展開、全部收合與縮放（PRM-R25、PRM-AC33、D-025）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('PRM-AC33：開啟時所有桌次都是名單卡片（沒有工作人員桌，D-031）、比例 100%、按鈕是「全部收合」；場地圖水平置中、從最上方開始，看得到舞台', async ({
    page,
  }) => {
    await openSeatsMap(page);
    await expectOpeningState(page, `開啟時（${page.viewportSize()?.width ?? 0} px）`);
  });

  test('PRM-AC33：按「全部收合」→ 圓形、適合視窗、30 桌全部可見，按鈕變「全部展開」；放大到 120% 後重新整理 → 回到全部展開、100%、水平置中；收合後放大並捲到下面，再按「全部展開」→ 名單卡片、100%、水平置中、從最上方開始；一直按縮小 → 最小停在 25%', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openSeatsMap(page);
    await expectOpeningState(page, '開啟時');

    await collapseAll(page);
    await expect(toolbarButton(page, '全部收合'), '收合後沒有「全部收合」').toHaveCount(0);
    await expectAllCircles(page, '全部收合');
    await expect(async () => {
      await expectAllInside(page, '全部收合');
    }).toPass({ timeout: 5_000 });
    const fit = await zoomValue(page);
    await toolbarButton(page, '適合視窗').click();
    await expect.poll(() => zoomValue(page), { message: '全部收合後就是適合視窗的比例' }).toBe(fit);

    for (let i = 0; i < 40 && (await zoomValue(page)) < 120; i++) await toolbarButton(page, '放大').click();
    expect(await zoomValue(page)).toBeGreaterThanOrEqual(120);
    await reloadSeats(page);
    await expectOpeningState(page, '收合並放大到 120% 後重新整理');

    // 收合、放大到 200% 並把座位圖捲到左下，再按「全部展開」：回到開啟時的樣子，不沿用比例與捲動位置
    await collapseAll(page);
    for (let i = 0; i < 40; i++) await toolbarButton(page, '放大').click();
    expect(await zoomValue(page)).toBe(200);
    await scrollMapTo(page, { left: 0, top: 1_000_000 });
    expect((await mapScroll(page)).top, '先把座位圖捲到下面').toBeGreaterThan(0);
    await expandAll(page);
    await expectOpeningState(page, '再按「全部展開」');

    for (let i = 0; i < 40; i++) await toolbarButton(page, '縮小').click();
    expect(await zoomValue(page)).toBe(25);
  });

  test('展開狀態與比例都不記住：全部收合後重新整理、再開一次都回到全部展開與 100%；全部展開時放大後重新整理也回到 100%；座位安排頁記住的展開狀態與比例不會帶到發布頁（PRM-R25）', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openSeatsMap(page);
    await collapseAll(page);
    await reloadSeats(page);
    await expectOpeningState(page, '全部收合後重新整理');

    await collapseAll(page);
    await openSeatsMap(page);
    await expectOpeningState(page, '全部收合後再開一次');

    for (let i = 0; i < 2; i++) await toolbarButton(page, '放大').click();
    expect(await zoomValue(page)).toBeGreaterThan(100);
    await reloadSeats(page);
    await expectOpeningState(page, '全部展開時放大後重新整理');

    // 座位安排頁（只能檢視也能展開與縮放）會記住自己的檢視（SEAT-R70），發布頁不沿用
    await openSeating(page);
    await showMap(page);
    await expandAll(page);
    for (let i = 0; i < 2; i++) await toolbarButton(page, '放大').click();
    expect(await zoomValue(page)).toBeGreaterThan(100);
    await openSeatsMap(page);
    await expectOpeningState(page, '座位安排頁全部展開並放大之後');

    await openSeating(page);
    await showMap(page);
    if (await toolbarButton(page, '全部收合').isVisible()) await toolbarButton(page, '全部收合').click();
    await expect(toolbarButton(page, '全部展開')).toBeVisible();
    for (let i = 0; i < 3; i++) await toolbarButton(page, '放大').click();
    await openSeatsMap(page);
    await expectOpeningState(page, '座位安排頁全部收合並手動縮放之後');
  });

  test('範圍和座位安排頁相同：一直按放大最大停在 200%；全部收合後放大，再按「適合視窗」→ 回到全部收合時的比例，30 桌全部可見（SEAT-R63、SEAT-R64）', async ({
    page,
  }) => {
    await openSeatsMap(page);
    for (let i = 0; i < 40; i++) await toolbarButton(page, '放大').click();
    expect(await zoomValue(page)).toBe(200);

    await collapseAll(page);
    const fit = await zoomValue(page);
    for (let i = 0; i < 3; i++) await toolbarButton(page, '放大').click();
    expect(await zoomValue(page)).not.toBe(fit);
    await toolbarButton(page, '適合視窗').click();
    await expect.poll(() => zoomValue(page)).toBe(fit);
    await expect(async () => {
      await expectAllInside(page, '適合視窗');
    }).toPass({ timeout: 5_000 });
  });

  test('按住 Ctrl 滾動滾輪改變比例；在空白處按住拖曳平移座位圖，整頁不捲動（SEAT-R66、SEAT-R67）', async ({ page }) => {
    desktopOnly(page);
    await openSeatsMap(page);
    const map = await seatMap(page).boundingBox();
    if (!map) throw new Error('量不到座位圖區');
    const before = await zoomValue(page);

    await page.mouse.move(map.x + map.width / 2, map.y + map.height / 2);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -300);
    await page.keyboard.up('Control');
    await expect.poll(() => zoomValue(page)).toBeGreaterThan(before);

    for (let i = 0; i < 25; i++) await toolbarButton(page, '放大').click();
    const point = await blankPointIn(seatMap(page));
    const t1 = await mapTable(page, B1).boundingBox();
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await page.mouse.move(point.x - 60, point.y - 40, { steps: 6 });
    await page.mouse.move(point.x - 160, point.y - 120, { steps: 10 });
    await page.mouse.up();
    const t1After = await mapTable(page, B1).boundingBox();
    if (!t1 || !t1After) throw new Error('量不到 B1 桌');
    expect(Math.abs(t1After.x - t1.x) + Math.abs(t1After.y - t1.y)).toBeGreaterThan(50);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
    await expectNoHorizontalScroll(page);
  });
});

// D-029（permissions.md v1.4）把 PRM-AC34 從「沿用這個瀏覽器的深色」改成「固定用尾牙主題配色」：原本預期 /seats 是深色的測試
// 依新的驗收條件改寫（規格改變，不是放寬）。這個瀏覽器的選擇照舊記著，回到其他頁仍是原本的配色。
test.describe('尾牙主題配色（PRM-R23、COM-R18、2.3.1、PRM-AC34、D-029）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
    await recordFirstFrame(context);
  });

  test('PRM-AC34：這個瀏覽器選了深色 → 開 /seats 是尾牙主題配色（底色 #12060A，不是深色的 #0F1420），第一次繪製就是；頁面上沒有介面配色鈕；回到座位安排頁仍是深色', async ({
    page,
  }) => {
    await openSeating(page);
    await chooseTheme(page, 'dark');
    await expectPageTheme(page, 'dark');

    await page.goto('/seats');
    await expectBigwinFirstFrame(page);
    await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
    await expect(seatMap(page)).toBeVisible();
    await expect(zoomText(page)).toBeVisible();
    // 前端程式掛上之後也不會換回這個瀏覽器的深色
    await expectBigwinPage(page);
    expect(await tokenColor(page, '--background'), '--background 計算後是 #12060A').toBe('rgb(18, 6, 10)');
    await expect(anyThemeButton(page)).toHaveCount(0);

    await openSeating(page);
    await expectFirstFrame(page, 'dark');
    await expectPageTheme(page, 'dark');
  });

  test('PRM-AC34：這個瀏覽器選了淺色 → 開 /seats 也是尾牙主題配色，第一次繪製就是；回到座位安排頁仍是淺色', async ({ page }) => {
    await openSeating(page);
    // 先選深色再選回淺色：這個瀏覽器記著「淺色」這個選擇
    await chooseTheme(page, 'dark');
    await chooseTheme(page, 'light');
    await expectPageTheme(page, 'light');

    await page.goto('/seats');
    await expectBigwinFirstFrame(page);
    await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
    await expect(seatMap(page)).toBeVisible();
    await expect(zoomText(page)).toBeVisible();
    await expectBigwinPage(page);
    await expect(anyThemeButton(page)).toHaveCount(0);

    await openSeating(page);
    await expectFirstFrame(page, 'light');
    await expectPageTheme(page, 'light');
  });

  test('未發布時也是（2.3.1：含未發布）：選了深色開未發布的 /seats → 第一次繪製就是尾牙主題配色，沒有介面配色鈕', async ({ page }) => {
    await setPublished(false);
    await openSeating(page);
    await chooseTheme(page, 'dark');
    await expectPageTheme(page, 'dark');

    await page.goto('/seats');
    await expectBigwinFirstFrame(page);
    await expect(page.getByText(NOT_PUBLISHED, { exact: true })).toBeVisible();
    await expectBigwinPage(page);
    await expect(anyThemeButton(page)).toHaveCount(0);
  });

  test('不靠頁面的 JavaScript：選了深色、擋掉 /_next/static 的 .js 後開 /seats（已發布與未發布）→ 仍是尾牙主題配色；座位安排頁仍是深色', async ({
    page,
  }) => {
    await openSeating(page);
    await chooseTheme(page, 'dark');
    await expectPageTheme(page, 'dark');
    await blockAppScripts(page);

    await page.goto('/seats', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE }).filter({ visible: true })).toBeVisible();
    await expectBigwinPage(page);

    await setPublished(false);
    await page.goto('/seats', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE }).filter({ visible: true })).toBeVisible();
    await expectBigwinPage(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(await htmlTheme(page), '座位安排頁的 <html> 仍是 data-theme="dark"').toBe('dark');
    await expect.poll(() => pageColors(page), { message: '座位安排頁仍是深色' }).toEqual(expectedPageColors('dark'));
  });
});

test.describe('各種寬度（PRM-R34、PRM-AC35、第 2.3 節）', () => {
  /**
   * 在目前的寬度開 /seats、搜尋「xyz」與「王」、點 B4 桌，檢查版面：
   * 768 px 以上工具列一列，依序是縮小、比例、放大、適合視窗、搜尋框（320 px）、「全部收合」；
   * 767 px 以下第一列是縮小、比例、放大、適合視窗、「全部收合」，第二列是滿版的搜尋框；
   * 搜尋結果（與找不到的提示）在工具列下方、座位圖區上方，從頁面左邊開始；名單桌面從座位圖區右側浮出、手機是 Dialog。
   * D-029：最上方是滿版的主題橫幅，768 px 以上有拉霸機、767 px 以下沒有（英文小標換成短的）；工具列在橫幅下方；
   * 「SEATING CHART」金牌不蓋到工具列與搜尋結果（PRM-AC35、PRM-AC46）。
   */
  async function checkWidth(page: Page, width: number) {
    await openSeatsMap(page);
    await expect.poll(() => zoomValue(page)).toBe(100);
    await expectNoHorizontalScroll(page);

    // 內容全寬，左右留 24 px（767 px 以下 16 px）；主題橫幅裡的 H1 也對齊這個留白
    const mobile = width <= 767;
    const side = mobile ? 16 : 24;
    const title = await boxOf(page.getByRole('heading', { level: 1, name: SEATS_TITLE }), '標題');
    expect(Math.abs(title.x - side), `${width} px：左邊留白`).toBeLessThanOrEqual(2);

    // 主題橫幅滿版、在最上方；768 px 以上有拉霸機，767 px 以下沒有，英文小標是「THE BIGWIN · ANNUAL PARTY」
    const top = await boxOf(seatsBanner(page), '主題橫幅');
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(top.y, `${width} px：主題橫幅在最上方`).toBeLessThanOrEqual(1);
    expect(Math.abs(top.x), `${width} px：主題橫幅滿版（左緣）`).toBeLessThanOrEqual(1);
    expect(Math.abs(top.width - clientWidth), `${width} px：主題橫幅滿版（寬）`).toBeLessThanOrEqual(1);
    const bannerText = (await seatsBanner(page).innerText()).replace(/\s+/g, ' ');
    if (mobile) {
      await expect(slotReels(page), `${width} px：767 px 以下沒有拉霸機`).toBeHidden();
      expect(bannerText, `${width} px：英文小標`).toContain(BIGWIN_SUBTITLE_MOBILE);
      expect(bannerText, `${width} px：英文小標沒有 MICROPROGRAM`).not.toContain('MICROPROGRAM');
    } else {
      await expect(slotReels(page), `${width} px：768 px 以上有拉霸機`).toBeVisible();
      expect(bannerText, `${width} px：英文小標`).toContain(BIGWIN_SUBTITLE);
    }

    await expect(toolbarButton(page, '全部收合'), `${width} px：切換鈕是「全部收合」`).toBeVisible();
    const bar = await toolbarBoxes(page);
    expect(bar.zoomOut.y, `${width} px：工具列在標題下方`).toBeGreaterThanOrEqual(title.y + title.height - 1);
    expect(bar.zoomOut.y, `${width} px：工具列在主題橫幅下方`).toBeGreaterThanOrEqual(top.y + top.height - 1);
    const zoomItems: Named[] = [
      { name: '縮小', box: bar.zoomOut },
      { name: '比例', box: bar.pct },
      { name: '放大', box: bar.zoomIn },
      { name: '適合視窗', box: bar.fit },
    ];
    if (mobile) {
      const firstRow: Named[] = [...zoomItems, { name: '全部收合', box: bar.toggle }];
      expectRowInOrder(firstRow, `${width} px 工具列第一列`);
      const firstRowBottom = Math.max(...firstRow.map((i) => i.box.y + i.box.height));
      expect(bar.search.y, `${width} px：搜尋框在工具列第二列`).toBeGreaterThanOrEqual(firstRowBottom - 1);
      expect(Math.abs(bar.search.x - side), `${width} px：搜尋框從左邊留白開始`).toBeLessThanOrEqual(2);
      expect(Math.abs(bar.search.width - (width - 2 * side)), `${width} px：搜尋框滿版`).toBeLessThanOrEqual(4);
    } else {
      expectRowInOrder([...zoomItems, { name: '搜尋框', box: bar.search }, { name: '全部收合', box: bar.toggle }], `${width} px 工具列`);
      expect(Math.abs(bar.search.width - 320), `${width} px：搜尋框寬 320 px`).toBeLessThanOrEqual(4);
    }
    const map = await boxOf(seatMap(page), '座位圖區');
    expect(map.y, `${width} px：座位圖區在工具列下方`).toBeGreaterThanOrEqual(toolbarBottom(bar) - 1);

    await expectPlateClear(page, [], `${width} px：開啟時`);

    await seatSearch(page).fill('xyz');
    await expectBetweenToolbarAndMap(page, notFoundLine(page, 'xyz'), side, `${width} px：「找不到「xyz」。」`);
    await expectPlateClear(page, [notFoundLine(page, 'xyz')], `${width} px：找不到`);
    await seatSearch(page).fill('王');
    await expectBetweenToolbarAndMap(page, resultLine(page, '王小明：B4 桌'), side, `${width} px：搜尋結果`);
    await expectTicketsInOrder(page, ['王小明：B4 桌', '王小明_眷屬：B4 桌']);
    await expectPlateClear(page, [resultList(page)], `${width} px：搜尋結果`);
    await expectNoHorizontalScroll(page);

    await tableButton(page, B4).click();
    if (mobile) {
      const dialog = page.getByRole('dialog', { name: 'B4 桌', exact: true });
      await expect(dialog, `${width} px：名單是 Dialog`).toBeVisible();
      const box = await dialog.boundingBox();
      if (!box) throw new Error('量不到 Dialog');
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await expectNoHorizontalScroll(page);
      await dialog.getByRole('button', { name: '關閉' }).first().click();
    } else {
      const panel = page.getByRole('region', { name: 'B4 桌', exact: true });
      await expect(panel, `${width} px：名單從座位圖區右側浮出`).toBeVisible();
      await expect(page.getByRole('dialog', { name: 'B4 桌', exact: true })).toHaveCount(0);
      const box = await panel.boundingBox();
      const mapBox = await seatMap(page).boundingBox();
      if (!box || !mapBox) throw new Error('量不到名單或座位圖區');
      expect(Math.abs(box.width - 360), `${width} px：名單寬 360 px`).toBeLessThanOrEqual(2);
      expect(box.x + box.width, '在座位圖區的右側').toBeLessThanOrEqual(mapBox.x + mapBox.width + 1);
      expect(box.x + box.width, '貼著座位圖區的右側').toBeGreaterThan(mapBox.x + mapBox.width - 40);
      await expectNoHorizontalScroll(page);
      await panel.getByRole('button', { name: '關閉' }).first().click();
    }
  }

  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('桌面瀏覽器：320、375、430、768、1024、1280 px 都沒有整頁水平捲動；768 px 以上工具列一列（縮小、比例、放大、適合視窗、搜尋框、「全部收合」），767 px 以下第一列是縮放與「全部收合」、第二列是滿版搜尋框；結果在工具列下方；767 px 以下名單是 Dialog，以上從座位圖區右側浮出；主題橫幅 768 px 以上有拉霸機、767 px 以下沒有；金牌不蓋到工具列與搜尋結果', async ({
    page,
  }) => {
    test.skip(isMobileWidth(page), '手機專案只驗 320 px（下一個測試）');
    test.setTimeout(120_000);
    for (const width of [320, 375, 430, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await test.step(`${width} px`, () => checkWidth(page, width));
    }
  });

  test('手機 320 px（觸控）：沒有整頁水平捲動；工具列第一列是縮放與「全部收合」、第二列是滿版搜尋框，結果在搜尋框下方；名單是 Dialog；主題橫幅沒有拉霸機', async ({
    page,
  }) => {
    test.skip(!isMobileWidth(page), '手機寬度');
    await checkWidth(page, page.viewportSize()?.width ?? 320);
  });
});

test.describe('載入中（第 2.3 節「狀態」、D-025）', () => {
  // 關掉 JavaScript 開 /seats：畫面停在伺服器送出的載入中畫面（loading.tsx 的串流 fallback，或發布頁在瀏覽器量好座位圖區大小之前的
  // Skeleton），可以量 Skeleton 的形狀。卡片形狀：寬高都至少 40 px、寬高比 0.6～2、圓角小於短邊的 1/4（不是圓形）；
  // 包住 3 個以上卡片形狀的是外層（格線、欄），不算一張卡片；卡片裡面的區塊也不重複算。
  test.use({ javaScriptEnabled: false });

  test('座位圖顯示 30 張展開卡片形狀的 Skeleton（不是圓形），不顯示文字', async ({ page, context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
    await page.goto('/seats', { waitUntil: 'domcontentloaded' });
    const loading = page.getByRole('status', { name: '載入中' }).filter({ visible: true }).first();
    await expect(loading, '關掉 JavaScript 時畫面停在載入中').toBeVisible();

    const info = await loading.evaluate((region) => {
      const els = Array.from(region.querySelectorAll('*'));
      const radius = (el: Element) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const isCircle = (el: Element) => {
        const r = el.getBoundingClientRect();
        return r.width >= 40 && Math.abs(r.width - r.height) < 1 && radius(el) >= r.width / 2 - 1;
      };
      const isCardShape = (el: Element) => {
        const r = el.getBoundingClientRect();
        if (r.width < 40 || r.height < 40) return false;
        const ratio = r.width / r.height;
        return ratio >= 0.6 && ratio <= 2 && radius(el) < Math.min(r.width, r.height) / 4;
      };
      const shapes = els.filter(isCardShape);
      const inside = (el: Element) => shapes.filter((s) => s !== el && el.contains(s)).length;
      const candidates = shapes.filter((s) => inside(s) < 3);
      const cards = candidates.filter((c) => !candidates.some((o) => o !== c && o.contains(c)));
      return { text: (region as HTMLElement).innerText.trim(), circles: els.filter(isCircle).length, cards: cards.length };
    });
    expect(info.text, '載入中不顯示文字').toBe('');
    expect(info.circles, '沒有圓形的 Skeleton（D-025 改成卡片）').toBe(0);
    expect(info.cards, '30 張展開卡片形狀的 Skeleton').toBe(30);
  });

  test('主題橫幅照常顯示（含 H1「尾牙座位表」），在 Skeleton 上方；整頁是尾牙主題配色（第 2.3 節「狀態」、2.3.1：載入中也是，D-029）', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSeats();
    await asViewer(context, baseURL);
    await page.goto('/seats', { waitUntil: 'domcontentloaded' });
    const loading = page.getByRole('status', { name: '載入中' }).filter({ visible: true }).first();
    await expect(loading, '關掉 JavaScript 時畫面停在載入中').toBeVisible();

    const shownBanner = page.getByRole('banner').filter({ visible: true });
    await expect(shownBanner, '載入中也有主題橫幅').toHaveCount(1);
    await expect(shownBanner.getByRole('heading', { level: 1, name: SEATS_TITLE }), '主題橫幅裡有 H1').toBeVisible();
    const top = await boxOf(shownBanner, '主題橫幅');
    const skeleton = await boxOf(loading, '載入中的 Skeleton');
    expect(skeleton.y, 'Skeleton 在主題橫幅下方').toBeGreaterThanOrEqual(top.y + top.height - 1);
    // 主題橫幅不在載入中的區域裡：Skeleton 照樣不顯示文字
    expect((await loading.innerText()).trim(), '載入中的區域不顯示文字').toBe('');
    await expectBigwinPage(page);
  });
});

test.describe('座位安排頁不變（D-025、D-031 只改發布頁）', () => {
  test('同一份資料在座位安排頁：B4 仍顯示「3/10」、B10「已滿」、B13「超過」、工作人員桌照常畫出且「已滿」，B4 的無障礙名稱仍有人數；展開後名單列仍有素食、兒童椅標示與「賓」', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSeats();
    await asViewer(context, baseURL);
    await openSeating(page);
    await showMap(page);
    await expect(mapTable(page, B4)).toContainText('3/10');
    await expect(mapTable(page, B10)).toContainText('已滿');
    await expect(mapTable(page, B13)).toContainText('超過');
    await expect(staffTable(page)).toContainText('已滿');
    // 座位安排頁的無障礙名稱以人數結尾（helpers/seating-page.ts 開頭：例如「B4 桌，主桌，研發一部，4/10」）
    await expect(tableButton(page, B4)).toHaveAccessibleName(/^B4 桌，.*3\/10$/);

    await expandAll(page);
    await expect(mapTable(page, B10)).toContainText('已滿');
    await expect(mapTable(page, B13)).toContainText('超過');
    const rows = cardRows(page, B4);
    await expect(rows.nth(0).getByLabel('素食', { exact: true })).toHaveCount(1);
    await expect(rows.nth(1).getByLabel('兒童椅', { exact: true })).toHaveCount(1);
    await expect(rows.nth(2)).toContainText('賓');
  });
});

// ---- D-029：尾牙主題「THE BIGWIN」（permissions.md v1.4 第 2.3 節、2.3.1、2.3.2；PRM-AC46～AC48）

test.describe('尾牙主題：主題橫幅（PRM-AC46、第 2.3 節「版面」「主題橫幅」、第 4.3 節、D-029）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('PRM-AC46：1280 px → 最上方是滿版的主題橫幅：由上而下英文小標「THE BIGWIN · MICROPROGRAM ANNUAL PARTY」、H1「尾牙座位表」、標語「— Winner winner, chicken dinner —」（字級、字型與顏色依第 2.3 節），右邊垂直置中是拉霸機；英文小標與標語不是標題', async ({
    page,
  }) => {
    test.skip(isMobileWidth(page), '1280 px 的驗收條件；767 px 以下在下一個測試');
    await openSeatsMap(page);
    await expectBannerLook(page);
  });

  test('PRM-AC46：767 px 以下（桌面瀏覽器 375 px、手機 320 px）→ 沒有拉霸機，英文小標是「THE BIGWIN · ANNUAL PARTY」；字級縮小（H1 32/40 px、英文小標 11 px、標語 14 px），上下內距 16 px；沒有整頁水平捲動', async ({
    page,
  }) => {
    if (!isMobileWidth(page)) await page.setViewportSize({ width: 375, height: 800 });
    await openSeatsMap(page);
    await expectBannerLook(page);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('尾牙主題：座位圖（PRM-AC46、2.3.2、D-029）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('PRM-AC46：座位圖區底色是 --bigwin-floor，不另加 1 px --border 邊框；金框上緣正中掛「SEATING CHART」金牌（裝飾 aria-hidden、金底深紅字、Cinzel 900 18 px，767 px 以下 13 px），不蓋到工具列與搜尋結果', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const mobile = isMobileWidth(page);

    expect(await backgroundAt(page, await floorPoint(page)), '座位圖區空白處的底色是 --bigwin-floor').toBe(FLOOR);
    const region = await stylesOf(seatMap(page));
    const border = await tokenColor(page, '--border');
    expect(
      region.borderTopWidth === '1px' && region.borderTopStyle !== 'none' && region.borderTopColor === border,
      `座位圖區不另加 1 px --border 邊框（量到 ${region.borderTopWidth} ${region.borderTopStyle} ${region.borderTopColor}）`,
    ).toBe(false);

    const plate = chartPlate(page);
    await expect(plate).toHaveCount(1);
    await expect(plate).toBeVisible();
    await expect(plate, '金牌是裝飾').toHaveAttribute('aria-hidden', 'true');
    await expect(plate).toHaveText(CHART_PLATE_TEXT);
    const p = await boxOf(plate, '金牌');
    const map = await boxOf(seatMap(page), '座位圖區');
    const off = p.x + p.width / 2 - (map.x + map.width / 2);
    expect(Math.abs(off), `金牌在座位圖區左右的正中間（差 ${off.toFixed(1)} px）`).toBeLessThanOrEqual(4);
    expect(p.y, '金牌掛在金框上緣：上緣高過座位圖區').toBeLessThan(map.y);
    expect(p.y + p.height, '金牌掛在金框上緣：下緣跨過 6 px 的金框').toBeGreaterThan(map.y - 7);
    const text = await shownText(plate, CHART_PLATE_TEXT, '金牌的字');
    expect(text.fontFamily, '金牌用 Cinzel').toMatch(/Cinzel/);
    expect(text.fontWeight, '金牌 900').toBe('900');
    expect(text.fontSize, '金牌字級').toBe(mobile ? '13px' : '18px');
    expect(toneOf(await rgbaOf(page, [text.color])), '金牌是深紅字').toBe('red');
    expect(await hasTone(page, plate, 'gold'), '金牌是金底（--bigwin-gold）').toBe(true);

    await expectPlateClear(page, [], '開啟時');
    await seatSearch(page).fill('王小明');
    await expectTicketsInOrder(page, ['王小明：B4 桌', '王小明_眷屬：B4 桌']);
    await expectPlateClear(page, [resultList(page)], '搜尋「王小明」');
    await seatSearch(page).fill('xyz');
    await expect(notFoundLine(page, 'xyz')).toBeVisible();
    await expectPlateClear(page, [notFoundLine(page, 'xyz')], '找不到「xyz」');
  });

  test('PRM-AC46、2.3.2 地標：舞台是淡金（--bigwin-stage），上下兩行「STAGE」（Cinzel 900）與「舞台」（--bigwin-stage-foreground）；出入口紅底（--bigwin-plate）米白字；領獎區、控台照舊 --muted、--muted-foreground', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const stageWord = seatMap(page).getByText(/^stage$/i);
    await expect(stageWord, '舞台有「STAGE」').toHaveCount(1);
    await expect(landmark(page, '舞台'), '舞台有「舞台」').toHaveCount(1);
    const stage = await boxOf(landmark(page, '舞台'), '「舞台」');
    const word = await boxOf(stageWord, '「STAGE」');
    expect(word.y + word.height, '「STAGE」在「舞台」上面').toBeLessThanOrEqual(stage.y + 1);
    const offset = word.x + word.width / 2 - (stage.x + stage.width / 2);
    expect(Math.abs(offset), `「STAGE」和「舞台」都在舞台的正中間（差 ${offset.toFixed(1)} px）`).toBeLessThanOrEqual(4);
    const wordLook = await stylesOf(stageWord);
    expect(wordLook.fontFamily, '「STAGE」用 Cinzel').toMatch(/Cinzel/);
    expect(wordLook.fontWeight, '「STAGE」900').toBe('900');
    expect(await hexIn(page, (await stylesOf(landmark(page, '舞台'))).color), '「舞台」的字是 --bigwin-stage-foreground').toBe(STAGE_FOREGROUND);
    expect(await surfaceTone(page, await nearestSurface(landmark(page, '舞台'))), '舞台底色是淡金（--bigwin-stage）').toBe('gold');

    const exit = landmark(page, '出入口');
    expect(await hexIn(page, (await stylesOf(exit)).color), '出入口米白字（--bigwin-plate-foreground）').toBe(BIGWIN_FOREGROUND);
    expect(await surfaceTone(page, await nearestSurface(exit)), '出入口紅底（--bigwin-plate）').toBe('red');

    for (const name of ['領獎區', '控台'] as const) {
      const look = await lookOf(landmark(page, name));
      expect(look.background, `${name}的底色是 --muted`).toBe(MUTED);
      expect(look.color, `${name}的字是 --muted-foreground`).toBe(MUTED_FOREGROUND);
    }
  });

  test('PRM-AC46：B4 卡片是金底（--bigwin-table）、1 px --bigwin-table-edge 邊框、外圈 3 px 深紅光環，桌號牌「B4 桌」紅底（--bigwin-plate）米白字、Cinzel 900；B8（空桌）沒有金底與光環、虛線 --border，桌號牌沒有底色只有 1 px 細框，桌號用 --muted-foreground', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const b4 = await frameOf(mapTable(page, B4), 'B4 卡片');
    expect(b4.backgroundImage, 'B4 卡片的底是漸層').toContain('linear-gradient');
    expect(await surfaceTone(page, b4), 'B4 卡片是金底').toBe('gold');
    expect(b4.borderTopWidth, 'B4 卡片 1 px 邊框').toBe('1px');
    expect(b4.borderTopStyle, 'B4 卡片的邊框是實線').toBe('solid');
    expect(await hexIn(page, b4.borderTopColor), 'B4 卡片的邊框是 --bigwin-table-edge').toBe(TABLE_EDGE);
    expect(await hasRing(page, mapTable(page, B4), isRed), 'B4 卡片外圈 3 px 深紅光環').toBe(true);

    const plate = await stylesOf(tableButton(page, B4));
    expect(plate.backgroundImage, '桌號牌是漸層').toContain('linear-gradient');
    expect(await surfaceTone(page, plate), '桌號牌紅底（--bigwin-plate）').toBe('red');
    const plateText = await ownText(tableButton(page, B4), 'B4 桌', 'B4 的桌號牌');
    expect(await hexIn(page, plateText.color), '桌號牌米白字（--bigwin-plate-foreground）').toBe(BIGWIN_FOREGROUND);
    expect(plateText.fontFamily, '桌號牌用 Cinzel').toMatch(/Cinzel/);
    expect(plateText.fontWeight, '桌號牌 900').toBe('900');

    const b8 = await frameOf(mapTable(page, B8), 'B8 卡片');
    expect(b8.backgroundImage, 'B8 沒有金底').toBe('none');
    expect(await surfaceTone(page, b8), 'B8 沒有金底').not.toBe('gold');
    expect(b8.borderTopStyle, 'B8 是虛線').toBe('dashed');
    expect(b8.borderTopColor, 'B8 的虛線是 --border').toBe(await tokenColor(page, '--border'));
    expect(await hasRing(page, mapTable(page, B8), isRed), 'B8 沒有光環').toBe(false);
    const b8Plate = await stylesOf(tableButton(page, B8));
    expect(b8Plate.backgroundImage, 'B8 的桌號牌沒有底色').toBe('none');
    expect((await rgbaOf(page, [b8Plate.backgroundColor]))[0]?.a, 'B8 的桌號牌沒有底色').toBe(0);
    expect(b8Plate.borderTopWidth, 'B8 的桌號牌只有 1 px 細框').toBe('1px');
    expect(await hexIn(page, (await ownText(mapTable(page, B8), 'B8 桌', 'B8 的桌號')).color), 'B8 的桌號用 --muted-foreground').toBe(
      MUTED_FOREGROUND,
    );
  });

  test('2.3.2 展開卡片的文字：備註名稱與名單的姓名 --bigwin-ink，部門與座號 --bigwin-ink-muted；空位列底色 --bigwin-ink 10%、文字 --bigwin-ink-muted', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const colorOf = async (scope: Locator, text: string) => hexIn(page, (await ownText(scope, text, text)).color);
    expect(await colorOf(mapTable(page, B4), '王小明'), 'B4 卡片的姓名').toBe(INK);
    expect(await colorOf(mapTable(page, B4), '研發一部＋貴賓'), 'B4 卡片的部門').toBe(INK_MUTED);
    expect(await colorOf(cardRows(page, B4).first(), '1'), 'B4 卡片的座號').toBe(INK_MUTED);
    expect(await colorOf(mapTable(page, B2), '主桌'), 'B2 卡片的備註名稱').toBe(INK);

    const empty = cardRows(page, B4).nth(3);
    await expect(empty).toContainText('空位');
    expect(await colorOf(empty, '空位'), '空位列的文字').toBe(INK_MUTED);
    // 半透明的底色疊在白底上比對（canvas 讀回半透明顏色有誤差）
    const actual = await overWhite(page, (await stylesOf(empty)).backgroundColor);
    const expected = await overWhite(page, 'rgba(74, 6, 16, 0.1)');
    for (let i = 0; i < 3; i++) {
      expect(Math.abs((actual[i] ?? 0) - (expected[i] ?? 0)), `空位列的底色是 --bigwin-ink 10%（量到 ${actual.join(', ')}，應為 ${expected.join(', ')}）`).toBeLessThanOrEqual(
        2,
      );
    }
  });

  test('2.3.2 收合圓形、精簡顯示：金色籌碼（--bigwin-chip）、1 px --bigwin-table-edge 邊框、外圈深紅光環；桌號 --bigwin-ink，備註名稱或部門 --bigwin-ink-muted；空桌 B8 沒有金底與光環、虛線，桌號與「空桌」用 --muted-foreground', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await openSeatsMap(page);
    await collapseAll(page);
    await zoomToRegular(page);
    await expectGoldChip(page, mapTable(page, B4), '收合：B4 桌');
    await expectGoldChip(page, mapTable(page, B2), '收合：B2 桌');
    // D-031 之前這裡也檢查工作人員桌的金色籌碼；發布頁不畫工作人員桌
    await expectNoStaffTable(page, '收合');
    const colorOf = async (scope: Locator, text: string) => hexIn(page, (await ownText(scope, text, text)).color);
    expect(await colorOf(mapTable(page, B4), 'B4'), '收合：桌號是 --bigwin-ink').toBe(INK);
    expect(await colorOf(mapTable(page, B4), '研發一部＋貴賓'), '收合：部門是 --bigwin-ink-muted').toBe(INK_MUTED);
    expect(await colorOf(mapTable(page, B2), '主桌'), '收合：備註名稱是 --bigwin-ink-muted').toBe(INK_MUTED);

    const b8 = await frameOf(mapTable(page, B8), '收合：B8');
    expect(b8.backgroundImage, '收合：空桌沒有金底').toBe('none');
    expect(await surfaceTone(page, b8), '收合：空桌沒有金底').not.toBe('gold');
    expect(b8.borderTopStyle, '收合：空桌是虛線').toBe('dashed');
    expect(await hasRing(page, mapTable(page, B8), isRed), '收合：空桌沒有光環').toBe(false);
    for (const t of ['B8', '空桌']) expect(await colorOf(mapTable(page, B8), t), `收合：空桌的「${t}」`).toBe(MUTED_FOREGROUND);

    await zoomToCompact(page);
    await expectGoldChip(page, mapTable(page, B4), '精簡顯示：B4 桌');
    expect(await colorOf(mapTable(page, B4), 'B4'), '精簡顯示：桌號是 --bigwin-ink').toBe(INK);
    expect((await frameOf(mapTable(page, B8), '精簡顯示：B8')).backgroundImage, '精簡顯示：空桌沒有金底').toBe('none');
  });

  test('2.3.2 選取：開著名單的桌外圈是 3 px --foreground 光環，其他桌沒有；關閉名單後消失', async ({ page }) => {
    await openSeatsMap(page);
    expect(await hasRing(page, mapTable(page, B4), isForeground), '還沒開名單').toBe(false);
    const detail = await openTableDetail(page, B4);
    await expect
      .poll(() => hasRing(page, mapTable(page, B4), isForeground), { message: '開著 B4 桌的名單：外圈 3 px --foreground 光環' })
      .toBe(true);
    expect(await hasRing(page, mapTable(page, B2), isForeground), '沒開名單的 B2 桌沒有選取的光環').toBe(false);
    await detail.getByRole('button', { name: '關閉' }).first().click();
    await expect(tableDetail(page, B4)).toHaveCount(0);
    await expect.poll(() => hasRing(page, mapTable(page, B4), isForeground), { message: '關閉名單後沒有選取的光環' }).toBe(false);
  });
});

test.describe('尾牙主題：搜尋結果的票券與搜尋標示（PRM-R31、PRM-AC47、第 2.3 節「搜尋」、2.3.2、D-029）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedSeats();
    await asViewer(context, baseURL);
  });

  test('PRM-AC47：搜尋「王小明」→「王小明：B4 桌」「王小明_眷屬：B4 桌」兩張票券（桌面在同一列、由左到右），存根是金色；B4 卡片有 2 px --accent 邊框、光暈與閃爍的燈泡框；減少動態效果後重新整理再搜尋 → 仍有標示與燈泡框，但不閃爍', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const before = await frameOf(mapTable(page, B4), '標示前的 B4 卡片');
    const tickets = ['王小明：B4 桌', '王小明_眷屬：B4 桌'];

    await seatSearch(page).fill('王小明');
    await expectTicketsInOrder(page, tickets);
    if (!isMobileWidth(page)) {
      const row: Named[] = [];
      for (const [i, name] of tickets.entries()) row.push({ name, box: await boxOf(resultTickets(page).nth(i), name) });
      expectRowInOrder(row, '1280 px：兩張票券在同一列、由左到右');
    }
    for (const t of tickets) {
      const stub = ticketStub(ticketOf(page, t));
      await expect(stub, `「${t}」的存根`).toHaveText('B4 桌');
      expect(await hasTone(page, stub, 'gold'), `「${t}」的存根是金色（--bigwin-gold）`).toBe(true);
    }

    await expect.poll(() => highlightedTables(page)).toEqual(['B4 桌']);
    const lit = await bulbsOf(page, B4);
    expect(lit, 'B4 卡片有 2 px --accent 邊框').not.toBeNull();
    expect(lit?.boxShadow, '標示另加光暈').not.toBe('none');
    expect(lit?.boxShadow, '標示的光暈和沒標示時不同').not.toBe(before.boxShadow);
    expect(lit?.after.content ?? 'none', '外圈有燈泡框（::after）').not.toMatch(/^(none|normal)$/);
    expect(lit?.after.borderTopWidth, '燈泡框 3 px').toBe('3px');
    expect(['dashed', 'dotted'], `燈泡框是虛線（量到 ${lit?.after.borderTopStyle}）`).toContain(lit?.after.borderTopStyle);
    expect(lit?.after.animationName, '燈泡框在閃爍').toBe('bigwin-bulbs');
    expect(lit?.after.animationIterationCount, '燈泡框一直閃').toBe('infinite');
    expect(lit?.after.animationPlayState, '燈泡框的動畫在播放').toBe('running');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await reloadSeats(page);
    await seatSearch(page).fill('王小明');
    await expectTicketsInOrder(page, tickets);
    await expect.poll(() => highlightedTables(page), { message: '減少動態效果時仍標示' }).toEqual(['B4 桌']);
    const still = await bulbsOf(page, B4);
    expect(still?.after.content ?? 'none', '減少動態效果時仍有燈泡框').not.toMatch(/^(none|normal)$/);
    expect(
      still?.after.animationName === 'none' || still?.after.animationPlayState === 'paused',
      `減少動態效果時燈泡框不閃（animation-name：${still?.after.animationName}，play-state：${still?.after.animationPlayState}）`,
    ).toBe(true);
  });

  test('票券的樣子（第 2.3 節「搜尋」）：外框 1 px --border、圓角 8 px；左邊顯示名稱（Text-sm/Medium、底色 --card），右邊以 2 px 虛線隔開的金色存根（Text-sm/Bold、--bigwin-ink）；「：」在文字裡但視覺上隱藏；搜尋框是膠囊形、邊框 --primary', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const field = await seatSearch(page).evaluate((input) => {
      for (let n: Element | null = input, i = 0; n && i < 3; n = n.parentElement, i++) {
        const s = getComputedStyle(n);
        if (s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0) {
          return { color: s.borderTopColor, radius: parseFloat(s.borderTopLeftRadius), height: n.getBoundingClientRect().height };
        }
      }
      return null;
    });
    expect(field, '搜尋框有邊框').not.toBeNull();
    expect(await hexIn(page, field?.color ?? 'transparent'), '搜尋框的邊框是 --primary').toBe(PRIMARY);
    expect(field?.radius ?? 0, '搜尋框是膠囊形（--radius-full）').toBeGreaterThanOrEqual((field?.height ?? 0) / 2 - 1);

    await seatSearch(page).fill('王小明');
    await expectTicketsInOrder(page, ['王小明：B4 桌', '王小明_眷屬：B4 桌']);
    const ticket = ticketOf(page, '王小明：B4 桌');
    const frame = await frameOf(ticket, '票券');
    expect(frame.borderTopWidth, '票券外框 1 px').toBe('1px');
    expect(frame.borderTopColor, '票券外框是 --border').toBe(await tokenColor(page, '--border'));
    expect(frame.borderTopLeftRadius, '票券圓角 8 px').toBe('8px');

    const name = await ownText(ticket, '王小明', '顯示名稱');
    expect(name.fontSize, '顯示名稱 Text-sm').toBe('14px');
    expect(name.fontWeight, '顯示名稱 Medium').toBe('500');
    expect((await lookOf(ticket, '王小明')).background, '顯示名稱的底色是 --card').toBe(CARD);

    const stub = ticketStub(ticket);
    await expect(stub).toHaveText('B4 桌');
    const stubText = await ownText(stub, 'B4 桌', '存根');
    expect(stubText.fontSize, '存根 Text-sm').toBe('14px');
    expect(stubText.fontWeight, '存根 Bold').toBe('700');
    expect(await hexIn(page, stubText.color), '存根的字是 --bigwin-ink').toBe(INK);
    expect(await hasTone(page, stub, 'gold'), '存根是金色（--bigwin-gold）').toBe(true);

    const dashed = await ticket.evaluate((li) =>
      [li, ...Array.from(li.querySelectorAll('*'))].some((e) => {
        const s = getComputedStyle(e);
        return (s.borderLeftStyle === 'dashed' && s.borderLeftWidth === '2px') || (s.borderRightStyle === 'dashed' && s.borderRightWidth === '2px');
      }),
    );
    expect(dashed, '顯示名稱與存根之間是 2 px 虛線').toBe(true);

    const colon = await ticket.evaluate((li) => {
      const el = [li, ...Array.from(li.querySelectorAll('*'))].find((e) =>
        Array.from(e.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() === '：'),
      );
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { width: r.width, height: r.height };
    });
    expect(colon, '「：」在票券的文字裡（自己一個元素）').not.toBeNull();
    expect((colon?.width ?? 99) <= 1 || (colon?.height ?? 99) <= 1, `「：」視覺上隱藏（量到 ${colon?.width} × ${colon?.height} px）`).toBe(true);
  });

  test('搜尋結果多時票券換行排列，依名單順序由左到右、由上到下，不超出左右留白；頁面往下延伸，結果不另外捲動，也沒有整頁水平捲動；金牌不蓋到結果（第 2.3 節「搜尋」、PRM-R31、PRM-R34）', async ({
    page,
  }) => {
    await openSeatsMap(page);
    const side = sideOf(page);
    const width = await viewWidth(page);
    // B13 桌 11 位（佔位貴賓6-1～6-11），依名單順序
    const expected = B13_NAMES.map((n) => `${n}：B13 桌`);
    await seatSearch(page).fill('佔位貴賓');
    await expectTicketsInOrder(page, expected);
    const boxes: Box[] = [];
    for (let i = 0; i < expected.length; i++) boxes.push(await boxOf(resultTickets(page).nth(i), expected[i] ?? ''));
    const first = boxes[0]!;
    const last = boxes[boxes.length - 1]!;
    expect(last.y, '11 張票券排不下一列，換行排列').toBeGreaterThanOrEqual(first.y + first.height - 1);
    for (const [i, b] of boxes.entries()) {
      expect(b.x, `「${expected[i]}」不超出左邊留白`).toBeGreaterThanOrEqual(side - 1);
      expect(b.x + b.width, `「${expected[i]}」不超出右邊留白`).toBeLessThanOrEqual(width - side + 1);
    }
    const extra = await resultList(page).evaluate((ul) =>
      [ul, ul.parentElement].filter((e): e is HTMLElement => e instanceof HTMLElement).map((e) => e.scrollHeight - e.clientHeight),
    );
    for (const px of extra) expect(px, '搜尋結果不另外捲動').toBeLessThanOrEqual(1);
    await expectBetweenToolbarAndMap(page, resultList(page), side, '搜尋結果');
    await expectPlateClear(page, [resultList(page)], '11 張票券');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('尾牙主題：未發布的布幕面板與桌次名單（PRM-AC48、第 2.3 節「未發布」「桌次名單」、2.3.2、D-029）', () => {
  test('PRM-AC48：未發布 → 主題橫幅下方是布幕面板：招牌裡有 armchair 圖示與「座位表還沒有發布，請稍後再看。」（Text-xl 700，內框底色 --popover），下方是「Tonight, everyone wins.」（Playfair Display 斜體 900）；沒有按鈕、搜尋框與座位圖；面板高 480 px（767 px 以下 360 px）；整頁是尾牙主題配色', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSeats(false);
    await asViewer(context, baseURL);
    await gotoSeats(page);
    const mobile = isMobileWidth(page);
    const side = sideOf(page);
    const width = await viewWidth(page);

    await expect(seatsBanner(page)).toHaveCount(1);
    await expect(seatsBanner(page).getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
    const panel = notPublishedPanel(page);
    await expect(panel, '布幕面板').toBeVisible();
    const top = await boxOf(seatsBanner(page), '主題橫幅');
    const box = await boxOf(panel, '布幕面板');
    expect(box.y, '布幕面板在主題橫幅下方').toBeGreaterThanOrEqual(top.y + top.height - 1);
    expect(box.x, `布幕面板不超出左邊留白 ${side} px`).toBeGreaterThanOrEqual(side - 1);
    expect(box.x + box.width, `布幕面板不超出右邊留白 ${side} px`).toBeLessThanOrEqual(width - side + 1);
    // 「高 480 px」有沒有含金框（6 px）規格沒寫，兩種都接受
    const height = mobile ? 360 : 480;
    expect(box.height, `布幕面板高 ${height} px（量到 ${box.height.toFixed(1)} px）`).toBeGreaterThanOrEqual(height - 2);
    expect(box.height, `布幕面板高 ${height} px（量到 ${box.height.toFixed(1)} px）`).toBeLessThanOrEqual(height + 14);

    const title = panel.getByText(NOT_PUBLISHED, { exact: true });
    await expect(title, '招牌裡的標題').toBeVisible();
    const t = await stylesOf(title);
    expect(t.fontSize, '標題 Text-xl').toBe('20px');
    expect(t.fontWeight, '標題 700').toBe('700');
    expect((await lookOf(title)).background, '招牌的內框底色是 --popover').toBe(POPOVER);
    const tb = await boxOf(title, '標題');
    const off = tb.x + tb.width / 2 - (box.x + box.width / 2);
    expect(Math.abs(off), `招牌在面板中間（差 ${off.toFixed(1)} px）`).toBeLessThanOrEqual(8);
    await expect(panel.locator(`svg path[d="${ARMCHAIR_PATH}"]`), '招牌裡有 armchair 圖示').toHaveCount(1);

    const tagline = panel.getByText(CURTAIN_TAGLINE, { exact: true });
    await expect(tagline, '標語「Tonight, everyone wins.」').toBeVisible();
    const g = await stylesOf(tagline);
    expect(g.fontFamily, '標語用 Playfair Display').toMatch(PLAYFAIR);
    expect(g.fontStyle, '標語是斜體').toBe('italic');
    expect(g.fontWeight, '標語 900').toBe('900');
    expect((await boxOf(tagline, '標語')).y, '標語在招牌下方').toBeGreaterThanOrEqual(tb.y + tb.height - 1);

    await expect(page.getByRole('button'), '沒有按鈕').toHaveCount(0);
    await expect(seatSearch(page), '沒有搜尋框').toHaveCount(0);
    await expect(seatMap(page), '沒有座位圖').toHaveCount(0);
    await expectBigwinPage(page);
    await expectNoHorizontalScroll(page);
  });

  test('PRM-AC48：已發布、767 px 以下（桌面瀏覽器 375 px、手機 320 px）點 B4 桌 → 名單是 Dialog，底色是主題的 --popover（#3B0A14）；標頭紅底、標題「B4 桌」是金色桌號牌（--bigwin-ink 字、Cinzel 900）；關閉鈕米白；標頭下緣 2 px 金色虛線；空位列 --muted、座號 --muted-foreground', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSeats();
    await asViewer(context, baseURL);
    if (!isMobileWidth(page)) await page.setViewportSize({ width: 375, height: 800 });
    await openSeatsMap(page);
    await tableButton(page, B4).click();
    const dialog = page.getByRole('dialog', { name: 'B4 桌', exact: true });
    await expect(dialog, '767 px 以下名單是 Dialog').toBeVisible();
    await expectDetailLook(page, dialog, 'B4 桌', 'Dialog');
  });

  test('桌面的名單（從座位圖區右側浮出）也是：底色 --popover，標頭紅底、標題是金色桌號牌，關閉鈕米白，標頭下緣 2 px 金色虛線（第 2.3 節「桌次名單」）；沒有工作人員桌的名單（D-031）', async ({
    page,
    context,
    baseURL,
  }) => {
    test.skip(isMobileWidth(page), '767 px 以下名單是 Dialog（上一個測試）');
    await seedSeats();
    await asViewer(context, baseURL);
    await openSeatsMap(page);
    const panel = await openTableDetail(page, B4);
    await expect(page.getByRole('region', { name: 'B4 桌', exact: true }), '桌面的名單是 region').toBeVisible();
    await expectDetailLook(page, panel, 'B4 桌', '桌面的名單');
    await panel.getByRole('button', { name: '關閉' }).first().click();
    await expect(tableDetail(page, B4)).toHaveCount(0);

    // D-031 之前這裡檢查工作人員桌名單的標題「工作人員桌」也是金色桌號牌；發布頁不畫工作人員桌，也開不了它的名單
    await expectNoStaffTable(page, '桌面');
    await expect(staffDetail(page)).toHaveCount(0);
  });

  test('浮層也是主題配色（2.3.1）：滑過收合的 B2 桌 → Tooltip 用主題的 --popover', async ({ page, context, baseURL }) => {
    desktopOnly(page);
    await seedSeats();
    await asViewer(context, baseURL);
    await openSeatsMap(page);
    await collapseAll(page);
    await zoomToRegular(page);
    await tableButton(page, B2).hover();
    const tip = page.getByRole('tooltip').first();
    await expect(tip).toContainText('主桌・研發一部');
    const look = await tip.evaluate((el) => {
      let n: Element | null = el;
      while (n && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)') n = n.parentElement;
      return { background: n ? getComputedStyle(n).backgroundColor : 'rgba(0, 0, 0, 0)', color: getComputedStyle(el).color };
    });
    const colors = [await hexIn(page, look.background), await hexIn(page, look.color)];
    expect(colors, `Tooltip 的底色或文字色是主題的 --popover（量到底色 ${colors[0]}、文字 ${colors[1]}）`).toContain(POPOVER);
  });
});

test.describe('尾牙主題：字型（2.3.1「字型」、D-029）', () => {
  test('Cinzel 與 Playfair Display 只在發布頁載入，從這個網站下載（不連外部字型服務）；座位安排頁不載入', async ({ page, context, baseURL }) => {
    test.skip(isMobileWidth(page), '字型和寬度無關，只在桌面跑一次');
    await seedSeats();
    await asViewer(context, baseURL);
    const fontRequests: string[] = [];
    page.on('request', (req) => {
      if (req.resourceType() === 'font') fontRequests.push(req.url());
    });
    const loadedThemeFonts = () =>
      page.evaluate(async () => {
        await document.fonts.ready;
        return Array.from(document.fonts)
          .filter((f) => f.status === 'loaded' && /Cinzel|Playfair[ _]Display/i.test(f.family))
          .map((f) => f.family);
      });

    await openSeating(page);
    await page.waitForLoadState('networkidle');
    expect(await loadedThemeFonts(), '座位安排頁沒有載入 Cinzel 與 Playfair Display').toEqual([]);

    await openSeatsMap(page);
    await expect
      .poll(
        async () => {
          const families = await loadedThemeFonts();
          return { cinzel: families.some((f) => /Cinzel/i.test(f)), playfair: families.some((f) => PLAYFAIR.test(f)) };
        },
        { message: '發布頁載入 Cinzel 與 Playfair Display' },
      )
      .toEqual({ cinzel: true, playfair: true });
    const origin = new URL(page.url()).origin;
    const external = fontRequests.filter((u) => /^https?:/.test(u) && new URL(u).origin !== origin);
    expect(external, '字型都從這個網站下載，不連外部字型服務').toEqual([]);
  });
});
