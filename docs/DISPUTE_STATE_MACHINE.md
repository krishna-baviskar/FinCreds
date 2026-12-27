# Dispute states

The transition table in lib/guardian/disputes.ts controls the wizard. Draft may request information, reach evidence-ready or withdraw. Confirm supporting metadata before moving to evidence-ready. Ready-to-submit requires another explicit step. User-reported submission needs a channel, date and masked reference. Acknowledgment and review can precede response. A response requires a note and leaves the case open.

Record a reported correction, rejection, further review, escalation preparation or explicit resolution. Resolution requires a note. Withdrawn, rejected or resolved records can be archived. Archive stops edits. Transition dates are nondecreasing and cannot be in the future. The timeline records each change and response. Follow-up dates are personal reminders, never legal deadlines.

Verification remains separate. User claims, metadata and observed fields have different provenance. No authorized transaction or dispute integration exists. Neither a response nor a changed value closes a case automatically.
