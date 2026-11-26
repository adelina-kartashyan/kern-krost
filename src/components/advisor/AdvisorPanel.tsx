"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { advise, NEED_GROUPS, NEED_LABEL, parseNeeds, type Need } from "@/lib/advisor";
import { asset, cx, formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import { ArrowRight, Cart, Send, Star } from "@/components/ui/icons";
import styles from "./AdvisorPanel.module.css";

const EXAMPLES = ["Something mild for kids' sandwiches", "Bread for a cheese board, keeps a few days", "Vegan, no sesame"];

/** "Help me choose": opened by the customer, never pops up on its own. */
export function AdvisorPanel() {
  const { advisorOpen, closeAdvisor, addToCart, inCart, account } = useStore();
  const [needs, setNeeds] = useState<Need[]>([]);
  const [text, setText] = useState("");
  const [heard, setHeard] = useState<{ query: string; found: Need[] } | null>(null);
  const [thinking, setThinking] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Signed in: start from the allergens they avoid (set in My bakery)
  useEffect(() => {
    if (!advisorOpen || !account?.avoid.length) return;
    setNeeds((cur) => {
      if (cur.length) return cur;
      const pre: Need[] = [];
      if (account.avoid.includes("sesame")) pre.push("no-sesame");
      if (account.avoid.includes("milk") || account.avoid.includes("eggs")) pre.push("no-dairy-egg");
      if (account.avoid.includes("nuts")) pre.push("nut-allergy");
      return pre;
    });
  }, [advisorOpen, account]);

  useEffect(() => {
    if (!advisorOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAdvisor();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 320);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      clearTimeout(t);
    };
  }, [advisorOpen, closeAdvisor]);

  // A short pause so updates read as "considered", not as a flicker.
  const think = (ms: number) => {
    setThinking(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setThinking(false), ms);
  };

  const toggle = (n: Need) => {
    setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));
    think(260);
  };

  const ask = (query: string) => {
    const q = query.trim();
    if (!q) return;
    const found = parseNeeds(q);
    setHeard({ query: q, found });
    if (found.length) setNeeds(found);
    setText("");
    think(650);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };

  const reset = () => {
    setNeeds([]);
    setHeard(null);
    setText("");
    inputRef.current?.focus();
  };

  const advice = useMemo(() => advise(needs, inCart), [needs, inCart]);
  const started = needs.length > 0;

  const chips = (
    <div className={cx(styles.groups, started && styles.refine)}>
      {started && <p className={cx(styles.refineTitle, "t-label-md-bold")}>Refine</p>}
      {NEED_GROUPS.map((g) => (
        <fieldset key={g.title} className={styles.group}>
          <legend className={cx(styles.groupTitle, "t-label-sm")}>{g.title}</legend>
          <div className={styles.chips}>
            {g.needs.map((n) => (
              <button
                key={n.id}
                type="button"
                className={cx(styles.chip, "t-label-sm")}
                aria-pressed={needs.includes(n.id)}
                onClick={() => toggle(n.id)}
              >
                {n.label}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );

  return (
    <div className={cx(styles.root, advisorOpen && styles.open)} aria-hidden={!advisorOpen}>
      <div className={styles.backdrop} onClick={closeAdvisor} />
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="advisor-title"
        tabIndex={-1}
      >
        <header className={styles.head}>
          <div className={styles.headText}>
            <span className={styles.badge} aria-hidden="true">
              <img className={styles.badgeArt} src={asset("/images/helper-baker.svg")} alt="" width={59} height={66} />
            </span>
            <div>
              <h2 id="advisor-title" className="t-heading-h8">
                Help me choose
              </h2>
              <p className={cx(styles.sub, "t-body-xxsm")}>Picks from today&apos;s bake, using our recipes and stock.</p>
            </div>
          </div>
          <button type="button" className={styles.close} onClick={closeAdvisor} aria-label="Close">
            ×
          </button>
        </header>

        <div className={styles.body}>
          <form className={styles.ask} onSubmit={onSubmit}>
            <label htmlFor="advisor-input" className="sr-only">
              Tell us what the bread is for
            </label>
            <input
              id="advisor-input"
              ref={inputRef}
              className={cx(styles.input, "t-body-xsm")}
              placeholder="What's it for? e.g. mild bread for kids' sandwiches"
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" className={styles.send} aria-label="Ask" disabled={!text.trim()}>
              <Send size={20} />
            </button>
          </form>

          {!started && !heard && (
            <div className={styles.examples}>
              <span className={cx(styles.groupTitle, "t-label-sm")}>Try</span>
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" className={cx(styles.example, "t-label-sm")} onClick={() => ask(ex)}>
                  “{ex}”
                </button>
              ))}
            </div>
          )}

          {heard && (
            <p className={cx(styles.heard, "t-body-xxsm")} aria-live="polite">
              {heard.found.length ? (
                <>
                  Looking for: <strong>{heard.found.map((n) => NEED_LABEL[n]).join(" · ")}</strong>
                </>
              ) : (
                <>I didn&apos;t quite catch that. Pick a few options below instead.</>
              )}
            </p>
          )}

          {!started && chips}

          <section className={styles.results} aria-live="polite" aria-busy={thinking}>
            <div className={styles.resultsHead}>
              <h3 className="t-label-md-bold">{started ? "My picks for you" : "Popular today"}</h3>
              {started && (
                <button type="button" className={cx(styles.reset, "t-label-sm")} onClick={reset}>
                  Start over
                </button>
              )}
            </div>

            {thinking ? (
              <div className={styles.thinking}>
                <span className={styles.dots} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="t-body-xxsm">Checking today&apos;s bake…</span>
              </div>
            ) : (
              <>
                <ol className={styles.picks}>
                  {advice.picks.map(({ product, reasons, warning }, i) => (
                    <li key={product.id} className={styles.pick} style={{ animationDelay: `${i * 70}ms` }}>
                      <span className={styles.pickPhoto}>
                        <img src={asset(product.image)} alt="" className={styles.pickImg} />
                      </span>
                      <div className={styles.pickBody}>
                        <div className={styles.pickHead}>
                          <span className={cx(styles.pickName, "t-label-md-bold")}>{product.name}</span>
                          <span className={cx(styles.pickPrice, "t-label-md")}>{formatPrice(product.price)}</span>
                        </div>
                        {started && reasons.length > 0 ? (
                          <ul className={styles.reasons}>
                            {reasons.slice(0, 3).map((r) => (
                              <li key={r} className="t-body-xxsm">
                                {r}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          /* Figma “Pick · bread”: descriptor then ★ rating (Default); ★ rating first on phone (Small) */
                          <p className={styles.meta}>
                            <span className={cx(styles.metaText, "t-body-xxsm")}>{product.descriptor}.</span>
                            <span className={styles.metaRating}>
                              <Star size={14} aria-hidden="true" /> {product.rating.toFixed(1)}
                            </span>
                          </p>
                        )}
                        {warning && <p className={cx(styles.warning, "t-label-sm")}>{warning}</p>}
                        <div className={styles.pickActions}>
                          <button
                            type="button"
                            className={cx("pressable", styles.add)}
                            onClick={() => addToCart(product.id)}
                            disabled={product.stock - inCart(product.id) <= 0}
                          >
                            <Cart size={24} /> Add to order
                          </button>
                          <Link href={`/bread/${product.slug}`} className={styles.view} onClick={closeAdvisor}>
                            View bread <ArrowRight size={16} />
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
                {advice.notes.map((n) => (
                  <p key={n} className={cx(styles.note, "t-body-xxsm")}>
                    {n}
                  </p>
                ))}
              </>
            )}
          </section>

          {started && chips}
        </div>

        <footer className={cx(styles.foot, "t-body-xxsm")}>
          Suggestions only use our own recipes, allergen lists and today&apos;s stock. For severe allergies, call us on the day.
        </footer>
      </aside>
    </div>
  );
}

/** Entry point customers click — a filled pill with a sparkle badge. */
export function AdvisorButton({ className, label = "Help me choose" }: { className?: string; label?: string }) {
  const { openAdvisor } = useStore();
  return (
    <button type="button" className={cx(styles.trigger, "t-label-md-bold", className)} onClick={openAdvisor}>
      <span className={styles.triggerBadge} aria-hidden="true">
        <img className={styles.triggerArt} src={asset("/images/helper-baker.svg")} alt="" width={36} height={40} />
      </span>
      {label}
    </button>
  );
}

/** Slim offer row for the top of the shop. */
export function AdvisorBanner() {
  const { openAdvisor } = useStore();
  return (
    <div className={styles.banner}>
      <div className={styles.bannerTop}>
        <span className={styles.bannerBadge} aria-hidden="true">
          <img className={styles.bannerArt} src={asset("/images/helper-baker.svg")} alt="" width={52} height={57} />
        </span>
        <div className={styles.bannerText}>
          <p className={cx(styles.bannerTitle, "t-label-xmd")}>Not sure which bread?</p>
          <p className={cx(styles.bannerSub, "t-body-xsm")}>Tell us what it&apos;s for, and we&apos;ll pick 2–3 from today&apos;s bake.</p>
        </div>
      </div>
      <button type="button" className={cx("pressable", styles.bannerBtn, "t-label-md")} onClick={openAdvisor}>
        Help me choose
      </button>
    </div>
  );
}
