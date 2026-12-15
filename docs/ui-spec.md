# UI Specification

The colours and home page follow Udemy's look (local development only); don't use Udemy's assets. Brand (name, logo, colours, font) comes only from `src/config/brand.ts`, `public/brand/`, and the theme variables in `globals.css` (see the root `AGENTS.md`).

## Global rules

- **Desktop web only.** Design for 1280px and wider: minimum supported width 1280px, no mobile or tablet layout, no mobile breakpoints. Playwright runs at 1440×900.
- shadcn/ui components, Tailwind, one consistent spacing scale.
- Every list has loading, empty, and error states. Every form shows field errors next to the field and a toast for the overall result.
- Prices are in USD (`$12.99`); a free course shows **Free**. Ratings show one decimal and the count (`4.6 ★★★★★ (1,203)`).

## Motion

Library: `motion` (`import { motion } from "motion/react"`). Server Components never import it directly: use the small client helpers in `components/common/motion/` (`FadeIn`, `Stagger`, `StaggerItem`). All timings and springs live in `lib/motion.ts`.

- **Feel:** quick and calm. UI transitions 150–300 ms; springs for toggles and hover lifts; nothing loops or bounces.
- **Where:** page enter (fade + 8px rise, enter-only, in `app/template.tsx`) · course rows and result lists stagger in (30–50 ms apart, first 12 items only) · course card hover lift · accordions (course content, player sidebar) · cart item remove (`AnimatePresence` exit) · wishlist heart toggle · custom dialogs and toasts · progress bar and ring fill · payment success check · instructor sidebar collapse.
- **Never:** animate the video player area or large tables, animate `width`/`height` of big blocks (use transform and opacity), or add exit animations to route changes.
- `<MotionConfig reducedMotion="user">` in the root providers, so people who ask for less motion get none.
- Don't put Tailwind `transition-*` classes on an element that Motion animates, and don't add Motion on top of shadcn components that already animate.

## Header (all store and learner pages)

Left to right: logo · **Categories** menu (hover/click opens category list) · wide **search bar** · **Teach** link (goes to "Become an instructor", or to the instructor area if already an instructor) · **My learning** · wishlist ♡ · cart icon with item count · notification bell (Knock feed) · avatar menu (profile, purchase history, instructor area / admin if role allows, sign out).
Signed out: logo · Categories · search · **Log in** · **Sign up**.
Store pages also have a row of category links under the header; it scrolls away with the page.

Admin accounts: an **Admin** link replaces Teach, My learning, wishlist and cart; there are no buy buttons on any page; after login the admin starts at `/admin`.

## Store pages — `app/(store)`

**Home**
1. Signed out: hero banner (headline, sub-text, search or CTA). Signed in, instead: welcome line (avatar, name, profile link) · "Let's start learning" (resume cards, "My learning" link) · "What to learn next" (recommended course cards with wishlist heart and Add to cart / Enroll now).
2. "Browse courses by subject": one tab per category, each with a row of course cards that scrolls sideways.
3. Rows of course cards: "Top rated", then "New courses".
4. Category tiles.

**Course card** (`components/common`)
16:9 thumbnail · title (bold, max 2 lines) · instructor name (small, grey) · rating number + stars + (count) · price. Whole card is a link to the course page.

**Search / category results**
- Title: "N results for 'keyword'" or the category name.
- Left sidebar filters: category (search only; a category page is already one category), rating (4.5+, 4.0+, 3.5+), level, language, price (free / paid / range). Filters live in the URL.
- Top bar: sort menu (Most relevant, Newest, Highest rated, Price low–high, Price high–low).
- Results: horizontal course rows (thumbnail left; title, subtitle, instructor, rating, lecture count + total length + level in the middle; price right). Pagination at the bottom.

