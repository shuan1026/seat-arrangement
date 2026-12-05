'use client';

// 主題橫幅右邊的「111」拉霸機（docs/spec/permissions.md 第 2.3 節「主題橫幅」、PRM-AC58，D-029）：開啟頁面時轉一次停在 1 1 1；
// 是按鈕「轉一次拉霸機」，按了三格由左到右依序停下，三格相同時中獎（金框閃光、噴亮片，1 1 1 另浮現「BIG WIN!」），停下後朗讀結果。
// 系統設定減少動態效果時不轉、不閃、不噴亮片。只是小遊戲，不碰任何資料，結果不記住。
// 測試掛勾：data-state（spinning／idle）、data-win、[data-bigwin-reel] 的 data-stopped、sparkles 與 bigwin-text、data-bigwin-slot-status。
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/components/ui/cn';

const SYMBOLS = ['1', '7', '♠', '♥', '♦', '♣'] as const;
const JACKPOT = ['1', '1', '1'];
/** 三格由左到右停下的時間（毫秒） */
const STOP_AT = [600, 900, 1200];
/** 轉動中換符號的間隔（毫秒） */
const TICK = 60;
/** 亮片與「BIG WIN!」留在畫面上的時間（毫秒） */
const CELEBRATE_MS = 1500;
/** 亮片：12 顆，往四周飛出 */
const SPARKLES = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const r = i % 2 ? 34 : 46;
  return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * 0.7), delay: (i % 3) * 60 };
});

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 約三分之一的機會直接是 1 1 1；否則三格各自抽 */
function draw(): string[] {
  if (Math.random() < 1 / 3) return [...JACKPOT];
  return [0, 1, 2].map(() => SYMBOLS[Math.min(SYMBOLS.length - 1, Math.floor(Math.random() * SYMBOLS.length))]!);
}

type Win = 'jackpot' | 'match' | null;

export function BigwinSlot() {
  const [faces, setFaces] = useState<string[]>(JACKPOT);
  const [stopped, setStopped] = useState([true, true, true]);
  const [spinning, setSpinning] = useState(false);
  const [win, setWin] = useState<Win>(null);
  const [celebrate, setCelebrate] = useState<{ kind: Win; sparkles: boolean } | null>(null);
  const [status, setStatus] = useState('');
  const timers = useRef<number[]>([]);
  const spinningRef = useRef(false);

  const clearTimers = () => {
    for (const t of timers.current) {
      window.clearTimeout(t);
      window.clearInterval(t);
    }
    timers.current = [];
  };

  const land = useCallback((result: string[], announce: boolean, reduced: boolean) => {
    spinningRef.current = false;
    setSpinning(false);
    const same = result[0] === result[1] && result[1] === result[2];
    const kind: Win = same ? (result[0] === '1' ? 'jackpot' : 'match') : null;
    // 開啟頁面那一次停在 1 1 1 不算中獎，不發光、不朗讀
    setWin(announce ? kind : null);
    if (announce) setStatus(`${result.join('、')}${same ? '，中獎！' : ''}`);
    if (kind && announce) {
      setCelebrate({ kind, sparkles: !reduced });
      timers.current.push(window.setTimeout(() => setCelebrate(null), CELEBRATE_MS));
    }
  }, []);

  const spin = useCallback(
    (result: string[], announce: boolean) => {
      if (spinningRef.current) return;
      clearTimers();
      setWin(null);
      setCelebrate(null);
      if (prefersReducedMotion()) {
        setFaces(result);
        setStopped([true, true, true]);
        land(result, announce, true);
        return;
      }
      spinningRef.current = true;
      setSpinning(true);
      const done = [false, false, false];
      setStopped([...done]);
      // 轉動中依序換符號（不用 Math.random，結果只由 draw 決定）
      let tick = 0;
      timers.current.push(
        window.setInterval(() => {
          tick += 1;
          setFaces((cur) => cur.map((f, i) => (done[i] ? f : SYMBOLS[(tick + i * 2) % SYMBOLS.length]!)));
        }, TICK),
      );
      STOP_AT.forEach((ms, i) => {
        timers.current.push(
          window.setTimeout(() => {
            done[i] = true;
            setFaces((cur) => cur.map((f, j) => (j === i ? result[i]! : f)));
            setStopped([...done]);
            if (i === STOP_AT.length - 1) {
              clearTimers();
              land(result, announce, false);
            }
          }, ms),
        );
      });
    },
    [land],
  );

  // 開啟頁面時轉一次，停在 1 1 1，不朗讀；減少動態效果時不轉
  useEffect(() => {
    // 等第一次繪製後再開始轉（不在 effect 裡直接改狀態）
    const start = window.setTimeout(() => {
      if (!prefersReducedMotion()) spin(JACKPOT, false);
    }, 0);
    return () => {
      window.clearTimeout(start);
      clearTimers();
      spinningRef.current = false;
    };
  }, [spin]);

  return (
    <div className="relative shrink-0 max-md:hidden">
      <button
        type="button"
        aria-label="轉一次拉霸機"
        data-bigwin-decor="reels"
        data-state={spinning ? 'spinning' : 'idle'}
        data-win={win ? 'true' : undefined}
        onClick={() => spin(draw(), true)}
        className={cn(
          'block cursor-pointer rounded-[10px] p-1 outline-none transition-[filter] duration-150 [background-image:var(--bigwin-gold)] hover:brightness-110 focus-visible:focus-ring',
          win ? 'bigwin-slot-win' : '[box-shadow:var(--shadow-md)]',
        )}
      >
        <span className="flex gap-1 rounded-[7px] bg-[color:var(--bigwin-ink)] p-1">
          {faces.map((face, i) => (
            <span key={i} data-bigwin-reel data-stopped={stopped[i] ? 'true' : undefined} className="bigwin-reel overflow-hidden">
              <span
                // 轉動中符號上下晃動、模糊；停下時往下跳一下（key 換掉讓動畫重播）
                key={stopped[i] ? `stop-${face}` : 'spin'}
                className={cn(
                  'block',
                  stopped[i] ? 'bigwin-reel-land' : 'bigwin-reel-spin',
                  (face === '♥' || face === '♦') && 'text-[color:var(--bigwin-ink-muted)] [-webkit-text-stroke:0]',
                )}
              >
                {face}
              </span>
            </span>
          ))}
        </span>
      </button>
      {celebrate?.sparkles ? (
        <span aria-hidden data-bigwin-decor="sparkles" className="pointer-events-none absolute inset-0">
          {SPARKLES.map((s, i) => (
            <span
              key={i}
              className="bigwin-sparkle"
              style={{ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, animationDelay: `${s.delay}ms` } as CSSProperties}
            />
          ))}
        </span>
      ) : null}
      {celebrate?.kind === 'jackpot' ? (
        <span
          aria-hidden
          data-bigwin-decor="bigwin-text"
          className="pointer-events-none absolute top-1/2 right-full mr-3 -translate-y-1/2 whitespace-nowrap bigwin-bigwin-text"
        >
          BIG WIN!
        </span>
      ) : null}
      <span role="status" data-bigwin-slot-status className="sr-only">
        {status}
      </span>
    </div>
  );
}
