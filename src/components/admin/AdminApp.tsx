"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ROLE_LABEL, STAFF, type Role } from "@/data/staff";
import { asset, cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { dateValue, makeDemoOrder } from "@/lib/bakery";
import { haptic, playChime } from "@/lib/sound";
import { ArrowLeft, ChartUp, Edit, Gear, List, SendingOrder, Shelf, VolumeOff, VolumeOn } from "@/components/ui/icons";
import { addDays, ordersFor, slotsFor } from "./data";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { OrdersBoard } from "./OrdersBoard";
import { BakeList } from "./BakeList";
import { StockToday } from "./StockToday";
import { Sales } from "./Sales";
import { Settings } from "./Settings";
import { Content } from "./Content";
import { PinSignIn } from "./PinSignIn";
import shared from "./admin.module.css";
import own from "./AdminLayout.module.css";

/** Shared bakery-view styles plus this screen’s own. */
const styles = { ...shared, ...own };

type Screen = "orders" | "bake" | "stock" | "content" | "sales" | "settings";

const SCREENS: { id: Screen; label: string; icon: ReactNode; roles: Role[] }[] = [
  { id: "orders", label: "Orders", icon: <SendingOrder size={22} />, roles: ["owner", "counter"] },
  { id: "stock", label: "Stock today", icon: <Shelf size={22} />, roles: ["owner", "counter"] },
  { id: "bake", label: "Bake list", icon: <List size={22} />, roles: ["owner"] },
  { id: "content", label: "Content", icon: <Edit size={22} />, roles: ["owner"] },
  { id: "sales", label: "Sales", icon: <ChartUp size={22} />, roles: ["owner"] },
  { id: "settings", label: "Settings", icon: <Gear size={22} />, roles: ["owner"] },
];

export function AdminApp() {
  const { ready, staff, setStaff, orders, lastOrder, admin, setAdmin, showToast } = useStore();
  const now = useNow(30_000);
  const [screen, setScreen] = useState<Screen>("orders");
  const [alertSound, setAlertSound] = useState(true);
  const mainRef = useRef<HTMLElement | null>(null);

  /* ----- New-order alerts: anything that appears after the board was opened ----- */
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const known = useRef<Set<string> | null>(null);
  const keys = useMemo(() => {
    if (!now) return [] as { key: string; label: string }[];
    const real = [...orders];
    if (lastOrder && !real.some((o) => o.number === lastOrder.number)) real.unshift(lastOrder);
    return [dateValue(now), dateValue(addDays(now, 1))].flatMap((d) =>
      ordersFor(d, real, admin, now)
        .filter((o) => o.stage !== "cancelled")
        .map((o) => ({ key: o.key, label: `${o.number} · ${o.name} · ${o.slot}` })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, lastOrder, admin.extra, admin.seedCancel, now ? dateValue(now) : ""]);

  useEffect(() => {
    if (!staff || !keys.length) return;
    if (!known.current) {
      known.current = new Set(keys.map((k) => k.key));
      return;
    }
    const added = keys.filter((k) => !known.current!.has(k.key));
    if (!added.length) return;
    added.forEach((k) => known.current!.add(k.key));
    setFresh((f) => new Set([...f, ...added.map((k) => k.key)]));
    if (alertSound) playChime();
    haptic([20, 60, 20]);
    showToast(added.length === 1 ? `New order ${added[0].label}` : `${added.length} new orders`);
  }, [keys, staff, alertSound, showToast]);

  useEffect(() => {
    if (!staff) known.current = null;
  }, [staff]);

  // Tab title shows unseen orders, like a mail app.
  useEffect(() => {
    document.title = `${fresh.size ? `(${fresh.size}) ` : ""}Bakery view · Kern & Krost`;
  }, [fresh.size, screen]);

  const ack = useCallback((key?: string) => {
    setFresh((f) => {
      if (!key) return new Set();
      const n = new Set(f);
      n.delete(key);
      return n;
    });
  }, []);

  const simulate = () => {
    if (!now) return;
    const o = makeDemoOrder(now, slotsFor(dateValue(now)));
    setAdmin({ extra: [...admin.extra, o] });
  };

  const allowed = SCREENS.filter((s) => staff && s.roles.includes(staff.role));
  // A counter account can't land on an owner-only screen.
  useEffect(() => {
    if (staff && !allowed.some((s) => s.id === screen)) setScreen("orders");
  }, [staff, allowed, screen]);

  if (!ready || !now) return <div className={styles.loading} aria-busy="true" />;

  if (!staff) return <PinSignIn onSignIn={(s) => setStaff({ id: s.id, name: s.name, role: s.role })} />;

  const current = allowed.find((s) => s.id === screen) ?? allowed[0];
  const others = STAFF.filter((s) => s.role !== staff.role);

  return (
    <div className={styles.shell}>
      <aside className={styles.side}>
        <div className={styles.brand}>
          <img src={asset("/icons/logo-mark.svg")} alt="" width={40} height={40} />
          <span>
            <strong className="t-label-md-bold">Kern &amp; Krost</strong>
            <span className="t-label-sm">Bakery view</span>
          </span>
        </div>

        <nav className={styles.nav} aria-label="Bakery tools">
          {allowed.map((s) => (
            <button
              key={s.id}
              type="button"
              className={cx(styles.navItem, "t-label-md-bold")}
              aria-current={s.id === current.id ? "page" : undefined}
              onClick={() => {
                setScreen(s.id);
                mainRef.current?.scrollTo({ top: 0 });
              }}
            >
              {s.icon}
              <span>{s.label}</span>
              {s.id === "orders" && fresh.size > 0 && (
                <span className={styles.navBadge} aria-label={`${fresh.size} new`}>
                  {fresh.size}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className={styles.sideFoot}>
          <button
            type="button"
            className={styles.me}
            onClick={() => setStaff(null)}
            title={`${staff.name} (${ROLE_LABEL[staff.role]}) · switch person`}
            aria-label={`Signed in as ${staff.name}, ${ROLE_LABEL[staff.role]}. Switch person`}
          >
            <span className={styles.avatar} aria-hidden="true">
              {staff.name[0]}
            </span>
            <span className={styles.meText} aria-hidden="true">
              <strong className="t-label-md-bold">{staff.name}</strong>
              <span className="t-label-sm">{ROLE_LABEL[staff.role]}</span>
            </span>
          </button>
          <button
            type="button"
            className={cx(styles.alertToggle, "t-label-sm")}
            aria-pressed={alertSound}
            title={`Order sound ${alertSound ? "on" : "off"}`}
            onClick={() => {
              setAlertSound(!alertSound);
              if (!alertSound) playChime();
            }}
          >
            {alertSound ? <VolumeOn size={16} /> : <VolumeOff size={16} />}
            <span className={styles.alertText}>Order sound {alertSound ? "on" : "off"}</span>
          </button>
          <button type="button" className={cx(styles.sideLink, "t-label-sm")} onClick={() => setStaff(null)}>
            Switch person
          </button>
          <Link href="/" className={cx(styles.sideLink, "t-label-sm")}>
            <ArrowLeft size={16} /> Back to the shop
          </Link>
          <Link href="/" className={styles.railBack} aria-label="Back to the shop" title="Back to the shop">
            <ArrowLeft size={20} />
          </Link>
        </div>
      </aside>

      <ScrollArea rootClassName={styles.mainScroll} className={styles.main} viewportRef={mainRef} noGutter>
        {current.id === "orders" && <OrdersBoard now={now} fresh={fresh} ack={ack} />}
        {current.id === "stock" && <StockToday now={now} />}
        {current.id === "bake" && <BakeList now={now} />}
        {current.id === "content" && <Content />}
        {current.id === "sales" && <Sales now={now} />}
        {current.id === "settings" && <Settings now={now} />}
      </ScrollArea>

      <DemoMenu
        name={staff.name}
        role={ROLE_LABEL[staff.role].toLowerCase()}
        otherRole={ROLE_LABEL[others[0].role].toLowerCase()}
        onSwitch={() => setStaff({ id: others[0].id, name: others[0].name, role: others[0].role })}
        onSimulate={simulate}
      />

      {/* Phones: tools as a bottom tab bar, so none hide off-screen */}
      <nav className={styles.tabBar} aria-label="Bakery tools">
        {allowed.map((s) => (
          <button
            key={s.id}
            type="button"
            className={styles.tab}
            aria-current={s.id === current.id ? "page" : undefined}
            onClick={() => {
              setScreen(s.id);
              mainRef.current?.scrollTo({ top: 0 });
            }}
          >
            <span className={styles.tabIcon}>
              {s.icon}
              {s.id === "orders" && fresh.size > 0 && <span className={styles.tabDot}>{fresh.size}</span>}
            </span>
            <span className="t-label-sm">{s.id === "stock" ? "Stock" : s.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Screen title row shared by every tool. */
export function ScreenHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className={styles.head}>
      <div>
        <h1 className="t-heading-h7">{title}</h1>
        {sub && <p className={cx(styles.muted, "t-body-xsm")}>{sub}</p>}
      </div>
      {children && <div className={styles.headTools}>{children}</div>}
    </header>
  );
}

/** Segmented control (Today / Tomorrow…), brand pill style. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="t-label-md-bold"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** On/off switch in brand colours. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={styles.switch} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

/** Demo controls folded into a small pill (bottom right) so they don't take screen space. */
function DemoMenu({
  name,
  role,
  otherRole,
  onSwitch,
  onSimulate,
}: {
  name: string;
  role: string;
  otherRole: string;
  onSwitch: () => void;
  onSimulate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const act = (fn: () => void) => () => {
    fn();
    setOpen(false);
  };

  return (
    <div ref={ref} className={styles.demo}>
      {open && (
        <div className={styles.demoMenu} role="menu" aria-label="Demo controls">
          <p className={cx(styles.demoNote, "t-label-sm")}>
            Signed in as <strong>{name}</strong> ({role}). Changes here show up in the shop straight away, even in another tab.
          </p>
          <button type="button" role="menuitem" className={cx(styles.demoItem, "t-label-md-bold")} onClick={act(onSimulate)}>
            Simulate a new order
            <span className="t-label-sm">Rings the bell on the board</span>
          </button>
          <button type="button" role="menuitem" className={cx(styles.demoItem, "t-label-md-bold")} onClick={act(onSwitch)}>
            View as {otherRole}
            <span className="t-label-sm">{otherRole === "counter" ? "Orders and stock only" : "Everything, incl. sales and settings"}</span>
          </button>
          <Link href="/" target="_blank" rel="noopener" role="menuitem" className={cx(styles.demoItem, "t-label-md-bold")} onClick={() => setOpen(false)}>
            Open the shop in a new tab
            <span className="t-label-sm">Place an order and watch it arrive</span>
          </Link>
        </div>
      )}
      <button
        type="button"
        className={cx(styles.demoPill, "t-label-md-bold")}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(!open)}
      >
        <span className={styles.demoSpark} aria-hidden="true" />
        Demo
      </button>
    </div>
  );
}
