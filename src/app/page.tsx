import { Tagline } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";
import { BakedToday } from "@/components/sections/BakedToday";
import { FeatureColumns } from "@/components/sections/FeatureColumns";
import { Hero } from "@/components/sections/Hero";
import { Reviews } from "@/components/sections/Reviews";
import { TheBakery } from "@/components/sections/TheBakery";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <>
      <Hero />
      <div className={styles.main}>
        <BakedToday />
        <FeatureColumns
          id="our-craft"
          title="Our craft"
          subtitle="We bake with time, patience, and a few good rules."
          imageHeight={368}
          features={[
            {
              title: "Long fermentation",
              text: "24–36 hours of slow fermentation for better flavor and digestion.",
              image: "/images/craft-fermentation.webp",
              alt: "Bubbly sourdough starter in a glass jar next to a small bowl of starter",
            },
            {
              title: "Stone baking",
              text: "Baked on stone for a crisp crust and even heat.",
              image: "/images/stone-loaf3.webp",
              alt: "A scored, stone-baked sourdough boule on a linen cloth",
            },
            {
              title: "Simple ingredients",
              text: "Flour, water, salt — nothing unnecessary.",
              image: "/images/craft-ingredients.webp",
              alt: "A mound of flour, a glass of water and coarse salt",
            },
          ]}
          action={
            <Button variant="secondary" href="/our-story#process" width={374}>
              How we bake
            </Button>
          }
        />
        <TheBakery />
        <FeatureColumns
          id="pickup-visit"
          title="Pickup & Visit"
          subtitle="Order online. Pick up fresh."
          imageHeight={412}
          features={[
            {
              title: "Choose your bread",
              text: "Browse what’s baked today.",
              image: "/images/choose-bread2.webp",
              alt: "A seeded loaf, a scored sourdough and a bâtard on a linen cloth",
            },
            {
              title: "Pick Your Time",
              text: "Select a time that works for you.",
              image: "/images/pick-time2.webp",
              alt: "A desk calendar with a pickup day highlighted",
            },
            {
              title: "Come & Get It Warm",
              text: "No waiting, no stress.",
              image: "/images/get-warm-bag2.webp",
              alt: "A warm oat loaf in a Kern & Krost paper bag with the K sticker",
            },
          ]}
          action={
            <Button variant="secondary" href="/pickup" width={375} iconRight={<ArrowRight size={24} />}>
              See how pickup works
            </Button>
          }
        />
        <Reviews />
      </div>
      <Tagline />
    </>
  );
}
