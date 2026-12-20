// Phase 1 page guards (docs/research/2026-12-18-zero-day-phishing.md): what
// counts as a ClickFix command on the clipboard, and what counts as a
// scareware screen once a page goes full screen. Pure, so both worlds share it.

/** Windows Run-dialog / terminal one-liners (Microsoft's ClickFix hunting list). */
const RUN_COMMAND =
  /\b(?:powershell|pwsh|mshta|rundll32|wscript|cscript|msiexec|bitsadmin|certutil|forfiles|conhost)\b|\bcmd(?:\.exe)?\s+\/[ck]\b|\biex\b|invoke-expression|invoke-webrequest|downloadstring|frombase64string|\s-(?:e|ec|enc|encodedcommand)\s+[a-z0-9+/=]{16,}|\s-w(?:indowstyle)?\s+h(?:idden)?\b|\bfinger(?:\.exe)?\s+\S+@|\bnslookup\b|\bnet\s+use\s|\bmsbuild\b|\bregasm\b|\bftp(?:\.exe)?\s+-s:|\bssh(?:\.exe)?\s(?:[^\n]*\s)?(?:-o\s|proxycommand|-R\s)|\bwt(?:\.exe)?\s+(?:-|new-tab|powershell|cmd)|\bexplorer(?:\.exe)?\s+"?(?:\\\\|shell:|search-ms:)/i;
/** macOS / Linux: a download piped into a shell, or the quarantine strip. */
const SHELL_COMMAND = /\bcurl\b[^\n|]*\|\s*(?:ba|z)?sh\b|\bwget\b[^\n|]*\|\s*(?:ba|z)?sh\b|base64\s+(?:-d|--decode)[^\n]*\|\s*(?:ba|z)?sh|\bosascript\b|xattr\s+-c/i;
/** The fake-CAPTCHA comment ClickFix puts after the command, so the Run box shows only it. */
const LURE_TAIL =
  /(?:#|::|rem\s|✅|✔)[^\n]*\b(?:robot|captcha|verif\w*|human|ray id|cloudflare)\b|(?:#|::|rem\s)\s*"?[a-z]:\\[^\n]*\.(?:pdf|docx?|xlsx?|pptx?|txt)\b/i;
/** The page telling someone to run it. Install guides (Homebrew, Chocolatey, rustup) don't say these. */
// Lures write the keys many ways (Win-R, Win + R, Windows key + X, Cmd-Space then Terminal),
// and FileFix has the command pasted into File Explorer's address bar.
const LURE_PAGE =
  /\b(?:win(?:dows)?\s*(?:key\s*)?[-+]\s*[rx]\b|press (?:the )?win(?:dows)?(?: key)? on your keyboard|run dialog|verify you are (?:a )?human|i'?m not a robot|i am not a robot|human verification|verification steps|captcha)\b|(?:cmd|command|⌘)\s*[-+]\s*space\b[\s\S]{0,80}?\bterminal\b|(?:ctrl|cmd|command|⌘)\s*[-+]\s*v\b[^\n]{0,60}\b(?:verif\w*|recovery|fix)\b|\bfile explorer\b[\s\S]{0,120}?\baddress bar\b|\baddress bar\b[\s\S]{0,120}?\bfile explorer\b/i;

/** True for a command a page should never put on someone's clipboard. */
export function isClickFixCommand(text: string, pageText: string): boolean {
  if (text.length < 8 || text.length > 20000) return false;
  if (!RUN_COMMAND.test(text) && !SHELL_COMMAND.test(text)) return false;
  return LURE_TAIL.test(text) || LURE_PAGE.test(pageText);
}

const SCARE_WORDS =
  /\b(?:virus(?:es)?|infected|infection|hacked|trojan|spyware|malware|pornographic|security alert|windows defender|microsoft support|apple support|technical support|tech support|your (?:computer|pc|device|mac) (?:is|has been) (?:locked|blocked|disabled)|access (?:to this pc )?(?:has been )?(?:blocked|suspended)|do not (?:close|restart|shut down|turn off)|firewall|license expired|error code)\b/gi;
const PHONE = /(?:call|toll[- ]?free|helpline|support)[^\n]{0,40}?\+?\d[\d\s().-]{8,}\d|\+?1?[\s.-]?\(?8[0-9]{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}/i;

/** True for a full-screen page that reads like a fake virus / tech-support alert. */
export function isScarewareText(text: string): boolean {
  const sample = text.slice(0, 8000);
  if (!PHONE.test(sample)) return false;
  return new Set((sample.match(SCARE_WORDS) ?? []).map((w) => w.toLowerCase())).size >= 2;
}

/** The main-world paste guard tells the isolated world on this event. */
export const PASTE_GUARD_EVENT = "moat-paste-guard";
