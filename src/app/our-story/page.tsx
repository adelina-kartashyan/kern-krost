import type { Metadata } from "next";
import { cx } from "@/lib/format";
import { BakeryDay } from "@/components/page/BakeryDay";
import { BakersSection } from "@/components/page/BakersSection";
import { ImageCarousel } from "@/components/page/ImageCarousel";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import { Button } from "@/components/ui/Button";
import { ArrowRight, ChevronRight } from "@/components/ui/icons";
import styles from "./story.module.css";

export const metadata: Metadata = { title: "Our story" };


/** Merges the former "Our craft" and "The bakery" pages. */
export default function OurStoryPage() {
  return (
    <div className={page.page}>
      <section className={page.stack}>
        <ImageCarousel
          label="Our story"
          height={520}
          slides={[
            { src: "/images/story-loaf.webp", alt: "Sliced oat-topped loaf on a linen cloth, with butter and a bread knife" },
            { src: "/images/story-dough.webp", alt: "Proofing dough on a floured wooden table, with a flour bowl and a linen-lined banneton" },
          ]}
        />
        <div className={styles.story}>
          <PageTitle
            title="Slow bread for"
            accent="fast times"
            accentTone="secondary"
            subtitle={
              <>
                <p>
                  Clara Kern and Thomas Krost put their surnames on the door ten years ago and started baking in a small wood-fired kitchen. They wanted bread
                  that tastes incredible and feels good to eat: organic stoneground flour, water, sea salt and a wild
                  sourdough starter they call &lsquo;The Mother&rsquo;.
                </p>
                <p>
                  Every loaf ferments for up to 36 hours, is shaped by hand and baked on stone. We bake a fixed amount
                  each morning, so when it&apos;s gone, it&apos;s gone.
                </p>
              </>
            }
          />
          <div className={page.actionsRow}>
            <Button variant="primary" href="/bread" iconRight={<ArrowRight size={24} />}>
              Shop today&apos;s bread
            </Button>
            <Button variant="secondary" href="/visit" iconRight={<ChevronRight size={24} />}>
              Visit the bakery
            </Button>
          </div>
        </div>
      </section>

      <section id="process" className={styles.process} aria-labelledby="process-title">
        <h2 id="process-title" className={cx(page.sectionTitle, "t-heading-h5")}>
          A day in the bakery
        </h2>
        <BakeryDay />
      </section>

      <BakersSection />
    </div>
  );
}
