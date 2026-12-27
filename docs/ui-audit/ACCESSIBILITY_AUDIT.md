# WCAG 2.2 AA review

Playwright injected axe-core 4.14.1 into Chrome at 360 and 1440 using wcag2a, wcag2aa, wcag21aa and wcag22aa tags. See observations.json and extra.json for counts, representative HTML and messages. The 13 states per size include login, signup, reset, demo, coach, lab, report, guardian, dashboard, floating, chart, custom and error. Scans cover the document including content outside each screenshot. Repetition of the same two select failures is one shared problem.

| Check | Actual evidence | Retest after change |
| --- | --- | --- |
| 1.4.3 | Signup and login cross-links 3.66 on white. Select category and another prompt 2.6 on white | 4.5 minimum at normal size, including placeholders |
| 2.5.8 | Login and error each flag two targets. Forgot password measures about 110 × 20 with inadequate spacing | Minimum 24 × 24 or adequate separation, aim 44 |
| 2.1.1 | chart-360 flags overflow-x-auto without focusable content. No equivalent flag at 1440 | Named region with focus ring, horizontal keys and full values as text |
| 2.4.3, 2.4.7, 2.4.11 | Login Tab sequence across sizes was email, password, submit, recovery, signup. At 360 fields show 3px shadow rings. Floating coach opened with body focused and stayed open after Escape | Transfer focus deliberately, restore on close and test fixed control obstruction |
| 1.3.1, 2.4.6 | demo headings begin with financial coach and simulator before Brand h1. Form headings on login visually repeat the brand | One page task heading before section headings and labeled landmarks |
| 3.3.1, 4.1.3 | Failed synthetic sign-in produced an alert. Coach uses polite status. Reset had no tagged findings in initial state | Test repeated errors, busy and expiry announcements with a screen reader |
| 1.1.1, 1.4.1 | Score text and selected timeline point supplement color. Projection legend depends on series matching | Add direct labels, line styles and keyboard-accessible values |
| Motion and preferences | OS dark and reduce probe at 360 retained white demo body. Brand has hover scale. No app-wide theme switch observed | Static fallback, forced colors and preference changes during a transition |

No other tagged violation types appeared in those samples. No claim of conformance. Manual focus tests did not exercise every dropdown, modal primitive, signed-in deletion, assistive technology or zoom combination. Require NVDA/Chrome, VoiceOver/Safari, 200% text, 400% zoom reflow and real touch checks before release. Do not trap focus in a nonmodal panel.
