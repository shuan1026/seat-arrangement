// 發布頁的找座位：docs/spec/permissions.md PRM-R30（比對已入座（場上的桌）的人與工作人員的顯示名稱，包含關鍵字就符合；去掉前後空白、
// 英文不分大小寫；不比對分機、部門、組別與單位／頭銜；關鍵字空白時沒有結果；未入座的人不在資料裡）、PRM-R31（「{顯示名稱}：{桌號} 桌」，
// 工作人員是「{顯示名稱}：工作人員」；依 A1～A15、B1～B15 的順序，同一桌依名單順序；工作人員排在最後，依參與人員的預設排序；
// 工作人員沒有桌次，不標示）、PRM-R32（結果中顯示名稱完全相同時加「（{部門}）」，桌次上的人與工作人員一起算；外部貴賓寫「（貴賓）」；
// 沒有重複的不加）、PRM-R33（找不到「{關鍵字}」。）、第 4.3 節文案；PRM-AC27～AC31、PRM-AC53、PRM-AC54；
// 待確認 PRM-Q01（已報名但未入座的人搜尋自己：目前假設和找不到一樣）。
// docs/architecture.md 第 11.5 節：發布頁的資料是 PublishedSeating（tables：每桌 id、position、noteName、departmentLabel、
// people[{ displayName, group, affiliation, masked }]，group 是部門，外部貴賓是「貴賓」；staff：工作人員的 { displayName, group }），
// 搜尋、同名區分與桌次標示都在前端用這份資料計算。
// 桌號（D-019）：資料用位置編號（1 = B1、2 = A1、3 = B4、7 = B2、16 = B15、17 = A3、30 = A13）；工作人員桌在 AppState 裡的 id 是 0。
// D-027：每一桌有 position（所在位置 1–30），桌號照所在的位置；這裡沒有特別寫的桌 position = id。
// 發布頁的資料只有場上的桌，暫存的桌與桌上的人、「未放桌」的位置都不在裡面（PRM-R24、PRM-R30、PRM-AC45）。
// D-030（PRM-R37、PRM-R26、PRM-R27、PRM-R30、PRM-R32；PRM-AC49～AC51）：參與人員勾了「發布頁只顯示「貴賓」」（hideOnSeats），
// 或是所屬員工勾了的眷屬，名單上的位置不變、顯示名稱是「貴賓」；伺服器的資料不含他的姓名與部門；搜尋略過他（真實姓名與「貴賓」都找不到），
// 也不參與同名區分。桌次的備註名稱與部門標示照原本的規則，不因勾選改變。
// docs/architecture.md 第 11.5 節：PublishedPerson 是 { displayName, group, affiliation, masked }；masked 的人 displayName「貴賓」、
// group 與 affiliation 空字串。
// D-031（permissions.md v1.6 PRM-R24、PRM-R27、PRM-R30～R32；PRM-AC29、AC53、AC54）：發布頁不畫工作人員桌，伺服器的資料也沒有工作人員桌；
// 工作人員另外放在 staff（只有顯示名稱與員工名單上的部門，沒有 masked），只用在搜尋：結果是「{顯示名稱}：工作人員」，排在所有桌次的結果之後，
// 依參與人員的預設排序（SEAT-R34），沒有桌次（tableId 是 null，座位圖不標示）。勾了「發布頁只顯示「貴賓」」的工作人員不在 staff 裡，搜尋不到。
// 工作人員的眷屬照常坐自己的桌次、照常顯示與搜尋得到。原本「tables 裡有工作人員桌（position null）、結果是「{顯示名稱}：工作人員桌」、
// 結果帶著工作人員桌」的斷言依新規格改寫，不是放寬。
// D-033（permissions.md v1.8 PRM-R27、PRM-R30、PRM-R32、PRM-R37、PRM-R38；PRM-AC26、AC49、AC59～AC61）：people 的每一位多一個 affiliation，
// 用在滑過展開卡片的 Tooltip 與桌次名單第二行：員工是員工名單上的部門，眷屬是所屬員工的部門，外部貴賓是「{單位} {頭銜}」
// （只填其中一個時只有那一個，都沒有填時「貴賓」），只顯示「貴賓」的人是空字串。group、搜尋與同名區分不變，staff 沒有 affiliation。
// 原本 people 只有 { displayName, group, masked } 的斷言依新規格加上 affiliation，不是放寬。
//
// 假設的介面（src/domain/published-seating.ts，純函式）：
//   export function toPublishedTables(state: AppState): PublishedTable[];
//     src/contracts/permissions.ts 的 PublishedTable：{ id, position: number, noteName, departmentLabel,
//     people[{ displayName, group, affiliation, masked }] }；
//     只回傳場上的桌，依位置編號（工作人員桌與暫存的桌都不回傳），名單依桌內順序。
//   export function toPublishedStaff(state: AppState): PublishedStaff[];
//     PublishedStaff：{ displayName, group }；工作人員依參與人員的預設排序（sortParticipants），group 是員工名單上的部門；
//     hideOnSeats 為 true 的工作人員不在裡面。
//   export function searchPublishedSeats(
//     tables: readonly { id: number; position: number;
//       people: readonly { displayName: string; group: string; affiliation: string; masked: boolean }[] }[],
//     staff: readonly { displayName: string; group: string }[],
//     keyword: string,
//   ): { tableId: number | null; text: string }[];
//     依 PRM-R30～R32 回傳每一位符合的人（text 是票券的文字，桌號照 position），順序同 PRM-R31；工作人員照 staff 的順序排在最後，
//     tableId 是 null；關鍵字空白時回空陣列；masked 的人略過。
//   export function seatNotFoundMessage(keyword: string): string;   // 「找不到「{關鍵字}」。」
import { describe, expect, it } from 'vitest';
import type { AppState } from '@/contracts/entities';
import { searchPublishedSeats, seatNotFoundMessage, toPublishedStaff, toPublishedTables } from '@/domain/published-seating';
import {
  allTables,
  asDependent,
  asEmployee,
  asGuest,
  employee,
  normalTable,
  stagedTable,
  updateTable,
  withoutPositions,
} from '../../helpers/seating-fixtures';

/** affiliation：部門或單位／頭銜（D-033） */
type Person = { displayName: string; group: string; affiliation: string; masked: boolean };
type Table = { id: number; position: number; noteName: string | null; departmentLabel: string; people: Person[] };
/** 發布頁的一位工作人員（D-031：只有顯示名稱與部門） */
type Staff = { displayName: string; group: string };

