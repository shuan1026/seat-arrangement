// 參與人員的「發布頁只顯示「貴賓」」（hideOnSeats，D-030）：新增、編輯、一次加入多位、匯入報名表與權限。
// 依據：docs/spec/participants.md PPL-R87（三種類別都有勾選框，新增時預設不勾；和其他欄位一起按「新增人員」「儲存」「加入尾牙」時儲存，
// 不能復原）、PPL-R88（只記自己的設定；新增員工時「同時加一位眷屬」展開的欄位沒有這個勾選框）、PPL-R89（勾選多位一次加入、
// 匯入報名表新增的人都不勾；重複匯入不改已報名的人的勾選）、PPL-AC95、PPL-AC96、PPL-AC98；
// permissions.md PRM-R37；docs/spec/README.md AUTH-R12（檢視者呼叫任何會修改資料的 API 都被拒絕、資料不變）、AUTH-R16；
// docs/architecture.md 第 7.1 節（Participant.hideOnSeats Boolean @default(false)）、第 9.3 節（檢視者 403 NOT_EDITOR、沒有權限 403 NO_ACCESS）。
// src/contracts/participants.ts：participantCreateSchema 三種類別都接受 hideOnSeats（預設 false）；participantUpdateSchema 接受 hideOnSeats；
// dependentInputSchema（同時加一位眷屬）沒有這個欄位。回應的參與人員（participantSchema）帶 hideOnSeats。
// 人物是規格驗收條件裡的虛構示範資料。
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PATCH } from '@/app/api/participants/[id]/route';
import { POST as BULK_JOIN } from '@/app/api/participants/bulk-join/route';
import { POST as IMPORT } from '@/app/api/participants/import/route';
import { POST } from '@/app/api/participants/route';
import { GET as getState } from '@/app/api/state/route';
import { importResultSchema } from '@/contracts/imports';
import { participantsResultSchema } from '@/contracts/participants';
import { prisma, resetData } from '../../helpers/db';
import { DING, EDITOR, VIEWER, type TestUser } from '../../helpers/editors';
import { createDependent, createEmployee, createGuest } from '../../helpers/factory';
import { demoRoster, errorOf, okJson, seatAt, snapshot } from '../../helpers/participants-fixtures';
import { answer, FULL_WIDTH_HEADERS, registrationCsv } from '../../helpers/participants-registration-csv';

const { currentUser } = vi.hoisted(() => ({ currentUser: vi.fn<() => Promise<TestUser | null>>() }));
vi.mock('@/server/auth', () => ({ currentUser }));

const BASE = 'http://localhost:3000/api/participants';
const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const create = (body: unknown) => POST(new Request(BASE, jsonInit('POST', body)), { params: Promise.resolve({}) });
const edit = (id: number, body: unknown) =>
  PATCH(new Request(`${BASE}/${id}`, jsonInit('PATCH', body)), { params: Promise.resolve({ id: String(id) }) });
const bulkJoin = (employeeIds: number[]) =>
  BULK_JOIN(new Request(`${BASE}/bulk-join`, jsonInit('POST', { employeeIds })), { params: Promise.resolve({}) });
function upload(content: string) {
  const form = new FormData();
  form.append('file', new File([`﻿${content}`], 'registrations.csv', { type: 'text/csv' }));
  return IMPORT(new Request(`${BASE}/import`, { method: 'POST', body: form }), { params: Promise.resolve({}) });
}
/** 報名表（簡寫見 tests/helpers/participants-registration-csv.ts 的 answer：「名字／部門／是否參加／是否攜帶眷屬／兒童座椅／本人飲食…」） */
const sheet = (...rows: string[]) => registrationCsv(rows.map((r) => answer(r)), { headers: FULL_WIDTH_HEADERS });

const findP = (id: number) => prisma.participant.findUnique({ where: { id } });
async function registrationOf(employeeId: number) {
  const p = await prisma.participant.findUnique({ where: { employeeId } });
  if (!p) throw new Error(`員工 ${employeeId} 沒有報名`);
  return p;
}
const dependentOfHost = (hostId: number) => prisma.participant.findUnique({ where: { hostId } });

