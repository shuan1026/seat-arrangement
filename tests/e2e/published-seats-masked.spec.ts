// 發布頁 /seats 的「只顯示「貴賓」」（D-030）：docs/spec/permissions.md v1.8 第 2.3 節（展開卡片與桌次名單的名單列是「貴賓」）、
// PRM-R26、PRM-R27、PRM-R30、PRM-R32、PRM-R37、PRM-R38、第 4.3 節文案；驗收條件 PRM-AC49～AC52、PRM-AC54、PRM-AC60。
// 參與人員勾了「發布頁只顯示「貴賓」」，或是所屬員工勾了的眷屬：名單上的位置不變、顯示「貴賓」；搜尋真實姓名或「貴賓」都找不到，
// 也不參與同名區分；伺服器回傳給發布頁的資料（GET /api/seats 與 /seats 頁面本身）不含他的姓名。桌次的備註名稱、部門標示與無障礙名稱照常。
// 座位安排與匯出座位表照常是真實姓名（PRM-AC52）。
// D-031（permissions.md v1.6 PRM-AC54）：發布頁不畫工作人員桌，工作人員只用在搜尋（票券「{顯示名稱}：工作人員」）；
// 勾了的工作人員不在發布頁的資料裡，搜尋真實姓名與「貴賓」都找不到，GET /api/seats 與 /seats 頁面本身都不含他的姓名。
// D-033（permissions.md v1.8 PRM-R37、PRM-R38、PRM-AC49、PRM-AC60）：發布頁顯示每一位的部門或單位／頭銜，只顯示「貴賓」的人沒有：
// 滑過展開卡片的名單列沒有 Tooltip 與底色，桌次名單沒有第二行，伺服器的資料也不含他的單位／頭銜。PRM-AC49 的桌次名單原本每列只有
// 座號與顯示名稱，沒勾的陳大文依 v1.8 多了第二行（他的部門），斷言跟著改（規格改變，不是放寬）；卡片的名單列不變。
// 這個檔案獨立於 published-seats.spec.ts；發布頁的共用定位沿用 helpers/permissions-page.ts 與 helpers/seating-page.ts。
// 三種身分看到的發布頁相同（PRM-R21），這裡用檢視者看發布頁。
// 桌號（D-019）：測試資料用內部編號（3 = B4、7 = B2、17 = A3），畫面上用桌號。座位安排頁 B4 桌的名單在匯出檔的 J21–J30（export.md 3.3 節）。
import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { cellText, loadWorkbook } from '../helpers/export-xlsx';
import { signIn, signInAsViewer } from './helpers/auth';
import { fetchFromPage, isMobileWidth, requireBaseURL } from './helpers/page-checks';
import { STAFF_TABLE, withDb } from './helpers/participants-db';
import { setNoteName, setPublished } from './helpers/permissions-db';
import {
  expectNoTooltip,
  expectOnlyHoveredRow,
  expectOnlyTooltip,
  expectRosterLines,
  gotoSeats,
  notFoundLine,
  resultLine,
  rowBackgrounds,
  seatSearch,
} from './helpers/permissions-page';
import {
  cardRows,
  detailRows,
  expectRoster,
  mapTable,
  openSeating,
  openTableDetail,
  seatMap,
  showMap,
  tableButton,
  tokenColor,
  toolbarButton,
  zoomText,
  zoomToRegular,
} from './helpers/seating-page';

const B4 = 3;
const B2 = 7;
const A3 = 17;

/**
 * PRM-AC49 的資料：B4 桌依序是王小明（研發一部、分機 1234，勾了）、王小明_眷屬（自己沒勾）、林董（外部貴賓「測試科技 董事長」，勾了）、
 * 陳大文（研發一部，沒勾）。withOtherWang 時另有業務部的王小明（沒勾）在 A3 桌（PRM-AC50）。已發布。
 */
