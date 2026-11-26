"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getProduct, products, type Allergen, type Product } from "@/data/products";
import { playCrackle } from "@/lib/sound";
import { applyBakery, DEFAULT_ADMIN, type AdminState } from "@/lib/bakery";
import type { Role } from "@/data/staff";

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

export type CartLine = { productId: string; qty: number };
export type CartLineWithProduct = CartLine & { product: Product; lineTotal: number };

export type PaymentMethod = "card" | "apple-pay" | "google-pay" | "at-pickup";

export type OrderDetails = {
  name: string;
  email: string;
  phone: string;
  date: string;
  slot: string;
  notes: string;
  payment: PaymentMethod;
};

export type PickupOrder = OrderDetails & {
  number: string;
  lines: CartLineWithProduct[];
  total: number;
  placedAt: string;
  /** Set when the order is cancelled (by the customer, or by the bakery with a reason). */
  cancelledAt?: string;
  cancelledBy?: "customer" | "bakery";
  cancelReason?: string;
  /** The bakery marked it as not collected by closing. */
  noShow?: boolean;
  /** Set each time the customer moves the pickup time. */
  changedAt?: string;
  /** Set by the bakery from the admin board; wins over the clock. */
  status?: "placed" | "baking" | "ready" | "collected";
  /** Portfolio demo only: jump the order to a later stage without waiting a day. */
  demoStage?: "baking" | "ready" | "collected";
};

export type PickupChoice = { date: string; slot: string };
export type SignInMethod = "link" | "google" | "apple" | "password";

/** Light, password-free account (signed in with an emailed link). */
export type Account = {
  email: string;
  name: string;
  phone: string;
  /** Pinned "usual" bread; falls back to the most-ordered one. */
  usualId?: string;
  /** Preferred pickup time, e.g. "08:30" — pre-selected when free. */
  slot?: string;
  /** Allergens to avoid — pre-filled in "Help me choose". */
  avoid: Allergen[];
  /** Text me when my bread is ready. */
  notifySms: boolean;
  since: string;
  /** How they signed in: emailed link (default), Google, Apple or password. */
  method?: SignInMethod;
  /** They set a password (optional, alongside the email link). */
  hasPassword?: boolean;
};

type State = {
  lines: CartLine[];
  favorites: string[];
  /** Crackle sound on add to cart. Off by default; the visitor opts in. */
  sound?: boolean;
  lastOrder: PickupOrder | null;
  pickup: PickupChoice | null;
  account?: Account | null;
  /** Past orders, newest first (lastOrder is orders[0] once placed). */
  orders?: PickupOrder[];
  /** Bakery settings from /admin (stock, prices, hours, slot capacity…). */
  admin?: AdminState;
  /** Signed-in staff member in /admin (demo PIN). */
  staff?: { id: string; name: string; role: Role } | null;
  /** Reviews written by the signed-in customer: one per bread, editable and deletable. */
  myReviews?: MyReview[];
};

export type MyReview = {
  id: string;
  productId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  /** Account email it belongs to (so a different sign-in doesn't see or edit it). */
  owner: string;
  date: string;
  editedAt?: string;
};

type Action =
  | { type: "hydrate"; state: State }
  | { type: "add"; productId: string; qty: number }
  | { type: "setQty"; productId: string; qty: number }
  | { type: "remove"; productId: string }
  | { type: "clear" }
  | { type: "toggleFavorite"; productId: string }
  | { type: "clearFavorites" }
  | { type: "setSound"; on: boolean }
  | { type: "placeOrder"; order: PickupOrder }
  | { type: "updateOrder"; patch: Partial<PickupOrder> }
  | { type: "updateOrderById"; number: string; patch: Partial<PickupOrder> }
  | { type: "setAdmin"; patch: Partial<AdminState> }
  | { type: "resetAdmin" }
  | { type: "setStaff"; staff: State["staff"] }
  | { type: "saveReview"; review: MyReview }
  | { type: "deleteReview"; id: string }
  | { type: "signIn"; account: Account }
  | { type: "signOut" }
  | { type: "updateAccount"; patch: Partial<Account> }
  | { type: "setPickup"; pickup: PickupChoice | null };

const STORAGE_KEY = "kern-krost:store:v2";
const MAX_QTY = 20;
const initialState: State = { lines: [], favorites: [], lastOrder: null, pickup: null };

