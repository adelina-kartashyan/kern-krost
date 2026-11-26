"use client";

import { useMemo, useState } from "react";
import { products } from "@/data/products";
import { hoursFor } from "@/data/site";
import { BASE, dateValue, seedOrders } from "@/lib/bakery";
import { cx, formatPrice } from "@/lib/format";
import { useStore, type PickupOrder } from "@/lib/store";
import { Select } from "@/components/ui/Select";
import { ScreenHead } from "./AdminApp";
import { Kpi } from "./BakeList";
import { addDays, ordersFor, reservedFor } from "./data";
import shared from "./admin.module.css";
import own from "./Sales.module.css";

/** Shared bakery-view styles plus this screen’s own. */
const styles = { ...shared, ...own };

type Period = "today" | "week" | "lastWeek" | "month" | "lastMonth";

const PERIODS: { value: Period; label: string; hint: string }[] = [
  { value: "today", label: "Today", hint: "vs the same day last week" },
  { value: "week", label: "This week", hint: "vs last week" },
  { value: "lastWeek", label: "Last week", hint: "vs the week before" },
  { value: "month", label: "This month", hint: "week by week vs last month" },
  { value: "lastMonth", label: "Last month", hint: "week by week vs the month before" },
];

/** Two series, validated for colour-blind separation (dataviz palette check). */
const C_NOW = "#8a4a12";
const C_PREV = "#d9971c";

const euro = (n: number) => formatPrice(Math.round(n));
const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : 0);

type Bucket = { key: string; label: string; current: number | null; previous: number; note?: string; partial?: boolean };

