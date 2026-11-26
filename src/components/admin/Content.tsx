"use client";

import { useEffect, useRef, useState } from "react";
import { ALLERGEN_LABEL, CATEGORIES, products, type Allergen, type ProductBadge, type ProductCategory, type ProductTag } from "@/data/products";
import { BASE, HERO_TEXT, type BreadContent, type FaqItem, type NewBread } from "@/lib/bakery";
import { FAQS, SHOP } from "@/data/site";
import { asset, cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { TextArea, TextField } from "@/components/ui/Field";
import { AlertCircle, ArrowLeft, ChevronDownWide, ChevronUpWide, Edit, Plus, Upload } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import { Stepper } from "@/components/ui/Stepper";
import { AnnouncementBar } from "@/components/layout/Announcement";
import { ScreenHead, Segmented, Switch } from "./AdminApp";
import shared from "./admin.module.css";
import own from "./Content.module.css";

const styles = { ...shared, ...own };

type Tab = "breads" | "faq" | "notice" | "pages" | "shop";
type BadgeChoice = "none" | ProductBadge;

const BADGES: { value: BadgeChoice; label: string }[] = [
  { value: "none", label: "None" },
  { value: "hot", label: "Hot" },
  { value: "most-loved", label: "Most loved" },
  { value: "new-arrival", label: "New" },
];
const TAGS: { value: ProductTag; label: string }[] = [
  { value: "vegan", label: "Vegan" },
  { value: "organic", label: "Organic" },
  { value: "gluten-free", label: "Gluten-free" },
];
const badgeLabel = (b?: ProductBadge | null) => BADGES.find((x) => x.value === (b ?? "none"))?.label ?? "None";
const NOTICE_MAX = 140;

/** Content: the words and pictures customers see, edited by the owner (no developer needed). */
export function Content() {
  const [tab, setTab] = useState<Tab>("breads");
  // Bread editor opens as its own screen: a bread id, "new", or null for the list.
  const [editor, setEditor] = useState<string | null>(null);
  const [returnTo, setReturnTo] = useState<string | null>(null);
  const open = (id: string) => {
    setReturnTo(id);
    setEditor(id);
  };
  const close = () => setEditor(null);

  if (editor) {
    return (
      <section className={styles.screen} aria-label={editor === "new" ? "Add a bread" : "Edit bread"}>
        <BreadEditor key={editor} id={editor === "new" ? undefined : editor} onDone={close} />
      </section>
    );
  }

  return (
    <section className={styles.screen} aria-labelledby="content-title">
      <ScreenHead title="Content" sub="What customers read in the shop. Changes go live as soon as you save." />
      <div className={styles.tabs}>
        <Segmented
          label="Content to edit"
          value={tab}
          onChange={setTab}
          options={[
            { value: "breads", label: "Breads" },
            { value: "faq", label: "FAQ" },
            { value: "notice", label: "Announcement" },
            { value: "pages", label: "Page text" },
            { value: "shop", label: "Shop details" },
          ]}
        />
      </div>
      {tab === "breads" && <Breads onOpen={open} returnTo={returnTo} />}
      {tab === "faq" && <FaqList />}
      {tab === "notice" && <Notice />}
      {tab === "pages" && <Pages />}
      {tab === "shop" && <ShopInfo />}
    </section>
  );
}

/* ---------------- Breads ---------------- */
const CATS = CATEGORIES.filter((c) => c.id !== "all") as { id: ProductCategory; label: string }[];
const ALLERGENS = Object.keys(ALLERGEN_LABEL) as Allergen[];
type AllergenStatus = "no" | "contains" | "may";
const ORDERED = (list: Allergen[]) => ALLERGENS.filter((a) => list.includes(a));
const sameSet = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "bread";

/** Shrink a photo in the browser so it fits the demo store (≈100 KB). */
function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 900;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/webp", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("not an image"));
    };
    img.src = url;
  });
}