/** 工作人員桌在 AppState 裡的 id（參與人員的 tableId）；發布頁的資料沒有這一桌（D-031） */
const STAFF = 0;
const B1 = 1;
const A1 = 2;
const B4 = 3;
const B2 = 7;
const B15 = 16;
const A3 = 17;
const A13 = 30;

/** affiliation 預設和 group 相同：員工與眷屬是部門，外部貴賓是沒有填單位／頭銜時的「貴賓」（PRM-R38） */
const person = (displayName: string, group: string, affiliation: string = group): Person => ({ displayName, group, affiliation, masked: false });
/** 只顯示「貴賓」的人在發布頁資料裡的樣子（PRM-R37、docs/architecture.md 第 11.5 節） */
const MASKED: Person = { displayName: '貴賓', group: '', affiliation: '', masked: true };
/** 一位工作人員在發布頁資料裡的樣子（D-031） */
const staffer = (displayName: string, group: string): Staff => ({ displayName, group });
/** 部門標示由伺服器算好（domain/display.ts），搜尋不用它；這裡給一個合理的值。position 預設和 id 相同 */
const table = (id: number, people: Person[], noteName: string | null = null, position: number = id): Table => ({
  id,
  position,
  noteName,
  departmentLabel: [...new Set(people.map((p) => p.group))].join('＋') || '空桌',
  people,
});

/** 場上的 30 桌（D-031：沒有工作人員桌），沒給的桌是空桌 */
function seating(given: Table[]): Table[] {
  const byId = new Map(given.map((t) => [t.id, t]));
  return Array.from({ length: 30 }, (_, i) => byId.get(i + 1) ?? table(i + 1, []));
}

/** 搜尋結果的票券文字；staff 預設沒有工作人員 */
const texts = (tables: Table[], keyword: string, staff: Staff[] = []) => searchPublishedSeats(tables, staff, keyword).map((r) => r.text);

/** 驗收條件的資料：B4 桌依序是王小明（研發一部）、王小明_眷屬、林董（外部貴賓）；B2 桌備註名稱「主桌」；陳大華（總務部）是工作人員 */
const SAMPLE = seating([
  table(B4, [person('王小明', '研發一部'), person('王小明_眷屬', '研發一部'), person('林董', '貴賓')]),
  table(B2, [person('李美華', '業務部')], '主桌'),
]);
const SAMPLE_STAFF: Staff[] = [staffer('陳大華', '總務部')];
const searchSample = (keyword: string) => searchPublishedSeats(SAMPLE, SAMPLE_STAFF, keyword);
const sampleTexts = (keyword: string) => texts(SAMPLE, keyword, SAMPLE_STAFF);

describe('找到（PRM-R30、PRM-R31、PRM-AC28）', () => {
  it('搜尋「王小明」→「王小明：B4 桌」「王小明_眷屬：B4 桌」，依名單順序', () => {
    expect(sampleTexts('王小明')).toEqual(['王小明：B4 桌', '王小明_眷屬：B4 桌']);
  });

  it('每一個結果帶著所在的桌次（用來標示桌次）', () => {
    expect(searchSample('王小明').map((r) => r.tableId)).toEqual([B4, B4]);
  });

  it('包含關鍵字就符合：「小明」也找得到兩位', () => {
    expect(sampleTexts('小明')).toEqual(['王小明：B4 桌', '王小明_眷屬：B4 桌']);
  });

  it('關鍵字去掉前後空白（含全形空白）', () => {
    expect(sampleTexts('  林董 ')).toEqual(['林董：B4 桌']);
    expect(sampleTexts('　林董　')).toEqual(['林董：B4 桌']);
  });

  it('英文不分大小寫', () => {
    const tables = seating([table(A1, [person('David Lin', '貴賓')])]);
    expect(texts(tables, 'david')).toEqual(['David Lin：A1 桌']);
    expect(texts(tables, ' LIN ')).toEqual(['David Lin：A1 桌']);
  });
});

describe('工作人員（PRM-R30、PRM-R31、PRM-AC29、D-031）', () => {
  it('搜尋「陳大華」→ 一張「陳大華：工作人員」；沒有桌次（tableId 是 null），結果只有工作人員時沒有要標示的桌', () => {
    const results = searchSample('陳大華');
    expect(results).toEqual([{ tableId: null, text: '陳大華：工作人員' }]);
    expect(results.filter((r) => r.tableId !== null), '沒有任何結果帶著桌次').toEqual([]);
  });

  it('結果的文字不再是「工作人員桌」', () => {
    for (const t of sampleTexts('陳大華')) expect(t).not.toContain('工作人員桌');
  });

  it('和桌次上的人一樣：包含關鍵字就符合、去掉前後空白（含全形空白）、英文不分大小寫', () => {
    const staff = [staffer('陳大華', '總務部'), staffer('Amy Chen', '總務部')];
    expect(texts(seating([]), '大華', staff)).toEqual(['陳大華：工作人員']);
    expect(texts(seating([]), '  陳大華　', staff)).toEqual(['陳大華：工作人員']);
    expect(texts(seating([]), 'amy', staff)).toEqual(['Amy Chen：工作人員']);
    expect(texts(seating([]), ' CHEN ', staff)).toEqual(['Amy Chen：工作人員']);
  });

  it('不比對工作人員的部門，也不比對「工作人員」「工作人員桌」這幾個字（只比對顯示名稱，PRM-R30）', () => {
    expect(searchSample('總務部')).toEqual([]);
    expect(searchSample('工作人員')).toEqual([]);
    expect(searchSample('工作人員桌')).toEqual([]);
  });

  it('staff 是空的 → 只找桌次上的人', () => {
    expect(texts(SAMPLE, '陳大華', [])).toEqual([]);
    expect(texts(SAMPLE, '王小明', [])).toEqual(['王小明：B4 桌', '王小明_眷屬：B4 桌']);
  });
});

describe('結果的順序：A1～A15、B1～B15，同一桌依名單順序；工作人員排在最後（PRM-R31、D-031）', () => {
  it('B15、A13、B1、A1 各有一位「王」，另有工作人員王工作 → A1、A13、B1、B15，最後是工作人員', () => {
    const tables = seating([
      table(B15, [person('王五', '業務部')]),
      table(A13, [person('王三', '研發一部')]),
      table(B1, [person('王四', '研發二部'), person('王四_眷屬', '研發二部')]),
      table(A1, [person('王一', '研發一部'), person('林二', '研發一部'), person('王二', '研發一部')]),
    ]);
    expect(texts(tables, '王', [staffer('王工作', '總務部')])).toEqual([
      '王一：A1 桌',
      '王二：A1 桌',
      '王三：A13 桌',
      '王四：B1 桌',
      '王四_眷屬：B1 桌',
      '王五：B15 桌',
      '王工作：工作人員',
    ]);
  });

  it('工作人員照 staff 的順序（伺服器已依參與人員的預設排序排好，SEAT-R34），不依姓名或部門重排', () => {
    const staff = [staffer('王乙', '總務部'), staffer('王丙', '研發一部'), staffer('王甲', '總務部')];
    expect(texts(seating([]), '王', staff)).toEqual(['王乙：工作人員', '王丙：工作人員', '王甲：工作人員']);
  });

  it('桌次的結果只在最後一桌（B15）也一樣：工作人員在它後面', () => {
    const tables = seating([table(B15, [person('林十五', '業務部')])]);
    expect(searchPublishedSeats(tables, [staffer('林工作', '總務部')], '林')).toEqual([
      { tableId: B15, text: '林十五：B15 桌' },
      { tableId: null, text: '林工作：工作人員' },
    ]);
  });
});