async function seedAc49({ withOtherWang = false } = {}) {
  const ids = await withDb(async (db) => {
    await db.reset();
    const { participantId: wang } = await db.registerNew(
      { name: '王小明', department: '研發一部', extension: '1234' },
      { tableId: B4, hideOnSeats: true },
    );
    const dependent = await db.dependent(wang, { tableId: B4 });
    const lin = await db.guest('林董', { organization: '測試科技 董事長', tableId: B4, hideOnSeats: true });
    await db.registerNew({ name: '陳大文', department: '研發一部' }, { tableId: B4 });
    if (withOtherWang) await db.registerNew({ name: '王小明', department: '業務部' }, { tableId: A3 });
    return { wang, dependent, lin };
  });
  await setPublished(true);
  return ids;
}

/** PRM-AC51 的資料：B2 桌備註名稱「供應商桌 1」，桌上只有林董（勾了）。已發布 */
async function seedAc51() {
  const lin = await withDb(async (db) => {
    await db.reset();
    return db.guest('林董', { organization: '測試科技 董事長', tableId: B2, hideOnSeats: true });
  });
  await setNoteName(B2, '供應商桌 1');
  await setPublished(true);
  return lin;
}

async function asViewer(context: BrowserContext, baseURL: string | undefined) {
  await signInAsViewer(context, requireBaseURL(baseURL));
}

/** 開已發布的 /seats，等座位圖畫好（開啟時全部展開，PRM-R25） */
async function openSeatsMap(page: Page) {
  await gotoSeats(page);
  await expect(seatMap(page)).toBeVisible();
  await expect(zoomText(page)).toBeVisible();
}

/**
 * 搜尋結果清單（<ul aria-label="搜尋結果">，每張票券是一個 listitem，文字是「{顯示名稱}：{桌號} 桌」）。
 * 數量為 0 的斷言要限定在這裡：page 層級的 getByText 用正規表示式時，搜尋結果與座位圖共同的容器也可能符合。
 */
const searchResults = (page: Page) => page.getByRole('list', { name: '搜尋結果' });

/** 展開卡片名單列的文字（座號＋顯示名稱，去掉空白） */
const rowTexts = async (rows: Locator) => (await rows.allInnerTexts()).map((t) => t.replace(/\s+/g, ''));
const empties = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `${from + i}空位`);

/** 以 2 px --accent 標示的桌次（group 的名稱，例如「B4 桌」）；逐桌檢查每個元素 */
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

