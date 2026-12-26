export function logFailure(event: "ai_unavailable" | "request_failed") {
  console.warn("FinCreds", event);
}