describe('同名（PRM-R32、PRM-AC30）', () => {
  it('研發一部的王小明在 B4、業務部的王小明在 A3 → 都加部門；A3 在 B4 前面（A 區在 B 區前面）', () => {
    const tables = seating([table(B4, [person('王小明', '研發一部')]), table(A3, [person('王小明', '業務部')])]);
    expect(searchPublishedSeats(tables, [], '王小明')).toEqual([
      { tableId: A3, text: '王小明（業務部）：A3 桌' },
      { tableId: B4, text: '王小明（研發一部）：B4 桌' },
    ]);
  });

  it('外部貴賓同名寫「（貴賓）」：「貴賓席」兩位在 B1、A1 →「貴賓席（貴賓）：A1 桌」「貴賓席（貴賓）：B1 桌」', () => {
    const tables = seating([table(B1, [person('貴賓席', '貴賓')]), table(A1, [person('貴賓席', '貴賓')])]);
    expect(texts(tables, '貴賓席')).toEqual(['貴賓席（貴賓）：A1 桌', '貴賓席（貴賓）：B1 桌']);
  });

  it('同名的外部貴賓有填單位／頭銜也仍寫「（貴賓）」，不寫單位／頭銜（PRM-R32、PRM-R38、D-033）', () => {
    const tables = seating([
      table(B1, [person('林董', '貴賓', '○○科技 董事長')]),
      table(A1, [person('林董', '貴賓', '範例顧問公司')]),
    ]);
    expect(texts(tables, '林董')).toEqual(['林董（貴賓）：A1 桌', '林董（貴賓）：B1 桌']);
  });

  it('只有顯示名稱完全相同的才加部門：「王」找到兩位王小明與一位王大華 → 王大華不加', () => {
    const tables = seating([
      table(B4, [person('王小明', '研發一部')]),
      table(A3, [person('王小明', '業務部'), person('王大華', '業務部')]),
    ]);
    expect(texts(tables, '王')).toEqual(['王小明（業務部）：A3 桌', '王大華：A3 桌', '王小明（研發一部）：B4 桌']);
  });

  it('「王小明」與「王小明_眷屬」不是同名，都不加部門', () => {
    expect(sampleTexts('王小明')).toEqual(['王小明：B4 桌', '王小明_眷屬：B4 桌']);
  });

  it('顯示名稱只是包含另一位的名字（「王小明」與「王小明明」）不算同名，都不加部門', () => {
    const tables = seating([table(B4, [person('王小明', '研發一部')]), table(A3, [person('王小明明', '業務部')])]);
    expect(texts(tables, '王小明')).toEqual(['王小明明：A3 桌', '王小明：B4 桌']);
  });

  it('同名的兩位眷屬用所屬員工的部門區分', () => {
    const tables = seating([
      table(B4, [person('王小明_眷屬', '研發一部')]),
      table(A1, [person('王小明_眷屬', '業務部')]),
    ]);
    expect(texts(tables, '眷屬')).toEqual(['王小明_眷屬（業務部）：A1 桌', '王小明_眷屬（研發一部）：B4 桌']);
  });
});

describe('同名也跨工作人員（PRM-R32、PRM-AC53、D-031）', () => {
  it('研發一部的王小明在 B4、總務部的王小明是工作人員 →「王小明（研發一部）：B4 桌」「王小明（總務部）：工作人員」；只有 B4 有桌次', () => {
    const tables = seating([table(B4, [person('王小明', '研發一部')])]);
    expect(searchPublishedSeats(tables, [staffer('王小明', '總務部')], '王小明')).toEqual([
      { tableId: B4, text: '王小明（研發一部）：B4 桌' },
      { tableId: null, text: '王小明（總務部）：工作人員' },
    ]);
  });

  it('兩位工作人員同名：都加部門，照 staff 的順序', () => {
    const staff = [staffer('王小明', '總務部'), staffer('王小明', '研發二部')];
    expect(texts(seating([]), '王小明', staff)).toEqual(['王小明（總務部）：工作人員', '王小明（研發二部）：工作人員']);
  });

  it('工作人員陳大華與他的眷屬陳大華_眷屬（A3）不是同名，都不加部門；眷屬在前、工作人員在後', () => {
    const tables = seating([table(A3, [person('陳大華_眷屬', '總務部')])]);
    expect(searchPublishedSeats(tables, [staffer('陳大華', '總務部')], '陳大華')).toEqual([
      { tableId: A3, text: '陳大華_眷屬：A3 桌' },
      { tableId: null, text: '陳大華：工作人員' },
    ]);
  });

  it('工作人員的名字沒有和結果中的其他人重複 → 不加部門', () => {
    const tables = seating([table(B4, [person('王小明', '研發一部')])]);
    expect(texts(tables, '王', [staffer('王大同', '總務部')])).toEqual(['王小明：B4 桌', '王大同：工作人員']);
  });
});

describe('不比對顯示名稱以外的內容（PRM-R30）', () => {
  it('部門「研發一部」不是任何人的顯示名稱 → 沒有結果', () => {
    expect(sampleTexts('研發一部')).toEqual([]);
  });

  it('「貴賓」只比對顯示名稱：林董的 group 是貴賓，但顯示名稱不含「貴賓」，不會找到他', () => {
    const tables = seating([table(B4, [person('林董', '貴賓')]), table(A1, [person('貴賓席', '貴賓')])]);
    expect(texts(tables, '貴賓')).toEqual(['貴賓席：A1 桌']);
  });

  it('外部貴賓的單位／頭銜「○○科技 董事長」不比對：整段、單位、頭銜都沒有結果；用姓名照常找得到（PRM-AC61、D-033）', () => {
    const tables = seating([table(B4, [person('王小明', '研發一部'), person('林董', '貴賓', '○○科技 董事長')])]);
    for (const keyword of ['○○科技 董事長', '○○科技', '科技', '董事長']) expect(texts(tables, keyword), keyword).toEqual([]);
    expect(seatNotFoundMessage('○○科技')).toBe('找不到「○○科技」。');
    expect(texts(tables, '林董')).toEqual(['林董：B4 桌']);
  });

  it('備註名稱「主桌」不比對 → 沒有結果', () => {
    expect(sampleTexts('主桌')).toEqual([]);
  });

  it('桌號「B4」不比對 → 沒有結果', () => {
    expect(sampleTexts('B4')).toEqual([]);
  });
});

