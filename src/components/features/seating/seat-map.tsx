'use client';

// 座位圖（docs/spec/seating.md 2.1.3、2.1.4、3.11；原型 seating.html 的 geometry、fit、applyZoom、bindPan）。
// 場地圖以 CSS transform: scale() 縮放，只在座位圖區內捲動與平移；「適合視窗」讓 30 桌全部可見，
// 打開桌次詳情時只用沒被詳情蓋住的寬度（低於 35% 時改用整個座位圖區），場地圖在沒被蓋住的區域水平置中。
// 發布頁 /seats 也用這個元件（docs/spec/permissions.md 第 2.3 節、D-025）：工具列多了搜尋框（toolbarSearch，桌面在「適合視窗」右邊、
// 767 px 以下自成一列滿版）與工具列最後的搜尋結果（toolbarEnd）；hideCounts 時桌次不顯示人數；centerNonce 改變時場地圖水平置中、捲到最上方；
// manualPct 'width' 是剛好容得下場地寬度的比例（80%～100%，PRM-R25）。
// 「全部展開」「自動排座」沒有傳入處理函式時不顯示（只能檢視時也沒有「自動排座」，SEAT-R90）。
// 桌子與位置分開（D-027）：tables 依桌子 id，桌子畫在它所在的位置（position）；位置上沒有桌時，座位安排頁（showSlots）畫「未放桌」的
// 虛線框，發布頁什麼都不畫（PRM-R24）。座位安排頁另有暫存區（showStaging，2.1.12）：B 區外側列右邊一欄，暫存的桌依移入的先後由上往下排。
// theme="bigwin" 是發布頁的尾牙主題（docs/spec/permissions.md 2.3.2，D-029）：座位圖區外加 6 px 金框與「SEATING CHART」金牌、
// 底色 --bigwin-floor，舞台是淡金底的「STAGE／舞台」、出入口紅底，桌次是金色的桌。座位安排頁不傳，外觀不變。
import { FoldVertical, Maximize, PanelLeftOpen, Redo2, Undo2, UnfoldVertical, WandSparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { STAFF_TABLE_ID } from '@/contracts/entities';
import { STAFF_TABLE_PLACEMENT, TABLE_LAYOUT } from '@/domain/layout';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { IconButton } from '@/components/ui/icon-button';
import { EmptySlot, MapTable, type TableMode } from './map-table';
import { dropAttr, useDragState } from './drag';
import { CAPACITY, type TableFace } from './model';

const PAD = 24;
const BAND = 56;
const GAP = 32;
/** 暫存區內距（--space-3） */
const ZONE_PAD = 12;
export const MIN_ZOOM = 25;
export const MAX_ZOOM = 200;
/** 收合狀態下比例低於 80% 時改為精簡顯示（SEAT-R68） */
const COMPACT_BELOW = 0.8;
/** 桌次詳情的寬度（2.3.1） */
export const DETAIL_WIDTH = 360;

const LANDMARKS = [
  { label: '領獎區', cols: [0, 1] },
  { label: '舞台', cols: [2, 3] },
  { label: '控台', cols: [4, 5] },
  { label: '出入口', cols: [1, 4], bottom: true },
] as const;

/**
 * 收合是 88 px 圓形，展開是 256 px 卡片；卡片之間左右、上下各空 12 px：欄距 268 px、同一欄的列距 232 px（2.1.5、2.1.7、D-022）。
 * 有桌次超過 10 位時那一桌的卡片是 12 列、高 246 px，所有卡片的列距加大為 258 px，仍不會互相重疊（D-018、D-022）。
 */
export function geometry(expanded: boolean, anyOver = false, staging?: { count: number }) {
  const u = expanded
    ? anyOver
      ? { w: 268, h: 258, item: 256, itemH: 246 }
      : { w: 268, h: 232, item: 256, itemH: 220 }
    : { w: 112, h: 104, item: 88, itemH: 88 };
  const y0 = PAD + BAND + GAP;
  const baseH = y0 + 5 * u.h + u.itemH + GAP + BAND + PAD;
  if (!staging) return { u, y0, W: PAD * 2 + 5 * u.w + u.item, H: baseH, zone: null };
  // 暫存區（2.1.12）：B 區外側列的右邊一欄，從第 0 列往下；沒有桌時高度同第 0～5 列，桌子多時往下延伸
  const rows = Math.max(6, staging.count);
  const zone = {
    left: PAD + 6 * u.w - ZONE_PAD,
    top: PAD,
    width: u.item + ZONE_PAD * 2,
    height: y0 + (rows - 1) * u.h + u.itemH + ZONE_PAD - PAD,
  };
  return { u, y0, W: zone.left + zone.width + PAD, H: Math.max(baseH, zone.top + zone.height + PAD), zone };
}
type Geometry = ReturnType<typeof geometry>;

export const clampPct = (pct: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(pct)));

