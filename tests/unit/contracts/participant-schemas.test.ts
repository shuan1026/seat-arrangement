// 參與人員的輸入格式：docs/spec/participants.md PPL-R01（三種類別）、PPL-R05（稱謂選填）、PPL-R06、PPL-R51（外部貴賓姓名必填）、
// PPL-R09（兒童椅、素食）、PPL-R10（工作人員）、PPL-R46（同時加一位眷屬）、PPL-R59（必填文案）、
// PPL-R64（匯入改用 Google 表單報名表原檔，D-010）、PPL-Q07、PPL-Q08（編輯可變更類別與桌次，目前假設，D-008）、
// PPL-AC40、PPL-AC54、PPL-AC55；EMP-R21（一次加入多位至少一位）；seating.md SEAT-R01（API 的桌次是桌子的 id，D-019）。
// D-027：既有的 30 桌 id 是 1–30，新增的桌從 31 起（docs/architecture.md 第 7.1 節），桌次欄位可以選這種桌（PPL-R56 只列場上的桌，
// 不限 id 範圍），所以桌次沒有上限；有沒有這張桌、在不在場上由伺服器判斷（不存在或在暫存區回 409 CONFLICT）。0 仍不合法（工作人員桌用「工作人員」指定）。
// D-030：三種類別新增時都接受 hideOnSeats（預設 false）、編輯時可以只改它（PPL-R87）；同時加的眷屬（dependentInputSchema）沒有這個欄位（PPL-R88）。
import { describe, expect, it } from 'vitest';
import * as participantsContract from '@/contracts/participants';
import { accepts, fieldErrors } from '../../helpers/schema';

const { bulkJoinSchema, participantCreateSchema, participantUpdateSchema } = participantsContract;

describe('participantCreateSchema：外部貴賓', () => {
  it('姓名沒填顯示「請輸入姓名。」（PPL-R51、PPL-AC54）', () => {
    expect(fieldErrors(participantCreateSchema, { kind: 'GUEST', guestName: '' })).toEqual({
      guestName: '請輸入姓名。',
    });
    expect(fieldErrors(participantCreateSchema, { kind: 'GUEST', guestName: '   ' })).toEqual({
      guestName: '請輸入姓名。',
    });
  });

  it('沒有姓名欄位時也顯示「請輸入姓名。」（PPL-R59）', () => {
    expect(fieldErrors(participantCreateSchema, { kind: 'GUEST' })).toEqual({ guestName: '請輸入姓名。' });
  });

  it('只填姓名「貴賓席」就可以新增，單位／頭銜選填（PPL-R06、PPL-AC55）', () => {
    const parsed = participantCreateSchema.parse({ kind: 'GUEST', guestName: '貴賓席' });
    expect(parsed).toMatchObject({ kind: 'GUEST', guestName: '貴賓席', childSeat: false, vegetarian: false });
    expect(parsed.tableId ?? null).toBeNull();
    expect(parsed.note ?? null).toBeNull();
    expect(parsed.kind === 'GUEST' ? (parsed.organization ?? null) : 'not guest').toBeNull();
  });

  it('單位／頭銜、兒童椅、素食照填入的值（PPL-R09、PPL-AC02）', () => {
    expect(
      participantCreateSchema.parse({
        kind: 'GUEST',
        guestName: '林董',
        organization: '測試科技 董事長',
        childSeat: true,
        vegetarian: true,
      }),
    ).toMatchObject({ organization: '測試科技 董事長', childSeat: true, vegetarian: true });
  });
});

