/**
 * "Add to order" moment: a copy of the product photo arcs into the header cart,
 * then the cart bumps. Also a tiny haptic tap on phones that support it.
 * Skipped (except the bump) when the visitor prefers reduced motion.
 */
export const CART_BUMP_EVENT = "kk:cart-bump";

export function flyToCart(source: HTMLElement | null, imageSrc: string) {
  if (typeof window === "undefined") return;
  try {
    navigator.vibrate?.(12);
  } catch {
    /* not supported */
  }

  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bump = () => window.dispatchEvent(new Event(CART_BUMP_EVENT));
  if (!source || !target || reduce) return bump();

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = Math.min(from.width, from.height, 160);

  const img = document.createElement("img");
  img.src = imageSrc;
  img.alt = "";
  Object.assign(img.style, {
    position: "fixed",
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: "contain",
    zIndex: "80",
    pointerEvents: "none",
    filter: "drop-shadow(0 8px 12px rgba(77,46,21,0.35))",
  } as CSSStyleDeclaration);
  document.body.appendChild(img);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  // Arc: rise first, then drop into the cart.
  const anim = img.animate(
    [
      { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 120}px) scale(0.6) rotate(-12deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(8deg)`, opacity: 0.4 },
    ],
    { duration: 720, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
  );
  anim.onfinish = () => {
    img.remove();
    bump();
  };
}
