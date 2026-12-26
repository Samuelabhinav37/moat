# moat-list-timer

A Cloudflare Worker with one job: every hour it starts the "Daily security
lists" workflow, which refreshes and signs Moat's phishing lists. It has no
public address and stores nothing.

1. On GitHub, make a fine-grained token: repository `moat` only, permission
   Actions, read and write.
2. `npx wrangler deploy --config list-timer/wrangler.toml`
3. `npx wrangler secret put GITHUB_TOKEN --config list-timer/wrangler.toml`

When the token expires the hourly starts stop. GitHub's own schedule still runs
now and then, and its run fails, with an email, once the lists are 8 hours old.
