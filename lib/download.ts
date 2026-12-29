export function listing(value: string | undefined, device: "android" | "ios") {
  if (!value) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return null;
    if (
      device === "android" &&
      u.hostname === "play.google.com" &&
      u.pathname === "/store/apps/details" &&
      /^[\w]+(\.[\w]+)+$/.test(u.searchParams.get("id") ?? "")
    )
      return (
        "https://play.google.com/store/apps/details?id=" +
        u.searchParams.get("id")
      );
    if (
      device === "ios" &&
      u.hostname === "apps.apple.com" &&
      /^\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?id\d+\/?$/.test(u.pathname)
    )
      return u.origin + u.pathname;
  } catch {}
  return null;
}
export function platform(ua: string) {
  return /Android/i.test(ua)
    ? "android"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "ios"
      : null;
}
export function releaseUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}
