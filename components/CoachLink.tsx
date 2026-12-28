"use client";
export type Topic = { message: string; dispute?: string; goal?: string };
export function CoachLink({ topic, label }: { topic: Topic; label: string }) {
  return (
    <button
      type="button"
      className="min-h-11 rounded-lg border border-teal-700 px-3 py-2 font-medium text-teal-900"
      onClick={(event) => {
        if (event.currentTarget.closest(".cp")) {
          event.currentTarget.dispatchEvent(
            new CustomEvent("companion-question", {
              bubbles: true,
              detail: topic,
            }),
          );
          return;
        }
        const el = document.getElementById("report-coach");
        el?.dispatchEvent(new CustomEvent("coach-topic", { detail: topic }));
        el?.scrollIntoView({ block: "start" });
      }}
    >
      {label}
    </button>
  );
}
