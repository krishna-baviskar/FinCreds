self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("FinCreds", {
      body: "New advice is ready. Open your inbox to review it.",
      tag: "fincreds-advice",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/dashboard#alerts"));
});