export function Sales({ now }: { now: Date }) {
  const { admin, orders, lastOrder } = useStore();
  const [period, setPeriod] = useState<Period>("week");
  const today = dateValue(now);

  const real = useMemo(() => {
    const list = [...orders];
    if (lastOrder && !list.some((o) => o.number === lastOrder.number)) list.unshift(lastOrder);
    return list;
  }, [orders, lastOrder]);

  /** Orders that count as sales on a day: not cancelled, not a no-show. Future days have none yet. */
  const dayOrders = useMemo(() => {
    const cache = new Map<string, PickupOrder[]>();
    return (d: Date): PickupOrder[] => {
      const v = dateValue(d);
      if (v > today) return [];
      const hit = cache.get(v);
      if (hit) return hit;
      const list =
        v === today
          ? ordersFor(v, real, admin, now).filter((o) => o.stage !== "cancelled" && !o.noShow)
          : [...seedOrders(v), ...real.filter((o) => o.date === v && !o.cancelledAt && !o.noShow)];
      cache.set(v, list);
      return list;
    };
  }, [today, real, admin, now]);

  const sum = (list: PickupOrder[]) => list.reduce((s, o) => s + o.total, 0);
  const range = (from: Date, days: number) => Array.from({ length: days }, (_, i) => addDays(from, i));

  /* ----- Work out the period, its comparison and the chart buckets ----- */
  const { days, prevDays, buckets, title, compareLabel } = useMemo(() => {
    const monday = addDays(now, -((now.getDay() + 6) % 7));
    const dayLabel = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short" });

    if (period === "today") {
      const prev = addDays(now, -7);
      const { open, close } = hoursFor(now.getDay());
      const hourOf = (o: PickupOrder) => Number(o.slot.slice(0, 2));
      const hours = Array.from({ length: close - Math.max(open, 7) }, (_, i) => Math.max(open, 7) + i);
      const cur = dayOrders(now);
      const old = dayOrders(prev);
      return {
        days: [now],
        prevDays: [prev],
        title: "Order revenue by pickup hour",
        compareLabel: `Last ${dayLabel(prev)}`,
        buckets: hours.map<Bucket>((h) => ({
          key: String(h),
          label: `${String(h).padStart(2, "0")}`,
          current: sum(cur.filter((o) => hourOf(o) === h)),
          previous: sum(old.filter((o) => hourOf(o) === h)),
        })),
      };
    }

    if (period === "week" || period === "lastWeek") {
      const start = period === "week" ? monday : addDays(monday, -7);
      const cur = range(start, 7);
      const prev = range(addDays(start, -7), 7);
      return {
        days: cur,
        prevDays: prev,
        title: "Order revenue by day",
        compareLabel: period === "week" ? "Last week" : "Week before",
        buckets: cur.map<Bucket>((d, i) => ({
          key: dateValue(d),
          label: dateValue(d) === today ? "Today" : dayLabel(d),
          current: dateValue(d) > today ? null : sum(dayOrders(d)),
          partial: dateValue(d) === today,
          previous: sum(dayOrders(prev[i])),
        })),
      };
    }

    // Month: week 1 = days 1–7, week 2 = 8–14 … week 5 = 29–end, compared with the same weeks of the month before
    const first = period === "month" ? new Date(now.getFullYear(), now.getMonth(), 1) : new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevFirst = new Date(first.getFullYear(), first.getMonth() - 1, 1);
    const len = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const cur = range(first, len(first));
    const prev = range(prevFirst, len(prevFirst));
    const weekOf = (d: Date) => Math.min(4, Math.floor((d.getDate() - 1) / 7));
    const monthName = (d: Date) => d.toLocaleDateString("en-GB", { month: "long" });
    return {
      days: cur,
      prevDays: prev,
      title: `${monthName(first)}, week by week`,
      compareLabel: monthName(prevFirst),
      buckets: [0, 1, 2, 3, 4].map<Bucket>((w) => {
        const inWeek = cur.filter((d) => weekOf(d) === w);
        const started = inWeek.some((d) => dateValue(d) <= today);
        const from = w * 7 + 1;
        const to = w === 4 ? len(first) : from + 6;
        const partial = started && inWeek.some((d) => dateValue(d) > today);
        return {
          key: `w${w}`,
          label: `Wk ${w + 1}`,
          note: `${from}–${to} ${first.toLocaleDateString("en-GB", { month: "short" })}${partial ? ", so far" : ""}`,
          current: started ? sum(inWeek.flatMap(dayOrders)) : null,
          partial,
          previous: sum(prev.filter((d) => weekOf(d) === w).flatMap(dayOrders)),
        };
      }),
    };
  }, [period, now, today, dayOrders]);

  /* ----- KPIs for the period ----- */
  const periodOrders = days.flatMap(dayOrders);
  // Compare like with like: only as many previous days as this period has had so far
  const elapsed = days.filter((d) => dateValue(d) <= today).length;
  const prevOrders = prevDays.slice(0, Math.min(prevDays.length, elapsed)).flatMap(dayOrders);
  const revenue = sum(periodOrders);
  const prevRevenue = sum(prevOrders);
  const avg = periodOrders.length ? revenue / periodOrders.length : 0;
  const reserved = reservedFor(periodOrders.map((o) => ({ ...o, stage: "placed" })) as never);
  const ranked = products
    .map((p) => ({ p, n: reserved[p.id] ?? 0 }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);
  const best = ranked[0];
  const change = pct(revenue, prevRevenue);
  // "last Thu", "last week", "week before", "October"
  const cmp = /^(Last|Week)/.test(compareLabel) ? compareLabel[0].toLowerCase() + compareLabel.slice(1) : compareLabel;
  const periodName = PERIODS.find((p) => p.value === period)!.label.toLowerCase();

  // Today only: what's on the shelf now
  const due = periodOrders.filter((o) => o.payment === "at-pickup" && (o as { stage?: string }).stage !== "collected").reduce((s, o) => s + o.total, 0);
  const soldOut = products.filter((p) => !p.hidden && p.stock === 0);
  const leftover = products
    .filter((p) => !p.hidden && p.stock > 0)
    .map((p) => ({ p, left: p.stock, baked: BASE[p.id].stock + (reserved[p.id] ?? 0) }));
  const leftTotal = leftover.reduce((s, r) => s + r.left, 0);

  return (
    <section className={styles.screen} aria-labelledby="sales-title">
      <ScreenHead title="Sales" sub="Pickup orders through the website. Walk-in sales come from the till.">
        <Select
          ariaLabel="Period"
          size="sm"
          className={styles.toolSelect}
          value={period}
          onChange={(v) => setPeriod(v as Period)}
          options={PERIODS}
        />
      </ScreenHead>

      <div className={styles.kpis}>
<Kpi label={`Orders ${periodName}`} value={periodOrders.length} hint={`${prevOrders.length} ${/^(Last|Week)/.test(compareLabel) ? cmp : `in ${cmp}`}`} />
        <Kpi
          label="Order revenue"
          value={formatPrice(revenue)}
          hint={prevRevenue ? `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs ${cmp}` : undefined}
          strong
        />
        {period === "today" ? (
          <Kpi label="Still to pay at pickup" value={formatPrice(due)} />
        ) : (
          <Kpi label="Average order" value={formatPrice(avg)} hint={`${elapsed} ${elapsed === 1 ? "day" : "days"} of sales`} />
        )}
        <Kpi label="Best seller" value={best ? best.p.name : "—"} hint={best ? `${best.n} loaves` : undefined} />
      </div>

      <div className={styles.salesGrid}>
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className="t-label-md-bold">{title}</h2>
            <div className={styles.legend} aria-hidden="true">
              <span className="t-label-sm">
                <i style={{ background: C_NOW }} />
                {PERIODS.find((p) => p.value === period)!.label}
              </span>
              <span className="t-label-sm">
                <i style={{ background: C_PREV }} />
                {compareLabel}
              </span>
              {buckets.some((b) => b.partial && b.current !== null) && (
                <span className="t-label-sm">
                  <i className={styles.swatchPartial} />
                  Still in progress
                </span>
              )}
            </div>
          </div>
          <CompareChart data={buckets} nowLabel={PERIODS.find((p) => p.value === period)!.label} prevLabel={compareLabel} />
        </div>

        {period === "today" ? (
          <div className={styles.panel}>
            <h2 className="t-label-md-bold">Sold out</h2>
            {soldOut.length ? (
              <ul className={styles.plain}>
                {soldOut.map((p) => (
                  <li key={p.id} className="t-label-md">
                    {p.name}
                    <span className={cx(styles.muted, "t-label-sm")}> · bake more tomorrow?</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={cx(styles.muted, "t-label-sm")}>Nothing sold out yet today.</p>
            )}

            <h2 className={cx(styles.panelSub, "t-label-md-bold")}>Left on the shelf · {leftTotal} loaves</h2>
            <ul className={styles.bars}>
              {leftover.map(({ p, left, baked }) => (
                <li key={p.id}>
                  <span className="t-label-sm">{p.name}</span>
                  <span className={styles.leftBar} aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (left / Math.max(baked, left)) * 100)}%` }} />
                  </span>
                  <span className={cx(styles.cellNum, "t-label-sm")}>
                    {left}/{Math.max(baked, left)}
                  </span>
                </li>
              ))}
            </ul>
            <p className={cx(styles.muted, "t-label-sm")}>Unsold loaves go to the Tafel food bank at closing.</p>
          </div>
        ) : (
          <div className={styles.panel}>
            <h2 className="t-label-md-bold">Best sellers · {periodName}</h2>
            <ul className={styles.bars}>
              {ranked.slice(0, 8).map(({ p, n }) => (
                <li key={p.id}>
                  <span className="t-label-sm">{p.name}</span>
                  <span className={styles.leftBar} aria-hidden="true">
                    <span style={{ width: `${(n / (ranked[0]?.n || 1)) * 100}%` }} />
                  </span>
                  <span className={cx(styles.cellNum, "t-label-sm")}>{n}</span>
                </li>
              ))}
            </ul>
            <p className={cx(styles.muted, "t-label-sm")}>Loaves reserved online in this period.</p>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Grouped bars: this period (brown) next to the comparison (gold). One axis,
 * 4px rounded tops, 2px gap between the pair, hover/focus tooltip with both
 * values, and a table for screen readers. Days still to come show no bar.
 */
function CompareChart({ data, nowLabel, prevLabel }: { data: Bucket[]; nowLabel: string; prevLabel: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...data.map((d) => Math.max(d.current ?? 0, d.previous)));
  const step = max > 2000 ? 1000 : max > 800 ? 500 : max > 300 ? 200 : 100;
  const nice = Math.ceil(max / step) * step;
  const ticks = [0, nice / 2, nice];
  const H = 200;

  return (
    <figure className={styles.chart}>
      <div className={styles.chartPlot} style={{ height: H }}>
        {ticks.map((t) => (
          <span key={t} className={cx(styles.gridLine, "t-label-sm")} style={{ bottom: `${(t / nice) * 100}%` }}>
            <span>{euro(t)}</span>
          </span>
        ))}
        <div className={styles.barRow} style={{ gridTemplateColumns: `repeat(${data.length}, 1fr)` }}>
          {data.map((d) => {
            const on = hover === d.key;
            const hc = d.current === null ? 0 : (d.current / nice) * 100;
            const hp = (d.previous / nice) * 100;
            const delta = d.current !== null && d.previous ? pct(d.current, d.previous) : null;
            return (
              <button
                key={d.key}
                type="button"
                className={cx(styles.barHit, on && styles.barHitOn)}
                onMouseEnter={() => setHover(d.key)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(d.key)}
                onBlur={() => setHover(null)}
                aria-label={`${d.label}${d.note ? ` (${d.note})` : ""}: ${nowLabel} ${d.current === null ? "no sales yet" : euro(d.current)}, ${prevLabel} ${euro(d.previous)}`}
              >
                <span className={styles.pair}>
                  <span
                    className={cx(styles.bar2, d.current === null && styles.barEmpty, d.partial && styles.barPartial)}
                    style={{ height: `${hc}%`, background: d.partial ? undefined : C_NOW }}
                  />
                  <span className={styles.bar2} style={{ height: `${hp}%`, background: C_PREV }} />
                </span>
                {on && (
                  <span className={cx(styles.tip, styles.tip2, "t-label-sm")} style={{ bottom: `calc(${Math.max(hc, hp)}% + 10px)` }}>
                    <strong>
                      {d.label}
                      {d.note ? ` · ${d.note}` : ""}
                    </strong>
                    <span>
                      <i style={{ background: C_NOW }} /> {nowLabel}: {d.current === null ? "—" : euro(d.current)}
                      {d.partial && !d.note ? " (so far)" : ""}
                    </span>
                    <span>
                      <i style={{ background: C_PREV }} /> {prevLabel}: {euro(d.previous)}
                    </span>
                    {delta !== null && (
                      <span className={styles.tipDelta}>
                        {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}%
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className={styles.barLabels} style={{ gridTemplateColumns: `repeat(${data.length}, 1fr)` }} aria-hidden="true">
        {data.map((d) => (
          <span key={d.key} className={cx("t-label-sm", d.label === "Today" && styles.todayLabel)}>
            {d.label}
            {d.partial && <em className={styles.soFar}>so far</em>}
          </span>
        ))}
      </div>
      <div className="sr-only">
      <table>
        <caption>
          Order revenue, {nowLabel} compared with {prevLabel}
        </caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">{nowLabel}</th>
            <th scope="col">{prevLabel}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">
                {d.label}
                {d.note ? ` (${d.note})` : ""}
              </th>
              <td>{d.current === null ? "—" : euro(d.current)}</td>
              <td>{euro(d.previous)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
