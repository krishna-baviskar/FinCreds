# Field provenance

ExtractedField links a stable draft row ID and field key to page, section, original source, parser version, method, raw display, normalized value, validation, confidence and correction state. Input coordinates stay with the training blocks. The review page masks free-text source labels. The audit stores references, status and change markers, with normalized values in the existing financial tables. Original PDF text and user keystroke history are excluded.

| Category | Meaning |
| --- | --- |
| high | Recognized and validated structured FC1 cell |
| medium | Supported payment-grid interpretation |
| low | Invalid or uncertain interpretation |
| unknown | No extracted evidence or user input only |

Confidence is qualitative and describes recognition only. A correction retains its source reference. Manual values and imported reports use user-confirmed verification after confirmation. No bureau verification is implied.

Rupees accept plain, Indian or international grouping and up to two decimal places. Rs. 1,25,000.50 becomes 12500050 paise. Blank, N/A and not reported stay null. Negative amounts can be normalized but current account schemas prohibit negative balances. Ambiguous separators require correction. Dates use ISO, English month names, or day-first numeric dates when unambiguous or the FC1 convention applies. Reporting months use YYYY-MM. Invalid calendar dates, future observations and contradictory date order block confirmation.

Warnings distinguish over-limit conditions, gaps, unknown codes, missing inputs, similar references and mismatched summaries. No amount is changed to force reconciliation. An absent score stays unavailable. Missing data can prevent projections.