describe('關鍵字空白（PRM-R30）', () => {
  it.each(['', '   ', '　'])('「%s」→ 沒有結果、不標示（有工作人員時也一樣）', (keyword) => {
    expect(searchSample(keyword)).toEqual([]);
  });
});

describe('找不到（PRM-R33、PRM-AC31、PRM-AC27、PRM-Q01）', () => {
  it('搜尋「xyz」→ 沒有結果；提示「找不到「xyz」。」', () => {
    expect(searchSample('xyz')).toEqual([]);
    expect(seatNotFoundMessage('xyz')).toBe('找不到「xyz」。');
  });

  it('分機「1234」不在發布頁的資料裡 → 找不到', () => {
    expect(searchSample('1234')).toEqual([]);
    expect(seatNotFoundMessage('1234')).toBe('找不到「1234」。');
  });

  it('PRM-Q01 目前假設：陳大文已報名但未入座，不在發布頁的資料裡 → 和找不到一樣', () => {
    expect(searchSample('陳大文')).toEqual([]);
    expect(seatNotFoundMessage('陳大文')).toBe('找不到「陳大文」。');
  });

  it('沒有任何人入座、也沒有工作人員 → 搜尋任何姓名都是找不到', () => {
    expect(searchPublishedSeats(seating([]), [], '王')).toEqual([]);
  });
});

describe('D-027 桌號照所在的位置（SEAT-R04、PRM-R31）', () => {
  it('B4 那一桌（id 3）搬到 B2 的位置（7）：「王小明：B2 桌」', () => {
    const tables = [table(3, [person('王小明', '研發一部')], null, 7)];
    expect(searchPublishedSeats(tables, [], '王小明')).toEqual([{ tableId: 3, text: '王小明：B2 桌' }]);
  });

  it('新增的桌（id 31）在 A3：「陳大文：A3 桌」；結果帶著桌子的 id', () => {
    const tables = [table(31, [person('陳大文', '業務部')], null, A3)];
    expect(searchPublishedSeats(tables, [], '陳大文')).toEqual([{ tableId: 31, text: '陳大文：A3 桌' }]);
  });

  it('結果依所在位置的清單順序（A1～A15、B1～B15），不是依桌子的 id', () => {
    // id 1 的桌在 A13（30）、id 30 的桌在 B1（1）
    const tables = [table(1, [person('王甲', '業務部')], null, A13), table(30, [person('王乙', '業務部')], null, B1)];
    expect(texts(tables, '王')).toEqual(['王甲：A13 桌', '王乙：B1 桌']);
  });
});

describe('toPublishedTables：伺服器給發布頁的資料（PRM-R24、PRM-R27、PRM-R30、PRM-AC45、D-027、D-031）', () => {
  /**
   * 王小明（研發一部）坐 B4（id 3）；陳大文（業務部）坐暫存區的一桌（id 31）；B8（位置 9）是「未放桌」；
   * 林董（外部貴賓）坐 B2（id 7，「主桌」）；李美華是工作人員
   */
  function state(): AppState {
    const tables = [...withoutPositions(allTables({ 7: '主桌' }), [9]), stagedTable(31, '2026-11-01T08:00:00.000Z', { noteName: '暫放' })];
    return {
      employees: [
        employee(1, { name: '王小明', department: '研發一部', extension: '1234' }),
        employee(2, { name: '陳大文', department: '業務部' }),
        employee(3, { name: '李美華', department: '總務部' }),
      ],
      participants: [
        asEmployee(1, { tableId: 3, seatOrder: 0, vegetarian: true }),
        asDependent(11, 1, { tableId: 3, seatOrder: 1 }),
        asEmployee(2, { tableId: 31, seatOrder: 0 }),
        asGuest(21, { guestName: '林董', tableId: 7, seatOrder: 0 }),
        asEmployee(3, { tableId: 0, seatOrder: 0 }),
      ],
      tables,
    };
  }

  it('只有場上的桌（29 張）：沒有工作人員桌（D-031）、暫存的桌，也沒有 B8（PRM-AC45）', () => {
    const out = toPublishedTables(state());
    expect(out).toHaveLength(29);
    expect(out.map((t) => t.id), '沒有工作人員桌').not.toContain(STAFF);
    expect(out.map((t) => t.id)).not.toContain(31);
    expect(out.map((t) => t.position)).not.toContain(9);
  });

  it('每一桌的 position 是所在位置（1–30 的整數，沒有 null），依位置編號排列（D-031）', () => {
    const out = toPublishedTables(state());
    const positions = out.map((t) => t.position);
    for (const p of positions) {
      expect(Number.isInteger(p), `position ${String(p)}`).toBe(true);
      expect(p).toBeGreaterThanOrEqual(1);
      expect(p).toBeLessThanOrEqual(30);
    }
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(out.find((t) => t.id === 3)).toEqual({
      id: 3,
      position: 3,
      noteName: null,
      departmentLabel: '研發一部',
      people: [
        { displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false },
        { displayName: '王小明_眷屬', group: '研發一部', affiliation: '研發一部', masked: false },
      ],
    });
    expect(out.find((t) => t.id === 7)).toMatchObject({
      position: 7,
      noteName: '主桌',
      people: [{ displayName: '林董', group: '貴賓', affiliation: '貴賓' }],
    });
  });

  it('工作人員李美華不在任何一桌的名單裡（D-031：工作人員只在 toPublishedStaff）', () => {
    const out = toPublishedTables(state());
    expect(JSON.stringify(out)).not.toContain('李美華');
    expect(JSON.stringify(out)).not.toContain('總務部');
    expect(toPublishedStaff(state())).toEqual([{ displayName: '李美華', group: '總務部' }]);
  });

  it('暫存的桌上的人不在資料裡：搜尋「陳大文」找不到（PRM-R30、PRM-AC45）', () => {
    const s = state();
    const out = toPublishedTables(s);
    expect(JSON.stringify(out)).not.toContain('陳大文');
    expect(JSON.stringify(out)).not.toContain('暫放');
    expect(JSON.stringify(toPublishedStaff(s))).not.toContain('陳大文');
    expect(searchPublishedSeats(out, toPublishedStaff(s), '陳大文')).toEqual([]);
  });

  it('搬到別的位置的桌：position 是新的位置，搜尋結果用新位置的桌號', () => {
    // id 3 的桌（王小明）搬到 B8（9）
    const s = state();
    s.tables = updateTable(s.tables, 3, { position: 9 });
    const out = toPublishedTables(s);
    expect(out.find((t) => t.id === 3)?.position).toBe(9);
    expect(texts(out, '王小明')).toEqual(['王小明：B8 桌', '王小明_眷屬：B8 桌']);
  });

  it('新增的桌放在位置上：照常出現', () => {
    const s = state();
    s.tables = [...s.tables, normalTable(32, { position: 9, noteName: '新桌' })];
    const out = toPublishedTables(s);
    expect(out.find((t) => t.id === 32)).toMatchObject({ position: 9, noteName: '新桌', departmentLabel: '空桌', people: [] });
  });

  it('不含分機、素食、兒童椅、備註等欄位（PRM-R27）', () => {
    const out = toPublishedTables(state());
    expect(JSON.stringify(out)).not.toContain('1234');
    for (const t of out) {
      expect(Object.keys(t).sort()).toEqual(['departmentLabel', 'id', 'noteName', 'people', 'position']);
      // affiliation 是 D-033 加的（部門或單位／頭銜）
      for (const p of t.people) expect(Object.keys(p).sort()).toEqual(['affiliation', 'displayName', 'group', 'masked']);
    }
  });
});

