# Action state machine

The transition table in planning/state-machine.ts is authoritative. Pending and scheduled items can start, complete, block, skip or cancel. Rescheduling must preserve dependencies and monetary periods. In-progress items can return to pending, block, complete, skip or cancel. Manual blocks require clearing. Skipped and completed items may reopen. Cancelled and superseded items are terminal. Paused plans accept report observations but suspend action changes.

Dependency availability is recalculated after commands. Only completed prerequisites count. Cash and account checks precede dues, dues precede the reserve, and the reserve and dues precede extra payments. A missed planning date needs follow-up and does not prove lender delinquency.

For ₹5,500 planned, recording ₹4,000 leaves ₹1,500 and status in-progress. A further ₹1,500 completes it. A variance above the allocation creates a hold. Reopening clears the current amount and appends a correction while retaining the original events. A request ID with identical intent is a retry. A different command using that ID is a conflict. Completion and evidence are independent.
