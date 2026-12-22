// 權限頁、「沒有權限」頁、發布對話框、發布頁 /seats 與「只能檢視」E2E 的定位與操作（docs/spec/permissions.md 第 2、4 節；
// docs/spec/README.md 第 4、5 節、第 8.1 節、第 14 節）。一律用使用者看得到的角色、無障礙名稱與文字定位，不依賴 class 或 test id。
//
// 假設的無障礙結構（實作請照做）：
// - 導覽：navigation「主要導覽」裡的 link（同 src/components/shell/sidebar-content.tsx）；「權限」連到 /permissions，圖示是 lucide key-round。
// - Header：<header>（role banner）；檢視者的 Header 右側是文字正好「只能檢視」的徽章，在「介面配色」按鈕右邊。
// - 權限頁（D-026）：H1「權限」；區塊標題「新增帳號」「帳號」是 heading；email 欄位是 textbox「email」（標籤）；
//   「權限」選單是 src/components/ui/select.tsx 的 combobox（標籤「權限」，顯示目前選的「檢視者」或「編輯者」），選項在 listbox 的 option；
//   按鈕「新增」；每列的 email 是一段文字（正好是 email），權限選單是 combobox「{email} 的權限」（顯示目前的權限），
//   「移除」按鈕的無障礙名稱「移除 {email}」；改為檢視者與移除的確認是 alertdialog（確認鈕「改為檢視者」「移除權限」）。
// - 「沒有權限」頁（D-026）：不套 App Shell（沒有 banner、complementary、navigation）；Logo 是 <img alt="Seat Arrangement">；
//   H1「你沒有檢視權限」、說明、文字「目前登入：{email}」、link「查看座位表」（連到 /seats）、button「登出」。
// - 發布對話框：dialog「發布座位表」，裡面有 checkbox「發布座位表」、文字正好「已發布」或「未發布」的徽章、唯讀的 textbox「連結」、
//   按鈕「複製連結」「關閉」。
// - 發布頁：H1「2026 尾牙座位表」（也是瀏覽器分頁標題，4.3）；搜尋框的提示文字「輸入姓名找座位」；
//   座位圖、桌次與工具列和座位安排頁相同（helpers/seating-page.ts 的 region「座位圖」、group「{桌號} 桌」、
//   縮小／放大／適合視窗、button「全部展開」／「全部收合」）；開啟時全部展開（D-025）。
//   不畫工作人員桌（D-031）：座位圖裡沒有 group「工作人員桌」，也沒有名稱以「工作人員桌」開頭的按鈕；控台下方那個位置空著。
//   座位安排頁的工作人員桌不變，所以 helpers/seating-page.ts 的 staffTable、staffTableButton、openStaffDetail 照舊給座位安排頁用。
//   桌次按鈕的無障礙名稱不含人數：「{桌號} 桌，{備註名稱}，{部門}」（沒有備註名稱時省略那一段）（PRM-R24、D-025）；
//   桌次名單和桌次詳情相同（region 或 dialog「{桌號} 桌」，名單 list「名單」），沒有人數副標。
//   部門或單位／頭銜（permissions.md v1.8 PRM-R38，D-033）：
//   - 展開卡片的名單列仍是 listitem，文字仍是座號與顯示名稱；滑過時淡色底（--bigwin-table-hover）畫在 listitem 自己身上，
//     Tooltip 是 role tooltip，文字正好是部門或單位／頭銜（tooltips、expectOnlyTooltip、rowBackgrounds、expectOnlyHoveredRow）。
//   - 桌次名單的 listitem 由上而下是第一行顯示名稱、第二行部門或單位／頭銜，座號在左邊；只顯示「貴賓」的人與空位沒有第二行
//     （rosterLines、expectRosterLines）。
// - 發布頁的尾牙主題「THE BIGWIN」（docs/spec/permissions.md v1.7 2.3、2.3.2，D-029）。裝飾沒有角色可以定位，用實作提供的掛勾：
//   - 最外層元素有 data-page-theme="bigwin"（已發布、未發布、載入中、錯誤都有），主題 token 設在 <html>（helpers/theme-page.ts）。
//   - 主題橫幅：<header>（在 <main> 外面，role banner），裡面只有英文小標、logo、H1 與拉霸機（v1.7 拿掉標語，D-029 2026-12-05）；
//     logo 在 H1 那一行最左邊，是 role img、無障礙名稱「微程式資訊」（D-029 2026-12-08）；
//     拉霸機是 [data-bigwin-decor="reels"]，767 px 以下 display: none。
//   - 拉霸機可以玩（v1.7 第 2.3 節「主題橫幅」、第 4.3 節、PRM-AC58，D-029 2026-12-05「拉霸機可以玩」）。規格沒寫的測試掛勾：
//     - 拉霸機是 <button type="button" aria-label="轉一次拉霸機" data-bigwin-decor="reels">（原本是 aria-hidden 的裝飾）。
//     - 按鈕的 data-state 是 "spinning"（轉動中）或 "idle"（停下）；中獎（三格相同）時另有 data-win="true"，不中獎時沒有這個屬性。
//     - 三格滾輪各是按鈕裡的 [data-bigwin-reel]，由左到右；畫面上的文字是那一格的符號（1、7、♠、♥、♦、♣）；
//       停下時有 data-stopped="true"，轉動中沒有。三格由左到右約 0.6、0.9、1.2 秒停。
//     - 中獎的亮片容器 [data-bigwin-decor="sparkles"] 與字樣 [data-bigwin-decor="bigwin-text"]（文字「BIG WIN!」，aria-hidden）
//       只在中獎時存在，約 1.5 秒後移除；字樣只在「1 1 1」時出現。
//     - 朗讀：role="status" 的視覺隱藏元素，帶 data-bigwin-slot-status；開啟頁面那一次是空的，之後每次停下時是
//       「{第一格}、{第二格}、{第三格}」，中獎時加「，中獎！」。
//     - 結果在按下的當下用 Math.random() 決定（每次都呼叫全域的 Math.random，不先存一份）：先取一次，< 1/3 是「1 1 1」；
//       否則三格各取一次，符號是 SLOT_SYMBOLS[Math.floor(r * 6)]。測試用 queueRandom 換掉 Math.random 固定結果，
//       例如 [0] → 1 1 1；[0.5, 0.2, 0.2, 0.2] → 7 7 7；[0.5, 0, 0.2, 0.4] → 1、7、♠。排好的數字用完後回到原本的 Math.random。
//     - 系統設定減少動態效果時：開啟時 data-state 一直是 idle、三格是 1 1 1 且都已 data-stopped；按了直接是結果（不經過 spinning、
//       滾輪不會拿掉 data-stopped），中獎時沒有亮片容器。
//     - watchSlot 在開頁面前用 MutationObserver 記下 data-state、data-stopped 的變化與亮片、字樣的出現，用來判斷「有沒有轉」
//       「由左到右停」「轉動中再按有沒有重新開始」，不靠抓準時間點。每台拉霸機分開記（格是 0～2），summarizeSlot 只看現在
//       畫面上那一台：開頁面時 loading.tsx 的橫幅也有拉霸機，串流時會和真正的橫幅短暫同時在 DOM 裡。
//   - 「SEATING CHART」金牌：aria-hidden 的 [data-bigwin-decor="chart-plate"]，文字是「SEATING CHART」。
//   - 舞台地標裡「STAGE」與「舞台」是兩個元素；文字正好是「舞台」的元素在舞台地標左右的正中間。
//   - 搜尋結果：list「搜尋結果」（<ul aria-label>）裡每個 listitem 是一張票券，文字是「{顯示名稱}：{桌號} 桌」，工作人員是
//     「{顯示名稱}：工作人員」（D-031）（「：」視覺上隱藏，仍在文字裡，所以 resultLine 用整段文字找得到）；
//     存根是 listitem 裡的 [data-bigwin-decor="stub"]（文字「{桌號} 桌」或「工作人員」）。
//     有桌次的票券是按鈕（PRM-R31，v1.7）：listitem 裡正好一個 <button>，包住整張票券（文字就是票券的文字）；
//     工作人員的票券裡沒有按鈕，也沒有可以聚焦的元素。
//   - 工具列：「縮小」與「全部展開／全部收合」最近的共同外層就是工具列本身，它的上緣是工具列的上緣
//     （量「工具列加座位圖區最少 320 px」用，published-seats.spec.ts 的 toolbarTop）。
//   - 未發布的布幕面板：<section aria-label="座位表還沒有發布">（role region），裡面有「座位表還沒有發布，請稍後再看。」與
//     「Tonight, everyone wins.」。
import { expect, type Locator, type Page } from '@playwright/test';
import { isMobileWidth } from './page-checks';
import type { Role } from './permissions-db';
import { tokenBackground } from './seating-page';

