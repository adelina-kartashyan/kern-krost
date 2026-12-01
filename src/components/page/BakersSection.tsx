import Link from "next/link";
import { BAKER_FOR, BAKER_ORDER, BAKERS } from "@/data/bakers";
import { getProduct } from "@/data/products";
import { asset, cx } from "@/lib/format";
import { BreadLoaf, Clock, Heart } from "@/components/ui/icons";
import page from "./page.module.css";
import styles from "./BakersSection.module.css";

/** "Meet our bakers": hand-drawn portraits, who bakes what, and a small human detail each. */
export function BakersSection() {
  return (
    <section id="bakers" className={styles.section} aria-labelledby="bakers-title">
      <header className={styles.head}>
        <h2 id="bakers-title" className={cx(page.sectionTitle, "t-heading-h5")}>
          Meet our bakers
        </h2>
        <p className={cx(styles.lead, "t-body-md")}>Four people, one stone oven, up before the sun.</p>
      </header>

      <ul className={styles.grid}>
        {BAKER_ORDER.map((id) => {
          const b = BAKERS[id];
          const breads = Object.entries(BAKER_FOR)
            .filter(([, who]) => who === id)
            .flatMap(([pid]) => getProduct(pid) ?? []);
          return (
            <li key={id} className={styles.card}>
              <div className={styles.portrait}>
                <img src={asset(b.image)} alt={`Illustrated portrait of ${b.name} ${b.surname}`} width={720} height={960} loading="lazy" />
                <span className={styles.years} aria-label={`${b.years} years at the oven`}>
                  <strong>{b.years}</strong>
                  <span>years</span>
                </span>
              </div>

              <div className={styles.body}>
                <div>
                  <h3 className="t-heading-h9-semibold">
                    {b.name} {b.surname}
                  </h3>
                  <p className={cx(styles.role, "t-label-md")}>{b.role}</p>
                </div>

                <p className={cx(styles.fact, "t-body-sm")}>{b.fact}</p>

                <dl className={styles.details}>
                  <div>
                    <dt>
                      <Clock size={18} />
                      <span className="sr-only">Shift starts</span>
                    </dt>
                    <dd className="t-label-md">Up at {b.starts}</dd>
                  </div>
                  <div>
                    <dt>
                      <Heart size={18} />
                      <span className="sr-only">Favourite</span>
                    </dt>
                    <dd className="t-label-md">{b.favourite}</dd>
                  </div>
                  <div className={styles.bakes}>
                    <dt>
                      <BreadLoaf size={18} />
                      <span className="sr-only">Bakes</span>
                    </dt>
                    <dd>
                      {breads.map((p) => (
                        <Link key={p.id} href={`/bread/${p.slug}`} className={cx(styles.chip, "t-label-sm")}>
                          {p.name}
                        </Link>
                      ))}
                    </dd>
                  </div>
                </dl>

                <p className={styles.sign} aria-hidden="true">
                  {b.name}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
