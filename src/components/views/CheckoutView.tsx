"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { SHOP } from "@/data/site";
import { asset, cx, formatPrice } from "@/lib/format";
import { pickupDays, pickupSlots } from "@/lib/pickup";
import { useStore, type OrderDetails, type PaymentMethod, type PickupOrder } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Field";
import { formatPickup, PickupPicker } from "@/components/pickup/PickupPicker";
import { ArrowRight, BreadLoaf, Check, Home, Location, ShoppingBag, Tick } from "@/components/ui/icons";
import styles from "./CheckoutView.module.css";

type Errors = Partial<Record<"name" | "email" | "phone" | "date" | "slot" | "card", string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PAYMENTS: { id: PaymentMethod; label: string; note?: string }[] = [
  { id: "card", label: "Credit card" },
  { id: "apple-pay", label: "Apple Pay" },
  { id: "google-pay", label: "Google Pay" },
  { id: "at-pickup", label: "Pay at pickup", note: "Pay in-store when you collect your order." },
];

export function CheckoutView() {
  const { lines, subtotal, count, placeOrder, openCart, lastOrder, pickup, account } = useStore();
  const [summaryOpen, setSummaryOpen] = useState(false); // phones: summary starts collapsed
  const [confirmed, setConfirmed] = useState<PickupOrder | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "" });
  const [form, setForm] = useState<OrderDetails>({
    name: "",
    email: "",
    phone: "",
    date: "",
    slot: "",
    notes: "",
    payment: "card",
  });

  // Signed in: fill contact details from the account (once, without overwriting typing)
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (!account || prefilled) return;
    setForm((f) => ({ ...f, name: f.name || account.name, email: f.email || account.email, phone: f.phone || account.phone }));
    setPrefilled(true);
  }, [account, prefilled]);

  const update = <K extends keyof OrderDetails>(key: K, value: OrderDetails[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!EMAIL.test(form.email.trim())) next.email = "Enter an email like name@example.com.";
    if (form.phone.replace(/\D/g, "").length < 6) next.phone = "Enter a phone number so we can reach you.";
    // Re-check the chosen slot: it may have passed or filled up since it was picked.
    const day = pickup && pickupDays().find((d) => d.value === pickup.date);
    const stillFree = day && pickupSlots(day).find((s) => s.time === pickup.slot)?.available;
    if (!pickup) next.slot = "Choose a pickup day and time.";
    else if (!stillFree) next.slot = "That slot is no longer available. Please choose another.";
    if (form.payment === "card" && (card.number.replace(/\s/g, "").length < 12 || !card.expiry || card.cvc.length < 3))
      next.card = "Fill in your card details, or choose another way to pay.";
    setErrors(next);
    if (Object.keys(next).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setConfirmed(placeOrder({ ...form, date: pickup!.date, slot: pickup!.slot }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (confirmed) return <Confirmation order={confirmed} />;

  if (lines.length === 0) {
    return (
      <div className={styles.page}>
        <Header />
        <div className={styles.empty}>
          <BreadLoaf size={48} />
          <h2 className="t-heading-h5">Your basket is empty</h2>
          <p className="t-body-md">Pick a loaf or two first — today&apos;s bread is waiting.</p>
          <Button variant="primary" href="/bread" iconRight={<ArrowRight size={24} />}>
            Browse today&apos;s bread
          </Button>
          {lastOrder && (
            <p className={cx(styles.muted, "t-body-xxsm")}>
              Your last order {lastOrder.number} is booked for {formatPickup(lastOrder.date, lastOrder.slot)}.{" "}
              <Link href="/order">Track it</Link>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Header />
      <form className={styles.columns} onSubmit={submit} noValidate>
        <div className={styles.left}>
          <Step n={1} title="Contact information">
            <div className={styles.fields}>
              <TextField id="co-name" label="Full Name" placeholder="e.g. Clara Smith" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} error={errors.name} />
              <TextField id="co-email" label="Email" type="email" placeholder="e.g. clara@example.com" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} error={errors.email} />
              <TextField id="co-phone" label="Phone" type="tel" placeholder="e.g. +49 151 2345 6789" autoComplete="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} error={errors.phone} />
            </div>
          </Step>

          <Step n={2} title="Pickup details" subtitle="We'll have your order ready for pickup.">
            <div className={styles.locationCard}>
              <Location size={24} className={styles.locationIcon} />
              <div className={styles.locationText}>
                <span className={cx(styles.strong, "t-body-xsm")}>{SHOP.name}</span>
                <span className={cx(styles.muted, "t-body-xsm")}>{SHOP.address}</span>
                <Link href="/visit" className={cx(styles.link, "t-body-md")}>
                  Map &amp; opening hours
                </Link>
              </div>
            </div>
            <div className={styles.fields}>
              <div className={styles.pickupField}>
                <span className={cx(styles.strong, "t-label-md-bold")}>
                  Pickup time{pickup ? `: ${formatPickup(pickup.date, pickup.slot)}` : ""}
                </span>
                <PickupPicker idPrefix="co" error={errors.slot} onPick={() => setErrors((e) => ({ ...e, slot: undefined }))} />
              </div>
              <TextArea id="co-notes" label="Order notes" placeholder="Anything we should know?" value={form.notes} onChange={(e) => update("notes", e.target.value)} />
            </div>
          </Step>

          <Step n={3} title="Payment" subtitle="Choose how you'd like to pay.">
            <fieldset className={styles.payments}>
              <legend className="sr-only">Payment method</legend>
              {PAYMENTS.map((p) => (
                <label key={p.id} className={cx(styles.payment, form.payment === p.id && styles.paymentActive)}>
                  <input type="radio" name="payment" value={p.id} checked={form.payment === p.id} onChange={() => update("payment", p.id)} className={styles.radio} />
                  <span className={styles.paymentText}>
                    <span className={cx(styles.strong, "t-body-sm")}>{p.label}</span>
                    {p.note && <span className={cx(styles.muted, "t-body-xxsm")}>{p.note}</span>}
                  </span>
                  {p.id === "card" && (
                    <span className={styles.brands}>
                      <img src={asset("/icons/pay-visa.svg")} alt="Visa" width={30} height={10} />
                      <img src={asset("/icons/pay-mastercard.svg")} alt="Mastercard" width={25} height={16} />
                      <img src={asset("/icons/pay-discover.svg")} alt="Discover" width={60} height={10} />
                    </span>
                  )}
                </label>
              ))}
            </fieldset>
            {form.payment === "card" && (
              <div className={styles.cardFields}>
                <TextField id="co-card" label="Card number" inputMode="numeric" placeholder="4242 4242 4242 4242" autoComplete="cc-number" value={card.number} onChange={(e) => setCard((c) => ({ ...c, number: e.target.value.replace(/[^\d ]/g, "").slice(0, 19) }))} error={errors.card} />
                <div className={styles.twoCol}>
                  <TextField id="co-exp" label="Expiry" placeholder="MM / YY" autoComplete="cc-exp" value={card.expiry} onChange={(e) => setCard((c) => ({ ...c, expiry: e.target.value.slice(0, 7) }))} />
                  <TextField id="co-cvc" label="CVC" inputMode="numeric" placeholder="123" autoComplete="cc-csc" value={card.cvc} onChange={(e) => setCard((c) => ({ ...c, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) }))} />
                </div>
              </div>
            )}
            <p className={cx(styles.secure, "t-body-xxsm")}>
              <Check size={24} /> Demo checkout. No payment is taken and no card data leaves your browser.
            </p>
          </Step>

          <button type="submit" className={cx("pressable", styles.place, "t-label-xmd")}>
            <span className={styles.placeLabel}>
              <ShoppingBag size={24} /> Place order
            </span>
            <span>{formatPrice(subtotal)}</span>
          </button>
          <p className={cx(styles.terms, "t-body-md")}>
            By placing your order, you agree to our <Link href="/faq">Terms &amp; Conditions</Link> and{" "}
            <Link href="/faq">Privacy Policy</Link>.
          </p>
        </div>

        <aside className={cx(styles.summary, !summaryOpen && styles.summaryCollapsed)} aria-label="Order summary">
          <button
            type="button"
            className={cx(styles.summaryToggle, "t-label-md-bold")}
            aria-expanded={summaryOpen}
            onClick={() => setSummaryOpen((v) => !v)}
          >
            <span>
              {summaryOpen ? "Hide" : "Show"} order · {count} {count === 1 ? "item" : "items"}
            </span>
            <span className={styles.summaryToggleTotal}>{formatPrice(subtotal)}</span>
          </button>
          <div className={styles.summaryHead}>
            <h2 className={cx(styles.strong, "t-heading-h7")}>Your order</h2>
            <button type="button" className={cx(styles.link, "t-body-md")} onClick={openCart}>
              Edit
            </button>
          </div>
          <ul className={styles.items}>
            {lines.map((l) => (
              <li key={l.productId} className={styles.item}>
                <img src={asset(l.product.image)} alt="" width={64} height={64} className={styles.thumb} />
                <div className={styles.itemMeta}>
                  <span className={cx(styles.strong, "t-body-sm")}>{l.product.name}</span>
                  <span className={cx(styles.muted, "t-body-sm")}>Qty {l.qty}</span>
                </div>
                <span className={cx(styles.amount, "t-numeric-sm")}>{formatPrice(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className={styles.calc}>
            <div>
              <dt className="t-body-md">Subtotal · {count} items</dt>
              <dd className="t-numeric-sm">{formatPrice(subtotal)}</dd>
            </div>
            <div>
              <dt className="t-body-md">Pickup</dt>
              <dd className={cx(styles.free, "t-body-xsm")}>Free</dd>
            </div>
          </dl>
          <div className={styles.total}>
            <div>
              <span className={styles.totalLabel}>Total</span>
              <span className={styles.totalValue}>{formatPrice(subtotal)}</span>
            </div>
            <span className={cx(styles.muted, "t-body-xsm")}>Including VAT</span>
          </div>
          <div className={styles.reminder}>
            <Home size={20} />
            <div>
              <span className={cx(styles.strong, "t-body-xsm")}>Pickup at {SHOP.name}</span>
              <span className={cx(styles.muted, "t-body-sm")}>
                {pickup ? formatPickup(pickup.date, pickup.slot) : "Choose a time in step 2"}
              </span>
              <span className={cx(styles.muted, "t-body-xxsm")}>{SHOP.address}</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Header() {
  return (
    <header className={styles.header}>
      <h1 className="t-heading-h3">Checkout</h1>
      <p className="t-body-xmd">A few details and your bread will be ready.</p>
    </header>
  );
}

function Step({ n, title, subtitle, children }: { n: number; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className={styles.step} aria-labelledby={`step-${n}`}>
      <div className={styles.stepHead}>
        <span className={cx(styles.stepBadge, "t-label-md-bold")}>{n}</span>
        <div>
          <h2 id={`step-${n}`} className={cx(styles.strong, "t-heading-h8")}>
            {title}
          </h2>
          {subtitle && <p className={cx(styles.muted, "t-body-xxsm")}>{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Confirmation({ order }: { order: PickupOrder }) {
  const label = pickupDays().find((d) => d.value === order.date)?.label ?? order.date;
  // "today, 28 Oct" / "tomorrow, 29 Oct" / "on Fri, 30 Oct"
  const day = /^(Today|Tomorrow)/.test(label) ? label.replace(/^\w/, (c) => c.toLowerCase()) : `on ${label}`;
  return (
    <div className={styles.page}>
      <div className={styles.confirm} role="status">
        <span className={styles.confirmIcon}>
          <Tick size={40} />
        </span>
        <p className={cx(styles.muted, "t-label-md-bold")}>ORDER {order.number}</p>
        <h1 className="t-heading-h3">See you soon, {order.name.split(" ")[0]}!</h1>
        <p className="t-body-xmd">
          Your bread will be ready <strong>{day}</strong> at <strong>{order.slot}</strong>. A confirmation goes to{" "}
          {order.email}.
        </p>
        <ul className={styles.confirmList}>
          {order.lines.map((l) => (
            <li key={l.productId} className="t-body-md">
              <span>
                {l.qty} × {l.product.name}
              </span>
              <span>{formatPrice(l.lineTotal)}</span>
            </li>
          ))}
          <li className={cx(styles.confirmTotal, "t-label-xmd")}>
            <span>{order.payment === "at-pickup" ? "To pay at pickup" : "Paid"}</span>
            <span>{formatPrice(order.total)}</span>
          </li>
        </ul>
        <SaveDetails order={order} />
        <div className={styles.confirmActions}>
          <Button variant="primary" href="/order" iconRight={<ArrowRight size={24} />}>
            Track your order
          </Button>
          <Button variant="secondary" href={SHOP.mapsUrl} external iconLeft={<Location size={24} />}>
            Directions to the bakery
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Guest-first: after the order, offer a password-free account instead of forcing one before. */
function SaveDetails({ order }: { order: PickupOrder }) {
  const { account, signIn } = useStore();
  const [sent, setSent] = useState(false);
  if (account) {
    return (
      <p className={cx(styles.saved, "t-body-xsm")}>
        Saved to <Link href="/account">My bakery</Link>. Reorder it any time.
      </p>
    );
  }
  return (
    <div className={styles.saveBox}>
      {!sent ? (
        <>
          <p className="t-body-sm">
            <strong>Save your details for next time?</strong> We&apos;ll email {order.email} a sign-in link. No password.
          </p>
          <Button variant="secondary" size="small" className={styles.saveBtn} onClick={() => setSent(true)}>
            Send me a link
          </Button>
        </>
      ) : (
        <>
          <p className="t-body-sm">
            <strong>Link sent to {order.email}.</strong> <span className={styles.muted}>(Demo: open it here.)</span>
          </p>
          <Button variant="accent" size="small" className={styles.saveBtn} onClick={() => signIn(order.email, { name: order.name, phone: order.phone })}>
            Open sign-in link
          </Button>
        </>
      )}
    </div>
  );
}