**Course detail — `course/[slug]`**
- **Dark top section:** breadcrumb (Category › Course), title, subtitle, rating + count + students, "Created by" instructor, last updated, language.
- **Purchase card** (right column, stays visible while scrolling on desktop): preview thumbnail with play button (opens the free preview in a dialog), price (or **Free**), **Add to cart** for paid courses or **Enroll now** for free courses, ♡ wishlist, "This course includes" (video hours, articles, certificate of completion, lifetime access). If already enrolled: **Go to course** instead of buy buttons.
- **Main column (left):** "What you'll learn" box (two-column checklist) · **Course content** (sections as an accordion; header shows "N sections · N lectures · total length", Expand all; each lecture shows type icon, title, **Preview** link if free, duration) · Requirements · Description (collapsed with "Show more") · Instructor (avatar, name, headline, course count, student count, bio) · Reviews (average + bars for 5→1 stars, then review list with "Show more").

## Learner pages — `app/(learner)`

**Cart** — left: "N courses in cart", list of items (thumbnail, title, instructor, rating, price, Remove, Move to wishlist). Right: total and the **Checkout** button.

**Checkout → payment — `payment/[paymentId]`** — one centred, rounded card: KHQR code, amount (USD), merchant name, countdown (10:00), "Scan with any Bakong-supported banking app", order summary (courses + total). States: waiting (polling), **Payment successful** (Go to My Learning), **QR expired** (the order is cancelled; **Back to cart**).

**My Learning** — tabs **All courses** and **Wishlist**. Grid of course cards with a progress bar and "N% complete" or **Start course**; click opens the player at the last-watched lecture.

**Purchase history** — table: date, courses, total, status (Paid, Cancelled), order number.

**Account / profile** — avatar, name, headline, bio; "Become an instructor" status card.

## Course player — `app/(learn)` (full-screen layout, no store header)

- **Top bar (dark):** logo · course title · progress ring with "Your progress" popover · Leave a rating · back to course.
- **Main area:** video (Mux Player) or article content; under it tabs **Overview** (course description, instructor) and **Reviews**.
- **Right sidebar "Course content":** sections as an accordion, each lecture with a checkbox (marks complete), title, duration; current lecture highlighted; sidebar can be collapsed.
- **Next / Previous** lecture buttons; at 100% a dialog: "You completed the course" with **Download certificate**.

## Instructor area — `app/instructor`

Own layout, like Udemy's instructor area: dark icon rail that widens on hover (**Courses**, **Dashboard**) and a simple top bar (Student view link, notification bell, avatar).
- **Courses list:** search, sort, **New course**; rows with thumbnail, title, status badge (Draft, In review, Published, Rejected, Unpublished), price, students, rating, updated date; hovering a row shows **Edit / manage course**; **Unpublish** / **Publish** on the right.
- **Course editor:** left step menu — **Basics** (title, subtitle, description, category, level, language, what you'll learn, requirements, thumbnail) · **Curriculum** (sections and lectures, drag to reorder, upload video with progress, article editor, free-preview toggle) · **Pricing** (**Free course** switch, or a price in USD; free sets the price to 0) · **Submit for review** (checklist of what's missing). Status bar at the top.
- **Dashboard** (`/instructor/performance`): tabs **Revenue** (earnings = 37% of the price, gross sales, daily earnings chart) · **Students** (totals, daily enrollments chart) · **Rating** (average, count, latest reviews), then a table per course.

## Admin area — `app/admin`

Own layout with sidebar: **Overview**, **Instructor applications**, **Course reviews**, **Categories**, **Users** (view only), **Orders**.
**Visual style:** the owner's reference: light theme with a teal accent, plus a dark mode button in the top bar (admin only). Overview: 7/14/30-day switch, totals strip, sales vs platform share chart, orders-paid gauge, course pipeline, needs-attention list, review queue card.
Tables use the URL for page/sort/filter. Rows open a detail dialog; approve/reject actions ask for a reason when rejecting.

## Auth

Login and registration happen on Keycloak's hosted page (matching its look to the brand is a later, optional ticket with Keycloakify). Until Keycloak is used, `AUTH_MODE=mock` shows local `/login` and `/register` pages with test accounts. Every link points to `/sign-in`, which picks the right one.