type Size = { ow: number; oh: number; cw: number; ch: number };

/** 適合視窗的比例：用外框尺寸（扣掉 1 px 邊框）計算，不受捲軸出現或消失影響 */
function fitZoom(size: Size, g: Geometry, cover: number): number {
  const W = size.ow - 2;
  const H = size.oh - 2;
  const byH = (H - 16) / g.H;
  const zFor = (w: number) => Math.min((w - 16) / g.W, byH);
  let z = zFor(W - cover);
  if (z < 0.35) z = zFor(W);
  return Math.min(MAX_ZOOM / 100, Math.max(MIN_ZOOM / 100, z));
}

/** 發布頁開啟時剛好容得下場地寬度的比例（PRM-R25）：最大 100%，最小 80%（再小名單的字看不清楚）；取整數百分比 */
const FIT_WIDTH_MIN = 0.8;
function fitWidthZoom(size: Size, g: Geometry): number {
  return Math.min(1, Math.max(FIT_WIDTH_MIN, Math.floor((size.cw / g.W) * 100) / 100));
}

/** 發布頁的尾牙主題（D-029） */
export type SeatMapTheme = 'bigwin';

export interface SeatMapProps {
  /** 依桌子 id；展開模式要傳 TableInfo（有名單），發布頁傳 PublicTableFace（只有顯示名稱） */
  tables: ReadonlyMap<number, TableFace>;
  /** 畫「未放桌」的位置（座位安排頁）；發布頁不畫（PRM-R24、D-027） */
  showSlots?: boolean;
  /** 點「未放桌」的位置（編輯者，SEAT-R95）；沒有時不能點 */
  onOpenSlot?: (position: number) => void;
  /** 畫暫存區（座位安排頁，2.1.12）；暫存的桌依這個順序由上往下排 */
  staged?: readonly TableFace[];
  expanded: boolean;
  /** 手動縮放的比例（百分比）；null 是適合視窗；'width' 是剛好容得下場地寬度，最大 100%、最小 80%（發布頁開啟時，PRM-R25） */
  manualPct: number | null | 'width';
  onManualPct: (pct: number | null) => void;
  /** 「全部展開／全部收合」；沒有時不顯示（發布頁） */
  onToggleExpanded?: () => void;
  /** 「自動排座」；沒有時不顯示（只能檢視、發布頁） */
  onAutoArrange?: () => void;
  /** 人員面板收合時，工具列的「顯示人員面板」 */
  onShowPanel?: () => void;
  /** 工具列的「復原」「重做」（SEAT-R77、R99，D-028）；沒有時不顯示（檢視者、發布頁） */
  onUndo?: () => void;
  onRedo?: () => void;
  /** 最新一步的 Sonner 文字（Tooltip「復原：{label}」）；null 時停用（沒有步驟或儲存中） */
  undoLabel?: string | null;
  redoLabel?: string | null;
  /** 被桌次詳情蓋住的寬度（桌面打開詳情時） */
  covered: boolean;
  /** 選取的桌（桌子 id）、工作人員桌，或「未放桌」的位置 */
  selected: number | 'staff' | { position: number } | null;
  /** 搜尋標示的桌次（2 px --accent）；nonce 改變時把第一桌捲到看得到的位置（SEAT-R62、PRM-R31） */
  hit: { tableIds: readonly number[]; nonce: number } | null;
  onOpen: (target: number | 'staff') => void;
  draggable: boolean;
  mobile: boolean;
  /** 浮在座位圖區右側的桌次詳情 */
  detail?: ReactNode;
  /** 發布頁：桌次不顯示人數與「已滿」「超過」（PRM-R24、D-025） */
  hideCounts?: boolean;
  /** 發布頁的搜尋框：桌面放在「適合視窗」右邊，767 px 以下排到工具列最後、自成一列滿版（D-025） */
  toolbarSearch?: ReactNode;
  /** 工具列最後（「全部收合」右邊）的內容：發布頁的搜尋結果，佔滿剩下的寬度，放不下時換列（D-025）。有這個時工具列靠上對齊 */
  toolbarEnd?: ReactNode;
  /** 改變時（以及第一次量到座位圖區大小時）把場地圖水平置中、捲到最上方（發布頁開啟與「全部展開」，PRM-R25） */
  centerNonce?: number;
  /** 發布頁的尾牙主題（docs/spec/permissions.md 2.3.2，D-029）；座位安排頁不傳 */
  theme?: SeatMapTheme;
}