export const VIEW_ONLY = '只能檢視';
export const NOT_EDITOR_TOAST = '你沒有編輯權限，已重新載入。';
export const CONFLICT_TOAST = '資料已被其他人更新，已重新載入。';
/** lucide key-round 圖示的 path（docs/spec/README.md 第 5 節：「權限」用 key-round） */
export const KEY_ROUND_PATH = 'M2.586 17.414';
/** lucide check 圖示的 path（已發布的正向徽章） */
export const CHECK_PATH = 'M20 6 9 17l-5-5';

// ---- App Shell

/** 看得到的主要導覽（手機先開 Drawer） */
export async function openNav(page: Page): Promise<Locator> {
  if (isMobileWidth(page)) await page.getByRole('button', { name: '開啟選單' }).click();
  const nav = page.getByRole('navigation', { name: '主要導覽' }).filter({ visible: true });
  await expect(nav).toHaveCount(1);
  return nav;
}

/** 導覽連結的名稱（依畫面順序） */
export async function navNames(nav: Locator): Promise<string[]> {
  const links = nav.getByRole('link');
  const names: string[] = [];
  for (const link of await links.all()) {
    names.push(((await link.getAttribute('aria-label')) ?? (await link.innerText())).trim());
  }
  return names;
}

/** 看得到的 Header */
export const visibleHeader = (page: Page) => page.getByRole('banner').filter({ visible: true });
/** Header 的「只能檢視」徽章 */
export const viewOnlyBadge = (page: Page) => visibleHeader(page).getByText(VIEW_ONLY, { exact: true });
/** Header 的儲存狀態（「已儲存」「儲存中…」「儲存失敗…」） */
export const saveStatusText = (page: Page) => visibleHeader(page).getByText(/^(已儲存|儲存中…|儲存失敗)/);

