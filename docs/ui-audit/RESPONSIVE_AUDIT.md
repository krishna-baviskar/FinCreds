# Responsive inspection

[150 viewport images](ROUTE_INVENTORY.md) cover 25 states per width in desktop Chrome resized in CSS pixels. They are synthetic, light-surface, viewport captures at selected scroll positions. No full device or virtual keyboard emulation. The app has no active alternate dark theme. No document overflow was measured across the 150 observations. Internal scrolling, clipping and obscured reading remain separate risks.

| CSS viewport | Demo height | Saved simulation height | Expanded plan and Guardian height | Observation |
| --- | ---: | ---: | ---: | --- |
| 360 × 800 | 3561 | 8613 | 11512 | Wrapped controls, narrow coach cells and the chart scroll finding. Floating button overlaps the reading area |
| 390 × 844 | 3513 | 8329 | 11196 | Additional width leaves the same vertical stack. Long approval lines still wrap |
| 768 × 1024 | 3158 | 6521 | 8805 | Wider form rows but summaries still precede distant actions. Floating panel covers lower-right content |
| 1024 × 768 | 2370 | 5581 | 7877 | Score and timeline fit alongside one another. Limited height makes decisions below inputs hard to see |
| 1440 × 900 | 2370 | 5581 | 7817 | Wide action rows and sparse auth composition. Report and dashboard retain separate alignment |
| 1920 × 1080 | 2370 | 5581 | 7817 | Centered login occupies little of canvas. The chart has space but forms still require substantial scrolling |

Use one column with 16px gutters below 640, 24px through tablet, 32px above 1024 and a capped 1200px content region. Split editor and comparison only when both retain readable labels. Cap prose at 65 characters per line. Provide sticky context only with unobscured targets, safe-area insets and scroll padding. Preserve comparison columns through named scrolling or row groups. Keep composer and approval controls reachable with keyboard open. Use dynamic viewport units and test rotation, zoom, text scaling and back navigation. Prepare space for installed-mode safe areas in Phase 10. No service worker, cache or offline private storage added.
