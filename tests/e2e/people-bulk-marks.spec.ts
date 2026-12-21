// 參與人員頁：勾選多位批次編輯標示、標示篩選（docs/spec/participants.md PPL-R90～R95，PPL-AC99～AC104，D-032）。
import { expect, test, type Locator, type Page } from '@playwright/test';
import { signIn } from './helpers/auth';
import { expectNoHorizontalScroll, isMobileWidth, requireBaseURL } from './helpers/page-checks';
import { demoEmployees, withDb } from './helpers/participants-db';
import {
  chooseOption,
  expectToast,
  filterChip,
  filterSelect,
  gotoPeople,
  listedNames,
  markIn,
  personRow,
} from './helpers/participants-page';

const MARK = '只顯示貴賓';
const bulkButton = (page: Page, n: number) => page.getByRole('button', { name: `編輯標示（${n} 位）`, exact: true });
const anyBulkButton = (page: Page) => page.getByRole('button', { name: /^編輯標示/ });
const pick = (page: Page, name: string) => page.getByRole('checkbox', { name: `勾選 ${name}`, exact: true });
const field = (dialog: Locator, label: string) => dialog.getByRole('combobox', { name: label, exact: true });
const save = (dialog: Locator) => dialog.getByRole('button', { name: '儲存', exact: true });

/** 王小明（有眷屬）、李美華、林董、陳董 */
const seed = () =>
  withDb(async (db) => {
    const { wang, lee } = await demoEmployees(db);
    const pWang = await db.register(wang);
    await db.dependent(pWang, {});
    await db.register(lee);
    await db.guest('林董', { organization: '○○科技 董事長' });
    await db.guest('陳董', { vegetarian: true });
  });

test.beforeEach(async ({ context, baseURL }) => {
  await signIn(context, requireBaseURL(baseURL));
  await withDb((db) => db.reset());
});
test.afterAll(async () => {
  await withDb((db) => db.reset());
});

test('篩選外部貴賓 → 勾選 → 加上只顯示貴賓：徽章、資料庫、勾選清空；再用標示篩選找出來整批移除（PPL-AC99、AC100、AC102）', async ({ page }) => {
  await seed();
  await gotoPeople(page);
  await expect(anyBulkButton(page)).toHaveCount(0);
  await chooseOption(page, filterSelect(page, '類別'), '外部貴賓');
  await pick(page, '林董').click();
  await pick(page, '陳董').click();
  await bulkButton(page, 2).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('會套用到勾選的 2 位參與人員，儲存後不能復原。');
  await expect(save(dialog)).toBeDisabled();
  await chooseOption(page, field(dialog, MARK), '加上');
  await save(dialog).click();
  await expectToast(page, '已更新 2 位的標示。');
  await expect(dialog).toHaveCount(0);
  await expect(anyBulkButton(page)).toHaveCount(0);
  await expect(markIn(personRow(page, '林董'), MARK)).toBeVisible();
  await expect(markIn(personRow(page, '陳董'), '素食')).toBeVisible();
  expect((await withDb((db) => db.find('林董')))?.hideOnSeats).toBe(true);

  await page.getByRole('button', { name: '清除篩選' }).first().click();
  await chooseOption(page, filterSelect(page, '標示'), MARK);
  await expect(filterChip(page, MARK)).toBeVisible();
  await expect.poll(() => listedNames(page)).toEqual(['林董', '陳董']);
  await pick(page, '林董').click();
  await bulkButton(page, 1).click();
  await chooseOption(page, field(dialog, MARK), '移除');
  await save(dialog).click();
  await expect.poll(() => listedNames(page)).toEqual(['陳董']);
  await expect.poll(async () => (await withDb((db) => db.find('林董')))?.hideOnSeats).toBe(false);
});

test('表頭全選只勾這一頁、部分勾選是不確定；改篩選後勾選保留（PPL-AC99）', async ({ page }) => {
  test.skip(isMobileWidth(page), '手機的卡片沒有全選');
  await seed();
  await gotoPeople(page);
  const all = page.getByRole('checkbox', { name: '全選這一頁的參與人員' });
  await pick(page, '李美華').click();
  await expect(all).toHaveAttribute('aria-checked', 'mixed');
  await all.click();
  await expect(bulkButton(page, 5)).toBeVisible();
  await chooseOption(page, filterSelect(page, '類別'), '眷屬');
  await expect(bulkButton(page, 5)).toBeVisible();
  await all.click();
  await expect(bulkButton(page, 4)).toBeVisible();
});

test('只勾眷屬移除只顯示貴賓：所屬員工已設定時對話框先說明，一起勾就不顯示（PPL-AC101）', async ({ page }) => {
  await seed();
  const wang = await withDb((db) => db.find('王小明'));
  await withDb((db) => db.setHideOnSeats(wang!.id, true));
  await gotoPeople(page);
  const note = page.getByText('其中 1 位眷屬的所屬員工已設定只顯示「貴賓」，移除後仍會只顯示「貴賓」。');
  const dialog = page.getByRole('dialog');

  await pick(page, '王小明_眷屬').click();
  await bulkButton(page, 1).click();
  await expect(note).toHaveCount(0);
  await chooseOption(page, field(dialog, MARK), '移除');
  await expect(note).toBeVisible();
  await dialog.getByRole('button', { name: '取消', exact: true }).click();

  await pick(page, '王小明').click();
  await bulkButton(page, 2).click();
  await chooseOption(page, field(dialog, MARK), '移除');
  await expect(note).toHaveCount(0);
});

test('有人已被別人刪除：整批不儲存，重新載入並提示（PPL-AC103）', async ({ page }) => {
  await seed();
  await gotoPeople(page);
  await pick(page, '林董').click();
  await pick(page, '陳董').click();
  await withDb((db) => db.deleteGuest('陳董'));
  await bulkButton(page, 2).click();
  const dialog = page.getByRole('dialog');
  await chooseOption(page, field(dialog, MARK), '加上');
  await save(dialog).click();
  await expectToast(page, '資料已被其他人更新，已重新載入。');
  await expect.poll(() => listedNames(page)).not.toContain('陳董');
  expect((await withDb((db) => db.find('林董')))?.hideOnSeats).toBe(false);
});

test('320、375 px：卡片可以勾選，按鈕與對話框不造成整頁水平捲動（PPL-AC104）', async ({ page }) => {
  await seed();
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await gotoPeople(page);
    await pick(page, '林董').click();
    await expectNoHorizontalScroll(page);
    await bulkButton(page, 1).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
});