beforeEach(async () => {
  await resetData();
  currentUser.mockReset();
  currentUser.mockResolvedValue(EDITOR);
});

describe('POST /api/participants：新增時的勾選（PPL-R87、PPL-AC94、PPL-AC95）', () => {
  it('三種類別沒帶 hideOnSeats：都存成 false（預設不勾）', async () => {
    const { wang, chen } = await demoRoster();
    await okJson(await create({ kind: 'EMPLOYEE', employeeId: chen.id }), participantsResultSchema);
    await okJson(await create({ kind: 'DEPENDENT', hostId: wang.participant.id }), participantsResultSchema);
    const { participants } = await okJson(await create({ kind: 'GUEST', guestName: '林董' }), participantsResultSchema);

    expect(participants[0]?.hideOnSeats).toBe(false);
    expect((await registrationOf(chen.id)).hideOnSeats).toBe(false);
    expect((await dependentOfHost(wang.participant.id))?.hideOnSeats).toBe(false);
    expect((await prisma.participant.findFirst({ where: { guestName: '林董' } }))?.hideOnSeats).toBe(false);
  });

  it('PPL-AC95：新增外部貴賓「林董」並勾選 → 存成 true，回應的參與人員也是 true', async () => {
    const { participants } = await okJson(
      await create({ kind: 'GUEST', guestName: '林董', organization: '○○科技 董事長', hideOnSeats: true }),
      participantsResultSchema,
    );
    expect(participants).toHaveLength(1);
    expect(participants[0]).toMatchObject({ kind: 'GUEST', guestName: '林董', hideOnSeats: true });
    expect(await findP(participants[0]?.id ?? -1)).toMatchObject({ guestName: '林董', organization: '○○科技 董事長', hideOnSeats: true });
  });

  it('員工（含從員工名單「加入尾牙」）勾選 → 存成 true；其他欄位照填', async () => {
    const { chen } = await demoRoster();
    await okJson(await create({ kind: 'EMPLOYEE', employeeId: chen.id, vegetarian: true, hideOnSeats: true, tableId: 3 }), participantsResultSchema);
    expect(await registrationOf(chen.id)).toMatchObject({ vegetarian: true, hideOnSeats: true, tableId: 3 });
  });

  it('眷屬勾選 → 存成 true，所屬員工不受影響（PPL-R88：只記眷屬自己的設定）', async () => {
    const { wang } = await demoRoster();
    await okJson(await create({ kind: 'DEPENDENT', hostId: wang.participant.id, hideOnSeats: true }), participantsResultSchema);
    expect((await dependentOfHost(wang.participant.id))?.hideOnSeats).toBe(true);
    expect((await findP(wang.participant.id))?.hideOnSeats).toBe(false);
  });

  it('員工勾選並「同時加一位眷屬」：員工是 true、同時加的眷屬是 false（展開的欄位沒有這個勾選框，PPL-R88）', async () => {
    const { chen } = await demoRoster();
    await okJson(
      await create({ kind: 'EMPLOYEE', employeeId: chen.id, hideOnSeats: true, dependent: { relation: '子女', hideOnSeats: true } }),
      participantsResultSchema,
    );
    const host = await registrationOf(chen.id);
    expect(host.hideOnSeats).toBe(true);
    expect(await dependentOfHost(host.id)).toMatchObject({ kind: 'DEPENDENT', relation: '子女', hideOnSeats: false });
  });

  it('hideOnSeats 不是布林：400 VALIDATION_FAILED，沒有新增', async () => {
    expect(await errorOf(await create({ kind: 'GUEST', guestName: '林董', hideOnSeats: 'yes' }))).toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
    });
    expect(await prisma.participant.count()).toBe(0);
  });
});