describe('toPublishedTables：部門或單位／頭銜 affiliation（PRM-R38、PRM-R27、PRM-AC26、PRM-AC59、D-033）', () => {
  /**
   * 王小明（研發一部、前端組、分機 1234）坐 B4，他的眷屬（稱謂「配偶」）坐 A3；B4 另有外部貴賓林董（單位「○○科技」、頭銜「董事長」）；
   * 李美華（總務部）是工作人員。guest 是另外坐在 B1 的外部貴賓「貴賓席」的單位與頭銜。
   */
  function affiliationState(guest: { organization?: string; title?: string } = {}): AppState {
    return {
      employees: [
        employee(1, { name: '王小明', department: '研發一部', team: '前端組', extension: '1234' }),
        employee(2, { name: '李美華', department: '總務部' }),
      ],
      participants: [
        asEmployee(1, { tableId: B4, seatOrder: 0 }),
        asDependent(11, 1, { relation: '配偶', tableId: A3, seatOrder: 0 }),
        asGuest(21, { guestName: '林董', organization: '○○科技', title: '董事長', tableId: B4, seatOrder: 1 }),
        asGuest(22, { guestName: '貴賓席', ...guest, tableId: B1, seatOrder: 0 }),
        asEmployee(2, { tableId: STAFF, seatOrder: 0 }),
      ],
      tables: allTables(),
    };
  }
  const peopleAt = (s: AppState, id: number) => toPublishedTables(s).find((t) => t.id === id)?.people;

  it('員工是員工名單上的部門，不含組別與分機；外部貴賓是「{單位} {頭銜}」，group 仍是「貴賓」', () => {
    expect(peopleAt(affiliationState(), B4)).toEqual([
      { displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false },
      { displayName: '林董', group: '貴賓', affiliation: '○○科技 董事長', masked: false },
    ]);
    const text = JSON.stringify(toPublishedTables(affiliationState()));
    for (const hidden of ['前端組', '1234', '配偶']) expect(text, hidden).not.toContain(hidden);
  });

  it('眷屬是所屬員工的部門，和所屬員工不同桌也一樣', () => {
    expect(peopleAt(affiliationState(), A3)).toEqual([{ displayName: '王小明_眷屬', group: '研發一部', affiliation: '研發一部', masked: false }]);
  });

  it('員工名單改了部門：員工與眷屬的 affiliation 都跟著變', () => {
    const s = affiliationState();
    s.employees = s.employees.map((e) => (e.id === 1 ? { ...e, department: '業務部' } : e));
    expect(peopleAt(s, B4)?.[0]?.affiliation).toBe('業務部');
    expect(peopleAt(s, A3)?.[0]?.affiliation).toBe('業務部');
  });

  it.each<[string, { organization?: string; title?: string }, string]>([
    ['單位與頭銜都有填', { organization: '範例顧問公司', title: '協理' }, '範例顧問公司 協理'],
    ['只填單位', { organization: '範例顧問公司' }, '範例顧問公司'],
    ['只填頭銜', { title: '協理' }, '協理'],
    ['都沒有填', {}, '貴賓'],
  ])('外部貴賓%s → affiliation 前後沒有多餘的空白，都沒有填時是「貴賓」；group 不變', (_label, guest, affiliation) => {
    expect(peopleAt(affiliationState(guest), B1)).toEqual([{ displayName: '貴賓席', group: '貴賓', affiliation, masked: false }]);
  });

  it('桌次的部門標示不受單位／頭銜影響：B4 仍是「研發一部＋貴賓」；工作人員（staff）沒有 affiliation', () => {
    const s = affiliationState({ organization: '範例顧問公司' });
    const out = toPublishedTables(s);
    expect(out.find((t) => t.id === B4)?.departmentLabel).toBe('研發一部＋貴賓');
    expect(out.find((t) => t.id === B1)?.departmentLabel).toBe('貴賓');
    expect(toPublishedStaff(s)).toEqual([{ displayName: '李美華', group: '總務部' }]);
  });

  it('用伺服器的資料搜尋：單位、頭銜、部門都找不到；「貴賓」只找到姓名含「貴賓」的貴賓席，不會找到其他外部貴賓（PRM-R30、PRM-AC61）', () => {
    const s = affiliationState({ organization: '範例顧問公司' });
    const search = (keyword: string) => searchPublishedSeats(toPublishedTables(s), toPublishedStaff(s), keyword);
    for (const keyword of ['○○科技', '董事長', '範例顧問公司', '研發一部', '總務部']) expect(search(keyword), keyword).toEqual([]);
    expect(search('貴賓')).toEqual([{ tableId: B1, text: '貴賓席：B1 桌' }]);
    expect(search('林董')).toEqual([{ tableId: B4, text: '林董：B4 桌' }]);
  });
});

