// 發布頁的尾牙主題「THE BIGWIN」（docs/spec/permissions.md 2.3、2.3.1、2.3.2，D-029）：整頁外框、主題橫幅與未發布的布幕面板。
// 已發布、未發布、載入中與錯誤共用；最外層的 data-page-theme="bigwin" 讓 <html> 換成主題 token（src/styles/bigwin.css），
// 伺服器送出的 HTML 就有，第一次繪製就是主題配色。英文裝飾字的字型只在發布頁載入（和 Inter 一樣打包在網站裡）。
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/playfair-display/900-italic.css';
import { Armchair } from 'lucide-react';
import type { ReactNode } from 'react';
import { BigwinSlot } from './bigwin-slot';

/** H1 與瀏覽器分頁標題（4.3）。年份是固定文字，不用今天的日期算（尾牙可能在隔年初辦），換年時手動改 */
export const PAGE_TITLE = '2026 尾牙座位表';

/**
 * 整頁：主題橫幅（滿版）在上，下方內容左右留 24 px（767 px 以下 16 px）。
 * 不套 App Shell（沒有 Sidebar、Header、導覽、使用者選單、介面配色鈕與儲存狀態，PRM-R23）
 */
export function BigwinPage({ children, mainClassName }: { children: ReactNode; mainClassName?: string }) {
  return (
    <div data-page-theme="bigwin" className="flex min-h-dvh min-w-0 flex-col bg-background text-foreground">
      <BigwinHero />
      <main className={['min-w-0 flex-1 px-6 pt-4 pb-6 max-md:px-4 max-md:pb-4', mainClassName].filter(Boolean).join(' ')}>{children}</main>
    </div>
  );
}

/**
 * 主題橫幅（2.3「主題橫幅」）：紅色放射光底、下緣 1 px --border。左邊是英文小標，下一行是公司 logo、金色細線與 H1；
 * 右邊是可以玩的「111」拉霸機（BigwinSlot，767 px 以下不顯示；中獎的亮片由 overflow-hidden 裁在橫幅裡）。
 * 橫幅要矮，讓小筆電的座位圖區留得夠高：上下內距 12 px、沒有標語，logo 和 H1 同一行、不比 H1 的行高高，拉霸機（56 px）
 * 不超過左邊文字的高度（58 px），所以橫幅是 83 px（767 px 以下 75 px）。英文小標不是標題
 */
export function BigwinHero() {
  return (
    <header className="flex min-w-0 items-center justify-between gap-6 overflow-hidden border-b border-border px-6 py-3 [background-image:var(--bigwin-sunburst)] max-md:px-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="bigwin-eyebrow [overflow-wrap:anywhere]">
          <span className="max-md:hidden">THE BIGWIN · MICROPROGRAM ANNUAL PARTY</span>
          <span className="md:hidden">THE BIGWIN · ANNUAL PARTY</span>
        </p>
        <div className="flex min-w-0 items-center gap-3 max-md:gap-2">
          {/* 公司 logo（public/microprogram-logo.png，白色字標當遮罩，顏色是 --foreground）：高 28 px（767 px 以下 22 px） */}
          <span role="img" aria-label="微程式資訊" className="h-7 shrink-0 aspect-[329/96] bigwin-logo max-md:h-[22px]" />
          <span aria-hidden className="h-7 w-px shrink-0 bg-primary/55 max-md:h-[22px]" />
          <h1 className="bigwin-title">{PAGE_TITLE}</h1>
        </div>
      </div>
      <BigwinSlot />
    </header>
  );
}

/**
 * 未發布（2.3「未發布」、2.3.2「布幕面板」）：金框裡左右兩片紅色布幕與上方帷幔，中間的跑馬燈招牌是 armchair 圖示與
 * 「座位表還沒有發布，請稍後再看。」，下方是裝飾的標語。沒有按鈕、搜尋框與座位圖（PRM-R22）
 */
export function BigwinCurtain({ title }: { title: string }) {
  return (
    <section
      aria-label="座位表還沒有發布"
      className="relative h-[480px] min-w-0 rounded-[20px] p-1.5 [background-image:var(--bigwin-frame)] [box-shadow:var(--shadow-xl)] max-md:h-[360px]"
    >
      <div className="relative flex h-full overflow-hidden rounded-[14px] bg-[color:var(--bigwin-floor)]">
        <div aria-hidden className="flex-1 border-r-2 border-[color:var(--bigwin-ink)] [background-image:var(--bigwin-curtain)]" />
        <div aria-hidden className="flex-1 border-l-2 border-[color:var(--bigwin-ink)] [background-image:var(--bigwin-curtain)]" />
        <div aria-hidden className="absolute inset-x-0 top-0">
          <div className="h-[34px] border-b-2 border-primary [background-image:linear-gradient(180deg,var(--bigwin-ink),var(--bigwin-ink-muted))]" />
          <div className="h-6 bigwin-valance" />
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-6 max-md:gap-4 max-md:p-4">
          <div className="max-w-full rounded-[24px] p-3 bigwin-marquee">
            <div className="flex flex-col items-center gap-3 rounded-[16px] bg-popover px-9 py-6 text-center max-md:px-5 max-md:py-5">
              <Armchair aria-hidden className="size-10 text-primary" />
              <p className="[font:var(--text-xl-bold)] [font-family:var(--font-sans)] text-foreground [overflow-wrap:anywhere]">{title}</p>
            </div>
          </div>
          <p aria-hidden className="text-center bigwin-curtain-slogan">
            Tonight, everyone wins.
          </p>
        </div>
      </div>
    </section>
  );
}
