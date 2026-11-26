import styles from "./PickupBag.module.css";

/**
 * Hand-drawn style kraft paper bag with the customer's name written on it,
 * a stamped K and a loaf peeking out. Inline SVG so the name is real text.
 */
export function PickupBag({ name, number }: { name: string; number: string }) {
  const first = name.split(" ")[0] || "You";
  return (
    <figure className={styles.bag} aria-label={`A paper bag with ${first}'s name on it`}>
      <svg viewBox="0 0 220 250" width="220" height="250" aria-hidden="true">
        {/* loaf peeking out */}
        <g className={styles.loaf}>
          <path d="M70 70 C 70 34, 150 30, 156 66 L 156 84 L 70 84 Z" fill="#b8692c" />
          <path d="M84 56 C 96 46, 108 46, 118 54 M 112 48 C 124 42, 136 44, 144 54" stroke="#e9c48f" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M76 66 C 100 60, 130 60, 152 66" stroke="#8e4c1c" strokeWidth="2" fill="none" opacity=".5" />
        </g>
        {/* bag body */}
        <path d="M44 84 L 176 84 L 188 236 Q 188 242 182 242 L 38 242 Q 32 242 32 236 Z" fill="#d9b483" />
        {/* side shading */}
        <path d="M150 84 L 176 84 L 188 236 Q 188 242 182 242 L 160 242 Z" fill="#c9a06b" />
        {/* folded, zig-zag top edge */}
        <path d="M44 84 l 9 -8 l 9 8 l 9 -8 l 9 8 l 9 -8 l 9 8 l 9 -8 l 9 8 l 9 -8 l 9 8 l 9 -8 l 9 8 l 9 -8 l 9 8 Z" fill="#e6c69a" />
        {/* hand-drawn outline */}
        <path d="M44 84 L 176 84 L 188 236 Q 188 242 182 242 L 38 242 Q 32 242 32 236 Z" fill="none" stroke="#7a4b20" strokeWidth="2.5" strokeLinejoin="round" />
        {/* stamp */}
        <g transform="translate(110 132)">
          <circle r="22" fill="none" stroke="#7a4b20" strokeWidth="2" strokeDasharray="3 3" opacity=".8" />
          <text textAnchor="middle" y="9" className={styles.stamp}>K</text>
        </g>
        {/* name, handwritten */}
        <text x="110" y="200" textAnchor="middle" className={styles.name} transform="rotate(-4 110 200)">
          {first}
        </text>
        <text x="110" y="226" textAnchor="middle" className={styles.number}>
          {number}
        </text>
      </svg>
    </figure>
  );
}
