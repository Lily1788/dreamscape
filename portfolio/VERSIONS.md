# Portfolio versions

- `/portfolio/`: permanent public entry (shared in the PDF), explicitly promoted to V22 on 2026-12-27 at the owner's request (Lunaxy Agent case). Keep pinned to V22 until the owner explicitly requests another promotion.
- `/portfolio/v1/`: frozen V1, pure chapter-level fade-and-rise + staggered entry.
- `/portfolio/v2/`: frozen V2, individual viewport-triggered, slower vertical/horizontal reveals.
- `/portfolio/v22/`: adds authentic Lunaxy Agent screenshot and concise tool-loop architecture case; preserves V21 design, mobile controls and download behavior.
- `/portfolio/v21/`: mobile carousel previous/next controls are bare chevrons placed near viewport edges; 44×48px invisible hit targets, desktop and download behavior unchanged.
- `/portfolio/v20/`: V15 visual baseline restored; APK icons use direct links in regular browsers, native-browser handoff with automatic APK navigation in embedded browsers, no download modal. Historical pages unchanged.
- `/portfolio/v19/`: softened low-saturation sky-blue pointer light, slightly deeper than V15; V18 compact radial size and card shadows retained.
- `/portfolio/v18/`: V17 focused radial cyan glow plus soft layered elevation on all five fan cards; retains the unclipped carousel geometry and clear cover artwork.
- `/portfolio/v17/`: compact cyan-blue pointer glow calibrated to the marked reference (about 4.4% of viewport width), monotonic soft radial falloff; ambient field motion unchanged.
- `/portfolio/v16/`: V15 layout and pale moving field retained; focused cyan-blue pointer light (RGB 0,166,248) with a compact luminous core and soft outer falloff; tighter tracking, no contours or click ripple.
- `/portfolio/v15/`: lighter pastel field, irregular drifting lobes and more evident movement; diffuse sky-blue pointer glow mixed into field. Retains V14 layout.
- `/portfolio/v14/`: continuous two-color flowing background, localized inverse domain warp and pointer velocity advection; no contour lines or separate halo; Dreamscape GitHub button restored.
- `/portfolio/v13/`: Canvas2D marching-squares compatibility renderer for the same local flux field when WebGL2 is unavailable; V12 design retained.
- `/portfolio/v12/`: original local WebGL2 flux contours, theme-tinted responsive halo, low-motion fallback; smaller inline action icons appended to left-aligned descriptions.
- `/portfolio/v11/`: soft ivory pointer-follow light behind content (mouse only); interactive letter uses direct experience link icon in carousel and section.
- `/portfolio/v10/`: continuous editorial scroll, two-color defocused light fields; condensed Lunaxy two-part case with authentic cropped V166 test chat screenshot; actions aligned with project copy.
- `/portfolio/v9/`: crisp artwork on all fan cards; no depth blur or overlay wash. Retains V8 caption wave and V7 Lunaxy case.
- `/portfolio/v8/`: V7 product case retained; 440 ms sine-wave letter motion, 68 ms phase stagger, ±5° centered rotation.
- `/portfolio/v7/`: three-section Lunaxy editorial case study, new user-supplied screenshots, historical V166 test results with caveats, centered project actions.
- `/portfolio/v6/`: 2.5-second autoplay, depth-of-field blur without translucent dark stacking; unclipped fan geometry; restored original avatar poses, slower caption bounce.
- `/portfolio/v5/`: physical cyclic fan gallery, auto/manual rotation, contextual project actions and reactive character rig.
- `/portfolio/v4/`: five paired download/GitHub SVG actions, public diary demo, app-browser fallback, independent frozen resources.
- `/portfolio/v3/`: frozen V3, special multi-direction cover opening, five staggered project cards, mobile viewport-aware triggering, all V2 project-section motion retained. No liquid distortion.

Each version has independent HTML, CSS, JS and assets. Future releases must use a new version directory (e.g. `/portfolio/v4/`) and a unique Pages URL. Never alter numbered published directories or their dependencies, and never redirect historical version URLs. The unversioned `/portfolio/` entry is the owner's permanent shared URL; promote a numbered version to it only on the owner's explicit approval, preserving all numbered versions. It is currently pinned to V22.

Global rule: FMV `FMV-WEB-RELEASE-IMMUTABLE-001`, `design/web/release-version-contract.md`. Before each release, compare historical Git tree identities and verify old and new Pages URLs independently.