describe('toPublishedStaff：工作人員只用在搜尋（PRM-R24、PRM-R27、PRM-R31、D-031）', () => {
  /**
   * 員工名單順序（sortOrder）：研發一部的王研（1）、總務部的陳大華（2，組別「庶務組」）、總務部的李美華（3，組別「庶務組」、分機 5678）、
   * 研發一部的林研（4）、業務部的張業（5）。工作人員是李美華、陳大華、林研（參與人員的順序與 seatOrder 故意和預設排序相反）；
   * 王研坐 B4；張業已報名但未入座；陳大華_眷屬坐 A3。
   */
  function staffState(): AppState {
    return {
      employees: [
        employee(1, { name: '王研', department: '研發一部', sortOrder: 1 }),
        employee(2, { name: '陳大華', department: '總務部', team: '庶務組', sortOrder: 2 }),
        employee(3, { name: '李美華', department: '總務部', team: '庶務組', extension: '5678', sortOrder: 3 }),
        employee(4, { name: '林研', department: '研發一部', sortOrder: 4 }),
        employee(5, { name: '張業', department: '業務部', sortOrder: 5 }),
      ],
      participants: [
        asEmployee(3, { tableId: STAFF, seatOrder: 0 }),
        asEmployee(2, { tableId: STAFF, seatOrder: 1 }),
        asEmployee(4, { tableId: STAFF, seatOrder: 2 }),
        asEmployee(1, { tableId: B4, seatOrder: 0 }),
        asEmployee(5),
        asDependent(12, 2, { tableId: A3, seatOrder: 0 }),
      ],
      tables: allTables(),
    };
  }

  it('只有工作人員，依參與人員的預設排序（員工名單上部門先出現的順序、組別、員工順序；SEAT-R34）：林研、陳大華、李美華', () => {
    expect(toPublishedStaff(staffState())).toEqual([
      { displayName: '林研', group: '研發一部' },
      { displayName: '陳大華', group: '總務部' },
      { displayName: '李美華', group: '總務部' },
    ]);
  });

  it('每一位只有 displayName 與 group（沒有 masked、id、分機、組別；PRM-R27）', () => {
    const out = toPublishedStaff(staffState());
    for (const s of out) expect(Object.keys(s).sort()).toEqual(['displayName', 'group']);
    expect(JSON.stringify(out)).not.toContain('5678');
    expect(JSON.stringify(out)).not.toContain('庶務組');
  });

  it('坐在桌次上的人、未入座的人、工作人員的眷屬都不在 staff 裡；工作人員也不在任何一桌的名單裡', () => {
    const s = staffState();
    const names = toPublishedStaff(s).map((x) => x.displayName);
    for (const n of ['王研', '張業', '陳大華_眷屬']) expect(names, n).not.toContain(n);
    const seated = toPublishedTables(s).flatMap((t) => t.people.map((p) => p.displayName));
    for (const n of ['林研', '陳大華', '李美華']) expect(seated, n).not.toContain(n);
  });

  it('工作人員的眷屬照常坐自己的桌次：A3 的名單是「陳大華_眷屬」，group 是所屬員工的部門', () => {
    const a3 = toPublishedTables(staffState()).find((t) => t.id === A3);
    expect(a3?.people).toEqual([{ displayName: '陳大華_眷屬', group: '總務部', affiliation: '總務部', masked: false }]);
  });

  it('搜尋「研」→ 先是 B4 的王研，最後是工作人員林研', () => {
    const s = staffState();
    expect(searchPublishedSeats(toPublishedTables(s), toPublishedStaff(s), '研')).toEqual([
      { tableId: B4, text: '王研：B4 桌' },
      { tableId: null, text: '林研：工作人員' },
    ]);
  });

  it('沒有工作人員 → 空陣列', () => {
    const s = staffState();
    s.participants = s.participants.filter((p) => p.tableId !== STAFF);
    expect(toPublishedStaff(s)).toEqual([]);
  });
});

describe('PRM-AC53：工作人員和他的眷屬、同名的人一起搜尋（PRM-R30～R32、D-031）', () => {
  /** 陳大華（總務部）是工作人員，陳大華_眷屬在 A3；研發一部的王小明在 B4；總務部的王小明是工作人員 */
  function ac53(): AppState {
    return {
      employees: [
        employee(1, { name: '陳大華', department: '總務部' }),
        employee(2, { name: '王小明', department: '研發一部' }),
        employee(3, { name: '王小明', department: '總務部' }),
      ],
      participants: [
        asEmployee(1, { tableId: STAFF, seatOrder: 0 }),
        asDependent(11, 1, { tableId: A3, seatOrder: 0 }),
        asEmployee(2, { tableId: B4, seatOrder: 0 }),
        asEmployee(3, { tableId: STAFF, seatOrder: 1 }),
      ],
      tables: allTables(),
    };
  }
  const search = (keyword: string) => {
    const s = ac53();
    return searchPublishedSeats(toPublishedTables(s), toPublishedStaff(s), keyword);
  };

  it('搜尋「陳大華」→ 依序「陳大華_眷屬：A3 桌」「陳大華：工作人員」；只有 A3 有桌次（第一個結果的桌次是 A3）', () => {
    expect(search('陳大華')).toEqual([
      { tableId: A3, text: '陳大華_眷屬：A3 桌' },
      { tableId: null, text: '陳大華：工作人員' },
    ]);
  });

  it('搜尋「王小明」→ 依序「王小明（研發一部）：B4 桌」「王小明（總務部）：工作人員」；只有 B4 有桌次', () => {
    expect(search('王小明')).toEqual([
      { tableId: B4, text: '王小明（研發一部）：B4 桌' },
      { tableId: null, text: '王小明（總務部）：工作人員' },
    ]);
  });
});

