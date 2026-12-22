'use client';

// 發布頁 /seats（docs/spec/permissions.md 第 2.3 節、PRM-R21～R34、第 4.3 節文案）。沒有原型 HTML，組合方式依規格：
// 不套 App Shell（沒有 Sidebar、Header、導覽、使用者選單、介面配色鈕與儲存狀態），整頁用尾牙主題「THE BIGWIN」（2.3.1、2.3.2，D-029）；
// 由上而下主題橫幅（含 H1）、工具列（含搜尋框與搜尋結果）、座位圖（D-025）；內容全寬、左右 24 px（767 px 以下 16 px）。
// 座位圖重用座位安排的 SeatMap／MapTable（排列、桌次的樣子、縮放與平移），只用來顯示：沒有拖移與把手，不顯示人數與「已滿」「超過」。
// 工具列是縮小、比例、放大、適合視窗、搜尋框、全部展開／全部收合，搜尋結果接在最後、放不下才換列；開啟時全部展開、
// 剛好容得下場地寬度的比例（80%～100%，767 px 以下 100%）、水平置中、從最上方開始，展開狀態與比例都不記住（PRM-R25）。
// 有桌次的票券可以按：把那一桌捲到座位圖區中間並開啟名單（PRM-R31）。
// 桌次名單沿用桌次詳情的外框（DetailShell），沒有副標（不顯示人數）：桌面從座位圖區右側浮出，手機是 Dialog；
// 每列是座號、顯示名稱與第二行的部門或單位／頭銜（PRM-R26、PRM-R27、PRM-R38）。滑過展開卡片的名字時也以 Tooltip 顯示（D-033）。
// 搜尋、同名區分與桌次標示都在瀏覽器用 PublishedSeating 計算（domain/published-seating.ts）；標示一直留著，直到關鍵字改變或清空（PRM-R31）。
// 搜尋結果每位一張票券（D-029）：左邊顯示名稱、右邊金色存根是桌號，中間視覺上隱藏的「：」讓文字仍是「{顯示名稱}：{桌號} 桌」。
// 不畫工作人員桌（D-031）：資料裡只有場上的桌；工作人員只出現在搜尋結果「{顯示名稱}：工作人員」，沒有桌次可標示。
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { cn } from '@/components/ui/cn';
import type { PublishedSeating, PublishedStaff, PublishedTable } from '@/contracts/permissions';
import { tableTitle } from '@/domain/layout';
import { searchPublishedSeats, seatNotFoundMessage } from '@/domain/published-seating';
import { tableStatus } from '@/domain/seating-rules';
import { SearchInput } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { rosterRows, type PublicTableFace } from '../seating/model';
import { clampPct, SeatMap } from '../seating/seat-map';
import { DetailShell, Meta, MetaItem } from '../seating/table-detail';
import { useIsMobile } from '../seating/view-prefs';
import { BigwinCurtain, BigwinPage } from './bigwin';

const SEARCH_LABEL = '輸入姓名找座位';

export function PublishedSeats({ seating }: { seating: PublishedSeating }) {
  return (
    <BigwinPage>
      {seating.published ? (
        <PublishedMap tables={seating.tables} staff={seating.staff} />
      ) : (
        // 未發布：主題橫幅（含 H1）與布幕面板，沒有搜尋框與座位圖（PRM-R22）
        <BigwinCurtain title="座位表還沒有發布，請稍後再看。" />
      )}
    </BigwinPage>
  );
}

const subscribeNothing = () => () => {};

/** 伺服器端與水合前是 false：座位圖依視窗大小繪製，掛載後才畫 */
function useMounted() {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}

const toFace = (t: PublishedTable): PublicTableFace => ({
  id: t.id,
  isStaff: false,
  position: t.position,
  noteName: t.noteName,
  label: t.departmentLabel,
  count: t.people.length,
  status: tableStatus(t.people.length),
  people: t.people.map((p) => ({ name: p.displayName, affiliation: p.affiliation })),
});

