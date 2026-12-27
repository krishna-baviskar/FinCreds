# Synthetic extraction measurements

Run npm run test -- tests/unit/report-quality.test.ts --reporter=verbose. The expected structured fields are independently specified in the test. The generator records page blocks from the PDF worker. tests/unit/pdf.test.ts invokes the worker again and checks equality for the five primary layouts. The two omission variants use their generated block snapshots.

FC1 layout, parser FC1.1, method pdf-text. Count a correct field only when its row, field, normalized value and non-null source page match the expected field identity and value. Page availability is required. Exact page location for the continuation is tested separately. Precision divides correct by emitted source-backed fields. Recall divides correct by expected fields. The false extraction rate divides incorrect emissions by all emissions. Unreported nulls and default unknown values have no credit.

| Training adapter or variation | Correct / emitted / expected | Exact money | Exact dates and months | Accounts | Payment fields | Null fields excluded |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| TransUnion CIBIL style | 56 / 56 / 56 | 10 / 10 | 9 / 9 | 2 / 2 | 13 / 13 | 22 |
| Experian India style | 56 / 56 / 56 | 10 / 10 | 9 / 9 | 2 / 2 | 13 / 13 | 22 |
| Equifax India style | 56 / 56 / 56 | 10 / 10 | 9 / 9 | 2 / 2 | 13 / 13 | 22 |
| CRIF High Mark style | 56 / 56 / 56 | 10 / 10 | 9 / 9 | 2 / 2 | 13 / 13 | 22 |
| Generic | 55 / 55 / 55 | 10 / 10 | 9 / 9 | 2 / 2 | 13 / 13 | 23 |
| TC missing score and range | 53 / 53 / 53 | 10 / 10 | 9 / 9 | 2 / 2 | 13 / 13 | 25 |
| TC missing rate | 55 / 55 / 55 | 10 / 10 | 9 / 9 | 2 / 2 | 13 / 13 | 23 |

Across these seven closely related examples precision and recall were each 387/387. False extraction was 0/387. Exact money was 70/70, dates and months 63/63, accounts 14/14 and payment fields 91/91 across 21 records. Generic identity remained unassigned. Missing score and rate stayed null. The tests also check unsupported layouts, missing months, the unknown XU code, duplicates, contradictions, cancellation and protected, malformed and image-only files separately from the accuracy denominator.

The four named training examples share a layout. This small controlled regression set does not estimate real-world accuracy. No real report or OCR accuracy measured.