describe('PRM-AC54：勾了「發布頁只顯示「貴賓」」的工作人員不在發布頁的資料裡（PRM-R30、PRM-R37、D-031）', () => {
  /**
   * 陳大華（總務部）是工作人員，hideChen 時勾了；陳大華_眷屬（自己沒勾）坐 A3；李美華（總務部）也是工作人員、沒勾；
   * 王小明（研發一部）坐 B4。
   */
  function ac54(hideChen = true): AppState {
    return {
      employees: [
        employee(1, { name: '陳大華', department: '總務部' }),
        employee(2, { name: '李美華', department: '總務部' }),
        employee(3, { name: '王小明', department: '研發一部' }),
      ],
      participants: [
        asEmployee(1, { tableId: STAFF, seatOrder: 0, hideOnSeats: hideChen }),
        asDependent(11, 1, { tableId: A3, seatOrder: 0 }),
        asEmployee(2, { tableId: STAFF, seatOrder: 1 }),
        asEmployee(3, { tableId: B4, seatOrder: 0 }),
      ],
      tables: allTables(),
    };
  }
  const data = (hideChen = true) => {
    const s = ac54(hideChen);
    return { tables: toPublishedTables(s), staff: toPublishedStaff(s) };
  };

  it('staff 沒有陳大華，只有李美華；給發布頁的資料（tables 與 staff）都不含「陳大華」', () => {
    const { tables, staff } = data();
    expect(staff).toEqual([{ displayName: '李美華', group: '總務部' }]);
    expect(JSON.stringify({ tables, staff })).not.toContain('陳大華');
  });

  it('搜尋「陳大華」→ 找不到；搜尋「貴賓」→ 也找不到；沒勾的工作人員李美華照常找得到', () => {
    const { tables, staff } = data();
    expect(searchPublishedSeats(tables, staff, '陳大華')).toEqual([]);
    expect(seatNotFoundMessage('陳大華')).toBe('找不到「陳大華」。');
    expect(searchPublishedSeats(tables, staff, '貴賓')).toEqual([]);
    expect(seatNotFoundMessage('貴賓')).toBe('找不到「貴賓」。');
    expect(searchPublishedSeats(tables, staff, '李美華')).toEqual([{ tableId: null, text: '李美華：工作人員' }]);
  });

  it('所屬員工勾了，眷屬也只顯示「貴賓」（PRM-R37）：A3 的名單是「貴賓」，搜尋「眷屬」找不到', () => {
    const { tables, staff } = data();
    expect(tables.find((t) => t.id === A3)?.people).toEqual([MASKED]);
    expect(searchPublishedSeats(tables, staff, '眷屬')).toEqual([]);
  });

  it('沒勾時：陳大華在 staff 裡，搜尋「陳大華」得到「陳大華_眷屬：A3 桌」「陳大華：工作人員」', () => {
    const { tables, staff } = data(false);
    expect(staff).toEqual([
      { displayName: '陳大華', group: '總務部' },
      { displayName: '李美華', group: '總務部' },
    ]);
    expect(searchPublishedSeats(tables, staff, '陳大華')).toEqual([
      { tableId: A3, text: '陳大華_眷屬：A3 桌' },
      { tableId: null, text: '陳大華：工作人員' },
    ]);
  });
});

describe('toPublishedTables：只顯示「貴賓」（PRM-R37、PRM-R26、PRM-R27、PRM-R38、PRM-AC49、PRM-AC51、D-030、D-033）', () => {
  /**
   * PRM-AC49 的資料：B4 桌（id 3）依序是王小明（研發一部、分機 1234，勾了）、王小明_眷屬（自己沒勾）、
   * 林董（外部貴賓「測試科技 董事長」，勾了）、陳大文（業務部，沒勾）；B2 桌（id 7）備註名稱「供應商桌 1」，
   * 只有吳協理（外部貴賓，單位「範例供應商」、頭銜「業務經理」，勾了）（PRM-AC51）；
   * 李美華（總務部）是工作人員，勾了（D-031：不在發布頁的資料裡）；A3 桌（id 17）是業務部的另一位王小明（沒勾，PRM-AC50）。
   */
  function maskedState(over: { wang?: boolean; lin?: boolean; dependent?: boolean } = {}): AppState {
    return {
      employees: [
        employee(1, { name: '王小明', department: '研發一部', extension: '1234' }),
        employee(2, { name: '陳大文', department: '業務部' }),
        employee(3, { name: '李美華', department: '總務部' }),
        employee(4, { name: '王小明', department: '業務部' }),
      ],
      participants: [
        asEmployee(1, { tableId: 3, seatOrder: 0, hideOnSeats: over.wang ?? true }),
        asDependent(11, 1, { tableId: 3, seatOrder: 1, hideOnSeats: over.dependent ?? false }),
        asGuest(21, { guestName: '林董', organization: '測試科技 董事長', tableId: 3, seatOrder: 2, hideOnSeats: over.lin ?? true }),
        asEmployee(2, { tableId: 3, seatOrder: 3 }),
        asGuest(22, { guestName: '吳協理', organization: '範例供應商', title: '業務經理', tableId: 7, seatOrder: 0, hideOnSeats: true }),
        asEmployee(3, { tableId: STAFF, seatOrder: 0, hideOnSeats: true }),
        asEmployee(4, { tableId: A3, seatOrder: 0 }),
      ],
      tables: allTables({ 7: '供應商桌 1' }),
    };
  }

  const tableIn = (out: ReturnType<typeof toPublishedTables>, id: number) => {
    const t = out.find((x) => x.id === id);
    if (!t) throw new Error(`沒有 id ${id} 的桌`);
    return t;
  };

  it('PRM-AC49：B4 名單依序是「貴賓」「貴賓」「貴賓」「陳大文」，位置不變；眷屬自己沒勾，跟著所屬員工', () => {
    const b4 = tableIn(toPublishedTables(maskedState()), B4);
    expect(b4.people).toEqual([MASKED, MASKED, MASKED, { displayName: '陳大文', group: '業務部', affiliation: '業務部', masked: false }]);
  });

  it('PRM-AC49：部門標示照原本的規則算，不因勾選改變：「研發一部＋業務部＋貴賓」（和沒勾時相同）', () => {
    const masked = tableIn(toPublishedTables(maskedState()), B4);
    const plain = tableIn(toPublishedTables(maskedState({ wang: false, lin: false })), B4);
    expect(plain.departmentLabel).toBe('研發一部＋業務部＋貴賓');
    expect(masked.departmentLabel).toBe(plain.departmentLabel);
  });

  it('PRM-AC49、PRM-R27：資料裡沒有勾選者的姓名，也沒有他的部門與單位／頭銜（group 與 affiliation 是空字串，D-033）', () => {
    const out = toPublishedTables(maskedState());
    const b4 = tableIn(out, B4);
    // 依序是勾了的員工、跟著所屬員工的眷屬、勾了的外部貴賓
    for (const p of b4.people.slice(0, 3)) expect(p).toEqual({ displayName: '貴賓', group: '', affiliation: '', masked: true });
    const text = JSON.stringify(out.map((t) => t.people));
    for (const secret of ['林董', '吳協理', '李美華', '王小明_眷屬', '研發一部', '總務部', '1234', '測試科技', '董事長', '範例供應商', '業務經理']) {
      expect(text, secret).not.toContain(secret);
    }
    // 單位／頭銜在整份資料（含備註名稱、部門標示與 staff）裡都沒有
    const all = JSON.stringify({ tables: out, staff: toPublishedStaff(maskedState()) });
    for (const secret of ['測試科技', '董事長', '範例供應商', '業務經理']) expect(all, secret).not.toContain(secret);
    // 業務部的另一位王小明（A3，沒勾）照常出現
    expect(tableIn(out, A3).people).toEqual([{ displayName: '王小明', group: '業務部', affiliation: '業務部', masked: false }]);
  });

  it('PRM-AC51：B2 桌只有勾了的吳協理 → 備註名稱「供應商桌 1」照常，名單第 1 列是「貴賓」，部門標示仍是「貴賓」', () => {
    const b2 = tableIn(toPublishedTables(maskedState()), B2);
    expect(b2).toEqual({ id: B2, position: B2, noteName: '供應商桌 1', departmentLabel: '貴賓', people: [MASKED] });
  });

  it('工作人員勾了（D-031、PRM-AC54）：沒有工作人員桌，staff 也沒有他，資料裡沒有「李美華」', () => {
    const s = maskedState();
    const out = toPublishedTables(s);
    expect(out.map((t) => t.id)).not.toContain(STAFF);
    expect(toPublishedStaff(s)).toEqual([]);
    expect(JSON.stringify({ tables: out, staff: toPublishedStaff(s) })).not.toContain('李美華');
  });

  it('眷屬自己勾了、所屬員工沒勾：只有眷屬是「貴賓」（PPL-R88）', () => {
    const b4 = tableIn(toPublishedTables(maskedState({ wang: false, dependent: true, lin: false })), B4);
    expect(b4.people).toEqual([
      { displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false },
      MASKED,
      { displayName: '林董', group: '貴賓', affiliation: '測試科技 董事長', masked: false },
      { displayName: '陳大文', group: '業務部', affiliation: '業務部', masked: false },
    ]);
  });

  it('所屬員工取消勾選、眷屬自己沒勾：兩人都恢復真實姓名（PPL-AC96、PRM-AC51 的取消勾選）', () => {
    const b4 = tableIn(toPublishedTables(maskedState({ wang: false })), B4);
    expect(b4.people.slice(0, 2)).toEqual([
      { displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: false },
      { displayName: '王小明_眷屬', group: '研發一部', affiliation: '研發一部', masked: false },
    ]);
  });

  it('沒有人勾選時 masked 都是 false', () => {
    const s = maskedState({ wang: false, lin: false });
    s.participants = s.participants.map((p) => ({ ...p, hideOnSeats: false }));
    for (const t of toPublishedTables(s)) for (const p of t.people) expect(p.masked).toBe(false);
  });

  describe('搜尋略過只顯示「貴賓」的人（PRM-R30、PRM-R32、PRM-AC50）', () => {
    /** 用伺服器給發布頁的資料（tables 與 staff）搜尋 */
    const search = (keyword: string, s: AppState = maskedState()) => searchPublishedSeats(toPublishedTables(s), toPublishedStaff(s), keyword);

    it('搜尋「王小明」→ 只有「王小明：A3 桌」，不加部門（B4 的王小明不參與同名區分），只標示 A3', () => {
      expect(search('王小明')).toEqual([{ tableId: A3, text: '王小明：A3 桌' }]);
    });

    it('搜尋「林董」→ 找不到；用部分姓名「林」「董」也找不到', () => {
      expect(search('林董')).toEqual([]);
      expect(search('林')).toEqual([]);
      expect(search('董')).toEqual([]);
      expect(seatNotFoundMessage('林董')).toBe('找不到「林董」。');
    });

    it('搜尋「貴賓」→ 找不到，沒有桌次被標示（顯示名稱「貴賓」不比對）', () => {
      expect(search('貴賓')).toEqual([]);
      expect(search('  貴賓 ')).toEqual([]);
      expect(seatNotFoundMessage('貴賓')).toBe('找不到「貴賓」。');
    });

    it('搜尋「陳大文」→「陳大文：B4 桌」（同桌沒勾的人照常找得到）', () => {
      expect(search('陳大文')).toEqual([{ tableId: B4, text: '陳大文：B4 桌' }]);
    });

    it('搜尋「眷屬」→ 找不到跟著所屬員工的王小明_眷屬；勾了的工作人員李美華也找不到（PRM-AC54）', () => {
      expect(search('眷屬')).toEqual([]);
      expect(search('李美華')).toEqual([]);
    });

    it('取消勾選後（PRM-AC51）：搜尋「林董」得到「林董：B4 桌」；兩位王小明恢復同名區分', () => {
      const plain = maskedState({ wang: false, lin: false });
      expect(search('林董', plain)).toEqual([{ tableId: B4, text: '林董：B4 桌' }]);
      expect(search('王小明', plain).map((r) => r.text)).toEqual([
        '王小明（業務部）：A3 桌',
        '王小明（研發一部）：B4 桌',
        '王小明_眷屬：B4 桌',
      ]);
    });
  });
});

