'use client';

// 參與人員表格（docs/spec/participants.md 第 2.1 節的表格欄位、第 2.2 節的列操作、PPL-R29～R34、PPL-R75）。
// Data Management 的 Table Rules：桌面是表格，767 px 以下改成堆疊卡片（不顯示備註，保留列操作）。
// 第一欄是勾選框，給批次編輯標示用（PPL-R91，D-032）；手機的卡片在左上角，沒有全選。
// 只能檢視（readOnly，PPL-R86）：列操作的項目全都會修改資料，所以表格不顯示勾選欄與列操作欄，手機卡片也沒有。
import { ArrowRightLeft, Armchair, Baby, EyeOff, Leaf, Pencil, Trash2, UserMinus, UserX } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAppStore } from '@/client/app-provider';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ActionMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Participant } from '@/contracts/entities';
import { displayName, extensionOf, hiddenOnSeats } from '@/domain/display';
import { tableCodeLabel } from '@/domain/layout';
import { kindLabel, rowActions, seatState, unitLabel, type RowAction } from '@/domain/participants';
import { pageCheckState } from '@/domain/selection';

export type RowCommand = RowAction;

const COMMANDS: Record<RowAction, { label: string; icon: ReactNode; destructive?: boolean }> = {
  edit: { label: '編輯', icon: <Pencil /> },
  seat: { label: '入座…', icon: <Armchair /> },
  move: { label: '移至其他桌次…', icon: <ArrowRightLeft /> },
  unseat: { label: '移出桌次', icon: <UserMinus /> },
  cancelRegistration: { label: '取消報名', icon: <UserX />, destructive: true },
  delete: { label: '刪除', icon: <Trash2 />, destructive: true },
};

const Empty = () => <span className="text-muted-foreground">—</span>;

/**
 * 桌次欄（PPL-R33）：「{桌號}」連到座位安排（/?table={桌號}）並標示那一桌；未入座是待處理徽章；工作人員是中性徽章、不能按（PPL-Q18）；
 * 暫存區的桌上的人是「暫存」，連到座位安排並開啟那張暫存的桌（/?staged={id}，D-027）
 */
function SeatBadge({ p }: { p: Participant }) {
  const table = useAppStore((s) => (p.tableId == null ? undefined : s.data.tables.find((t) => t.id === p.tableId)));
  const state = seatState(p);
  if (state === 'staff') return <Badge variant="neutral">工作人員</Badge>;
  if (state === 'unseated' || !table) return <Badge variant="pending">未入座</Badge>;
  if (table.position === null) {
    return (
      <Badge variant="outline" asChild>
        <Link href={`/?staged=${table.id}`}>暫存</Link>
      </Badge>
    );
  }
  const code = tableCodeLabel(table.position);
  return (
    <Badge variant="outline" asChild>
      <Link href={`/?table=${code}`}>{code}</Link>
    </Badge>
  );
}

/**
 * 標示欄（PPL-R32）：兒童椅、素食、只顯示貴賓的 `third` 徽章依序並排；都沒有時「—」。
 * 只顯示貴賓含所屬員工勾了的眷屬（PPL-R88，D-030）。
 */
function Marks({ p }: { p: Participant }) {
  const hidden = useAppStore((s) => hiddenOnSeats(p, s.dir));
  if (!p.childSeat && !p.vegetarian && !hidden) return <Empty />;
  return (
    <span className="inline-flex min-w-0 flex-wrap justify-end gap-1.5 md:flex-nowrap md:justify-start">
      {p.childSeat ? (
        <Badge variant="third" icon={<Baby />}>
          兒童椅
        </Badge>
      ) : null}
      {p.vegetarian ? (
        <Badge variant="third" icon={<Leaf />}>
          素食
        </Badge>
      ) : null}
      {hidden ? (
        <Badge variant="third" icon={<EyeOff />}>
          只顯示貴賓
        </Badge>
      ) : null}
    </span>
  );
}