test.describe('PRM-AC49：展開卡片與桌次名單只顯示「貴賓」（PRM-R26、PRM-R27、PRM-R37、PRM-R38）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedAc49();
    await asViewer(context, baseURL);
  });

  test('B4 卡片的名單 1～4 列是「貴賓」「貴賓」「貴賓」「陳大文」；點 B4 桌 → 名單同樣是這四列，前三列沒有第二行、陳大文的第二行是「研發一部」，「部門：研發一部＋貴賓」；桌次的無障礙名稱照常', async ({
    page,
  }) => {
    await openSeatsMap(page);

    await expect(cardRows(page, B4)).toHaveCount(10);
    expect(await rowTexts(cardRows(page, B4))).toEqual(['1貴賓', '2貴賓', '3貴賓', '4陳大文', ...empties(5, 10)]);
    await expect(tableButton(page, B4)).toHaveAccessibleName('B4 桌，研發一部＋貴賓');

    const detail = await openTableDetail(page, B4);
    await expect(detail.getByRole('heading', { name: 'B4 桌', exact: true })).toBeVisible();
    await expect(detail).toContainText('部門：研發一部＋貴賓');
    // 只顯示「貴賓」的人沒有第二行，沒勾的陳大文第二行是部門（PRM-R37、PRM-R38、D-033）
    await expectRosterLines(
      detailRows(detail),
      [
        ['貴賓', ''],
        ['貴賓', ''],
        ['貴賓', ''],
        ['陳大文', '研發一部'],
      ],
      'B4 的名單',
    );
    // 沒有第二行的列一樣最少高 40 px（第 2.3 節「桌次名單」）；手機的 Dialog 開啟時可能有動畫，用 poll 等大小穩定
    for (let i = 0; i < 3; i++) {
      await expect
        .poll(async () => (await detailRows(detail).nth(i).boundingBox())?.height ?? 0, { message: `第 ${i + 1} 列「貴賓」最少高 40 px` })
        .toBeGreaterThanOrEqual(39);
    }
  });

  test('畫面、GET /api/seats 與 /seats 頁面本身都不含「王小明」「林董」與王小明_眷屬，也不含林董的單位／頭銜', async ({ page }) => {
    await openSeatsMap(page);
    for (const secret of ['王小明', '林董', '測試科技', '董事長', '1234']) {
      await expect(page.locator('body'), `畫面沒有「${secret}」`).not.toContainText(secret);
    }

    const api = await fetchFromPage(page, '/api/seats');
    expect(api.status).toBe(200);
    const text = JSON.stringify(api.body);
    for (const secret of ['王小明', '林董', '測試科技', '董事長', '1234']) expect(text, `API 沒有「${secret}」`).not.toContain(secret);
    expect(text).toContain('陳大文');

    // 伺服器端元件直接把資料放進頁面（docs/architecture.md 第 10.2 節），頁面的 HTML 也不能有真實姓名
    const html = await (await page.request.get('/seats')).text();
    for (const secret of ['王小明', '林董', '測試科技', '董事長']) expect(html, `頁面 HTML 沒有「${secret}」`).not.toContain(secret);
    expect(html).toContain('陳大文');
  });

  test('PRM-AC60：1280 px 滑過 B4 卡片的三個「貴賓」→ 都沒有 Tooltip 與底色；滑過「陳大文」→ 那一列加淡色底，Tooltip 是他的部門「研發一部」；移到空位列後都消失', async ({
    page,
  }) => {
    test.skip(isMobileWidth(page), '桌面才有滑過的 Tooltip');
    await openSeatsMap(page);
    const rows = cardRows(page, B4);
    await expect(rows).toHaveCount(10);
    await mapTable(page, B4).scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expectNoTooltip(page, '滑過之前');
    const base = await rowBackgrounds(rows);

    for (let i = 0; i < 3; i++) {
      const label = `滑過第 ${i + 1} 列「貴賓」`;
      await rows.nth(i).hover();
      await expectNoTooltip(page, label);
      await expectOnlyHoveredRow(page, rows, null, base, label);
    }

    await rows.nth(3).hover();
    await expectOnlyTooltip(page, '研發一部', '滑過「陳大文」');
    await expectOnlyHoveredRow(page, rows, 3, base, '滑過「陳大文」');

    await rows.nth(4).hover();
    await expectNoTooltip(page, '滑過空位列');
    await expectOnlyHoveredRow(page, rows, null, base, '滑過空位列');
  });

  test('全部收合：B4 的圓形照常是桌號與部門（部門標示不因勾選改變）', async ({ page }) => {
    await openSeatsMap(page);
    await toolbarButton(page, '全部收合').click();
    await expect(toolbarButton(page, '全部展開')).toBeVisible();
    await zoomToRegular(page);
    await expect(tableButton(page, B4)).toContainText('研發一部＋貴賓');
    await expect(tableButton(page, B4)).toHaveAccessibleName('B4 桌，研發一部＋貴賓');
  });
});

