# A dated financial statement with a next action

- Product — Indian borrowers review credit evidence and plan affordable repayments.
- Character — calm, precise, candid.
- World — warm statement paper, forest ink, ruled columns.
- Moments — a marked due date and one baseline versus proposal comparison.
- Signature — a small date rule beside each amount group linking the observation to its source.

## Typography

Current system-ui body measured 16/24. Base headings are 30, 24, 20 and 18px at 600 with line heights 1.2, 1.3, 1.4 and 1.5. Brand uses tight tracking, chart ticks reach 11px and local text-sm styles compress long disclosures. Manrope with Inter gives distinctive headings at the cost of two files and similar sans voices. Geist with Geist Mono suits technical metadata but overemphasizes codes. Plus Jakarta Sans with Inter is friendly yet adds a second display voice to dense tables. Choose one variable Inter family for Latin after glyph and license review, with system fallbacks for Devanagari and rupee coverage. No font downloaded.

Use 16/24 regular body and inputs, 14/20 labels and tables, 18/26 subsection, 24/32 screen title, 32/38 key amount and 40–64 display with 1.08 line height. Use 400, 500 and 650. Restrict slight negative tracking to large display type. Left-align headings and text, right-align amounts with tabular lining numerals, en-IN grouping, explicit signs and consistent precision. Test ₹, lakh grouping and enlarged text.

## Color decisions

Current globals mix early monochrome variables with later teal mappings and module-specific slate controls. Use forest for primary buttons, #0B3028 on hover, mint for selected rows, canvas behind white surfaces and #D6E1DB for decorative rules. Emerald is a non-text accent. Use ink on amber and explicit icons and words for warning, overdue and recorded. Do not use emerald or amber as small white-background text. Dark proposal uses #091612 canvas, #10221D surface and light mint buttons with forest text. Pair focus rings with a contrasting offset on filled controls. Use positive, neutral, warning and critical series with distinct markers. Ratios below use linearized sRGB relative luminance plus 0.05. Require 4.5 for normal text and 3 for large type or essential boundaries.

| Role | Foreground | Background | Ratio |
| --- | --- | --- | --- |
| Ink | #17231F | #F7F9F6 | 15.30 |
| Primary | #FFFFFF | #103B32 | 12.40 |
| Emerald | #079669 | #FFFFFF | 3.77 |
| Mint | #103B32 | #CDEDDC | 9.89 |
| Warning fill | #17231F | #D99B36 | 6.70 |
| Amber text | #D99B36 | #FFFFFF | 2.42 |
| Muted | #50615B | #F7F9F6 | 6.19 |
| Control edge | #74857E | #F7F9F6 | 3.67 |
| Positive / focus | #00664C | #F7F9F6 | 6.60 |
| Warning | #855100 | #FFFFFF | 6.62 |
| Critical | #AC2536 | #FFFFFF | 6.84 |
| Neutral chart | #345E89 | #FFFFFF | 6.76 |
| Dark text | #EDF6F1 | #10221D | 15.02 |
| Dark muted | #B5C7C0 | #10221D | 9.38 |
| Dark positive / focus | #74DDB8 | #10221D | 10.07 |
| Dark warning | #FFD084 | #10221D | 11.51 |
| Dark critical | #FFA9AE | #10221D | 9.10 |
| Dark neutral | #A5CCFF | #10221D | 10.00 |
| Dark edge | #839E93 | #10221D | 5.74 |

## Component contracts

Adopt 4/8/12/16/24/32/48 spacing and 8px controls, 12px panels, 16px overlays. Keep elevation for overlays. Replace one-off native and shadcn variants incrementally. Primary, secondary, quiet and destructive buttons need disabled reason, busy label and visible focus. Inputs and selects keep labels, units, helper text and field errors. Cards group related figures. Use definition lists for summary metrics, tables for comparisons and tabs only for peer views. Dialogs require naming, focus containment, Escape and restoration. Drawers adapt those rules to small screens. Tooltips duplicate visible help. Badges require text. Calendars have keyboard agenda parity. Charts follow VISUAL_AUDIT. Progress reflects observed values. Notifications persist critical failures. Empty states offer one start action. Loaders reserve dimensions. Errors preserve inputs. Approval panels retain exact payload review, cancel, expiry and explicit confirmation.