describe('searchPublishedSeats：masked 的人一律略過（PRM-R30、PRM-R32、PRM-R37）', () => {
  it('masked 的人就算 displayName 不是「貴賓」也略過（只看 masked）', () => {
    const tables = seating([table(B4, [{ displayName: '林董', group: '', affiliation: '', masked: true }, person('陳大文', '業務部')])]);
    expect(texts(tables, '林董')).toEqual([]);
    expect(texts(tables, '陳大文')).toEqual(['陳大文：B4 桌']);
  });

  it('外部貴賓沒勾、姓名是「貴賓席」：照常找得到；同桌的 masked「貴賓」不會被「貴賓」關鍵字找到', () => {
    const tables = seating([table(B1, [MASKED, person('貴賓席', '貴賓')])]);
    expect(searchPublishedSeats(tables, [], '貴賓')).toEqual([{ tableId: B1, text: '貴賓席：B1 桌' }]);
  });

  it('同名區分只算沒被遮的人：兩位「王小明」其中一位 masked → 另一位不加部門（只看 masked，不看 displayName）', () => {
    const tables = seating([
      table(B4, [{ displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: true }]),
      table(A3, [person('王小明', '業務部')]),
    ]);
    expect(searchPublishedSeats(tables, [], '王小明')).toEqual([{ tableId: A3, text: '王小明：A3 桌' }]);
  });

  it('所有人都 masked、沒有工作人員：任何關鍵字都是找不到', () => {
    const tables = seating([table(B4, [MASKED, MASKED]), table(B1, [MASKED])]);
    for (const keyword of ['貴賓', '王', '工作人員']) expect(searchPublishedSeats(tables, [], keyword)).toEqual([]);
  });

  it('同名區分不算 masked 的人：B4 的王小明 masked、工作人員王小明（總務部）→「王小明：工作人員」，不加部門（D-031）', () => {
    const tables = seating([table(B4, [{ displayName: '王小明', group: '研發一部', affiliation: '研發一部', masked: true }])]);
    expect(searchPublishedSeats(tables, [staffer('王小明', '總務部')], '王小明')).toEqual([{ tableId: null, text: '王小明：工作人員' }]);
  });
});