describe('participantCreateSchema：員工', () => {
  it('沒選員工顯示「請選擇員工。」（PPL-R59、PPL-AC54）', () => {
    expect(fieldErrors(participantCreateSchema, { kind: 'EMPLOYEE' })).toEqual({ employeeId: '請選擇員工。' });
    expect(fieldErrors(participantCreateSchema, { kind: 'EMPLOYEE', employeeId: null })).toEqual({
      employeeId: '請選擇員工。',
    });
  });

  it('預設不是工作人員、未入座', () => {
    expect(participantCreateSchema.parse({ kind: 'EMPLOYEE', employeeId: 1 })).toMatchObject({
      kind: 'EMPLOYEE',
      employeeId: 1,
      isStaff: false,
      tableId: null,
      childSeat: false,
      vegetarian: false,
    });
  });

  it('可以勾工作人員（PPL-R10、PPL-AC44）', () => {
    expect(participantCreateSchema.parse({ kind: 'EMPLOYEE', employeeId: 1, isStaff: true })).toMatchObject({
      isStaff: true,
    });
  });

  it('可以同時加一位眷屬，眷屬有自己的稱謂、兒童椅與素食（PPL-R46、PPL-AC40）', () => {
    expect(
      participantCreateSchema.parse({
        kind: 'EMPLOYEE',
        employeeId: 1,
        dependent: { relation: '子女', childSeat: true },
      }),
    ).toMatchObject({ dependent: { relation: '子女', childSeat: true, vegetarian: false } });
  });
});

describe('participantCreateSchema：眷屬', () => {
  it('沒選所屬員工顯示「請選擇所屬員工。」（PPL-R04、PPL-R59、PPL-AC54）', () => {
    expect(fieldErrors(participantCreateSchema, { kind: 'DEPENDENT' })).toEqual({ hostId: '請選擇所屬員工。' });
    expect(fieldErrors(participantCreateSchema, { kind: 'DEPENDENT', hostId: null })).toEqual({
      hostId: '請選擇所屬員工。',
    });
  });

  it('稱謂選填，留空視為沒有（PPL-R05）', () => {
    const relationOf = (input: object) => {
      const parsed = participantCreateSchema.parse({ kind: 'DEPENDENT', hostId: 11, ...input });
      return parsed.kind === 'DEPENDENT' ? (parsed.relation ?? null) : 'not dependent';
    };
    expect(relationOf({})).toBeNull();
    expect(relationOf({ relation: '' })).toBeNull();
    expect(relationOf({ relation: '配偶' })).toBe('配偶');
  });
});

describe('participantCreateSchema：類別與桌次', () => {
  it('類別只有員工、眷屬、外部貴賓（PPL-R01）', () => {
    expect(accepts(participantCreateSchema, { kind: 'VIP', guestName: '林董' })).toBe(false);
    expect(accepts(participantCreateSchema, { guestName: '林董' })).toBe(false);
  });

  it.each([1, 30, 31, null])('桌次可以是 id 1 以上的桌（31 起是新增的桌，D-027）或未入座（%s）', (tableId) => {
    expect(accepts(participantCreateSchema, { kind: 'GUEST', guestName: '林董', tableId })).toBe(true);
    expect(accepts(participantCreateSchema, { kind: 'EMPLOYEE', employeeId: 1, tableId })).toBe(true);
  });

  it.each([0, -1, 2.5])('桌次不能是 %s（工作人員桌用「工作人員」指定，不是桌子的 id 0；負數、小數不是桌子的 id）', (tableId) => {
    expect(accepts(participantCreateSchema, { kind: 'GUEST', guestName: '林董', tableId })).toBe(false);
    expect(accepts(participantCreateSchema, { kind: 'EMPLOYEE', employeeId: 1, tableId })).toBe(false);
  });
});

describe('participantUpdateSchema', () => {
  it('只送要改的欄位', () => {
    expect(participantUpdateSchema.parse({})).toEqual({});
    expect(participantUpdateSchema.parse({ vegetarian: true })).toEqual({ vegetarian: true });
  });

  it('外部貴賓的姓名改成空白顯示「請輸入姓名。」（PPL-R51）', () => {
    expect(fieldErrors(participantUpdateSchema, { guestName: '' })).toEqual({ guestName: '請輸入姓名。' });
  });

  it.each(['EMPLOYEE', 'DEPENDENT', 'GUEST'])('編輯時可以把類別改成 %s（PPL-Q07 的目前假設）', (kind) => {
    expect(participantUpdateSchema.parse({ kind })).toEqual({ kind });
  });

  it('改成員工時帶上要對應的員工（PPL-Q07 的目前假設）', () => {
    expect(participantUpdateSchema.parse({ kind: 'EMPLOYEE', employeeId: 3 })).toEqual({
      kind: 'EMPLOYEE',
      employeeId: 3,
    });
    expect(accepts(participantUpdateSchema, { kind: 'EMPLOYEE', employeeId: 'abc' })).toBe(false);
    expect(accepts(participantUpdateSchema, { kind: 'EMPLOYEE', employeeId: 1.5 })).toBe(false);
  });

  it('類別只有員工、眷屬、外部貴賓（PPL-R01）', () => {
    expect(accepts(participantUpdateSchema, { kind: 'VIP' })).toBe(false);
  });

  it.each([1, 30, 31, null])('編輯時可以改到 id 1 以上的桌（31 起是新增的桌，D-027）或改回未入座（%s）（PPL-Q08 的目前假設）', (tableId) => {
    expect(participantUpdateSchema.parse({ tableId })).toEqual({ tableId });
  });

  it.each([0, -1, 2.5])('編輯時桌次不能是 %s（工作人員桌用「工作人員」指定；負數、小數不是桌子的 id）', (tableId) => {
    expect(accepts(participantUpdateSchema, { tableId })).toBe(false);
  });
});

