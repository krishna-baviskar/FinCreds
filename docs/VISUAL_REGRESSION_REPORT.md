# visual regression report

Use [the original captures](phase09/before) and [the updated captures](phase09/after). Names encode screen and viewport width. A dark suffix indicates dark preference. The original app had no separate pages for the new journeys. Intro and authentication remain light-branded. Dark preference on those pages does not imply a full dark variant.

Review included the original split hierarchy, mobile score and action, budget, advanced menu, onboarding, report history, coach, disputes and calendar. Changes included increasing the next-action heading specificity, moving duplicated details into an expandable budget section, shortening the mobile score card, allocating height to the dock, correcting summary contrast and keeping the exercise chat above navigation.

The capture script uses synthetic data only and navigates via fragments. It records the difference between main scroll width and client width. A zero value does not rule out inner table clipping or establish accessibility. Repay is captured after entering ₹2,000. Track is captured after explicit reporting. The six viewport pairs are 360×800, 390×844, 768×1024, 1024×768, 1440×900 and 1920×1080.

Single local development Chrome samples for first contentful paint after loading login and landing were 824 ms before and 496 ms after at 1440, 1076 ms before and 400 ms after at 390. Local machine load and compiler warmth varied considerably. These are observations only, not a speedup claim. No field LCP, INP, CLS or Lighthouse score was measured.

The six-width pass returned 120 main-container measurements with zero excess width. See [raw measurements](phase09/after/layout.json). Calendar and alerts are recaptured after reconciliation. Screenshots capture the visible viewport. They do not cover every drawer or scrolled substate.

| Destination | Desktop | Phone | Dark desktop | Dark phone |
|---|---|---|---|---|
| dashboard | [View](phase09/after/dashboard1440.jpg) | [View](phase09/after/dashboard390.jpg) | [View](phase09/after/dashboard1440dark.jpg) | [View](phase09/after/dashboard390dark.jpg) |
| credit | [View](phase09/after/credit1440.jpg) | [View](phase09/after/credit390.jpg) | [View](phase09/after/credit1440dark.jpg) | [View](phase09/after/credit390dark.jpg) |
| setup | [View](phase09/after/setup1440.jpg) | [View](phase09/after/setup390.jpg) | [View](phase09/after/setup1440dark.jpg) | [View](phase09/after/setup390dark.jpg) |
| history | [View](phase09/after/history1440.jpg) | [View](phase09/after/history390.jpg) | [View](phase09/after/history1440dark.jpg) | [View](phase09/after/history390dark.jpg) |
| improve | [View](phase09/after/improve1440.jpg) | [View](phase09/after/improve390.jpg) | [View](phase09/after/improve1440dark.jpg) | [View](phase09/after/improve390dark.jpg) |
| repay | [View](phase09/after/repay1440.jpg) | [View](phase09/after/repay390.jpg) | [View](phase09/after/repay1440dark.jpg) | [View](phase09/after/repay390dark.jpg) |
| track | [View](phase09/after/track1440.jpg) | [View](phase09/after/track390.jpg) | [View](phase09/after/track1440dark.jpg) | [View](phase09/after/track390dark.jpg) |
| money | [View](phase09/after/money1440.jpg) | [View](phase09/after/money390.jpg) | [View](phase09/after/money1440dark.jpg) | [View](phase09/after/money390dark.jpg) |
| calendar | [View](phase09/after/calendar1440.jpg) | [View](phase09/after/calendar390.jpg) | [View](phase09/after/calendar1440dark.jpg) | [View](phase09/after/calendar390dark.jpg) |
| protect | [View](phase09/after/protect1440.jpg) | [View](phase09/after/protect390.jpg) | [View](phase09/after/protect1440dark.jpg) | [View](phase09/after/protect390dark.jpg) |
| coach | [View](phase09/after/coach1440.jpg) | [View](phase09/after/coach390.jpg) | [View](phase09/after/coach1440dark.jpg) | [View](phase09/after/coach390dark.jpg) |
| settings | [View](phase09/after/settings1440.jpg) | [View](phase09/after/settings390.jpg) | [View](phase09/after/settings1440dark.jpg) | [View](phase09/after/settings390dark.jpg) |
| journey | [View](phase09/after/journey1440.jpg) | [View](phase09/after/journey390.jpg) | [View](phase09/after/journey1440dark.jpg) | [View](phase09/after/journey390dark.jpg) |
| alerts | [View](phase09/after/alerts1440.jpg) | [View](phase09/after/alerts390.jpg) | [View](phase09/after/alerts1440dark.jpg) | [View](phase09/after/alerts390dark.jpg) |
| advanced | [View](phase09/after/advanced1440.jpg) | [View](phase09/after/advanced390.jpg) | [View](phase09/after/advanced1440dark.jpg) | [View](phase09/after/advanced390dark.jpg) |
| login | [View](phase09/after/login1440.jpg) | [View](phase09/after/login390.jpg) | [View](phase09/after/login1440dark.jpg) | [View](phase09/after/login390dark.jpg) |
| signup | [View](phase09/after/signup1440.jpg) | [View](phase09/after/signup390.jpg) | [View](phase09/after/signup1440dark.jpg) | [View](phase09/after/signup390dark.jpg) |
| login-welcome | [View](phase09/after/login-welcome1440.jpg) | [View](phase09/after/login-welcome390.jpg) | [View](phase09/after/login-welcome1440dark.jpg) | [View](phase09/after/login-welcome390dark.jpg) |
