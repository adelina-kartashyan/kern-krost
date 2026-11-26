"use client";

import { useMemo, useRef, useState } from "react";
import { products, type Product } from "@/data/products";
import { hoursFor } from "@/data/site";
import { BASE, dateValue } from "@/lib/bakery";
import { asset, cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Select } from "@/components/ui/Select";
import { Stepper } from "@/components/ui/Stepper";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { ScreenHead } from "./AdminApp";
import { addDays, dayName, longDate, ordersFor, reservedFor } from "./data";
import shared from "./admin.module.css";
import own from "./BakeList.module.css";

/** Shared bakery-view styles plus this screen’s own. */
const styles = { ...shared, ...own };

/** Walk-in loaves default to a share of the usual daily bake. */
const defaultShelf = (id: string) => Math.max(2, Math.round(BASE[id].stock * 0.8));

export function BakeList({ now }: { now: Date }) {
  const { admin, setAdmin, orders, lastOrder } = useStore();
  const [offset, setOffset] = useState("1");
  const date = dateValue(addDays(now, Number(offset)));

  const real = useMemo(() => {
    const list = [...orders];
    if (lastOrder && !list.some((o) => o.number === lastOrder.number)) list.unshift(lastOrder);
    return list;
  }, [orders, lastOrder]);
  const pre = useMemo(() => reservedFor(ordersFor(date, real, admin, now)), [date, real, admin, now]);

  const rows = products
    .filter((p) => !p.hidden)
    .map((p) => {
      const shelf = admin.shelf[p.id] ?? defaultShelf(p.id);
      return { p, pre: pre[p.id] ?? 0, shelf, total: (pre[p.id] ?? 0) + shelf };
    });
  const sum = (k: "pre" | "shelf" | "total") => rows.reduce((s, r) => s + r[k], 0);

  const dayOptions = [1, 2, 3].map((n) => {
    const d = dateValue(addDays(now, n));
    return { value: String(n), label: `${dayName(d, now)}`, hint: longDate(d) };
  });

  return (
    <section className={cx(styles.screen, styles.printable)} aria-labelledby="bake-title">
      <ScreenHead title="Bake list" sub={`${longDate(date)} · ovens on at 4 am · pre-orders close the evening before`}>
        <Select ariaLabel="Bake day" size="sm" className={styles.toolSelect} value={offset} onChange={setOffset} options={dayOptions} />
        <button type="button" className={cx(styles.secondaryBtn, "t-label-md-bold")} onClick={() => window.print()}>
          Print
        </button>
      </ScreenHead>

      <div className={styles.kpis}>
        <Kpi label="Pre-ordered" value={sum("pre")} />
        <Kpi label="For the shelf" value={sum("shelf")} />
        <Kpi label="Total to bake" value={sum("total")} strong />
      </div>

      <OvenPlan rows={rows} date={date} />

      <div className={styles.table} role="table" aria-label="What to bake">
        <div className={cx(styles.tr, styles.trBake, styles.th, "t-label-sm")} role="row">
          <span role="columnheader">Bread</span>
          <span role="columnheader">Pre-ordered</span>
          <span role="columnheader">Shelf (walk-ins)</span>
          <span role="columnheader">Total</span>
        </div>
        {rows.map(({ p, pre: n, shelf, total }) => (
          <div key={p.id} className={cx(styles.tr, styles.trBake)} role="row">
            <span className={styles.prod} role="cell">
              <img src={asset(p.image)} alt="" width={56} height={42} />
              <span>
                <strong className="t-label-md-bold">{p.name}</strong>
                <span className={cx(styles.muted, "t-label-sm")}>{p.weight}</span>
              </span>
            </span>
            <span role="cell" className={styles.cellNum} data-label="Pre-ordered">
              <span className="t-label-md-bold">{n}</span>
            </span>
            <span role="cell" data-label="Shelf (walk-ins)" className={styles.cellStepper}>
              <Stepper
                size="sm"
                label={`${p.name} for the shelf`}
                value={shelf}
                min={0}
                max={99}
                onChange={(v) => setAdmin({ shelf: { ...admin.shelf, [p.id]: v } })}
              />
            </span>
            <span role="cell" className={styles.cellNum} data-label="Total">
              <strong className={cx(styles.total, "t-heading-h8")}>{total}</strong>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Kpi({ label, value, hint, strong }: { label: string; value: string | number; hint?: string; strong?: boolean }) {
  return (
    <div className={cx(styles.kpi, strong && styles.kpiStrong)}>
      <span className="t-label-sm">{label}</span>
      <strong className="t-heading-h7">{value}</strong>
      {hint && <span className={cx(styles.kpiHint, "t-label-sm")}>{hint}</span>}
    </div>
  );
}

/* ---------- Oven plan: the bake list laid out on tomorrow morning's clock ---------- */

/** How each bread goes through the stone oven: units per load and minutes per load. Rye first (hottest), sweet last. */
const OVEN: Record<string, { perLoad: number; minutes: number; order: number }> = {
  roggenbrot: { perLoad: 16, minutes: 60, order: 1 },
  vollkornbrot: { perLoad: 16, minutes: 55, order: 2 },
  sauerteigbrot: { perLoad: 16, minutes: 45, order: 3 },
  "seeded-sourdough": { perLoad: 16, minutes: 45, order: 4 },
  dinkelbrot: { perLoad: 16, minutes: 45, order: 5 },
  kuerbisbrot: { perLoad: 16, minutes: 40, order: 6 },
  broetchen: { perLoad: 20, minutes: 20, order: 7 },
  zimtschnecken: { perLoad: 12, minutes: 25, order: 8 },
};
const DECKS = 3; // three-deck stone oven
const RELOAD = 5; // minutes to unload and reload
const START = 4 * 60; // ovens on at 4 am

const grams = (w: string) => (/kg/.test(w) ? parseFloat(w) * 1000 : parseFloat(w));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;

type Load = { p: Product; n: number; start: number; end: number; index: number; of: number; deck: number };

function OvenPlan({ rows, date }: { rows: { p: Product; total: number }[]; date: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const showTip = (el: HTMLElement, text: string) => {
    const p = panelRef.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // keep the tooltip inside the card
    if (p) setTip({ text, x: Math.min(p.width - 130, Math.max(130, r.left + r.width / 2 - p.left)), y: r.top - p.top });
  };
  const open = hoursFor(new Date(`${date}T12:00:00`).getDay()).open * 60;

  // Split each bread into oven loads, in oven order
  // Each load goes into whichever deck frees up first
  const loads: Load[] = [];
  const free = Array.from({ length: DECKS }, () => START);
  for (const { p, total } of [...rows].sort((a, b) => (OVEN[a.p.id]?.order ?? 9) - (OVEN[b.p.id]?.order ?? 9))) {
    const spec = OVEN[p.id] ?? { perLoad: 16, minutes: 45, order: 9 };
    const count = Math.ceil(total / spec.perLoad);
    for (let i = 0; i < count; i++) {
      const n = i === count - 1 ? total - spec.perLoad * (count - 1) : spec.perLoad;
      const deck = free.indexOf(Math.min(...free));
      const start = free[deck];
      loads.push({ p, n, start, end: start + spec.minutes, index: i + 1, of: count, deck });
      free[deck] = start + spec.minutes + RELOAD;
    }
  }
  const lastOut = loads.length ? Math.max(...loads.map((l) => l.end)) : START;
  const spare = open - lastOut;
  const end = Math.max(open + 60, lastOut + 20);
  const x = (m: number) => ((m - START) / (end - START)) * 100;
  const hours = Array.from({ length: Math.floor((end - START) / 60) + 1 }, (_, i) => START + i * 60);

  // Tonight's mix (dough ≈ 115% of baked weight; flour ≈ 58% of dough; starter 20% of flour)
  const dough = rows.reduce((s, r) => s + grams(r.p.weight) * 1.15 * r.total, 0) / 1000;
  const flour = dough * 0.58;
  const water = dough * 0.36;
  const starter = flour * 0.2;
  const kg = (n: number) => `${n.toFixed(n < 10 ? 1 : 0)} kg`;

  return (
    <div ref={panelRef} className={cx(styles.panel, styles.ovenPanel)}>
      {tip && (
        <span className={cx(styles.floatTip, "t-label-sm")} style={{ left: tip.x, top: tip.y }} role="status">
          {tip.text}
        </span>
      )}
      <div className={styles.panelHead}>
        <div>
          <h2 className="t-label-md-bold">Oven plan</h2>
          <p className={cx(styles.muted, "t-label-sm")}>
            {loads.length} loads across the {DECKS} decks of the stone oven, rye first · updates as you change the shelf numbers
          </p>
        </div>
        <span className={cx(styles.ovenVerdict, spare < 0 && styles.ovenLate, "t-label-md-bold")} role="status">
          {spare >= 0
            ? `Last load out ${hhmm(lastOut)} · ${spare} min before we open`
            : `Runs ${-spare} min past opening (${hhmm(open)}): bake less or start earlier`}
        </span>
      </div>

      <ScrollArea axis="x" className={styles.ovenScroll} aria-label="Oven timeline">
        <div className={styles.oven}>
          <div className={styles.ovenTrack} style={{ height: DECKS * 52 + 12 }}>
            {hours.map((h) => (
              <span key={h} className={styles.ovenHourLine} style={{ left: `${x(h)}%` }} aria-hidden="true" />
            ))}
            {Array.from({ length: DECKS }, (_, d) => (
              <span key={d} className={cx(styles.ovenDeck, "t-label-sm")} style={{ top: 6 + d * 52 }} aria-hidden="true">
                Deck {d + 1}
              </span>
            ))}
            {loads.map((l, i) => (
              <button
                key={i}
                type="button"
                className={cx(styles.ovenLoad, i % 2 === 1 && styles.ovenLoadAlt, hover === i && styles.ovenLoadOn)}
                style={{ left: `${x(l.start)}%`, width: `${x(l.end) - x(l.start)}%`, top: 6 + l.deck * 52, height: 46 }}
                onMouseEnter={(e) => {
                  setHover(i);
                  showTip(e.currentTarget, `${hhmm(l.start)}–${hhmm(l.end)} · ${l.n} × ${l.p.name}${l.of > 1 ? ` · load ${l.index}/${l.of}` : ""} · deck ${l.deck + 1}`);
                }}
                onMouseLeave={() => {
                  setHover(null);
                  setTip(null);
                }}
                onFocus={(e) => {
                  setHover(i);
                  showTip(e.currentTarget, `${hhmm(l.start)}–${hhmm(l.end)} · ${l.n} × ${l.p.name} · deck ${l.deck + 1}`);
                }}
                onBlur={() => {
                  setHover(null);
                  setTip(null);
                }}
                aria-label={`${hhmm(l.start)} to ${hhmm(l.end)}: ${l.n} ${l.p.name}, load ${l.index} of ${l.of}`}
              >
                <span className={styles.ovenName}>{l.p.name}</span>
                <span className={styles.ovenCount}>×{l.n}</span>
              </button>
            ))}
            <span className={styles.ovenOpen} style={{ left: `${x(open)}%` }}>
              <span className="t-label-sm">Doors open {hhmm(open)}</span>
            </span>
          </div>
          <div className={styles.ovenHours} aria-hidden="true">
            {hours.map((h) => (
              <span key={h} className="t-label-sm" style={{ left: `${x(h)}%` }}>
                {hhmm(h)}
              </span>
            ))}
          </div>
        </div>
      </ScrollArea>

      <div className={styles.mix}>
        <span className={cx(styles.mixTitle, "t-label-sm")}>Tonight&apos;s mix</span>
        <span className="t-label-md">
          <strong>{kg(dough)}</strong> dough
        </span>
        <span className="t-label-md">
          <strong>{kg(flour)}</strong> flour
        </span>
        <span className="t-label-md">
          <strong>{kg(water)}</strong> water
        </span>
        <span className="t-label-md">
          <strong>{kg(starter)}</strong> starter
        </span>
      </div>
    </div>
  );
}