// ---- 權限頁（docs/spec/permissions.md 第 2.1 節、第 4.1 節）

export const ROLE_LABEL: Record<Role, '編輯者' | '檢視者'> = { EDITOR: '編輯者', VIEWER: '檢視者' };
export const PERMISSIONS_DESCRIPTION =
  '編輯者可以修改所有資料，也能管理權限；檢視者可以看座位安排、參與人員、員工名單，也能匯出座位表。其他同仁只能看發布的座位表。';
export const LAST_EDITOR_NOTE = '至少要有一位編輯者，最後一位不能移除，也不能改為檢視者。';
export const SELF_REMOVE_BODY = '這是你自己的帳號。移除後你看不到排座資料，只能看發布的座位表，也不能再開啟這一頁。';
export const SELF_DEMOTE_BODY = '這是你自己的帳號。改了之後你只能檢視，不能再修改資料，也不能再開啟這一頁。';
export const removeTitle = (email: string) => `要移除 ${email} 的權限嗎？`;
export const removeBody = (email: string) => `移除後 ${email} 看不到排座資料，只能看發布的座位表。`;
export const demoteTitle = (email: string) => `要把 ${email} 改為檢視者嗎？`;
export const demoteBody = (email: string) => `改了之後 ${email} 只能檢視，不能再修改資料。`;
export const addedToast = (email: string, role: Role) => `已把 ${email} 設為${ROLE_LABEL[role]}。`;
export const changedToast = (email: string, role: Role) => `已把 ${email} 改為${ROLE_LABEL[role]}。`;
export const removedToast = (email: string) => `已移除 ${email} 的權限。`;
export const alreadyMessage = (email: string, role: Role) => `${email} 已經是${ROLE_LABEL[role]}。`;

export async function gotoPermissions(page: Page) {
  await page.goto('/permissions');
  await expect(page.getByRole('heading', { level: 1, name: '權限', exact: true })).toBeVisible();
}

export const emailField = (page: Page) => page.getByRole('textbox', { name: 'email', exact: true });
/** 「新增帳號」區塊的「權限」選單 */
export const addRoleSelect = (page: Page) => page.getByRole('combobox', { name: '權限', exact: true });
export const addButton = (page: Page) => page.getByRole('button', { name: '新增', exact: true });
/** 清單那一列的權限選單 */
export const roleSelect = (page: Page, email: string) => page.getByRole('combobox', { name: `${email} 的權限`, exact: true });
export const removeButtons = (page: Page) => page.getByRole('button', { name: /^移除 \S+@\S+$/ });
export const removeButton = (page: Page, email: string) => page.getByRole('button', { name: `移除 ${email}`, exact: true });
/** 清單上那一列的 email 文字（只找內容區：Sidebar 底部的使用者區塊也會顯示登入者的 email） */
export const rowEmail = (page: Page, email: string) => page.getByRole('main').getByText(email, { exact: true });

/** 打開一個權限選單，選一個選項，等選單關閉 */
export async function chooseRole(page: Page, select: Locator, label: '編輯者' | '檢視者') {
  await select.click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();
  await listbox.getByRole('option', { name: label, exact: true }).click();
  await expect(listbox).toBeHidden();
}

/** 打開一個權限選單，讀出全部選項後關閉 */
export async function roleOptions(page: Page, select: Locator): Promise<string[]> {
  await select.click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();
  const texts = (await listbox.getByRole('option').allTextContents()).map((t) => t.trim());
  await page.keyboard.press('Escape');
  await expect(listbox).toBeHidden();
  return texts;
}

/** 在「新增帳號」區塊輸入 email、選權限（不給時維持預設）、按「新增」 */
export async function addMember(page: Page, email: string, role?: Role) {
  if (role) await chooseRole(page, addRoleSelect(page), ROLE_LABEL[role]);
  await emailField(page).fill(email);
  await addButton(page).click();
}