describe('發布頁只顯示「貴賓」：hideOnSeats（D-030、PPL-R87、PPL-R88）', () => {
  const CREATE_BODIES = [
    ['員工', { kind: 'EMPLOYEE', employeeId: 1 }],
    ['眷屬', { kind: 'DEPENDENT', hostId: 11 }],
    ['外部貴賓', { kind: 'GUEST', guestName: '林董' }],
  ] as const;

  it.each(CREATE_BODIES)('新增%s：沒帶時預設 false（預設不勾）', (_label, body) => {
    expect(participantCreateSchema.parse(body)).toMatchObject({ hideOnSeats: false });
  });

  it.each(CREATE_BODIES)('新增%s：可以帶 true（三種類別都有這個勾選框）', (_label, body) => {
    expect(participantCreateSchema.parse({ ...body, hideOnSeats: true })).toMatchObject({ hideOnSeats: true });
  });

  it.each(CREATE_BODIES)('新增%s：hideOnSeats 不是布林時不接受', (_label, body) => {
    expect(accepts(participantCreateSchema, { ...body, hideOnSeats: 'yes' })).toBe(false);
    expect(accepts(participantCreateSchema, { ...body, hideOnSeats: 1 })).toBe(false);
  });

  it('同時加的一位眷屬沒有這個欄位：帶了也不會出現在解析結果（PPL-R88）', () => {
    const parsed = participantCreateSchema.parse({
      kind: 'EMPLOYEE',
      employeeId: 1,
      hideOnSeats: true,
      dependent: { relation: '子女', hideOnSeats: true },
    });
    expect(parsed).toMatchObject({ hideOnSeats: true });
    const dependent = parsed.kind === 'EMPLOYEE' ? parsed.dependent : null;
    expect(dependent).toBeTruthy();
    expect(dependent && 'hideOnSeats' in dependent).toBe(false);
  });

  it('編輯：只送 hideOnSeats 就只改它；沒送時不出現（不會被改成 false）', () => {
    expect(participantUpdateSchema.parse({ hideOnSeats: true })).toEqual({ hideOnSeats: true });
    expect(participantUpdateSchema.parse({ hideOnSeats: false })).toEqual({ hideOnSeats: false });
    expect(participantUpdateSchema.parse({ vegetarian: true })).not.toHaveProperty('hideOnSeats');
  });

  it('編輯：hideOnSeats 不是布林時不接受', () => {
    expect(accepts(participantUpdateSchema, { hideOnSeats: 'true' })).toBe(false);
    expect(accepts(participantUpdateSchema, { hideOnSeats: null })).toBe(false);
  });
});

describe('bulkJoinSchema（EMP-R21、EMP-R22）', () => {
  it('至少勾一位員工', () => {
    expect(accepts(bulkJoinSchema, { employeeIds: [] })).toBe(false);
    expect(accepts(bulkJoinSchema, { employeeIds: [1, 2, 3] })).toBe(true);
  });
});

describe('匯入參與人員（PPL-R64、D-010）', () => {
  it('不再提供自訂的匯入範本（改用 Google 表單報名表原檔，對話框沒有「下載範本」）', () => {
    expect(Object.keys(participantsContract).filter((name) => /TEMPLATE/i.test(name))).toEqual([]);
  });
});