function PublishedMap({ tables, staff }: { tables: PublishedTable[]; staff: PublishedStaff[] }) {
  const mounted = useMounted();
  const mobile = useIsMobile();
  const faces = useMemo(() => new Map(tables.map((t) => [t.id, toFace(t)])), [tables]);
  const byId = useMemo(() => new Map(tables.map((t) => [t.id, t])), [tables]);

  const [keyword, setKeyword] = useState('');
  // 每次改關鍵字都把第一個結果的桌次捲到看得到的位置
  const [searchNonce, setSearchNonce] = useState(0);
  const results = useMemo(() => searchPublishedSeats(tables, staff, keyword), [tables, staff, keyword]);
  // 按了票券的那一桌（PRM-R31）：排到標示的第一桌，座位圖捲動時以它為準；改關鍵字時回到第一個結果
  const [lead, setLead] = useState<number | null>(null);
  // 只標示有桌次的結果；結果只有工作人員時不標示也不捲動（PRM-R31，D-031）
  const hit = useMemo(() => {
    const tableIds = [...new Set(results.flatMap((r) => (r.tableId === null ? [] : [r.tableId])))];
    const ordered = lead !== null && tableIds.includes(lead) ? [lead, ...tableIds.filter((id) => id !== lead)] : tableIds;
    return ordered.length ? { tableIds: ordered, nonce: searchNonce } : null;
  }, [results, searchNonce, lead]);
  const [selected, setSelected] = useState<number | null>(null);
  const openFromTicket = (tableId: number) => {
    setLead(tableId);
    setSearchNonce((n) => n + 1);
    setSelected(tableId);
  };
  // 開啟時全部展開、剛好容得下場地寬度的比例（'open'：桌面 80%～100%，767 px 以下 100%）、水平置中（PRM-R25、D-025）；
  // 不記住，重新整理就回到這個狀態
  const [expanded, setExpanded] = useState(true);
  const [manualPct, setManualPct] = useState<number | null | 'open'>('open');
  const [centerNonce, setCenterNonce] = useState(0);
  const toggleExpanded = () => {
    if (expanded) {
      // 全部收合：換回圓形並回到適合視窗
      setExpanded(false);
      setManualPct(null);
    } else {
      // 全部展開：回到開啟時的樣子
      setExpanded(true);
      setManualPct('open');
      setCenterNonce((n) => n + 1);
    }
  };

  // 座位圖區填滿視窗剩下的高度（最少 320 px，767 px 以下 360 px），只在區內捲動與平移；搜尋結果在工具列最後，
  // 放不下而換列、讓工具列變高時頁面往下延伸，座位圖不跟著變矮（2.3「座位圖」、PRM-R34）
  const areaRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const area = areaRef.current;
      if (!area) return;
      const top = area.getBoundingClientRect().top + window.scrollY;
      const bottom = mobile ? 16 : 24;
      // 工具列因搜尋結果多出的高度：結果的下緣超過搜尋框那一格（工具列的一列，高 36 px）下緣的部分；和搜尋框同一列時是 0
      const res = resultsRef.current;
      const box = searchRef.current?.parentElement;
      const extra =
        res && box && res.offsetHeight > 1 ? Math.max(0, Math.ceil(res.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom)) : 0;
      setHeight(Math.max(mobile ? 360 : 320, Math.floor(window.innerHeight - top - bottom)) + extra);
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = new ResizeObserver(measure);
    if (resultsRef.current) ro.observe(resultsRef.current);
    return () => {
      window.removeEventListener('resize', measure);
      ro.disconnect();
    };
  }, [mobile, mounted]);

  const query = keyword.trim();
  const selectedTable = selected === null ? undefined : byId.get(selected);
  const detail = selectedTable ? (
    <PublishedTableDetail key={selectedTable.id} table={selectedTable} mobile={mobile} onClose={() => setSelected(null)} />
  ) : null;

  const search = (
    <div ref={searchRef} className="min-w-0 max-md:w-full">
      <SearchInput
      label={SEARCH_LABEL}
      placeholder={SEARCH_LABEL}
      value={keyword}
      onChange={(e) => {
        setKeyword(e.target.value);
        setLead(null);
        setSearchNonce((n) => n + 1);
      }}
      className="w-[320px] max-md:w-full"
      // 膠囊形、邊框 --primary（2.3「搜尋」，D-029）；元件沒有 tailwind-merge，用 ! 蓋過 Input 的圓角、邊框與底色
      inputClassName="rounded-full! border-primary! bg-card!"
      />
    </div>
  );
  // 搜尋結果每位一張票券，可以換行排列（PRM-R31、D-029）；找不到時在同一位置顯示提示（PRM-R33）；關鍵字空白時不顯示。
  // 放在工具列最後（「全部收合」右邊），佔滿剩下的寬度，不到 240 px 時換列；767 px 以下排在搜尋框下方（D-025）。
  // 外層一直存在（aria-live 與高度量測）；沒有內容時是 sr-only，不佔工具列的位置
  const resultList = (
    <div
      ref={resultsRef}
      aria-live="polite"
      className={cn(query ? 'flex min-h-9 min-w-0 flex-[1_1_240px] items-center max-md:order-last max-md:basis-full' : 'sr-only')}
    >
      {!query ? null : results.length ? (
        <ul aria-label="搜尋結果" className="m-0 flex min-w-0 list-none flex-wrap gap-2 p-0">
          {results.map((r, i) => (
            <ResultTicket
              key={`${r.tableId}-${i}`}
              text={r.text}
              onOpen={r.tableId === null ? undefined : () => openFromTicket(r.tableId!)}
            />
          ))}
        </ul>
      ) : (
        <p className="type-sm-regular text-muted-foreground [overflow-wrap:anywhere]">{seatNotFoundMessage(keyword)}</p>
      )}
    </div>
  );

  return (
    <>
      <div ref={areaRef} className="flex min-h-0 min-w-0 flex-col" style={height === null ? undefined : { height }}>
        {mounted ? (
          <SeatMap
            tables={faces}
            expanded={expanded}
            manualPct={manualPct === 'open' ? (mobile ? 100 : 'width') : manualPct}
            onManualPct={(pct) => setManualPct(pct === null ? null : clampPct(pct))}
            onToggleExpanded={toggleExpanded}
            covered={!mobile && selected !== null}
            selected={selected}
            hit={hit}
            // 資料裡沒有工作人員桌，座位圖不會畫它，點到的一定是場上的桌
            onOpen={(target) => setSelected(target === 'staff' ? null : target)}
            draggable={false}
            // 手機版座位圖區的高度由這裡決定（填滿視窗剩下的高度），不用座位安排頁手機的固定高度
            mobile={false}
            detail={mobile ? null : detail}
            hideCounts
            toolbarSearch={search}
            toolbarEnd={resultList}
            centerNonce={centerNonce}
            theme="bigwin"
          />
        ) : (
          <SeatsMapSkeleton />
        )}
      </div>
      {mobile ? detail : null}
    </>
  );
}

