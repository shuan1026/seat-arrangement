// 發布設定與發布頁的資料：PUT /api/publish（{ published: boolean }，回傳目前狀態）、GET /api/seats（未發布時只有 { published: false }；
// 已發布時每桌的桌次、備註名稱、部門標示與名單的顯示名稱；只要登入就能呼叫，編輯者、檢視者與沒有權限的人拿到的相同，D-026）——
// docs/architecture.md 第 8 節、第 9.3 節（GET /api/seats 以 anyLogin 不看權限名單；PUT /api/publish 檢視者 NOT_EDITOR、沒有權限 NO_ACCESS）、第 11.5 節
// （PublishedSeating：tables[{ id, noteName, departmentLabel, people[{ displayName, group, affiliation, masked }] }]，group 是部門、
// 外部貴賓是「貴賓」；不含分機、素食、兒童椅、備註、稱謂、組別、參與人員與員工的 id，也不含未入座的人；未發布時不查座位）、
// 第 10.2 節（/seats 的伺服器端元件呼叫 getPublishedSeating()）。
// 規格：docs/spec/permissions.md PRM-R16～R22、PRM-R24、PRM-R26、PRM-R27、PRM-R29；PRM-AC18、AC20、AC21、AC23、AC26、AC27、AC32；
// docs/spec/README.md AUTH-R12、AUTH-R15。桌號（D-019）：內部編號 3 = B4、17 = A3、7 = B2、9 = B8；工作人員桌是 0。
// D-030（permissions.md v1.5 PRM-R37、PRM-R27、PRM-AC49～AC51；architecture.md 第 11.5 節）：people 的每一位多一個 masked；
// 參與人員勾了 hideOnSeats，或是所屬員工勾了的眷屬，displayName 是「貴賓」、group 是空字串、masked 是 true，回應裡沒有他的真實姓名；
// 部門標示 departmentLabel 與備註名稱照原本的規則。
// D-031（permissions.md v1.6 PRM-R24、PRM-R27、PRM-R31、PRM-AC29、AC53、AC54；architecture.md 第 11.5 節）：已發布時的回應只有
// published、tables、staff 三個鍵。tables 只有場上的桌（position 是 1–30，沒有工作人員桌）；staff 是工作人員，每位只有
// displayName 與 group（員工名單上的部門），依參與人員的預設排序（SEAT-R34）；勾了 hideOnSeats 的工作人員不在 staff 裡，回應不含他的姓名。
// 工作人員的眷屬照常在自己的桌次。原本「31 張桌（含工作人員桌）、工作人員桌有陳大華」的斷言依新規格改寫，不是放寬。
// D-033（permissions.md v1.8 PRM-R27、PRM-R37、PRM-R38、PRM-AC26、AC49、AC59；architecture.md 第 11.5 節）：people 的每一位多一個
// affiliation：員工與眷屬是部門，外部貴賓是「{單位} {頭銜}」（只填一個時只有那一個，都沒有填時「貴賓」），只顯示「貴賓」的人是空字串。
// D-021 原本不回傳外部貴賓的單位／頭銜；依 v1.8 沒勾的外部貴賓會回傳（只在 affiliation，沒有 organization、title 欄位），
// 所以 SECRETS 拿掉沒勾的林董的「測試科技」「董事長」（規格改變，不是放寬）；勾了的人的單位／頭銜仍不可出現在回應裡。
//
// 假設的介面：src/server/services/publish.ts 匯出 getPublishedSeating(): Promise<PublishedSeating>，和 GET /api/seats 回傳的內容相同。
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PUT } from '@/app/api/publish/route';
import { GET as getSeats } from '@/app/api/seats/route';
import { GET as getState } from '@/app/api/state/route';
import { STAFF_TABLE_ID } from '@/contracts/entities';
import { getPublishedSeating } from '@/server/services/publish';
import { prisma, resetData } from '../../helpers/db';
import { DING, EDITOR, isPublished, JIA, setPublished, VIEWER, YI, type TestUser } from '../../helpers/editors';
import { createDependent, createEmployee, createGuest, createRegisteredEmployee } from '../../helpers/factory';

const { currentUser } = vi.hoisted(() => ({ currentUser: vi.fn<() => Promise<TestUser | null>>() }));
vi.mock('@/server/auth', () => ({ currentUser }));

const putPublish = (body: unknown) =>
  PUT(
    new Request('http://localhost:3000/api/publish', {
      method: 'PUT',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
    }),
    { params: Promise.resolve({}) },
  );
const seatsResponse = () => getSeats(new Request('http://localhost:3000/api/seats'), { params: Promise.resolve({}) });
const stateResponse = () => getState(new Request('http://localhost:3000/api/state'), { params: Promise.resolve({}) });

