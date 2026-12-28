"use client";
import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import locked from "../tests/fixtures/reports/locked.json";
import samples from "../tests/fixtures/reports/samples.json";
import { parseBlocks, type Extraction } from "@/lib/parsers/registry";
import type { Block } from "@/lib/parsers/pdf-extractor";
import {
  blank,
  limits,
  options,
  consentVersion,
  type Row,
  type Status,
} from "@/lib/documents/model";
import { review, title } from "@/lib/documents/review";
import {
  RecordDetails,
  request,
  money,
  type RecordView,
} from "./RecordDetails";
type Head = {
  id: string;
  bureau: string;
  report_date: string;
  imported_at: string;
  verification_status: string;
  coverage: string;
  source: string;
};
const local = "00000000-0000-4000-8000-000000000001";
export function ReportCenter({
  demo = false,
  lab = false,
  latestId,
}: {
  demo?: boolean;
  lab?: boolean;
  latestId?: string;
}) {
  const [open, toggle] = useState(false);
  return (
    <section className="mx-auto max-w-6xl p-4 text-slate-900">
      <button
        className="w-full rounded-xl border border-teal-700 bg-white p-4 text-left font-semibold text-teal-900"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open
          ? "Close report workspace"
          : demo
            ? "Explore a synthetic credit report"
            : "Credit reports · Review, enter and compare"}
      </button>
      {open && <Center demo={demo} lab={lab} latestId={latestId} />}
    </section>
  );
}
function Center({
  demo,
  lab,
  latestId,
}: {
  demo: boolean;
  lab: boolean;
  latestId?: string;
}) {
  const router = useRouter();
  const [status, set] = useState<Status>("pending"),
    [draft, update] = useState<Row[]>([]),
    [original, source] = useState<Extraction | null>(null),
    [hash, documentHash] = useState<string>(),
    [sample, choose] = useState(0);
  const [error, fail] = useState(""),
    [agreed, agree] = useState(false),
    [confirm, check] = useState(false),
    [complete, cover] = useState(false),
    [filter, filterBy] = useState("All fields");
  const [verified, mark] = useState<string[]>([]),
    [heads, list] = useState<Head[]>([]),
    [current, view] = useState<RecordView>(),
    [other, compare] = useState<RecordView>(),
    [remove, deleting] = useState(false);
  const [session, start] = useState<{ id: string; time: string }>();
  const pending = useRef<File | null>(null),
    proof = useRef<unknown>(undefined);
  const [progress, advance] = useState(0),
    xhr = useRef<XMLHttpRequest | null>(null),
    attempts = useRef(0);
  function clear(state: Status = "cancelled") {
    pending.current = null;
    proof.current = undefined;
    xhr.current?.abort();
    xhr.current = null;
    source(null);
    update([]);
    check(false);
    cover(false);
    mark([]);
    agree(false);
    start(undefined);
    set(state);
    documentHash(undefined);
    fail("");
    filterBy("All fields");
  }
  useEffect(
    () => () => {
      xhr.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (!session || status === "confirmed") return;
    const timer = setTimeout(
      () => clear("expired"),
      Math.max(1, Date.parse(session.time) + limits.ttl - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [session, status]);
  const sampleData = samples[sample];
  const working = status === "processing" || status === "confirmed";
  function begin() {
    if (!agreed || working) return;
    fail("");
    start({ id: crypto.randomUUID(), time: new Date().toISOString() });
    view(undefined);
    compare(undefined);
    set("validating");
  }
  function ready(extracted: Extraction | null) {
    source(extracted);
    const extra = blank("profile", "F");
    if (demo)
      extra.values = {
        monthlyNetIncomePaise: "120000",
        essentialExpensesPaise: "25000",
        discretionaryExpensesPaise: "5000",
        emergencyReserveContributionPaise: "5000",
        availableLiquidSavingsPaise: "50000",
      };
    update([
      ...(extracted ? structuredClone(extracted.rows) : [blank("report", "R")]),
      extra,
    ]);
    set("requires-review");
  }
  function readSample() {
    if (!agreed) return;
    begin();
    try {
      if (!sampleData.output.blocks) throw Error();
      ready(parseBlocks(sampleData.output.blocks as Block[]));
    } catch {
      clear("failed");
      fail(
        "Unsupported layout or image-only pages. Select another training sample. Manual entry is available after sign-in.",
      );
    }
  }
  async function upload(file?: File, secret?: Uint8Array) {
    if (!lab || demo || !agreed || !file || working) {
      secret?.fill(0);
      return;
    }
    if (!secret) begin();
    try {
      if (
        ++attempts.current > limits.attempts ||
        file.type !== "application/pdf" ||
        file.size > limits.bytes ||
        !/^[-a-z0-9 _]{1,76}\.pdf$/i.test(file.name)
      )
        throw Error();
      set("processing");
      advance(0);
      const client = new XMLHttpRequest();
      xhr.current = client;
      const bytes = await file.arrayBuffer();
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      if (xhr.current !== client) return;
      if (locked.sha !== digest && !samples.some((x) => x.sha === digest))
        throw Error();
      client.open("POST", "/api/credit/reports");
      client.timeout = 16000;
      client.setRequestHeader(
        "Content-Type",
        secret ? "application/octet-stream" : "application/pdf",
      );
      client.setRequestHeader("X-Import-Consent", consentVersion);
      client.upload.onprogress = (e) =>
        advance(Math.round((e.loaded / file.size) * 100));
      client.onerror = client.ontimeout = () => {
        clear("failed");
        fail("Processing unavailable. Retry or enter manually.");
      };
      client.onload = () => {
        if (xhr.current !== client) return;
        if (client.status === 422 && attempts.current < limits.attempts) {
          pending.current = file;
          set("password-required");
          fail(
            secret
              ? "Incorrect password. Try again."
              : "Enter the training PDF password.",
          );
          return;
        }
        if (client.status !== 200) {
          clear("failed");
          fail("Cannot extract this sample. Use manual entry.");
          return;
        }
        const data = JSON.parse(client.responseText).data;
        proof.current = data.proof;
        pending.current = null;
        xhr.current = null;
        documentHash(data.hash);
        ready(data.original);
      };
      if (secret) {
        if (!secret.length || secret.length > 128) throw Error();
        const data = new Uint8Array(bytes.byteLength + secret.length + 1);
        data[0] = secret.length;
        data.set(secret, 1);
        data.set(new Uint8Array(bytes), secret.length + 1);
        client.send(data);
        data.fill(0);
        secret.fill(0);
      } else client.send(bytes);
    } catch {
      clear("failed");
      fail(
        "Only supplied lab PDFs up to 2 MiB are accepted. Three attempts per session.",
      );
    } finally {
      secret?.fill(0);
    }
  }
  async function load(id: string, earlier = false) {
    try {
      const saved = await request({ action: "detail", id });
      if (earlier) compare(saved);
      else {
        view(saved);
        compare(undefined);
        deleting(false);
      }
    } catch {
      fail("Report unavailable. Check access and staging configuration.");
    }
  }
  async function history() {
    try {
      list(await request({ action: "list" }));
    } catch {
      fail("History unavailable. Check the staging schema.");
    }
  }
  const result =
    draft.length && session
      ? review(draft, original, local, session.time, session.id, demo)
      : null;
  function edit(rows: Row[], key?: string) {
    update(rows);
    check(false);
    cover(false);
    mark(key ? verified.filter((x) => x !== key) : []);
  }
  async function submit() {
    if (
      !session ||
      !result?.report ||
      !result.profile ||
      !agreed ||
      !confirm ||
      working
    )
      return;
    set("confirmed");
    fail("");
    try {
      if (Date.now() - Date.parse(session.time) > limits.ttl) {
        clear("expired");
        return;
      }
      if (demo)
        view({
          report: {
            ...result.report,
            coverage: complete ? result.report.coverage : "partial",
          },
          profile: result.profile,
        });
      else {
        const { id } = await request({
          action: "confirm",
          job: {
            id: session.id,
            proof: proof.current,
            document: hash,
            rows: draft,
            complete,
            confirmed: true,
            consentAt: session.time,
            consentVersion,
          },
        });
        clear("imported");
        await load(id);
        await history();
        router.refresh();
        return;
      }
      clear("imported");
    } catch {
      set("requires-review");
      check(false);
      fail(
        "Could not confirm. Check the review, size or staging connection. Retry this review to avoid duplicates.",
      );
    }
  }
  return (
    <div className="min-w-0 space-y-4 break-words rounded-xl border bg-white p-4 text-sm [&_button]:rounded-lg [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:disabled]:opacity-50 [&_label]:block [&_input:not([type=checkbox])]:w-full [&_input]:rounded-md [&_select]:w-full [&_select]:rounded-md [&_select]:border [&_input]:border [&_input]:p-2 [&_select]:p-2 [&_summary]:cursor-pointer [&_summary]:font-medium">
      <h2 className="text-xl font-semibold">
        {demo ? "Report review practice" : "Credit report history and import"}
      </h2>
      {!demo && !draft.length && (
        <>
          {latestId && current?.report.id !== latestId && (
            <button
              className="bg-teal-900 text-white mr-2"
              onClick={() => load(latestId)}
            >
              Open latest report
            </button>
          )}
          <button onClick={history}>Show history</button>
          {heads.map((h) => (
            <div key={h.id} className="flex flex-wrap items-center gap-2">
              <p>
                {h.bureau} · {h.report_date} · {h.source} ·{" "}
                {h.verification_status} · {h.coverage} · imported{" "}
                {h.imported_at?.slice(0, 10)}
              </p>
              <button onClick={() => load(h.id)}>View as active</button>
              {current && h.id !== current.report.id && (
                <button onClick={() => load(h.id, true)}>
                  Compare as earlier
                </button>
              )}
            </div>
          ))}
        </>
      )}
      {current && (
        <>
          <RecordDetails
            key={current.report.id}
            demo={demo}
            current={current}
            older={other?.report}
            refresh={async () => {
              await load(current.report.id);
              if (!demo) router.refresh();
            }}
          />
          {!demo && (
            <>
              <button onClick={() => deleting(!remove)}>
                Delete active report
              </button>
              {remove && (
                <div>
                  Also deletes linked decisions, projections and import
                  evidence. Your shared financial profile remains.{" "}
                  <button
                    onClick={async () => {
                      try {
                        await request({
                          action: "delete",
                          confirmed: true,
                          id: current.report.id,
                        });
                        view(undefined);
                        compare(undefined);
                        await history();
                        router.refresh();
                      } catch {
                        fail("Deletion unavailable.");
                      }
                    }}
                  >
                    Confirm permanent deletion
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
      <p role="status">
        {status === "imported"
          ? demo
            ? "Practice complete · nothing saved"
            : "Import confirmed · user-confirmed"
          : status === "expired"
            ? "Review expired. Start again."
            : status}
      </p>
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      {status === "password-required" && (
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            const field = e.currentTarget.elements.namedItem(
              "unlock",
            ) as HTMLInputElement;
            const secret = new TextEncoder().encode(field.value);
            field.value = "";
            void upload(pending.current ?? undefined, secret);
          }}
        >
          <label>
            Training password
            <input
              type="password"
              autoComplete="off"
              name="unlock"
              required
              maxLength={128}
            />
          </label>
          <button>Unlock training PDF</button>
        </form>
      )}
      {!result && !working && status !== "password-required" && (
        <>
          <p>
            {demo
              ? "Use only fictional values. Preview and review run locally on supplied samples using pre-extracted PDF coordinates. Nothing is persisted."
              : "Real PDF uploads are disabled pending isolated processing and hosted verification. Enter a report manually. Reviewed fields are sent to the FinCreds server only when you confirm. Delete saved reports from history."}
          </p>
          <p>
            FinCreds is not a credit bureau. We use score, account, repayment
            and enquiry fields to assess financial health and model decisions.
            No external AI or OCR services are used. Original documents are
            discarded. Drafts expire after 15 minutes. Never enter identity
            numbers, addresses or full account numbers.
          </p>
          {lab && !demo && (
            <p>
              Isolated training tenant only. Supplied sample PDFs go to the
              server for temporary processing. Confirmed training records are
              stored until deleted.
            </p>
          )}
          <label>
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => agree(e.target.checked)}
            />{" "}
            I consent to processing these fields for credit review and financial
            analysis.
          </label>
          {demo ? (
            <>
              <label>
                Training document
                <select
                  value={sample}
                  onChange={(e) => choose(+e.target.value)}
                >
                  {samples.map((s, i) => (
                    <option key={i} value={i}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </label>
              {agreed && (
                <details>
                  <summary>Preview synthetic PDF</summary>
                  <iframe
                    className="w-full h-96"
                    title="Fictional PDF"
                    src={"data:application/pdf;base64," + sampleData.bytes}
                  />
                  <a
                    download="FinCreds.pdf"
                    href={"data:application/pdf;base64," + sampleData.bytes}
                  >
                    Download fictional PDF
                  </a>
                </details>
              )}
              <button disabled={!agreed} onClick={readSample}>
                Extract sample fields
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  begin();
                  ready(null);
                }}
                disabled={!agreed}
              >
                Enter report manually
              </button>
              {lab && (
                <div
                  className="border border-dashed p-4"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    void upload(e.dataTransfer.files[0]);
                  }}
                >
                  Drop a supplied training PDF here or choose one
                  <input
                    disabled={!agreed}
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => upload(e.target.files?.[0])}
                  />
                </div>
              )}
            </>
          )}
        </>
      )}
      {status === "processing" && <progress max="100" value={progress} />}
      {session && status !== "confirmed" && (
        <button onClick={() => clear()}>Cancel review</button>
      )}
      {result && (
        <fieldset disabled={working} className="min-w-0 space-y-3">
          <h3 className="font-semibold">
            {original?.detection.bureau ?? "Check bureau"} ·{" "}
            {original?.parser ?? "Manual entry"} ·{" "}
            {original?.detection.confidence ?? "user input"}
          </h3>
          <p>
            {original?.detection.evidence.join(" · ")}{" "}
            {original &&
              "Experimental training layout only. Confidence describes extraction, not creditworthiness."}
          </p>
          <p>
            Enter amounts in rupees and dates as YYYY-MM-DD. Blank means
            unknown. Use YYYY-MM for payment months. Check original values
            before confirming. Supplementary finances are optional for a new
            profile. Existing monthly profiles stay unchanged.
          </p>
          <label>
            Review filter
            <select value={filter} onChange={(e) => filterBy(e.target.value)}>
              {[
                "All fields",
                "Requires review",
                "Missing information",
                "Potential inconsistencies",
                "Confirmed fields",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {draft.map((row, i) => {
            const fields = result.fields.filter(
              (x) =>
                x.id.startsWith(row.id + ".") &&
                (filter === "All fields" ||
                  (filter === "Requires review" && !verified.includes(x.id)) ||
                  (filter === "Missing information" &&
                    x.validation === "missing") ||
                  (filter === "Potential inconsistencies" &&
                    (x.validation === "invalid" ||
                      x.validation === "review" ||
                      result.warnings.some(
                        (w) =>
                          w.startsWith(row.id + " ") ||
                          (w.includes("differs") &&
                            ["report", "account"].includes(row.section)) ||
                          (w.includes("Similar") && row.section === "account"),
                      ))) ||
                  (filter === "Confirmed fields" && verified.includes(x.id))),
            );
            return (
              <details
                key={row.id}
                open={row.section === "report" || undefined}
                className="rounded-lg border p-3"
              >
                <summary>
                  {row.section} · {row.id} {row.values.lenderName} ·{" "}
                  {fields.length} fields
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {fields.map((f) => {
                    const k = f.id.split(".")[1],
                      v = row.values[k] ?? "",
                      opts =
                        k === "account"
                          ? draft
                              .filter((r) => r.section === "account")
                              .map((r) => r.id)
                          : options[k];
                    const change = (value: string) =>
                      edit(
                        draft.map((r, j) =>
                          i === j
                            ? { ...r, values: { ...r.values, [k]: value } }
                            : r,
                        ),
                        f.id,
                      );
                    return (
                      <div
                        key={f.id}
                        className="space-y-1 rounded-lg bg-slate-50 p-2"
                      >
                        <label>
                          {title(k)}
                          {opts ? (
                            <select
                              aria-label={row.id + " " + title(k)}
                              value={v}
                              onChange={(e) => change(e.target.value)}
                            >
                              <option value="">Not provided</option>
                              {opts.map((o) => (
                                <option key={o}>{o}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              aria-label={row.id + " " + title(k)}
                              value={v}
                              autoComplete="off"
                              maxLength={100}
                              onChange={(e) => change(e.target.value)}
                            />
                          )}
                        </label>
                        <p className="text-xs">
                          Source {f.raw ?? "—"} · page {f.page ?? "—"} ·{" "}
                          {f.confidence} confidence
                        </p>
                        <p className="text-xs">
                          Normalized {f.normalized ?? "—"}{" "}
                          {k.endsWith("Paise") ? "paise" : ""} · {f.validation}{" "}
                          {f.corrected && "· edited"}
                        </p>
                        <label>
                          <input
                            type="checkbox"
                            checked={verified.includes(f.id)}
                            onChange={(e) =>
                              mark(
                                e.target.checked
                                  ? [...verified, f.id]
                                  : verified.filter((x) => x !== f.id),
                              )
                            }
                          />{" "}
                          Checked
                        </label>
                      </div>
                    );
                  })}
                </div>
                {!["report", "profile"].includes(row.section) && (
                  <button onClick={() => edit(draft.filter((x) => x !== row))}>
                    Remove {row.section}
                  </button>
                )}
              </details>
            );
          })}
          <div className="flex flex-wrap gap-2">
            {(["account", "payment", "enquiry"] as const).map((k) => (
              <button
                key={k}
                disabled={
                  draft.length >= 160 ||
                  (k === "account" && result.summary.accounts >= 100)
                }
                onClick={() =>
                  edit([
                    ...draft,
                    blank(k, crypto.randomUUID().slice(0, 8).toUpperCase()),
                  ])
                }
              >
                Add {k}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-teal-50 p-3">
            <h3 className="font-semibold">Confirm reviewed information</h3>
            <p>
              {result.summary.bureau ?? "Unknown bureau"} ·{" "}
              {result.summary.reportDate ?? "Date required"} · score{" "}
              {result.summary.reportedScore ?? "unavailable"}
            </p>
            <p>
              {result.summary.accounts} accounts · {result.summary.history}{" "}
              payment periods · {result.summary.enquiries} enquiries ·{" "}
              {result.summary.missing} unavailable or optional fields
            </p>
            <p>
              Known debt subtotal {money(result.summary.balance)} · known
              overdue subtotal {money(result.summary.overdue)}
            </p>
            {result.errors.map((x) => (
              <p className="text-red-900" key={x}>
                Blocked · {x}
              </p>
            ))}
            {result.warnings.map((x) => (
              <p key={x}>Review · {x}</p>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={complete}
              onChange={(e) => {
                cover(e.target.checked);
                check(false);
              }}
            />{" "}
            All my credit accounts are included in this snapshot.
          </label>
          <label>
            <input
              type="checkbox"
              checked={confirm}
              onChange={(e) => check(e.target.checked)}
            />{" "}
            I reviewed the fields and warnings and confirm this{" "}
            {demo ? "practice" : "user-confirmed"} import.
          </label>
          <button
            className="bg-teal-800 text-white"
            onClick={submit}
            disabled={!confirm || !!result.errors.length}
          >
            {demo ? "Confirm practice import" : "Confirm and save report"}
          </button>
        </fieldset>
      )}
    </div>
  );
}