/** Never more than today's stock (or MAX_QTY). */
function clampQty(qty: number, productId: string) {
  const stock = getProduct(productId)?.stock ?? MAX_QTY;
  return Math.max(0, Math.min(MAX_QTY, stock, Math.round(qty)));
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "add": {
      const existing = state.lines.find((l) => l.productId === action.productId);
      const lines = existing
        ? state.lines.map((l) =>
            l.productId === action.productId ? { ...l, qty: clampQty(l.qty + action.qty, action.productId) } : l,
          )
        : [...state.lines, { productId: action.productId, qty: clampQty(action.qty, action.productId) }].filter((l) => l.qty > 0);
      return { ...state, lines };
    }
    case "setQty": {
      const qty = clampQty(action.qty, action.productId);
      const lines =
        qty === 0
          ? state.lines.filter((l) => l.productId !== action.productId)
          : state.lines.map((l) => (l.productId === action.productId ? { ...l, qty } : l));
      return { ...state, lines };
    }
    case "remove":
      return { ...state, lines: state.lines.filter((l) => l.productId !== action.productId) };
    case "clear":
      return { ...state, lines: [] };
    case "toggleFavorite": {
      const has = state.favorites.includes(action.productId);
      return {
        ...state,
        favorites: has
          ? state.favorites.filter((id) => id !== action.productId)
          : [...state.favorites, action.productId],
      };
    }
    case "clearFavorites":
      return { ...state, favorites: [] };
    case "setSound":
      return { ...state, sound: action.on };
    case "placeOrder":
      return { ...state, lines: [], lastOrder: action.order, pickup: null, orders: [action.order, ...(state.orders ?? [])].slice(0, 20) };
    case "updateOrderById": {
      const patchOne = (o: PickupOrder) => (o.number === action.number ? { ...o, ...action.patch } : o);
      return {
        ...state,
        lastOrder: state.lastOrder ? patchOne(state.lastOrder) : null,
        orders: (state.orders ?? []).map(patchOne),
      };
    }
    case "setAdmin":
      return { ...state, admin: { ...DEFAULT_ADMIN, ...state.admin, ...action.patch } };
    case "resetAdmin":
      return { ...state, admin: { ...DEFAULT_ADMIN } };
    case "setStaff":
      return { ...state, staff: action.staff };
    case "saveReview": {
      const rest = (state.myReviews ?? []).filter((r) => r.id !== action.review.id);
      return { ...state, myReviews: [action.review, ...rest] };
    }
    case "deleteReview":
      return { ...state, myReviews: (state.myReviews ?? []).filter((r) => r.id !== action.id) };
    case "signIn":
      return { ...state, account: action.account };
    case "signOut":
      return { ...state, account: null };
    case "updateAccount":
      return state.account ? { ...state, account: { ...state.account, ...action.patch } } : state;
    case "setPickup":
      return { ...state, pickup: action.pickup };
    case "updateOrder": {
      if (!state.lastOrder) return state;
      const lastOrder = { ...state.lastOrder, ...action.patch };
      const orders = (state.orders ?? []).map((o) => (o.number === lastOrder.number ? lastOrder : o));
      return { ...state, lastOrder, orders };
    }
    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/* Context                                                              */
/* ------------------------------------------------------------------ */

type StoreValue = {
  lines: CartLineWithProduct[];
  count: number;
  subtotal: number;
  favorites: string[];
  lastOrder: PickupOrder | null;
  /** Pickup day + slot chosen anywhere on the site (cart, Pickup page, checkout). */
  pickup: PickupChoice | null;
  setPickup: (pickup: PickupChoice | null) => void;
  /** How many of a product are already in the basket. */
  inCart: (productId: string) => number;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (productId: string) => void;
  clearFavorites: () => void;
  sound: boolean;
  toggleSound: () => void;
  account: Account | null;
  orders: PickupOrder[];
  admin: AdminState;
  setAdmin: (patch: Partial<AdminState>) => void;
  resetAdmin: () => void;
  staff: State["staff"] | null;
  setStaff: (staff: State["staff"]) => void;
  /** The signed-in customer's own reviews (empty when signed out). */
  myReviews: MyReview[];
  /** Create or update the customer's review of a bread. */
  saveReview: (productId: string, rating: MyReview["rating"], text: string) => void;
  deleteReview: (id: string) => void;
  /** Bakery sets an order's status (any order, not just the last one). */
  setOrderStatus: (number: string, status: NonNullable<PickupOrder["status"]>) => void;
  /** Bakery-side changes to a real order (cancel with reason, no-show, undo). */
  patchOrder: (number: string, patch: Partial<PickupOrder>) => void;
  /** Demo of the emailed sign-in link: signs in straight away. */
  signIn: (email: string, details?: { name?: string; phone?: string; method?: SignInMethod; hasPassword?: boolean }) => void;
  signOut: () => void;
  updateAccount: (patch: Partial<Account>) => void;
  /** Adds one of each product that still has stock left. Returns how many lines were added. */
  addAllToCart: (productIds: string[]) => number;
  /** False until saved cart/wishlist has loaded from storage (avoids flashing empty states). */
  ready: boolean;
  addToCart: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  placeOrder: (details: OrderDetails) => PickupOrder;
  /** Move the booked order to another slot. */
  changeOrderPickup: (date: string, slot: string) => void;
  cancelOrder: () => void;
  /** Portfolio demo: preview later order stages. */
  setOrderDemoStage: (stage: PickupOrder["demoStage"]) => void;
  cartOpen: boolean;
  openCart: () => void;
  /** "Help me choose" panel. */
  advisorOpen: boolean;
  openAdvisor: () => void;
  closeAdvisor: () => void;
  closeCart: () => void;
  /** Catalogue minus anything the bakery hid in /admin. */
  shopProducts: Product[];
  toast: { message: string; cart: boolean } | null;
  showToast: (message: string, cart?: boolean) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [hydrated, setHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; cart: boolean } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load persisted cart after mount (keeps server and client render identical).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "hydrate", state: { ...initialState, ...JSON.parse(raw) } });
    } catch {
      /* storage unavailable — start empty */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota / private mode */
    }
  }, [state, hydrated]);

  const showToast = useCallback((message: string, cart = false) => {
    setToast({ message, cart });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Push the bakery's settings (stock, prices, hours, slot capacity) into the
  // shared catalogue before anything below reads it. Cheap and idempotent.
  applyBakery(state.admin, state.orders ?? []);

  // Another tab (e.g. /admin) changed the store → pick it up here.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        dispatch({ type: "hydrate", state: { ...initialState, ...JSON.parse(e.newValue) } });
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const shopProducts = useMemo(() => products.filter((p) => !p.hidden), [state.admin]);

  const lines = useMemo<CartLineWithProduct[]>(
    () =>
      state.lines.flatMap((l) => {
        const product = getProduct(l.productId);
        return product ? [{ ...l, product, lineTotal: product.price * l.qty }] : [];
      }),
    [state.lines, state.admin],
  );

  const value = useMemo<StoreValue>(() => {
    const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
    return {
      lines,
      shopProducts,
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      subtotal,
      favorites: state.favorites,
      lastOrder: state.lastOrder,
      pickup: state.pickup,
      setPickup: (pickup) => dispatch({ type: "setPickup", pickup }),
      inCart: (id) => state.lines.find((l) => l.productId === id)?.qty ?? 0,
      isFavorite: (id) => state.favorites.includes(id),
      toggleFavorite: (id) => {
        const adding = !state.favorites.includes(id);
        dispatch({ type: "toggleFavorite", productId: id });
        const name = getProduct(id)?.name ?? "Item";
        showToast(adding ? `${name} saved to your wishlist` : `${name} removed from your wishlist`);
      },
      sound: Boolean(state.sound),
      account: state.account ?? null,
      admin: { ...DEFAULT_ADMIN, ...state.admin },
      setAdmin: (patch) => dispatch({ type: "setAdmin", patch }),
      resetAdmin: () => {
        dispatch({ type: "resetAdmin" });
        showToast("Demo data reset");
      },
      staff: state.staff ?? null,
      myReviews: state.account ? (state.myReviews ?? []).filter((r) => r.owner === state.account!.email) : [],
      saveReview: (productId, rating, text) => {
        if (!state.account) return;
        const existing = (state.myReviews ?? []).find((r) => r.owner === state.account!.email && r.productId === productId);
        const now = new Date().toISOString();
        dispatch({
          type: "saveReview",
          review: existing
            ? { ...existing, rating, text, editedAt: now }
            : { id: `me-${productId}-${Date.now()}`, productId, rating, text, owner: state.account.email, date: now },
        });
        showToast(existing ? "Your review was updated" : "Thanks! Your review is live");
      },
      deleteReview: (id) => {
        dispatch({ type: "deleteReview", id });
        showToast("Your review was deleted");
      },
      setStaff: (staff) => dispatch({ type: "setStaff", staff }),
      setOrderStatus: (number, status) =>
        dispatch({ type: "updateOrderById", number, patch: { status, demoStage: undefined, noShow: false } }),
      patchOrder: (number, patch) => dispatch({ type: "updateOrderById", number, patch }),
      orders: state.orders ?? (state.lastOrder ? [state.lastOrder] : []),
      signIn: (email, details) => {
        const e = email.trim().toLowerCase();
        // Reuse what we already know from past orders with this email
        const past = (state.orders ?? []).concat(state.lastOrder ? [state.lastOrder] : []).find((o) => o.email.toLowerCase() === e);
        const fromEmail = e.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        dispatch({
          type: "signIn",
          account: {
            email: e,
            name: details?.name || past?.name || fromEmail,
            phone: details?.phone || past?.phone || "",
            avoid: [],
            notifySms: false,
            since: new Date().toISOString(),
            method: details?.method ?? "link",
            hasPassword: details?.hasPassword,
          },
        });
        showToast(details?.method === "google" ? "Signed in with Google" : details?.method === "apple" ? "Signed in with Apple" : "You're signed in");
      },
      signOut: () => {
        dispatch({ type: "signOut" });
        showToast("Signed out. Your basket stays here.");
      },
      updateAccount: (patch) => dispatch({ type: "updateAccount", patch }),
      toggleSound: () => {
        const on = !state.sound;
        dispatch({ type: "setSound", on });
        if (on) playCrackle(0.5); // a preview so people know what they switched on
        showToast(on ? "Sound on: a little crackle when you add bread" : "Sound off");
      },
      clearFavorites: () => {
        dispatch({ type: "clearFavorites" });
        showToast("Wishlist cleared");
      },
      addAllToCart: (ids) => {
        let added = 0;
        if (state.sound && ids.length) playCrackle();
      for (const id of ids) {
          const product = getProduct(id);
          const already = state.lines.find((l) => l.productId === id)?.qty ?? 0;
          if (!product || product.stock - already <= 0) continue;
          dispatch({ type: "add", productId: id, qty: 1 });
          added += 1;
        }
        showToast(
          added === 0 ? "Everything on your wishlist is sold out or already in your order" : `${added} ${added === 1 ? "bread" : "breads"} added to your order`,
          added > 0,
        );
        return added;
      },
      ready: hydrated,
      addToCart: (id, qty = 1) => {
        const product = getProduct(id);
        const already = state.lines.find((l) => l.productId === id)?.qty ?? 0;
        const room = Math.max(0, (product?.stock ?? MAX_QTY) - already);
        const added = Math.min(qty, room);
        if (added <= 0) {
          showToast(`No more ${product?.name ?? "of this"} left today`);
          return;
        }
        dispatch({ type: "add", productId: id, qty: added });
        if (state.sound) playCrackle();
        showToast(
          added < qty
            ? `Only ${added} more ${product?.name} left — added ${added}`
            : `${added} × ${product?.name ?? "Item"} added to your order`,
          true,
        );
      },
      setQty: (id, qty) => dispatch({ type: "setQty", productId: id, qty }),
      removeFromCart: (id) => dispatch({ type: "remove", productId: id }),
      placeOrder: (details) => {
        const order: PickupOrder = {
          ...details,
          number: `KK-${Math.floor(1000 + Math.random() * 9000)}`,
          lines,
          total: subtotal,
          placedAt: new Date().toISOString(),
        };
        dispatch({ type: "placeOrder", order });
        return order;
      },
      changeOrderPickup: (date, slot) => {
        dispatch({ type: "updateOrder", patch: { date, slot, changedAt: new Date().toISOString() } });
        showToast("Pickup time updated");
      },
      cancelOrder: () => {
        dispatch({ type: "updateOrder", patch: { cancelledAt: new Date().toISOString(), cancelledBy: "customer" } });
        showToast("Order cancelled");
      },
      setOrderDemoStage: (stage) => dispatch({ type: "updateOrder", patch: { demoStage: stage } }),
      cartOpen,
      openCart: () => {
        setAdvisorOpen(false);
        setCartOpen(true);
      },
      advisorOpen,
      openAdvisor: () => setAdvisorOpen(true),
      closeAdvisor: () => setAdvisorOpen(false),
      closeCart: () => setCartOpen(false),
      toast,
      showToast,
    };
  }, [lines, state.lines, state.favorites, state.lastOrder, state.pickup, cartOpen, advisorOpen, toast, showToast, hydrated, state.sound, state.account, state.orders, state.admin, state.staff, state.myReviews, shopProducts]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
