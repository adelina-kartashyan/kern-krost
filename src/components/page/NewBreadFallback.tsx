"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getProduct } from "@/data/products";
import { useStore } from "@/lib/store";
import { ProductDetail } from "@/components/views/ProductDetail";

/**
 * Breads added in Bakery view live in the browser store in this prototype, so the
 * server doesn't know their pages. Show them here instead of a 404.
 * A real system would save new breads on the server.
 */
export function NewBreadFallback({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const { ready } = useStore();
  const slug = pathname.match(/\/bread\/([^/]+)\/?$/)?.[1];
  const product = ready && slug ? getProduct(decodeURIComponent(slug)) : undefined;
  if (product) return <ProductDetail product={product} />;
  return <>{children}</>;
}
