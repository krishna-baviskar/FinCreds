# Reviewing a credit snapshot

In /demo choose Explore a synthetic credit report. Consent, select a fictional PDF and inspect the preview. Extract the prepared blocks, review financial values and correct them. The public demo has no file picker, live import or persistent save. Demo income and zero monthly fees are fictional assumptions.

On the signed-in dashboard choose Credit reports. Manual entry is available independently of PDFs. Enter a bureau and report date. If entering a score, transcribe its range. Add accounts, monthly history and enquiries as needed. Use masked references only. Link each history row to an account and month. Unclassified enquiries stay unknown. Do not supply government identifiers or contact details.

Use filters for missing, inconsistent, unchecked and checked fields. Removing an account requires resolving its history links. Inspect known debt, overdue subtotals, counts, warnings and missing values. Leave coverage unchecked for partial data. Check the final review acknowledgement only when satisfied. Changes reset confirmation. Cancellation discards draft state.

The server saves a new snapshot after explicit confirmation. Retrying the same manual review reuses its request ID. Starting another manual review has a different ID. Identical PDF bytes are deduplicated per owner. A new report does not overwrite a previous one. Existing monthly profiles are preserved on import. Complete or update a manual profile from report details with a separate explicit action. Missing income, obligations, rates and fees limit recommendations.

Use Show history and View as active to inspect score, count, accounts, payment months and enquiries. Select Compare as earlier for a prior report from the same bureau. The active selection is local to the report pane. Older and newer balances are never summed. Delete requires a separate confirmation. Review [retention](DATA_RETENTION_POLICY.md) first.
