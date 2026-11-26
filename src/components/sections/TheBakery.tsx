import { asset, cx } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Location } from "@/components/ui/icons";
import styles from "./TheBakery.module.css";

export function TheBakery() {
  return (
    <section className={styles.section} aria-labelledby="the-bakery-title">
      <img
        src={asset("/images/bakery-shopfront3.webp")}
        alt="The Kern & Krost shopfront: a cream awning with the logo, a window full of bread and an open door"
        className={styles.image}
        width={640}
        height={585}
        loading="lazy"
      />
      <div className={styles.content}>
        <h2 id="the-bakery-title" className={cx(styles.title, "t-heading-h5")}>
          The Bakery
        </h2>
        <p className={cx(styles.text, "t-body-xmd")}>
          A small neighborhood bakery focused on honest bread, made fresh every morning.
        </p>
        <Button variant="primary" href="/visit" width={266} iconRight={<Location size={24} />}>
          Plan your visit
        </Button>
      </div>
    </section>
  );
}