/**
 * 搜尋結果的票券（2.3「搜尋」，D-029）：左邊顯示名稱（Text-sm/Medium、底色 --card），右邊以 2 px 虛線隔開的金色存根是
 * 「{桌號} 桌」或「工作人員」（Text-sm/Bold、--bigwin-ink，D-031）；外框 1 px --border、圓角 8 px。
 * 「：」視覺上隱藏，票券的文字仍是「{顯示名稱}：{桌號} 桌」或「{顯示名稱}：工作人員」。存根的文字不含「：」，從最後一個「：」拆開
 */
function ResultTicket({ text, onOpen }: { text: string; onOpen?: () => void }) {
  const cut = text.lastIndexOf('：');
  const name = text.slice(0, cut);
  const place = text.slice(cut + 1);
  const body = (
    <>
      <span className="min-w-0 bg-card px-3 py-1.5 type-sm-medium text-foreground [overflow-wrap:anywhere]">{name}</span>
      <span className="sr-only">：</span>
      <span
        data-bigwin-decor="stub"
        className="flex shrink-0 items-center border-l-2 border-dashed border-[color:var(--bigwin-ink-muted)] px-3 py-1.5 [font:var(--text-sm-bold)] [font-family:var(--font-sans)] whitespace-nowrap text-[color:var(--bigwin-ink)] [background-image:var(--bigwin-gold)]"
      >
        {place}
      </span>
    </>
  );
  // 有桌次的票券是按鈕（PRM-R31）：滑過外框 --primary；focus ring 畫在外框（li）上，避免被 overflow-hidden 裁掉
  return (
    <li
      className={cn(
        'flex min-w-0 max-w-full overflow-hidden rounded-md border border-border [box-shadow:var(--shadow-sm)]',
        onOpen && 'transition-colors hover:border-primary has-[:focus-visible]:focus-ring',
      )}
    >
      {onOpen ? (
        <button type="button" onClick={onOpen} className="flex min-w-0 max-w-full cursor-pointer text-left outline-none">
          {body}
        </button>
      ) : (
        body
      )}
    </li>
  );
}

