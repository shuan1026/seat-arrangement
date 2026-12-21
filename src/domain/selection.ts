// 表格的勾選欄（員工名單、參與人員共用）：表頭全選只作用於這一頁能勾的列，其他頁的勾選保留。純函式。

/** 表頭勾選框的狀態：全部勾選、部分勾選（不確定）、都沒勾；沒有能勾的列時停用 */
export function pageCheckState(
  pageIds: readonly number[],
  selected: ReadonlySet<number>,
): { checked: boolean | 'indeterminate'; disabled: boolean } {
  if (pageIds.length === 0) return { checked: false, disabled: true };
  const n = pageIds.filter((id) => selected.has(id)).length;
  return { checked: n === 0 ? false : n === pageIds.length ? true : 'indeterminate', disabled: false };
}

/** 勾選或取消這幾列，回傳新的集合 */
export function toggleIds(ids: readonly number[], selected: ReadonlySet<number>, checked: boolean): Set<number> {
  const next = new Set(selected);
  for (const id of ids) {
    if (checked) next.add(id);
    else next.delete(id);
  }
  return next;
}
