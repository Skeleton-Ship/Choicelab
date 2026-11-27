# Design plan: cell timeline, lanes & rendering

This plan specifies **new timeline functionality for cells**, with a three-lane playback and rendering model, preview fidelity, actions API, and schema migration.

---

## Background

Cells are Choicelab's primary building blocks. Editing one works like this today:

- All of a cell's actions appear together in the node inspector. Media elements are the backbone: they drive a cell's length and sequence, and everything else is arranged around them.
- Non-media actions are timed _relative to a media element_: open the media action instance's "Actions" list and drag timing flags across its preview scrubber. Actions timed this way can't be given a length (the editor writes `end: -1`, which the player ignores), and they can't move between cells except by cut and paste.
- Cells are spaced temporally by a delay time in the inspector footer (`transitionTime`, default 0.3s).
- Preview is an iframed copy of the project, frequently refreshed to the last-edited state and always watched from the top of the cell. (The player's history system — restore points and a back button — exists in code but is not exposed in its UI.)

But this is a poor editing experience:

- Editing and preview are separate modes, forcing constant context-switching.
- Visual properties are inspector fields, so you can't drag a text box into position or change its font in place.
- Simple media edits — trimming, cropping, transitions — aren't possible.
- Media, the foundation of a project's length, sequence, and feel, carries the same visual weight in the inspector as a one-line text action.
- Nothing is visible until the preview reloads — and then only from the cell's beginning.
- It's impossible to author a project so a viewer can press a button and move on **while the previous cell's video keeps playing.**

This plan addresses these limitations with new timeline functionality, along with holds (§4) and boundary crossfades (§3.1) It establishes an active cell timeline — the property that makes scrubbing, back/skip, and offline rendering all well-defined.

One hard requirement: **published projects must remain playable in any modern browser, desktop or mobile.** The render model satisfies this: published playback is one media element per cell plus a DOM overlay.

---

## 0. Vocabulary

| Term                    | Meaning                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Cell**                | A node on the flowchart. One cell is active at a time; cells never overlap.                                        |
| **Timeline**            | A cell's ordered set of actions, each with an absolute start time, a z position, and an end behavior.              |
| **Action**              | Any timeline entry (matches the existing `timedActions` schema term).                                              |
| **Element**             | An action living in the **DOM plane**: rendered by the browser at runtime.                                         |
| **Clip**                | An action living in the **render plane**: composited into the cell's pre-rendered media.                           |
| **Plane**               | Which of the two above an action currently occupies. Dual-nature actions can be converted between them (§8).       |
| **Lane**                | A derived classification (§2): live-cell-scoped, pre-rendered, or held. Authors never pick lanes directly.         |
| **Hold**                | An action whose end behavior is "hold until cleared" — it survives cell boundaries until a stop action removes it. |
| **Bake / render**       | The export-time (or preview-time) compositing of a cell's clip-plane content into one media file.                  |
| **Boundary window (T)** | The crossfade period at a cell transition, sized by the outgoing cell's `transitionTime`.                          |
| **E**                   | A cell's timeline end time (the authored length of its timeline).                                                  |
| **Navigation point**    | A cell flagged as a history anchor (migrated from V3's `navigationPoint`).                                         |
| **Registry**            | The runtime's table of active holds, keyed by instance ID.                                                         |

---

## 1. Guiding principles

1. **One timeline schema, two consumers.** The cell timeline is the single source of truth, driving (a) the live engine — DOM/HTML5 playback used by the editor preview and the published runtime — and (b) the offline renderer. Every property that affects a pixel or a sample must live in data ("render-complete").
2. **Cells are the determinism boundary.** Branching lives between cells, so within a cell the timeline is flat, absolute, and deterministic — a pure function of time. This is what makes offline rendering tractable, and it makes the render boundary and the interaction boundary the same boundary.
3. **Playback is re-derivable.** State at time t is a function of (timeline, t, variable snapshot) — never accumulated imperative state. Scrubbing, seeking, and history restore all re-derive.
4. **Preview truth.** The editor preview and the viewer experience are behaviorally identical; the only permitted differences are resolution/quality and frame rate.
5. **Lanes are derived, never chosen.** Authors pick behaviors (end behavior, plane); the system derives mechanics.
6. **The CSS rule.** If it's styleable by CSS, it lives in the DOM. Text, pressables, and interactive content are always elements.

---

## 2. The three lanes

Bake-ability and lifecycle are two orthogonal axes — **baked vs. live** and **ends with the cell vs. survives until cleared**. Three of the four combinations exist; the fourth is structurally impossible (the bake ends at the cell's end), which is precisely _why_ holds must be live:

|                     | Ends with the cell                      | Survives until cleared     |
| ------------------- | --------------------------------------- | -------------------------- |
| **Baked at export** | **Lane 2 — pre-rendered media (clips)** | — _(impossible)_           |
| **Live in the DOM** | **Lane 1 — live content (elements)**    | **Lane 3 — held elements** |

**Membership:**

- **Lane 1:** text, pressables, live visuals, events, stop actions (non-visual actions have no pixels but share this lifecycle). Events remain one-off/fire-and-forget (data calls, variable writes) — they opt into the timeline for timing, nothing more.
- **Lane 2:** clip-plane media — video, audio, images — that ends after its authored time (looped or not; the renderer unrolls bounded loops).
- **Lane 3:** anything marked "hold until cleared" — media, images, text, live visuals. Live by definition; excluded from the bake.

**Derivation:** `lane = held ? 3 : plane === "clip" ? 2 : 1`.

**UI reflection.** Z is global across lanes, so clips are not segregated into lane regions. Instead: all actions sit on the same z-ordered tracks with lane-specific **styling** (color families) and affordances. Held actions have no end handle and an arrow/∞ treatment extending past the cell's right edge. The inspector's end-behavior control is the lane-3 switch. Downstream cells show a read-only **hold strip** (§4). The project background setting sits beneath all lanes as a project-level live layer.

The lanes also define the pipeline: the renderer bakes lane 2 only; the manifest ships lanes 1 and 3; the registry owns lane 3; pause semantics follow lanes (freeze 1–2, pause the registry, disable lane-1 pressables). The player itself needs no lane UI.

---

## 3. Cells, boundaries, and the timeline UI

### 3.1 Non-overlap

Exactly one cell timeline is active at a time, as today. There is no concurrent-cell state machine, no activation model, and no branch-timing question. The boundary is a **whole-cell crossfade** (Model A):

- The incoming cell begins **T early**: its timeline t=0 starts at the outgoing cell's E−T.
- During the boundary window, the outgoing cell's content **keeps playing** (not freezing) while fading out; the incoming content fades in over its first T seconds.
- The crossfade dissolves **non-held content only** — holds are exempt by definition.
- Incoming actions' own build-in fades are **suppressed** during the window (opacity multiplication looks wrong).
- This replaces today's `forceEndMedia()` freeze-then-clear-then-delay boundary. Old dead time (V3 `transitionTime` was a post-clear delay, default 0.3s) is now authored explicitly as an empty timeline tail if wanted.
- **Migrated boundaries visibly change:** a 0.3s gap becomes a 0.3s overlap, and incoming text gains a group fade-in. Accepted.
- On an **early cut** (a pressable advances the cell at time t < E), the incoming cell starts immediately at the cut and the outgoing fades over the following T — same window mechanics, shifted to the cut point.

`transitionTime` stays a **per-cell property**: the outgoing cell owns its boundary. It is not moved onto links.

When the cell's timeline is playing (not scubbing/seeking): once the playhead reaches the end position, if the cell's normal behavior would advance to the next node, the timeline should subsequently show the next node instead of the current one, leaving preview uninterrupted and reflecting the real project. This auto-advance behavior should be a setting in the timeline's toolbar so an author can override it for editing purposes, keeping the timeline on the current cell and forcing playback to simply end.

### 3.2 Timeline pane

A new wide pane below the flowchart contains:

- **The per-cell timeline:** z-ordered tracks of actions, with a playhead, per-cell scrubbing (§3.4), and lane styling (§2). Z spans −1 to 9999 (default 5000) in one global stacking context shared across cells, so held elements keep their stacking downstream.
- **The boundary handle:** a thin strip in the right edge of the timeline. When dragged, adjusts and grows in width to the transition to the next cell. Covers contents to reflect transition out.
- **The timeline toolbar:** above the clips — snapping toggle, audio-while-scrubbing toggle (an editor setting, as in other NLEs), the **auto-generate button** (re-homed here; disabled until the cell qualifies, under the existing or equivalent post-refactor rules), zoom, and **auto-advance preview**, which then mounts the next cell in the timeline.
- **The hold strip** (§4): in downstream cells, read-only ghosts of potentially-active holds.
- **Render badges** on cells (stale / rendering / ready), doubling as export-readiness (§7).

Clip editing supports trim in/out handles, fades, crossfade transitions between adjacent clips, and moving/copying actions between cells (today: cut and paste only).

Timeline and inspector editing follow the in-progress command/merge undo work (`pushHistory(entry, { merge: true })`, IMPROVEMENTS.md §2b). A timeline drag is one merged entry; a plane conversion is one entry.

### 3.3 Cell end time

`end = max(E, all blocking pressables released)` — unless an advance-on-press fires first, which ends the cell at press time (§5). Blocking pressables render as open-ended clips with an "await" styling; the cell duration displays ∞-until-press.

### 3.4 Scrubbing & seeking

- Seeking is **per-cell only**. The playhead never crosses a boundary.
- **Backward scrub un-sets variable writes** authored after the scrub point (re-derivation).
- **Pressable presses are ignored while scrubbing** (consistent with pause).
- Scrubbing into the tail region (the last T where a crossfade would begin) **stops at the last frame**; previewing the incoming crossfade while scrubbing is parked.
- Holds re-derive within their origin cell (scrub back before start → unmount; forward → mount, playing from 0:00). In downstream cells, holds are not on the timeline and scrubbing does not touch them.

### 3.5 Pause

Pause freezes the cell clock and its media, pauses the hold registry (today's `pauseMedia` already pauses background media — the mechanism carries over), and disables pressables.

---

## 4. Holds

### 4.1 End behavior and looping

End behavior is a per-action choice; **loop is orthogonal**:

|                        | Loop off                                                  | Loop on                                                |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------------ |
| **End after time**     | Plays once, ends at clip end                              | Loops until clip end (lane 2; renderer unrolls it)     |
| **Hold until cleared** | Video: freezes last frame; image: stays; audio: pointless | Keeps looping indefinitely — the ambient case (lane 3) |

Held actions are live elements excluded from the bake by definition (the bake ends at the cell's end). Held HTML5 media needs no clock — it plays on its own. Held **live visuals**: looped ones keep animating via the registry's tick source (a project-scope rAF clock used only by looped registry members); non-looped ones freeze at their final frame until cleared.

### 4.2 Registry, z, and clearing

- The **registry** is keyed by instance ID (source action ID + activation), displayed by name — replacing today's string-keyed `backgroundAudio`/`backgroundVideo` registries and their name-collision bugs. Pause pauses it.
- **Z against the bake:** the baked render is one flat element whose z-index equals the highest baked clip's z. Holds (and any element) may sit above or below it via their own z — the classic held background video renders under the baked foreground. Interleaving _between_ baked clips remains impossible; the escape hatch is converting the sandwiched action to the element plane (§8).
- Holds are cleared **only by stop actions**: timeline actions targeting an instance ID, fading the element out and removing it. Crossfades and pressable advances never clear holds. (A "clear all holds" convenience action is parked; migration synthesizes per-instance stops regardless.)
- Holds scheduled after an early cut never mount; stop actions placed after the cut never fire. Authors see this via the hold lanes.

### 4.3 Editor UI

- **Origin cell:** the held action is a normal editable clip at its z position, styled as held, with no end handle, extending past the cell edge.
- **Downstream cells:** the hold strip lists every hold reachable from its origin — name-labeled ghosts, terminating at the first stop action on that path (or an ∞ marker). Read-only; the clip is edited in its origin cell. Reachability is a graph walk; loops use the "until first stop / ∞" convention.

### 4.4 History and restore

Navigation points snapshot three things: **position** (cell ID), **variables** (as today), and the **hold registry** — each active hold's instance ID _and playback position_. Back-restore is exact: holds re-mount at their snapped positions; holds started after the snapshot are torn down; holds stopped after the snapshot come back. (Fresh-from-0:00 re-mount is an acceptable v1 implementation shortcut, but exact restore is the spec.)

The viewer-facing **back button** restores the previous navigation point; the **skip button** advances the cell immediately (identical to an advance-press). Both are engine-level invocations of the same boundary machinery. (Today's back button is built but its `appendChild` is commented out; both ship as part of the runtime refactor.)

---

## 5. Pressables and cell termination

A pressable has two independent behaviors:

1. **Blocking** — the cell cannot end until this is pressed.
2. **Advance on press** — pressing ends the cell immediately.

The four combinations cover today's button (blocking + advance), branch-on-choice (multiple blocking pressables, first press wins — matching today's `disableButton`-on-`inputSubmit` behavior), skip-ahead affordances, and optional mid-timeline interactions. **Pressables are cell-scoped in v1** (`holdable: false`); a holdable pressable is coherent-sounding but murky, and nothing in migration needs it.

**Invariant:** pressables set variables **before** advancing (today's `button.ts` order: `setVariable` → `inputSubmit` events → force-end). The branch at the next node must evaluate with the new value. The rewrite preserves this ordering.

**What an early cut does, per lane:**

- **Lane 2 (the bake):** truncates playback, never data. The render is always the authored full-length timeline; the cut stops playback and fades the bake over T (opacity + volume ramp). No re-render, ever.
- **Lane 1:** non-held elements (text, non-blocking pressables) fade with the crossfade, same as a natural end. Unpressed blocking pressables are torn down.
- **Lane 3:** untouched. Press a button, move on, the looping background and ambient audio keep going — the marquee use case, achieved via holds.

---

## 6. The render model (performance strategy)

Today's export is a static copy of the player plus project JSON and assets (`exportProject.ts`); no rendering exists. This plan makes Choicelab a media renderer: simultaneous clip audio and layered visuals are composited into one file at export, so the client never bears the decode burden.

### 6.1 Per-cell bake

- Each cell's clip-plane actions composite into **one video file** (or an audio file when the timeline has zero visual content; images + audio render as video). Trims, crops, fades, crossfades between adjacent clips, loops, layering, and per-clip volume are baked in.
- **Excluded:** all elements (lanes 1 and 3) — text, pressables, holds, events, live visuals — plus the boundary crossfade itself, which is runtime dual-playback (path-dependent at branches, so it can never be baked).
- **Master clock:** a rendered cell's media is the cell's clock, and the DOM overlay is scheduled against it (`requestVideoFrameCallback`). Audio-only cells use the audio file as clock; media-less cells fall back to rAF. One decode per cell is the published performance profile.

### 6.2 Z rule

The bake is one flat element at the highest baked clip's z. Elements render above or below it, never between baked clips. The accepted limitation; the escape hatch is converting an action to the element plane.

### 6.3 Captions

Per-clip VTT cues are offset and merged into **one per-cell track** timed against the rendered file — dissolving today's single-active-caption-stream limitation. Remaining edge cases (held captioned media; overlapping captions during the boundary window) are parked, for now.

### 6.4 Publishing

**Always render.** No live-publishing option: retaining one would mean shipping the multi-clip live engine inside published players forever, which is exactly the burden this model sheds. The published artifact is: per-cell rendered media + overlay timeline + merged captions + a **manifest** mapping authored time to rendered files and listing required live renderers at pinned versions. Renders are export artifacts (regenerable), never `.clx` contents.

### 6.5 Caching

Content-hash caching: `hash = f(cell timeline, source asset identities, render settings)`. Unchanged cells skip re-render. The same machinery serves the preview cache at proxy quality (§7). Clips are not versioned; hashing gives dirty-cell detection without versioning.

### 6.6 Implementation notes

The render pipeline lives in the Rust backend (ffmpeg sidecar or linked libav; licensing and binary size are implementation-time decisions). It must support interactive workloads: cancellation, a background queue, and progress reporting. Compositing rules are defined precisely — including design-space rendering at the project's aspect ratio so DOM overlay coordinates keep aligning with the baked media at any scale (preview/render parity).

### 6.7 Why not Canvas + Web Audio

A Canvas + Web Audio runtime was considered and rejected as the primary path: (a) Web Audio on iOS bypasses the system audio controls, (b) the bake already reduces published playback to one decode per cell, and (c) the DOM keeps CSS editability intact. Canvas is still on the table as a possible technique inside live-visual actions (§8.3); Web Audio is parked for procedural audio.

---

## 7. Preview fidelity

**Invariant:** the editor preview and the viewer experience are behaviorally identical; differences are confined to resolution/quality and frame rate.

**Mechanism: the editor preview is the published runtime, fed by proxy-quality lane-2 renders.** The player becomes an embeddable runtime consumed by the editor (§7.2); its lane-2 content is sourced either from original files (live-first) or from a disposable preview-render cache. Pre-rendering decisions are automatic — the application makes them, never the author:

- **Play live when trivially exact:** a single clip (trimmed or not — HTML5 seeks are behaviorally exact), text, holds, live visuals. Zero render cost, instant editability.
- **Pre-render when compositing:** transitions between clips, layered fades, multiple simultaneous high-res decodes, and any future renderer-only effect. These are where live playback is approximate or heavy.
- **Processing lifecycle:** edit → hash invalidates → stale render discarded → live approximation plays meanwhile (editing never blocks) → background proxy re-render → swap in. Discard-on-re-edit preserves editability; proxy quality makes renders quick.
- **Granularity:** per-cell for v1 (matches the export unit and the hash); per-clip refinement later.
- **Quality knob:** a preview resolution setting (Full / Half / Quarter of project resolution) in app preferences — the "controllable performance and quality" requirement.
- **Boundary crossfades need no cache** — runtime dual-playback is identical in editor and published player, so they are inherently WYSIWYG. The parity surface is confined to intra-cell lane-2 compositing, which is exactly what the cache covers.
- Rendered cells scrub with one decode instead of N — the cache makes scrubbing faster, not just truer.

While not related to fidelity in the rendering sense, note that when playing, per §3, the timeline view _should accurately reflect the preview_. That means if the project advances to the next cell, so should the timeline (unless the author has specifically disabled this behavior).

### 7.2 The embeddable runtime

Today the editor preview is double-buffered iframes that reload on every change (`previewFrames.ts`, `PREVIEW_READY_MESSAGE`), and lookahead is disabled in the editor because preview-served media is uncached. The refactor: a boot-once runtime with a **reconcile/diff-apply API** ("given new project data, update running state"), cached media (enabling lookahead), and the pause/back/skip semantics of §3–§5. This is the same refactor that preview-truth depends on — one runtime, one code path, everywhere. Down the road, direct manipulation lands here too — moving, scaling, and typing into elements in the preview itself, full WYSIWYG (parked).

---

## 8. Action API v0

The germ already exists: `actionDefs` + `ActionDefProp` auto-generating inspector controls. This plan formalizes it so built-ins are the first consumers and third-party actions are a possible extension later.

### 8.1 Def / instance split

```
ActionDef      { nature: "element" | "clip" | "dual",   // which planes it supports
                 props: PropDef[], version }
PropDef        { planes: ("element" | "clip")[],        // inspector visibility per plane
                 affectsRender: boolean,                 // bake/manifest relevance
                 bindable: boolean }                     // eligible for variable binding (future UI)
ActionInstance { plane?: "element" | "clip",            // dual defs only; sticky; else derived from nature
                 endBehavior: "endTime" | "holdUntilCleared" }
```

- The def declares the envelope (capability); the author chooses within it; **lanes derive** (§2). Authors _never_ pick a lane.
- The def-level registry replaces today's hard-coded `actionDefs` map in `cell.ts`.

### 8.2 Planes and conversion

- **Element plane** = DOM at runtime. **Clip plane** = composited into the bake. Dual-nature defs (image today; video eventually) ship both paths.
- **Images default to the element plane** — matching today's DOM `<img>` behavior exactly, so migration synthesizes no conversions. Baking an image as a clip is a possibility for compositing or bake-only effects.
- **"Convert to Clip" / "Convert to Element"** are menu commands (offered only for dual-nature defs, direction-appropriate):
  - **Identity-preserving:** same instance ID, so stop actions and registry references survive; one undo entry.
  - **Transactional with stated consequences:** converting to clip clears variable bindings; converting to element removes bake-only effects. The messaging enumerates what changes; undo restores. Round-trip is lossless except those stated drops. No file is rendered at conversion; the recipe stays in data for the renderer.
  - **Held actions:** clip + hold is structurally impossible (§2), so converting a held action to a clip clears its hold — the messaging says so ("this will end with the cell instead of holding until cleared").
  - The timeline restyles on conversion — never silent.
- **Invalid states are unconstructible:** the clip plane never offers binding affordances on `affectsRender` props; the element plane never shows bake-only effect fields. Fields never vanish as side effects of editing other fields — only when the author flips the visible plane, with consequences stated.

### 8.3 Live visuals

A category of element-nature actions that opt into the timeline but are never pre-rendered: algorithmically generated art, vector shapes, data-driven visuals.

In these cases, the engine owns everything except the pixels:

- Engine owns: mount/unmount at action start/end, position/scale, z-order, fades, design-space mapping, the clock, frame throttling.
- Action owns: `prepare(props)` (optional async setup, preloaded with lookahead; playback never blocks), `renderFrame({ t, props, vars, host, size })` (called on clock ticks while playing and once per seek/scrub; same inputs → same pixels), `teardown(host)`.

**Constraints (the "live visual contract," ensuring accurate playback on modern devices):**

1. **No self-clocking** — never `Date.now()`, `performance.now()`, or timer-driven animation; everything derives from t + props.
2. **Determinism** — randomness is seeded (a `seed` prop or action-ID-derived); scrub-back and future offline rasterization require re-runnability. Accumulating/physics animation is an explicit play-only opt-in the API does not encourage.
3. **Frame budget** — a few ms at 60fps on mid-range hardware; effect density is prop-driven and capped; the engine caps device-pixel-ratio on canvases it sizes.
4. **Compositor-friendly** — animate transform/opacity, not layout; hosts get `contain` and their own stacking context.
5. **Design space, not viewport** — actions render in project coordinates; no window queries, no resize handling.
6. **Variables are read-only snapshots** — mutation stays with pressables; scrub-back un-sets, consistently.
7. **No audio** — audio stays on the audio path; procedural audio is parked.
8. **Accessibility** — an optional description prop the engine applies to the host.

**Rendering tech:** SVG/DOM by default (resolution-independent, CSS-styleable); canvas as a leaf inside the action's host (canvas per action is fine; canvas as the global stage is what the render model replaces). Scrubbing is free (call `renderFrame`, no decode); frame-rate independence is by construction (state derives from t, so slow devices take bigger steps, no drift).

### 8.4 Variable-bound props (future work — contract designed now)

Today only rich-text variable inlines and button `varToSet` touch variables; no prop is bindable. The contract above (`bindable`, `affectsRender`) is designed so binding UI can be added later without re-architecting. Rules when it lands:

- Pixel-affecting bound props force the element plane (bakeability is determinism, not preference — never an author toggle).
- **Non-pixel props escape the exclusivity:** `affectsRender: false` props (e.g., alt text) are bindable in both planes; a baked clip with a bound alt carries it as runtime accessibility metadata via the manifest.
- **Parked:** per-branch pre-rendering — when a bound variable has a small enumerable domain, bake N variants and switch at runtime, turning "can't bake" into "bake N."

### 8.5 Third-party actions

V1: third-party actions are **element-plane only** (the offline renderer knows built-in media compositing). The `renderFrame(t)` contract is deliberately offline-rasterizable, so bakeable third-party actions become possible later without redesign (the renderer steps the contract through frame times). Published projects pin renderer versions in the manifest; there is a defined fallback when one is missing. The narrow contract — props in, pixels out — is the security model.

### 8.6 Disposition of disabled actions

The `image` action is re-enabled as the canonical dual-nature action. `inputField` and `silence` remain disabled for now.

---

## 9. Migration (schema V3 → V4)

Schema bump; **old projects are saved as new projects** (never in-place migrated). V3's `navigationPoint` is the migration signal for "hold until cleared" end states.

| V3                                                | V4                                                      | Notes                                                                                                                                             |
| ------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transitionTime` (post-clear delay, default 0.3)  | Boundary window T (overlap)                             | Visible change: gap → overlap; incoming text gains group fade-in                                                                                  |
| `navigationPoint: true`                           | History-anchor cell property + synthesized stop actions | Synthesized stops target only what V3's clear would have cleared — persisted text/buttons — **not** persist-media holds (those survive V3 clears) |
| `navigationPoint: false` (text persists)          | Text becomes held                                       | Cleared by the synthesized stops above                                                                                                            |
| `persist: true` (backgroundAudio/backgroundVideo) | Held media elements                                     | Loop preserved; registry-keyed by instance ID                                                                                                     |
| `endBackgroundAudio` / `endBackgroundVideo`       | Stop actions targeting instance IDs                     | Names shown in UI only                                                                                                                            |
| Button                                            | Pressable: blocking + advance-on-press                  | Set-variable-then-advance ordering preserved; first-press-wins                                                                                    |
| `endCell: true` media                             | Truncate the cell timeline at that clip's end           | History anchors stay at those cells                                                                                                               |
| `timedActions.end: -1` (dead field)               | Real end times / open-ended                             | Editor wrote −1; player only ever read `start`                                                                                                    |
| Image actions                                     | Element plane (DOM `<img>`)                             | Behavior unchanged; no synthesized conversions                                                                                                    |
| History points `{cellId, vars}`                   | + hold-registry snapshot `{instanceId, currentTime}`    | Exact restore (§4.4)                                                                                                                              |

Migration runs to the timeline model first; renders happen at first export.

---

## 10. Editor and inspector changes

- **The inspector's functionality narrows to the selected action only, and expands its controls.** Prop sets are inherited by category: visual actions get transform controls, audio gets volume, text gets its own separate set, expressed as def-declared prop groups in the Action API (§8).
- **Per-element appearance controls** with schemas that prevent prop drift; project-wide appearance becomes defaults; coarse font-size controls are replaced by scaled pixels.
- **z-index becomes a per-action property** (today stacking is purely structural in the player: `.cl-background` / `.cl-stage` / `.cl-persist-layer`).
- **Drop the "cell plays quickly" warning** (`cellPlaysQuickly.ts`).
- **The "auto-generate logic" button relocates to the timeline toolbar** (§3.2).
- Timeline/inspector undo follows the ongoing command/merge work (IMPROVEMENTS.md §2b).

---

## 11. Build order (proposal)

Each phase should leave the editor shippable; sequencing can be revisited.

1. **Data model & schema (V4)** — timelines, actions with z/trims/end behaviors, instance IDs, planes/nature fields, hold/stop semantics in data, migration tooling. Everything downstream reads this.
2. **Timeline editor UI** — pane below the flowchart, tracks, sequence handle, toolbar, hold strip, scrubbing, inspector end-behavior/plane controls. Depends on 1 + the undo-merge work.
3. **Embeddable runtime & live preview** — player refactor (per-cell clock, crossfade boundary, hold registry, pressable semantics, pause/back/skip), reconcile API, boot-once preview, media caching/lookahead. Depends on 1. This is where playback semantics become real.
4. **Render pipeline & publish** — backend renderer, per-cell bake, shared hash cache, manifest, always-render export, preview proxy renders, quality knob, render badges. Depends on 1 + 3.
5. **Action API formalization & live visuals** — def registry, prop metadata, Convert-command UI, live visual contract and first live visual actions, third-party surface. Depends on 1–4 (Convert-to-Clip is only meaningful once rendering exists).

---

## 12. Invariants (quick reference)

1. Cell playback state is a pure function of (timeline, t, variable snapshot). Scrub, seek, and restore all re-derive.
2. Pressables set variables **before** advancing.
3. The boundary window is always T: the incoming cell's first T seconds overlap the outgoing's fade; the outgoing keeps playing; incoming build-in fades are suppressed during the window.
4. Pause disables pressables; scrub ignores presses; backward scrub un-sets variable writes.
5. Planes change only via explicit Convert commands with enumerated consequences; invalid plane/prop combinations are not possible.
6. Nothing baked survives a boundary; converting a held action to a clip clears its hold.
7. Preview ≡ viewer; differences are confined to resolution/quality/frame rate.
8. Lanes are derived; authors choose _behaviors_, never lanes.
9. Holds are cleared only by stop actions (or a Convert-to-clip side effect) — never by crossfades or pressable advances.

---

## 13. Parked / follow-ups

- Export settings: resolution, codec/quality, alpha-channel policy for stacked transparent clips.
- Captions edge cases: held captioned media; overlapping captions during the boundary window.
- Procedural audio (Web Audio on the cell clock).
- Live visuals animating freely across cells beyond the registry tick (full project clock).
- Per-branch pre-rendering for variable-bound props with enumerable domains.
- Crossfade preview when scrubbing into the tail region.
- "Clear all holds" convenience action.
- Full multi-cell project timeline view.
- Deeper z-interleaving between live and baked content (beyond the plane-conversion escape hatch).
- Direct manipulation in the preview: move, scale, and type into elements in place (WYSIWYG editing).
- Keyframes and automation (e.g. for audio), audio editing capabilities, and audio roles (panning and advanced treatment) — another epic.
- Whether to re-enable `inputField` / `silence`.
