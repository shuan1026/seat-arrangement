// 發布頁 /seats 的資料與找座位（docs/spec/permissions.md 第 2.3 節、PRM-R24～R33；docs/architecture.md 第 11.5 節）。
// toPublishedTables、toPublishedStaff：伺服器把全部資料縮成發布頁要顯示的欄位（PublishedSeating 的 tables 與 staff）。
// searchPublishedSeats：發布頁在瀏覽器用這份資料找座位、區分同名、決定要標示哪些桌次。
// 發布頁不畫工作人員桌，工作人員只用在搜尋（D-031）。
import { STAFF_TABLE_ID, type AppState, type Participant } from '@/contracts/entities';
import type { PublishedStaff, PublishedTable } from '@/contracts/permissions';
import { buildDirectory, departmentOf, displayName, guestOrg, hiddenOnSeats, tableDepartmentLabels, type Directory } from './display';
import { compareTableIds, tableTitle } from './layout';
import { sortParticipants } from './participants';
import { isPlaced } from './tables';

/** 外部貴賓在同名區分時寫「（貴賓）」（PRM-R32）；沒有填單位／頭銜時也用這個字（PRM-R38） */
const GUEST_GROUP = '貴賓';

/** 只顯示「貴賓」的人在名單上的文字（PRM-R37，D-030） */
export const MASKED_NAME = '貴賓';

/** 只顯示「貴賓」的人：不帶真實姓名、部門與單位／頭銜，搜尋時略過，滑過沒有反應（PRM-R27、PRM-R37） */
const MASKED_PERSON: PublishedTable['people'][number] = { displayName: MASKED_NAME, group: '', affiliation: '', masked: true };

/** 滑過名字的提示與桌次名單第二行（PRM-R38，D-033）：部門，外部貴賓是單位／頭銜，沒有填時「貴賓」 */
const affiliationOf = (p: Participant, dir: Directory): string =>
  p.kind === 'GUEST' ? guestOrg(p) || GUEST_GROUP : (departmentOf(p, dir) ?? '');

/** 已入座的人依桌子 id 分組 */
const seatedByTable = (state: AppState): Map<number, Participant[]> => {
  const byTable = new Map<number, Participant[]>();
  for (const p of state.participants) {
    if (p.tableId === null) continue;
    byTable.set(p.tableId, [...(byTable.get(p.tableId) ?? []), p]);
  }
  return byTable;
};

/**
 * 場上的桌，依位置編號。名單依桌內順序；部門標示同座位安排頁（SEAT-R07～R09），不因只顯示「貴賓」改變（D-030）。
 * 只放顯示名稱、部門與外部貴賓的單位／頭銜（D-033），未入座的人不在裡面（PRM-R27）；工作人員桌（D-031）、暫存的桌與桌上的人、「未放桌」的位置都不在裡面
 * （PRM-R24、PRM-R30，D-027）。只顯示「貴賓」的人換成「貴賓」，不帶真實姓名、部門與單位／頭銜（PRM-R37）。
 */
export function toPublishedTables(state: AppState): PublishedTable[] {
  const dir = buildDirectory(state);
  const byTable = seatedByTable(state);
  return state.tables
    .filter(isPlaced)
    .sort((a, b) => a.position! - b.position!)
    .map((table) => {
      const roster = [...(byTable.get(table.id) ?? [])].sort((a, b) => (a.seatOrder ?? 0) - (b.seatOrder ?? 0) || a.id - b.id);
      return {
        id: table.id,
        position: table.position!,
        noteName: table.noteName,
        departmentLabel: tableDepartmentLabels(roster, dir).join('＋') || '空桌',
        people: roster.map((p) =>
          hiddenOnSeats(p, dir)
            ? { ...MASKED_PERSON }
            : {
                displayName: displayName(p, dir),
                group: p.kind === 'GUEST' ? GUEST_GROUP : (departmentOf(p, dir) ?? ''),
                affiliation: affiliationOf(p, dir),
                masked: false,
              },
        ),
      };
    });
}

/**
 * 工作人員，只用在搜尋（PRM-R31，D-031）：依參與人員的預設排序（SEAT-R34），group 是員工名單上的部門。
 * 只顯示「貴賓」的工作人員不在裡面：發布頁不畫工作人員桌，沒有地方顯示「貴賓」，也搜尋不到（PRM-R37）。
 */
export function toPublishedStaff(state: AppState): PublishedStaff[] {
  const dir = buildDirectory(state);
  return sortParticipants(seatedByTable(state).get(STAFF_TABLE_ID) ?? [], dir)
    .filter((p) => !hiddenOnSeats(p, dir))
    .map((p) => ({ displayName: displayName(p, dir), group: departmentOf(p, dir) ?? '' }));
}

type SearchableTable = Pick<PublishedTable, 'id' | 'position'> & { people: readonly PublishedTable['people'][number][] };

/** tableId 是結果所在的桌；工作人員沒有桌次，是 null（D-031） */
export type SeatSearchResult = { tableId: number | null; text: string };

/** 工作人員的結果寫「{顯示名稱}：工作人員」（PRM-R31，D-031） */
const STAFF_PLACE = '工作人員';

/**
 * 找座位（PRM-R30～R32）：比對顯示名稱，包含關鍵字就符合；關鍵字去掉前後空白、英文不分大小寫；關鍵字空白時沒有結果。
 * 每一位一行「{顯示名稱}：{桌號} 桌」，依 A1～A15、B1～B15，同一桌依名單順序；工作人員排在最後，是「{顯示名稱}：工作人員」。
 * 結果中有兩位以上顯示名稱完全相同時（含工作人員），這幾位加「（{部門}）」。只顯示「貴賓」的人不比對，也不參與同名區分（PRM-R37）。
 */
export function searchPublishedSeats(
  tables: readonly SearchableTable[],
  staff: readonly PublishedStaff[],
  keyword: string,
): SeatSearchResult[] {
  const k = keyword.trim().toLowerCase();
  if (!k) return [];
  const matches = (name: string) => name.toLowerCase().includes(k);
  const found: { tableId: number | null; place: string; name: string; group: string }[] = [];
  for (const table of [...tables].sort((a, b) => compareTableIds(a.position, b.position))) {
    for (const person of table.people) {
      if (person.masked || !matches(person.displayName)) continue;
      found.push({ tableId: table.id, place: tableTitle(table.position), name: person.displayName, group: person.group });
    }
  }
  for (const person of staff) {
    if (matches(person.displayName)) found.push({ tableId: null, place: STAFF_PLACE, name: person.displayName, group: person.group });
  }
  const counts = new Map<string, number>();
  for (const f of found) counts.set(f.name, (counts.get(f.name) ?? 0) + 1);
  return found.map((f) => ({
    tableId: f.tableId,
    text: `${(counts.get(f.name) ?? 0) > 1 ? `${f.name}（${f.group}）` : f.name}：${f.place}`,
  }));
}

/** 沒有符合時的提示「找不到「{關鍵字}」。」（PRM-R33） */
export const seatNotFoundMessage = (keyword: string): string => `找不到「${keyword.trim()}」。`;
