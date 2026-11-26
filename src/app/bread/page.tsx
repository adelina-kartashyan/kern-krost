import type { Metadata } from "next";
import { BreadCollection } from "@/components/views/BreadCollection";

export const metadata: Metadata = { title: "Bread collection" };

export default function BreadPage() {
  return <BreadCollection />;
}
