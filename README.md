# Kern & Krost — bakery pickup website

A working prototype for Kern & Krost, a fictional Munich bakery. Customers reserve today's bread online and pick it up after work, so it doesn't sell out before they get there. It's built from the Kern & Krost Figma file (its variables, components and screens) and works on desktop, tablet and phone.

- **Shop:** browse today's bread with live stock, Help me choose (a bread advisor), a cart, a pickup slot until 19:00 on weekdays, checkout, and an order page with status. Payment is a demo.
- **Bakery view** (`/admin`): the staff side. Orders board, stock today, bake list, sales, settings, and Content, where the owner edits breads, allergens, FAQ, the announcement bar, page text and shop details.
- **No backend:** orders, edits and accounts are saved in the browser, so it's a prototype, not a live shop.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · CSS Modules · design tokens as CSS custom properties, named like the Figma variables. There's no UI framework and no Tailwind, so every style traces back to a Figma variable.

**Credits:** icons from [Hugeicons](https://hugeicons.com) and [Phosphor Icons](https://phosphoricons.com). Bread photos are AI-generated. The crunch sound is credited under Fresh-from-the-oven details.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Deploy by importing the repo on [Vercel](https://vercel.com/new). It needs no configuration.

## Pages

Navigation is four task-based sections; help pages live in the footer.

| Route | What it is |
| --- | --- |
| `/` | Home: hero, today's bread grid, craft, bakery, pickup steps, reviews |
| `/bread` | **Shop**: category filters, one product card everywhere |
| `/bread/[slug]` | Product: gallery, stock, add to order, ingredients, allergens, nutrition, storage, customer reviews (filter by stars, sort by newest / highest / lowest / most helpful) |
| `/pickup` | **How pickup works**: steps + live slot picker + FAQ |
| `/our-story` | **Our story**: merged "Our craft" + "The bakery" |
| `/visit` | **Visit**: merged "Visit us" + "Our location" (one map, one address) |
| `/contact`, `/faq` | Help (footer) |
| `/wishlist` | Saved breads (header heart): summary bar, "Add all to order", clear, empty state with customer favourites. Saved on the device. |
| `/account` | **My bakery**: password-free sign-in by email link (demo opens the link in place), current order, your usual (automatic or pinned), favourite pickup time, allergens to avoid, SMS-when-ready toggle, wishlist, past orders with "Order again", sign out. |
| `/order` | **Your order**: status timeline (received → baking → ready for pickup → collected), "Show at the counter" code, change pickup time, cancel, order again. A demo switch previews later stages. |
| `/checkout` | Contact → pickup slot → payment → confirmation |
| `/admin` | **Bakery view** (staff tool, footer link "Bakery view (demo)"): PIN sign-in, orders board, stock today, bake list, sales, settings and Content (owners). No shop header/footer. |
| unknown URL | 404 |

`/our-craft`, `/bakery` and `/our-location` redirect to the merged pages (`next.config.ts`).

## What changed after the UX review (v2)

- **IA:** 5 overlapping nav items → Shop · How pickup works · Our story · Visit. Address and map now live on one page. Footer columns are real links (Shop / Bakery / Help / Find us).
- **One source of truth:** address and opening hours come from `src/data/site.ts` everywhere (footer included).
- **Stock:** each bread has today's stock. Cards and product pages show "Only 3 left today" / "Sold out today"; steppers and the cart can't exceed stock.
- **Pickup slots:** 30-minute slots from 08:00, three days ahead. On weekdays the pickup shelf stays open until 19:00 (last slot 18:30), after the shop closes at 18:00, because customers can only come after work. Other rules: same-day needs 1 hour, some slots fully booked. Pick in the cart drawer, on the Pickup page or at checkout; the choice carries through and is re-validated on submit.
- **Food information:** ingredients with allergens in bold, "may contain" warning, nutrition per 100 g, storage (EU Regulation 1169/2011 requires allergen info for food sold online).
- **Reviews per bread:** `src/data/reviews.ts` holds written reviews for each bread. Each product's rating and review count are calculated from them, so cards, product pages, filters and averages always agree. The home summary (4.8 · 189) is the bakery's overall rating across all channels.
- **Credible data:** realistic ratings (4.6–4.9), review distribution adds up to 100%, no false gluten-free claim, every review names a real product.
- **One product card** with quick add (Home and Shop), shorter than before; home uses a static grid of 6 instead of a carousel. Reviews: the rating summary stays; the review carousel is now a stacked list of 3 with a short centred divider between reviews and "Show all reviews" (secondary) at the bottom revealing the rest.
- **Clear CTAs:** "Add to order" (cards), "Order for pickup" (hero → shop), "See how pickup works", "Plan your visit".
- **UI:** section titles 64 → 48 px, page titles 96 → 74 px (the home hero keeps 112 px as the single loud moment); WCAG AA fixes for the Hot badge, green status text and 12 px labels (now 14 px); outlined favorite heart; product card buttons use the Figma Accent style (dark on hover), "See all / Show more" are secondary; no auto-advancing carousels.
- **Buttons:** the `.pressable` utility (`globals.css`) applies the soft Figma button shadow. When pressed, the button shrinks to 97%, its shadow tightens and its colour darkens a step (80 ms). On release it springs back with a small overshoot. With reduced motion only the colour changes. The tick in "Added" pops in (`.tick-pop`).
- **Wishlist feedback:** hovering a heart shows a tooltip ("Save to wishlist" / "Remove from wishlist", or "Wishlist (3)" in the header). Saving makes the heart pop with a soft ring, and the header heart bumps with its count. Tooltips are a global `data-tip` attribute (`globals.css`): they appear on hover with a short delay and on keyboard focus, and not on touch screens.
- **Fly to cart:** `src/lib/flyToCart.ts` arcs a copy of the bread photo into the header cart (720 ms), then the cart bumps. Android phones get a 12 ms haptic tap. No sounds on purpose: shoppers browse with the sound off, and sound on a website feels intrusive.

Token values that differ from Figma are commented in `tokens.css` so the Figma file can be updated to match.

## Help me choose (bread advisor)

- **Opened by the customer, never by itself.** Entry points: a slim banner under the shop title ("Not sure which bread?") and a filled "Not sure? Help me choose" pill in the home "Baked Today" header.
- **How it works:** free text ("mild bread for kids' sandwiches") is matched to needs, and chips refine it (what it's for, taste, diet). It shows the top 3 breads with reasons, low-stock warnings, "Add to order", and notes such as "sold out today" or the shared-kitchen nut warning.
- **Uses only real data** (`src/lib/advisor.ts`): allergens, tags and today's stock from `products.ts`, plus a baker's profile for each bread (uses, taste, how long it keeps, pairings). It can't invent ingredients or recommend sold-out bread.
- **Product pages** show "Goes well with" (foods) and "Often ordered with" (3 breads), from the same profiles.
- **Going live with AI:** keep the `advise()` contract and replace the matching with a call to an AI model (e.g. the Claude API) from a Next.js route handler, giving it the product data and profiles as context. Check its picks against the allergen filters before showing them.

## Hero bread switcher

`components/sections/Hero.tsx` shows 3 featured breads as cut-outs (`hero-*.webp`, all facing the headline).
- **Motion:** the old loaf rolls out one way while the new one rolls in with a soft overshoot.
- **Caption:** the bread's name, descriptor and price link to its product page, so the animation is also a shortcut to a product.
- **Controls:** arrows, dots with a fill that shows time until the next bread, and swipe on phones (arrows are hidden there).
- **Autoplay:** every 6.5 s. It pauses on hover, focus, touch and in background tabs, and is off for people who've turned off animations.
- CSS transforms only, no libraries.

## Fresh-from-the-oven details

All of these use real data (each bread's `bakedAt`, opening hours, the customer's last order), so the copy is always true. Helpers are in `lib/freshness.ts`, `lib/useNow.ts` and `lib/sound.ts`.

1. **Live freshness:** for the first 3 hours after its bake time, a card or product page shows "Out of the oven 42 min ago" with a softly pulsing orange dot. Before the bake it shows "In the oven · ready at 7 am", and later "Fresh today · baked at 7 am".
2. **Steam:** soft CSS/SVG wisps rise over warm loaves on cards, the hero and the first product photo. They show only while the bread is warm, and are hidden for people who've turned off animations.
3. **Crumb close-up:** on product pages, hover follows the pointer at 2.2× zoom; on touch, a tap zooms in at that spot and a second tap zooms out. Swipe still changes photos.
4. **Time-of-day greeting** above the hero headline, e.g. "Good morning. Sauerteigbrot and Brötchen are still warm", "Last loaves of the day", or the before-opening and closed messages.
5. **Crunch sound, off by default:** a speaker toggle in the header (in the ☰ menu on phones). When on, adding bread plays one of three ~0.5 s bites (`public/sounds/crunch-1..3.mp3`, 7 KB each), cut from "Bite in crunchy bread" (freesound_community, Pixabay), with a slight random pitch. The choice is saved. Pixabay content is free to use; credit is appreciated but not required.
6. **Haptics:** a 12 ms tap on add to cart (Android), and a double tap when an order becomes ready (order page and site banner).
7. **Meet the baker** on each product page: "Shaped by Thomas, who has been baking Bavarian rye since he was 16" (`data/bakers.ts`, fictional).
8. **Live bakery day** on Our story: "Right now, 05:30: In the stone oven", with the current step highlighted and a "Now" badge.
9. **Pickup bag:** the "Ready for pickup" card shows an illustrated kraft bag with the customer's first name handwritten on it (Caveat font) and the order number.
10. **Your usual:** returning customers see "Welcome back, Clara. Your usual Roggenbrot? Add · €11" under the hero buttons, or "sold out today, back tomorrow".

## Light account (guest-first)

Nobody has to sign in to order. Accounts are offered, never required.
- **After checkout:** "Save your details for next time? We'll email you a sign-in link. No password."
- **Sign in on `/account`:** three ways, all leading to the same account:
  - **Continue with Google / Apple** (demo: a stand-in account chooser; Apple offers "Hide my email").
  - **Email link** (default): enter an email, then "Check your inbox". In the demo, the email's link can be opened on the page.
  - **Password** (optional): "Use a password instead"; any 8+ characters creates the account in the demo. "Forgot it? Email me a link instead" switches back.
  - My bakery shows how you signed in ("Signed in with Google as …").
- **What an account adds:**
  - Checkout name, email and phone are pre-filled.
  - The favourite pickup time is pre-selected on the first day it's free ("Your usual time, from My bakery").
  - The pinned or most-ordered bread powers "Welcome back… your usual" on the home page.
  - Allergens to avoid pre-fill "Help me choose".
  - "We'll text you when it's ready" shows on the order page.
- **Your reviews:** signed-in customers can write one review per bread on the product page (star picker, 10–500 characters), then edit or delete it there or in "Your reviews" on My bakery. Edits show "edited". Breads you ordered but haven't reviewed are suggested. Reviews show with first name and last initial; "Verified purchase" only if you ordered that bread. Stars and counts on cards, product pages and the home page are recalculated live (`lib/useReviews.ts`). Signed out, the product page says "Sign in to review".
- **Order history:** `orders` in the store keeps the last 20 orders, each with "Order again".
- **Header:** a person icon, which becomes your initial once signed in. On phones it's "Sign in" / "My bakery" in the ☰ menu. The footer links to My bakery too.
- **Prototype limit:** all of this is stored in the browser (localStorage), so it's per device. For a live shop:
  - keep the account and orders on the server (e.g. Shopify customer accounts, or Supabase with email magic links);
  - send real emails and SMS;
  - add a privacy notice and account deletion (GDPR).

## Prices

Prices are in euros (`formatPrice` in `lib/format.ts`: "€14", "€6.50"). The Figma file used dollars.

## Bakery view (/admin)

The staff side of the same shop. It shares the browser store with the shop, so a change here shows up in the shop at once, even in another tab (a `storage` listener in `lib/store.tsx` re-reads the store).

- **Sign-in:** tap your name, type a 4-digit PIN (keypad or keyboard; wrong PIN shakes). Demo PINs are on the screen: Clara 1234, Thomas 2468 (owners), Jonas 1111, Lena 2222 (counter).
- **Roles:** counter staff see Orders and Stock today (counts only). Owners also see the bake list, sales, settings, prices and visibility. "View as counter/owner" switches for the demo.
- **Orders:** Today / Tomorrow, slot strip (orders per half hour against the slot limit, closed slots hatched), search by number or name, slot dropdown. Three columns: **To prepare → Ready → Done** (collected, no-show or cancelled). Each order is a two-line row (time · name / items · total, "Due €x" if paid at pickup) with one action: "Mark ready" (Accent button) or "Handed over" (Primary button), both the shared 44px Button, so 10+ orders fit on screen. Rows flag "Next up" (within 30 min) and "Slot started". Phones show one column at a time.
- **Order detail:** tap a row to open a side panel (a bottom sheet on phones): call or email the customer, items and payment, notes, Mark ready / Handed over / Not collected / Back to the shelf / Reopen, and "Cancel order…" with a reason (brand dropdown). A bakery cancellation shows on the customer's `/order` page with the reason.
- **New-order alerts:** orders that arrive while the board is open get a "New" tag and a gold glow, a "1 new order" bar with "Mark all as seen", a count on the Orders tab and in the browser tab title, a toast, a short counter bell (`playChime` in `lib/sound.ts`, toggle "Order sound on/off") and a haptic tap. Demo: "Simulate a new order", or place an order in the shop in another tab.
- **Demo controls** sit in a small "Demo" pill (bottom right) that opens a menu: Simulate a new order, View as counter/owner, Open the shop in a new tab.
- **Scrolling:** the main area and every inner list use `ScrollArea` (`components/ui/ScrollArea.tsx`): native scrolling with a drawn, draggable tan pill handle, because Chrome ignores custom scrollbar shapes.
- **Layout by width:** full sidebar from 1200px; an icon rail (84px) on tablets and small laptops, 768–1199px; a slim top bar plus bottom tab bar on phones.
- **Phone navigation:** a bottom tab bar (Orders · Stock · Bake list · Sales · Settings) so no tool is hidden off-screen.
- **Stock today:** shelf count stepper and Sold out switch (shop shows "Only 2 left" / "Sold out"); owners also edit price and hide a bread from the shop.
- **Bake list:** per bread, pre-ordered + shelf (editable) = total to bake, for tomorrow or the next two days. Print-friendly. An **oven plan** lays the loads out on the morning clock across a three-deck stone oven (rye first, sweet last) and says whether the last load is out before the doors open; it updates as you change the shelf numbers. "Tonight's mix" gives dough, flour, water and starter in kg.
- **Sales:** a period dropdown (Today, This week, Last week, This month, Last month). KPIs for the period with the change vs the previous one (compared like for like, day for day). A grouped bar chart compares the period with the one before: by pickup hour for Today (vs the same weekday last week), by day for weeks, and week by week for months (vs the same weeks of the month before). Unfinished days or weeks are hatched and labelled "so far". Hover or focus shows both values and the % change; a hidden table serves screen readers. The two colours passed the dataviz colour-blind check. Today also shows sold out and left on the shelf; other periods show best sellers.
- **Content** (owners only): what customers read, without touching the code.
  - **Breads:** edit name, short line, weight, description, badge, labels, Sold out, photo (upload or drag and drop, resized to 900px WebP) and ingredients. The editor is its own screen with "← All breads" at the top and Save / Cancel stuck to the bottom. Leaving with unsaved changes asks first. Errors show how many fields need fixing and "Show me".
  - **Allergens:** a summary (Contains / May contain traces of) and "Edit allergens", which opens the 14 EU allergens with a No / Contains / May contain choice each.
  - **Add a bread** with price, category and loaves per day. It appears in the shop and in Stock today. Original breads can only be hidden; added breads can be deleted.
  - **FAQ** (add, edit, reorder, delete, show/hide), **Announcement** (a bar on every shop page), **Page text** (the line under the home title) and **Shop details** (phone, email, address, used in the footer, Visit, Contact, checkout and order pages).
  - Save stays disabled until something changes.
- **Settings:** "Your week at a glance" shows the next 7 days as a heat strip: opening hours, each pickup slot shaded by how full it is, full and closed slots marked, and a now line. Then opening hours per day group, orders per slot, close single slots for any of the next 7 days, team list, Reset demo data. Pickup slots, checkout, the footer and greetings follow these.
- **Dropdowns:** every dropdown in the site is the brand `Select` (`components/ui/Select.tsx`): cream panel, tan border, gold check, keyboard and screen-reader support. There are no native `<select>`s.
- **Demo data:** other customers' orders are generated per day (`seedOrders` in `lib/bakery.ts`), the same every time for a given date.
- **Prototype limit:** a real bakery tool needs a server: staff accounts and PIN checks on the server, a shared order database, live updates (e.g. Supabase realtime), and an audit log.

## After the order

- **Status comes from the clock** (`src/lib/orderStatus.ts`):
  - received until 4 am on the pickup day;
  - baking until the slot;
  - ready for pickup until closing time;
  - then collected.
- A real shop would get this from its order system. The **demo switch** on `/order` previews the later stages without waiting.
- **Changing or cancelling** is allowed until 1 hour before the slot, the same notice as booking. After that, the page offers to call. The picker reuses `PickupPicker` in controlled mode (`value` / `onChange`), so the cart's own pickup choice isn't touched.
- **Ready for pickup:**
  - a green status card with the order number to show at the counter;
  - a site-wide green banner ("Your bread is ready… collect by 18:00") on every other page: the web version of a notification.
- **Order the same again** puts the same items back in the basket after collection or cancellation.
- Links: the checkout confirmation has "Track your order"; the footer and mobile menu have "Your order".

## Header and gold

- The desktop header is 96px (Figma had 181px), with a 176px logo and 18px links. On tablets it is 80px, on phones 64px. The `--header-h` token also drives sticky offsets.
- **Gold is kept for actions:** the cart button is the header's gold action, and the active nav underline is cream.
- Decorative borders use calmer tan tokens instead of gold (`--border-base-subtle` #dcc195, `--border-base-mild`, `--border-inverse-subtle` #f1dfbf). Gold now mostly means "you can press this".

## Mobile and tablet

The site is responsive: the same pages and components, with layout rules for smaller screens.

- **Breakpoints:** mobile up to 767px, tablet 768–1199px, desktop from 1200px. The header switches to its compact form below 1024px.
- **Tokens shrink, components don't change:** `tokens.css` lowers type sizes, gutters and section gaps per breakpoint. Each CSS module adds only the layout changes it needs, such as stacking columns or 1-up grids.
- **Header:** slim 64px bar with logo, search, wishlist, cart (with a count badge) and a ☰ menu. The menu sheet has the 4 sections, Wishlist, FAQ, Contact, address and hours.
- **Bottom bar instead of a tab bar** (`components/layout/MobileOrderBar.tsx`):
  - On product pages, "Add · €11" appears once the inline button scrolls away.
  - On other pages, "View order (n) · €x" shows when the basket has items.
  - In checkout, "Place order" sticks to the bottom.
  - The page gets bottom padding while a bar shows.
- **Sheets:** cart and "Help me choose" slide up from the bottom. Toasts move under the header and hide while the cart is open.
- **Product page:** edge-to-edge photo you can swipe, small thumbnails.
- **Shop:** category pills scroll sideways.
- **Checkout:** order summary collapses ("Show order · 1 item · €11").
- **Touch:** buttons are at least 44–48px tall. Inputs are 16px so iOS doesn't zoom in. Hover-only effects (tooltips, card lift) are off on touch.
- Checked at 320, 375, 820, 1024, 1280 and 1600px: no sideways scrolling, no console errors.

## Project structure

```
src/
  app/                    one folder per route (page.tsx + page CSS)
  components/
    ui/                   Figma components: Button, Stepper, Chips, Rating, Field, Select (brand dropdown), FavoriteButton, icons
    admin/                Bakery view: PIN sign-in, orders board, stock, bake list, sales, settings, content
    layout/               SiteHeader, SiteFooter, ShopChrome (hides them on /admin)
    cart/                 CartDrawer + Toast
    product/              ProductCard (home), CollectionCard (/bread)
    sections/             home page sections
    page/                 shared page blocks: PageTitle, Accordion, TrustBadges, MapCard, carousels, ContactDetails
    views/                interactive page bodies (collection, product, checkout, contact)
  data/                   products.ts, reviews.ts, site.ts (address, hours, FAQs), staff.ts (demo team + PINs)
  lib/                    store.tsx (cart/favorites/orders/admin), bakery.ts (admin settings → shop, demo orders), pickup.ts, format.ts
  styles/
    tokens.css            ← all Figma variables
    typography.css        ← one class per Figma text style (t-heading-h1, t-body-md, …)
public/images, public/icons
scripts/svg-to-icons.py   regenerates components/ui/icons.tsx from Figma SVG exports
```

## Design tokens

`src/styles/tokens.css` mirrors the Figma variables. Names follow the Figma path in kebab-case, with the duplicated "SYSTEM" tier removed:

| Figma variable | CSS |
| --- | --- |
| `BUTTON SYSTEM/button/primary/strong/bg/default` | `--button-primary-strong-bg-default` |
| `NAVIGATION SYSTEM/navigation/header/bg/bg` | `--navigation-header-bg` |
| `Product/most loved/bg/subtle` | `--product-most-loved-bg-subtle` |
| `Gap/72` | `--gap-72` |

Change a value there and every component follows. Typos in Figma names (`deafult`, `familty`) are corrected in CSS.

## Meet our bakers

`/our-story#bakers`: four hand-drawn portraits (`public/images/bakers/`) with name, role, years at the oven (a little stamp), one human detail, shift start, favourite way to eat bread, and links to the breads each one bakes. Data lives in `src/data/bakers.ts`. The founders' surnames, Clara **Kern** and Thomas **Krost**, are where the bakery's name comes from. Product pages show the baker's face ("Shaped by Thomas …") with a link to the section.

## Swapping photos

All photos live in `public/images/` and are referenced by filename. To swap one, replace the file and keep the name, or change the path in `src/data/products.ts` (products) or the page file. The search dropdown uses cut-out copies with a transparent background (`*-thumb.webp`, 112×80). If you replace a `*-card.webp` photo, make a matching `*-thumb.webp` too, or the search keeps showing the old bread. Two gallery photos (`gallery-handcrafted.png`, `gallery-community.png`) are temporary crops, because those layers are clipped in Figma.

## Font

Museo Sans Rounded loads from the Adobe Fonts kit `axt4tft` in `src/app/layout.tsx`. Add your production domain to the kit's allowed domains in Adobe Fonts before going live.

## Making it a real shop

- **Products:** replace `src/data/products.ts` with a CMS or the Shopify Storefront API. Components only depend on the `Product` type.
- **Payments:** in `CheckoutView.tsx`, swap the demo submit for a Stripe Checkout session (a route handler in `app/api/checkout/route.ts`) or Shopify's checkout URL.
- **Orders and emails:** `placeOrder` in `lib/store.tsx` is the single place to call your backend.
- **Map:** `MapCard` uses a static image. Replace it with Mapbox or Google Maps when ready.