/** D-033：affiliation 是部門或單位／頭銜（PRM-R38） */
type PublishedPerson = { displayName: string; group: string; affiliation: string; masked: boolean };
/** D-027：每一桌有 position（所在位置 1–30）；D-031：只有場上的桌，沒有工作人員桌（docs/architecture.md 第 11.5 節） */
type PublishedTable = { id: number; position: number; noteName: string | null; departmentLabel: string; people: PublishedPerson[] };
/** D-031：工作人員只有顯示名稱與部門，只用在搜尋 */
type PublishedStaff = { displayName: string; group: string };
type Published = { published: true; tables: PublishedTable[]; staff: PublishedStaff[] };

const B4 = 3;
const A3 = 17;
const B2 = 7;
const B8 = 9;

/**
 * 驗收條件 PRM-AC26 的資料：B4 桌依序是王小明（研發一部、前端組、分機 1234、素食、備註「需要靠走道」）、王小明_眷屬（配偶、兒童椅）、
 * 林董（外部貴賓，單位「測試科技」、頭銜「董事長」）；B2 桌備註名稱「主桌」；陳大華是工作人員；陳大文已報名但未入座；
 * 李未報名只在員工名單上。林董先建立，確認名單依桌內順序而不是建立順序。
 */
async function seedSample() {
  const lin = await createGuest({
    guestName: '林董',
    organization: '測試科技',
    title: '董事長',
    tableId: B4,
    seatOrder: 2,
    note: '貴賓備註甲',
  });
  const wang = await createRegisteredEmployee(
    { name: '王小明', department: '研發一部', team: '前端組', extension: '1234' },
    { tableId: B4, seatOrder: 0, vegetarian: true, note: '需要靠走道' },
  );
  const dependent = await createDependent(wang.participant.id, { relation: '配偶', childSeat: true, tableId: B4, seatOrder: 1 });
  const staff = await createRegisteredEmployee({ name: '陳大華', department: '總務部', extension: '5678' }, { tableId: STAFF_TABLE_ID, seatOrder: 0 });
  const unseated = await createRegisteredEmployee({ name: '陳大文', department: '研發一部', extension: '9999' });
  await createEmployee({ name: '李未報名', department: '業務部' });
  await createRegisteredEmployee({ name: '張主任', department: '研發一部' }, { tableId: B2, seatOrder: 0 });
  await prisma.seatTable.update({ where: { id: B2 }, data: { noteName: '主桌' } });
  return { lin, wang, dependent, staff, unseated };
}

/** 回傳給發布頁的資料不可出現的內容（PRM-R27）；林董沒勾，他的單位／頭銜「測試科技」「董事長」從 v1.8 起會回傳（D-033），不在這裡 */
const SECRETS = ['1234', '5678', '9999', '需要靠走道', '貴賓備註甲', '配偶', '前端組', '陳大文', '李未報名'];
/** 不可出現的欄位名稱 */
const FORBIDDEN_KEYS = ['extension', 'vegetarian', 'childSeat', 'note', 'relation', 'team', 'organization', 'title', 'kind', 'employeeId', 'hostId', 'participantId', 'seatOrder'];

function collectKeys(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) for (const v of value) collectKeys(v, out);
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.add(k);
      collectKeys(v, out);
    }
  }
  return out;
}

async function publishedSeating(): Promise<{ body: Published; text: string }> {
  const res = await seatsResponse();
  expect(res.status).toBe(200);
  const text = await res.text();
  const body = JSON.parse(text) as Published;
  expect(body.published).toBe(true);
  return { body, text };
}

const tableOf = (body: Published, id: number) => {
  const t = body.tables.find((x) => x.id === id);
  if (!t) throw new Error(`回應裡沒有內部編號 ${id} 的桌次`);
  return t;
};

beforeEach(async () => {
  await resetData();
  currentUser.mockReset();
  currentUser.mockResolvedValue(EDITOR);
});

