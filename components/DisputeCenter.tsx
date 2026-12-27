"use client";
import { CoachLink } from "./CoachLink";
import { useState } from "react";
import {
  categories,
  candidates,
  checklist,
  directory,
  eligibility,
  letter,
  reported,
  templates,
  transitions,
  type CreditDispute,
  type Category,
  type Status,
} from "@/lib/guardian/disputes";
import type { CreditReport } from "@/lib/domain/credit";
import { dayPlus } from "@/lib/engines/planning/model";
import type { Controls } from "./Guardian";
const val = (f: FormData, k: string) => String(f.get(k) ?? "");
export function DisputeCenter(props: Controls & { older?: CreditReport }) {
  const { r, b, send, demo, older } = props;
  const [category, choose] = useState<Category>("status"),
    [entity, select] = useState(""),
    [filter, search] = useState("");
  const options = category === "enquiry" ? r.enquiries : r.accounts;
  const id = options.find((x) => x.id === entity)?.id ?? options[0]?.id;
  return (
    <section className="space-y-3">
      <h4 className="text-xl font-semibold">Credit dispute center</h4>
      <p>
        {r.bureau} · {r.reportDate} · {b.disputes.length} cases. Check the
        original report and allow for reporting delays or extraction mistakes.
        Only raise genuine concerns. Accurate negative entries may remain.
        Nothing is sent.
      </p>
      {demo && (
        <p>
          Practice concern · the card may still appear active after closure.
          Check the reported status against a synthetic closure confirmation.
        </p>
      )}
      {candidates(r, older)
        .slice(0, 20)
        .map((x) => (
          <p key={x}>{x}</p>
        ))}
      <details>
        <summary>Prepare a dispute</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            send({
              kind: "open",
              category,
              account: id,
              claim: val(f, "claim"),
              explanation: val(f, "why"),
              confirmed: true,
            });
          }}
        >
          <label>
            Concern category
            <select
              value={category}
              onChange={(e) => choose(e.target.value as Category)}
            >
              {categories.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Reported item
            <select value={id ?? ""} onChange={(e) => select(e.target.value)}>
              {options.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.lenderName} ·{" "}
                  {"accountType" in x
                    ? x.maskedAccountReference
                    : x.enquiryDate}
                </option>
              ))}
            </select>
          </label>
          <p>
            Reported value ·{" "}
            {id ? reported(r, id, category).value : "No matching item"}
          </p>
          <label>
            Claimed correct information
            <input name="claim" required maxLength={180} />
          </label>
          <label>
            Explain the concern
            <input name="why" required maxLength={180} />
          </label>
          <label>
            <input type="checkbox" required />I reviewed the source and confirm
            this concern
          </label>
          <button disabled={!id}>Create dispute draft</button>
        </form>
      </details>
      <label>
        Case status
        <select value={filter} onChange={(e) => search(e.target.value)}>
          <option value="">All cases</option>
          {Object.keys(transitions).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      {b.disputes
        .filter((x) => !filter || filter === x.status)
        .map((x) => (
          <Case key={x.id} {...props} x={x} />
        ))}
      <details>
        <summary>Official online channels · checked 27 December 2026</summary>
        <p>
          Review the applicable process on the official site. Verify your lender
          through your statement. No affiliation or automatic submission.
        </p>
        {directory.map(([name, url]) => (
          <a
            className="block py-2 underline"
            key={name}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {name}
          </a>
        ))}
      </details>
    </section>
  );
}
function Case({ x, r, send, demo, day }: Controls & { x: CreditDispute }) {
  const [draft, edit] = useState(""),
    [template, pick] = useState<(typeof templates)[number]>("correction");
  const id = x.id;
  return (
    <article className="space-y-3 rounded-xl border p-3">
      <h5 className="font-bold">
        {x.field} · {x.status}
      </h5>
      <p>
        Reported {x.reported} · claimed {x.claim} · {x.explanation}
      </p>
      <p>
        {eligibility(x)} · {x.verification} · {x.evidence.length} references ·
        follow-up {x.follow ?? "unset"}
      </p>
      {checklist(x.category).map((item) => (
        <p key={item}>{item}</p>
      ))}
      {x.evidence.map((e, i) => (
        <p key={i}>
          {e.type} · {e.description} · {e.reference} · {e.day}
        </p>
      ))}
      {x.timeline.map((s, i) => (
        <p key={i}>
          {s.day} · {s.status} · {s.note}
        </p>
      ))}
      {x.submitted && (
        <p>
          User-reported submission · {x.submitted} · {x.channel} · {x.reference}
        </p>
      )}
      {x.observations.map((note, i) => (
        <p key={i}>{note}</p>
      ))}
      {x.drafts.map((t, i) => (
        <details key={i}>
          <summary>Saved communication {i + 1}</summary>
          <p className="whitespace-pre-wrap">{t}</p>
        </details>
      ))}
      {x.status !== "archived" && (
        <>
          <details>
            <summary>Organize evidence</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                send({
                  kind: "evidence",
                  id,
                  item: {
                    type: val(f, "type"),
                    description: val(f, "description"),
                    day: val(f, "day"),
                    reference: val(f, "reference"),
                    confirmed: true,
                  },
                });
              }}
            >
              <p>Metadata only. Keep documents private.</p>
              {["type", "description", "reference"].map((k) => (
                <label key={k}>
                  Evidence {k}
                  <input
                    name={k}
                    required
                    maxLength={80}
                    placeholder={k === "reference" ? "Masked label only" : ""}
                  />
                </label>
              ))}
              <label>
                Evidence date
                <input
                  type="date"
                  name="day"
                  max={day}
                  required
                  defaultValue={day}
                />
              </label>
              {checklist(x.category).map((item) => (
                <label key={item}>
                  <input type="checkbox" required />
                  {item}
                </label>
              ))}
              <button>Confirm evidence checklist</button>
            </form>
          </details>
          <label>
            Communication type
            <select
              value={template}
              onChange={(e) => pick(e.target.value as typeof template)}
            >
              {templates.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <button onClick={() => edit(letter(x, template))}>
            Prepare communication
          </button>
          <CoachLink
            label="Review evidence with coach"
            topic={{ message: "Show dispute evidence", dispute: x.id }}
          />
          {draft && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send({ kind: "letter", id, text: draft });
              }}
            >
              <label>
                Editable draft
                <textarea
                  rows={9}
                  value={draft}
                  onChange={(e) => edit(e.target.value)}
                  maxLength={2400}
                />
              </label>
              <label>
                <input required type="checkbox" />I reviewed all facts and
                removed sensitive information
              </label>
              <button>Save reviewed draft</button>
            </form>
          )}
          <form
            key={x.status}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              send({
                kind: "transition",
                id,
                to: val(f, "status") as Status,
                day: val(f, "day"),
                note: val(f, "note"),
                channel: val(f, "channel"),
                reference: val(f, "reference"),
              });
            }}
          >
            <label>
              Next case status
              <select name="status">
                {transitions[x.status].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Status date
              <input
                name="day"
                required
                type="date"
                defaultValue={day}
                max={day}
              />
            </label>
            {x.status === "ready-to-submit" && (
              <>
                <label>
                  Submission channel
                  <input name="channel" />
                </label>
                <label>
                  Masked case reference
                  <input name="reference" />
                </label>
                <p>
                  Only record a submission you made yourself.{" "}
                  {demo && "Simulation only."}
                </p>
              </>
            )}
            <label>
              Response or decision note
              <input name="note" maxLength={180} />
            </label>
            <button>Record case status</button>
          </form>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send({
                kind: "follow",
                id,
                day: val(new FormData(e.currentTarget), "day"),
              });
            }}
          >
            <label>
              Personal follow-up date (no legal deadline)
              <input type="date" required name="day" min={day} />
            </label>
            <button>Set follow-up</button>
          </form>
          {demo ? (
            <button
              onClick={() => {
                const next = structuredClone(r);
                next.id = crypto.randomUUID();
                next.reportDate = dayPlus(r.reportDate ?? day, 30);
                next.scoreRecord = null;
                for (const y of [
                  ...next.accounts,
                  ...next.enquiries,
                  ...next.paymentHistory,
                ])
                  y.reportId = next.id;
                const a = next.accounts.find((y) => y.id === x.account);
                if (a) a.accountStatus = "closed";
                send({ kind: "verify", id, report: next.id }, next);
              }}
            >
              Import updated practice report
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send({
                  kind: "verify",
                  id,
                  report: val(new FormData(e.currentTarget), "report"),
                });
              }}
            >
              <label>
                Later confirmed report ID
                <input name="report" required />
              </label>
              <button>Compare disputed value</button>
            </form>
          )}
        </>
      )}
    </article>
  );
}