/** 清單依序是這幾位：每位的 email 文字由上而下排列，權限選單顯示各自的權限，各有「移除 {email}」 */
export async function expectMemberList(page: Page, members: readonly { email: string; role: Role }[]) {
  await expect(removeButtons(page)).toHaveCount(members.length);
  await expect(page.getByRole('combobox', { name: /^\S+@\S+ 的權限$/ })).toHaveCount(members.length);
  let lastY = -Infinity;
  for (const m of members) {
    await expect(removeButton(page, m.email)).toBeVisible();
    await expect(roleSelect(page, m.email)).toHaveText(ROLE_LABEL[m.role]);
    const text = rowEmail(page, m.email);
    await expect(text).toBeVisible();
    const box = await text.boundingBox();
    if (!box) throw new Error(`量不到 ${m.email}`);
    expect(box.y, `${m.email} 的順序`).toBeGreaterThan(lastY);
    lastY = box.y;
  }
}

/** 這一列的權限選單與「移除」是否停用 */
export async function rowDisabled(page: Page, email: string): Promise<{ select: boolean; remove: boolean }> {
  const disabled = (loc: Locator) => loc.evaluate((el) => (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true');
  return { select: await disabled(roleSelect(page, email)), remove: await disabled(removeButton(page, email)) };
}

/** 按某一列的「移除」，回傳確認的 Alert Dialog */
export async function openRemoveConfirm(page: Page, email: string): Promise<Locator> {
  await removeButton(page, email).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

/** 移除並確認 */
export async function removeAndConfirm(page: Page, email: string) {
  const dialog = await openRemoveConfirm(page, email);
  await dialog.getByRole('button', { name: '移除權限', exact: true }).click();
}

/** 在某一列的權限選單選「檢視者」，回傳確認的 Alert Dialog */
export async function openDemoteConfirm(page: Page, email: string): Promise<Locator> {
  await chooseRole(page, roleSelect(page, email), '檢視者');
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

/** 改為檢視者並確認 */
export async function demoteAndConfirm(page: Page, email: string) {
  const dialog = await openDemoteConfirm(page, email);
  await dialog.getByRole('button', { name: '改為檢視者', exact: true }).click();
}

// ---- 「沒有權限」頁（docs/spec/README.md 第 8.1 節、AUTH-R16、第 14 節）

export const NO_ACCESS_TITLE = '你沒有檢視權限';
export const NO_ACCESS_DESCRIPTION = '需要查看排座資料的話，請聯絡承辦人把你的帳號加入權限頁。加入後重新整理這一頁就能看到。';
export const currentAccount = (email: string) => `目前登入：${email}`;
export const noAccessHeading = (page: Page) => page.getByRole('heading', { level: 1, name: NO_ACCESS_TITLE });
export const seatsLink = (page: Page) => page.getByRole('link', { name: '查看座位表', exact: true });
export const signOutButton = (page: Page) => page.getByRole('button', { name: '登出', exact: true });

/** 畫面是「沒有權限」頁：標題、說明、目前登入的 email、「查看座位表」「登出」；沒有 Sidebar、Header、導覽與介面配色鈕 */
export async function expectNoAccessPage(page: Page, email: string) {
  await expect(noAccessHeading(page)).toBeVisible();
  await expect(page.getByText(NO_ACCESS_DESCRIPTION, { exact: true })).toBeVisible();
  await expect(page.getByText(currentAccount(email), { exact: true })).toBeVisible();
  await expect(seatsLink(page)).toBeVisible();
  await expect(seatsLink(page)).toHaveAttribute('href', '/seats');
  await expect(signOutButton(page)).toBeVisible();
  await expect(page.getByRole('banner')).toHaveCount(0);
  await expect(page.getByRole('complementary')).toHaveCount(0);
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '介面配色', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '開啟選單', exact: true })).toHaveCount(0);
  await expect(page.getByText(VIEW_ONLY, { exact: true })).toHaveCount(0);
}

// ---- 發布對話框

export const PUBLISH_DESCRIPTION = '同仁用公司帳號登入後，可以在這個連結查自己的座位。';
export const publishDialog = (page: Page) => page.getByRole('dialog', { name: '發布座位表' });
export const publishCheckbox = (dialog: Locator) => dialog.getByRole('checkbox', { name: '發布座位表' });
export const linkField = (dialog: Locator) => dialog.getByRole('textbox', { name: '連結' });

export async function openPublishDialog(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: '發布', exact: true }).click();
  const dialog = publishDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

/** 勾選框是否打勾（Radix Checkbox 用 aria-checked，原生 input 用 checked） */
export const isChecked = (checkbox: Locator) =>
  checkbox.evaluate((el) => el.getAttribute('aria-checked') === 'true' || (el as HTMLInputElement).checked === true);

// ---- 發布頁

export const SEATS_TITLE = '2026 尾牙座位表';
export const NOT_PUBLISHED = '座位表還沒有發布，請稍後再看。';
export const seatSearch = (page: Page) => page.getByPlaceholder('輸入姓名找座位');
/** 一張搜尋結果（票券）：文字正好是「{顯示名稱}：{桌號} 桌」（工作人員是「{顯示名稱}：工作人員」，D-031）的元素 */
export const resultLine = (page: Page, text: string) => page.getByText(text, { exact: true });
export const notFoundLine = (page: Page, keyword: string) => page.getByText(`找不到「${keyword}」。`, { exact: true });

