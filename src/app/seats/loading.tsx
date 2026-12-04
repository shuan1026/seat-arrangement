import { BigwinPage } from '@/components/features/publish/bigwin';
import { SeatsMapSkeleton } from '@/components/features/publish/published-seats';
import { Skeleton } from '@/components/ui/skeleton';

// 發布頁載入中（docs/spec/permissions.md 第 2.3 節「狀態」、D-025、D-029）：主題橫幅照常顯示（含 H1），
// 工具列的位置是 Skeleton，座位圖區是 30 張展開卡片形狀的 Skeleton，不顯示文字
export default function SeatsLoading() {
  return (
    <BigwinPage mainClassName="flex flex-col">
      <Skeleton className="h-8 w-[320px] max-w-full rounded-sm max-md:w-full" />
      <div className="mt-4 flex min-h-[480px] min-w-0 flex-1 flex-col">
        <SeatsMapSkeleton />
      </div>
    </BigwinPage>
  );
}