describe('PATCH /api/participants/{id}：編輯勾選（PPL-R87、PPL-AC95、PPL-AC96）', () => {
  it('PPL-AC95：林董勾了 → 取消勾選並儲存 → 存成 false；其他欄位與座位不變', async () => {
    const lin = await createGuest({ guestName: '林董', organization: '○○科技 董事長', childSeat: true, vegetarian: true, note: '靠走道', hideOnSeats: true });
    await seatAt(5, lin.id);
    const before = await findP(lin.id);

    const { participants } = await okJson(await edit(lin.id, { hideOnSeats: false }), participantsResultSchema);

    expect(participants.find((p) => p.id === lin.id)?.hideOnSeats).toBe(false);
    expect(await findP(lin.id)).toMatchObject({
      guestName: '林董',
      organization: '○○科技 董事長',
      childSeat: true,
      vegetarian: true,
      note: '靠走道',
      tableId: before?.tableId,
      seatOrder: before?.seatOrder,
      hideOnSeats: false,
    });
  });

  it('PPL-AC96：王小明有眷屬、兩人都沒勾 → 編輯王小明勾選 → 王小明 true，眷屬自己的設定仍是 false；王小明取消 → false', async () => {
    const { wang } = await demoRoster();
    const dependent = await createDependent(wang.participant.id);

    await okJson(await edit(wang.participant.id, { hideOnSeats: true }), participantsResultSchema);
    expect((await findP(wang.participant.id))?.hideOnSeats).toBe(true);
    expect((await findP(dependent.id))?.hideOnSeats).toBe(false);

    await okJson(await edit(wang.participant.id, { hideOnSeats: false }), participantsResultSchema);
    expect((await findP(wang.participant.id))?.hideOnSeats).toBe(false);
    expect((await findP(dependent.id))?.hideOnSeats).toBe(false);
  });

  it('眷屬自己勾選：只改眷屬，所屬員工不變（PPL-R88）', async () => {
    const { wang } = await demoRoster();
    const dependent = await createDependent(wang.participant.id);
    await okJson(await edit(dependent.id, { hideOnSeats: true }), participantsResultSchema);
    expect((await findP(dependent.id))?.hideOnSeats).toBe(true);
    expect((await findP(wang.participant.id))?.hideOnSeats).toBe(false);
  });

  it('編輯其他欄位、沒送 hideOnSeats：勾選維持原本的 true', async () => {
    const { wang } = await demoRoster();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { hideOnSeats: true } });
    await okJson(await edit(wang.participant.id, { vegetarian: true, note: '需要靠走道' }), participantsResultSchema);
    expect(await findP(wang.participant.id)).toMatchObject({ vegetarian: true, note: '需要靠走道', hideOnSeats: true });
  });

  it('hideOnSeats 不是布林：400 VALIDATION_FAILED，資料不變', async () => {
    const { wang } = await demoRoster();
    const before = await snapshot();
    expect(await errorOf(await edit(wang.participant.id, { hideOnSeats: 'true' }))).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
    expect(await snapshot()).toEqual(before);
  });
});