// 尾牙主題「THE BIGWIN」（permissions.md v1.7 2.3、2.3.2、第 4.3 節，D-029）
export const BIGWIN_SUBTITLE = 'THE BIGWIN · MICROPROGRAM ANNUAL PARTY';
/** 767 px 以下的英文小標 */
export const BIGWIN_SUBTITLE_MOBILE = 'THE BIGWIN · ANNUAL PARTY';
/** v1.7 從主題橫幅拿掉的標語（D-029 2026-12-05）：只用來確認畫面上沒有它 */
export const REMOVED_BIGWIN_TAGLINE = '— Winner winner, chicken dinner —';
export const CHART_PLATE_TEXT = 'SEATING CHART';
/** 未發布的布幕面板下方的標語 */
export const CURTAIN_TAGLINE = 'Tonight, everyone wins.';
/** 主題橫幅（<header>，role banner；發布頁沒有 App Shell 的 Header，只有這一個 banner） */
export const seatsBanner = (page: Page) => page.getByRole('banner');
/** 主題橫幅 H1 那一行最左邊的公司 logo（無障礙名稱「微程式資訊」、不是連結；v1.7 2.3、4.3，D-029 2026-12-08） */
export const seatsLogo = (page: Page) => seatsBanner(page).getByRole('img', { name: '微程式資訊' });
/** 主題橫幅右邊的「111」拉霸機（v1.7 起是按鈕「轉一次拉霸機」，不再是 aria-hidden 的裝飾；767 px 以下 display: none） */
export const slotReels = (page: Page) => page.locator('[data-bigwin-decor="reels"]');

// ---- 拉霸機可以玩（permissions.md v1.7 第 2.3 節「主題橫幅」、第 4.3 節、PRM-AC58，D-029 2026-12-05）

/** 拉霸機的按鈕名稱（第 4.3 節） */
export const SLOT_BUTTON_NAME = '轉一次拉霸機';
/** 拉霸機的符號（第 4.3 節）；順序就是實作抽符號用的 Math.floor(r * 6) */
export const SLOT_SYMBOLS = ['1', '7', '♠', '♥', '♦', '♣'] as const;
/** 中獎字樣（第 4.3 節，裝飾） */
export const BIG_WIN_TEXT = 'BIG WIN!';
/** 拉霸機的按鈕：用角色與無障礙名稱找（767 px 以下 display: none，不在無障礙樹裡，找不到） */
export const slotButton = (page: Page) => page.getByRole('button', { name: SLOT_BUTTON_NAME, exact: true });
/** 三格滾輪，由左到右 */
export const slotReelCells = (page: Page) => slotReels(page).locator('[data-bigwin-reel]');
/** 中獎的亮片容器 */
export const slotSparkles = (page: Page) => page.locator('[data-bigwin-decor="sparkles"]');
/** 「1 1 1」中獎時的「BIG WIN!」字樣 */
export const bigWinText = (page: Page) => page.locator('[data-bigwin-decor="bigwin-text"]');
/** 朗讀結果的 role="status"（視覺上隱藏） */
export const slotStatus = (page: Page) => page.locator('[data-bigwin-slot-status]');
/** 三格相同就是中獎 */
export const isSlotWin = (symbols: readonly string[]) => symbols.length === 3 && symbols.every((s) => s === symbols[0]);
/** 停下後朗讀的文字：「{第一格}、{第二格}、{第三格}」，中獎時加「，中獎！」（第 4.3 節） */
export const slotAnnouncement = (symbols: readonly string[]) => `${symbols.join('、')}${isSlotWin(symbols) ? '，中獎！' : ''}`;

/** 三格滾輪畫面上的符號，由左到右 */
export async function reelSymbols(page: Page): Promise<string[]> {
  return (await slotReelCells(page).allInnerTexts()).map((t) => t.replace(/\s+/g, ''));
}

/** 拉霸機停下：data-state="idle"，三格都有 data-stopped="true" */
export async function expectSlotIdle(page: Page, label: string) {
  await expect(slotReels(page), `${label}：拉霸機停下（data-state="idle"）`).toHaveAttribute('data-state', 'idle', { timeout: 5_000 });
  await expect(slotReelCells(page), `${label}：三格滾輪`).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    await expect(slotReelCells(page).nth(i), `${label}：第 ${i + 1} 格停下（data-stopped="true"）`).toHaveAttribute('data-stopped', 'true');
  }
}

/**
 * 把接下來的 Math.random() 換成依序回傳 values，用完後回到原本的 Math.random（頁面重新載入就還原）。
 * 要在按拉霸機之前呼叫；再呼叫一次會換成新的序列。
 */
