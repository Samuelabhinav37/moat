// The uninstall page's one question (samuelabhinav.com/moat/goodbye/). A tap
// on a reason sends it, with the version from the page's address, to Moat's
// report service, which files it with the week's other answers. A note can
// follow as a second answer marked followUp. The shape is checked again
// there (src/shared/feedback.ts).
(() => {
  const ENDPOINT = "https://moat-reports.samuelabhinav37.workers.dev/goodbye";
  const v = new URLSearchParams(location.search).get("v") || "";
  const version = /^\d+(?:\.\d+){1,3}$/.test(v) ? v : "";
  const buttons = [...document.querySelectorAll(".reasons button")];
  const status = document.getElementById("bye-status");
  const note = document.getElementById("bye-note");
  const moreSend = document.getElementById("more-send");
  const moreStatus = document.getElementById("more-status");
  let reason = "";
  // The note box asks about the reason picked.
  const ASK = { "broke-sites": "Which site broke?", "missed-ads": "Where did ads get through?", slow: "What felt slow?", prompts: "Which prompts?", other: "Want to say more?" };

  const post = async (body) => {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", "x-moat-report": "1" },
      body: JSON.stringify({ v: 1, moatVersion: version, ...body }),
    });
    if (!response.ok) throw new Error(String(response.status));
  };

  for (const button of buttons) {
    button.addEventListener("click", async () => {
      for (const b of buttons) b.disabled = true;
      status.textContent = "Sending…";
      try {
        await post({ reason: button.dataset.reason, note: "" });
        reason = button.dataset.reason;
        note.placeholder = `${ASK[reason] ?? ASK.other} (optional)`;
        note.setAttribute("aria-label", note.placeholder);
        document.getElementById("bye-form").hidden = true;
        document.getElementById("bye-thanks").hidden = false;
      } catch {
        for (const b of buttons) b.disabled = false;
        status.textContent = "Couldn't send. Try again in a minute.";
      }
    });
  }

  document.getElementById("more-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = note.value.trim().slice(0, 1000);
    if (!text || !reason) return;
    moreSend.disabled = true;
    moreStatus.textContent = "Sending…";
    try {
      await post({ reason, note: text, followUp: true });
      event.target.hidden = true;
    } catch {
      moreSend.disabled = false;
      moreStatus.textContent = "Couldn't send. Try again in a minute.";
    }
  });
})();
