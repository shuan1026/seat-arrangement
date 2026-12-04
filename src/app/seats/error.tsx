'use client';

import { TriangleAlert } from 'lucide-react';
import { BigwinPage } from '@/components/features/publish/bigwin';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

// 發布頁發生錯誤（README 第 9、14 節）：「系統發生問題，請稍後再試。」與「再試一次」；不套 App Shell，不顯示錯誤代碼。
// 上方照樣是尾牙主題的橫幅（含 H1，docs/spec/permissions.md 第 2.3 節「狀態」、D-029）
export default function SeatsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <BigwinPage>
      <EmptyState
        icon={<TriangleAlert />}
        title="系統發生問題，請稍後再試。"
        action={
          <Button variant="outline" onClick={() => reset()}>
            再試一次
          </Button>
        }
      />
    </BigwinPage>
  );
}
