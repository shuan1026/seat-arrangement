// 參與人員的「發布頁只顯示「貴賓」」（D-030）：新增、編輯人員對話框的勾選框，參與人員頁「標示」欄的「只顯示貴賓」徽章，
// 一次加入多位與匯入報名表不勾。
// 依據：docs/spec/participants.md v1.7 第 2.1 節（標示欄：兒童椅、素食、只顯示貴賓依序並排，`eye-off` 圖示）、第 2.3 節（三種類別在「素食」
// 下方有 Checkbox 與說明；眷屬選的所屬員工已勾選時另有說明）、第 2.4 節（從員工名單「加入尾牙」也有）、PPL-R18、PPL-R32、PPL-R86～R89、
// 第 4.1、4.2 節文案；驗收條件 PPL-AC94～AC98。permissions.md PRM-R37（座位安排、參與人員、員工名單照常顯示真實姓名）。
// 發布頁 /seats 的部分在 published-seats-masked.spec.ts。
// 假設的無障礙結構：勾選框是 checkbox「發布頁只顯示「貴賓」」（標籤就是無障礙名稱），說明是一段文字；
// 標示欄的徽章文字正好是「只顯示貴賓」，圖示是 lucide eye-off（SVG 的 path，見 EYE_OFF_PATH）。
// 資料直接寫進測試資料庫（tests/e2e/helpers/participants-db.ts），都是虛構資料。
import { expect, test, type Locator, type Page } from '@playwright/test';
import { answer, FULL_WIDTH_HEADERS, registrationCsv } from '../helpers/participants-registration-csv';
import { signIn, signInAsViewer } from './helpers/auth';
import { bulkButton, gotoEmployees, openRowMenu as openEmployeeMenu, pickBox, rowOf as employeeRow } from './helpers/employees-page';
import { expectNoHorizontalScroll, expectOneLine, isMobileWidth, requireBaseURL } from './helpers/page-checks';
import { demoEmployees, withDb } from './helpers/participants-db';
import {
  boxOf,
  cellOf,
  checkbox,
  chooseCsv,
  chooseOption,
  expectToast,
  gotoPeople,
  markIn,
  openEditDialog,
  openImportDialog,
  openNewPersonDialog,
  personRow,
  selectField,
  textField,
  toasts,
} from './helpers/participants-page';

const HIDE_LABEL = '發布頁只顯示「貴賓」';
const HIDE_HELP = '發布的座位表上，這個人只顯示「貴賓」，也搜尋不到。';
const hostNote = (name: string) => `${name} 已設定只顯示「貴賓」，這位眷屬在發布頁也只顯示「貴賓」。`;
const MARK = '只顯示貴賓';
/** lucide eye-off 圖示其中一段 path（lucide-react 的 eye-off：「M14.084 14.158a3 3 0 0 1-4.242-4.242」） */
const EYE_OFF_PATH = 'M14.084 14.158';

test.beforeEach(async ({ context, baseURL }) => {
  await signIn(context, requireBaseURL(baseURL));
  await withDb((db) => db.reset());
});

test.afterAll(async () => {
  await withDb((db) => db.reset());
});

const desktopOnly = async ({ page }: { page: Page }) => {
  test.skip(isMobileWidth(page), '桌面版面；手機另外測');
};

const save = (dialog: Locator, label = '新增人員') => dialog.getByRole('button', { name: label, exact: true }).click();

/** 王小明、李美華已報名（未入座），陳大文未報名；回傳員工 id 與參與人員 id */
async function seedDemo() {
  return withDb(async (db) => {
    const ids = await demoEmployees(db);
    const pWang = await db.register(ids.wang);
    const pLee = await db.register(ids.lee);
    return { ...ids, pWang, pLee };
  });
}

/** 勾選框在「素食」下方，預設沒勾，下方有說明（PPL-R87、第 2.3 節） */
async function expectHideCheckbox(dialog: Locator, label: string) {
  const hide = checkbox(dialog, HIDE_LABEL);
  await expect(hide, `${label}：有「${HIDE_LABEL}」`).toBeVisible();
  await expect(hide, `${label}：預設沒勾`).not.toBeChecked();
  await expect(dialog.getByText(HIDE_HELP, { exact: true }), `${label}：說明`).toBeVisible();
  const vegetarian = await boxOf(checkbox(dialog, '素食'));
  const box = await boxOf(hide);
  expect(box.y, `${label}：在「素食」下方`).toBeGreaterThan(vegetarian.y + vegetarian.height / 2);
}

