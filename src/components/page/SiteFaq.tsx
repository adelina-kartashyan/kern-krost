"use client";

import { FAQS } from "@/data/site";
import { useStore } from "@/lib/store";
import { Accordion } from "./Accordion";

/** The FAQ as the bakery last saved it (Bakery view → Content → FAQ), or the original list. */
export function SiteFaq({ panel, defaultOpen }: { panel?: boolean; defaultOpen?: number | null }) {
  const { admin } = useStore();
  const items = admin.faqs ? admin.faqs.filter((f) => !f.hidden && f.q.trim()).map((f) => ({ q: f.q, a: f.a })) : FAQS;
  return <Accordion items={items} panel={panel} defaultOpen={defaultOpen} />;
}