describe('一次加入多位與匯入報名表都不勾（PPL-R89、PPL-AC98）', () => {
  it('PPL-AC98：王小明已勾選 → 勾選陳大文與另一位未報名的員工一次加入 → 新加入的兩位都是 false；王小明仍是 true', async () => {
    const { wang, chen } = await demoRoster();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { hideOnSeats: true } });
    const zhang = await createEmployee({ name: '張三', department: '業務部', extension: '2468' });

    await okJson(await bulkJoin([chen.id, zhang.id]), participantsResultSchema);

    expect((await registrationOf(chen.id)).hideOnSeats).toBe(false);
    expect((await registrationOf(zhang.id)).hideOnSeats).toBe(false);
    expect((await findP(wang.participant.id))?.hideOnSeats).toBe(true);
  });

  it('PPL-AC98：再匯入報名表（新報名一位員工並攜帶眷屬，也再填一次王小明）→ 新的員工與眷屬都是 false；王小明仍是 true', async () => {
    const { wang, chen } = await demoRoster();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { hideOnSeats: true } });

    const result = await okJson(await upload(sheet('陳大文／研發一部／是／是', '王小明／研發一部／是／否／否／素食')), importResultSchema);

    expect(result).toMatchObject({ created: 1, updated: 1 });
    const host = await registrationOf(chen.id);
    expect(host.hideOnSeats).toBe(false);
    expect(await dependentOfHost(host.id)).toMatchObject({ kind: 'DEPENDENT', hideOnSeats: false });
    // 王小明依表單更新素食（PPL-R80），勾選不變
    expect(await findP(wang.participant.id)).toMatchObject({ vegetarian: true, hideOnSeats: true });
  });

  it('重複匯入不改已報名的人的勾選：員工與眷屬原本勾了都維持 true；表單補的眷屬是 false（PPL-R81、PPL-R89）', async () => {
    const { wang, lee } = await demoRoster();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { hideOnSeats: true } });
    const dependent = await createDependent(wang.participant.id, { hideOnSeats: true });
    await prisma.participant.update({ where: { id: lee.participant.id }, data: { hideOnSeats: true } });

    await okJson(await upload(sheet('王小明／研發一部／是／是／是', '李美華／業務部／是／是')), importResultSchema);

    expect((await findP(wang.participant.id))?.hideOnSeats).toBe(true);
    expect(await findP(dependent.id)).toMatchObject({ childSeat: true, hideOnSeats: true });
    expect((await findP(lee.participant.id))?.hideOnSeats).toBe(true);
    // 李美華原本沒有眷屬，表單攜帶眷屬 → 補一位，不勾
    expect(await dependentOfHost(lee.participant.id)).toMatchObject({ kind: 'DEPENDENT', hideOnSeats: false });
  });
});

describe('只有編輯者能改（PPL-R86、AUTH-R12、AUTH-R16、PRM-R37）', () => {
  it.each([
    ['檢視者', VIEWER, 'NOT_EDITOR'],
    ['沒有權限', DING, 'NO_ACCESS'],
  ] as const)('%s：PATCH 勾選或取消 → 403 %s，資料不變', async (_label, user, code) => {
    const { wang } = await demoRoster();
    const lin = await createGuest({ guestName: '林董', hideOnSeats: true });
    const before = await snapshot();
    currentUser.mockResolvedValue(user);

    expect(await errorOf(await edit(wang.participant.id, { hideOnSeats: true }))).toMatchObject({ status: 403, code });
    expect(await errorOf(await edit(lin.id, { hideOnSeats: false }))).toMatchObject({ status: 403, code });
    expect(await snapshot()).toEqual(before);
  });

  it.each([
    ['檢視者', VIEWER, 'NOT_EDITOR'],
    ['沒有權限', DING, 'NO_ACCESS'],
  ] as const)('%s：POST 帶 hideOnSeats 新增 → 403 %s，沒有新增', async (_label, user, code) => {
    await demoRoster();
    const before = await snapshot();
    currentUser.mockResolvedValue(user);
    expect(await errorOf(await create({ kind: 'GUEST', guestName: '新貴賓', hideOnSeats: true }))).toMatchObject({ status: 403, code });
    expect(await snapshot()).toEqual(before);
  });

  it('對照：同樣的 PATCH 由編輯者送出就會儲存', async () => {
    const { wang } = await demoRoster();
    await okJson(await edit(wang.participant.id, { hideOnSeats: true }), participantsResultSchema);
    expect((await findP(wang.participant.id))?.hideOnSeats).toBe(true);
  });

  it('GET /api/state 的參與人員帶著 hideOnSeats，檢視者看到的和編輯者相同（COM-R19）', async () => {
    const { wang } = await demoRoster();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { hideOnSeats: true } });
    const read = async () => {
      const res = await getState(new Request('http://localhost:3000/api/state'), { params: Promise.resolve({}) });
      expect(res.status).toBe(200);
      return ((await res.json()) as { participants: { id: number; hideOnSeats: boolean }[] }).participants;
    };
    const asEditor = await read();
    currentUser.mockResolvedValue(VIEWER);
    const asViewer = await read();
    expect(asEditor.find((p) => p.id === wang.participant.id)?.hideOnSeats).toBe(true);
    for (const p of asEditor) expect(typeof p.hideOnSeats, `參與人員 ${p.id}`).toBe('boolean');
    expect(asViewer).toEqual(asEditor);
  });
});