/** 這一列（或手機卡片）的「只顯示貴賓」徽章 */
const hideMark = (scope: Locator) => markIn(scope, MARK);
/** 這一列的標示欄有沒有「只顯示貴賓」 */
const markCell = (page: Page, name: string) => cellOf(personRow(page, name), '標示');

test.describe('PPL-AC94：新增人員對話框與「加入尾牙」都有勾選框（PPL-R87、PPL-R88、第 2.3、2.4 節）', () => {
  test.beforeEach(desktopOnly);

  test('類別依序選員工、眷屬、外部貴賓 → 三種都在「素食」下方有「發布頁只顯示「貴賓」」，沒有勾，有說明；員工勾「同時加一位眷屬」→ 展開的眷屬欄位沒有這個勾選框', async ({
    page,
  }) => {
    await seedDemo();
    await gotoPeople(page);
    const dialog = await openNewPersonDialog(page);
    const kind = selectField(dialog, '類別');

    await chooseOption(page, kind, '員工');
    await expectHideCheckbox(dialog, '員工');
    await checkbox(dialog, '同時加一位眷屬').check();
    await expect(checkbox(dialog, '眷屬素食')).toBeVisible();
    await expect(dialog.getByRole('checkbox', { name: /只顯示「貴賓」/ }), '只有員工自己的一個').toHaveCount(1);
    await expect(dialog.getByRole('checkbox', { name: /^眷屬.*貴賓/ })).toHaveCount(0);
    await checkbox(dialog, '同時加一位眷屬').uncheck();

    await chooseOption(page, kind, '眷屬');
    await expectHideCheckbox(dialog, '眷屬');

    await chooseOption(page, kind, '外部貴賓');
    await expectHideCheckbox(dialog, '外部貴賓');
  });

  test('從員工名單按陳大文的「加入尾牙」→ 也有這個勾選框，沒有勾；勾了按「加入尾牙」→ 陳大文的標示欄有「只顯示貴賓」', async ({ page }) => {
    await seedDemo();
    await gotoEmployees(page);
    const menu = await openEmployeeMenu(page, employeeRow(page, '陳大文'));
    await menu.getByRole('menuitem', { name: '加入尾牙', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '新增人員' });
    await expect(dialog).toBeVisible();

    await expectHideCheckbox(dialog, '加入尾牙');
    await checkbox(dialog, HIDE_LABEL).check();
    await dialog.getByRole('button', { name: '加入尾牙', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expectToast(page, '已把 陳大文 加入尾牙。');
    await expect.poll(async () => (await withDb((db) => db.find('陳大文')))?.hideOnSeats).toBe(true);

    await gotoPeople(page);
    await expect(hideMark(markCell(page, '陳大文'))).toBeVisible();
  });
});

test.describe('PPL-AC95：新增時勾選、編輯時取消（PPL-R32、PPL-R87、PPL-R18）', () => {
  test.beforeEach(desktopOnly);

  test('新增外部貴賓「林董」並勾選 → Sonner「已新增 林董。」，沒有「復原」；標示欄是「只顯示貴賓」徽章（eye-off 圖示）；再編輯是勾著的；取消勾選並儲存 → 標示欄變回「—」', async ({
    page,
  }) => {
    await seedDemo();
    await gotoPeople(page);
    const dialog = await openNewPersonDialog(page);
    await chooseOption(page, selectField(dialog, '類別'), '外部貴賓');
    await textField(dialog, '姓名').fill('林董');
    await checkbox(dialog, HIDE_LABEL).check();
    await save(dialog);

    await expect(dialog).toBeHidden();
    await expectToast(page, '已新增 林董。');
    await expect(toasts(page).getByRole('button', { name: '復原' })).toHaveCount(0);
    const cell = markCell(page, '林董');
    await expect(hideMark(cell)).toBeVisible();
    await expect(cell.locator(`svg path[d^="${EYE_OFF_PATH}"]`), 'eye-off 圖示').toHaveCount(1);
    // 只顯示貴賓不影響顯示名稱：參與人員頁照常是真實姓名（PRM-R37）
    await expect(cellOf(personRow(page, '林董'), '顯示名稱')).toContainText('林董');
    await expect.poll(async () => (await withDb((db) => db.find('林董')))?.hideOnSeats).toBe(true);

    const edit = await openEditDialog(page, '林董');
    await expect(checkbox(edit, HIDE_LABEL)).toBeChecked();
    await checkbox(edit, HIDE_LABEL).uncheck();
    await save(edit, '儲存');

    await expect(edit).toBeHidden();
    await expectToast(page, '已儲存');
    await expect(markCell(page, '林董')).toHaveText('—');
    await expect.poll(async () => (await withDb((db) => db.find('林董')))?.hideOnSeats).toBe(false);
  });

  test('沒勾就新增：存成不勾，標示欄是「—」（預設不勾，PPL-R87）', async ({ page }) => {
    await seedDemo();
    await gotoPeople(page);
    const dialog = await openNewPersonDialog(page);
    await chooseOption(page, selectField(dialog, '員工'), /^陳大文（研發一部）/, '陳大文');
    await save(dialog);
    await expect(dialog).toBeHidden();
    await expect(markCell(page, '陳大文')).toHaveText('—');
    await expect.poll(async () => (await withDb((db) => db.find('陳大文')))?.hideOnSeats).toBe(false);
  });

  test('勾了但按「取消」：不儲存，標示欄不變（PPL-R60）', async ({ page }) => {
    await seedDemo();
    await gotoPeople(page);
    const edit = await openEditDialog(page, '王小明');
    await checkbox(edit, HIDE_LABEL).check();
    await edit.getByRole('button', { name: '取消', exact: true }).click();
    await expect(edit).toBeHidden();
    await expect(markCell(page, '王小明')).toHaveText('—');
    expect((await withDb((db) => db.find('王小明')))?.hideOnSeats).toBe(false);
  });
});

test.describe('PPL-AC96：眷屬跟著所屬員工（PPL-R32、PPL-R88）', () => {
  test.beforeEach(desktopOnly);

  test('王小明有眷屬、兩人都沒勾 → 編輯王小明勾選並儲存 → 「已儲存」，兩人的標示欄都有「只顯示貴賓」→ 編輯王小明_眷屬：勾選框沒勾，下方有「王小明 已設定只顯示「貴賓」…」→ 王小明取消勾選並儲存 → 兩人都沒有', async ({
    page,
  }) => {
    const { pWang } = await seedDemo();
    await withDb((db) => db.dependent(pWang, { relation: '配偶' }));
    await gotoPeople(page);
    await expect(markCell(page, '王小明')).toHaveText('—');
    await expect(markCell(page, '王小明_眷屬')).toHaveText('—');

    let dialog = await openEditDialog(page, '王小明');
    await expectHideCheckbox(dialog, '編輯王小明');
    await checkbox(dialog, HIDE_LABEL).check();
    await save(dialog, '儲存');
    await expect(dialog).toBeHidden();
    await expectToast(page, '已儲存');
    await expect(hideMark(markCell(page, '王小明'))).toBeVisible();
    await expect(hideMark(markCell(page, '王小明_眷屬'))).toBeVisible();

    dialog = await openEditDialog(page, '王小明_眷屬');
    await expect(checkbox(dialog, HIDE_LABEL)).not.toBeChecked();
    await expect(dialog.getByText(HIDE_HELP, { exact: true })).toBeVisible();
    await expect(dialog.getByText(hostNote('王小明'), { exact: true })).toBeVisible();
    const help = await boxOf(dialog.getByText(HIDE_HELP, { exact: true }));
    const note = await boxOf(dialog.getByText(hostNote('王小明'), { exact: true }));
    expect(note.y, '在說明下方').toBeGreaterThan(help.y);
    await dialog.getByRole('button', { name: '取消', exact: true }).click();
    await expect(dialog).toBeHidden();
    // 眷屬自己的設定仍是不勾（PPL-R88：只記眷屬自己的設定）
    const db1 = await withDb(async (db) => ({ wang: await db.find('王小明'), dep: await db.find('王小明_眷屬') }));
    expect(db1.wang?.hideOnSeats).toBe(true);
    expect(db1.dep?.hideOnSeats).toBe(false);

    dialog = await openEditDialog(page, '王小明');
    await expect(checkbox(dialog, HIDE_LABEL)).toBeChecked();
    await checkbox(dialog, HIDE_LABEL).uncheck();
    await save(dialog, '儲存');
    await expect(dialog).toBeHidden();
    await expect(markCell(page, '王小明')).toHaveText('—');
    await expect(markCell(page, '王小明_眷屬')).toHaveText('—');
    await expect(hideMark(markCell(page, '王小明_眷屬'))).toHaveCount(0);
  });

  test('眷屬自己勾了、所屬員工沒勾 → 只有眷屬有「只顯示貴賓」；王小明的標示欄是「—」（PPL-R88）', async ({ page }) => {
    const { pWang } = await seedDemo();
    await withDb((db) => db.dependent(pWang, { hideOnSeats: true }));
    await gotoPeople(page);
    await expect(hideMark(markCell(page, '王小明_眷屬'))).toBeVisible();
    await expect(markCell(page, '王小明')).toHaveText('—');

    const dialog = await openEditDialog(page, '王小明_眷屬');
    await expect(checkbox(dialog, HIDE_LABEL)).toBeChecked();
    await expect(dialog.getByText(hostNote('王小明'), { exact: true })).toHaveCount(0);
  });

  test('新增眷屬：所屬員工選已勾選的王小明 → 說明下方顯示「王小明 已設定只顯示「貴賓」…」；改選沒勾的李美華 → 這段說明消失', async ({ page }) => {
    const { pWang } = await seedDemo();
    await withDb((db) => db.setHideOnSeats(pWang, true));
    await gotoPeople(page);
    const dialog = await openNewPersonDialog(page);
    await chooseOption(page, selectField(dialog, '類別'), '眷屬');
    await expect(dialog.getByText(/已設定只顯示「貴賓」/)).toHaveCount(0);

    await chooseOption(page, selectField(dialog, '所屬員工'), /^王小明/, '王小明');
    await expect(dialog.getByText(hostNote('王小明'), { exact: true })).toBeVisible();
    await expect(checkbox(dialog, HIDE_LABEL)).not.toBeChecked();

    await chooseOption(page, selectField(dialog, '所屬員工'), /^李美華/, '李美華');
    await expect(dialog.getByText(/已設定只顯示「貴賓」/)).toHaveCount(0);

    // 選回王小明並新增：眷屬自己的設定是不勾，但標示欄有「只顯示貴賓」（跟著所屬員工）
    await chooseOption(page, selectField(dialog, '所屬員工'), /^王小明/, '王小明');
    await save(dialog);
    await expect(dialog).toBeHidden();
    await expect(hideMark(markCell(page, '王小明_眷屬'))).toBeVisible();
    await expect.poll(async () => (await withDb((db) => db.find('王小明_眷屬')))?.hideOnSeats).toBe(false);
  });
});

test.describe('PPL-AC97：標示欄依序並排三個徽章（PPL-R32、PPL-R75、PPL-R86）', () => {
  async function seedLin() {
    await withDb(async (db) => {
      const { wang } = await demoEmployees(db);
      await db.register(wang);
      await db.guest('林董', { organization: '○○科技 董事長', childSeat: true, vegetarian: true, hideOnSeats: true });
    });
  }

  /** 三個徽章都在、依「兒童椅」「素食」「只顯示貴賓」由左到右 */
  async function expectThreeMarksInOrder(scope: Locator, label: string) {
    const xs: number[] = [];
    for (const name of ['兒童椅', '素食', MARK]) {
      const mark = markIn(scope, name);
      await expect(mark, `${label}：${name}`).toBeVisible();
      xs.push((await boxOf(mark)).x);
    }
    expect(xs, `${label}：依序由左到右`).toEqual([...xs].sort((a, b) => a - b));
  }

  test('桌面：林董的標示欄依序並排「兒童椅」「素食」「只顯示貴賓」，一行不換行', async ({ page }) => {
    test.skip(isMobileWidth(page), '桌面的表格');
    await seedLin();
    await gotoPeople(page);
    const cell = markCell(page, '林董');
    await expectThreeMarksInOrder(cell, '桌面');
    await expectOneLine(cell, '林董的標示欄');
    await expect(cell.locator(`svg path[d^="${EYE_OFF_PATH}"]`)).toHaveCount(1);
  });

  test('視窗 375 px：林董的卡片也有三個徽章；沒有整頁水平捲動', async ({ page }) => {
    test.skip(!isMobileWidth(page), '手機寬度才有堆疊卡片');
    await page.setViewportSize({ width: 375, height: 800 });
    await seedLin();
    await gotoPeople(page);
    const card = personRow(page, '林董');
    await expect(card).toBeVisible();
    for (const name of ['兒童椅', '素食', MARK]) await expect(markIn(card, name), name).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('用檢視者的帳號開啟 → 一樣看得到三個徽章（PPL-R86）', async ({ page, context, baseURL }) => {
    await seedLin();
    await signInAsViewer(context, requireBaseURL(baseURL));
    await gotoPeople(page);
    await expect(page.getByRole('button', { name: '新增人員' })).toHaveCount(0);
    const scope = isMobileWidth(page) ? personRow(page, '林董') : markCell(page, '林董');
    for (const name of ['兒童椅', '素食', MARK]) await expect(markIn(scope, name), name).toBeVisible();
  });
});

test.describe('PPL-AC98：一次加入多位與匯入報名表都不勾（PPL-R89）', () => {
  test.beforeEach(desktopOnly);

  test('王小明已勾選 → 員工名單勾選陳大文與張三一次加入，再匯入報名表（新報名李美華並攜帶眷屬，也再填一次王小明）→ 新加入的人與眷屬都沒勾；王小明仍勾著', async ({
    page,
  }) => {
    await withDb(async (db) => {
      const { wang } = await demoEmployees(db); // 李美華、陳大文都還沒報名
      await db.register(wang, { hideOnSeats: true });
      await db.employee({ name: '張三', department: '業務部', extension: '2468' });
    });

    // 員工名單勾選兩位一次加入（PPL-R63）
    await gotoEmployees(page);
    await pickBox(page, '陳大文').click();
    await pickBox(page, '張三').click();
    await bulkButton(page, 2).click();
    const confirm = page.getByRole('alertdialog', { name: '要把 2 位員工加入尾牙嗎？' });
    await confirm.getByRole('button', { name: '加入尾牙', exact: true }).click();
    await expect(confirm).toBeHidden();
    await expectToast(page, '已把 2 位員工加入尾牙。');

    // 匯入報名表（PPL-R72、PPL-R73、PPL-R80）
    await gotoPeople(page);
    const dialog = await openImportDialog(page);
    await chooseCsv(
      dialog,
      registrationCsv([answer('李美華／業務部／是／是'), answer('王小明／研發一部／是／否／否／素食')], { headers: FULL_WIDTH_HEADERS }),
    );
    await dialog.getByRole('button', { name: '開始匯入', exact: true }).click();
    await expect(dialog.getByText('已匯入 2 位，0 筆需要處理。', { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: '關閉', exact: true }).first().click();
    await expect(dialog).toBeHidden();

    const people = await withDb((db) => db.people());
    const byName = new Map(people.map((p) => [p.displayName, p]));
    for (const name of ['陳大文', '張三', '李美華', '李美華_眷屬']) {
      expect(byName.get(name), `${name} 已加入`).toBeDefined();
      expect(byName.get(name)?.hideOnSeats, `${name} 沒勾`).toBe(false);
    }
    expect(byName.get('王小明')).toMatchObject({ hideOnSeats: true, vegetarian: true });

    await page.reload();
    await expect(hideMark(markCell(page, '王小明'))).toBeVisible();
    for (const name of ['陳大文', '張三', '李美華', '李美華_眷屬']) await expect(hideMark(markCell(page, name)), name).toHaveCount(0);
  });
});
