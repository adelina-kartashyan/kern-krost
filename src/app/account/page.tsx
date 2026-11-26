import type { Metadata } from "next";
import { AccountView } from "@/components/views/AccountView";

export const metadata: Metadata = { title: "My bakery" };

export default function AccountPage() {
  return <AccountView />;
}
