# MotionSites storyboard for approval

login-1440 has large negative space and no visible demonstration. demo-360 shows several unrelated entry points. Use one continuous sample statement to explain the transition from evidence to decision. Build static composition first. Do not add a loader, sound, compulsory video or synthetic success claim.

Desktop uses a 5/7 text and product split with a restrained wordmark, sample link and sign-in. Show a cropped but legible dated sample statement on the right. Next, three short captions follow a selected obligation through comparison and a proposed plan. Finish with controls, privacy limits and a repeat of the primary action. On mobile read from heading to actions to one static example before the story. Keep text and links in the DOM. No empty viewport between beats.

| Section and reason | Proposed implementation and benefit | Cost and constraint | Reduced motion | Phone |
| --- | --- | --- | --- | --- |
| Hero supporting phrase | Optional one-time 200ms word reveal to connect headline to sample | BlurText prototype only after LCP check. Avoid large filters | Plain text | Plain text |
| Interactive preview | User selects Report, Compare or Plan to understand the workflow before signup. Motion opacity 200ms | Fixed-size panels prevent movement. Render only active chart | Instant state | Buttons above panel |
| Scroll narrative | Native CSS sticky sample beside captions. IntersectionObserver marks the relevant source row so users keep their place | Avoid scroll listeners. Stop sticky if viewport too short. Keep explicit controls | Static figures at each caption | Inline figures |
| Comparison | Reveal annotation after both actual and hypothetical values are readable. Explain the difference, not an improving score | Opacity 160ms on one label. Never animate financial values | Always visible | Direct labels with table |
| Final trust section | A short shift from mint to paper separates practice limitations from primary action | Static section boundary, no background loop or parallax | Same surface | Same surface |

Keep native scroll. Use 120–200ms for controls, 180–300ms for panels and 250–400ms only for optional page transitions. Never delay a warning, focus change or approval. No GSAP unless profiling and an approved synchronized timeline justify it. No Lenis without measured improvement and keyboard parity. Inspect start, midpoint, end, reverse scroll and resize at six widths. Validate with motion disabled and with navigation before hydration.
