---
title: "No Budget for LEGO This Christmas, So I Built a Virtual 3D Brick Studio (Part 2)"
published: false
description: "How I built BrickPop—a Three.js virtual brick studio with Canva gift vouchers, lazy-loaded kits, instanced mesh rendering, earned Build Certificates, and LDraw (.ldr) / BrickLink Studio (.io) blueprint export."
tags: threejs, react, typescript, webdev
series: Building Holiday Games for Kids
cover_image: ./public/assets/sakura_bonsai_devto_cover_1000x420.png
---

> **Series: Building Holiday Games for Kids**
> - **Part 1:** [Building *Block World* — A Minecraft-Inspired Virtual Block Sandbox for Kids](#link-to-part-1-block-world) *(replace with your Part 1 Dev.to URL)*
> - **Part 2:** **BrickPop — Turning Holiday Gift Vouchers Into a 3D Virtual Brick Studio** *(You are here)*

---

## When the Holiday Budget Is Zero, You Ship a Toy Store in Three.js

In [Part 1](#link-to-part-1-block-world), I built *Block World* after watching how much joy a physical Minecraft-inspired block set brought to the kids in my family.

This Christmas, I wanted to follow that up for my nieces—who are obsessed with intricate LEGO botanical and holiday sets—except I had **zero budget for Christmas gifts** this year. Have you seen the price of a 300-piece botanical bonsai or winter village set lately?

So I asked a different question: *What if I couldn't buy them boxes of plastic bricks, but I could build them a studio that feels like opening a real premium build kit—numbered bags, step-by-step instruction manuals, tactile snap sounds, and an earned keepsake certificate when they finish?*

That's how **BrickPop** was born.

---

## Try the Live Studio (Right Here in This Post)

Every kit in BrickPop starts in **360° Display Mode** so anyone can orbit, zoom, and inspect every brick before unlocking it.

To test the full interactive build experience inside the embedded studio below, open the top-left **Kit Switcher** (or the Display Mode unlock box) and enter this sample reader voucher code:

- **Sample Unlock Code:** `BRICKPOP-CLASSIC` *(unlocks the 94-piece Classic Evergreen Tree)*

<!-- ===================================================================== -->
<!-- GOOGLE CLOUD RUN EMBED PLACEHOLDER                                    -->
<!-- Replace YOUR_CLOUD_RUN_URL with your deployed Google Cloud Run URL    -->
<!-- Note: On Dev.to, you can also use a liquid embed or a clickable launch -->
<!-- card if your target embed provider restricts raw iframes.             -->
<!-- ===================================================================== -->
```html
<iframe
  src="https://YOUR_CLOUD_RUN_URL/?unlock=BRICKPOP-CLASSIC"
  title="BrickPop 3D Virtual Brick Studio"
  width="100%"
  height="720"
  style="border: 1px solid #2b2d33; border-radius: 10px; background: #161719;"
  allow="fullscreen"
  loading="lazy"
></iframe>
```

*Prefer a full-screen workbench? [Launch BrickPop on Google Cloud Run →](https://YOUR_CLOUD_RUN_URL)*

---

## Making It Feel Like a Real Gift: Editable Canva Vouchers

Sending a kid a plain URL doesn't feel like Christmas morning. A physical envelope with a colorful voucher card does.

I designed a set of **editable gift vouchers in Canva**—one for each kit—so I could print them out (or send them as festive cards) with each niece's name and a secret kit code printed inside.

![Canva Holiday Gift Voucher — Front Preview](https://PLACEHOLDER_CANVA_VOUCHER_FRONT_IMAGE_URL)
*Placeholder: Swap in a screenshot of your printable Canva voucher cards.*

![Canva Holiday Gift Voucher — Inside Code & QR Flow](https://PLACEHOLDER_CANVA_VOUCHER_INSIDE_IMAGE_URL)
*Placeholder: Swap in a screenshot showing the voucher code / QR unlock flow.*

Under the hood, the voucher flow stays completely serverless and lightweight:

1. Each voucher code (or deep link like `?unlock=BRICKPOP-CLASSIC`) is normalized and hashed client-side using **SHA-256** (`crypto.subtle.digest`, with a tiny pure-TypeScript fallback for restricted contexts).
2. BrickPop compares the digest against its map of kit code hashes—so the plain-text codes aren't sitting right inside UI strings—and persists unlocked kits in `localStorage`.
3. Once unlocked, the kit flips immediately from **Display Mode** into an interactive workbench with **Bag 1, Bag 2, and Bag 3** ready to open.

---

## Six Curated Kits Designed Around Real-World Coordination Skills

Real brick kits aren't just about the final display model—they're structured exercises in **spatial reasoning, visual pattern matching, fine-motor coordination, and patience**.

To mirror physical sets across different ages and attention spans, I designed **6 curated kits** split into numbered bags and 12 step-by-step instructions:

| Build Kit | Pieces | Structure | Target Skill & Age Tier |
| :--- | :---: | :--- | :--- |
| **Classic Evergreen Tree** | 94 pcs | 3 Bags · 12 Steps | Ages 6+ · Foundational symmetry, color matching & rotation |
| **Sakura Christmas Tree** | 94 pcs | 3 Bags · 12 Steps | Ages 6+ · Curved bark offsets & layered blossom accents |
| **Gingerbread House** | 94 pcs | 3 Bags · 12 Steps | Ages 7+ · Architectural walls, recessed windows & sloped roofing |
| **Super Evergreen Tree** | 200 pcs | 3 Bags · 12 Steps | Ages 8+ · Multi-tier crystal-laced boughs & denser layering |
| **Winter Village Cottage** | 260 pcs | 3 Bags · 12 Steps | Ages 9+ · Compound chalet facade, arch portal, yard & snowman |
| **Sakura Bonsai Tree** | 300 pcs | 3 Bags · 12 Steps | Ages 10+ · 360° spreading cantilevered boughs, bonsai pot & 5-petal blooms |

Building the **300-piece Sakura Bonsai Tree** was actually one of my favorite iterations: my first draft looked a little too cone-shaped, so I redistributed all 300 pieces into a sleeker bonsai pot and dark-wood stand supporting wide, 360-degree cantilevered brown branches with open airy gaps underneath tiered pink, translucent ruby, and white blossom clusters.

Every step highlights magnetic ghost-snap targets on the 16×16 baseplate, checks stud-on-stud support and collisions, lets kids rotate pieces with `R`, and plays subtle tactile snap audio as each brick locks into place.

---

## Engineering Deep-Dive: Keeping a 3D Studio Fast on Everyday Devices

Kids don't run RTX 4090s—they're opening holiday links on school Chromebooks, parents' phones, and older laptops. Keeping compute and GPU load lean was non-negotiable.

### 1. Strict On-Demand Lazy Loading (Zero Wasted Compute)

Early on, importing all 6 kit definitions upfront meant parsing and allocating geometry for over **1,040 bricks** even if a child only wanted to build the 94-piece Classic Tree.

Instead, BrickPop splits every kit into its own dynamically imported chunk (`src/kit/kits/*.ts`). Only lightweight metadata (`KIT_META`: names, taglines, piece totals, bag summaries) loads at boot:

```ts
const KIT_IMPORTERS: Record<KitId, () => Promise<{ kitBundle: KitBundle }>> = {
  classic: () => import('./kits/classic'),
  sakura: () => import('./kits/sakura'),
  gingerbread: () => import('./kits/gingerbread'),
  super_evergreen: () => import('./kits/superEvergreen'),
  super_sakura: () => import('./kits/superSakura'),
  winter_cottage: () => import('./kits/winterCottage'),
};
```

When you switch kits, `BrickGeometryCache.retainOnlyKinds(...)` actively disposes Three.js `BufferGeometry` and `EdgesGeometry` instances that belong exclusively to unrequested kits. You only pay CPU and memory for the single kit currently on your workbench.

### 2. Batched `THREE.InstancedMesh` Rendering

A 300-piece Sakura Bonsai Tree rendered as 300 individual Three.js meshes would mean hundreds of separate draw calls every frame—especially noticeable in software WebGL or mobile browsers.

In **Display Mode** and **Final Build Example** previews (and batched geometry groups), BrickPop groups placed bricks by `(canonicalGeometryKey, materialVariant)` and uploads their world transform matrices into a handful of **`THREE.InstancedMesh`** batches. Instead of 300 draw calls, the entire bonsai tree renders in a tiny fraction of that, keeping 360° orbiting silky smooth.

### 3. Selective Frosted Translucency in the HUD

When you're building in 3D, solid dark panels everywhere can make the viewport feel boxed-in—but making *everything* see-through over colorful bricks wrecks legibility on small labels and tabular numbers.

So I split the UI into two intentional opacity tiers:
- **Playful frosted translucency (`backdrop-filter: blur(14px)`):** Used strictly on the bottom **Parts Tray**, the **Bag selector bar**, and the floating **Final Build Example toast**, where catching a soft blurred glimpse of the green baseplate and bricks underneath feels playful and spatial.
- **Crisp opaque charcoal brick surfaces:** Kept on the **Instruction Manual**, **Voucher Code inputs**, **Build Certificate modal**, and **Export Blueprint dialog**, where small text, LDraw part numbers, and `tabular-nums` counts need high contrast.

---

## Earning the Keepsake: Strict 100% Manual Completion

Kids are clever—if there's a "Preview Final Model" button, they *will* click it and immediately see if they can claim the reward!

To make finishing a kit genuinely meaningful, BrickPop enforces a strict completion gate before unlocking rewards:

```ts
const isCelebrating =
  !isActiveKitLocked &&
  totalPlaced === activeKitSummary.totalPieces &&
  hasStarTopper;
```

Previewing the 360° Final Example never triggers completion. Only when a child has unlocked the kit, placed **every single piece manually**, and snapped on the final crown/star topper do two rewards unlock:

1. **Personalized Build Certificate (PNG):** Captures a live high-res 3D snapshot of their actual finished build from their chosen camera angle, composites their name and custom holiday caption onto a 1200×1420 keepsake card, and downloads a ready-to-share PNG.
2. **Export Kit Blueprints to LDraw (`.ldr`) & BrickLink Studio (`.io`):** Unlocks a CAD blueprint exporter so parents or older kids can take their finished virtual design straight into **BrickLink Studio 2.0**, **LeoCAD**, or **LDCad**!

### Exporting Real `.ldr` and `.io` Files Straight From the Browser

Implementing the blueprint exporter turned out to be a super fun rabbit hole:

- **Coordinate & Rotation Transform:** BrickPop uses Three.js's right-handed `(X, Y-up, Z)` grid, whereas LDraw uses `(X, Y-down, -Z)` in LDraw Units (`1 stud = 20 LDU`, `1 plate = 8 LDU`, `1 brick = 24 LDU`), with part origins sitting at the *top* of each brick body. Mapping `lduY = -(gy + heightPlates) * 8` and aligning standard rectangular LDraw part axes (where `3001.dat` 2×4 spans X) places all 12 official build steps (`0 STEP`) flush on the 16×16 Bright Green Baseplate (`3867.dat`).
- **Zero-Dependency BrickLink Studio (`.io`) Packaging:** Standard `.ldr` files open directly in BrickLink Studio via `File → Open`, while native `.io` files are actually PKWARE ZipCrypto-encrypted ZIP archives (using the community-documented `soho0909` key) bundling `model.ldr`, `model2.ldr`, `.INFO`, and a live `THUMBNAIL.PNG` snapshot. Rather than pulling in a heavy third-party zip library, I wrote a tiny pure-TypeScript PKWARE ZipCrypto packager—lazy-loaded only when the user clicks **Export**—alongside an expandable, copyable **Parts List Summary** with official `LDConfig.ldr` color codes.

---

## Why I Decided *Not* to Add `.ldr` Import (Protecting the Gift Loop)

Once `.ldr` and `.io` **export** worked so cleanly, it was tempting to ask the obvious next question: *"Should I add an `.ldr` **import** button too, so anyone can load random community LDraw files into BrickPop?"*

On paper, it sounded awesome. Most desktop LDraw tools are CAD or instruction editors—not assisted-build games—so kids rarely get magnetic ghost-snap feedback, numbered bags, or a "place this exact brick next" check when opening community `.ldr` files.

**In the end, I intentionally chose NOT to build `.ldr` import—and to keep BrickPop focused on curated, preconfigured designs.**

Here's why that trade-off mattered:

- **It protects the gift loop:** The whole heart of BrickPop—the holiday story, the printable Canva vouchers, the age-tiered piece counts (94 → 200 → 260 → 300 pieces), the numbered bags, and the unambiguous 100% manual completion bar—depends on curated, predictable kits that *always* work from brick #1 to the final star topper.
- **No third-party `.ldr` frustration for kids:** Real-world community `.ldr` files are full of wild edge cases—exotic Technic hinges, tilted submodels, missing custom parts, models overflowing a 16×16 baseplate, or missing `0 STEP` markers. Watching a kid hit a wall of "unsupported parts" or floating bricks would break the magic immediately.
- **One-way Export gives the best of both worlds:** Inside BrickPop, kids get a rock-solid, frustration-free gift experience with an earned Build Certificate. Once they've completed a kit, **Export to `.ldr` / `.io`** opens the door to BrickLink Studio and real-world physical bricks whenever they're ready to graduate to full CAD tools.

Sometimes the best engineering decision isn't adding one more feature—it's defending the simplicity of the experience you promised your users (especially when your users are your nieces on Christmas morning).

---

## What's Next?

Seeing a zero-budget holiday idea turn into a fast 3D studio—with printable Canva vouchers, lazy-loaded kits, earned certificates, and real BrickLink Studio blueprint exports—reminded me how far web graphics and thoughtful product constraints can go.

Try unlocking the Classic Evergreen Tree above with `BRICKPOP-CLASSIC`, snap a few bricks into place, and let me know in the comments: **have you ever built a software gift for someone you love—or said "no" to a cool feature to protect the core user experience?**