export async function queueRandom(page: Page, values: readonly number[]) {
  await page.evaluate((list) => {
    const w = window as unknown as { __bigwinRealRandom?: () => number };
    const real = w.__bigwinRealRandom ?? Math.random;
    w.__bigwinRealRandom = real;
    const queue = [...list];
    Math.random = () => {
      const next = queue.shift();
      return next === undefined ? real() : next;
    };
  }, [...values]);
}

/** 頁面的 performance.now()（和 watchSlot 紀錄的時間同一個基準） */
export const pageNow = (page: Page) => page.evaluate(() => performance.now());

/**
 * watchSlot 的一筆紀錄：e 是 state:{data-state}、stop:{格}、unstop:{格}（格是在自己那台拉霸機裡的位置，0 是最左邊）、
 * remove（那台拉霸機被移除）、add:sparkles、add:bigwin-text；m 是哪一台拉霸機（1 起算；0 是不屬於任何一台）。
 * 開頁面時 loading.tsx 的主題橫幅（含拉霸機）和真正的橫幅會短暫同時在 DOM 裡，所以要分開記。
 */
export type SlotEvent = { t: number; e: string; m: number };

/**
 * 在開頁面之前呼叫：之後每次載入頁面都從頭用 MutationObserver 記下每一台拉霸機 data-state 與三格 data-stopped 的變化、
 * 拉霸機被移除，以及亮片與「BIG WIN!」的出現（同一批變化裡一個屬性改了好幾次也記得到）。用 slotLog 讀出，summarizeSlot 整理。
 */
export async function watchSlot(page: Page) {
  await page.addInitScript(() => {
    const events: { t: number; e: string; m: number }[] = [];
    (window as unknown as { __bigwinSlotLog: typeof events }).__bigwinSlotLog = events;
    const REELS = '[data-bigwin-decor="reels"]';
    const REEL = '[data-bigwin-reel]';
    const ids = new WeakMap<Element, number>();
    let nextId = 1;
    const idOf = (machine: Element | null) => {
      if (!machine) return 0;
      let id = ids.get(machine);
      if (!id) {
        id = nextId++;
        ids.set(machine, id);
      }
      return id;
    };
    const push = (e: string, m = 0) => events.push({ t: performance.now(), e, m });
    /** 這一格在自己那台拉霸機裡的位置（0～2）與那台拉霸機 */
    const reelOf = (el: Element) => {
      const machine = el.closest(REELS);
      return { index: machine ? Array.from(machine.querySelectorAll(REEL)).indexOf(el) : -1, m: idOf(machine) };
    };
    const note = (el: Element, name: string | null, value: string | null) => {
      if (name === 'data-state' && el.matches(REELS)) push(`state:${value}`, idOf(el));
      else if (name === 'data-stopped' && el.matches(REEL)) {
        const { index, m } = reelOf(el);
        push(`${value === 'true' ? 'stop' : 'unstop'}:${index}`, m);
      }
    };
    const added = (node: Node) => {
      if (!(node instanceof Element)) return;
      for (const el of [node, ...Array.from(node.querySelectorAll('*'))]) {
        if (el.matches(REELS)) note(el, 'data-state', el.getAttribute('data-state'));
        if (el.matches(REEL)) note(el, 'data-stopped', el.getAttribute('data-stopped'));
        const decor = el.getAttribute('data-bigwin-decor');
        if (decor === 'sparkles' || decor === 'bigwin-text') push(`add:${decor}`);
      }
    };
    const removed = (node: Node) => {
      if (!(node instanceof Element)) return;
      for (const el of [node, ...Array.from(node.querySelectorAll(REELS))]) if (el.matches(REELS)) push('remove', idOf(el));
    };
    new MutationObserver((records) => {
      records.forEach((r, k) => {
        if (r.type === 'childList') {
          r.removedNodes.forEach(removed);
          r.addedNodes.forEach(added);
          return;
        }
        if (!(r.target instanceof Element) || !r.attributeName) return;
        // 這個屬性改成的值：同一批裡下一次改它之前的舊值，或現在的值
        const later = records.slice(k + 1).find((o) => o.type === 'attributes' && o.target === r.target && o.attributeName === r.attributeName);
        const value = later ? later.oldValue : r.target.getAttribute(r.attributeName);
        if (value !== r.oldValue) note(r.target, r.attributeName, value);
      });
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['data-state', 'data-stopped'] });
  });
}

/** watchSlot 到目前為止的紀錄 */
export async function slotLog(page: Page): Promise<SlotEvent[]> {
  const log = await page.evaluate(() => (window as unknown as { __bigwinSlotLog?: { t: number; e: string; m: number }[] }).__bigwinSlotLog ?? null);
  if (!log) throw new Error('沒有拉霸機的紀錄：開頁面之前要先呼叫 watchSlot(page)');
  return log;
}

