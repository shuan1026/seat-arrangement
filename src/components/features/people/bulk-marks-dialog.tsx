'use client';

// 編輯標示對話框（docs/spec/participants.md 第 2.6 節、PPL-R92～R94，D-032）：
// 勾選多位後，三種標示各選不變更／加上／移除，一次儲存。對話框本身就是確認，儲存後不能復原（PPL-R18）。
import { useId, useState, type FormEvent } from 'react';
import { useAppStore } from '@/client/app-provider';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Select, type SelectOption } from '@/components/ui/select';
import type { ParticipantMarks } from '@/contracts/participants';
import { dependentsStillHidden, MARK_NAMES, MARKS, type Mark } from '@/domain/participants';

type Change = 'keep' | 'add' | 'remove';

const CHANGES: SelectOption[] = [
  { value: 'keep', label: '不變更' },
  { value: 'add', label: '加上' },
  { value: 'remove', label: '移除' },
];
const NO_CHANGE: Record<Mark, Change> = { childSeat: 'keep', vegetarian: 'keep', hideOnSeats: 'keep' };

export function BulkMarksDialog({
  open,
  onOpenChange,
  ids,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 勾選的參與人員 */
  ids: readonly number[];
  onSubmit: (marks: ParticipantMarks) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? <BulkMarksForm ids={ids} onCancel={() => onOpenChange(false)} onSubmit={onSubmit} /> : null}
    </Dialog>
  );
}

function BulkMarksForm({
  ids,
  onCancel,
  onSubmit,
}: {
  ids: readonly number[];
  onCancel: () => void;
  onSubmit: (marks: ParticipantMarks) => void;
}) {
  const id = useId();
  const dir = useAppStore((s) => s.dir);
  const [changes, setChanges] = useState(NO_CHANGE);
  const changed = MARKS.filter((m) => changes[m] !== 'keep');
  const stillHidden = changes.hideOnSeats === 'remove' ? dependentsStillHidden(ids, dir) : 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!changed.length || !ids.length) return;
    onSubmit(Object.fromEntries(changed.map((m) => [m, changes[m] === 'add'])));
  };

  return (
    <DialogContent title="編輯標示" description={`會套用到勾選的 ${ids.length} 位參與人員，儲存後不能復原。`}>
      <form noValidate onSubmit={submit} className="contents">
        <DialogBody>
          {MARKS.map((m) => (
            <Select
              key={m}
              id={`${id}-${m}`}
              label={MARK_NAMES[m]}
              options={CHANGES}
              value={changes[m]}
              onValueChange={(v) => setChanges((c) => ({ ...c, [m]: (v ?? 'keep') as Change }))}
              description={
                m === 'hideOnSeats' ? '發布的座位表上只顯示「貴賓」，也搜尋不到；員工的眷屬會跟著。' : undefined
              }
            />
          ))}
          {stillHidden > 0 ? (
            <Alert
              title={`其中 ${stillHidden} 位眷屬的所屬員工已設定只顯示「貴賓」，移除後仍會只顯示「貴賓」。`}
            />
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            取消
          </Button>
          <Button type="submit" variant="primary" disabled={!changed.length || !ids.length}>
            儲存
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