test.describe('PRM-AC50：搜尋略過只顯示「貴賓」的人（PRM-R30、PRM-R32、PRM-R37）', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedAc49({ withOtherWang: true });
    await asViewer(context, baseURL);
  });

  test('搜尋「王小明」→ 只有「王小明：A3 桌」，不加部門，只標示 A3；「林董」「貴賓」都找不到、沒有標示；「陳大文」→「陳大文：B4 桌」', async ({
    page,
  }) => {
    await openSeatsMap(page);

    await seatSearch(page).fill('王小明');
    await expect(resultLine(page, '王小明：A3 桌')).toBeVisible();
    await expect(resultLine(page, '王小明（業務部）：A3 桌')).toHaveCount(0);
    // 只看搜尋結果清單（每張票券一個 listitem）：只有一張、不加部門、沒有 B4 的王小明與王小明_眷屬
    await expect(searchResults(page).getByRole('listitem')).toHaveText(['王小明：A3 桌']);
    await expect.poll(() => highlightedTables(page)).toEqual(['A3 桌']);

    await seatSearch(page).fill('林董');
    await expect(notFoundLine(page, '林董')).toBeVisible();
    await expect.poll(() => highlightedTables(page)).toEqual([]);

    await seatSearch(page).fill('貴賓');
    await expect(notFoundLine(page, '貴賓')).toBeVisible();
    // 沒有任何票券（「貴賓：{桌號} 桌」也沒有）
    await expect(searchResults(page).getByRole('listitem')).toHaveCount(0);
    await expect.poll(() => highlightedTables(page)).toEqual([]);

    await seatSearch(page).fill('陳大文');
    await expect(resultLine(page, '陳大文：B4 桌')).toBeVisible();
    await expect.poll(() => highlightedTables(page)).toEqual(['B4 桌']);
  });

  test('搜尋「眷屬」→ 找不到跟著所屬員工的王小明_眷屬', async ({ page }) => {
    await openSeatsMap(page);
    await seatSearch(page).fill('眷屬');
    await expect(notFoundLine(page, '眷屬')).toBeVisible();
  });
});

test.describe('PRM-AC51：備註名稱照常；取消勾選後重新整理就恢復（PRM-R29、PRM-R37）', () => {
  test('B2 卡片標頭下方仍有「供應商桌 1」，名單第 1 列是「貴賓」；全部收合 → B2 顯示「供應商桌 1」；編輯者取消林董的勾選後重新整理 → 第 1 列是「林董」，搜尋「林董」得到「林董：B2 桌」', async ({
    page,
    context,
    baseURL,
  }) => {
    const lin = await seedAc51();
    await asViewer(context, baseURL);
    await openSeatsMap(page);

    await expect(mapTable(page, B2)).toContainText('B2 桌');
    await expect(mapTable(page, B2)).toContainText('供應商桌 1');
    expect((await rowTexts(cardRows(page, B2)))[0]).toBe('1貴賓');
    await expect(mapTable(page, B2)).not.toContainText('林董');

    await toolbarButton(page, '全部收合').click();
    await expect(toolbarButton(page, '全部展開')).toBeVisible();
    await zoomToRegular(page);
    await expect(tableButton(page, B2)).toContainText('供應商桌 1');

    // 編輯者在參與人員頁取消林董的勾選
    await withDb((db) => db.setHideOnSeats(lin, false));
    // 頁面開著時不會自動更新（PRM-R29）
    await seatSearch(page).fill('林董');
    await expect(notFoundLine(page, '林董')).toBeVisible();

    await page.reload();
    await expect(seatMap(page)).toBeVisible();
    await expect(zoomText(page)).toBeVisible();
    expect((await rowTexts(cardRows(page, B2)))[0]).toBe('1林董');
    await seatSearch(page).fill('林董');
    await expect(resultLine(page, '林董：B2 桌')).toBeVisible();
  });
});

