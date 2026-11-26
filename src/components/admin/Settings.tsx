"use client";

import { useRef, useState } from "react";
import { ROLE_LABEL, STAFF } from "@/data/staff";
import { dateValue, slotRules, type AdminState, type DayHours } from "@/lib/bakery";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Select } from "@/components/ui/Select";
import { ScreenHead } from "./AdminApp";
import { addDays, dayName, longDate, slotsFor } from "./data";
import shared from "./admin.module.css";
import own from "./Settings.module.css";

/** Shared bakery-view styles plus this screen’s own. */
const styles = { ...shared, ...own };

const GROUPS: { id: keyof AdminState["hours"]; label: string }[] = [
  { id: "weekdays", label: "Monday – Friday" },
  { id: "saturday", label: "Saturday" },
  { id: "sunday", label: "Sunday" },
];
const hourOptions = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => {
    const h = from + i;
    return { value: String(h), label: `${String(h).padStart(2, "0")}:00` };
  });

export function Settings({ now }: { now: Date }) {
  const { admin, setAdmin, resetAdmin } = useStore();
  const [closeDay, setCloseDay] = useState(dateValue(now));
  const [confirmReset, setConfirmReset] = useState(false);

  const setHours = (id: keyof AdminState["hours"], next: DayHours) => setAdmin({ hours: { ...admin.hours, [id]: next } });
  const toggleSlot = (key: string) =>
    setAdmin({ closed: admin.closed.includes(key) ? admin.closed.filter((k) => k !== key) : [...admin.closed, key] });

  const days = Array.from({ length: 7 }, (_, i) => dateValue(addDays(now, i)));
  const closedHere = admin.closed.filter((k) => k.startsWith(`${closeDay}|`)).length;

  return (
    <section className={styles.screen} aria-labelledby="settings-title">
      <ScreenHead title="Settings" sub="Opening hours and pickup slots. The shop, checkout and footer follow these." />

      <div className={styles.settingsGrid}>
        <WeekGlance days={days} now={now} capacity={admin.capacity} closed={admin.closed} onPickDay={setCloseDay} />

        <div className={cx(styles.panel, styles.hoursPanel)}>
          <h2 className="t-label-md-bold">Opening hours</h2>
          <div className={styles.hoursList}>
            {GROUPS.map((g) => {
              const [open, close] = admin.hours[g.id];
              return (
                <div key={g.id} className={styles.hoursRow}>
                  <span className="t-label-md">{g.label}</span>
                  <Select
                    size="sm"
                    ariaLabel={`${g.label} opens`}
                    value={String(open)}
                    onChange={(v) => setHours(g.id, [Number(v), Math.max(close, Number(v) + 2)])}
                    options={hourOptions(5, 12)}
                  />
                  <span className={cx(styles.muted, "t-label-sm")} aria-hidden="true">
                    to
                  </span>
                  <Select
                    size="sm"
                    ariaLabel={`${g.label} closes`}
                    value={String(close)}
                    onChange={(v) => setHours(g.id, [open, Number(v)])}
                    options={hourOptions(open + 2, 21)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.panel}>
          <h2 className="t-label-md-bold">Pickup slots</h2>
          <div className={styles.fieldRow}>
            <Select
              label="Orders per 30-minute slot"
              value={String(admin.capacity)}
              onChange={(v) => setAdmin({ capacity: Number(v) })}
              options={[2, 3, 4, 5, 6, 8, 10, 12].map((n) => ({
                value: String(n),
                label: `${n} orders`,
                hint: n <= 3 ? "Quiet counter" : n >= 8 ? "Two people serving" : undefined,
              }))}
            />
          </div>
          <p className={cx(styles.muted, "t-label-sm")}>Once a slot has this many orders, customers see it as Full.</p>
        </div>

        <div className={cx(styles.panel, styles.panelWide)}>
          <div className={styles.panelHead}>
            <h2 className="t-label-md-bold">Close pickup slots</h2>
            <Select
              size="sm"
              ariaLabel="Day"
              className={styles.toolSelect}
              value={closeDay}
              onChange={setCloseDay}
              options={days.map((d) => ({ value: d, label: dayName(d, now), hint: longDate(d) }))}
            />
          </div>
          <p className={cx(styles.muted, "t-label-sm")}>
            Tap a time to close it (oven service, short-staffed). {closedHere ? `${closedHere} closed on this day.` : ""}
          </p>
          <div className={styles.slotGrid}>
            {slotsFor(closeDay).map((t) => {
              const key = `${closeDay}|${t}`;
              const closed = admin.closed.includes(key);
              return (
                <button
                  key={t}
                  type="button"
                  className={cx(styles.slotToggle, "t-label-md-bold")}
                  aria-pressed={closed}
                  aria-label={`${t} ${closed ? "closed" : "open"}`}
                  onClick={() => toggleSlot(key)}
                >
                  {t}
                  <span className="t-label-sm">{closed ? "Closed" : "Open"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.panel}>
          <h2 className="t-label-md-bold">Team</h2>
          <ul className={styles.team}>
            {STAFF.map((s) => (
              <li key={s.id}>
                <span className={styles.avatar} aria-hidden="true">
                  {s.name[0]}
                </span>
                <span className="t-label-md-bold">{s.name}</span>
                <span className={cx(styles.roleTag, s.role === "owner" && styles.roleOwner, "t-label-sm")}>{ROLE_LABEL[s.role]}</span>
                <span className={cx(styles.muted, "t-label-sm")}>PIN ••••</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.panel}>
          <h2 className="t-label-md-bold">Demo data</h2>
          <p className={cx(styles.muted, "t-label-sm")}>
            Put stock, prices, hours, slots and the board back to how they started. Customer orders stay.
          </p>
          {confirmReset ? (
            <div className={styles.cardActions}>
              <button type="button" className={cx(styles.ghostBtn, "t-label-sm")} onClick={() => setConfirmReset(false)}>
                Keep my changes
              </button>
              <button
                type="button"
                className={cx(styles.dangerBtn, "t-label-md-bold")}
                onClick={() => {
                  resetAdmin();
                  setConfirmReset(false);
                }}
              >
                Yes, reset
              </button>
            </div>
          ) : (
            <button type="button" className={cx(styles.secondaryBtn, "t-label-md-bold")} onClick={() => setConfirmReset(true)}>
              Reset demo data
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- The next 7 days as customers will see them: open hours + how full each pickup slot is ---------- */
const FIRST = 5; // 05:00
const LAST = 21; // 21:00
const RAMP = ["#f3e3c7", "#e3c08a", "#c48a45", "#8a4a12"]; // one hue, light → dark (sequential)

function WeekGlance({
  days,
  now,
  capacity,
  closed,
  onPickDay,
}: {
  days: string[];
  now: Date;
  capacity: number;
  closed: string[];
  onPickDay: (d: string) => void;
}) {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const showTip = (e: { currentTarget: HTMLElement }, text: string) => {
    const p = panelRef.current?.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    // keep the tooltip inside the card
    if (p) setTip({ text, x: Math.min(p.width - 130, Math.max(130, r.left + r.width / 2 - p.left)), y: r.top - p.top });
  };
  const span = (LAST - FIRST) * 2; // half hours
  const pos = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return ((h - FIRST) * 2 + (m ? 1 : 0)) / span;
  };
  const nowPos = ((now.getHours() + now.getMinutes() / 60 - FIRST) * 2) / span;
  const hours = Array.from({ length: (LAST - FIRST) / 2 + 1 }, (_, i) => FIRST + i * 2);

  return (
    <div ref={panelRef} className={cx(styles.panel, styles.panelWide, styles.glancePanel)}>
      {tip && (
        <span className={cx(styles.floatTip, "t-label-sm")} style={{ left: tip.x, top: tip.y }} role="status">
          {tip.text}
        </span>
      )}
      <div className={styles.panelHead}>
        <div>
          <h2 className="t-label-md-bold">Your week at a glance</h2>
          <p className={cx(styles.muted, "t-label-sm")}>Opening hours and how busy each pickup slot is. It changes as you edit the settings below.</p>
        </div>
        <div className={styles.legend} aria-hidden="true">
          <span className="t-label-sm">
            <i style={{ background: RAMP[0] }} />
            Quiet
          </span>
          <span className="t-label-sm">
            <i style={{ background: RAMP[2] }} />
            Busy
          </span>
          <span className="t-label-sm">
            <i className={styles.swatchFull} />
            Full
          </span>
          <span className="t-label-sm">
            <i className={styles.swatchClosed} />
            Closed
          </span>
        </div>
      </div>

      <ScrollArea axis="x" className={styles.glanceScroll}>
        <div className={styles.glance}>
          {days.map((d) => {
            const slots = slotsFor(d);
            const today = d === days[0];
            return (
              <div key={d} className={styles.glanceRow}>
                <button type="button" className={cx(styles.glanceDay, "t-label-sm")} onClick={() => onPickDay(d)} title="Close slots on this day">
                  <strong>{dayName(d, now)}</strong>
                  <span>{new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                </button>
                <div className={styles.glanceTrack}>
                  {slots.length > 0 && (
                    <span
                      className={styles.glanceOpen}
                      // 4px of breathing room on each side so the outline hugs the squares instead of cutting them
                      style={{
                        left: `calc(${pos(slots[0]) * 100}% - 4px)`,
                        width: `calc(${(pos(slots[slots.length - 1]) - pos(slots[0]) + 1 / span) * 100}% + 8px)`,
                      }}
                    />
                  )}
                  {slots.map((t) => {
                    const key = `${d}|${t}`;
                    const isClosed = closed.includes(key);
                    const load = slotRules.load(d, t);
                    const ratio = Math.min(1, load / capacity);
                    const full = load >= capacity;
                    const shade = RAMP[Math.min(RAMP.length - 1, Math.floor(ratio * RAMP.length))];
                    return (
                      <span
                        key={t}
                        className={cx(styles.glanceSlot, isClosed && styles.glanceClosed, full && !isClosed && styles.glanceFull)}
                        style={{ left: `${pos(t) * 100}%`, width: `${100 / span}%`, background: isClosed ? undefined : shade }}
                        onMouseEnter={(e) => showTip(e, `${dayName(d, now)} ${t} · ${isClosed ? "closed" : `${load}/${capacity} orders${full ? " · full" : ""}`}`)}
                        onMouseLeave={() => setTip(null)}
                        aria-label={`${dayName(d, now)} ${t}: ${isClosed ? "closed" : `${load} of ${capacity} orders`}`}
                        role="img"
                      >
                      </span>
                    );
                  })}
                  {today && nowPos > 0 && nowPos < 1 && <span className={styles.glanceNow} style={{ left: `${nowPos * 100}%` }} />}
                </div>
              </div>
            );
          })}
          <div className={styles.glanceRow} aria-hidden="true">
            <span />
            <div className={styles.glanceHours}>
              {hours.map((h) => (
                <span key={h} className="t-label-sm" style={{ left: `${((h - FIRST) / (LAST - FIRST)) * 100}%` }}>
                  {String(h).padStart(2, "0")}:00
                </span>
              ))}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
