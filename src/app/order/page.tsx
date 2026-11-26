import type { Metadata } from "next";
import { OrderView } from "@/components/views/OrderView";

export const metadata: Metadata = { title: "Your order" };

export default function OrderPage() {
  return <OrderView />;
}
