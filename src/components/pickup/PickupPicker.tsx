"use client";

import { useEffect, useMemo, useState } from "react";
import { cx } from "@/lib/format";
import { nextAvailable, pickupDays, pickupSlots } from "@/lib/pickup";
import { useStore, type PickupChoice } from "@/lib/store";
import styles from "./PickupPicker.module.css";

type Props = {
  /** "compact" fits the cart drawer. */
  size?: "default" | "compact";
  error?: string;
  /** Called after a slot is chosen. */
  onPick?: (date: string, slot: string) => void;
  idPrefix?: string;
  /** Controlled mode (e.g. changing an existing order's time). Without it the cart's pickup in the store is used. */
  value?: PickupChoice | null;
  onChange?: (choice: PickupChoice) => void;
};

/** Day tabs + 30-minute slot grid. Full and past slots are disabled. Choice is saved in the store. */
export function PickupPicker({ size = "default", error, onPick, idPrefix = "pickup", value, onChange }: Props) {
  const store = useStore();
  const controlled = onChange !== undefined;
  const pickup = controlled ? value ?? null : store.pickup;
  const setPickup = controlled ? onChange : store.setPickup;
  // Time-dependent data is computed after mount so server and client HTML match.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const days = useMemo(() => (now ? pickupDays(now) : []), [now]);
  const first = useMemo(() => (now ? nextAvailable(now) : null), [now]);
  const [day, setDay] = useState<string | null>(null);

  // Start on the saved day, otherwise on the first day that still has slots.
  useEffect(() => {
    if (!days.length || day) return;
    const saved = pickup && days.find((d) => d.value === pickup.date);
    setDay(saved ? saved.value : first?.day.value ?? days[0].value);
  }, [days, first, pickup, day]);

  // Signed-in regulars: pre-select their favourite time on the first day it's free (cart choice only)
  const [autoPicked, setAutoPicked] = useState(false);
  useEffect(() => {
    if (controlled || autoPicked || !now || !days.length) return;
    setAutoPicked(true);
    const fav = store.account?.slot;
    if (!fav || pickup) return;
    const d = days.find((x) => pickupSlots(x, now).some((s) => s.time === fav && s.available));
    if (d) {
      setDay(d.value);
      setPickup({ date: d.value, slot: fav });
    }
  }, [controlled, autoPicked, now, days, store.account, pickup, setPickup]);

  const activeDay = days.find((d) => d.value === day);
  const slots = activeDay && now ? pickupSlots(activeDay, now) : [];
  const open = slots.filter((s) => s.available).length;

  if (!now || !activeDay) return <div className={cx(styles.picker, styles.loading)} aria-busy="true" />;
  const favHint = !controlled && store.account?.slot && pickup?.slot === store.account.slot;

  return (
    <div className={cx(styles.picker, size === "compact" && styles.compact)}>
      <div className={styles.days} role="tablist" aria-label="Pickup day">
        {days.map((d) => {
          const free = pickupSlots(d, now).filter((s) => s.available).length;
          return (
            <button
              key={d.value}
              type="button"
              role="tab"
              id={`${idPrefix}-day-${d.value}`}
              aria-selected={d.value === day}
              className={styles.day}
              onClick={() => setDay(d.value)}
            >
              <span className="t-label-md-bold">{d.short}</span>
              <span className={cx(styles.dayMeta, "t-label-sm")}>{free === 0 ? "No slots left" : `${free} slots free`}</span>
            </button>
          );
        })}
      </div>

      {open === 0 ? (
        <p className={cx(styles.none, "t-body-xsm")}>
          No pickup slots left on {activeDay.short.toLowerCase() === "today" ? "today" : activeDay.label}. Try the next day.
        </p>
      ) : (
        <div className={styles.slots} role="radiogroup" aria-label={`Pickup time on ${activeDay.label}`} aria-invalid={Boolean(error)}>
          {slots
            .filter((s) => s.reason !== "past")
            .map((s) => {
              const selected = pickup?.date === activeDay.value && pickup.slot === s.time;
              return (
                <button
                  key={s.time}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={!s.available}
                  className={styles.slot}
                  title={s.available ? undefined : s.reason === "closed" ? "Closed by the bakery" : "This slot is fully booked"}
                  onClick={() => {
                    setPickup({ date: activeDay.value, slot: s.time });
                    onPick?.(activeDay.value, s.time);
                  }}
                >
                  <span className="t-label-md">{s.time}</span>
                  {!s.available && <span className={cx(styles.full, "t-label-sm")}>{s.reason === "closed" ? "Closed" : "Full"}</span>}
                </button>
              );
            })}
        </div>
      )}
      {favHint && <p className={cx(styles.fav, "t-label-sm")}>Your usual time, from My bakery</p>}
      {error && (
        <p className={cx(styles.error, "t-label-sm")} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** "Tomorrow, 29 Oct · 08:30" for a saved pickup. */
export function formatPickup(date: string, slot: string, now = new Date()) {
  const day = pickupDays(now).find((d) => d.value === date);
  return `${day ? day.label : date} · ${slot}`;
}