describe('PUT /api/publish（PRM-R17、PRM-R19、PRM-AC18）', () => {
  it('預設未發布', async () => {
    expect(await isPublished()).toBe(false);
  });

  it('編輯者打勾：回傳 { published: true }，立即儲存；取消打勾：回傳 { published: false }', async () => {
    const on = await putPublish({ published: true });
    expect(on.status).toBe(200);
    expect(await on.json()).toEqual({ published: true });
    expect(await isPublished()).toBe(true);

    const off = await putPublish({ published: false });
    expect(off.status).toBe(200);
    expect(await off.json()).toEqual({ published: false });
    expect(await isPublished()).toBe(false);
  });

  it('同一個狀態再送一次也成功，狀態不變', async () => {
    await putPublish({ published: true });
    expect((await putPublish({ published: true })).status).toBe(200);
    expect(await isPublished()).toBe(true);
  });

  it('兩位編輯者先後切換：以後切換的為準（PRM-R19、COM-R09）', async () => {
    currentUser.mockResolvedValueOnce(JIA).mockResolvedValueOnce(YI);
    await putPublish({ published: true });
    await putPublish({ published: false });
    expect(await isPublished()).toBe(false);
  });

  it.each<[string, unknown]>([
    ['沒有 published', {}],
    ['published 不是布林', { published: 'yes' }],
    ['published 是 1', { published: 1 }],
    ['本體不是 JSON', 'not json'],
  ])('%s：400 VALIDATION_FAILED，狀態不變', async (_label, body) => {
    await setPublished(true);
    const res = await putPublish(body);
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('VALIDATION_FAILED');
    expect(await isPublished()).toBe(true);
  });

  it('檢視者：403 NOT_EDITOR，發布狀態不變（PRM-R16、PRM-AC20、AUTH-R12）', async () => {
    currentUser.mockResolvedValue(VIEWER);
    const res = await putPublish({ published: true });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('NOT_EDITOR');
    expect(await isPublished()).toBe(false);
  });

  it('沒有權限（丁）：403 NO_ACCESS，發布狀態不變（AUTH-R16、docs/architecture.md 第 9.3 節）', async () => {
    currentUser.mockResolvedValue(DING);
    const res = await putPublish({ published: true });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('NO_ACCESS');
    expect(await isPublished()).toBe(false);
  });

  it('GET /api/state 的 seatsPublished 跟著改變（重新整理後再開對話框仍是已發布，PRM-AC18）', async () => {
    await putPublish({ published: true });
    const state = (await (await stateResponse()).json()) as { seatsPublished: boolean };
    expect(state.seatsPublished).toBe(true);
  });
});

describe('GET /api/seats：未發布（PRM-R22、PRM-AC23）', () => {
  it.each([
    ['編輯者', EDITOR],
    ['檢視者', VIEWER],
    ['沒有權限（丁）', DING],
  ] as const)('%s：200，回應只有 { published: false }，不含任何座位資料', async (_label, user) => {
    await seedSample();
    currentUser.mockResolvedValue(user);
    const res = await seatsResponse();
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ published: false });
    for (const name of ['王小明', '林董', '陳大華', '主桌', '研發一部']) expect(text).not.toContain(name);
  });

  it('getPublishedSeating() 未發布時也是 { published: false }（/seats 的伺服器端元件用它，docs/architecture.md 第 10.2 節）', async () => {
    await seedSample();
    expect(await getPublishedSeating()).toEqual({ published: false });
  });
});

