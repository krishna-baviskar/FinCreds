# Compatibility matrix

| Candidate | Training marker | Locally checked | Real formats |
| --- | --- | --- | --- |
| TransUnion CIBIL | TC | FC1 synthetic | Unverified |
| Experian India | EX | FC1 synthetic | Unverified |
| Equifax India | EQ | FC1 synthetic | Unverified |
| CRIF High Mark | HM | FC1 synthetic | Unverified |
| Generic | GN | FC1 synthetic | Manual source selection |

Registry version FC1.1 uses distinct marker configurations and one shared extractor. These are original training layouts with fictional lenders. No proprietary templates, real samples, bureau connections, scraping or partnerships were used. They provide no evidence of accuracy on real bureau reports.

Detection requires an exact heading, matching portfolio marker and report/account structure. Competing evidence leaves the bureau unknown. Filenames do not affect detection. A generic reviewer must select a source before confirmation because the existing domain requires one. Unrecognized layouts offer manual entry.

Payment grid codes apply only to FC1. Three numeric digits represent reported days past due. 000 is on time and 030 is late by 30 days. Retain unmapped short codes as unknown. A missing month carries no missed-payment inference. New formats require a scoped adapter, approved redacted samples, independent expected data, version-specific mapping tests and release review.
