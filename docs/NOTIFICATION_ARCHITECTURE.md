# In-app reminders and jobs

The reminder engine derives an inbox from the current ledger and explicit time. Default offsets are 7, 3, 1, 0 and −1 days. Set up to ten offsets, local hour, quiet and resume hours, India or UTC, payment, review, statement, details and dispute switches. Overnight quiet hours defer to the next permitted morning. Duplicates collapse by owner, source report, entity, reminder type, adjusted occurrence and channel. A separate opt-in can retain a statement review after the minimum is covered. Paused, cancelled and fully paid items suppress payment prompts.

The scheduling window is 90 days ahead with recent items retained for up to seven days. The inbox derives due items on load or change, shows future previews, and stores read keys. Reopen or refresh to update time. Every write reconciles the durable queue in the same transaction, cancelling obsolete pending jobs. At most 2,202 candidate jobs are accepted per aggregate. The primary key prevents concurrent duplicate inserts.

For an approved SQL worker, invoke fc_guardian_publish from a privileged scheduler. It claims at most 50 eligible jobs under row locks with SKIP LOCKED and five-minute leases. Tokens fence stale completions. Claim and finish append attempt history. Explicit failures retry at one, two and four minutes, with four attempts maximum. Expired and exhausted jobs become terminal. Publish records availability in the internal queue. The browser independently derives in-app visibility and tracks reads. No worker endpoint or browser timer is required.

Jobs beyond the window require a later reconciliation write. No hosted cron, catch-up sweep or live worker is configured. Test two independent SQL sessions before enabling any scheduler.