export type SlotSummary = {
  /** 進入轉動（data-state 變成 spinning）的次數 */
  spins: number;
  /** 第一次進入轉動的時間 */
  start: number | null;
  /** 第一格停下的時候，三格是不是都在轉（三格一起轉） */
  allSpinning: boolean;
  /** 進入轉動之後依序停下的格（0 是最左邊）與時間 */
  stops: number[];
  stopTimes: number[];
  /** 停下的格變回轉動（拿掉 data-stopped）的次數 */
  unstops: number;
  /** 這次轉動已經停下的格又變回轉動（轉動中再按重新開始） */
  restarted: boolean;
  /** 出現過亮片容器、「BIG WIN!」字樣 */
  sparkles: boolean;
  bigWin: boolean;
};

/**
 * 整理 watchSlot 的紀錄：from（紀錄的筆數）之前的只用來推算當時的狀態，從 from 開始算。
 * 只看現在畫面上那一台拉霸機（最後有紀錄、沒被移除的那一台）；開頁面時短暫出現又被移除的拉霸機（loading.tsx 的橫幅）不算。
 * 亮片與「BIG WIN!」不分哪一台。
 */
export function summarizeSlot(events: readonly SlotEvent[], from = 0): SlotSummary {
  // 被移除的拉霸機：最後一筆紀錄是 remove（串流時節點被搬位置會先 remove 再加回來，加回來時會再記一筆 state，就不算移除）
  const last = new Map<number, string>();
  for (const ev of events) if (ev.m > 0) last.set(ev.m, ev.e);
  const target = [...events].reverse().find((ev) => ev.m > 0 && last.get(ev.m) !== 'remove')?.m ?? 0;
  const sum: SlotSummary = {
    spins: 0,
    start: null,
    allSpinning: false,
    stops: [],
    stopTimes: [],
    unstops: 0,
    restarted: false,
    sparkles: false,
    bigWin: false,
  };
  const stopped = new Set<number>();
  let state = '';
  let firstStop = true;
  events.forEach(({ t, e, m }, k) => {
    const live = k >= from;
    const [kind = '', arg = ''] = e.split(':');
    // 拉霸機本身的紀錄只看現在那一台（其他台、或找不到屬於哪一台的都略過）
    if ((kind === 'state' || kind === 'stop' || kind === 'unstop' || kind === 'remove') && m !== target) return;
    if (kind === 'state') {
      if (live && arg === 'spinning' && state !== 'spinning') {
        sum.spins += 1;
        sum.start ??= t;
      }
      state = arg;
    } else if (kind === 'stop') {
      const i = Number(arg);
      if (live && sum.start !== null && !stopped.has(i)) {
        if (firstStop) sum.allSpinning = stopped.size === 0;
        firstStop = false;
        sum.stops.push(i);
        sum.stopTimes.push(t);
      }
      stopped.add(i);
    } else if (kind === 'unstop') {
      const i = Number(arg);
      if (live && stopped.has(i)) {
        sum.unstops += 1;
        if (sum.stops.includes(i)) sum.restarted = true;
      }
      stopped.delete(i);
    } else if (live && e === 'add:sparkles') {
      sum.sparkles = true;
    } else if (live && e === 'add:bigwin-text') {
      sum.bigWin = true;
    }
  });
  return sum;
}

/** 等從紀錄第 from 筆開始的那一次轉動開始又停下（data-state 變成 spinning 之後回到 idle、三格都停下） */
export async function waitSpinDone(page: Page, from: number, label: string) {
  await expect
    .poll(async () => summarizeSlot(await slotLog(page), from).spins, { message: `${label}：拉霸機開始轉（data-state="spinning"）` })
    .toBeGreaterThan(0);
  await expectSlotIdle(page, label);
}