test.describe('PRM-AC54：勾了「發布頁只顯示「貴賓」」的工作人員搜尋不到（PRM-R30、PRM-R37、D-031）', () => {
  test('陳大華是工作人員、勾了 → 搜尋「陳大華」→「找不到「陳大華」。」；搜尋「貴賓」→ 也是找不到，沒有桌次被標示；GET /api/seats 與 /seats 頁面本身都不含「陳大華」；沒勾的工作人員李美華照常是「李美華：工作人員」', async ({
    page,
    context,
    baseURL,
  }) => {
    await withDb(async (db) => {
      await db.reset();
      await db.registerNew({ name: '陳大華', department: '總務部' }, { tableId: STAFF_TABLE, hideOnSeats: true });
      await db.registerNew({ name: '李美華', department: '總務部' }, { tableId: STAFF_TABLE });
      await db.registerNew({ name: '王小明', department: '研發一部' }, { tableId: B4 });
    });
    await setPublished(true);
    await asViewer(context, baseURL);
    await openSeatsMap(page);

    await seatSearch(page).fill('陳大華');
    await expect(notFoundLine(page, '陳大華')).toBeVisible();
    await expect(searchResults(page).getByRole('listitem')).toHaveCount(0);
    await expect.poll(() => highlightedTables(page)).toEqual([]);

    await seatSearch(page).fill('貴賓');
    await expect(notFoundLine(page, '貴賓')).toBeVisible();
    await expect(searchResults(page).getByRole('listitem')).toHaveCount(0);
    await expect.poll(() => highlightedTables(page)).toEqual([]);

    // 沒勾的工作人員照常找得到（只用在搜尋，沒有桌次可以標示）
    await seatSearch(page).fill('李美華');
    await expect(searchResults(page).getByRole('listitem')).toHaveText(['李美華：工作人員']);
    await expect.poll(() => highlightedTables(page)).toEqual([]);

    // 畫面上也沒有「陳大華」
    expect(await page.locator('body').innerText()).not.toContain('陳大華');

    const api = await fetchFromPage(page, '/api/seats');
    expect(api.status).toBe(200);
    const text = JSON.stringify(api.body);
    expect(text, 'API 沒有「陳大華」').not.toContain('陳大華');
    expect(text).toContain('李美華');
    // 伺服器端元件直接把資料放進頁面（docs/architecture.md 第 10.2 節），頁面的 HTML 也不能有他的姓名
    const html = await (await page.request.get('/seats')).text();
    expect(html, '頁面 HTML 沒有「陳大華」').not.toContain('陳大華');
    expect(html).toContain('李美華');
  });
});

test.describe('PRM-AC52：座位安排與匯出座位表照常是真實姓名（PRM-R37）', () => {
  for (const role of ['編輯者', '檢視者'] as const) {
    test(`${role}開座位安排 → B4 的名單是「王小明」「王小明_眷屬」「林董」「陳大文」`, async ({ page, context, baseURL }) => {
      await seedAc49();
      if (role === '檢視者') await asViewer(context, baseURL);
      else await signIn(context, requireBaseURL(baseURL));
      await openSeating(page);
      await showMap(page);

      const detail = await openTableDetail(page, B4);
      await expectRoster(detailRows(detail), ['王小明', '王小明_眷屬', '林董', '陳大文']);
    });

    test(`${role}匯出座位表 → B4 桌（J21–J24）也是這四個真實姓名`, async ({ page, context, baseURL }) => {
      test.skip(isMobileWidth(page), '下載的檔案和視窗寬度無關，只在桌面跑一次');
      await seedAc49();
      if (role === '檢視者') await asViewer(context, baseURL);
      else await signIn(context, requireBaseURL(baseURL));

      const res = await context.request.get('/api/export/seating');
      expect(res.status()).toBe(200);
      const ws = (await loadWorkbook(await res.body())).worksheets[0];
      if (!ws) throw new Error('檔案裡沒有工作表');
      expect(cellText(ws.getCell('I21'))).toMatch(/^B4 桌\n/);
      expect(['J21', 'J22', 'J23', 'J24'].map((a) => cellText(ws.getCell(a)))).toEqual(['王小明', '王小明_眷屬', '林董', '陳大文']);
    });
  }
});
