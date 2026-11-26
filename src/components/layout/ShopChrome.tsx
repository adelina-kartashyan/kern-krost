"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Announcement } from "@/components/layout/Announcement";
import { AdvisorPanel } from "@/components/advisor/AdvisorPanel";
import { CartDrawer, Toast } from "@/components/cart/CartDrawer";
import { MobileOrderBar } from "@/components/layout/MobileOrderBar";
import { OrderBanner } from "@/components/layout/OrderBanner";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

/** Shop header, footer and drawers around every page except the bakery's own /admin tool. */
export function ShopChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const admin = pathname.startsWith("/admin");
  if (admin) {
    return (
      <>
        {children}
        <Toast />
      </>
    );
  }
  return (
    <>
      <SiteHeader />
      <Announcement />
      <OrderBanner />
      {children}
      <SiteFooter />
      <CartDrawer />
      <AdvisorPanel />
      <MobileOrderBar />
      <Toast />
    </>
  );
}