describe('GET /api/seats：已發布（PRM-R21、PRM-R24、PRM-R26、PRM-R27、PRM-AC24、PRM-AC26、PRM-AC27、PRM-AC29）', () => {
  beforeEach(async () => {
    await setPublished(true);
  });

  it('回應只有 published、tables 與 staff；30 張桌（沒有工作人員桌，D-031），每桌只有 id、position、noteName、departmentLabel、people；staff 每位只有 displayName、group', async () => {
    await seedSample();
    const { body } = await publishedSeating();
    expect(Object.keys(body).sort()).toEqual(['published', 'staff', 'tables']);
    expect(body.tables.map((t) => t.id).sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(body.tables.map((t) => t.id), '沒有工作人員桌').not.toContain(STAFF_TABLE_ID);
    for (const t of body.tables) {
      expect(Object.keys(t).sort(), `桌次 ${t.id}`).toEqual(['departmentLabel', 'id', 'noteName', 'people', 'position']);
      // affiliation 是 D-033 加的（部門或單位／頭銜）
      for (const p of t.people) expect(Object.keys(p).sort(), `桌次 ${t.id}`).toEqual(['affiliation', 'displayName', 'group', 'masked']);
      expect(t.position, `桌次 ${t.id}`).toBe(t.id);
    }
    // 依位置編號排列（docs/architecture.md 第 11.5 節）
    const positions = body.tables.map((t) => t.position);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(Array.isArray(body.staff)).toBe(true);
    for (const s of body.staff) expect(Object.keys(s).sort(), s.displayName).toEqual(['displayName', 'group']);
  });

  it('PRM-AC29：陳大華（總務部）是工作人員 → 回應沒有工作人員桌，陳大華不在任何一桌的名單裡，只在 staff：{ displayName: 陳大華, group: 總務部 }', async () => {
    await seedSample();
    const { body } = await publishedSeating();
    expect(body.tables.find((t) => t.id === STAFF_TABLE_ID)).toBeUndefined();
    const seated = body.tables.flatMap((t) => t.people.map((p) => p.displayName));
    expect(seated).not.toContain('陳大華');
    expect(body.staff).toEqual([{ displayName: '陳大華', group: '總務部' }]);
  });

  it('B4 桌：名單依桌內順序是「王小明」「王小明_眷屬」「林董」；部門標示「研發一部＋貴賓」；group 是部門，外部貴賓是「貴賓」；affiliation 是「研發一部」「研發一部」「測試科技 董事長」（PRM-AC26、PRM-R38、D-033）', async () => {
    await seedSample();
    const { body } = await publishedSeating();
    expect(tableOf(body, B4)).toEqual({
      id: B4,
      position: B4,
      noteName: null,
      departmentLabel: '研發一部＋貴賓',
      people: [
        { displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false },
        { displayName: '王小明_眷屬', group: '研發一部', affiliation: '研發一部', masked: false },
        { displayName: '林董', group: '貴賓', affiliation: '測試科技 董事長', masked: false },
      ],
    });
  });

  it('沒勾「發布頁只顯示「貴賓」」的外部貴賓：回應有單位／頭銜「{單位} {頭銜}」，只填單位或只填頭銜時只有那一個，都沒有填時是「貴賓」；group 都仍是「貴賓」（PRM-R27、PRM-R38、PRM-AC59、D-033）', async () => {
    await createGuest({ guestName: '林董', organization: '○○科技', title: '董事長', tableId: B4, seatOrder: 0 });
    await createGuest({ guestName: '吳協理', organization: '範例顧問公司', tableId: B4, seatOrder: 1 });
    await createGuest({ guestName: '陳講師', title: '特約講師', tableId: B4, seatOrder: 2 });
    await createGuest({ guestName: '貴賓席', tableId: B4, seatOrder: 3 });
    const { body, text } = await publishedSeating();
    expect(tableOf(body, B4).people).toEqual([
      { displayName: '林董', group: '貴賓', affiliation: '○○科技 董事長', masked: false },
      { displayName: '吳協理', group: '貴賓', affiliation: '範例顧問公司', masked: false },
      { displayName: '陳講師', group: '貴賓', affiliation: '特約講師', masked: false },
      { displayName: '貴賓席', group: '貴賓', affiliation: '貴賓', masked: false },
    ]);
    expect(text).toContain('○○科技 董事長');
  });

  it('眷屬和所屬員工不同桌：affiliation 仍是所屬員工的部門；員工名單改了部門，下一次讀取兩人都是新的部門（PRM-R38、PRM-R29、D-033）', async () => {
    const { employee, participant } = await createRegisteredEmployee({ name: '王小明', department: '研發一部' }, { tableId: B4, seatOrder: 0 });
    await createDependent(participant.id, { tableId: A3, seatOrder: 0 });
    let body = (await publishedSeating()).body;
    expect(tableOf(body, B4).people.map((p) => p.affiliation)).toEqual(['研發一部']);
    expect(tableOf(body, A3).people.map((p) => p.affiliation)).toEqual(['研發一部']);

    await prisma.employee.update({ where: { id: employee.id }, data: { department: '業務部' } });
    body = (await publishedSeating()).body;
    expect(tableOf(body, B4).people.map((p) => p.affiliation)).toEqual(['業務部']);
    expect(tableOf(body, A3).people.map((p) => p.affiliation)).toEqual(['業務部']);
  });

  it('B2 桌有備註名稱「主桌」；沒有人的桌部門標示是「空桌」', async () => {
    await seedSample();
    const { body } = await publishedSeating();
    expect(tableOf(body, B2)).toMatchObject({ noteName: '主桌', departmentLabel: '研發一部', people: [{ displayName: '張主任', group: '研發一部' }] });
    expect(tableOf(body, B8)).toEqual({ id: B8, position: B8, noteName: null, departmentLabel: '空桌', people: [] });
  });

  it('PRM-AC45：B8 是「未放桌」、暫存區有一桌坐陳大文 → 回傳的資料不含 B8 與暫存的桌，也沒有陳大文（PRM-R24、PRM-R30、D-027）', async () => {
    const { unseated: chen } = await seedSample();
    // seedSample 的陳大文未入座；把他放到暫存區的一桌（id 31），B8（9）的桌刪掉
    await prisma.seatTable.delete({ where: { id: B8 } });
    await prisma.seatTable.create({ data: { id: 31, kind: 'NORMAL', position: null, stagedAt: new Date('2026-11-01T08:00:00.000Z'), noteName: '暫放' } });
    await prisma.participant.update({ where: { id: chen.participant.id }, data: { tableId: 31, seatOrder: 0 } });

    const { body, text } = await publishedSeating();
    // 場上 29 桌；工作人員桌（D-031）與暫存的桌（D-027）都不在 tables 裡
    expect(body.tables).toHaveLength(29);
    expect(body.tables.map((t) => t.id)).not.toContain(STAFF_TABLE_ID);
    expect(body.tables.map((t) => t.id)).not.toContain(31);
    expect(body.tables.map((t) => t.id)).not.toContain(B8);
    expect(body.tables.map((t) => t.position)).not.toContain(B8);
    expect(text).not.toContain('陳大文');
    expect(text).not.toContain('暫放');
  });

  it('搬到別的位置的桌：position 是新的位置（B4 那一桌搬到 B8 → position 9，名單跟著）', async () => {
    await seedSample();
    await prisma.seatTable.update({ where: { id: B8 }, data: { position: null, stagedAt: new Date('2026-11-01T08:00:00.000Z') } });
    await prisma.seatTable.update({ where: { id: B4 }, data: { position: B8 } });
    const { body } = await publishedSeating();
    expect(tableOf(body, B4)).toMatchObject({ position: B8, people: [{ displayName: '王小明' }, { displayName: '王小明_眷屬' }, { displayName: '林董' }] });
    expect(body.tables.map((t) => t.id)).not.toContain(B8);
    expect(body.tables.some((t) => t.position === B4)).toBe(false);
  });

  // D-033 之前這裡也檢查不含單位／頭銜；沒勾的外部貴賓從 v1.8 起會回傳，但只放在 affiliation，仍沒有 organization、title 欄位
  it('不含分機、素食、兒童椅、備註、稱謂、組別、任何 id 與未入座的人，也沒有 organization、title 欄位（PRM-R27、PRM-AC26、PRM-AC27）；工作人員也只有姓名與部門（分機 5678 不在回應裡）', async () => {
    await seedSample();
    const { body, text } = await publishedSeating();
    for (const secret of SECRETS) expect(text, secret).not.toContain(secret);
    const keys = collectKeys(body);
    for (const key of FORBIDDEN_KEYS) expect(keys.has(key), key).toBe(false);
    const everyone = [...body.tables.flatMap((t) => t.people.map((p) => p.displayName)), ...body.staff.map((s) => s.displayName)];
    expect(everyone).not.toContain('陳大文');
    expect(everyone).not.toContain('李未報名');
  });

  it('編輯者、檢視者與沒有權限的人拿到的內容相同（PRM-R21、PRM-AC24）', async () => {
    await seedSample();
    const asEditor = (await publishedSeating()).body;
    currentUser.mockResolvedValue(VIEWER);
    const asViewer = (await publishedSeating()).body;
    currentUser.mockResolvedValue(DING);
    const asNoAccess = (await publishedSeating()).body;
    expect(asViewer).toEqual(asEditor);
    expect(asNoAccess).toEqual(asEditor);
  });

  it('getPublishedSeating() 和 GET /api/seats 的內容相同', async () => {
    await seedSample();
    expect(await getPublishedSeating()).toEqual((await publishedSeating()).body);
  });

  it('發布後編輯者照常修改，每次開啟都是最新的座位：王小明從 B4 移到 A3 → 下一次讀取在 A3（PRM-R20、PRM-R29、PRM-AC21）', async () => {
    const { wang } = await seedSample();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { tableId: A3, seatOrder: 0 } });
    const { body } = await publishedSeating();
    expect(tableOf(body, A3).people.map((p) => p.displayName)).toEqual(['王小明']);
    expect(tableOf(body, B4).people.map((p) => p.displayName)).toEqual(['王小明_眷屬', '林董']);
  });

  it('停止發布後，下一次讀取就只有 { published: false }（PRM-R29、PRM-AC32）', async () => {
    await seedSample();
    await publishedSeating();
    await setPublished(false);
    const res = await seatsResponse();
    expect(await res.json()).toEqual({ published: false });
  });

  it('同名的兩位都帶自己的部門（搜尋結果用 group 區分，PRM-R32）', async () => {
    await createRegisteredEmployee({ name: '王小明', department: '研發一部' }, { tableId: B4, seatOrder: 0 });
    await createRegisteredEmployee({ name: '王小明', department: '業務部' }, { tableId: A3, seatOrder: 0 });
    const { body } = await publishedSeating();
    expect(tableOf(body, B4).people).toEqual([{ displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false }]);
    expect(tableOf(body, A3).people).toEqual([{ displayName: '王小明', group: '業務部', affiliation: '業務部', masked: false }]);
  });
});

