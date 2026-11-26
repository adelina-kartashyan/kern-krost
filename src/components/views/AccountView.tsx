"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ALLERGEN_LABEL, getProduct, products, stockStatus, type Allergen } from "@/data/products";
import { asset, cx, formatPrice } from "@/lib/format";
import { orderStage, STAGES } from "@/lib/orderStatus";
import { useStore, type PickupOrder } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { formatPickup } from "@/components/pickup/PickupPicker";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ArrowRight, Calendar, Check, HeartFilled, Mail, Phone, ShoppingBag, Star } from "@/components/ui/icons";
import { ReviewForm } from "@/components/product/MyReview";
import { useReviews } from "@/lib/useReviews";
import { timeAgo } from "@/data/reviews";
import styles from "./AccountView.module.css";

const AVOIDABLE: Allergen[] = ["sesame", "milk", "eggs", "nuts"];
const SLOT_TIMES = ["08:00", "08:30", "09:00", "09:30", "10:00", "11:00", "12:00", "13:00", "15:00", "17:00"];

/** "My bakery": a small account page for regulars. Guests never need it. */
export function AccountView() {
  const { account, ready } = useStore();
  if (!ready) return <div className={page.page} aria-busy="true" style={{ minHeight: 480 }} />;
  return account ? <MyBakery /> : <SignIn />;
}

/* ------------------------------------------------------------------ */
/* Sign in with an emailed link (demo: the link opens right here)       */
/* ------------------------------------------------------------------ */

