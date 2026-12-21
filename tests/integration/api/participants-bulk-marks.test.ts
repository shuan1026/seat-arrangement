// PATCH /api/participants/bulk-marks：參與人員頁勾選多位，一次加上或移除標示（docs/spec/participants.md PPL-R93、PPL-R95，D-032）。
// 權限（檢視者、沒有權限、沒登入）在 editor-guard.test.ts。人物是規格裡的虛構示範資料。
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PATCH } from '@/app/api/participants/bulk-marks/route';
import { participantsResultSchema } from '@/contracts/participants';
import { prisma, resetData } from '../../helpers/db';
import { EDITOR, type TestUser } from '../../helpers/editors';
import { createDependent, createGuest } from '../../helpers/factory';
import { demoRoster, errorOf, okJson, snapshot } from '../../helpers/participants-fixtures';

const { currentUser } = vi.hoisted(() => ({ currentUser: vi.fn<() => Promise<TestUser | null>>() }));
vi.mock('@/server/auth', () => ({ currentUser }));

const bulkMarks = (body: unknown) =>
  PATCH(
    new Request('http://localhost:3000/api/participants/bulk-marks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({}) },
  );
const findP = (id: number) => prisma.participant.findUniqueOrThrow({ where: { id } });

beforeEach(async () => {
  await resetData();
  currentUser.mockReset();
  currentUser.mockResolvedValue(EDITOR);
});

describe('PATCH /api/participants/bulk-marks', () => {
  it('一次加上與移除不同的標示：只改有給的標示與勾選的人，座位、備註不變', async () => {
    const { wang, lee } = await demoRoster();
    const lin = await createGuest({ guestName: '林董', vegetarian: true, childSeat: true, note: '靠走道', tableId: 3, seatOrder: 0 });
    const ids = [lin.id, wang.participant.id];

    const { participants } = await okJson(
      await bulkMarks({ participantIds: ids, hideOnSeats: true, vegetarian: false }),
      participantsResultSchema,
    );
    expect(participants.map((p) => p.id).sort((a, b) => a - b)).toEqual([...ids].sort((a, b) => a - b));
    expect(participants.every((p) => p.hideOnSeats && !p.vegetarian)).toBe(true);
    expect(await findP(lin.id)).toMatchObject({
      hideOnSeats: true,
      vegetarian: false,
      childSeat: true,
      note: '靠走道',
      tableId: 3,
      seatOrder: 0,
    });
    expect((await findP(lee.participant.id)).hideOnSeats).toBe(false);
  });

  it('只勾眷屬移除只顯示貴賓：只改眷屬自己的設定，所屬員工不變（PPL-R94）', async () => {
    const { wang } = await demoRoster();
    await prisma.participant.update({ where: { id: wang.participant.id }, data: { hideOnSeats: true } });
    const dependent = await createDependent(wang.participant.id, { hideOnSeats: true });
    await okJson(await bulkMarks({ participantIds: [dependent.id], hideOnSeats: false }), participantsResultSchema);
    expect((await findP(dependent.id)).hideOnSeats).toBe(false);
    expect((await findP(wang.participant.id)).hideOnSeats).toBe(true);
  });

  it('其中一位已被刪除：404，整批不儲存（PPL-R95）', async () => {
    const { wang } = await demoRoster();
    const before = await snapshot();
    expect(await errorOf(await bulkMarks({ participantIds: [wang.participant.id, 999_999], hideOnSeats: true }))).toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });
    expect(await snapshot()).toEqual(before);
  });

  it.each([
    ['沒有勾選任何人', { participantIds: [], hideOnSeats: true }],
    ['沒有給任何標示', { participantIds: [1] }],
    ['標示不是布林', { participantIds: [1], hideOnSeats: 'yes' }],
  ])('%s：400 VALIDATION_FAILED', async (_label, body) => {
    expect(await errorOf(await bulkMarks(body))).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
  });
});