describe('GET /api/seats：只顯示「貴賓」（PRM-R37、PRM-R26、PRM-R27、PRM-R38、PRM-AC49～AC51、D-030、D-033）', () => {
  const MASKED = { displayName: '貴賓', group: '', affiliation: '', masked: true };
  /** 勾了的人的單位／頭銜：林董「測試科技 董事長」、吳協理「範例供應商」「業務經理」 */
  const MASKED_ORGS = ['測試科技', '董事長', '範例供應商', '業務經理'];

  /**
   * PRM-AC49、AC50 的資料：B4 桌依序是王小明（研發一部、分機 1234，勾了）、王小明_眷屬（自己沒勾）、林董（外部貴賓「測試科技 董事長」，勾了）、
   * 陳大文（研發一部，沒勾）；業務部的另一位王小明（沒勾）在 A3 桌；B2 桌備註名稱「供應商桌 1」，只有吳協理（外部貴賓，單位「範例供應商」、
   * 頭銜「業務經理」，勾了）（PRM-AC51）。
   */
  async function seedMasked() {
    const wang = await createRegisteredEmployee(
      { name: '王小明', department: '研發一部', extension: '1234' },
      { tableId: B4, seatOrder: 0, hideOnSeats: true },
    );
    const dependent = await createDependent(wang.participant.id, { tableId: B4, seatOrder: 1 });
    const lin = await createGuest({ guestName: '林董', organization: '測試科技 董事長', tableId: B4, seatOrder: 2, hideOnSeats: true });
    await createRegisteredEmployee({ name: '陳大文', department: '研發一部' }, { tableId: B4, seatOrder: 3 });
    await createRegisteredEmployee({ name: '王小明', department: '業務部' }, { tableId: A3, seatOrder: 0 });
    const wu = await createGuest({
      guestName: '吳協理',
      organization: '範例供應商',
      title: '業務經理',
      tableId: B2,
      seatOrder: 0,
      hideOnSeats: true,
    });
    await prisma.seatTable.update({ where: { id: B2 }, data: { noteName: '供應商桌 1' } });
    await setPublished(true);
    return { wang, dependent, lin, wu };
  }

  it('PRM-AC49：B4 名單依序是「貴賓」「貴賓」「貴賓」「陳大文」；部門標示「研發一部＋貴賓」；回應不含「林董」、他的單位／頭銜與 B4 的王小明', async () => {
    await seedMasked();
    const { body, text } = await publishedSeating();
    expect(tableOf(body, B4)).toEqual({
      id: B4,
      position: B4,
      noteName: null,
      departmentLabel: '研發一部＋貴賓',
      people: [MASKED, MASKED, MASKED, { displayName: '陳大文', group: '研發一部', affiliation: '研發一部', masked: false }],
    });
    for (const secret of ['林董', '吳協理', '王小明_眷屬', '1234', ...MASKED_ORGS]) expect(text, secret).not.toContain(secret);
    // 回應裡唯一的「王小明」是 A3 桌業務部那一位
    const wangs = body.tables.flatMap((t) => t.people.filter((p) => p.displayName === '王小明').map((p) => ({ table: t.id, ...p })));
    expect(wangs).toEqual([{ table: A3, displayName: '王小明', group: '業務部', affiliation: '業務部', masked: false }]);
  });

  it('PRM-AC49、PRM-R27：勾了的人的部門與單位／頭銜完全不在回應裡，三種身分拿到的都一樣；只有勾了的人的部門（研發三部）也不在任何人的資料裡（D-033）', async () => {
    await seedMasked();
    // 研發三部只有這兩位：員工勾了、眷屬自己沒勾（跟著所屬員工），所以名單的資料裡不能有「研發三部」；桌次的部門標示照原本的規則仍有（PRM-R24）
    const zhao = await createRegisteredEmployee({ name: '趙工程師', department: '研發三部' }, { tableId: B8, seatOrder: 0, hideOnSeats: true });
    await createDependent(zhao.participant.id, { tableId: B8, seatOrder: 1 });
    for (const user of [EDITOR, VIEWER, DING]) {
      currentUser.mockResolvedValue(user);
      const { body, text } = await publishedSeating();
      for (const secret of [...MASKED_ORGS, '趙工程師']) expect(text, `${user.email}：${secret}`).not.toContain(secret);
      expect(tableOf(body, B8)).toMatchObject({ departmentLabel: '研發三部', people: [MASKED, MASKED] });
      expect(JSON.stringify(body.tables.map((t) => t.people)), `${user.email}：研發三部`).not.toContain('研發三部');
    }
    const direct = JSON.stringify(await getPublishedSeating());
    for (const secret of [...MASKED_ORGS, '趙工程師']) expect(direct, secret).not.toContain(secret);
  });

  it('PRM-AC51：B2 桌備註名稱「供應商桌 1」照常，名單第 1 列是「貴賓」', async () => {
    await seedMasked();
    const { body } = await publishedSeating();
    expect(tableOf(body, B2)).toEqual({ id: B2, position: B2, noteName: '供應商桌 1', departmentLabel: '貴賓', people: [MASKED] });
  });

  it('PRM-AC51：編輯者取消林董的勾選 → 下一次讀取，B4 第 3 列是「林董」（group「貴賓」、affiliation「測試科技 董事長」）；仍勾著的吳協理的單位／頭銜不在回應裡', async () => {
    const { lin } = await seedMasked();
    await prisma.participant.update({ where: { id: lin.id }, data: { hideOnSeats: false } });
    const { body, text } = await publishedSeating();
    expect(tableOf(body, B4).people[2]).toEqual({ displayName: '林董', group: '貴賓', affiliation: '測試科技 董事長', masked: false });
    for (const secret of ['範例供應商', '業務經理']) expect(text, secret).not.toContain(secret);
  });

  it('所屬員工取消勾選、眷屬自己沒勾 → 兩人都恢復真實姓名；眷屬自己勾了 → 只有眷屬是「貴賓」（PPL-R88）', async () => {
    const { wang, dependent } = await seedMasked();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { hideOnSeats: false } });
    let people = tableOf((await publishedSeating()).body, B4).people;
    expect(people.slice(0, 2)).toEqual([
      { displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false },
      { displayName: '王小明_眷屬', group: '研發一部', affiliation: '研發一部', masked: false },
    ]);

    await prisma.participant.update({ where: { id: dependent.id }, data: { hideOnSeats: true } });
    people = tableOf((await publishedSeating()).body, B4).people;
    expect(people.slice(0, 2)).toEqual([{ displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false }, MASKED]);
  });

  it('編輯者、檢視者與沒有權限的人拿到的內容相同，都不含勾選者的姓名（PRM-R21、PRM-R37）', async () => {
    await seedMasked();
    const asEditor = await publishedSeating();
    currentUser.mockResolvedValue(VIEWER);
    const asViewer = await publishedSeating();
    currentUser.mockResolvedValue(DING);
    const asNoAccess = await publishedSeating();
    expect(asViewer.body).toEqual(asEditor.body);
    expect(asNoAccess.body).toEqual(asEditor.body);
    for (const { text } of [asEditor, asViewer, asNoAccess]) expect(text).not.toContain('林董');
  });

  it('getPublishedSeating() 和 GET /api/seats 的內容相同（/seats 的伺服器端元件也拿不到真實姓名）', async () => {
    await seedMasked();
    const direct = await getPublishedSeating();
    expect(direct).toEqual((await publishedSeating()).body);
    expect(JSON.stringify(direct)).not.toContain('林董');
  });

  it('PRM-AC52：GET /api/state（座位安排、參與人員用的資料）照常有真實姓名，並帶著 hideOnSeats', async () => {
    const { wang, dependent, lin } = await seedMasked();
    const res = await stateResponse();
    expect(res.status).toBe(200);
    const state = (await res.json()) as {
      employees: { id: number; name: string }[];
      participants: { id: number; guestName: string | null; hideOnSeats: boolean }[];
    };
    expect(state.employees.find((e) => e.id === wang.employee.id)?.name).toBe('王小明');
    expect(state.participants.find((p) => p.id === lin.id)).toMatchObject({ guestName: '林董', hideOnSeats: true });
    expect(state.participants.find((p) => p.id === wang.participant.id)?.hideOnSeats).toBe(true);
    expect(state.participants.find((p) => p.id === dependent.id)?.hideOnSeats).toBe(false);
  });
});