export function PeopleTable({
  rows,
  selected,
  onToggle,
  onCommand,
  readOnly = false,
}: {
  rows: Participant[];
  selected: ReadonlySet<number>;
  /** 勾選或取消這幾列（一列，或表頭全選的這一頁） */
  onToggle: (ids: number[], checked: boolean) => void;
  onCommand: (command: RowCommand, p: Participant) => void;
  /** 只能檢視：沒有勾選欄與列操作欄 */
  readOnly?: boolean;
}) {
  const dir = useAppStore((s) => s.dir);
  const tables = useAppStore((s) => s.data.tables);
  const pageIds = rows.map((p) => p.id);
  const header = pageCheckState(pageIds, selected);
  return (
    <Table label="參與人員" stackOnMobile>
      <TableHeader>
        <TableRow>
          {readOnly ? null : (
            <TableHead kind="check">
              <Checkbox
                aria-label="全選這一頁的參與人員"
                checked={header.checked}
                disabled={header.disabled}
                onCheckedChange={(v) => onToggle(pageIds, v === true)}
              />
            </TableHead>
          )}
          <TableHead>顯示名稱</TableHead>
          <TableHead>類別</TableHead>
          <TableHead>部門或單位</TableHead>
          <TableHead>分機</TableHead>
          <TableHead>標示</TableHead>
          <TableHead>桌次</TableHead>
          <TableHead>備註</TableHead>
          {readOnly ? null : (
            <TableHead kind="actions">
              <span className="sr-only">操作</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => {
          const unit = unitLabel(p, dir);
          const extension = extensionOf(p, dir);
          const actions = rowActions(p, tables);
          return (
            <TableRow key={p.id}>
              {readOnly ? null : (
                <TableCell kind="check">
                  <Checkbox
                    aria-label={`勾選 ${displayName(p, dir)}`}
                    checked={selected.has(p.id)}
                    onCheckedChange={(v) => onToggle([p.id], v === true)}
                  />
                </TableCell>
              )}
              <TableCell kind="primary" label="顯示名稱">
                {/* 一行顯示、不換行；外部貴賓加「貴賓」徽章，兒童椅與素食看標示欄（PPL-R32） */}
                <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap type-sm-medium">
                  <span className="min-w-0 truncate">{displayName(p, dir)}</span>
                  {p.kind === 'GUEST' ? <Badge variant="outline">貴賓</Badge> : null}
                </div>
              </TableCell>
              {/* 表格寬度（768 px 以上）顯示名稱、類別、分機、標示、桌次一行顯示，部門或單位、備註才換行（D-024）；
                  手機的堆疊卡片照舊在卡片內換行 */}
              <TableCell label="類別" className="md:whitespace-nowrap">
                <span className="min-w-0">{kindLabel(p)}</span>
              </TableCell>
              <TableCell label="部門或單位">
                {unit ? <span className="min-w-0 [overflow-wrap:anywhere]">{unit}</span> : <Empty />}
              </TableCell>
              <TableCell label="分機" className="md:whitespace-nowrap">
                {extension ? <span className="tabular-nums">{extension}</span> : <Empty />}
              </TableCell>
              <TableCell label="標示" className="md:whitespace-nowrap">
                <Marks p={p} />
              </TableCell>
              <TableCell label="桌次" className="md:whitespace-nowrap">
                <SeatBadge p={p} />
              </TableCell>
              <TableCell label="備註" hideOnMobile>
                {p.note ? <span className="min-w-0 [overflow-wrap:anywhere]">{p.note}</span> : <Empty />}
              </TableCell>
              {readOnly ? null : (
                <TableCell kind="actions">
                  <ActionMenu>
                    {actions.map((a) => {
                      const c = COMMANDS[a];
                      return [
                        c.destructive ? <DropdownMenuSeparator key={`${a}-sep`} /> : null,
                        <DropdownMenuItem key={a} icon={c.icon} destructive={c.destructive} onSelect={() => onCommand(a, p)}>
                          {c.label}
                        </DropdownMenuItem>,
                      ];
                    })}
                  </ActionMenu>
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