function Breads({ onOpen, returnTo }: { onOpen: (id: string) => void; returnTo: string | null }) {
  const { admin, setAdmin } = useStore();
  // Back from the editor: return to the same bread in the list.
  useEffect(() => {
    if (!returnTo) return;
    const row = document.querySelector<HTMLElement>(`[data-bread="${returnTo}"]`);
    row?.scrollIntoView({ block: "center" });
    row?.querySelector<HTMLElement>("button[data-edit]")?.focus({ preventScroll: true });
  }, [returnTo]);
  const setHidden = (id: string, hide: boolean) =>
    setAdmin({ hidden: hide ? [...admin.hidden, id] : admin.hidden.filter((h) => h !== id) });

  return (
    <>
      <p className={cx(styles.muted, "t-body-xsm")}>
        Photo, text, allergens and badge for each bread. Today&apos;s counts and prices of existing breads are in Stock
        today. Hidden breads keep everything, so seasonal ones come back in one tap.
      </p>
      <ul className={styles.breads}>
        {products.map((p) => {
          return (
            <li key={p.id} data-bread={p.id} className={cx(styles.bread, p.hidden && styles.breadHidden)}>
              <div className={styles.breadRow}>
                <span className={cx(shared.prod, styles.breadInfo)}>
                  <img src={asset(p.image)} alt="" width={56} height={42} />
                  <span>
                    <strong className="t-label-md-bold">
                      {p.name}
                      {p.id.startsWith("new-") && <span className={cx(styles.newTag, "t-label-sm")}>Added</span>}
                    </strong>
                    <span className={cx(styles.muted, "t-label-sm")}>
                      {p.descriptor} · {p.weight}
                    </span>
                  </span>
                </span>
                <span className={styles.meta}>
                  <span className={cx(styles.metaLabel, "t-label-sm")}>Badge</span>
                  <span className="t-label-md">{p.stock === 0 ? "Sold out" : badgeLabel(p.badge)}</span>
                </span>
                <span className={styles.meta}>
                  <span className={cx(styles.metaLabel, "t-label-sm")}>In the shop</span>
                  <Switch label={`Show ${p.name} in the shop`} on={!p.hidden} onChange={(v) => setHidden(p.id, !v)} />
                </span>
                <button
                  type="button"
                  data-edit
                  className={cx(styles.contentEditBtn, styles.editBtn, "t-label-md-bold")}
                  onClick={() => onOpen(p.id)}
                  aria-label={`Edit ${p.name}`}
                >
                  <Edit size={18} /> Edit
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className={styles.actions}>
        <Button variant="secondary" size="medium" className={styles.btn44} iconLeft={<Plus size={18} />} onClick={() => onOpen("new")}>
          Add a bread
        </Button>
      </div>
    </>
  );
}

/** Edit a bread, or add a new one when `id` is missing. */
function BreadEditor({ id, onDone }: { id?: string; onDone: () => void }) {
  const { admin, setAdmin, showToast } = useStore();
  const isNew = !id;
  const added = Boolean(id?.startsWith("new-"));
  const p = id ? products.find((x) => x.id === id)! : undefined;
  const base = id ? BASE[id] : undefined;
  const uid = id ?? "new";
  const [draft, setDraft] = useState({
    name: p?.name ?? "",
    descriptor: p?.descriptor ?? "",
    weight: p?.weight ?? "",
    longDescription: p?.longDescription ?? "",
    badge: (p?.badge ?? "none") as BadgeChoice,
    tags: [...(p?.tags ?? [])] as ProductTag[],
    soldOut: p ? p.stock === 0 : false,
    image: p?.image ?? "",
    ingredients: p?.ingredients ?? "",
    allergens: [...(p?.allergens ?? [])] as Allergen[],
    mayContain: [...(p?.mayContain ?? [])] as Allergen[],
    category: (p?.category ?? "sourdough") as ProductCategory,
    price: p ? p.price.toFixed(2) : "",
    stock: p ? BASE[p.id].stock : 10,
  });
  const [tried, setTried] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [allergensOpen, setAllergensOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const initial = useRef<string>("");
  if (!initial.current) initial.current = JSON.stringify(draft);
  const dirty = JSON.stringify(draft) !== initial.current;
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
    topRef.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }, []);
  // Lets the Demo pill move out of the way of the Save / Cancel bar.
  useEffect(() => {
    document.body.dataset.adminEditing = "";
    return () => {
      delete document.body.dataset.adminEditing;
    };
  }, []);
  /** Back, Cancel or Esc: ask first if something changed. */
  const leave = () => (dirty ? setConfirmLeave(true) : onDone());
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch }));
  const priceNum = Math.round(parseFloat(draft.price.replace(",", ".")) * 100) / 100;
  const errors = {
    name: tried && !draft.name.trim() ? "Every bread needs a name." : undefined,
    price: tried && (isNew || added) && !(priceNum > 0) ? "Enter a price, e.g. 6.50" : undefined,
    weight: tried && (isNew || added) && !draft.weight.trim() ? "Add the weight, e.g. 750 g" : undefined,
    photo: photoError ?? (tried && !draft.image ? "Add a photo so customers can see the bread." : undefined),
    ingredients: tried && !draft.ingredients.trim() ? "List the ingredients. It's required by law." : undefined,
  };
  const valid = !Object.values(errors).some(Boolean) && draft.name.trim() && draft.image && draft.ingredients.trim();
  const errorCount = Object.values(errors).filter(Boolean).length;
  const edited = Boolean(id && admin.content[id]);
  const toggleTag = (t: ProductTag) =>
    set({ tags: TAGS.map((x) => x.value).filter((x) => (x === t ? !draft.tags.includes(t) : draft.tags.includes(x))) });
  const setAllergen = (a: Allergen, v: AllergenStatus) =>
    set({
      allergens: ORDERED(v === "contains" ? [...draft.allergens.filter((x) => x !== a), a] : draft.allergens.filter((x) => x !== a)),
      mayContain: ORDERED(v === "may" ? [...draft.mayContain.filter((x) => x !== a), a] : draft.mayContain.filter((x) => x !== a)),
    });
  const toggle = (key: "allergens" | "mayContain", a: Allergen) =>
    set({ [key]: ORDERED(draft[key].includes(a) ? draft[key].filter((x) => x !== a) : [...draft[key], a]) });

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      setPhotoError(undefined);
      set({ image: await readPhoto(file) });
    } catch {
      setPhotoError("That file isn't a photo. Try a JPG or PNG.");
    }
  };

  /** Take the baker to the first field that needs fixing (it may be far above the sticky bar). */
  const showFirstError = () =>
    requestAnimationFrame(() => {
      const el = topRef.current?.parentElement?.querySelector<HTMLElement>('[aria-invalid="true"], [data-photo-error]');
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      if (el?.matches("input, textarea")) el.focus({ preventScroll: true });
    });

  const save = () => {
    setTried(true);
    if (!draft.name.trim() || !draft.image || !draft.ingredients.trim()) return showFirstError();
    if ((isNew || added) && (!(priceNum > 0) || !draft.weight.trim())) return showFirstError();
    const badge = draft.badge === "none" ? null : draft.badge;
    const name = draft.name.trim();

    if (isNew || added) {
      const taken = new Set(products.filter((x) => x.id !== id).map((x) => x.slug));
      let slug = id ? p!.slug : slugify(name);
      for (let n = 2; taken.has(slug); n++) slug = `${slugify(name)}-${n}`;
      const bread: NewBread = {
        id: id ?? `new-${slug}`,
        slug,
        name,
        descriptor: draft.descriptor.trim() || CATS.find((c) => c.id === draft.category)!.label,
        category: draft.category,
        price: priceNum,
        weight: draft.weight.trim(),
        stock: Math.max(0, draft.stock),
        image: draft.image,
        longDescription: draft.longDescription.trim(),
        badge,
        tags: draft.tags,
        ingredients: draft.ingredients.trim(),
        allergens: draft.allergens,
        mayContain: draft.mayContain,
      };
      const list = id ? admin.newBreads.map((n) => (n.id === id ? bread : n)) : [...admin.newBreads, bread];
      const { [bread.id]: _s, ...stock } = admin.stock;
      const { [bread.id]: _p, ...price } = admin.price;
      setAdmin({
        newBreads: list,
        stock: draft.soldOut ? { ...stock, [bread.id]: 0 } : stock,
        price,
      });
      showToast(isNew ? `${name} added · live in the shop and in Stock today` : `${name} saved · live in the shop`);
      onDone();
      return;
    }

    // Existing bread: only keep what differs from the original, so "Back to original" stays meaningful.
    const b = base!;
    const c: BreadContent = {};
    if (name !== b.name) c.name = name;
    if (draft.descriptor.trim() !== b.descriptor) c.descriptor = draft.descriptor.trim();
    if (draft.weight.trim() !== b.weight) c.weight = draft.weight.trim();
    if (draft.longDescription.trim() !== b.longDescription) c.longDescription = draft.longDescription.trim();
    if (badge !== b.badge) c.badge = badge;
    if (!sameSet(draft.tags, b.tags)) c.tags = draft.tags;
    if (draft.image !== b.image) c.image = draft.image;
    if (draft.ingredients.trim() !== b.ingredients) c.ingredients = draft.ingredients.trim();
    if (!sameSet(draft.allergens, b.allergens)) c.allergens = draft.allergens;
    if (!sameSet(draft.mayContain, b.mayContain)) c.mayContain = draft.mayContain;
    const { [id!]: _, ...rest } = admin.content;
    // Sold out is today's stock (same switch as in Stock today).
    const stock = draft.soldOut === (p!.stock === 0) ? admin.stock : { ...admin.stock, [id!]: draft.soldOut ? 0 : b.stock || 6 };
    setAdmin({ content: Object.keys(c).length ? { ...rest, [id!]: c } : rest, stock });
    showToast(`${name} saved · live in the shop`);
    onDone();
  };

  const restore = () => {
    const { [id!]: _, ...rest } = admin.content;
    setAdmin({ content: rest });
    showToast(`${base!.name} is back to the original`);
    onDone();
  };

  const remove = () => {
    const { [id!]: _s, ...stock } = admin.stock;
    setAdmin({ newBreads: admin.newBreads.filter((n) => n.id !== id), stock, hidden: admin.hidden.filter((h) => h !== id) });
    showToast(`${p!.name} deleted`);
    onDone();
  };

  const title = isNew ? "Add a bread" : `Edit ${p!.name}`;

  return (
    <div className={styles.editorScreen}>
      <div className={styles.editorHead} ref={topRef}>
        <button type="button" className={cx(styles.backBtn, "t-label-md-bold")} onClick={leave}>
          <ArrowLeft size={20} /> All breads
        </button>
        <h1 className="t-heading-h7">{title}</h1>
        <p className={cx(styles.muted, "t-body-xsm")}>
          {isNew ? "It goes live in the shop and in Stock today when you add it." : "Changes go live in the shop as soon as you save."}
        </p>
      </div>
    <div className={cx(styles.editor, styles.editorCard)}>
      {/* Photo: the drop area is the upload button; once there's a photo it becomes the preview */}
      <div className={styles.photoField}>
        <span className="t-label-md-bold" id={`c-${uid}-photo-label`}>
          Photo
        </span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            pickPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className={styles.photoRow}>
          {draft.image ? (
            <span className={styles.photoBox}>
              <img src={asset(draft.image)} alt={`Photo of ${draft.name || "the new bread"}`} />
            </span>
          ) : (
            <button
              type="button"
              className={cx(styles.dropzone, dragging && styles.dropzoneOver, errors.photo && styles.dropzoneError)}
              data-photo-error={errors.photo ? true : undefined}
              aria-describedby={`c-${uid}-photo-label`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                pickPhoto(e.dataTransfer.files?.[0]);
              }}
            >
              <Upload size={28} />
              <strong className="t-label-md-bold">Upload photo</strong>
              <span className="t-label-sm">Tap to choose, or drag it here</span>
            </button>
          )}
          <span className={styles.photoActions}>
            {draft.image && (
              <button type="button" className={cx(styles.uploadBtn, "t-label-md-bold")} onClick={() => fileRef.current?.click()}>
                <Upload size={18} /> Replace photo
              </button>
            )}
            {base && draft.image !== base.image && !added && (
              <button type="button" className={cx(styles.ghostBtn, "t-label-sm")} onClick={() => set({ image: base.image })}>
                Use the original photo
              </button>
            )}
            <span className={cx(styles.muted, "t-label-sm")}>A bright, side-on photo works best. JPG or PNG.</span>
          </span>
        </div>
        {errors.photo && (
          <p className={cx(styles.fieldError, "t-label-sm")} role="alert">
            {errors.photo}
          </p>
        )}
      </div>

      <div className={styles.fields}>
        <TextField id={`c-${uid}-name`} label="Name" value={draft.name} error={errors.name} onChange={(e) => set({ name: e.target.value })} />
        <TextField
          id={`c-${uid}-desc`}
          label="Short line in English"
          hint="Shown under the name, e.g. “Rye sourdough”"
          value={draft.descriptor}
          onChange={(e) => set({ descriptor: e.target.value })}
        />
        <TextField
          id={`c-${uid}-weight`}
          label="Weight"
          placeholder="750 g"
          value={draft.weight}
          error={errors.weight}
          onChange={(e) => set({ weight: e.target.value })}
        />
        {(isNew || added) && (
          <TextField
            id={`c-${uid}-price`}
            label="Price (€)"
            inputMode="decimal"
            placeholder="6.50"
            value={draft.price}
            error={errors.price}
            onChange={(e) => set({ price: e.target.value })}
          />
        )}
        {(isNew || added) && (
          <div className={cx(styles.badgeField, styles.wide)}>
            <span className="t-label-md-bold">Category</span>
            <div className={styles.labels} role="group" aria-label="Category">
              {CATS.map((c) => (
                <button key={c.id} type="button" className="t-label-md-bold" aria-pressed={draft.category === c.id} onClick={() => set({ category: c.id })}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {(isNew || added) && (
          <div className={styles.badgeField}>
            <span className="t-label-md-bold">Loaves baked each day</span>
            <Stepper size="sm" label="Loaves baked each day" value={draft.stock} min={0} max={99} onChange={(n) => set({ stock: n })} />
          </div>
        )}
        <div className={styles.badgeField}>
          <span className="t-label-md-bold">Badge</span>
          <Segmented label={`Badge for ${draft.name || "the bread"}`} value={draft.badge} onChange={(v) => set({ badge: v })} options={BADGES} />
        </div>
        <div className={styles.badgeField}>
          <span className="t-label-md-bold">Labels</span>
          <div className={styles.labels} role="group" aria-label={`Labels for ${draft.name || "the bread"}`}>
            {TAGS.map((t) => (
              <button key={t.value} type="button" className="t-label-md-bold" aria-pressed={draft.tags.includes(t.value)} onClick={() => toggleTag(t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.switchRow}>
          <span>
            <strong className="t-label-md-bold">Sold out badge</strong>
            <span className={cx(styles.muted, "t-label-sm")}>Shows “Sold out” in the shop until you switch it off</span>
          </span>
          <Switch label={`${draft.name || "New bread"} sold out today`} on={draft.soldOut} onChange={(v) => set({ soldOut: v })} />
        </div>
        <div className={styles.wide}>
          <TextArea
            id={`c-${uid}-long`}
            label="Description"
            hint="On the bread's own page"
            rows={3}
            value={draft.longDescription}
            onChange={(e) => set({ longDescription: e.target.value })}
          />
        </div>

        {/* Ingredients and allergens (EU 1169/2011) */}
        <div className={styles.wide}>
          <TextArea
            id={`c-${uid}-ingredients`}
            label="Ingredients"
            hint="Put allergens between two stars to make them bold, e.g. **rye** flour, water, salt"
            rows={3}
            value={draft.ingredients}
            error={errors.ingredients}
            onChange={(e) => set({ ingredients: e.target.value })}
          />
        </div>
        {/* Allergens: one section, a calm summary, the full list only when editing */}
        <section className={cx(styles.allergens, styles.wide)} aria-labelledby={`c-${uid}-allergens`}>
          <div className={styles.allergensHead}>
            <h3 id={`c-${uid}-allergens`} className="t-heading-h8">
              Allergens
            </h3>
            <p className={cx(styles.allergenSub, "t-label-sm")}>The 14 EU allergens, required by law. Update them whenever the recipe changes.</p>
          </div>
          {!allergensOpen ? (
            <>
              <dl className={styles.allergenSummary}>
                <div>
                  <dt className="t-label-sm">Contains</dt>
                  <dd className="t-label-md">
                    {draft.allergens.length ? draft.allergens.map((a) => ALLERGEN_LABEL[a]).join(", ") : "None of the 14"}
                  </dd>
                </div>
                <div>
                  <dt className="t-label-sm">May contain traces of</dt>
                  <dd className="t-label-md">
                    {draft.mayContain.length ? draft.mayContain.map((a) => ALLERGEN_LABEL[a]).join(", ") : "Nothing listed"}
                  </dd>
                </div>
              </dl>
              <div>
                <Button variant="secondary" size="medium" className={styles.btn44} onClick={() => setAllergensOpen(true)}>
                  Edit allergens
                </Button>
              </div>
            </>
          ) : (
            <>
              <ul className={styles.allergenList}>
                {ALLERGENS.map((a) => {
                  const status: AllergenStatus = draft.allergens.includes(a) ? "contains" : draft.mayContain.includes(a) ? "may" : "no";
                  return (
                    <li key={a} className={styles.allergenRow}>
                      <span className="t-label-md-bold">{ALLERGEN_LABEL[a]}</span>
                      <Segmented
                        label={`${ALLERGEN_LABEL[a]} in ${draft.name || "this bread"}`}
                        value={status}
                        onChange={(v) => setAllergen(a, v)}
                        options={[
                          { value: "no", label: "No" },
                          { value: "contains", label: "Contains" },
                          { value: "may", label: "May contain" },
                        ]}
                      />
                    </li>
                  );
                })}
              </ul>
              <div>
                <Button variant="secondary" size="medium" className={styles.btn44} onClick={() => setAllergensOpen(false)}>
                  Done
                </Button>
              </div>
            </>
          )}
        </section>
      </div>

    </div>
      <div className={cx(styles.stickyBar, tried && errorCount > 0 && !confirmLeave && !confirmDelete && styles.stickyBarError)}>
      {tried && errorCount > 0 && !confirmLeave && !confirmDelete && (
        <p className={cx(styles.barError, "t-label-sm")} role="alert">
          <AlertCircle size={16} />
          <span>
            {errorCount === 1 ? "1 field needs" : `${errorCount} fields need`} fixing before you can{" "}
            {isNew ? "add this bread" : "save"}.
          </span>
          <button type="button" className={cx(styles.barErrorLink, "t-label-sm")} onClick={showFirstError}>
            Show me
          </button>
        </p>
      )}
      {confirmLeave ? (
        <div className={styles.barConfirm} role="alertdialog" aria-label="Discard your changes?">
          <p className="t-label-md-bold">Discard your changes?</p>
          <div className={styles.actions}>
            <Button variant="secondary" size="medium" className={styles.btn44} onClick={() => setConfirmLeave(false)}>
              Keep editing
            </Button>
            <button type="button" className={cx(styles.dangerBtn, styles.btn44, "t-label-md-bold")} onClick={onDone}>
              Discard
            </button>
          </div>
        </div>
      ) : confirmDelete ? (
        <div className={styles.barConfirm} role="alert">
          <p className="t-label-md-bold">Delete {p?.name}? It leaves the shop and Stock today. To keep it for later, switch “In the shop” off instead.</p>
          <div className={styles.actions}>
            <button type="button" className={cx(styles.dangerBtn, styles.btn44, "t-label-md-bold")} onClick={remove}>
              Delete bread
            </button>
            <Button variant="secondary" size="medium" className={styles.btn44} onClick={() => setConfirmDelete(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          <Button variant="accent" size="medium" className={styles.btn44} onClick={save}>
            {isNew ? "Add bread" : "Save changes"}
          </Button>
          <Button variant="secondary" size="medium" className={styles.btn44} onClick={leave}>
            Cancel
          </Button>
          {edited && (
            <button type="button" className={cx(styles.ghostBtn, "t-label-sm")} onClick={restore}>
              Back to original
            </button>
          )}
          {added && (
            <button type="button" className={cx(styles.ghostBtn, styles.ghostDanger, "t-label-sm")} onClick={() => setConfirmDelete(true)}>
              Delete bread
            </button>
          )}

        </div>
      )}
      </div>
    </div>
  );
}

/* ---------------- Announcement ---------------- */
function Notice() {
  const { admin, setAdmin, showToast } = useStore();
  const [text, setText] = useState(admin.announcement.text);
  const [on, setOn] = useState(admin.announcement.on);
  const [tried, setTried] = useState(false);
  const changed = text !== admin.announcement.text || on !== admin.announcement.on;
  const error = tried && on && !text.trim() ? "Write the notice before showing it." : undefined;

  const save = () => {
    setTried(true);
    if (on && !text.trim()) return;
    setAdmin({ announcement: { text: text.trim(), on } });
    showToast(on ? "Notice is live on the shop" : "Notice saved · hidden from the shop");
  };

  return (
    <div className={cx(styles.panel, styles.formPanel)}>
      <TextArea
        id="c-notice"
        label="Notice"
        hint={`${text.length}/${NOTICE_MAX} · one or two short sentences, e.g. holiday hours`}
        rows={3}
        maxLength={NOTICE_MAX}
        value={text}
        error={error}
        placeholder="Closed 24–26 December. Pre-order your Stollen until the 23rd."
        onChange={(e) => setText(e.target.value)}
      />
      <div className={styles.switchRow}>
        <span>
          <strong className="t-label-md-bold">Show on the shop</strong>
          <span className={cx(styles.muted, "t-label-sm")}>A bar at the top of every page</span>
        </span>
        <Switch label="Show the notice on the shop" on={on} onChange={setOn} />
      </div>
      <div className={styles.previewBox}>
        <span className={cx(styles.metaLabel, "t-label-sm")}>Preview</span>
        {text.trim() ? (
          <AnnouncementBar text={text.trim()} preview />
        ) : (
          <p className={cx(styles.muted, "t-label-sm")}>Your notice will show here.</p>
        )}
      </div>
      <div className={styles.actions}>
        <Button variant="accent" size="medium" className={styles.btn44} onClick={save} disabled={!changed}>
          Save
        </Button>
        {changed && (
          <Button
            variant="secondary"
            size="medium"
            className={styles.btn44}
            onClick={() => {
              setText(admin.announcement.text);
              setOn(admin.announcement.on);
              setTried(false);
            }}
          >
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

/* ---------------- Page text ---------------- */
function Pages() {
  const { admin, setAdmin, showToast } = useStore();
  const [hero, setHero] = useState(admin.pages.heroText || HERO_TEXT);
  const saved = admin.pages.heroText || HERO_TEXT;
  const changed = hero.trim() !== saved;

  const save = (value: string) => {
    const v = value.trim();
    setAdmin({ pages: { ...admin.pages, heroText: v && v !== HERO_TEXT ? v : "" } });
    setHero(v || HERO_TEXT);
    showToast("Home page text saved");
  };

  return (
    <div className={cx(styles.panel, styles.formPanel)}>
      <div>
        <h2 className="t-label-md-bold">Home · line under the title</h2>
        <p className={cx(styles.muted, "t-label-sm")}>The first thing people read on the home page.</p>
      </div>
      <TextArea id="c-hero" label="Text" rows={3} maxLength={160} value={hero} onChange={(e) => setHero(e.target.value)} />
      <div className={styles.actions}>
        <Button variant="accent" size="medium" className={styles.btn44} onClick={() => save(hero)} disabled={!changed || !hero.trim()}>
          Save
        </Button>
        {changed && (
          <Button variant="secondary" size="medium" className={styles.btn44} onClick={() => setHero(saved)}>
            Cancel
          </Button>
        )}
        {admin.pages.heroText && (
          <button type="button" className={cx(styles.ghostBtn, "t-label-sm")} onClick={() => save(HERO_TEXT)}>
            Back to original
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- FAQ ---------------- */
const ORIGINAL_FAQ: FaqItem[] = FAQS.map((f, i) => ({ id: `faq-${i}`, q: f.q, a: typeof f.a === "string" ? f.a : "" }));

function FaqList() {
  const { admin, setAdmin, showToast } = useStore();
  const list = admin.faqs ?? ORIGINAL_FAQ;
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const save = (next: FaqItem[], msg?: string) => {
    setAdmin({ faqs: next });
    if (msg) showToast(msg);
  };
  const move = (i: number, d: -1 | 1) => {
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    save(next);
  };

  return (
    <>
      <p className={cx(styles.muted, "t-body-xsm")}>
        Shown on the FAQ page and on How pickup works, in this order. Hide a question to keep it for later.
      </p>
      <ol className={styles.breads}>
        {list.map((f, i) => (
          <li key={f.id} className={cx(styles.bread, f.hidden && styles.breadHidden)}>
            <div className={cx(styles.breadRow, styles.faqRow)}>
              <span className={cx(styles.breadInfo, styles.faqQ)}>
                <span className={cx(styles.faqNo, "t-label-md-bold")}>{i + 1}</span>
                <strong className={cx(styles.faqText, "t-label-md-bold")}>{f.q || "New question"}</strong>
              </span>
              <span className={styles.order}>
                <button type="button" className={styles.orderBtn} aria-label={`Move “${f.q}” up`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ChevronUpWide size={16} />
                </button>
                <button type="button" className={styles.orderBtn} aria-label={`Move “${f.q}” down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>
                  <ChevronDownWide size={16} />
                </button>
              </span>
              <span className={styles.meta}>
                <span className={cx(styles.metaLabel, "t-label-sm")}>Show</span>
                <Switch
                  label={`Show “${f.q}” on the site`}
                  on={!f.hidden}
                  onChange={(v) => save(list.map((x) => (x.id === f.id ? { ...x, hidden: !v } : x)))}
                />
              </span>
              {(
                <button type="button" className={cx(styles.contentEditBtn, styles.editBtn, editing === f.id && styles.editHidden, "t-label-md-bold")} aria-label={`Edit “${f.q}”`} aria-hidden={editing === f.id || undefined} tabIndex={editing === f.id ? -1 : undefined} onClick={() => setEditing(f.id)}>
                  <Edit size={18} /> Edit
                </button>
              )}
            </div>
            {editing === f.id && (
              <FaqEditor
                item={f}
                onCancel={() => setEditing(null)}
                onSave={(it) => {
                  save(list.map((x) => (x.id === f.id ? it : x)), "Question saved · live on the site");
                  setEditing(null);
                }}
                onDelete={() => {
                  save(list.filter((x) => x.id !== f.id), "Question deleted");
                  setEditing(null);
                }}
              />
            )}
          </li>
        ))}
      </ol>
      {adding ? (
        <div className={cx(styles.panel, styles.addPanel)}>
          <h2 className="t-label-md-bold">New question</h2>
          <FaqEditor
            item={{ id: `faq-${Date.now()}`, q: "", a: "" }}
            isNew
            onCancel={() => setAdding(false)}
            onSave={(it) => {
              save([...list, it], "Question added · live on the site");
              setAdding(false);
            }}
          />
        </div>
      ) : (
        <div className={styles.actions}>
          <Button variant="secondary" size="medium" className={styles.btn44} iconLeft={<Plus size={18} />} onClick={() => setAdding(true)}>
            Add a question
          </Button>
          {admin.faqs && (
            <button
              type="button"
              className={cx(styles.ghostBtn, "t-label-sm")}
              onClick={() => {
                setAdmin({ faqs: null });
                showToast("FAQ is back to the original questions");
              }}
            >
              Back to original list
            </button>
          )}
        </div>
      )}
    </>
  );
}

function FaqEditor({
  item,
  isNew,
  onSave,
  onCancel,
  onDelete,
}: {
  item: FaqItem;
  isNew?: boolean;
  onSave: (it: FaqItem) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [q, setQ] = useState(item.q);
  const [a, setA] = useState(item.a);
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const qErr = tried && !q.trim() ? "Write the question." : undefined;
  const aErr = tried && !a.trim() ? "Write the answer." : undefined;
  return (
    <div className={cx(styles.editor, isNew && styles.editorFlush)}>
      <div className={styles.fields}>
        <div className={styles.wide}>
          <TextField id={`${item.id}-q`} label="Question" value={q} error={qErr} maxLength={120} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className={styles.wide}>
          <TextArea id={`${item.id}-a`} label="Answer" rows={4} value={a} error={aErr} maxLength={600} onChange={(e) => setA(e.target.value)} />
        </div>
      </div>
      {confirm ? (
        <div className={styles.confirm} role="alert">
          <p className="t-label-md-bold">Delete this question? You can&apos;t undo this. To keep it for later, switch Show off instead.</p>
          <div className={styles.actions}>
            <button type="button" className={cx(styles.dangerBtn, styles.btn44, "t-label-md-bold")} onClick={onDelete}>
              Delete question
            </button>
            <Button variant="secondary" size="medium" className={styles.btn44} onClick={() => setConfirm(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          <Button
            variant="accent"
            size="medium"
            className={styles.btn44}
            onClick={() => {
              setTried(true);
              if (q.trim() && a.trim()) onSave({ ...item, q: q.trim(), a: a.trim() });
            }}
          >
            {isNew ? "Add question" : "Save changes"}
          </Button>
          <Button variant="secondary" size="medium" className={styles.btn44} onClick={onCancel}>
            Cancel
          </Button>
          {onDelete && (
            <button type="button" className={cx(styles.ghostBtn, styles.ghostDanger, "t-label-sm")} onClick={() => setConfirm(true)}>
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Shop details ---------------- */
const SHOP_ORIGINAL = { phone: SHOP.phone, email: SHOP.email, street: SHOP.street, city: SHOP.city };

function ShopInfo() {
  const { admin, setAdmin, showToast } = useStore();
  const current = { ...SHOP_ORIGINAL, ...Object.fromEntries(Object.entries(admin.shop).filter(([, v]) => v)) };
  const [d, setD] = useState(current);
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  const err = {
    phone: tried && d.phone.replace(/[^\d]/g, "").length < 6 ? "Enter a phone number customers can call." : undefined,
    email: tried && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) ? "Enter an email like hello@bakery.de" : undefined,
    street: tried && !d.street.trim() ? "Enter the street and number." : undefined,
    city: tried && !d.city.trim() ? "Enter the postcode and city." : undefined,
  };
  const changed = (Object.keys(d) as (keyof typeof d)[]).some((k) => d[k].trim() !== current[k]);

  const save = () => {
    setTried(true);
    if (d.phone.replace(/[^\d]/g, "").length < 6 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) || !d.street.trim() || !d.city.trim()) return;
    const next = Object.fromEntries(
      (Object.keys(d) as (keyof typeof d)[]).filter((k) => d[k].trim() !== SHOP_ORIGINAL[k]).map((k) => [k, d[k].trim()]),
    );
    setAdmin({ shop: next });
    showToast("Shop details saved · updated across the site");
  };

  return (
    <div className={cx(styles.panel, styles.formPanel)}>
      <div>
        <h2 className="t-label-md-bold">How customers reach you</h2>
        <p className={cx(styles.muted, "t-label-sm")}>Used in the footer, on Visit, Contact, checkout and order pages. Opening hours are in Settings.</p>
      </div>
      <div className={styles.fields}>
        <TextField id="c-shop-phone" label="Phone" type="tel" value={d.phone} error={err.phone} onChange={set("phone")} />
        <TextField id="c-shop-email" label="Email" type="email" value={d.email} error={err.email} onChange={set("email")} />
        <TextField id="c-shop-street" label="Street and number" value={d.street} error={err.street} onChange={set("street")} />
        <TextField id="c-shop-city" label="Postcode and city" value={d.city} error={err.city} onChange={set("city")} />
      </div>
      <div className={styles.actions}>
        <Button variant="accent" size="medium" className={styles.btn44} onClick={save} disabled={!changed}>
          Save
        </Button>
        {changed && (
          <Button
            variant="secondary"
            size="medium"
            className={styles.btn44}
            onClick={() => {
              setD(current);
              setTried(false);
            }}
          >
            Cancel
          </Button>
        )}
        {Object.keys(admin.shop).length > 0 && (
          <button
            type="button"
            className={cx(styles.ghostBtn, "t-label-sm")}
            onClick={() => {
              setAdmin({ shop: {} });
              setD(SHOP_ORIGINAL);
              showToast("Shop details are back to the original");
            }}
          >
            Back to original
          </button>
        )}
      </div>
    </div>
  );
}
