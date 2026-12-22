// The uninstall page's one question (samuelabhinav.com/moat/goodbye/). Pick a
// reason, add a note if you like, Send: the answer goes once, with the version
// from the page's address, to Moat's report service, which files it with the
// week's other answers. "Thank you" shows only after it was sent. The shape is
// checked again there (src/shared/feedback.ts).
(() => {
  const ENDPOINT = "https://moat-reports.samuelabhinav37.workers.dev/goodbye";
  const v = new URLSearchParams(location.search).get("v") || "";
  const version = /^\d+(?:\.\d+){1,3}$/.test(v) ? v : "";
  const buttons = [...document.querySelectorAll(".reasons button")];
  const form = document.getElementById("bye-form");
  const more = document.getElementById("bye-more");
  const note = document.getElementById("bye-note");
  const send = document.getElementById("bye-send");
  const status = document.getElementById("bye-status");
  let reason = "";
  // The note box asks about the reason picked.
  const ASK = { "broke-sites": "Which site broke?", "missed-ads": "Where did ads get through?", slow: "What felt slow?", prompts: "Which prompts?", other: "Want to say more?" };

  for (const button of buttons) {
    button.addEventListener("click", () => {
      reason = button.dataset.reason;
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
      note.placeholder = `${ASK[reason] ?? ASK.other} (optional)`;
      note.setAttribute("aria-label", note.placeholder);
      more.hidden = false;
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!reason) return;
    send.disabled = true;
    status.textContent = "Sending…";
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json", "x-moat-report": "1" },
        body: JSON.stringify({ v: 1, moatVersion: version, reason, note: note.value.trim().slice(0, 1000) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      form.hidden = true;
      document.getElementById("bye-title").hidden = true;
      const thanks = document.getElementById("bye-thanks");
      thanks.hidden = false;
      thanks.focus();
    } catch {
      send.disabled = false;
      status.textContent = "Couldn't send. Try again in a minute";
    }
  });
})();