describe('GET /api/seats：工作人員只在 staff（PRM-R24、PRM-R27、PRM-R31、PRM-R37、PRM-AC29、PRM-AC53、PRM-AC54、D-031）', () => {
  beforeEach(async () => {
    await setPublished(true);
  });

  it('沒有工作人員 → staff 是空陣列，tables 照常是 30 桌', async () => {
    await createRegisteredEmployee({ name: '王小明', department: '研發一部' }, { tableId: B4, seatOrder: 0 });
    const { body } = await publishedSeating();
    expect(body.staff).toEqual([]);
    expect(body.tables).toHaveLength(30);
  });

  it('staff 依參與人員的預設排序（員工名單上部門先出現的順序，再依員工順序；SEAT-R34），不依放進工作人員桌的先後', async () => {
    // 員工名單：研發一部的王研（sortOrder 1）、總務部的陳大華（2）、總務部的李美華（3）、研發一部的林研（4）；
    // 依李美華、陳大華、林研的先後成為工作人員（參與人員 id 與 seatOrder 都和預設排序相反）
    await createEmployee({ name: '王研', department: '研發一部', sortOrder: 1 });
    const chen = await createEmployee({ name: '陳大華', department: '總務部', sortOrder: 2 });
    const li = await createEmployee({ name: '李美華', department: '總務部', sortOrder: 3 });
    const lin = await createEmployee({ name: '林研', department: '研發一部', sortOrder: 4 });
    for (const [i, e] of [li, chen, lin].entries()) {
      await prisma.participant.create({ data: { kind: 'EMPLOYEE', employeeId: e.id, tableId: STAFF_TABLE_ID, seatOrder: i } });
    }
    const { body } = await publishedSeating();
    expect(body.staff).toEqual([
      { displayName: '林研', group: '研發一部' },
      { displayName: '陳大華', group: '總務部' },
      { displayName: '李美華', group: '總務部' },
    ]);
  });

  it('PRM-AC53 的資料：陳大華_眷屬照常在 A3（group 是所屬員工的部門）、研發一部的王小明在 B4；staff 是陳大華與總務部的王小明，各帶自己的部門', async () => {
    const chen = await createRegisteredEmployee({ name: '陳大華', department: '總務部', sortOrder: 1 }, { tableId: STAFF_TABLE_ID, seatOrder: 0 });
    await createDependent(chen.participant.id, { tableId: A3, seatOrder: 0 });
    await createRegisteredEmployee({ name: '王小明', department: '研發一部', sortOrder: 2 }, { tableId: B4, seatOrder: 0 });
    await createRegisteredEmployee({ name: '王小明', department: '總務部', sortOrder: 3 }, { tableId: STAFF_TABLE_ID, seatOrder: 1 });
    const { body } = await publishedSeating();
    expect(tableOf(body, A3).people).toEqual([{ displayName: '陳大華_眷屬', group: '總務部', affiliation: '總務部', masked: false }]);
    expect(tableOf(body, B4).people).toEqual([{ displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false }]);
    expect(body.staff).toEqual([
      { displayName: '陳大華', group: '總務部' },
      { displayName: '王小明', group: '總務部' },
    ]);
  });

  /** PRM-AC54：陳大華（總務部，分機 5678）是工作人員、勾了；李美華（總務部）也是工作人員、沒勾 */
  async function seedHiddenStaff() {
    const chen = await createRegisteredEmployee(
      { name: '陳大華', department: '總務部', extension: '5678', sortOrder: 1 },
      { tableId: STAFF_TABLE_ID, seatOrder: 0, hideOnSeats: true },
    );
    await createRegisteredEmployee({ name: '李美華', department: '總務部', sortOrder: 2 }, { tableId: STAFF_TABLE_ID, seatOrder: 1 });
    return chen;
  }

  it('PRM-AC54：勾了「發布頁只顯示「貴賓」」的工作人員陳大華不在 staff 裡（也不是「貴賓」），回應不含「陳大華」；沒勾的李美華照常在 staff', async () => {
    await seedHiddenStaff();
    const { body, text } = await publishedSeating();
    expect(body.staff).toEqual([{ displayName: '李美華', group: '總務部' }]);
    expect(text).not.toContain('陳大華');
    expect(text).not.toContain('5678');
    expect(JSON.stringify(await getPublishedSeating())).not.toContain('陳大華');
  });

  it('PRM-AC54：編輯者、檢視者與沒有權限的人拿到的回應相同，都不含「陳大華」', async () => {
    await seedHiddenStaff();
    const asEditor = await publishedSeating();
    currentUser.mockResolvedValue(VIEWER);
    const asViewer = await publishedSeating();
    currentUser.mockResolvedValue(DING);
    const asNoAccess = await publishedSeating();
    expect(asViewer.body).toEqual(asEditor.body);
    expect(asNoAccess.body).toEqual(asEditor.body);
    for (const { text } of [asEditor, asViewer, asNoAccess]) expect(text).not.toContain('陳大華');
  });

  it('PRM-AC54、PRM-R37：勾了的工作人員，他的眷屬（自己沒勾）在 A3 → 名單是「貴賓」，回應仍不含「陳大華」', async () => {
    const chen = await seedHiddenStaff();
    await createDependent(chen.participant.id, { tableId: A3, seatOrder: 0 });
    const { body, text } = await publishedSeating();
    expect(tableOf(body, A3).people).toEqual([{ displayName: '貴賓', group: '', affiliation: '', masked: true }]);
    expect(text).not.toContain('陳大華');
  });

  it('取消勾選後，下一次讀取 staff 有陳大華（PRM-R29）', async () => {
    const chen = await seedHiddenStaff();
    await prisma.participant.update({ where: { id: chen.participant.id }, data: { hideOnSeats: false } });
    const { body } = await publishedSeating();
    expect(body.staff).toEqual([
      { displayName: '陳大華', group: '總務部' },
      { displayName: '李美華', group: '總務部' },
    ]);
  });
});