/** 桌次名單（第 2.3 節）：標題、備註名稱、部門與名單；沒有副標（不顯示人數，D-025）；每列是座號、顯示名稱與第二行的部門或單位／頭銜（只顯示「貴賓」的人沒有第二行，PRM-R38、D-033），沒有徽章、列操作與底部按鈕 */
function PublishedTableDetail({ table, mobile, onClose }: { table: PublishedTable; mobile: boolean; onClose: () => void }) {
  const count = table.people.length;
  return (
    <DetailShell
      title={tableTitle(table.position)}
      noteName={table.noteName}
      mobile={mobile}
      onClose={onClose}
      theme="bigwin"
    >
      <div className="flex flex-col gap-4">
        <Meta items={[<MetaItem key="d" before="部門：" value={count ? table.departmentLabel : '—'} />]} />
        <ol aria-label="名單" className="m-0 flex list-none flex-col gap-1 p-0">
          {Array.from({ length: rosterRows(count) }, (_, i) => {
            const person = table.people[i];
            const idx = <span className="w-4 shrink-0 text-muted-foreground tabular-nums">{i + 1}</span>;
            return person ? (
              <li key={`p-${i}`} className="flex min-h-10 min-w-0 items-center gap-2 rounded-md py-0.5 pr-1 pl-2">
                {idx}
                <div className="min-w-0 flex-1">
                  <div className="type-sm-medium text-foreground [overflow-wrap:anywhere]">{person.displayName}</div>
                  {person.affiliation ? (
                    <div className="type-xs-regular text-muted-foreground [overflow-wrap:anywhere]">{person.affiliation}</div>
                  ) : null}
                </div>
              </li>
            ) : (
              <li
                key={`e-${i}`}
                className="flex min-h-10 items-center gap-2 rounded-md bg-muted py-0.5 pr-1 pl-2 type-sm-regular text-muted-foreground"
              >
                {idx}空位
              </li>
            );
          })}
        </ol>
      </div>
    </DetailShell>
  );
}

/** 載入中：座位圖顯示 30 張展開卡片形狀（256 × 220 px）的 Skeleton，不顯示文字（第 2.3 節「狀態」、D-025） */
export function SeatsMapSkeleton() {
  return (
    <div
      role="status"
      aria-label="載入中"
      aria-busy
      className="grid min-h-0 min-w-0 flex-1 grid-cols-[repeat(auto-fill,256px)] content-start justify-center gap-3 overflow-hidden rounded-xl border border-border bg-background p-6 max-md:p-4"
    >
      {Array.from({ length: 30 }, (_, i) => (
        <Skeleton key={i} shape="block" className="rounded-xl" style={{ width: 256, height: 220 }} />
      ))}
    </div>
  );
}