function SignIn() {
  const { signIn, lastOrder } = useStore();
  const [email, setEmail] = useState(lastOrder?.email ?? "");
  const [mode, setMode] = useState<"link" | "password">("link");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [sent, setSent] = useState(false);
  const [provider, setProvider] = useState<"google" | "apple" | null>(null);
  const [error, setError] = useState("");

  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validEmail) return setError("Please enter a valid email address.");
    if (mode === "password" && password.length < 8) return setError("Passwords are at least 8 characters.");
    setError("");
    if (mode === "password") signIn(email, { method: "password", hasPassword: true });
    else setSent(true);
  };

  return (
    <div className={cx(page.page, page.pageNarrow)}>
      <PageTitle
        eyebrow="Quick sign-in"
        align="center"
        title="My"
        accent="bakery"
        subtitle="Sign in to see past orders, reorder your usual in one tap, save your favourite pickup time and manage your reviews."
      />

      <section className={styles.signCard}>
        {provider ? (
          <ProviderDemo
            provider={provider}
            suggested={validEmail ? email.trim() : ""}
            onCancel={() => setProvider(null)}
            onContinue={(addr, name) => signIn(addr, { method: provider, name })}
          />
        ) : !sent ? (
          <div className={styles.signForm}>
            <div className={styles.socials}>
              <button type="button" className={cx(styles.social, styles.socialGoogle, "t-label-md-bold")} onClick={() => setProvider("google")}>
                <GoogleMark />
                Continue with Google
              </button>
              <button type="button" className={cx(styles.social, styles.socialApple, "t-label-md-bold")} onClick={() => setProvider("apple")}>
                <AppleMark />
                Continue with Apple
              </button>
            </div>

            <div className={styles.or} role="separator">
              <span className="t-label-sm">or use your email</span>
            </div>

            <form onSubmit={onSubmit} noValidate className={styles.signForm}>
              <label htmlFor="acc-email" className={cx(styles.label, "t-label-md-bold")}>
                Email
              </label>
              <input
                id="acc-email"
                type="email"
                autoComplete="email"
                className={cx(styles.input, error && !validEmail && styles.inputError, "t-body-xsm")}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(error) && !validEmail}
                aria-describedby={error ? "acc-email-err" : undefined}
              />

              {mode === "password" && (
                <>
                  <label htmlFor="acc-pw" className={cx(styles.label, "t-label-md-bold")}>
                    Password
                  </label>
                  <div className={styles.pwWrap}>
                    <input
                      id="acc-pw"
                      type={showPw ? "text" : "password"}
                      autoComplete="current-password"
                      className={cx(styles.input, "t-body-xsm")}
                      value={password}
                      minLength={8}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-describedby="acc-pw-hint"
                    />
                    <button type="button" className={cx(styles.pwToggle, "t-label-sm")} onClick={() => setShowPw((v) => !v)} aria-pressed={showPw}>
                      {showPw ? "Hide" : "Show"}
                    </button>
                  </div>
                  <p id="acc-pw-hint" className={cx(styles.muted, "t-body-xxsm")}>
                    New here? Any password with 8+ characters creates your account.
                  </p>
                </>
              )}

              {error && (
                <p id="acc-email-err" className={cx(styles.error, "t-label-sm")} role="alert">
                  {error}
                </p>
              )}

              <Button variant="primary" size="medium" type="submit" fullWidth className={cx(styles.btnLarge, styles.signInBtn)} iconRight={mode === "link" ? <Mail size={20} /> : <ArrowRight size={20} />}>
                {mode === "link" ? "Email me a sign-in link" : "Sign in"}
              </Button>

              <button
                type="button"
                className={cx(styles.linkBtn, styles.modeSwitch, "t-label-md")}
                onClick={() => {
                  setMode(mode === "link" ? "password" : "link");
                  setError("");
                }}
              >
                {mode === "link" ? "Use a password instead" : "Forgot it? Email me a link instead"}
              </button>
            </form>

            <p className={cx(styles.muted, styles.center, "t-body-xsm")}>
              You never need an account to order. It just makes next time quicker.
            </p>
          </div>
        ) : (
          <div className={styles.sent} role="status">
            <span className={styles.sentIcon} aria-hidden="true">
              <Mail size={28} />
            </span>
            <h2 className="t-heading-h7">Check your inbox</h2>
            <p className="t-body-md">
              We sent a sign-in link to <strong>{email.trim()}</strong>. It works for 15 minutes.
            </p>
            {/* Portfolio demo: there is no real email, so the link can be opened here */}
            <div className={styles.demoMail}>
              <span className="t-label-sm">Demo · the email</span>
              <p className="t-body-xsm">“Hi! Tap below to sign in to Kern &amp; Krost.”</p>
              <Button variant="accent" size="medium" className={cx(styles.btnLarge, styles.demoBtn)} onClick={() => signIn(email, { method: "link" })} iconRight={<ArrowRight size={20} />}>
                Sign in to Kern &amp; Krost
              </Button>
            </div>
            <button type="button" className={cx(styles.linkBtn, "t-label-md")} onClick={() => setSent(false)}>
              Use a different email
            </button>
          </div>
        )}
      </section>

      <ul className={styles.perks}>
        {[
          { icon: <ShoppingBag size={22} />, t: "Track and reorder", d: "Every order in one place, with “Order again”." },
          { icon: <Star size={22} />, t: "Your usual", d: "Pin a bread and add it from the home page in one tap." },
          { icon: <Calendar size={22} />, t: "Favourite pickup time", d: "We pre-select it at checkout whenever it's free." },
        ].map((p) => (
          <li key={p.t} className={styles.perk}>
            <span className={styles.perkIcon} aria-hidden="true">
              {p.icon}
            </span>
            <span className="t-label-md-bold">{p.t}</span>
            <span className={cx(styles.muted, "t-body-xsm")}>{p.d}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* My bakery                                                            */
/* ------------------------------------------------------------------ */

function MyBakery() {
  const { account, orders, lastOrder, favorites, updateAccount, signOut, addToCart, openCart, inCart } = useStore();
  const now = useNow();
  const acc = account!;
  const first = acc.name.split(" ")[0];

  // Most-ordered bread across history = suggested usual
  const suggested = useMemo(() => {
    const count = new Map<string, number>();
    for (const o of orders) for (const l of o.lines) count.set(l.productId, (count.get(l.productId) ?? 0) + l.qty);
    return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  }, [orders]);
  const usualId = acc.usualId ?? suggested;
  const usual = usualId ? getProduct(usualId) : undefined;
  const usualStock = usual ? stockStatus(usual, inCart(usual.id)) : null;

  const current = lastOrder && now ? orderStage(lastOrder, now) : null;
  const active = current && current !== "collected" && current !== "cancelled";
  const past = orders.filter((o) => !(active && o.number === lastOrder?.number));
  const saved = products.filter((p) => favorites.includes(p.id));

  const reorder = (o: PickupOrder) => {
    for (const l of o.lines) addToCart(l.productId, l.qty);
    openCart();
  };

  return (
    <div className={cx(page.page, page.pageNarrow, styles.page)}>
      <div className={styles.head}>
        <PageTitle eyebrow="My bakery" title={`Hi, ${first}`} subtitle={`Signed in ${acc.method === "google" ? "with Google " : acc.method === "apple" ? "with Apple " : ""}as ${acc.email}`} />
        <Button variant="secondary" size="medium" className={styles.btn52} onClick={signOut}>
          Sign out
        </Button>
      </div>

      {/* Current order */}
      {active && lastOrder && (
        <Link href="/order" className={styles.current}>
          <span className={styles.currentIcon} aria-hidden="true">
            <ShoppingBag size={24} />
          </span>
          <span className={styles.currentText}>
            <span className="t-label-sm">Current order · {lastOrder.number}</span>
            <strong className="t-label-xmd">{STAGES.find((s) => s.id === current)?.label}</strong>
            <span className="t-body-xsm">{formatPickup(lastOrder.date, lastOrder.slot)}</span>
          </span>
          <span className={styles.currentGo} aria-hidden="true">
            <ArrowRight size={20} />
          </span>
        </Link>
      )}

      <div className={styles.grid}>
        {/* Your usual */}
        <Card title="Your usual" icon={<Star size={20} />}>
          {usual ? (
            <div className={styles.usual}>
              <img src={asset(usual.image)} alt="" width={96} height={66} />
              <div className={styles.usualText}>
                <span className={cx(styles.usualName, "t-label-md-bold")}>{usual.name}</span>
                <span className={cx(styles.muted, "t-body-xsm")}>
                  {formatPrice(usual.price)} {usual.unit}
                  {!acc.usualId && " · your most ordered"}
                </span>
              </div>
              <Button
                variant="accent"
                size="small"
                className={styles.usualAdd}
                disabled={usualStock?.state === "out"}
                onClick={() => addToCart(usual.id)}
              >
                {usualStock?.state === "out" ? "Sold out today" : "Add"}
              </Button>
            </div>
          ) : (
            <p className={cx(styles.muted, "t-body-xsm")}>Order once and we&apos;ll remember your favourite.</p>
          )}
          <Select
            id="acc-usual"
            label="Pin a different bread"
            value={acc.usualId ?? ""}
            onChange={(v) => updateAccount({ usualId: v || undefined })}
            options={[
              { value: "", label: suggested ? "Most ordered (automatic)" : "Choose a bread" },
              ...products.filter((p) => !p.hidden).map((p) => ({ value: p.id, label: p.name, hint: `${formatPrice(p.price)} ${p.unit}` })),
            ]}
          />
        </Card>

        {/* Preferences */}
        <Card title="Pickup preferences" icon={<Calendar size={20} />}>
          <Select
            id="acc-slot"
            label="Favourite pickup time"
            value={acc.slot ?? ""}
            onChange={(v) => updateAccount({ slot: v || undefined })}
            options={[{ value: "", label: "No preference" }, ...SLOT_TIMES.map((t) => ({ value: t, label: t }))]}
          />
          <p className={cx(styles.muted, "t-body-xxsm")}>Pre-selected at checkout on the next day it&apos;s free.</p>

          <span className={cx(styles.label, "t-label-sm")}>I avoid</span>
          <div className={styles.chips} role="group" aria-label="Allergens I avoid">
            {AVOIDABLE.map((a) => {
              const on = acc.avoid.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  className={cx(styles.chip, "t-label-sm")}
                  aria-pressed={on}
                  onClick={() => updateAccount({ avoid: on ? acc.avoid.filter((x) => x !== a) : [...acc.avoid, a] })}
                >
                  {on && <Check size={14} />} {ALLERGEN_LABEL[a]}
                </button>
              );
            })}
          </div>
          <p className={cx(styles.muted, "t-body-xxsm")}>Used to pre-fill “Help me choose”. Always check each bread&apos;s allergens.</p>
        </Card>

        {/* Notifications + details */}
        <Card title="Details & notifications" icon={<Phone size={20} />}>
          <label className={cx(styles.label, "t-label-md-bold")} htmlFor="acc-name">
            Name on the bag
          </label>
          <input
            id="acc-name"
            className={cx(styles.input, "t-body-xsm")}
            value={acc.name}
            onChange={(e) => updateAccount({ name: e.target.value })}
            autoComplete="name"
          />
          <label className={cx(styles.label, "t-label-md-bold")} htmlFor="acc-phone">
            Phone
          </label>
          <input
            id="acc-phone"
            type="tel"
            className={cx(styles.input, "t-body-xsm")}
            value={acc.phone}
            placeholder="+49 151 2345 6789"
            onChange={(e) => updateAccount({ phone: e.target.value })}
            autoComplete="tel"
          />
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={acc.notifySms}
              onChange={(e) => updateAccount({ notifySms: e.target.checked })}
              disabled={!acc.phone.trim()}
            />
            <span className={styles.switch} aria-hidden="true" />
            <span className={cx(styles.toggleLabel, "t-label-md")}>Text me when my bread is ready</span>
          </label>
          {!acc.phone.trim() && <p className={cx(styles.muted, "t-body-xxsm")}>Add a phone number to turn this on.</p>}
        </Card>

        {/* Wishlist */}
        <Card title="Wishlist" icon={<HeartFilled size={20} />} action={<Link href="/wishlist" className={cx(styles.cardLink, "t-label-sm")}>See all</Link>}>
          {saved.length ? (
            <ul className={styles.mini}>
              {saved.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Link href={`/bread/${p.slug}`} className={styles.miniItem}>
                    <img src={asset(p.image)} alt="" width={56} height={40} />
                    <span className="t-label-md">{p.name}</span>
                    <span className={cx(styles.muted, "t-label-sm")}>{formatPrice(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={cx(styles.muted, "t-body-xsm")}>Tap the heart on any bread to save it here.</p>
          )}
        </Card>
      </div>

      <MyReviews />

      {/* Past orders */}
      <section className={styles.history} aria-labelledby="past-orders">
        <h2 id="past-orders" className="t-heading-h7">
          Past orders
        </h2>
        {past.length === 0 ? (
          <p className={cx(styles.muted, "t-body-md")}>No past orders yet.</p>
        ) : (
          <ul className={styles.orders}>
            {past.map((o) => {
              const items = o.lines.reduce((n, l) => n + l.qty, 0);
              return (
                <li key={o.number} className={styles.order}>
                  <div className={styles.orderThumbs} aria-hidden="true">
                    {o.lines.slice(0, 3).map((l) => (
                      <span key={l.productId} className={styles.orderThumb}>
                        <img src={asset(l.product.image)} alt="" width={58} height={44} />
                      </span>
                    ))}
                    {o.lines.length > 3 && (
                      <span className={cx(styles.orderThumb, styles.orderMore, "t-label-sm")}>+{o.lines.length - 3}</span>
                    )}
                  </div>
                  <div className={styles.orderText}>
                    <span className={cx(styles.orderLines, "t-label-md-bold")}>
                      {o.lines.map((l) => `${l.qty} × ${l.product.name}`).join(", ") || "Order"}
                    </span>
                    <span className={cx(styles.muted, "t-body-xsm")}>
                      {new Date(o.placedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {o.number} ·{" "}
                      {items} {items === 1 ? "item" : "items"} · {formatPrice(o.total)}
                      {o.cancelledAt && " · cancelled"}
                    </span>
                  </div>
                  <Button variant="secondary" size="small" className={styles.reorderBtn} onClick={() => reorder(o)}>
                    Order again
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className={cx(styles.note, "t-body-xxsm")}>
        Demo: your account is stored on this device only. A live shop would keep it on the server so it works on every device.
      </p>
    </div>
  );
}

function Card({ title, icon, action, children }: { title: string; icon: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <span className={styles.cardIcon} aria-hidden="true">
          {icon}
        </span>
        <h2 className="t-heading-h8">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Every review this customer has written, with edit and delete, plus breads they've bought but not reviewed yet. */
function MyReviews() {
  const { deleteReview, saveReview, addToCart } = useStore();
  const { mine, bought } = useReviews();
  const [editing, setEditing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const toReview = bought.filter((id) => !mine.some((r) => r.productId === id)).flatMap((id) => getProduct(id) ?? []);

  return (
    <section id="my-reviews" className={styles.history} aria-labelledby="my-reviews-title">
      <h2 id="my-reviews-title" className="t-heading-h7">
        Your reviews
      </h2>

      {mine.length === 0 && (
        <p className={cx(styles.muted, "t-body-md")}>
          You haven&apos;t reviewed anything yet. Your reviews show with your first name, and you can edit or delete them here
          any time.
        </p>
      )}

      {mine.length > 0 && (
        <ul className={styles.myReviews}>
          {mine.map((r) => {
            const p = getProduct(r.productId);
            if (!p) return null;
            return (
              <li key={r.id} className={styles.myReview}>
                {editing === r.id ? (
                  <ReviewForm
                    product={p}
                    initial={{ rating: r.rating, text: r.text }}
                    onCancel={() => setEditing(null)}
                    onSave={(rating, text) => {
                      saveReview(p.id, rating, text);
                      setEditing(null);
                    }}
                  />
                ) : (
                  <>
                    <Link href={`/bread/${p.slug}#reviews`} className={styles.myReviewProduct}>
                      <img src={asset(p.image)} alt="" width={64} height={46} />
                      <span className={styles.myReviewName}>{p.name}</span>
                    </Link>
                    <div className={styles.myReviewBody}>
                      {/* Figma “My review row”: 5 × 14px stars, 5px apart */}
                      <span className={styles.myStars} role="img" aria-label={`${r.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} size={14} className={n <= r.rating ? styles.starOn : styles.starOff} />
                        ))}
                      </span>
                      <p className={styles.myQuote}>“{r.text}”</p>
                      <span className={styles.myMeta} suppressHydrationWarning>
                        {timeAgo(r.date)}
                        {r.editedAt ? ` · edited ${timeAgo(r.editedAt)}` : ""} · shown as {r.name}
                      </span>
                    </div>
                    <div className={styles.myReviewActions}>
                      {confirm === r.id ? (
                        <>
                          <span className={styles.confirmAsk}>Delete?</span>
                          <Button variant="secondary" size="small" onClick={() => setConfirm(null)}>
                            Keep
                          </Button>
                          <button
                            type="button"
                            className={styles.deleteBtn}
                            onClick={() => {
                              deleteReview(r.id);
                              setConfirm(null);
                            }}
                          >
                            Delete
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" className={cx(styles.textBtn, styles.reviewDelete, "t-label-sm")} onClick={() => setConfirm(r.id)}>
                            Delete
                          </button>
                          <Button variant="secondary" size="small" className={styles.reviewEdit} onClick={() => setEditing(r.id)}>
                            Edit
                          </Button>
                          <Button variant="accent" size="small" className={styles.reviewAdd} onClick={() => addToCart(p.id)}>
                            Add
                          </Button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {toReview.length > 0 && (
        <div className={styles.toReview}>
          <span className="t-label-md-bold">Breads you&apos;ve had, not reviewed yet</span>
          <div className={styles.chips}>
            {toReview.map((p) => (
              <Link key={p.id} href={`/bread/${p.slug}#reviews`} className={cx(styles.chip, "t-label-sm")}>
                <Star size={16} className={styles.starOff} />
                Review {p.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ----- Google / Apple (demo: stands in for the provider's own pop-up) ----- */
function ProviderDemo({
  provider,
  suggested,
  onCancel,
  onContinue,
}: {
  provider: "google" | "apple";
  suggested: string;
  onCancel: () => void;
  onContinue: (email: string, name?: string) => void;
}) {
  const label = provider === "google" ? "Google" : "Apple";
  const accounts =
    provider === "google"
      ? [suggested || "ada.lovelace@gmail.com", "ada.work@gmail.com"]
      : [suggested || "ada@icloud.com", "Hide my email"];
  return (
    <div className={styles.provider} role="dialog" aria-labelledby="provider-title">
      <span className={styles.providerMark} aria-hidden="true">
        {provider === "google" ? <GoogleMark size={28} /> : <AppleMark size={28} />}
      </span>
      <h2 id="provider-title" className="t-heading-h8">
        Sign in to Kern &amp; Krost with {label}
      </h2>
      <p className={cx(styles.muted, "t-body-xsm")}>
        Demo: on a live site, {label} opens its own window here. We only receive your name and email.
      </p>
      <ul className={styles.providerList}>
        {accounts.map((a) => (
          <li key={a}>
            <button
              type="button"
              className={styles.providerAccount}
              onClick={() =>
                a === "Hide my email" ? onContinue(`k7x2p9@privaterelay.appleid.com`, "Apple user") : onContinue(a, provider === "google" ? "Ada Lovelace" : undefined)
              }
            >
              <span className={styles.providerAvatar} aria-hidden="true">
                {a === "Hide my email" ? "?" : a[0].toUpperCase()}
              </span>
              <span className={styles.providerText}>
                <span className="t-label-md-bold">{a === "Hide my email" ? "Hide my email" : a}</span>
                <span className={cx(styles.muted, "t-label-sm")}>
                  {a === "Hide my email" ? "Apple gives us a private relay address" : "Continue as this account"}
                </span>
              </span>
              <ArrowRight size={18} />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={cx(styles.linkBtn, "t-label-md")} onClick={onCancel}>
        Back to other options
      </button>
    </div>
  );
}

function GoogleMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function AppleMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M16.37 12.6c.02 2.6 2.28 3.47 2.3 3.48-.02.06-.36 1.24-1.19 2.45-.72 1.05-1.47 2.1-2.65 2.12-1.16.02-1.53-.69-2.86-.69-1.33 0-1.74.67-2.84.71-1.14.04-2.01-1.13-2.74-2.18-1.49-2.15-2.62-6.08-1.1-8.73.76-1.31 2.11-2.14 3.58-2.16 1.12-.02 2.17.75 2.86.75.68 0 1.96-.93 3.31-.79.56.02 2.15.23 3.17 1.71-.08.05-1.89 1.1-1.84 3.33zM14.2 4.63c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.55 1.31-.56.64-1.05 1.67-.92 2.66.97.08 1.96-.49 2.57-1.21z" />
    </svg>
  );
}
