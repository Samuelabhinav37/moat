// Starts .github/workflows/security-live.yml every hour. GitHub's own
// schedule skips most runs, and the age of the phishing list decides how many
// new sites it stops.
const URL = "https://api.github.com/repos/Samuelabhinav37/moat/actions/workflows/security-live.yml/dispatches";

interface Env {
  /** Fine-grained token: Actions read and write, on the moat repository only. */
  GITHUB_TOKEN: string;
}

export default {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const response = await fetch(URL, {
      method: "POST",
      headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "moat-list-timer" },
      body: JSON.stringify({ ref: "master" }),
    });
    // Throwing marks the run as failed in Cloudflare's dashboard.
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  },
};
