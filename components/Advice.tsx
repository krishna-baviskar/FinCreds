"use client";
import { useState, useEffect } from "react";
type Inbox = {
  enabled: boolean;
  weekly: boolean;
  active: boolean;
  key?: string;
  items: { id: string; message: string; created_at: string; seen: boolean }[];
};
async function request(payload: object): Promise<Inbox> {
  const res = await fetch("/api/advice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw Error("Notification settings unavailable");
  return (await res.json()).data;
}
function supported() {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}
async function current() {
  if (supported())
    return (
      await navigator.serviceWorker.getRegistration()
    )?.pushManager.getSubscription();
}
export default function Advice() {
  const [data, set] = useState<Inbox>(),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const sub = await current().catch(() => null);
        const inbox = await request({
          action: "list",
          endpoint: sub?.endpoint,
        });
        if (live) set(inbox);
      } catch {
        if (live) warn("Advice inbox unavailable. Check server configuration.");
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, []);
  async function run(action: string, fields: object = {}) {
    lock(true);
    warn("");
    try {
      if (action === "subscribe") {
        if ((await Notification.requestPermission()) !== "granted") {
          warn("Allow notifications in browser settings to enable alerts.");
          return;
        }
        await navigator.serviceWorker.register("/advice-sw.js");
        const registration = await navigator.serviceWorker.ready;
        const old = await registration.pushManager.getSubscription();
        if (old) await old.unsubscribe();
        const sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: data!.key,
        });
        fields = { subscription: sub };
      }
      if (action === "remove") {
        const sub = await current();
        if (!sub) throw Error();
        fields = { endpoint: sub.endpoint };
        await sub.unsubscribe();
      }
      if (
        action === "erase" &&
        !window.confirm(
          "Delete all saved advice and disable advice notifications on all devices?",
        )
      )
        return;
      const next = await request({ action, ...fields });
      if (action === "erase" && data?.active)
        await (await current())?.unsubscribe();
      set({
        ...next,
        active: ["enable", "read"].includes(action)
          ? !!data?.active
          : next.active,
      });
    } catch {
      warn(
        "Could not update notifications. Check your browser permissions and try again.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section aria-label="Advice inbox">
      <h2>
        AI advice{" "}
        {data?.items.some((i) => !i.seen)
          ? "(" + data.items.filter((i) => !i.seen).length + " unread)"
          : ""}
      </h2>
      <p role="status">{error}</p>
      {!data && !error && <p>Loading advice?</p>}
      {data && !data.enabled && (
        <>
          <p>
            Save new Gemini replies and coach summaries to your private inbox.
            Device alerts are optional.
          </p>
          <button
            disabled={busy}
            onClick={() => run("enable", { weekly: false })}
          >
            Enable advice inbox
          </button>
        </>
      )}
      {data?.enabled && (
        <>
          <label>
            <input
              type="checkbox"
              disabled={busy}
              checked={data.weekly}
              onChange={(e) => run("enable", { weekly: e.target.checked })}
            />{" "}
            Weekly general credit tip on Mondays
          </label>
          <p>
            Device alerts hide advice until you open FinCreds. Use a personal
            device.
          </p>
          {data.active || (data.key && supported()) ? (
            <button
              disabled={busy}
              onClick={() => run(data.active ? "remove" : "subscribe")}
            >
              {data.active ? "Disable device alerts" : "Enable device alerts"}
            </button>
          ) : (
            <p>
              {data.key
                ? "Use a supported browser. On iPhone, open FinCreds from the Home Screen."
                : "Device alerts are unavailable on this server."}
            </p>
          )}
          <button disabled={busy} onClick={() => run("erase")}>
            Disable and clear advice
          </button>
          {!data.items.length && (
            <p>New advice will appear here after you ask the coach.</p>
          )}
          {data.items.map((item) => (
            <div key={item.id}>
              <small>{new Date(item.created_at).toLocaleString()}</small>
              <p className="whitespace-pre-wrap break-words">{item.message}</p>
              {!item.seen && (
                <button
                  disabled={busy}
                  onClick={() => run("read", { id: item.id })}
                >
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  );
}