export function SeatMap(props: SeatMapProps) {
  const { tables, expanded, manualPct, onManualPct, covered, hit, mobile } = props;
  const vpRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ ow: 0, oh: 0, cw: 0, ch: 0 });
  const anyOver = useMemo(() => [...tables.values()].some((t) => t.count > CAPACITY), [tables]);
  const stagedCount = props.staged?.length ?? 0;
  const withStaging = props.staged !== undefined;
  const g = useMemo(
    () => geometry(expanded, anyOver, withStaging ? { count: stagedCount } : undefined),
    [expanded, anyOver, withStaging, stagedCount],
  );
  const byPosition = useMemo(
    () => new Map([...tables.values()].filter((t) => !t.isStaff && t.position !== null).map((t) => [t.position!, t])),
    [tables],
  );
  const cover = covered ? Math.min(DETAIL_WIDTH, size.ow) : 0;
  const z = typeof manualPct === 'number' ? manualPct / 100 : manualPct === 'width' ? fitWidthZoom(size, g) : fitZoom(size, g, cover);
  const measured = size.ow > 0;

  const free = size.cw - cover - g.W * z;
  const offset = Math.max(0, Math.floor(free / 2));
  const stageW = offset + g.W * z + (free < 0 ? cover : 0);
  const stageH = g.H * z;
  const mode: TableMode = expanded ? 'expanded' : z < COMPACT_BELOW ? 'compact' : 'collapsed';

  // 座位圖區大小改變（視窗、Sidebar、人員面板）時：適合視窗重新計算，手動縮放只重新置中（SEAT-R64、SEAT-R71）
  useLayoutEffect(() => {
    const vp = vpRef.current;
    if (!vp) return;
    const read = () =>
      setSize((cur) => {
        const next = { ow: vp.offsetWidth, oh: vp.offsetHeight, cw: vp.clientWidth, ch: vp.clientHeight };
        return cur.ow === next.ow && cur.oh === next.oh && cur.cw === next.cw && cur.ch === next.ch ? cur : next;
      });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(vp);
    ro.observe(vp, { box: 'border-box' });
    return () => ro.disconnect();
  }, []);

  // 縮放後維持錨點（工具列以座位圖區中心、滾輪以游標位置為中心）
  const anchor = useRef<{ cx: number; cy: number; mx: number; my: number } | null>(null);
  const layout = useRef({ z, offset });
  useLayoutEffect(() => {
    layout.current = { z, offset };
    const vp = vpRef.current;
    const a = anchor.current;
    if (!vp || !a) return;
    anchor.current = null;
    vp.scrollLeft = a.cx * z + offset - a.mx;
    vp.scrollTop = a.cy * z - a.my;
  }, [z, offset]);

  const zoomTo = useCallback(
    (pct: number, at?: { clientX: number; clientY: number }) => {
      const vp = vpRef.current;
      if (vp) {
        const r = vp.getBoundingClientRect();
        const mx = at ? at.clientX - r.left - vp.clientLeft : vp.clientWidth / 2;
        const my = at ? at.clientY - r.top - vp.clientTop : vp.clientHeight / 2;
        const { z: cz, offset: co } = layout.current;
        anchor.current = { cx: (vp.scrollLeft + mx - co) / cz, cy: (vp.scrollTop + my) / cz, mx, my };
      }
      onManualPct(clampPct(pct));
    },
    [onManualPct],
  );

  const pct = Math.round(z * 100);

  // 按住 Ctrl（Mac 為 ⌘）加滾輪縮放，每一格乘 1.1 或 0.9，以游標位置為中心（SEAT-R66、SEAT-Q07）
  const pctRef = useRef(pct);
  useLayoutEffect(() => {
    pctRef.current = pct;
  }, [pct]);
  useEffect(() => {
    const vp = vpRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomTo(pctRef.current * (e.deltaY < 0 ? 1.1 : 0.9), e);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  // 在空白處按住拖曳平移（滑鼠）；觸控的平移與雙指縮放交給瀏覽器
  const pan = useRef<{ x: number; y: number; left: number; top: number; id: number } | null>(null);
  const [panning, setPanning] = useState(false);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    const target = e.target as Element;
    if (target.closest('[role="group"],button,a,input,li,[data-no-pan]')) return;
    const vp = e.currentTarget;
    pan.current = { x: e.clientX, y: e.clientY, left: vp.scrollLeft, top: vp.scrollTop, id: e.pointerId };
    vp.setPointerCapture(e.pointerId);
    setPanning(true);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    e.currentTarget.scrollLeft = p.left - (e.clientX - p.x);
    e.currentTarget.scrollTop = p.top - (e.clientY - p.y);
  };
  const endPan = () => {
    pan.current = null;
    setPanning(false);
  };

  // 找人：把（第一個）標示的桌次捲到看得到、沒被詳情蓋住的位置（SEAT-R62、PRM-R31）
  useLayoutEffect(() => {
    const vp = vpRef.current;
    const first = hit?.tableIds[0];
    if (first === undefined || !vp || !measured) return;
    const info = tables.get(first);
    const stagedIndex = props.staged?.findIndex((t) => t.id === first) ?? -1;
    let col: number;
    let row: number;
    if (first === STAFF_TABLE_ID) ({ col, row } = STAFF_TABLE_PLACEMENT);
    else if (info?.position != null) {
      const place = TABLE_LAYOUT.find((t) => t.id === info.position);
      if (!place) return;
      ({ col, row } = place);
    } else if (stagedIndex >= 0) {
      // 暫存的桌在暫存區那一欄（第 6 欄），依順序一列一桌（SEAT-R94）
      col = 6;
      row = stagedIndex;
    } else return;
    const { z: cz, offset: co } = layout.current;
    const visible = vp.clientWidth - cover;
    const cx = PAD + col * g.u.w + g.u.item / 2;
    const cy = g.y0 + row * g.u.h + g.u.itemH / 2;
    vp.scrollTo({ left: co + cx * cz - visible / 2, top: cy * cz - vp.clientHeight / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在每次按下「{桌號}」時捲動一次
  }, [hit?.nonce, measured]);

  // 發布頁：開啟與按「全部展開」時水平置中、從最上方（舞台）開始（PRM-R25、D-025）
  useLayoutEffect(() => {
    const vp = vpRef.current;
    if (props.centerNonce === undefined || !vp || !measured) return;
    vp.scrollTo({ left: Math.max(0, (vp.scrollWidth - vp.clientWidth) / 2), top: 0 });
    // 只在開啟與每次按「全部展開」時置中一次
  }, [props.centerNonce, measured]);

  const landmarkTop = (bottom: boolean) => (bottom ? g.y0 + 5 * g.u.h + g.u.itemH + GAP : PAD);
  const bigwin = props.theme === 'bigwin';

  const viewport = (
    <div
      ref={vpRef}
      role="region"
      aria-label="座位圖"
      tabIndex={-1}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      className={cn(
        'relative min-h-0 min-w-0 flex-1 overflow-auto outline-none scrollbar-inset',
        // 尾牙主題：外面是金框，不另加 --border 邊框；保留 1 px 透明邊框，適合視窗的算法（扣掉 1 px 邊框）不變
        bigwin ? 'rounded-[14px] border border-transparent bg-[color:var(--bigwin-floor)]' : 'rounded-xl border border-border bg-background',
        '[touch-action:pan-x_pan-y_pinch-zoom]',
        mobile ? 'h-[62dvh] flex-none w-full' : '',
        panning ? 'cursor-grabbing select-none' : 'cursor-grab',
      )}
    >
      {/* 量到座位圖區大小之前也先畫（量測在繪製前完成，畫面上不會閃）；量不到大小的環境（測試）照樣有桌次 */}
      <div className="relative" style={{ width: stageW, height: stageH }}>
        <div className="absolute top-0 origin-top-left" style={{ left: offset, width: g.W, height: g.H, transform: `scale(${z})` }}>
          {LANDMARKS.map((l) => (
            <div
              key={l.label}
              className={cn('absolute grid place-items-center rounded-lg', landmarkClasses(l.label, bigwin))}
              style={{
                left: PAD + l.cols[0] * g.u.w,
                top: landmarkTop('bottom' in l && l.bottom),
                width: (l.cols[1] - l.cols[0]) * g.u.w + g.u.item,
                height: BAND,
              }}
            >
              {bigwin && l.label === '舞台' ? (
                // 舞台上下兩行：裝飾的「STAGE」與「舞台」（2.3.2）
                <span className="flex flex-col items-center">
                  <span aria-hidden className="bigwin-display text-[15px] leading-5 tracking-[0.3em]">
                    STAGE
                  </span>
                  <span className="type-sm-medium">{l.label}</span>
                </span>
              ) : (
                l.label
              )}
            </div>
          ))}
          {[STAFF_TABLE_PLACEMENT, ...TABLE_LAYOUT].map((place) => {
            const isStaff = place === STAFF_TABLE_PLACEMENT;
            // place.id 是位置編號（工作人員桌是桌子 id 0）；位置上的桌依 position 找（D-027）
            const info = isStaff ? tables.get(STAFF_TABLE_ID) : byPosition.get(place.id);
            const x = PAD + place.col * g.u.w;
            const y = g.y0 + place.row * g.u.h;
            if (!info) {
              if (isStaff || !props.showSlots) return null;
              const sel = props.selected;
              return (
                <EmptySlot
                  key={`slot-${place.id}`}
                  position={place.id}
                  x={x}
                  y={y}
                  mode={mode}
                  selected={typeof sel === 'object' && sel !== null && sel.position === place.id}
                  onOpen={props.onOpenSlot ? () => props.onOpenSlot!(place.id) : undefined}
                />
              );
            }
            const key = isStaff ? 'staff' : info.id;
            return (
              <MapTable
                key={key}
                info={info}
                x={x}
                y={y}
                mode={mode}
                scale={z}
                selected={props.selected === key}
                hit={hit?.tableIds.includes(info.id) ?? false}
                draggable={props.draggable}
                hideCounts={props.hideCounts}
                theme={props.theme}
                onOpen={() => props.onOpen(key)}
              />
            );
          })}
          {g.zone && props.staged ? (
            <StagingZone
              zone={g.zone}
              bandHeight={BAND}
              tables={props.staged}
              rowHeight={g.u.h}
              firstTop={g.y0 - g.zone.top}
              mode={mode}
              scale={z}
              selected={props.selected}
              hit={hit}
              draggable={props.draggable}
              onOpen={(id) => props.onOpen(id)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className={cn('mb-2 flex min-w-0 flex-wrap gap-2', props.toolbarEnd ? 'items-start' : 'items-center')}>
        {props.onShowPanel ? (
          <Button variant="outline" leadingIcon={<PanelLeftOpen />} onClick={props.onShowPanel} className={cn(mobile && 'flex-auto')}>
            顯示人員面板
          </Button>
        ) : null}
        {props.onUndo && props.onRedo ? (
          <span className="inline-flex items-center gap-1">
            <IconButton
              label="復原"
              variant="outline"
              tooltip={props.undoLabel ? `復原：${props.undoLabel}` : '復原'}
              disabled={!props.undoLabel}
              onClick={props.onUndo}
            >
              <Undo2 />
            </IconButton>
            <IconButton
              label="重做"
              variant="outline"
              tooltip={props.redoLabel ? `重做：${props.redoLabel}` : '重做'}
              disabled={!props.redoLabel}
              onClick={props.onRedo}
            >
              <Redo2 />
            </IconButton>
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1">
          <IconButton label="縮小" variant="outline" tooltip onClick={() => zoomTo(pct - 10)}>
            <ZoomOut />
          </IconButton>
          <span className="min-w-12 text-center type-sm-regular text-muted-foreground tabular-nums">{measured ? `${pct}%` : null}</span>
          <IconButton label="放大" variant="outline" tooltip onClick={() => zoomTo(pct + 10)}>
            <ZoomIn />
          </IconButton>
          <IconButton label="適合視窗" variant="outline" tooltip onClick={() => onManualPct(null)}>
            <Maximize />
          </IconButton>
        </span>
        {props.toolbarSearch ? (
          <div className="flex min-h-9 min-w-0 items-center max-md:order-last max-md:basis-full">{props.toolbarSearch}</div>
        ) : null}
        {props.onToggleExpanded ? (
          <Button
            variant="outline"
            leadingIcon={expanded ? <FoldVertical /> : <UnfoldVertical />}
            onClick={props.onToggleExpanded}
            className={cn(mobile && 'flex-auto')}
          >
            {expanded ? '全部收合' : '全部展開'}
          </Button>
        ) : null}
        {props.onAutoArrange ? (
          <span className="ml-auto">
            <Button variant="outline" leadingIcon={<WandSparkles />} onClick={props.onAutoArrange}>
              自動排座
            </Button>
          </span>
        ) : null}
        {props.toolbarEnd}
      </div>
      {bigwin ? (
        // 尾牙主題（2.3.2）：6 px 金框、外圓角 20 px，上緣正中掛「SEATING CHART」金牌（裝飾）；上方留出金牌的位置，不蓋到搜尋結果。
        // 名單面板放在金框內側，和座位圖區的外緣對齊
        <div className="relative mt-5 flex min-h-0 min-w-0 flex-1 rounded-[20px] p-1.5 [background-image:var(--bigwin-frame)] [box-shadow:var(--shadow-xl)] max-md:mt-4">
          <div
            aria-hidden
            data-bigwin-decor="chart-plate"
            className="pointer-events-none absolute -top-4 left-1/2 z-10 -translate-x-1/2 rounded-lg px-5 py-1 text-[18px] leading-6 tracking-[0.2em] whitespace-nowrap bigwin-display text-[color:var(--bigwin-ink-muted)] [background-image:var(--bigwin-gold)] [box-shadow:var(--shadow-md)] max-md:-top-3 max-md:px-3 max-md:py-0.5 max-md:text-[13px] max-md:leading-5"
          >
            SEATING CHART
          </div>
          {viewport}
          <div className="pointer-events-none absolute inset-1.5 [&>*]:pointer-events-auto">{props.detail}</div>
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1">
          {viewport}
          {props.detail}
        </div>
      )}
    </div>
  );
}

/** 地標的底色與字色：預設 --muted；尾牙主題的舞台淡金、出入口紅底（2.3.2） */
function landmarkClasses(label: string, bigwin: boolean): string {
  if (bigwin && label === '舞台') return 'text-[color:var(--bigwin-stage-foreground)] [background-image:var(--bigwin-stage)]';
  if (bigwin && label === '出入口') return 'type-sm-medium text-[color:var(--bigwin-plate-foreground)] [background-image:var(--bigwin-plate)]';
  return 'bg-muted type-sm-medium text-muted-foreground';
}

/**
 * 暫存區（2.1.12、D-027）：和地標相同的底色與圓角，最上面是標題「暫存區」；暫存的桌依移入的先後由上往下排，
 * 和同一欄的桌次同樣的列距。沒有桌時中間是「把桌子拖到這裡暫放」。整個區域是拖桌子的放置目標（data-drop="staging"）。
 */
function StagingZone({
  zone,
  bandHeight,
  tables,
  rowHeight,
  firstTop,
  mode,
  scale,
  selected,
  hit,
  draggable,
  onOpen,
}: {
  zone: { left: number; top: number; width: number; height: number };
  bandHeight: number;
  tables: readonly TableFace[];
  rowHeight: number;
  firstTop: number;
  mode: TableMode;
  scale: number;
  selected: SeatMapProps['selected'];
  hit: SeatMapProps['hit'];
  draggable: boolean;
  onOpen: (tableId: number) => void;
}) {
  const over = useDragState((s) => s.target?.kind === 'staging' && !s.blocked);
  return (
    <div
      role="region"
      aria-label="暫存區"
      data-drop={dropAttr.staging}
      className={cn(
        'absolute rounded-lg bg-muted',
        over ? 'border border-primary [box-shadow:var(--shadow-md)]' : 'border border-transparent',
      )}
      style={{ left: zone.left, top: zone.top, width: zone.width, height: zone.height }}
    >
      <div className="grid place-items-center type-sm-medium text-muted-foreground" style={{ height: bandHeight }}>
        暫存區
      </div>
      {tables.length === 0 ? (
        <div className="absolute inset-x-3 grid place-items-center text-center type-xs-regular text-muted-foreground" style={{ top: bandHeight, bottom: 0 }}>
          把桌子拖到這裡暫放
        </div>
      ) : null}
      {tables.map((info, i) => (
        <MapTable
          key={info.id}
          info={info}
          x={ZONE_PAD}
          y={firstTop + i * rowHeight}
          mode={mode}
          scale={scale}
          selected={selected === info.id}
          hit={hit?.tableIds.includes(info.id) ?? false}
          draggable={draggable}
          onOpen={() => onOpen(info.id)}
        />
      ))}
    </div>
  );
}