/** 等開啟頁面時的那一次轉動轉完（要先 watchSlot） */
export const waitOpeningSpin = (page: Page, label: string) => waitSpinDone(page, 0, `${label}：開啟頁面時轉一次`);
/** 座位圖區金框上緣的「SEATING CHART」金牌（裝飾，aria-hidden） */
export const chartPlate = (page: Page) => page.locator('[data-bigwin-decor="chart-plate"]');
/** 搜尋結果：list「搜尋結果」，每個 listitem 是一張票券 */
export const resultList = (page: Page) => page.getByRole('list', { name: '搜尋結果', exact: true });
export const resultTickets = (page: Page) => resultList(page).getByRole('listitem');
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 文字正好是 text（「{顯示名稱}：{桌號} 桌」或「{顯示名稱}：工作人員」）的那一張票券 */
export const ticketOf = (page: Page, text: string) => resultTickets(page).filter({ hasText: new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`) });
/** 票券右邊的金色存根（「{桌號} 桌」或「工作人員」，D-031） */
export const ticketStub = (ticket: Locator) => ticket.locator('[data-bigwin-decor="stub"]');
/** 有桌次的票券的按鈕（PRM-R31，v1.7）：那一張票券裡的 button；工作人員的票券沒有 */
export const ticketButton = (page: Page, text: string) => ticketOf(page, text).getByRole('button');
/** 未發布的布幕面板 */
export const notPublishedPanel = (page: Page) => page.getByRole('region', { name: '座位表還沒有發布', exact: true });

// ---- 部門或單位／頭銜（permissions.md v1.8 第 2.3 節「座位圖」「桌次名單」、2.3.2「滑過」、PRM-R38，D-033）

/** 現在畫面上的 Tooltip。名單 Dialog 開著時 Dialog 以外的元素是 aria-hidden，所以連無障礙樹裡隱藏的也算，才不會漏看 */
export const tooltips = (page: Page) => page.getByRole('tooltip', { includeHidden: true });

/** 同時只有一個 Tooltip，文字正好是 text（會等 Tooltip 的 300 ms 延遲） */
export async function expectOnlyTooltip(page: Page, text: string, label: string) {
  await expect(tooltips(page), `${label}：只有一個 Tooltip，文字是「${text}」`).toHaveText([text]);
}

/** 沒有 Tooltip：先等原本的消失，再多等一段比延遲（300 ms）長的時間，確認不是還沒出現 */
export async function expectNoTooltip(page: Page, label: string) {
  await expect(tooltips(page), `${label}：沒有 Tooltip`).toHaveCount(0);
  await page.waitForTimeout(600);
  expect(await tooltips(page).count(), `${label}：等過延遲之後仍沒有 Tooltip`).toBe(0);
}

/** 名單列自己的底色（滑過的淡色底與空位列的底色都在 listitem 上），依列的順序 */
export const rowBackgrounds = (rows: Locator): Promise<string[]> =>
  rows.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));

/**
 * 只有第 index 列（0 起算）的底色是 --bigwin-table-hover，其他列和沒滑過時（base）相同；index 是 null 時每一列都和 base 相同。
 * 底色有約 150 ms 的轉換，所以用 poll 等到轉完。
 */
export async function expectOnlyHoveredRow(page: Page, rows: Locator, index: number | null, base: readonly string[], label: string) {
  const hover = await tokenBackground(page, '--bigwin-table-hover');
  if (index !== null) expect(hover, `${label}：--bigwin-table-hover 和沒滑過時的底色不同，才看得出有沒有變`).not.toBe(base[index]);
  await expect
    .poll(() => rowBackgrounds(rows), { message: index === null ? `${label}：沒有任何一列加淡色底` : `${label}：只有第 ${index + 1} 列加淡色底` })
    .toEqual(base.map((color, i) => (i === index ? hover : color)));
}

/** 桌次名單的一列：座號、第一行（顯示名稱或「空位」）、第二行（部門或單位／頭銜；沒有第二行時是空字串） */
export type RosterLine = [seat: string, name: string, affiliation: string];

/** 桌次名單每一列畫面上的文字（innerText 只在換到另一個區塊時換行，太長而自動換行的文字仍是一行） */
export async function rosterLines(rows: Locator): Promise<RosterLine[]> {
  return (await rows.allInnerTexts()).map((text): RosterLine => {
    const [, seat = '', rest = ''] = /^\s*(\d+)\s*([\s\S]*)$/.exec(text) ?? [];
    const [name = '', ...more] = rest
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    return [seat, name, more.join('\n')];
  });
}

/** 桌次名單依序是 people（[顯示名稱, 第二行]；只顯示「貴賓」的人第二行是空字串），其餘是沒有第二行的「空位」，共 rowCount 列 */
export async function expectRosterLines(rows: Locator, people: readonly (readonly [name: string, affiliation: string])[], label: string, rowCount = 10) {
  await expect(rows, `${label}：列數`).toHaveCount(rowCount);
  const expected = Array.from({ length: rowCount }, (_, i): RosterLine => [String(i + 1), people[i]?.[0] ?? '空位', people[i]?.[1] ?? '']);
  expect(await rosterLines(rows), `${label}：每一列的座號、第一行與第二行`).toEqual(expected);
}

export async function gotoSeats(page: Page) {
  await page.goto('/seats');
  await expect(page.getByRole('heading', { level: 1, name: SEATS_TITLE })).toBeVisible();
}

/** 在頁面上送出 JSON 請求（帶著這個頁面的 cookie），回傳狀態碼與 JSON 本體 */
export async function sendJson(page: Page, path: string, method: string, body: unknown) {
  return page.evaluate(
    async ({ path, method, body }) => {
      const res = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      return { status: res.status, body: (await res.json().catch(() => null)) as unknown };
    },
    { path, method, body },
  );
}

/** 這個頁面送出的寫入請求（POST、PUT、PATCH、DELETE 到 /api）；只能檢視時應該一個都沒有 */
export function recordWrites(page: Page): string[] {
  const writes: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.pathname.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method())) writes.push(`${req.method()} ${url.pathname}`);
  });
  return writes;
}
