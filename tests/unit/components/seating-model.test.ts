// 座位安排畫面的推導資料（src/components/features/seating/model.ts）：桌次名單的列數、人數標示與「不能再放人」的判斷。
// 依據：docs/spec/seating.md SEAT-R02（每桌標準 10 位、最多 11 位；上限改為 11 位之前已坐到 12 位的桌保留不動：
// 照常顯示「超過」與全部的人（名單 12 列），不能再放人）、SEAT-R11（人數標示）、SEAT-R20、SEAT-R30、SEAT-R42（11 位時拖移擋下、
// 「加入人員」停用）、2.1.7（展開卡片的名單固定 10 列，11 位時 11 列）、2.3.1（桌次詳情的名單）、2.5.1、2.5.2（工作人員桌）；
// docs/decision-record.md D-018（決議最後一點：已坐到 12 位的舊資料保留不動）。
// 桌次用內部編號（5 = B10，對應見 tests/helpers/table-codes.ts）；工作人員桌是 0。
//
// 假設的介面（src/components/features/seating/model.ts，實作照這裡）：
//   rosterRows(count: number): number
//     名單列數：10 位以下 10 列；超過 10 位時取 11 與人數較大者（11 位 11 列；舊資料 12 位 12 列，全部的人都列出來）。
//   buildTables(data: AppState, dir: Directory, sorted: readonly Participant[]): Map<number, TableInfo>
//     TableInfo.count 人數、status（tableStatus）、full（10 位以上）、max（11 位以上：拖移擋下、「加入人員」停用）、roster 全部的人。
//   sortPeople(data, dir)：參與人員的預設排序（buildTables 的第三個參數）。
import { describe, expect, it } from 'vitest';
import { buildTables, rosterRows, sortPeople } from '@/components/features/seating/model';
import { STAFF_TABLE_ID, type AppState, type Participant } from '@/contracts/entities';
import { buildDirectory } from '@/domain/display';
import { allTables, employee, seatEmployees } from '../../helpers/seating-fixtures';

describe('rosterRows：名單列數（SEAT-R02、2.1.7、2.3.1、2.5.2、D-018）', () => {
  it.each([
    [0, 10],
    [1, 10],
    [9, 10],
    [10, 10],
    [11, 11],
    // 上限改為 11 位之前已坐到 12 位的舊資料：照實列出 12 列，不截掉第 12 位
    [12, 12],
  ])('%i 位：%i 列', (count, rows) => {
    expect(rosterRows(count)).toBe(rows);
  });
});

/** 這些參與人員（員工）加上對應的員工資料，30 桌與工作人員桌都在 */
function stateOf(participants: Participant[]): AppState {
  return {
    employees: participants.map((p) => employee(p.employeeId ?? p.id)),
    participants,
    tables: allTables(),
  };
}

function tablesOf(state: AppState) {
  const dir = buildDirectory(state);
  return buildTables(state, dir, sortPeople(state, dir));
}

const ids = (first: number, count: number): number[] => Array.from({ length: count }, (_, i) => first + i);

// 0–9 位 {n}/10、10 位「已滿」、11 位「超過」（11 位是上限）；舊資料 12 位也是「超過」，而且和 11 位一樣不能再放人
const CASES = [
  { count: 0, status: 'open', full: false, max: false, rows: 10 },
  { count: 9, status: 'open', full: false, max: false, rows: 10 },
  { count: 10, status: 'full', full: true, max: false, rows: 10 },
  { count: 11, status: 'over', full: true, max: true, rows: 11 },
  { count: 12, status: 'over', full: true, max: true, rows: 12 },
] as const;

describe('buildTables：一般桌的人數標示、名單與能不能再放人（SEAT-R02、SEAT-R11、SEAT-R20、SEAT-R30）', () => {
  it.each(CASES)('B10 桌 $count 位：status $status、full $full、max $max，名單 $rows 列、全部的人都在', (c) => {
    const t = tablesOf(stateOf(seatEmployees(1, 5, c.count))).get(5);
    expect(t).toBeDefined();
    expect(t?.count).toBe(c.count);
    expect(t?.status).toBe(c.status);
    expect(t?.full).toBe(c.full);
    expect(t?.max).toBe(c.max);
    expect(t?.roster.map((p) => p.id)).toEqual(ids(1, c.count));
    expect(rosterRows(t?.count ?? -1)).toBe(c.rows);
  });

  it('上限改為 11 位之前已坐到 12 位的 B10 桌（舊資料，D-018）：12 位依座號全部列出，不自動移出；顯示「超過」、不能再放人', () => {
    // 資料的順序打亂也一樣依座號（seatOrder）
    const people = seatEmployees(1, 5, 12).reverse();
    const t = tablesOf(stateOf(people)).get(5);
    expect(t?.roster.map((p) => p.id)).toEqual(ids(1, 12));
    expect(t?.roster.map((p) => p.seatOrder)).toEqual(ids(0, 12));
    expect([t?.status, t?.max]).toEqual(['over', true]);
    expect(rosterRows(t?.count ?? -1)).toBe(12);
  });
});

describe('buildTables：工作人員桌和一般桌相同（SEAT-R02、SEAT-R42、2.5.1、2.5.2）', () => {
  it.each(CASES)('工作人員桌 $count 位：status $status、full $full、max $max，名單 $rows 列、全部的人都在', (c) => {
    const t = tablesOf(stateOf(seatEmployees(1, STAFF_TABLE_ID, c.count))).get(STAFF_TABLE_ID);
    expect(t).toBeDefined();
    expect(t?.isStaff).toBe(true);
    expect(t?.count).toBe(c.count);
    expect(t?.status).toBe(c.status);
    expect(t?.full).toBe(c.full);
    expect(t?.max).toBe(c.max);
    expect(t?.roster.map((p) => p.id).sort((a, b) => a - b)).toEqual(ids(1, c.count));
    expect(rosterRows(t?.count ?? -1)).toBe(c.rows);
  });
});
