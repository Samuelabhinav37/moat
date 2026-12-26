# Changelog

All notable changes to this project are documented here. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added
- **Private.** Switch it on in the Moat window for the site you're on. About 30 seconds after you close its last tab, Moat signs you out there and deletes what the site saved and the pages you visited. It lasts one visit, and Moat keeps no list of private sites.
- **Dark mode.** Off, On or Auto for every website. Auto is dark from sunset to sunrise, worked out from your time zone, without asking where you are. Sites that are already dark stay as they are.
- **Fake company sign-ins are blocked.** On free hosting, a page that poses as a known company and asks for a password, card or wallet phrase can't be used. If Moat is wrong, open Moat and press Allow here.
- **Your important passwords are guarded.** After you sign in to your email, bank, PayPal, Apple or Microsoft account, Moat blocks a lesser-known site when you type that password there. This works for typed, pasted and filled-in passwords. The password is never saved and nothing leaves your computer.
- **Fake Meta help pages are blocked.** Copies of the Meta Business Help Centre can't be used on sites that aren't Meta's.
- **Copycat addresses get a warning.** Roblox, Steam, Facebook and Instagram names on another ending, such as roblox.com.pt, and names written in odd letters.

### Changed
- **Clearer warning cards.** Kai is bigger, the title is easier to read, and there is one main button.
- **Fewer wrong warnings.** Moat no longer asks "Is this really Google?" on school pages, blogs and guides that only write about a company, or on a company's own GitHub pages.

## 0.11.411

### Changed
- **New phishing sites are blocked sooner.** Moat now checks for new scam and phishing sites every hour instead of every 6, and downloads only what changed, so it uses less data than before.

### Fixed
- **Instagram scrolls again with Moat on.** After a hidden ad, the feed could throw you back to the same posts over and over. A hidden ad now leaves a small gap, which Instagram handles.

## 0.11.410

### Changed
- **Pause on this site.** The main button pauses Moat on the whole site, www. and every other part of it, for an hour and reloads the page. Moat comes back on by itself, or pick 1 day or Always.
- **Dangerous-site lists come first.** When Chrome runs out of room for filter lists, Moat keeps the scam, malware and phishing lists ahead of the ad lists, unless the daily security lists already cover them. The Moat window names any list that's off.
- **One protection level instead of 12 switches.** Settings › Protection offers Light, Balanced (the default, what you have today) and Strict, with a line saying what each does. YouTube, Twitch, sponsored posts and search results are under Extras, and every single switch is still under Advanced, with a line saying what it does.
- **"Warn about scam sites" works with every level.** Picking a level leaves it as you set it, and turning it off no longer turns the level into Custom.
- **The privacy page matches what Moat does.** It no longer describes the report form that was removed in 0.11.407, says Catch hidden trackers is part of Strict, and says the lists update every 6 hours, not once a day.
- **A softer icon.** The same lines and circles, on a new black background that Moat now shares with Cluster.

### Fixed
- **Sites that add tracking tags to their own address open.** Social Security's sign-in page (ssa.gov/myaccount) ended in "redirected you too many times", because Moat took the tags off and the site put them back. Moat now removes tags when you arrive from another site, and leaves moves within one site alone. Links inside a site, such as Amazon's, keep their tags.
- **New installs get the daily security lists within minutes.** They used to wait 30 minutes to 3 hours, with only the bundled lists until then.
- **Pop-unders close.** A tab a page opens to an ad site is closed and counted as a pop-up, instead of showing Moat's blocked page. A link you clicked, such as a tracked link in an email, keeps its tab and Moat's page with Continue.
- **Fake sign-in pages on ordinary addresses get the warning.** An address that names a brand and a word like login or account, such as paypal-account-restore-login.com, now counts, not only cheap endings and free hosting.
- **Empty ad boxes named for ads disappear.** A box called advertisement, ad-banner or sponsored-content with nothing left in it but its "Advertisement" label is collapsed. Boxes with real content, and the "Sponsored" label on a post, stay, and a box that fills in later comes back.
- **New scam sites reach Moat sooner.** The scam lists are now set to refresh every 2 hours instead of every 6.
- **Moat remembers less.** It no longer logs which sites you paused or reloaded, or what was blocked there, and clears what it had. Only pop-ups you closed right away are kept, for 14 days on your device.
- **Leftovers removed.** The code behind Hide an item and Fix this site is gone. Things you already hid and sites you already fixed stay as they are, and Settings still lists them.
- **A pause covers everything on the page.** Pop-ups from a frame inside a paused site, such as a payment box, open again (Firefox too), and Home shows the site as off for each of its addresses.
- **Pause and Always block work on every address Moat accepts.** That includes IP addresses, one-word addresses on your own network (pause only) and sites with non-Latin endings.
- **Moat's blocked page shows at once,** instead of after two seconds of Chrome's own error.
- **Strict says what it does while Chrome asks for permission,** and a level you pick meanwhile isn't overwritten when the prompt closes.
- **The Moat window marks 1 hour or 1 day** when it opens again on a paused site, and names exactly what's paused (www.example.com when only that address is).
- **Clearer German, French and Spanish text** for the new pause, level and switch lines. A paused site says "Paused until 4:20 PM" in those languages instead of a phrase that didn't read well, and the search-results line no longer names a button by a word it doesn't show.

## 0.11.409

### Fixed
- **The Instagram feed no longer goes blank.** When Moat hid a sponsored post, Instagram lost track of which posts to draw, and the feed turned empty after a few more. Hidden posts now shrink to one pixel instead, which Instagram handles.
- **X's feed loads again.** To take ads out of the feed, Moat replaces X's reply with a cleaned copy, and that copy was missing its headers. X then showed "Something went wrong. Try reloading." The same fix covers every site where Moat cleans a reply this way, such as Facebook, ESPN, CNN and Pinterest.
- **weather.com and Home Depot stop retrying blocked trackers.** They re-sent the same blocked request dozens of times a page. Moat now gives an empty reply, and nothing reaches the tracker.
- **The first update keeps your choices.** Moat's first update after a new install used to turn "Hide sponsored posts" and every filter list back on, and "Block cross-site cookies" off, whatever you had picked. This also covers copies already installed on an older version.
- The German Undo button reads "Rückgängig" again.
- The website FAQ says Moat isn't on Firefox yet.

## 0.11.408

### Changed
- **Kai is lighter on the CPU.** Kai now glances at the butterfly once instead of following it twice a second, its scene holds still after 6 seconds without input instead of 20, and its face only redraws the parts that moved. With Kai on screen, a page now uses about 4% of one CPU core for the first 10 seconds instead of about 10%. At rest it uses 0.5 to 0.6% instead of up to 2.2%. With reduced motion turned on, Kai stays still as before.

## 0.11.407

### Changed
- **Kai is Moat's face on warnings.** The blocked site page and the page warnings (fake sign-in, harmful paste, fake alert) share one card over a blurred page, with a worried Kai peeking over the top. No Moat logo, one line each. The reason for a warning is still read out to screen readers.
- **The blocked site page says one thing.** The title and the button. The address, the list name, Details and the help links are gone. Open anyway is still there for pages that are not dangerous.
- **The Moat window is simpler.** Turn off is a filled pill. When Moat is off on a site, Reload page and Turn on sit side by side. Fix this site, Hide an item and Report are gone.
- **Kai has its own page in Settings.** Look > Kai opens it, and Done goes back to Settings. The name field and Mood are gone, and every Kai is quiet.
- **A shorter set-up told by Kai.** Six steps with no progress bar: hello, look, stand, pin, watch, done. Kai's headings are in its own voice and sit at one height on every step. Pin me sits on a lighter card. The ad demo is a plain page where Kai marks each ad in red before clearing it. The mood, name and site-breaks steps are gone, and with them the two photos.
- **The goodbye page asks one question.** Why did you remove Moat, with one reason per row. Picking one shows a note box and Send, and Thank you shows only once the answer is sent.
- **Plainer words.** For example "Block cross-site cookies", "Hide IP address", "Warn about scam sites", "Off here" and "Turn on", in all four languages.

### Removed
- 78 text strings nothing shows any more, in every language.

## 0.11.406

### Changed
- **Mood in Settings is a proper switch.** Quiet, Chatty and Cheeky sit in the same pill control as Light, Dark and Auto, instead of words with a half-drawn line under the one you picked.
- **A tidier goodbye page.** Everything is centred, the reasons are pills in two short rows, the note box asks about the reason you picked (like "Which site broke?"), and Get Moat again is a button.

## 0.11.405

### Changed
- **Fake "I'm human" checks, more of them.** Moat now understands the ways these pages actually write their steps, like "Press Win-R", "Press Win on your keyboard", "Win+X then I" and, on a Mac, "Cmd-Space, type Terminal". It also knows newer tricks that paste into File Explorer's address bar or use programs like finger, nslookup and net use. In a replay of 81 documented lures it now recognises 71, up from 4. No normal page in a 459-site test was flagged.

## 0.11.404

### Changed
- **Moat rests when you do.** Moat's background part used to wake up whenever any tab changed its title or icon, which busy news sites do every few seconds, so it never got to sleep. It now listens for that only in the few seconds after a page opens a new tab, which is the only time it needs to. In a test with six news sites open and left alone, it now falls asleep after about 20 seconds instead of staying awake. Pop-unders are still closed, including late ones and ones opened while Moat was asleep.

### Fixed
- **Chrome slowing down and using more memory over time with Moat on.** Each time a page loaded, Moat saved its stats, and Chrome sent the whole saved file (a megabyte or more after a few days of browsing, and the 3.9 MB scam-site list on each live update) to every frame of every open tab. With 8 tabs open, saving once a second took page CPU from 2% to 190% and grew page memory from 0.7 to 2.3 GB. Open pages now get a short message from Moat only when their settings change.

## 0.11.403

### Removed
- **Leftovers from removed features.** The camera, microphone and location permission is gone. The check-in Moat stopped asking for no longer records anything. 878 old text strings nothing showed were deleted, which takes three quarters of the translation files. The privacy policy no longer describes the leaked-password check, settings sync or organization events, all removed earlier.

## 0.11.402

### Removed
- **The Athena integration.** Moat no longer connects to an Athena server, sends security events anywhere, or fetches a signed block list from one. Its managed-settings key, warning page and messages are gone. Managed policy itself stays: IT can still force Moat on, lock filter groups and add blocked domains.

## 0.11.401

### Added
- **Fake "I'm human" checks.** Some pages ask you to prove you're human by pressing Windows + R and pasting, and they've quietly copied a command that installs malware. Moat now empties the clipboard before you can paste it and says "Don't paste that anywhere". Copy buttons on install guides like Homebrew or Bun still work.
- **Fake virus alerts.** When a page goes full screen with a fake virus warning and a number to call, Moat takes it out of full screen, mutes the tab and says "This is a fake alert". Games and videos in full screen aren't touched.

Both are part of "Warn me about scam sites".

## 0.11.400

### Added
- **Fake sign-in pages.** Moat now catches fake sign-in pages that aren't on any list yet. When a page uses a brand's name (PayPal, Microsoft, Telstra and about 90 others) on a site that brand doesn't own, and the site looks thrown together (free hosting, a cheap address, or links that go somewhere else), Moat asks "Is this really PayPal?" over the page. Buttons take you to the real site or close the tab. "It's the real site" lets you through and Moat won't ask again there. On pages from the 2026-12-18 test it caught 34 of 51 live fakes, mostly ones the lists missed, and flagged none of 459 real pages. It's part of "Warn me about scam sites".

## 0.11.399

### Changed
- **Less memory again.** The pop-up guard carried its list of 12,000 pop-up sites the same way, copied into every tab. The list is now built into the guard, which checks the site itself. Sites Moat learned from your closed pop-ups still get the full guard.

## 0.11.398

### Changed
- **Moat uses far less memory.** Moat's site fixes were registered with a list of 89,000 site addresses, and Chrome keeps a copy of that list in every tab, about 27 MB each. Each fix now checks the site itself, the way uBlock Origin Lite does, so a blank tab costs the same as with no extension. The fixes and the sites they run on are unchanged.

## 0.11.396

### Added
- **Moat learns pop-up sites.** When you close a pop-up to another site within 3 seconds, three times on the same site, Moat's pop-up guard starts running there. Streaming and sports sites change address too often for the lists: the guard knew aniwave.to and aniwave.tv but not aniwavetv.live. It comes from the trouble log Moat already keeps on your device, so it stops after 14 days without pop-ups.

### Fixed
- Pop-ups closed seconds apart are each remembered, instead of counting as one.

## 0.11.395

### Fixed
- **Shop pages missing products.** The cookie-notice list blocked each site's consent tool (OneTrust, Osano, Cookiebot, Didomi and others), and many sites wait for it before they show content. On Abercrombie a carousel of about 20 products was missing. Consent tools now load and Moat answers their banner with Reject, or closes it when there's no Reject. 23 of the owner's 56 most-used sites had their consent tool blocked.
- **Banners from Osano and CookieFirst** (Marmot, Rab, School Jobs, The North Face Renewed) are now closed or denied. Consent-O-Matic's rules don't cover them, so Moat has its own (`rules/consent-extra.json`).
- **Checkout and sign-in fraud checks load:** Shape (Target and others), Accertify (REI) and Stripe's fraud check.
- **sentry.io works.** A rule meant for Sentry's tracking scripts blocked every file on `sentry-cdn.com`, including sentry.io's own app.
- **Instagram posts marked "Paid partnership" stay.** They're creators' own posts, not ads. Sponsored posts are still hidden.

## 0.11.394

### Changed
- **Block page in plain words.** A blocked tracking link says "This link tracks you" with Continue, which skips the tracker and opens the page you wanted. A page that only shows ads says so, with its address under it. The list's name moved into Details.

## 0.11.393

### Fixed
- **Sites that only worked with Moat off.** Tracker lists now block requests to other sites only. A site's own requests load: Akamai's bot check on Dell, REI and other shops, Etsy's beacon, Spotify's event service, Instagram's logging. Those blocks made shops refuse to open and apps half-work until Moat was paused. Trackers from other companies stay blocked, and ad lists are unchanged.

## 0.11.392

### Removed
- **Exceptions page.** Its sites now sit in Settings under Changed sites: each site once, with one short note (Paused, Always blocked, 1 thing hidden) and a switch that puts it back to Moat's usual, with Undo. Old links (#exceptions, #paused, #hidden, #rules) open Settings.
- **Report page.** Reporting a problem lives in the popup only. The block page, Diagnostics and Settings no longer link to a separate report page. The block page's help link opens Moat's support page.
- **Old dashboard leftovers.** The hidden Help drawer, "How it works" drawer, tab and jump-chip code, and about 2,400 lines of CSS no screen used. Every page looks the same as before.

## 0.11.391

### Changed
- **Set-up: See the difference.** The "Watch this" stop and its made-up news page are replaced by a small browser with two clean made-up sites in tabs, a news page and a video page. Each opens with its ads, then a blue line sweeps down and each ad folds away as it passes, leaving the same page clean. Kai talks through it: curious at the ads, focused while it clears them, happy after. Click a tab to watch it again.

## 0.11.390

### Changed
- **Kai stays awake on browser pages.** On a new tab or a settings page, the popup's Kai used to fall asleep with its eyes shut. It now looks around with its eyes open while it says Moat works on websites.

## 0.11.389

### Fixed
- **YouTube black screen.** Videos could stay black for 5 to 25 seconds or more, mostly ones opened from inside YouTube. YouTube now holds a video back when Moat takes out the ad slot it planned, so Moat leaves that slot in and runs any ad in it muted at 16x speed instead of jumping to its end. Videos start in about a second again.

## 0.11.388

### Added
- **Twitch ads.** A new switch in Settings, on by default. Moat takes the ads out of Twitch streams, so no video ad plays. During a break with nothing but ads, the stream waits until it's back instead.

## 0.11.387

### Changed
- **Hide low-quality search results has a real list now.** About 900 copycat, AI-written and ad-farm sites, up from 11 dead ones. It updates every day with Moat's other lists. Very popular sites are never on it.

## 0.11.386

### Removed
- **Camera, microphone and location blocking, the leaked-password check, sync and the two Firefox-only privacy switches.** Their switches left with All settings, so the code behind them is gone too. On update Moat hands back anything they set in your browser and forgets their saved values.

## 0.11.385

### Removed
- **The "All settings" page.** Settings is one short page now. Gone from it: levels, lists, Check for filter fixes, What Moat connects to, the keyboard shortcut row, the documents list, backup, restore, sync and import from another blocker. The shortcut still works from your browser's shortcuts page.

### Changed
- **About Moat** at the end of Help opens Version, Privacy policy, Source code and Licenses.
- If your browser's rule limit switched some lists off, Settings says so above Protection.

## 0.11.384

### Changed
- **Every switch is in Settings > Protection now.** YouTube ads and Hide sponsored posts sit under Block ads, with the YouTube and Instagram logos before them. Hide low-quality search results, Block all cross-site cookies, Catch hidden trackers, Stop sites recognizing your device and Keep your IP address private follow below.

## 0.11.383

### Fixed
- **Video calls work with "Keep your IP address private" on.** It used to switch off every direct WebRTC connection, so calls couldn't connect. It now uses only your normal connection, the way uBlock Origin does, so a VPN still hides your real address.
- **Hide low-quality search results works on Bing again.** Bing sometimes shows a site's name ("wikiHow") where Moat looked for its address, so those results were never hidden.

## 0.11.382

### Changed
- **One link under Turn off.** The popup shows "Something not right?" and nothing else under Turn off. It opens a small screen with two rows: Hide something on this page, and Report a problem. Back returns to the popup.

## 0.11.381

### Changed
- **Hide something, redesigned.** It looks like the pop-up notice now: a small pill at the top says "Click what you want gone", a small toolbar on what you picked has shrink and grow icons and one Hide button, then a pill says "Hidden on site" with one Undo. The box size, the code, Gray out and "Just this time" are gone.
- **Hide something moved up in the popup**, as a quiet link under Turn off.

### Fixed
- **Undo really forgets.** Undo after hiding removes the saved rule too, not only the hiding on the page.
- **The picker acts only on real clicks**, so a page can't press its buttons. A page can no longer ask Moat to gray something out.

## 0.11.380

### Fixed
- **Adding a site only takes real sites.** The Exceptions box, and the background behind it, refuse things like `chrome://settings`, `.com`, `*.google.com` or a name with a space. Old entries like these are dropped when Moat loads.
- **Backup import refuses other files.** A JSON file that isn't a Moat backup now says so, instead of offering an import that changes nothing.
- **Importing rules from another blocker says what happened.** Each count is on its own line, and lines past the 5,000-rule limit are counted instead of dropped without a word. The button waits while it saves and says if saving failed.
- **Quick on/off clicks settle at once.** The popup sends only your last choice, so a burst of clicks no longer takes seconds to catch up.
- **Check for filter fixes says how it went.** "Up to date" or "Couldn't check". Diagnostics' Check again shows that it ran.
- **No sideways scrolling in narrow windows** on Home, Settings and the welcome page.
- **The popup on a browser page no longer says "Protected".**
- **Damaged settings can't break Moat.** A setting saved with the wrong kind of value goes back to its default.

### Changed
- uBlock Origin's anti-BlockAdBlock fix now runs on the sites that list it, through AdGuard's matching fix.

## 0.11.379

### Fixed
- **Faster pages on sites with Ad Shield.** About 600 sites (allrecipes, simplyrecipes, The Verge, TechRadar and others) noticed Moat and loaded a heavy backup ad script that rebuilt the page. Moat now runs AdGuard's fix for this, so the backup never loads. Nothing that was blocked before is let through.

## 0.11.378

### Added
- **Pop-up blocked notice.** When Moat stops a window you opened with a click, a small pill at the top of the page says "Pop-up blocked" with one Allow button. Allow opens the window and lets the site open pop-ups from now on. It fades after a few seconds, shows once per page, and never shows for pop-ups nobody clicked.

### Fixed
- **Sign-in windows from embedded buttons.** "Continue with" buttons that sit in a frame from a sign-in service now open their window, for any standard sign-in, not only the services on Moat's list.

## 0.11.377

### Added
- **Site fixes from uBlock Origin and AdGuard.** On about 20,000 sites their lists name, Moat now runs the same small page fixes they do: switching off an ad setup or an "ad blocker detected" check that blocking requests can't reach. Each fix loads only on its own sites, and a page loads only the fixes its site uses. They stay off on paused sites and sites Fix this site has worked on. YouTube is left to Moat's own handling.

### Fixed
- **Turning a switch on no longer takes seconds.** Moat now registers its page scripts in one go. One at a time, each took longer than the last.
- **Lighter wake-ups.** Moat skips re-checking its page scripts when nothing changed since the last check, which saved about 125 ms each time Chrome woke it.

## 0.11.376

### Added
- Kai themes (mockup docs/mockups/kai-themes): Kai's stand tints the page background, and the outfit colours switches, solid buttons and Turn off. Night garden is always dark. Plain stand and no outfit look as before. Cached so there is no flash on open.

## 0.11.375

### Changed
- Report a problem page matches the popup Report (mockup A): square choices that turn black when picked, Site and Anything else as white boxes with a small label inside, What will be sent as a quiet row, regular-weight Moat wordmark.

## 0.11.374

### Changed
- Diagnostics gives one plain answer, like Home: "Moat is working on <site>", Checked just now with Check again, then On this page in plain sentences ("Blocked 14 ads and trackers", "Said no to the cookie banner"). Page checks that haven't run show in grey with the careful reason, never as an error.
- Something wrong? has Report a problem (opens the report with the site filled in) and Copy details for a bug report (version and what ran, no page address).
- The rule-match table shows only on unpacked builds, as Rule matches. Old bold labels, pill, stray dash and browser triangle are gone.

## 0.11.373

### Changed
- Licenses page in the Settings look (mockup docs/mockups/old-pages): light title, Moat and Bundled sections, one row per list that opens its source, licence in grey. Old top nav, card, bold and blue links are gone.
- All settings, lower half: Version, What Moat connects to, Keyboard shortcut and Documents are plain sections with rows like the rest of Settings. No icons, dots or cards.
- What Moat connects to: six short rows in plain words (Blocking, New block lists, Leaked password check, Hidden tracker check, Settings sync, Feedback). The intro line is gone. Statistics folded into Blocking; problem reports and the uninstall page into Feedback; the Check-in row is gone because nothing asks it any more.
- Backup: no bold text, Import from another blocker is a plain row, Save stays readable in dark mode.

## 0.11.372

### Changed
- Settings toast follows the toast mockup A: a black pill at the bottom centre with Undo as an underlined word. No tick, no blue.
- "Saved" toast text is shorter: "Saved, reload pages to see it".

## 0.11.371

### Changed
- Popup Report a problem focuses its title on open, so a mouse click shows no ring on the back arrow.
- Removed popup styles left over from the counts screen, Site settings and the check-in.

## 0.11.370

### Changed
- Popup Report a problem follows mockup A: square-cornered choices, a filled note field, a switch for the page address and one black Send button. "Pause Moat here" and "More options" links are gone.
- Exceptions follows the Gentle Monster mockup: a narrow centred column, small tabs, an underlined search, lined rows with Edit and Remove, full-width add buttons and a white-field add form.

### Added
- Exceptions rows have a Remove button that puts the site back to Moat's usual blocking, with Undo.

## 0.11.369

### Removed
- Popup: the check-in question, Site settings (with Clear site data) and the counts screen. The count stays as plain words. The `browsingData` permission went with Clear site data.

### Changed
- Set-up is back to how it was in 0.11.366.
- All settings: panels start on the same line as Settings' panels; Privacy's labels, rows and footnote share one left edge.

## 0.11.368

### Fixed
- Site icons: when Chrome has no icon for a bare domain (cnn.com), Moat asks for its www. page before falling back to a letter, so CNN and the BBC show their logos.

## 0.11.367

### Changed
- Set-up: the title starts on the same line on every step, so nothing jumps between steps.
- Set-up: one way to pick a look, the word list; the arrows and the pager under Kai are gone.
- Set-up: from the Name step on, the caption under Kai is Kai's name; Done says "Kai is ready to go."
- Kai's butterflies and fireflies are half again as big, so they read as creatures, not dust.

## 0.11.366

### Changed
- All settings is one page with no tabs: Privacy, Annoyances, Lists, About and Backup and sync each have a title on the left and a white panel on the right, like Settings.
- No (i) buttons, no blue tiles or blue switches.
- "Reject cookie banners" and Appearance are gone from All settings; Settings' "Hide cookie pop-ups" and Colours already set them.
- What Moat connects to: who each part reaches sits under its name.
- Old #backup and #about links open All settings at that part.

## 0.11.365

### Changed
- Block and warning pages: Moat's logo in the corner, the message in the middle of the window, one sentence of reason.
- Report page: a narrow centred column, white fields and one full-width Send report button; one-sentence intro.
- Exceptions page: a title like Settings, a white panel and no coloured icon tile.

### Fixed
- Warning page opened without a site no longer shows "this page".

## 0.11.364

### Changed
- Popup: the counts and Site settings open as their own screen with a back arrow, so the popup keeps one height.
- Popup: Report a problem uses plain rows, a filled note field and one black Send button; the two "include" options sit under What will be sent.
- Popup: the check-in is a small note with a close button and three answers.
- Popup: right after turning a site off it shows Reload page and a quiet Turn back on; the 1 hour / 1 day timer shows when you open a site that is off.

### Fixed
- Popup: with Moat off everywhere it says "Moat is off", and Turn back on works again (it was disabled).
- Popup: Kai's first tip no longer runs off the edge, and hides while Moat is off.

## 0.11.363

### Fixed
- With All settings open, the Settings titles (Protection, Turned off, Look, Help) kept their size instead of turning into small underlined labels.

## 0.11.362

### Changed
- Settings, after a Gentle Monster product page: Kai big on the left; on the right its name, each outfit shown on its own, each stand as a small picture, and the mood. The chosen one is named beside its label.
- The rest of Settings: a plain title on the left (Protection, Turned off, Look, Help), the settings in a white panel on the right.

## 0.11.361

### Changed
- A site's or kind's page has no Back button. The Moat logo, the browser's Back or Escape returns to Home.
- A long site name on its page gets smaller until it fits, instead of breaking mid-word.

## 0.11.360

### Removed
- The old Trackers, Sites and Security pages, the side menu, the old settings search, the range switch, the checkup card and the corner Kai assistant. Their old links open Home. Blocking is unchanged.

### Changed
- A kind's page and a site's page sit below the top bar: Back on the left, the kinds centred, nothing overlapping the search.

## 0.11.359

### Added
- Kai floats on a small stand (meadow, bonsai stone, little island, night garden, snow or plain) in the popup, with a slow scene for each: butterflies, falling leaves, a jumping fish, fireflies, snow, a glint.
- Set-up has a Pick my stand step. Settings has a Kai section for outfit, stand, mood and name.

### Changed
- Settings order: Kai, Look, Blocking, allowed sites, then Help and All settings. No floating Kai on Settings.
- Kai's picks in Settings are plain words, the same as set-up.
- Home: more space between the week chart and the totals.
- Kai only closes its eyes to sleep when Moat is off. It no longer dozes after a minute of quiet.
- Kai and its scenes use far less CPU: calm mode, and the scene runs as browser animations with no script per frame (popup idle work down from about 270 to about 110 ms a second).

## 0.11.358

### Fixed
- Site and kind pages sit in the middle of the window instead of at the top.
- Their Back button was hidden under the top bar (a faint blur next to the logo) and could not be clicked.

## 0.11.357

### Fixed
- Home: the headline and Kai sit in the middle of the window instead of high on it.

## 0.11.356

### Changed
- One way out: when a site breaks, Kai's Turn off here is the only choice in the popup. Fix this site and the
  Allow it here guess are gone. Sites fixed before keep their fix, with Undo in the popup and under Exceptions.

## 0.11.355

### Changed
- Dangerous sites: known phishing, malware and scam sites can no longer be opened from Moat's block page
  (Report a mistake stays for false alarms). A stop Moat can't trace to a list keeps its careful way through.
- Phishing list adds Phishing Army (every 4 hours, from PhishTank, OpenPhish, CERT.PL, Phishunt, urlscan.io and others).
  Checked against that day's real phishing links (10 Dec 2026): OpenPhish 1% -> 97% caught, Phishunt 3% -> ~99%.
- The daily security lists refresh every 6 hours, in the extension and in the publishing job.

### Fixed
- The security lists had not published since 18 Nov 2026: normal churn (old phishing sites removed) counted
  against the unattended limit every day. Only additions count now, and a list shrinking by half still waits
  for review.

## 0.11.354

### Changed
- One level: every list is on for everyone, including cookie notices, annoyances, social widgets and whole ad and
  tracker pages. The Light / Balanced / Strict cards are gone from Settings; single lists can still be turned off
  under All settings. Existing installs move over once.
- 0.11.353 was skipped: Chrome already blocks pop-ups opened without a click on every site.

## 0.11.352

### Changed
- Strict lists: 393 filter-list exceptions that let real ad servers load on named sites are gone. Where an
  exception opened Google's ad loader, and on every site for Google's two ad loaders, Moat now answers with its
  empty stand-in, so pages that check for them keep working and still no ad loads.
- Known effect: The Sun shows a dismissable "We see you're using an ad blocker" notice.

## 0.11.351

### Changed
- Trackers are blocked on their own company's sites too. The same-company exemption (2,418 tracker hosts
  allowed on 250 companies' sites) is gone.

## 0.11.350

### Changed
- Hide sponsored posts is on for everyone (it was opt-in), and now also covers Facebook, X and Reddit besides
  Instagram, LinkedIn and YouTube. Reddit's promoted posts checked live: 4 shown without Moat, 0 with it.

## 0.11.349

### Added
- YouTube ads: Moat removes the ads from YouTube's player data, so in-stream ads don't play (checked live on 8 videos,
  opened directly and by clicking). If one still gets through, Moat mutes it, runs it to the end and presses Skip.
  The setting is now called Block YouTube ads.

### Fixed
- The YouTube ad check stopped looking for the player 15 seconds after the page loaded, so videos opened from
  the home page later weren't covered.

## 0.11.348

### Fixed
- Popup: the "Allow it here" and "Undo" notes, the site details list and the By company link use
  the new look (centred quiet text, outlined buttons, no coloured dots).

## 0.11.347

### Fixed
- Welcome page: the words stay in place between steps; a 7-step progress line; Kai's speech bubble
  sits close with a tail; the keyboard focus ring hugs each choice; short windows and phones fit
  without sideways scrolling; Pin me has one frame instead of two.

## 0.11.346

### Changed
- Welcome page: the Kai designer steps (hello, look, mood, name) are back to their earlier size;
  Pin me and the steps after it keep the larger style.

## 0.11.345

### Changed
- Welcome page: bigger type, buttons and Kai; the tour pictures shown about 1.4x larger with Kai
  beside them. Pin me shows Chrome's toolbar and menu with its real icons. Watch this has a clear
  With ads / With Moat switch. If a site breaks now looks like the real popup. Skip and Dice are pills.

## 0.11.344

### Changed
- The welcome page is now Kai's: pick its look (12 costumes), mood and name, then a three-stop
  tour (pin Moat, watch ads fold away on a made-up news site, turn Moat off on a broken site).
  The look and mood follow Kai into the popup and Home. The two setup questions are gone from
  first run; they were already hidden.

## 0.11.343

### Changed
- Diagnostics, the blocked page and the policy warning page in the new look: light titles, black
  pills, no shield or monospace box.

## 0.11.342

### Changed
- **All settings and Report a problem in the new look.** No boxed cards or coloured icon tiles, black
  switches and pills, light titles, underlined tabs.
- Home is exactly two screens: scrolling stops when the second one is in place.

## 0.11.341

### Added
- **Search a site** in Home's top bar (or press /): pick a hit to open that site's page.

### Changed
- A clear Back button on site and kind pages, and the browser's Back and Escape work too. Opened
  from Settings, Back returns to Settings.
- The logo and the gear sit in the corners of the top bar.

## 0.11.340

### Changed
- A quieter close button and tighter spacing on site and kind pages; a slimmer red cross on Kai when
  Moat is off on a site.

## 0.11.339

### Changed
- **The popup's other moments match the new look.** On a browser page Kai rests and says "Open a
  website". After an update, one quiet line at the bottom. The first time, Kai gives its one tip in a
  speech bubble. Camera and location requests, the check-in and "Some blocking is off" drop their grey
  boxes, and "Something not right?" is plain rows.

## 0.11.338

### Added
- **Site and kind pages.** Click a site anywhere on Home to see its own page: its logo and name, its
  count, a chart and a "Block ads on" switch. "Open Ads" (or Trackers, Pop-ups, Scam sites) opens
  that kind with tabs to move between them.

### Changed
- **Ads allowed on these sites** shows each site's logo with a switch to block ads there again, in one
  short list that scrolls, and opens the site's page when you click its name.

## 0.11.337

### Changed
- **Off here, without the grey box.** After you turn Moat off on a site the popup shows Reload page,
  Turn back on, and one quiet line: Back on in 1 hour or 1 day. The "what may have broken it" note
  no longer shows while Moat is off there.

## 0.11.336

### Changed
- **Home in two screens.** The first is the headline and Kai, with Today, This week and This month.
  Scroll once for a chart of the week (Today shows each hour): tap a bar to see the sites behind
  that day, and pick Ads, Trackers, Pop-ups or Scam sites beside it. The top bar is frosted glass.
- Moat now counts blocks per hour for today, and keeps each day's sites by kind, for the chart.

## 0.11.335

### Changed
- **A simpler popup with a livelier Kai.** One sentence says what Moat did on the page ("Blocked 2
  Trackers", "Nothing to block") above one "Turn off" button. Kai floats, follows the pointer and
  pounces when something was blocked. Turned off on a site, Kai's screen shows a red cross instead
  of its eyes. The "this week" line is gone from the popup, and the wordmark reads "Moat" in semibold, as on the website.

## 0.11.334

### Changed
- **The real Kai, smaller.** The popup and Home show the live Kai (it blinks, looks around and
  sleeps while Moat is off) at a smaller size. Text is back in the system font; Marcellus stays for
  the wordmark only. Home drops the lines under the three numbers, and Settings shows four allowed
  sites with "Show all" for the rest.

## 0.11.333

### Changed
- **Welcome, block and warning pages in the new look.** Welcome is Kai, "You're all set" and Done;
  the two setup questions no longer show there. Block pages use black pill buttons, and red only
  when a site is dangerous.

## 0.11.332

### Changed
- **Home and a short Settings screen.** The dashboard opens on Home: ads blocked this week or this
  month beside Kai, then what Moat stopped, a bar per day and the five sites with the most blocked.
  The gear opens Settings: four switches (ads, cookie pop-ups, new tabs, scam sites), the sites where
  ads are allowed with "Block ads again", Light/Dark/Auto and Help. "All settings" shows the full set.

## 0.11.331

### Changed
- **New look, starting with the popup.** Moat now uses a calm grey page, black ink and one light
  font (Hanken Grotesk, with a Marcellus wordmark), bundled in the extension. The popup leads with
  Kai and the count; tap Kai or "Turn off for this site" to turn Moat off here, and Kai closes its
  eyes. Fix this site, Hide something, Report a problem and Site settings sit under "Something not
  right?". Mockup: `docs/mockups/editorial/index.html`.

## 0.11.330

### Changed
- **No blue on the Dashboard.** The picked tile, the chart, the purpose ring, the share bars and
  Show all use greys from the text colour. Red stays for dangerous pages.

## 0.11.329

### Fixed
- **Honest daily numbers on a new install.** The chart's Per day counts only the days since Moat
  first blocked something, not the whole range, and Busiest day shows once a week has been counted.

## 0.11.328

### Changed
- **Smaller Settings stylesheet.** Styles left from the old Overview (Highlights, the stacked week
  chart, the purpose bar and row sub-lines) are removed, about 12 KB.

## 0.11.327

### Changed
- **Calmer Trackers, Sites and Security.** Rows show a name and a number, with no line under it;
  the details are still in the opened row. Purpose on Trackers is the Dashboard's half ring.
  Security cards show a count, not a sentence, and nothing says "this week" now that the range
  can be 7, 14 or 30 days.
- **Icons.** A site the browser has no icon for gets its letter on a plain grey plate, so only
  real logos bring colour into a list.

### Removed
- The "On the tab you last used" card on Trackers. The popup shows the same for the current tab.

## 0.11.326

### Changed
- **Dashboard cards you can act on.** Trackers by purpose is a half ring in shades of one blue.
  Top trackers and Most blocked sites list five each with a share bar, and a site's menu pauses
  Moat there or opens it in Sites. Pages Moat stopped lists the newest dangerous pages. These
  replace the three Highlights cards.

## 0.11.325

### Changed
- **The Dashboard opens with four tiles.** Blocked, Trackers, Pop-ups and Dangerous pages, each with
  the change from the same number of days before when those were counted. Picking a tile shows it
  per day on one chart, with the daily average and the busiest weekday. The arrow opens its page.
  This replaces the week total, the This/Last week switch and the three-colour chart.

## 0.11.324

### Changed
- **Pick 7, 14 or 30 days.** One switch at the top of Dashboard, Trackers, Sites and Security sets
  how far back they look. It starts at 30 days.

## 0.11.323

### Changed
- **Settings has five places, like a dashboard.** The sidebar lists Dashboard, Trackers, Sites,
  Security and Exceptions. Protection, Backup and sync and About are tabs of one Settings page,
  behind the gear next to Help. Old links still open the right tab. Page titles have no subtitle.

## 0.11.322

### Changed
- **Settings can look back 30 days.** Days older than two weeks are kept on your device in a
  slimmer form (totals, top companies and sites, dangerous pages) for 60 days, so Settings can
  compare the last 30 days with the 30 before. Nothing is sent.

## 0.11.320

### Added
- **Moat guesses what broke a page.** After a site gives trouble (a pause, Fix this site, a quick
  reload), Moat's icon names the blocked address most likely behind it, with **Allow it here**. That
  one address then loads on that site only, everything else stays blocked, and a paused site turns
  back on. Settings > Exceptions lists these with Undo.

## 0.11.319

### Added
- **Moat notices when a page wasn't right.** It keeps a log on your device of pauses from its icon,
  Fix this site presses, the keyboard shortcut turning it off, reloads within a minute, Hide something,
  and pop-up tabs closed within 3 seconds, with what Moat had blocked on that page and whether the page
  loaded unusually slowly. Nothing is sent. The next versions use it to guess what broke the page.

## 0.11.318

### Changed
- **Fix this site is easier to see and undo.** At step 3 the popup says "Not blocking"
  instead of "Protected", and Settings > Exceptions lists every fixed site with an Undo link.

## 0.11.317

### Changed
- **Clearer Overview in Settings.** The top trackers and sites now show their share of
  everything blocked this week, like "Google 2,753 46%". The Security card lists only
  dangerous pages, and turns red only when there is one. The red dot beside Security now
  lights up only for a dangerous page, not for an ad page that never loaded. Kai's hello
  no longer covers the page on narrower windows.

### Removed
- **Busiest day** on the Trackers page. It answered a question nobody acts on. Moat no longer
  counts blocks per hour.

## 0.11.316

### Changed
- **The welcome is one screen.** It used to be a five-step tour. Now it says Moat is already
  on and asks two questions you can skip: how much to block, and whether you often get
  "Verify you're human" checks. The question about blocking ads on your router is gone, so
  ad-site blocking stays off until you turn it on in Settings.
- **Moat asks how it's working less often.** The question waits two weeks after install, and
  two weeks after you pause a site, fix a site or send a report.

## 0.11.315

### Changed
- **Installing Moat shows one warning instead of three.** Moat no longer asks to change your
  privacy settings and site permissions when you install it. It asks when you turn on a switch
  that needs one: cookie blocking for the whole browser, keeping your IP address private, or the
  camera, microphone and location guard. If you say no, that switch stays off. A new install no
  longer turns off Chrome's ad topics, ad auctions, ad measurement and link pings until one of
  these switches is turned on.

## 0.11.314

### Added
- **Fix this site.** A new button in Moat's menu fixes a broken site one step at a time and
  reloads the page after each press. First it allows pop-ups there. Then it turns off
  fingerprint protection and cookie-banner clicking there. Then it stops blocking anything on
  the site, except dangerous sites. Only after that does it pause Moat. The rest of the
  protection stays on, so you don't need a full pause. Undo puts everything back.

## 0.11.313

### Fixed
- **Checkouts and site tools load instead of being blocked, without their cookies.**
  Fraud checks (Riskified, Signifyd, Forter, Sift and others) and PayPal now load on every
  site with their cookies removed. Moat used to block them, which broke checkouts. About
  100 more services sites need, like video players, chat widgets, Akamai and Sentry's
  script, load the same way. Their tracking pings stay blocked. This follows the Tracker
  cookies switch: with it off, they stay blocked.

## 0.11.312

### Fixed
- **Fewer bot-check loops.** Moat's pop-up guard now runs only on about 12,000 sites that
  uBlock Origin and AdGuard list for pop-ups. Everywhere else it runs only inside ad frames
  from other sites, which the page can't look into, so a bot check sees an unchanged page.
  Moat also stops setting `navigator.globalPrivacyControl` in pages. The Global Privacy
  Control signal is still sent with every request.

## 0.11.311

### Fixed
- **Fewer wrong pop-up blocks.** A new tab or window you click for now opens, like it does
  without Moat. Moat used to allow two per 20 seconds and one per click, and only from
  things shaped like buttons, which broke real sites. It still blocks pop-ups to known ad
  sites, ads in frames that open a third site, and invisible page-wide click catchers.

## 0.11.310

### Fixed
- **A site's own trackers stay blocked on that site.** 0.11.309 let some through on the
  company's own pages, like smetrics.costco.com on costco.com. The exemption now covers
  only a company's trackers called from its other sites.

## 0.11.309

### Changed
- **Fewer broken sign-ins and players on big companies' own sites.** A company's trackers
  are no longer blocked on that company's own sites, like Microsoft's on msn.com or
  TikTok's on tiktok.com. The company already sees that visit, so blocking it protected
  nothing. They stay blocked on every other site. Ad servers stay blocked everywhere, and
  so do trackers a list blocks on one page of a site. DuckDuckGo works the same way.

## 0.11.308

### Added
- **Moat warns before new sites dressed up as a brand.** Each day Moat downloads a list of
  sites registered in the last week whose names copy a bank, shop or sign-in page, like
  "paypal-login-help.com" or "rnicrosoft.com". Opening one shows a warning that names the
  brand it imitates, with Go back first and Open anyway beside it. It only warns, since a new
  site isn't proven bad. It's part of the Phishing list, so it stops when you turn that off,
  and pausing a site or adding it to Never block lets it through. Chrome only for now.

## 0.11.307

### Added
- **Sites many people report get fixed for everyone within a day.** When 3 different people
  report the same site and problem within a week, the report gets flagged with a suggested
  fix. Once a person approves it, every copy of Moat backs off on that site, for example by
  leaving a bank's device check alone. Your own choices for a site still win, and the
  dangerous-site lists still block. Nobody's IP address is stored: the report service keeps a
  scrambled form for a week to tell different people apart, then deletes it.

## 0.11.306

### Added
- **New ad sites are blocked within a day.** Each day Moat downloads the ad and tracker
  sites added to the oisd list since its last release and blocks them the same way it blocks
  the rest of that list. Before, new ones waited for the next release. The list is signed and
  checked like the daily security lists, it only adds blocks, and it stops when you turn oisd
  off. Pausing a site still unblocks everything on it.

## 0.11.305

### Changed
- **Setup asks three quick questions.** The tour's last step asks what you want most (sets
  Light, Balanced or Strict), whether you often get "Verify you're human" checks (Yes keeps
  the device disguise off, since it can trip them), and whether your router already blocks
  ads (No turns on "Ad and tracker sites"). Each answer saves at once and you can skip any.
  If your router doesn't block ads, Moat also shows how to turn on secure DNS in Chrome with
  a blocking provider.

## 0.11.304

### Added
- **Block ad sites like a router (off unless you turn it on).** A new list, "Ad and tracker
  sites" under Settings › Filter lists, also stops ad and tracker hosts when they open as a
  page, such as a pop-under or an ad's landing page. You get Moat's block page with "Open
  anyway". Email and link-shortener hosts are left out, so links in your mail still open.
  It's in no level, so turning it on keeps your level.

## 0.11.303

### Fixed
- **Pausing a site really leaves it alone.** Moat's pop-up guard used to load on paused
  sites too and just stay quiet, which bot checks could still notice. Now paused sites,
  this computer's own addresses and bot-check frames never get it, and it's gone entirely
  while Moat is off. If a "verify you are human" check still loops on a site, pausing it now
  fixes it. Pop-up blocking everywhere else works as before.

## 0.11.302

### Fixed
- **"Verify you are human" checks stop looping.** Moat's page guard no longer runs inside
  Cloudflare Turnstile, reCAPTCHA or hCaptcha frames. These checks saw the guard's changes to
  the page as a sign of a bot and kept asking again.

## 0.11.301

### Added
- **Safety check shows Chrome's Safe Browsing.** If it's off, the row says so and opens
  Chrome's security settings. Moat can't turn it on for you. It's Chrome's own check for
  dangerous sites, and Moat's daily lists catch scams too new for it.

## 0.11.300

### Changed
- **Chrome's own switches do more of the work.** While Moat is on, it turns off link pings
  (`<a ping>`) and Chrome's ad interest, ad auction and ad measurement features (Topics,
  Protected Audience, Attribution Reporting). None of these can break a site. Switching Moat
  off hands them back to Chrome.

## 0.11.299

### Changed
- **Kai stays out of the way.** On wide windows, pages keep a clear gutter for Kai. On narrow
  ones Kai is smaller and steps aside while you scroll, then comes back once you stop, so
  nothing under its corner is ever out of reach. It stays put while its chat or bubble is open.

## 0.11.298

### Changed
- **The popup, minimal.** It shows the site by name with its icon and Moat's switch, then one
  line, "6 blocked on this page". Press it to see the ads, trackers and pop-ups, and who they
  came from. Below that are the three things you use: Hide something, Report a problem and
  Site settings. "4,049 blocked this week" at the bottom opens Overview, and the gear opens
  Settings.

## 0.11.297

### Changed
- **Backup and sync** is a few rows: Save a backup (with when you last did), Restore from a
  file, Sync across devices, and Import from another blocker. The file name line is gone.
- **About** says each connection in one short line, and "Chrome only" is no longer repeated.
  Nothing about what Moat sends has changed. Document links get the same icon tiles.

## 0.11.296

### Changed
- **Security, shorter.** Safety check rows are a tile and a title: green when all is well,
  amber when something needs a look, blue for something to know. Only rows with something to
  do keep a line of text and a button.
- Pages Moat stopped say what kind of page each was ("Fake sign-in page · 2 days ago"), with
  the list's own words on hover. The tip under them is one short line.
- **Sites** shows "Most blocked" with how many sites, and each site by name. The line about
  pausing moved into the switch's tooltip.
- A site with no icon gets the first letter of its name ("M" for Man Utd).

## 0.11.295

### Changed
- **Trackers, simpler.** The two number cards are gone. The week's total sits on the list it
  adds up ("Top trackers · 2,011 blocked"), and each company says where it was seen ("On
  Fandom and LinkedIn") instead of "On 2 of your 7 sites". Google, Meta, TikTok and X show
  their logos.
- **Purpose** is one bar split by what the trackers were for, the way iPhone Storage shows
  space, with a short line for each kind ("Pick the ads you see").
- **Busiest day** says it in one line: "Friday, mostly between 6 PM and 10 PM."

## 0.11.294

### Changed
- **Protection reads like iOS Settings.** Each row is an icon, a short title and a switch. What
  a setting does is in its (i) picture and its tooltip, not under every row. A warning shows
  only while its setting is on, when it can matter.
- Level cards say one line each: Light blocks ads with the fewest broken sites, Balanced also
  blocks trackers, Strict also hides cookie banners.
- The intros under Level, Privacy and Annoyances are gone. Passwords get one footer line.

## 0.11.293

### Changed
- **Exceptions is one list of sites.** Each site where Moat acts differently shows once, with
  its icon and name and one menu for what Moat does there: Protected, Paused, Always block or
  Never block. Change it right in the row, with Undo. Choosing Paused asks for how long.
- Parts of a page you hid show on the site's row ("2 things hidden · Show again"), and so do
  settings changed from Moat's icon ("1 setting changed here · Reset").
- Search the list, or show only Paused, Hidden, Blocked or Allowed sites. Add a site with
  Add a site, and start hiding something with Hide something on a page.
- The Paused, Hidden, Allow and block and Per site tabs are gone. Old links to them open the
  list with the matching filter.

## 0.11.292

### Changed
- **Overview, clearer.** The status card says "Moat is protecting you", and the level next to
  it is a menu: press Balanced to pick Light, Balanced or Strict, each with one line on what it
  adds. The week reads "4,046 blocked" with one comparison under it ("85% more than the week
  before"), and the week picker sits on top of the chart. The sentence under the title is gone.
- **Highlights.** Three short cards replace the three lists: who tracked you the most, which
  site had the most blocked, and how many dangerous pages were stopped, each with its top three.
- **Sites by name.** Lists say "Spotify" and "Fandom" instead of open.spotify.com and
  jack-reacher.fandom.com. The full address is in the tooltip and in a site's details.
- **Icons, polished.** Settings and the sidebar use one blue tile style, and red only for
  danger. Site icons sit on a rounded plate tinted with the site's own colour. Google, Meta,
  TikTok and X show their own logos. A page Moat stopped shows what kind of danger it was
  (a fake sign-in page, a fake shop, malware) instead of a letter.
- Kai keeps clear of the page: pages leave room for it in the corner, and menus open above it.

## 0.11.291

### Changed
- **Kai has more character.** Kai now has a voice: short, honest and a little playful, and
  openly a robot. It says hello at most once a day, "Welcome back." on a later day, and
  nothing when you come back the same day.
- Kai reacts to what you do. It looks worried while Moat is off and breathes out with
  "Back on guard." when it's back on. It looks away when you pause a site, gets a little proud
  when the week passes 1,000 blocked, and nods when you change a setting.
- "Show me" now has Kai look at the spot first, then the outline appears.
- Reopening the chat within 10 minutes keeps the conversation.

## 0.11.290

### Changed
- **Kai's bubble only shows when it helps.** Kai says hello once per visit, then "Ask Kai",
  then the bubble folds away and Kai waits in the corner. It comes back when you look stuck:
  clicking the same spot again and again, clicking something that does nothing, going back
  and forth between two screens, flipping the same switch, or searching around without
  clicking. At most once per screen, a minute apart and three times a visit, never while you
  type, and Kai stays quiet once you've passed it by twice.

### Fixed
- Kai no longer jumps sideways when it says hello. The bubble now grows up and to the left
  from Kai's head, and Kai stays exactly where it is.

## 0.11.289

### Changed
- **Kai, redesigned.** Kai now faces you, with a live face: it blinks, looks at your pointer,
  smiles, thinks and talks. In Settings it stays in the corner at the same size, with "Ask Kai"
  above it, and opens a chat of plain questions. Kai answers, then "Show me" opens the right
  screen and outlines the control. A new question answers whether Moat collects your data.
  Kai draws nothing while it is still, so Settings stays as smooth as before.
- Kai also speaks the "How it works" pictures and welcomes you on the first-run tour.

## 0.11.288

### Changed
- **Moat is on the Chrome Web Store.** The check-in's "Rate Moat in the store" link now opens its
  reviews there, and every "Add to Chrome" button on the website opens the listing.

## 0.11.287

### Added
- **Moat asks how it's going, rarely.** After ten days, on a site, the popup asks once "How is
  Moat working for you?" with three answers and an optional note. It asks at most three times a
  year, at least two weeks apart, never in the days after something went wrong, and never again
  after "Don't ask again". Nothing is sent unless you answer. The answer carries no site.
- **A short question after removing Moat.** The browser opens samuelabhinav.com/moat/goodbye/,
  which asks why, with one optional answer. Its address carries only the version.

## 0.11.286

### Changed
- **Report a problem without leaving the popup.** "Report a problem…" now opens a short form in
  the popup itself: pick what's wrong, add a note if you like, and press Send. No new tab. "More
  options" still opens the full report page for copying a report or opening it on GitHub.
- **Reports name the sites Moat blocked on that page.** Up to 30 host names (never full
  addresses), shown in "What will be sent" before you send. Untick the box to leave them out.
  They're what makes a report fixable. The privacy policy says so.

## 0.11.285

### Changed
- **Settings icons move a little.** Point at a page in the Settings sidebar and its icon moves once:
  the sliders slide, the hand waves, the box lid lifts, the radar sweeps, the globe turns and a tick
  draws in the shield. Nothing moves when your system asks for reduced motion.

## 0.11.284

### Changed
- **Moat's website moved to samuelabhinav.com/moat.** Moat's links now open the new site: the
  update notice opens What's New at the new version, and Settings opens the Privacy policy and
  Support there. The old address forwards to the new one. The privacy policy and changelog are no
  longer copied inside the extension; the licenses still are.

### Fixed
- **"Moat updated" shows again after an update.** Moat marked each new version as already seen the
  moment it installed, so the notice never appeared.

## 0.11.283

### Changed
- **Lighter on every page.** The cookie-banner rules (about 140 KB) now load only on pages that show
  a banner they know, instead of on every page. Moat's list of ad networks is built in rather than
  fetched each time. Usage stats are saved once per page instead of several times.
- **A smaller download.** Moat no longer ships a 3.7 MB copy of its tracker and ad lists. The
  optional CNAME uncloaking reads the lists themselves when you turn it on.
- **Paused sites skip the cookie-banner check entirely.**

## 0.11.282

### Fixed
- **Sign-in pop-ups just work.** Signing in to OpenAI, Claude, Notion, Spotify and apps built on
  WorkOS, Clerk, Firebase, Supabase, Stytch or Descope no longer gets stopped by the pop-up
  firewall. Any standard sign-in request is recognised, a second sign-in window after an error
  opens, and sign-ins no longer use up a page's pop-up allowance.
- **Payment and bank windows open.** Plaid's "connect your bank", card checks (3-D Secure), PayPal,
  Klarna, Adyen and Braintree can open the windows they need, even from inside a checkout frame.
- **A site can open its own pages** in a new window without using up the allowance.

Pop-up ads are blocked as before, including ones disguised as a sign-in.

## 0.11.281

### Fixed
- **Sites stop retrying what Moat blocks.** DoorDash, LinkedIn, Notion, weather.com and ChatGPT
  kept re-sending their own blocked telemetry, dozens of times a page. Moat now answers those
  requests with an empty reply on those sites, so they stop asking. Nothing reaches the trackers.

## 0.11.280

### Fixed
- **Counts are honest.** Moat counts each blocked address once per page. A page that keeps retrying
  a blocked request used to add one each time, which made ChatGPT show over a thousand blocks a day.
  The badge, popup and weekly totals now agree.
- **Single-page apps count each page.** Moving to a new page in an app like ChatGPT, Gmail or
  YouTube starts the count again, the way loading a new page does.
- **A site's own analytics is called analytics.** Blocked requests to the site you're on are shown
  as its analytics, not as "utilities".

### Changed
- **The badge is painted only for the tab you're looking at,** and updates when you switch tabs.

## 0.11.279

### Fixed
- **Links in emails open where they lead.** Links from Discord, Amazon SES, Postmark, X and other
  email services go through a click tracker first, and Moat showed its block page instead. Ad and
  tracker lists no longer block a page you open yourself. They still block trackers inside pages.
- **One bad email doesn't block a whole email service.** Phishing lists sometimes named a link
  host that every customer of a service shares, like Postmark's, which blocked every email link
  from it as dangerous. Moat now blocks only the sender's own address and the bad page itself.
  Phishing and scam sites are blocked as before.

### Added
- **Google's link wrapping is skipped.** A link wrapped by Google (in search, Gmail or Docs) goes
  straight to where it leads, so Google doesn't learn about the click. In Gmail and Docs, Moat
  rewrites the links in place. Google's click pings are blocked too. This is part of "Tracking in
  links", and the method comes from Privacy Badger.

## 0.11.278

### Added
- **About 1,900 more trackers blocked.** Moat now also blocks the trackers Privacy Badger's crawler
  saw following people across sites that Moat's lists missed. Of Privacy Badger's 3,098, Moat now
  blocks 3,066, up from 1,223. They're blocked only inside other sites' pages, never on a company's
  own sites. Ones that sites need lose their cookies instead. Video and social embeds, sign-in
  buttons like "Continue with Facebook", and fraud checks at checkout keep working. They're part of
  the Trackers list, so one switch still covers them.

## 0.11.277

### Changed
- **Moat blocks tracker cookies, not every cross-site cookie.** A new list, Tracker cookies, lets
  services that pages need, like video players, load without their tracking cookies. It follows
  Moat's switch and your paused sites like every other list. The list comes from Privacy Badger.
- **"Block all cross-site cookies" is an advanced option and off.** It changes the whole browser,
  even sites you paused, and broke sign-ins. Strict no longer turns it on, and updating turns it
  off once so Chrome goes back to your own setting. It now only applies while Moat is on.

## 0.11.276

### Fixed
- **Signing in from the terminal works with Moat on.** Tools like Claude Code finish signing in on a
  page at localhost. Moat now leaves localhost and 127.0.0.1 alone: nothing blocked, no headers
  changed, no page scripts. Local development servers get the same treatment.
- **Checkout and booking work on sites that break with Global Privacy Control.** Moat no longer
  sends the signal to the few sites where it's known to break things, like Costco and Delta. The
  list comes from Privacy Badger.

## 0.11.275

### Fixed
- **Ads inside video players can't open pop-ups on your click.** An ad running in a player embedded
  from another site could wait for you to press play, then open its own pop-up as if you'd asked
  for it. A frame from another site can now only open windows to its own site or the page you're
  on. Sign-in pop-ups and embeds that open their own service, like YouTube or PayPal, still work.

## 0.11.274

### Fixed
- **A fake "Ad Blocker Premium" pop-up is blocked.** Ad networks were opening a page dressed as
  the Chrome Web Store that pushes an extension. Moat now blocks that page and the tracker behind
  it. This reached installed copies through the daily fixes before this release.
- **Adcash pop-unders can't slip back in on a new domain.** When Moat blocks Adcash's loader, it
  falls back to a fresh random domain and asks there for the pop-up, hiding the request in
  scrambled text. Moat now recognises those requests whatever the domain. This is what opened the
  fake "Ad Blocker Premium" page from a sports streaming site.
- **The block page names pop-up lists.** A page Moat stopped because it's a known pop-up or
  redirect domain now says "Pop-up ads", instead of saying the list wasn't known and treating the
  site as possibly dangerous.

## 0.11.273

### Fixed
- **A changed level stays selected.** Turning on something extra while on Balanced used to leave no
  level selected, which looked like nothing was chosen. Balanced now stays selected, marked
  Customized, with a line saying what changed ("Balanced, plus Block cross-site cookies") and a
  Reset to Balanced button. Going back to a level from a changed one offers Undo.
- **Moat off keeps your level.** With Moat off, your level stays selected and the page says
  nothing is blocked, with a Turn on button. Filter lists says the same.
- **The same level everywhere.** Overview says "Balanced, customized", and the welcome tour and
  Review your protection start on the level your settings came from.

## 0.11.272

### Added
- **Safety check on Security.** One list says whether Moat is on, whether the dangerous-site lists
  are on and up to date, and whether leaked password warnings are on. It also shows sites where
  Moat is paused or never blocks, and any recent restore from a file. Anything that needs a look
  has a button to fix it.
- **Undo a restore.** For two weeks after you restore settings from a file, Backup and Security
  both offer to put your settings back.

### Changed
- **Trackers is easier to read.** Each company shows how many of your sites it was on. Opening it
  gives a short description and the sites it was on, most blocked first. Press a site to see it on
  Sites. "Why they tracked you" gives each purpose its own bar and a plain sentence.
- **"When they were busiest" shows where.** The heat map is now the week's days. Pick a day to see
  when it was busiest and which sites the blocks came from.
- **Sites shows one row per site.** Addresses like docs.google.com and mail.google.com now sit
  under google.com. Opening a site shows its ads, trackers and pop-ups, the tracker companies seen
  there (each opens on Trackers), and each address with its own switch.
- **Pages Moat stopped puts danger first.** Each dangerous page says what it was, like "Phishing:
  fake sign-in pages". Ad pages and your own blocks are folded into one line each.
- **Privacy on Protection** no longer says it's off by default.

## 0.11.271

### Added
- **A warning before a risky backup.** Restoring a settings file now says first if it would turn
  Moat off, stop blocking dangerous sites, let ads through on some sites, or pause Moat anywhere.
  Someone can send you a file "to fix your blocker" that does exactly that, so only apply one you
  made yourself.
- **Kai says hello.** Kai greets you once when Settings opens, and offers help when your pointer
  comes close. Press the bubble to see the questions.

### Changed
- **Choices show at once.** Protection levels and the camera, microphone and location buttons
  change as soon as you press them, before the setting finishes saving. Those buttons now show an
  empty circle when off and a check when on.

### Fixed
- **Overview's empty week reads normally.** "Nothing blocked yet this week" no longer wraps one
  word per line.

## 0.11.270

### Changed
- **Moat's documents look like the rest of Moat.** The privacy policy, changelog, licenses and
  diagnostics pages are calmer and easier to read: a large title with its date, a narrow column
  of larger text, plain headings and thin dividing lines instead of coloured boxes and badges.

## 0.11.269

### Changed
- **Kai answers "where is it?"** Press Kai at the bottom right and pick a question, like "How do I
  pause Moat on a site?". Kai answers in a sentence and takes you there, with the right control
  outlined for a moment. There's only one Kai on screen now, without the circle around it.
- **Clearer sentences.** Overview's summary now says what it means: "Google tried to track you on
  more sites than any other company. Moat blocked the most on news.example." A few lines in the
  welcome tour are plainer too.

## 0.11.268

### Changed
- **Kai is in the corner of Settings, ready to help.** Press Kai at the bottom right for a quick
  line about the screen you're on and a few buttons that do something there: check your setup,
  show how the levels work, hide something on a page, or open the right help topic. If Moat is
  off, Kai offers to turn it back on.
- **Clearer explanations.** Settings that were hard to follow now say what they do for you first,
  in plain words: hiding your IP address, trackers that disguise themselves, leaked-password
  checks, device protection and the rule limit. Moat's writing rules are in docs/VOICE.md.

## 0.11.267

### Fixed
- **Settings no longer stutter.** Overview spent most of a second checking site icons when it
  opened, and scrolling the Protection page did extra work on every movement. Both are fixed, and
  Kai stays still in Settings, which keeps scrolling smooth.

### Changed
- **Settings and the popup look like Moat's website.** Calmer neutral colours, bigger page titles,
  softer cards with more room, and round buttons. Empty lists on Exceptions show Kai explaining
  what goes there, adding a site is a bigger field with a blue button, and About drops the box
  around its boxes.

## 0.11.266

### Changed
- **Kai joins Settings.** Moat's robot sits beside the protection status on Overview, calm when
  Moat is on and worried when it's off or the lists couldn't update. In every "How it works"
  picture, Kai explains the setting in a speech bubble. An empty week shows Kai next to the
  "browse a few sites" note.

## 0.11.265

### Changed
- **The welcome tour looks like Moat's website.** Bigger, calmer type, one glowing stage for each
  step's picture, and round buttons. Kai floats beside the steps, and the two cookies sitting on
  weather.com's ad (Crumb, the tracker, and Blare, the ad) fade away when you switch Moat on.

## 0.11.264

### Changed
- **Meet Kai.** The welcome tour now has Moat's mascot, a small robot that blinks and cheers
  when you switch Moat on. On the first step, two cookies sit on the weather.com ad and crumble
  when you flip to "With Moat".

## 0.11.263

### Fixed
- **The block page names the ad or tracker list every time.** When Moat stopped a whole page,
  like a tracked link in an email, the page sometimes couldn't tell which list stopped it. It then
  showed "One of Moat's lists", hid "Go to" for the link's real destination, and treated the site
  as possibly dangerous. Moat asked Chrome which rule matched, and Chrome answers only 20 times
  every 10 minutes across all of Moat. Moat now carries its own list of the sites each ad and
  tracker list blocks as whole pages, so the answer no longer depends on Chrome.

## 0.11.262

### Fixed
- **Settings look right on a phone-sized window.** In About, the "Check for filter fixes" button
  sat on top of the version line. The box for pausing a site shrank to "example.c" next to its
  menu. On Security, long addresses were cut off, though the end of an address is where a
  lookalike gives itself away. Protection's switches squeezed their descriptions into a narrow
  strip, so the decorative icons now step aside on small screens.
- **Columns line up.** About's list of what Moat connects to now keeps its columns straight from
  row to row, and the Sites table's "Total" sits over its numbers.
- **A count that never changed no longer looks like a solid block.** On Trackers, the small chart
  for a steady number (the same 4 companies every day) now runs level through the middle.
- **The changelog speaks plainly.** Each version's heading is now its first change in words,
  not a developer's note like "Procedural cosmetics".

## 0.11.261

### Fixed
- **Pages no longer jump when Moat hides an ad box by its text.** Some ad boxes can only be
  recognized by what they say, like weather.com's grey "Advertisement" card at the top of the
  page. Moat hid those up to a third of a second after they appeared, so the page had already
  drawn them and everything below jumped up. On weather.com that happened twice per visit, once
  more when the site redrew itself. While a page loads, Moat now checks for them before each new
  frame is drawn. On weather.com the page moves about 30 times less than before, and less than
  without Moat.

## 0.11.260

### Changed
- **The device disguise is described as what it is.** The Strict level said it "stops sites
  recognizing your device" and the explainer said details change "on every visit". It makes your
  device harder to recognize, with a different disguise on each site that stays the same until
  you restart the browser, and it can't reach every corner a page can use, such as workers shared
  between tabs. The text now says that.
- **German and French speak to you one way.** German now always says "du" and French always says
  "vous". Some screens used the other form.

## 0.11.259

### Fixed
- **Ads no longer flash for a moment.** Right after installing, after the browser had been idle,
  or on the first visit to a site, an ad box could show for a few frames before Moat hid it,
  because the part of Moat that hides it was still waking up. The browser now hides the common
  ad boxes by itself from the very first frame. Sites that are paused, or that a filter list
  says need an ad box kept, are left out. Measured on a page with 12,000 elements, it adds no
  time a page takes to draw.

## 0.11.258

### Changed
- **Easier to read and to click.** Small links and buttons that stand on their own (Settings in the
  popup, Change, Refresh, Show all lists and others) are now at least 24 pixels tall. The Camera,
  Microphone and Location buttons say what they do ("Block requests for:") and show a tick when on.
- **Stopped pages show their whole address.** Lists of pages Moat stopped used to cut long addresses
  short, which hid the end, where a lookalike like "paypa1-secure.top" gives itself away.
- **Last week's number is just a number.** "Up from" and "Down from" read like good or bad news, but
  more blocking can simply mean more browsing.
- The organization block page has a main landmark, and the welcome tour's menu pictures no longer
  announce headings.

## 0.11.257

### Changed
- **One permission fewer.** Moat no longer asks for "tabs". It only needed the address of the
  page in a tab, which the access to websites it already has gives it.

## 0.11.256

### Security
- **A page can't file Moat's statistics under another site.** What Moat runs inside a page told
  Moat which site it was on, and Moat believed it. It now uses the browser's own record of the
  site instead, so a compromised page can't fill another site's counts or cached page fixes.

## 0.11.255

### Security
- **Sites can no longer read a Moat ID from blocked requests.** For some blocked ad and tracker
  addresses, Moat answers with a harmless empty file of its own. When a page asked for one of those
  with `fetch()`, the answer showed the file's real address inside Moat. In Firefox that address
  holds an ID made when Moat was installed, the same on every site, so any site could read it and
  recognize your browser again, even after you cleared cookies. In Chrome it showed that Moat was
  installed. Those requests are now simply blocked. Scripts and images still get the empty files,
  which don't show their address. One exception stays, on CNN only: a video player there asks for a
  blocked file hundreds of times a second, so it still gets an empty answer.

## 0.11.254

### Fixed
- **The Web Worker disguise works in Firefox.** In 0.11.253 it never turned on there. Moat checks
  each page's security policy before starting its workers, and in Firefox the page asked before
  Moat had read the policy, so the answer was always no. Moat now waits a moment for the policy of
  that exact page. It also no longer risks using the previous page's policy after you navigate in
  the same tab, which could have broken workers on a strict site.

## 0.11.253

### Security
- **The fingerprint disguise reaches Web Workers.** With it on, a page could still draw on a canvas
  inside a worker and read the real fingerprint there. Moat now starts the page's workers with the
  same disguise first, so a drawing reads the same in the page and in its workers. It also covers
  `OffscreenCanvas` in the page itself, which had no disguise. Workers keep their own address, so
  their relative links, imports and requests work as before.
- **Strict pages keep their workers untouched.** Some sites forbid the kind of worker Moat starts
  them from. Moat reads each page's security policy and leaves those sites' workers alone instead
  of breaking them or setting off the site's violation reports. Shared workers aren't covered:
  restarting one per tab would stop the tabs sharing it.

## 0.11.252

### Security
- **Pop-up tabs can't slip past Moat through frames, hidden links or forms.** A test site got
  pop-under tabs past Moat five ways: opening them from a blank or `srcdoc` frame it made itself,
  clicking a new-tab link it never added to the page or hid in a shadow root, and submitting a form
  to a new tab. All five are now held to the same rule as `window.open`: they need a real click on
  something that looks clickable. Real buttons and links that open a new tab still work, including
  ones whose script clicks a hidden link.
- **The fingerprint disguise covers frames a page makes itself.** With it on, a page could still
  read the real canvas fingerprint from a blank frame it created, and compare it with the disguised
  one. Those frames now get the same disguise as the page. A page can still read it from a Web
  Worker, which Moat can't reach, so the setting now says it makes you harder to recognize rather
  than impossible to.
- **Pages can't tell Moat specifically is installed.** The markers Moat adds to pages used to be
  named "moat", so any site could look for them. Each name is now random for every page load.

## 0.11.251

### Security
- **Moat refuses an older update replayed as new.** Each daily update is signed, but the signature
  proved who made it, not when. Anyone able to serve files at the update address could send an
  older signed update again, and every past one is public, so they could roll the lists back or
  freeze them. Updates now carry a signed number that only goes up, and Moat refuses one lower
  than the last it accepted. If the newest update Moat can get is more than two weeks old,
  Settings › About says updates may have stopped.
- **Every update must be signed.** Chrome versions before 137 can't check the signature, and Moat
  used to accept unsigned updates there. Moat now needs Chrome 137 or newer (Firefox already needed
  140), and an update it can't check is refused.
- **Filter lists can't make pages load outside addresses.** A list's style rule could have included
  a web address, making every Moat user's browser contact it, or used it to leak what's typed into
  a form. Moat now drops any such rule, the way uBlock Origin does. No rule in today's lists did
  this.
- **The leaked-password check pads its answer.** It already sent only the first 5 characters of
  the password's hash. Now the reply is padded to a similar size every time, so someone watching
  the traffic can't guess even that from its length.

## 0.11.250

### Fixed
- **The block page can't stall Moat on a long address.** 0.11.249's check of single-page danger
  entries turned each entry into a regular expression. A few entries have many wildcards, and on
  an address with 50 dots one check took over 2 seconds, growing fast with more. While it ran,
  Moat's popup and settings would freeze. The check now walks the address once per wildcard
  part, so a 20,000-character address takes about 2 milliseconds.

## 0.11.249

### Fixed
- **The block page no longer calls an ordinary link "phishing".** Since 0.11.243 the block page
  has named the danger list from Moat's own copy of it. That copy counted a whole site as
  dangerous when the list blocked just one page on it. One awin1.com address is on the Phishing
  list, so every awin1.com shopping link Moat stopped as a tracker showed the danger page, with
  "Open anyway" hidden under Details. Other hosts with one bad page listed, like github.io,
  mediafire.com and amazonaws.com, did the same. Moat now checks the exact address against
  those single-page entries. A listed page still gets the danger page, and the rest of the site
  gets the ordinary one.

## 0.11.248

### Added
- **"Go to wise.com" when Moat stops a link from an email.** Shops and newsletters wrap their links
  in tracking addresses like click.lenovo.com or awstrack.me, and Moat's tracker lists stop those
  as whole pages. When the real address is inside the link, the block page now offers to go
  straight there, skipping only the tracking step. The site you land on still goes through
  Moat's lists. "Open anyway" and "Go back" stay. This never appears for a dangerous site.

## 0.11.247

### Fixed
- **The danger lists can't block a popular site as a whole.** When Moat builds its phishing,
  malware and scam lists, and each day before it publishes the fresh copies, it now leaves out any
  entry that would block one of the 10,000 most visited sites (from the Tranco ranking) or its
  "www.". Pages on a subdomain, like a fake sign-in page on a free website builder, stay blocked.
  A day whose lists would have blocked more than 5 popular sites waits for a person to check it
  instead of going out. Today this leaves out one entry, ipwho.is, an IP lookup service.

## 0.11.246

### Fixed
- **Popular sites are no longer blocked as scams.** The scam list Moat used,
  jarelllama/Scam-Blocklist, stopped updating in March 2025. It still listed 18 of the 10,000 most
  visited sites, including surveymonkey.com, rei.com and hotmart.com, so Moat showed its danger
  page for them and broke their embedded forms. Moat now uses HaGeZi's "Fake" list instead. It
  covers fake shops, fake streaming sites and subscription traps, is updated several times a
  day, and lists none of the 50,000 most visited sites. The "Scam" switch in Settings is
  unchanged. The daily copy switches over once its first update has been reviewed.

## 0.11.245

### Fixed
- **The Chrome Web Store accepts the package again.** It refused 0.11.244 with "More than one
  manifest found in package", because the index of Moat's filter lists shipped as
  `rules/manifest.json`. It now ships as `rules/rulesets.json`, and the build stops with an
  error if any other file named `manifest.json` ever appears in the package. Nothing changes
  for people using Moat.

## 0.11.244

### Fixed
- **Overview's weekly chart draws each day at its real height.** Each day's coloured parts were
  scaled twice, so every bar fell short of its number: 57 on a 0 to 100 scale drew at about 33,
  and a busy day of 1,704 drew near 1,450. The bars now reach the numbers above them. This had
  been the case since the chart arrived in 0.11.205.

## 0.11.243

### Fixed
- **The block page names a dangerous site's list even after heavy browsing.** It used to ask
  Chrome which rule stopped the page, and Chrome allows only 20 of those questions every
  10 minutes, which ordinary browsing can use up. A phishing site could then be described as
  an ad page, with a plain "Open anyway" button. Moat now checks its own lists first: the danger
  lists (bundled and today's), your block list and your organization's. It only asks Chrome to
  name an ad or tracker list. When even that can't be answered, the page says Moat couldn't tell
  which list it was, and keeps "Open anyway" under Details, as it does for dangerous sites.
- **Clearer structure for screen readers.** Card headings in Settings no longer skip a level.
  The popup has a title, a main region and a top-level heading, and Diagnostics has a main
  region. The privacy page's list of connections is marked up correctly.

## 0.11.242

### Changed
- **The privacy policy covers what 0.11.229 to 0.11.241 keep on your device.** It now lists
  when and from where you paused each site (part of your settings, so it's in backups and in
  sync if you turn sync on), the per-site split of blocks into ads, trackers and pop-ups, the
  list that stopped each whole page, and the block page's one-visit "Open anyway" record.
  All of it stays on your device. Nothing new is sent anywhere.
- The privacy page now points to Settings › Backup and sync, where sync moved to.

## 0.11.241

### Added
- **Review your protection.** A card on Overview opens a short checkup, the way Google's
  Privacy Checkup and Apple's Safety Check work. Three steps: how much to block, two privacy
  extras (cross-site cookies and your IP address), then annoyances. It ends with a list of
  exactly what will change. Nothing is saved until Done, and Undo puts everything back.
- If you've picked your own mix of lists, the checkup offers to keep it.

## 0.11.240

### Changed
- **Report a problem no longer answers for you.** "Does pausing Moat on this site fix it?" used
  to start on "Haven't tried". Now nothing is picked until you pick it, like a GitHub issue form.
  The reference number after sending stays.

### Added
- **The welcome tour ends with a choice: pick your level.** Light, Balanced or Strict, on the
  one you're using (Balanced on a new install). Picking one saves it right away. Skipping
  changes nothing.

## 0.11.239

### Added
- **Search in Help.** A box at the top of the Help panel filters every topic by its title and its
  steps, so "captcha" finds "Can't sign in".
- **Links straight to a Help topic.** options.html#help/danger opens "Real site blocked" over
  the screen you're on. The block page uses it: Details on a dangerous site now links to what
  to do if a real site is blocked.

## 0.11.238

### Added
- **Each site on Sites opens its own panel.** Click a site's name to see this week's blocks
  there by kind (ads, trackers, pop-ups), the tracker companies seen there, and a button to
  report a problem with it. Safari's Privacy Report opens a site the same way.
- Moat now keeps each site's blocks by kind, so the split fills in as you browse. Sites from
  before this version say so instead of guessing.

### Changed
- The Sites column with the switch is now called "Protected", which says what the switch means.
- On phones a long site name shortens, so the switch stays on the card.

## 0.11.237

### Changed
- **Diagnostics answers in a sentence first.** "On example.com, Moat blocked 7 requests. 2 of 3
  page checks ran." The numbers and the raw rule matches now sit under "Details for a bug
  report", the way Firefox's Troubleshooting page puts a summary above the raw data.
- **"Heuristics" are now "Page checks"**, with a plain note on what they are.
- Diagnostics has the same Moat header as the other pages.

## 0.11.236

### Changed
- **Backup and sync has its own place in the sidebar.** It used to sit at the bottom of About,
  where few people looked for it. Bringing settings over from another blocker moves with it.
  Old links to #backup still land there.
- **The document pages speak your language at the top.** When your browser isn't in English,
  the Privacy policy, Changelog and Licenses pages say so and give the short version in your
  language. The full text stays in English, the version that's kept exact.

## 0.11.235

### Changed
- **Icons share one line weight.** Every small icon in Settings and the document pages is now
  drawn at the same stroke width. Checkmarks stay a little bolder.
- **Sites without an icon get a coloured letter.** Instead of one grey letter, each gets one of
  six calm colours picked from its name, so a long list is easier to scan.
- **Grey placeholders while Overview and Trackers load**, in the shape of what's coming, so the
  page doesn't jump. They stay still if you've asked for less motion.
- **The "How it works" pictures follow the light theme.** Their colours were fixed for dark mode.

## 0.11.234

### Changed
- **One set of building blocks for every page.** A new shared stylesheet holds the only copy of
  Moat's switch, its brand header and its card. The popup, Settings, Report a problem,
  Diagnostics, the welcome tour and the document pages all use it.
- **One switch.** It's blue when on and looks the same everywhere. The popup uses a smaller
  size of the same switch. There were three copies before, with two different colours.
- **One header.** Moat's mark and name are the same size and weight on every page. Diagnostics
  gets the header too.
- A new test fails if a page grows its own switch or brand styles again.

## 0.11.233

### Changed
- **Security splits what it stopped by kind.** Dangerous pages come first, then ad pages that
  never loaded, then sites on your own block list or your organization's. Each row names the
  list that stopped it, like "Phishing" or "Pop-up ads". Stops from before Moat recorded the
  list sit under "Earlier, reason not recorded".
- **The cards count dangerous pages and ad pages separately**, instead of one "Pages stopped"
  total that mixed a phishing site with a pop-up ad.
- "Report a mistake" no longer shows for your own block list or your organization's, since
  those aren't Moat's to correct.

## 0.11.232

### Added
- **"Open anyway" on the block page, for one visit.** For ad and tracker lists, and for your
  own block list, it's a plain button next to Go back. For a dangerous site it sits under
  Details, with "not recommended", the way Chrome's Safe Browsing page does it. An
  organization's block has no way through.
- It lets that site's own pages, scripts and images load. Ads and trackers from other sites
  stay blocked. It ends when the tab moves to another site or closes, and with the browser.
  Your lists don't change.

## 0.11.231

### Added
- **Moat's own page when it stops a whole site.** Chrome used to show its grey "blocked by an
  extension" error, which named no list and offered no way back. Now the tab says what
  happened in plain words: "This site may be dangerous. Moat's Phishing list says this is a
  fake sign-in page." "Go back" comes first, the way Chrome's Safe Browsing page does it.
  Details shows the address and the list, with "Report a mistake".
- **Go back really goes back.** It skips Chrome's error entry, so it doesn't land on the
  blocked address again. A tab with nowhere to go back to offers "Close tab".
- **Each stop remembers its list.** Settings will use this to split dangerous pages from
  ad pages.
- Chrome only for now. Firefox keeps its own error page, and so do incognito tabs.

## 0.11.230

### Changed
- **Overview opens with the week in plain words.** "Google tracked you on the most sites.
  jack-reacher.fandom.com had the most blocked." It sits under the title, the way Screen
  Time's weekly report opens.
- **The three number cards are gone.** They repeated the chart with percentages that meant
  little. The chart's legend now carries the totals: Ads 1,982, Trackers 2,011, Pop-ups 53.
- **"Select a day for details" moved under the chart**, where the days are.
- **"2 of 7" now reads "2 of 7 sites".**
- **A calmer sidebar.** Every screen's icon sits on the same plain tile, and only the screen
  you're on turns blue. Security shows a small red dot when a page was stopped since you last
  looked, and only then.

## 0.11.229

### Changed
- **"Always and never" is now "Allow and block".** Those are the words Chrome and Firefox use,
  so they're the words people search for.
- **Settings changed for one site have their own tab, "Per site".** They used to sit under
  Paused, which they aren't. The tab only shows up once you've changed something for a site.

### Added
- **Paused sites say where and when.** "From Moat's icon, 3 days ago" sits under each site
  you paused from now on, so an old pause you forgot about is easy to spot. Exports and
  imports carry it too.

## 0.11.228

### Changed
- **The popup leads with the site.** The site, its switch and its state are now at the top,
  where Firefox and Brave put them, because when a site breaks that switch is what you came
  for. The counts follow.
- **It names who was stopped:** "Amplitude, IBM and 4 others tried to track you here." The
  full list is still under By company.
- **One switch colour.** The popup's switch was green, and every switch in Settings is blue.
  It's blue now. Green stays for the "Protected" dot.
- **Clear site data moved into "Customize for this site".** It signs you out of the site, so
  it no longer sits between the everyday buttons.
- **Pausing stays in the site's card.** The paused message and "Turn back on by itself in"
  now sit inside the card, not in a separate box above it.
- **A link to the week:** "This week: 4,067 blocked ›" opens Overview.
- New text in English, Spanish, French and German.

## 0.11.227

### Changed
- **Protection is shorter.** The full set of filter lists, and the line about the browser's
  rule budget, now start closed under "Show all lists". Most people pick a level and never need
  them. They're one click away, and search still finds every list.
- **Privacy reads top to bottom** in one column. The two side-by-side groups left gaps.
- **A hand-picked mix shows where it stands.** The level card your mix is closest to carries a
  small "Your mix" badge.
- **"Saved" says when it takes effect:** "Saved. Applies to pages you open or reload."
- New text in English, Spanish, French and German.

## 0.11.226

### Changed
- **One list of tracker companies.** Trackers showed the same companies twice: the top 8 by
  how many sites they were on, and again under "All companies" by how much was blocked. Now
  there is one list of every company. Each row says both: "on 2 of 7 sites", "1,335 blocked".
  A search and "Show all" appear once the list is long.
- An opened company has a **Learn more** link to the company's own site, when Moat knows it.
- The companies count says what it means: "on 4 of the 7 sites you visited", instead of a
  percentage change.

### Fixed
- "What they wanted" could show **Other** twice. TrackerDB's "extensions" category had no label
  of its own, so it got a second "Other" row. It now joins the first.
- New text in English, Spanish, French and German.

## 0.11.225

### Added
- **Skip to content.** Settings starts with a link, shown when you press Tab, that jumps past the
  top bar and menu to the page itself.

### Fixed
- Every Moat page now tells the browser which language it's in, so screen readers read it with
  the right voice and pronunciation. The policy pages, which are in English, say so.
- New text in English, Spanish, French and German.

## 0.11.224

### Added
- **The privacy policy, changelog and licenses are pages inside Moat.** Settings › About ›
  Documents used to send you to GitHub, or open NOTICE.md as raw text. Now they open Moat's own
  pages, built from the same files on every release, so they can't drift from them:
  - **Privacy policy:** the short version first (no data collected), then every connection Moat
    can make with what's sent, who receives it and when, what stays on your device, your choices,
    and the full text at the bottom. It names each connection the same way Settings does.
  - **Changelog:** the last 20 versions, with a filter for fixes, additions, changes and security,
    and a search.
  - **Licenses:** Moat's own license and every list and library it ships with.
- The pages follow your Appearance choice, have a menu for each section on phones, and link back
  to Settings and to Diagnostics.

## 0.11.223

### Changed
- **On a phone, the weekly numbers fit in one row.** Overview's three stat cards (ads, trackers,
  pop-ups) used to stack into about 400 pixels of scrolling. Under 600 pixels wide they now sit
  side by side, smaller, with "vs last week" left out. Trackers and Security do the same.

## 0.11.222

### Changed
- **The week chart's colours are easier to tell apart.** Ads, trackers and pop-ups were three
  shades of blue, and pop-ups was nearly invisible on the dark background. They are now blue,
  magenta and amber. The set was checked for people with colour blindness and for contrast
  against both themes. Red and green stay reserved for meaning, such as on and off.
- The chart's grid lines are faint in the light theme too, and a few borders on Protection and
  in Help follow the theme.
- On a phone, Security drops the time column so each row fits with its Report a mistake button.

## 0.11.221

### Changed
- **Empty cards say why they're empty, and what to do.** On a new install, Overview and Sites
  have nothing to show yet. They now say so, and offer **Check Moat is working**, which opens
  the Help guide with a test page. Security, when nothing was stopped, says that Moat checks
  every page you open against its danger lists.
- New text in English, Spanish, French and German.

## 0.11.220

### Added
- **This week or last week on Overview.** Once Moat has a week of history, the "Blocked this
  week" card has a This week / Last week switch. Last week shows that week's chart and total.
  Moat keeps 14 days, so there is no further back to show.

### Changed
- **The weekly total compares in plain numbers.** "85% more than last week" read like good or
  bad news when it mostly means you browsed more. It now says "Up from 2,190 last week".
- New text in English, Spanish, French and German.

## 0.11.219

### Added
- **Pause a site for an hour or a day.** A pause used to last until you turned Moat back on.
  Now you can choose:
  - On Settings › Sites, switching a site off asks: For 1 hour, For 1 day, or Until I turn it
    back on. Esc or a click elsewhere cancels and leaves the switch on.
  - On Settings › Exceptions, "Pause Moat on a site" has the same choice next to the field.
  - In the popup, after you pause a site, "Turn back on by itself in: 1 hour, 1 day".
- Timed pauses end on their own, even if the browser was closed at the time. Paused lists show
  when each one ends.

### Fixed
- The "Pause Moat on a site" field was named "Pause" for screen readers. It now uses its
  visible label.
- New text in English, Spanish, French and German.

## 0.11.218

### Added
- **Report a mistake from Security.** Each page Moat stopped now has a Report a mistake button.
  It opens the problem report with the site filled in, "Site broken or won't load" picked, and a
  note saying Moat stopped the page but you think it's safe. You can change any of
  it before sending.
  - A site on a danger list still can't be allowed from Settings. Those lists rank above your
    own "Never block" list on purpose, so a report is how a wrong entry gets fixed.
- New text in English, Spanish, French and German.

## 0.11.217

### Changed
- **Store screenshots keep their theme.** `npm run store:capture` pins Moat's own pages to dark,
  so the captures don't switch to light just because headless Chrome reports a light device.
  Pass `--theme=light` to capture the light theme instead.

## 0.11.216

### Added
- **Pick light or dark yourself.** Settings › About › Appearance has System, Light and Dark.
  System follows your device, as before. The choice applies to every Moat page right away,
  with no flash of the other theme when a page opens. It's saved with your other settings, so
  it syncs and is part of a backup.
- Searching Settings for "dark mode" or "theme" now finds Appearance.
- New text in English, Spanish, French and German.

## 0.11.215

### Added
- **A light theme.** Settings, the popup, the report page, Diagnostics, the welcome tour and the
  block page now follow your device: light when your system is light, dark when it's dark. The
  light theme uses soft tinted backgrounds rather than stark white, and every page was checked
  for readable contrast in both themes. A setting to pick one yourself comes next.

## 0.11.214

### Changed
- **The week chart works without a mouse.** Each day's details used to show only on hover, so
  touch screens and keyboards never saw them.
  - Tab reaches the chart once. The arrow keys, Home and End move between days, and focus
    shows that day's split.
  - A tap or Enter keeps a day open. Tap it again, or press Esc, to close it.
  - The hint says "Select a day for details" instead of "Hover a day".
- **Screen readers get the numbers.** The week chart and the busiest-hours grid on Trackers
  each have a hidden table with every value.
- The purpose bar on Trackers no longer has hover-only labels. The rows under it already show
  each value.
- New text in English, Spanish, French and German.

## 0.11.213

### Changed
- **The Overview banner shows what is true now.** It always said "Protection is on", even when
  it wasn't. It now has three states:
  - **On:** the level with a Change link, when the lists last updated, and how many sites are
    paused (that opens Exceptions › Paused).
  - **Off:** "Protection is off. Ads and trackers load on every site." with a Turn on button.
  - **Lists couldn't update:** Moat is still blocking with the lists it has, with a Try again
    button.
- New text in English, Spanish, French and German.

## 0.11.212

### Changed
- **About shows each connection's state as plain text.** "On", "Off" and "Always on" were drawn as
  rounded pills that looked like buttons but did nothing. They are now a dot and a word.
- **Change links.** The three connections you can turn on or off (Catch hidden trackers, Warn
  about leaked passwords, Settings sync) have a Change link. It opens the right screen, scrolls
  to the switch, highlights it and puts focus on it.
- New text in English, Spanish, French and German.

## 0.11.211

### Changed
- **The two cookie-banner settings say what each one does.** "Reject cookie banners" clicks
  Reject for you. The filter list that used to be called "Cookie banners" is now **Hide cookie
  banners**, and it says it only handles banners with no Reject button. They looked like the
  same setting before, and could disagree.
- **A hand-picked mix of lists says what changed.** Instead of "Your own mix of lists", Filter
  lists and Blocking level now say, for example, "Your mix: Balanced + Social buttons." The
  reset button goes back to the nearest level, not always to Balanced.
- **Check for filter fixes works the same everywhere.** The link under Filter lists now shows
  "Checking…" and waits, like the button in About.
- New text in English, Spanish, French and German.

## 0.11.210

### Changed
- **One name for each feature.** The same feature had different names in different places. Now
  Settings, About and the privacy policy use the same words:
  - **Warn about leaked passwords** (was "Breach checking" in About, and "Leaked-password check"
    or "Check passwords against known breaches" in the policy).
  - **Daily list updates** (was "Daily updates" in About).
  - The policy also used old names for **Catch hidden trackers**, **Sync across devices** and
    **Report a problem**.
- The leaked-password warning on web pages says "a known data breach" in every case. It used to
  say "known data breaches" when no translation loaded.
- New text in English, Spanish, French and German.

## 0.11.209

### Fixed
- **About now lists every connection Moat can make.** "What Moat connects to" was missing two:
  - **Catch hidden trackers** on Chrome, which asks Cloudflare about web addresses that might be
    a tracker in disguise. Firefox does this with its own DNS, so the row only shows on Chrome.
  - **Organization security events**, which only shows when an organization manages Moat and
    set up security reporting.
- **The summary above that list told the wrong story.** With only Catch hidden trackers on, it
  still said nothing about your browsing leaves your device. It now counts every optional
  connection that is on.
- The list of connections now lives in one place in the code. A test fails if the About page
  or the privacy policy leaves one out.
- New text in English, Spanish, French and German.

## 0.11.208

### Changed
- **Settings search finds what people type.** Tested with real searches before and after:
  - Other names for the same thing now match: "fingerprint" finds Stop sites recognizing your
    device, "whitelist" and "allow" find Always and never block, "hide element" finds Hidden on
    pages, "vpn" finds Keep your IP address private. Before, these found nothing or the wrong row.
  - Sites you added yourself are searchable (paused sites, hidden parts, your rules), and open
    the right Exceptions tab.
  - The Insights cards and the Help topics are searchable. Picking a Help topic opens it in the
    Help panel.
  - Searches for things Moat has no setting for get an answer instead of "No settings match":
    dark mode or theme, language, account.

## 0.11.207

### Added
- **Help in Settings.** The Help link at the top right used to open the website's FAQ. It now
  opens a panel at the right edge with the topic for the screen you're on first (Sites shows
  "Page won't load", Exceptions shows "Something's missing"), then **Fix a problem** (page won't
  load, can't sign in, video won't play, something's missing, real site blocked) and **Learn**
  (How Moat works, Check Moat yourself).
  - Each topic is a short step-through: one idea per step, a few words each, a small animation,
    Back and Next, and numbered steps that tick off. It plays once by itself, pauses while the
    pointer is over it, and stays still with reduced motion turned on.
  - Fix topics end with "Still not working? Report this site", which opens Moat's report page.
    The full documentation and a problem report are linked at the bottom.
  - Esc closes it and puts focus back on Help. On a phone it covers the screen.
- New text in English, Spanish, French and German.

## 0.11.206

### Added
- **Insights in Settings: Trackers, Sites and Security**, a new menu group between Settings and
  About. Everything is read from the weekly summary kept on your device.
  - **Trackers:** three number cards (trackers blocked, companies, sites with trackers), then
    **Who tracks you** (each company with the share of your sites it was on; pick one to see what
    it is, which sites it was on and how many requests were blocked), **What they wanted** (one
    bar split by purpose: advertising, analytics, social and so on, with a line on what each
    does), **When they were busiest** (a day by hour grid, "Weekday evenings"), and the full
    company list with search that used to sit on Overview.
  - **Sites:** blocks for each site this week, with a Moat switch on every row. Switching one off
    pauses the site, and it shows up under Exceptions › Paused straight away.
  - **Security:** pages Moat refused to load this week, and how many dangerous-site lists are on.
- New text in English, Spanish, French and German.
- Checked after browsing ten real sites in Chrome at 1440, 1000, 600 and 390 px, including
  pausing a site from Sites.

## 0.11.205

### Changed
- **New Overview.** It now opens with a status line ("Protection is on · Balanced · Lists
  updated 3 hours ago"), then:
  - **Blocked this week:** the total, how it compares with last week (or how many sites, before
    there is a last week), and a column per day split into ads, trackers and pop-ups in one blue
    family, with a light grid and a hover card for each day. Blocks from before Moat sorted them
    show as "Not sorted".
  - **Three number cards:** ads, trackers and pop-ups, each with its change against last week
    and a small trend line.
  - **Three top-5 lists:** Who tracks you most (sites each company was on), Most blocked sites,
    and Pages Moat stopped (whole pages that never loaded).
- The level card and the three quick-action buttons are gone from Overview: the level is on the
  status line and Protection, and the actions live on Exceptions and About.
- New text in English, Spanish, French and German.
- Checked after browsing ten real sites in Chrome, at 1440 and 390 px.

## 0.11.204

### Fixed
- **Trackers showed 0.** The ads/trackers/pop-ups split came only from Chrome's rule-match
  feedback, which allows 20 reads per 10 minutes, so after some browsing most blocks were never
  sorted and Trackers could stay at 0 for days. Each blocked request is now also sorted by its
  own domain, using a copy of Ghostery's TrackerDB bundled with Moat (rules/tracker-domains.json,
  built from the vendored package; nothing is fetched). Trackers is the larger of the two counts,
  pop-ups come from the pop-up rules, and the rest are ads, so the three always add up to the
  total and the popup no longer says "not sorted yet". Companies are counted the same way.
  - Measured on 15 news and shopping sites in Chrome: 100 trackers, 56 ads and 3 pop-ups out of
    159 blocks, and 37 companies (Google on 11 of the sites, Amazon on 6).

### Added
- Local counters for the coming Insights pages, kept 14 days like the rest: blocks per site and
  per hour of the day, what the blocked trackers were for (advertising, analytics, social...),
  the sites each company was blocked on, and whole pages Moat refused to load. PRIVACY.md lists
  them. None of it is synced, backed up or sent.

## 0.11.203

### Changed
- **About holds Backup and sync.** Backup and sync was a screen of its own; it is now a card at
  the bottom of About, under the version, "What Moat connects to" (was "What leaves your
  device") and **Documents** (was "Help and details"). The menu item is just **About**, alone at
  the bottom. Old #backup links open About on the backup card.
- The menu is now Overview, then Settings (Protection, Exceptions), then About.
- Checked in Chrome at 1440, 1000, 600 and 390 px, with the backup, restore, sync and import
  controls in their new place (the existing render tests cover them).

## 0.11.202

### Changed
- **One Exceptions page with tabs.** Sites (paused), Hidden on pages, and Always and never block
  were three screens that looked like the same table. They are now one page with three tabs:
  **Paused** (paused sites and settings changed for one site), **Hidden** and **Always and
  never**. Each tab shows how many entries it has, and the menu shows the total. A highlight
  slides to the tab you pick, and the arrow keys move between tabs.
- Old links (#paused, #hidden, #rules) open their tab, and search opens the tab that holds the
  result before scrolling to it.
- Each card no longer draws a stray divider above its first section, and the menu doesn't
  animate while the page loads.
- Checked in Chrome at 1440, 1000, 600 and 390 px: tabs, counts, old links, search into each
  tab ("never block", "hidden on pages", "pause moat"), no sideways scroll.

## 0.11.201

### Changed
- **One Protection page instead of three.** Blocking level, Privacy and Filter lists were three
  thin screens. They are now four cards on one page, with "On this page" chips that stay at the
  top and follow you as you scroll: **Level**, **Privacy**, **Annoyances** and **Lists**. Old
  links and bookmarks (#blocking, #privacy, #filters) open the page on the matching card.
- **Privacy is grouped**: Tracking, Your device, Permissions and passwords, each in its own box.
- **Filter lists are named for what they stop**, grouped into Ads, Tracking, Dangerous sites and
  Annoyances, with "3 of 3 on" per group. Each list keeps its published name as a credit line
  ("Phishing · Phishing URL Blocklist · 65,995 rules"). Lists no longer look switched off while
  your level manages them.
- New text in English, Spanish, French and German (the last three still waiting for the
  native-speaker review).
- Checked in Chrome at 1440, 1000, 600 and 390 px: menu modes, search landing on Protection,
  old links landing on their card, no sideways scroll.

## 0.11.200

### Fixed
- **Settings lost its menu on a narrow window.** Below 900px the sidebar disappeared and the
  page became one long list with an "Advanced settings" button, so there was no way to jump to
  a screen. Settings now keeps its screens at every width and the menu changes size instead:
  - **Wide (1100px and up):** the full sidebar. The new ☰ button beside the logo folds it to
    icons, the way Google Cloud and Azure do, and Moat remembers the choice.
  - **Medium (720 to 1100px):** an icon rail. Hovering an icon shows its name, and ☰ opens the
    full menu over the page.
  - **Narrow (under 720px):** ☰ opens the menu as a drawer. Esc, a tap outside or picking a
    screen closes it, keyboard focus stays inside while it's open, and focus returns to ☰.
- About Moat now sits on its own at the bottom of the menu.
- Search opens the result's own screen at every width (it used to open Advanced settings on a
  phone). "Always and never block" no longer scrolls sideways at 390px.
- Checked in Chrome at 1440, 1000, 600 and 390 px, light and dark, English and German: menu
  modes, folding and remembering, the drawer with the keyboard, search landing on its result,
  and no sideways scroll on any screen.

## 0.11.199

### Fixed
- **The "Hide this?" card looked broken.** Reported on trailhead.salesforce.com.
  - **Cut off on the right:** the card was placed using the window width including the
    scrollbar, so near the right edge part of it slid under the scrollbar. It now uses the
    visible page width.
  - **A heavy blue ring around "Hide on <site>":** the card focuses that button so Enter
    works, and Chrome drew its keyboard focus ring even though nobody had tabbed to it. It now
    focuses without the ring. Enter still hides.
  - **Uneven layout:** a boxed "Hide until reload" sat next to a plain "Cancel" link, and the
    two size buttons were different widths. Now there's a × close button in the header,
    "Select less" and "Select more" as two equal halves, and the two actions stacked at full
    width. On a narrow window the card fits the screen.
  - Checked in Chrome on a Trailhead-like page at 1280 and 420 px, before and after. The picker
    still saves a rule and hides the element.

## 0.11.198

### Fixed (design)
- **"came from 1 companies"** on Overview's Trackers card. There is now a singular message for
  one company, in all four languages.
- **Diagnostics' Refresh button was green.** The shared primary-button style in `theme.css`
  still used the green that elsewhere means "on" or "protected". Settings and the report page
  overrode it to blue, but Diagnostics and the warning page didn't. Primary buttons are now
  blue everywhere (`--primary`).
- **Diagnostics said "silent, likely broken"** for a check that just had nothing to do, such as
  no cookie banner on that page, while that check's own row said the page probably had no
  banner. The count now reads "silent on this page", without the warning colour, in all
  languages.
- **Long sidebar labels wrapped onto two lines** in German, French and Spanish ("Sicherung und
  Synchronisierung", "Toujours et jamais bloquer", "Copia de seguridad y sincronización").
  They are shorter now ("Sicherung & Sync", "Règles perso", "Copia y sincronía", ...). These
  are still waiting for the native-speaker review.
- **French: Overview scrolled sideways at 1024px.** The quick-action label "Chercher des
  correctifs de filtres" couldn't wrap. Quick actions now wrap inside their button.
- **French: the tour's last button broke into two lines** ("Commencer à naviguer") next to a
  one-line button. Tour buttons stay on one line, and the second moves down when there isn't
  room.
- Checked with the layout capture in English, German, French and Spanish (light, dark, 390,
  1024 and 1440 px): no clipping, overlap, sideways scroll or uneven button pairs. Only the
  blocking-level cards remain flagged, and they wrap by design.

## 0.11.197

### Security (development tools only; nothing here ships in the extension)
- web-ext 10.6.0 → 10.7.0.
- axios (pulled in by `@adguard/dnr-rulesets`, used only when building the filter lists) pinned to
  ^1.20.0 through `overrides`. That fixes two prototype-pollution advisories.
- **Accepted:** node-forge (GHSA-86w9-cpqp-85rv) has no fixed release. It reaches the project
  only through `@devicefarmer/adbkit`, which web-ext uses to talk to Android devices. Moat never
  runs web-ext against Android (only `lint` and desktop `run`), so that code never executes.
  `npm audit` reports these 3 entries until node-forge ships a fix. `npm audit fix --force` would
  downgrade web-ext to 5.1.0, so don't run it.
- Checked: `lint:firefox` 0 errors, Firefox smoke 11/11, tests 1374/1374.

## 0.11.196

### Security
- **Pages could read the fingerprint-protection seed.** Moat's isolated content script sent its
  settings to the page-world guards with `window.postMessage`. Any script on the page listening
  for messages could read them, including the seed that drives the canvas and audio noise.
  With the seed, a site could undo the noise and get the real fingerprint. This only mattered
  with the opt-in "Stop sites recognizing your device" turned on.
  - At document start, before any page script exists, the content script now hands each guard
    its own private `MessagePort` in one synchronous event. Settings, the seed and block
    reports travel only over those ports. The popup guard is never sent the seed at all.
  - The page-visible token scheme it replaces is gone, along with `shared/randomToken.ts`.
  - Checked in Chrome: a page's own `<head>` script listening for messages sees nothing, and its
    attempt to hand the guards its own ports gets no reply. Fingerprint protection still applies
    when on. Blocked pop-ups still reach the badge (3 of 3). Firefox passes the ports between
    worlds the same way. Smoke: Chrome 33/33, Firefox 11/11.

## 0.11.195

### Security
- **Web pages' content scripts could send Moat's settings commands.** The background accepted
  every message type from any sender. That included changing settings, pausing a site,
  importing settings or rules, and granting a site camera, microphone or location access.
  Content scripts run inside web pages, and Chrome's security model treats their messages as
  possibly coming from a compromised page. Content scripts can now send only the eight
  messages they actually use: block reports, cosmetic lookups, the fingerprint seed, usage
  signals, rule-match reports, and saving a rule from the element picker. Everything else is
  accepted only from Moat's own pages (popup, Settings, report, diagnostics, welcome).
- **The element picker filed rules under whatever site the page named.** A rule saved from the
  picker now always goes under the tab's own site.
- **Settings changes weren't type-checked.** Only the setting names were checked, so a
  wrong-typed value (`enabled: "yes"`, a non-object `filterGroups`) was saved and could break
  settings until a reset. Changes now go through the same per-field checks as an imported
  settings file.
- Checked: popup, Settings and report flows (smoke 32/32), and the element picker still saves a
  rule and hides the element in Chrome.

## 0.11.194

### Security
- **A live update with its signature removed was still applied.** Moat signs its daily
  live-update manifest (Ed25519) and checks each file against a SHA-256 hash listed in that
  manifest. When the signature file was missing, Moat only noted it and applied the update
  anyway, trusting the hashes. Those hashes sit in the same unsigned manifest, so anyone able to
  change files on the update host could delete `manifest.json.sig` and push their own quick-fix
  allow rules, cosmetic rules and block lists. Malware and phishing blocks couldn't be
  overridden, because quick fixes sit below that priority band. A missing signature now rejects
  the update and keeps the last good copy, the same as a bad signature. Only a browser without
  Ed25519 support (Chrome before 137, older Firefox) still falls back to the hashes. The
  signature has been published since 0.11.126, so current installs keep updating; the release
  check confirms the live manifest still verifies.

## 0.11.193

### Fixed
- **Pages loaded slower with "Auto-reject cookie banners" on (the default).** For 8 seconds
  after each page loaded, the rejector ran a full pass on every batch of DOM changes. A pass
  checks every Consent-O-Matic rule, then the fallback, which read the full text of every
  `div`, `section` and `aside` on the page. That cost grows with the square of the page
  size. Busy pages change thousands of times while loading, so the main thread stayed busy.
  Measured in Chrome over 3 visits each: Amazon took 8.4 s to load with it on and 4.7 s with
  it off. Over Amazon, CNN, BBC, Wikipedia, NYTimes, GitHub and Reddit it added 5.3 s of
  main-thread time in total.
  - DOM changes now trigger an immediate pass only when an added node looks like a consent
    banner: an iframe, or an id, class or text mentioning cookies, consent or GDPR. The pass
    has to be immediate, because Moat's own cosmetic filter hides many banners within a few
    hundred ms and a hidden reject button can't be clicked. Everything else waits for the
    existing 300 ms poll.
  - The fallback starts from the few reject-type buttons ("Reject all", "Decline", ...) and
    walks up to the nearest banner, instead of reading every container on the page.
  - After the change, over Amazon, CNN, GitHub and Reddit, page load is the same with the
    setting on or off (11.55 s against 11.57 s in total). Amazon loads in 4.5 s. A banner
    added 1 s after load, on a page still changing every 10 ms, is still rejected 10 to 30 ms
    after it appears.

## 0.11.192

### Fixed
- **"Prove you're human" checks kept coming back, or never loaded.** On many sites the
  bot-defense script is the check itself. When it's blocked, the site never gets a passing
  score and keeps showing "Press & Hold" or a puzzle. The bundled lists blocked several:
  HUMAN/PerimeterX (Microsoft sign-up, Zillow), DataDome (Reddit and others), and ThreatMetrix
  (bank and payment sign-ins). The always-on core ruleset now allows HUMAN/PerimeterX,
  DataDome, Arkose Labs, ThreatMetrix, GeeTest and AWS WAF, plus the reCAPTCHA, hCaptcha,
  Turnstile, Friendly Captcha and MTCaptcha widgets (`scripts/lib/compatAllowRules.mjs`). The
  allowances sit above every ad and tracker rule but below "Never block", paused sites and the
  malware/phishing lists, so a known-bad host stays blocked. Fingerprinting and fraud-scoring
  vendors that don't run a challenge (FingerprintJS, Sift) stay blocked.
- **"Sign in with Google" didn't work on Stack Overflow, Notion, Medium, Perplexity, NYTimes
  and others.** AdGuard's Popups filter blocks Google's sign-in script (`accounts.google.com/
  gsi/client`) on a long list of sites to hide the One Tap prompt. That script also draws the
  sign-in button. It is allowed again, so the One Tap prompt can show on those sites too.
- Checked in Chrome: `gsi/client` loads on Stack Overflow, and nothing from PerimeterX is
  blocked on Zillow or Microsoft sign-up. Ads and trackers on those pages are still blocked.

## 0.11.191

### Fixed
- **Sites could tell Moat had edited the page, and made "prove you're human" checks harder.**
  On every page and in every frame, Moat replaces `window.open` (the popup guard) and
  `Function.prototype.toString` (so its replacements report as built-ins). Bot-detection and
  CAPTCHA scripts run cheap checks on built-ins, and Moat's replacements failed them. With Moat
  installed, `window.open.name` was `""`, `toString.name` was `"t"`, both had a `prototype`
  and could be called with `new`, and `navigator` had `globalPrivacyControl` as its own
  property. Plain Chrome and uBlock Origin Lite show none of that. A browser that fails these
  checks gets scored as likely automated.
  - Replacements are now method-shorthand functions with the built-in's name and length. They
    have no `prototype` and throw under `new`, as built-ins do (`nativeMethod`/`nativeGetter`
    in `content/nativeToString.ts`). This also covers every surface the opt-in fingerprint
    protection patches.
  - `navigator.globalPrivacyControl` is now a getter on `Navigator.prototype`, the way Firefox
    and Brave define it.
  - Checked in Chrome on example.com, with Moat's defaults and with fingerprint protection on.
    Every check now matches plain Chrome except `globalPrivacyControl`, which Moat sets on
    purpose.

## 0.11.190

### Fixed
- **Sign-in popups were blocked (Microsoft Teams, "Sign in with Google", and others).** The
  popup guard was tuned against popunders and turned away real sign-in windows in three ways:
  - **It only trusted native links and buttons.** Microsoft's account picker tiles are divs
    with a role, and many "Sign in" and "Pay" buttons are divs with a pointer cursor. Elements
    with a button-like role, a `tabindex`, or their own pointer cursor now count too. A
    pointer cursor inherited from `body` doesn't count, so page-wide click catchers are
    still blocked.
  - **It forgot the click after 1.2 seconds.** Microsoft's sign-in library fetches settings
    before it opens the window. The guard now waits 5 seconds, the same time Chrome keeps a
    click's permission to open a window.
  - **Popups to known sign-in pages skip the click checks.** That covers Microsoft, Google,
    Apple, GitHub, Facebook, Discord, Okta, Auth0, Azure AD B2C and similar. They still need a
    real user click, as the browser tracks it.
  - Checked in Chrome on a test page. A div tile, a role=listitem tile, a pointer-cursor div,
    a button that opens after 1.5 s, and a Microsoft sign-in window opened 2 s after the click
    now all open. A popunder fired by a page-wide click on plain text is still blocked, and so
    is a second non-sign-in popup from one click.

## 0.11.189

### Fixed
- **CAPTCHAs and sign-in widgets got harder or failed.** Moat removed the `Referer` header from
  every cross-site script, image, font and data request. CAPTCHA and sign-in providers use it
  to check which site the widget is on. That covers reCAPTCHA, hCaptcha, Cloudflare Turnstile,
  Arkose (Microsoft sign-up), Google Sign-In, Stripe and PayPal. Without it, those checks
  failed or asked for more proof. The privacy gain was small: Chrome and Firefox already cut
  cross-site referrers down to the site's origin, and these requests carry the origin anyway.
  The rule is gone. Moat still sends Global Privacy Control (`Sec-GPC: 1`).

## 0.11.188

### Fixed
- **Popup switches: the knob sat off the end of the track.** The bigger tap area added for
  WCAG target size (4px of padding round each switch) also moved the knob 4px down and right.
  The knob sits inside the track, which had already moved, so it moved twice. When on, it hung
  2px past the right and bottom edges of the track. When off, it sat 6px from the left edge.
  It now keeps its 2px gap on every side, measured in the popup on and off. Settings draws its
  own switches and wasn't affected.

## 0.11.187

### Fixed
- **weather.com showed "Looks like you're using an ad blocker."** The wall comes from Admiral,
  an ad-blocker detector and "ad recovery" service. A site starts it with an inline script that
  creates `window.admiral`, then loads the rest from domains that change often (on weather.com:
  `axonsite.com`, `hyperfrost.net`, `bighornbasin.net`). It sends bait requests, and Moat
  blocked two of them (`merequartz.com/aadetect/px.gif` and a `bighornbasin.net` script), so
  the wall showed on about every second visit while roughly 650 requests of "recovered" ads
  loaded underneath. uBlock Origin Lite never showed it.
  - **New `admiral-guard.js`** (page world, document_start): the first write to
    `window.admiral` throws, so the bootstrap stops on its first line and none of Admiral loads.
    uBlock Origin does the same. Measured on weather.com over four visits: no wall, 0 Admiral
    requests (was 658), 524 requests in total (was 1,073; uBOL 546).
  - **Registered at runtime with paused sites excluded** (`excludeMatches`), and re-registered
    when the paused list changes, because a script in the manifest only learns a site is paused
    after the page's inline scripts have run. On a paused weather.com, Admiral runs as it would
    without Moat.
  - Optional scripts now register one per call, so a script the browser rejects can't stop
    the others registering.
  - Checked in both smoke tests: Chrome 32/32, Firefox 11/11.

## 0.11.186

### Fixed
- **The popup asked for a reload on every paused site.** "Moat is paused on www.example.com.
  Reload the page to apply it." and a **Reload page** button showed whenever the site was
  paused, long after the reload. Now the reload hint and button appear only right after you
  flip the switch; opening the popup on a site that's already paused just says "Moat is paused
  on example.com." (without the "www."). New string `popupPausedHere` in en/es/fr/de.

### Changed
- **Website and README images show the current popup.** The landing page's popup shots and the
  README's before/after animation still showed the old one ("Block an element…", "Popups",
  white site card). Recaptured on the same WIRED article; the animation keeps its original
  frames with the popup and final count swapped in.

### Removed
- `docs/design/handoff/` (the design tool export behind a redesign that has since been
  replaced) and `docs/how-cosmetic-filtering-works.html` (unlinked, and described the
  0.11.63 cosmetic filtering that has since been rebuilt; `docs/design-notes.md` covers the
  current design).

## 0.11.185

### Fixed
- **GitHub showed 130 "ads" blocked.** They were GitHub's own analytics (`collector.github.com`),
  blocked by the oisd list. oisd mixes ad servers with trackers, and its domains are packed into
  rules that each cover thousands of hosts, so the popup counted every oisd block as an ad. The
  828 oisd domains Ghostery's TrackerDB files as trackers (analytics, social, customer
  interaction and the like) now build into their own ruleset, counted as trackers
  (`countAs` in the ruleset manifest). Same oisd switch in Settings, one extra rule. GitHub now
  shows 0 ads and 4 trackers.
- **Popup numbers were in a monospace font** (Consolas on Windows), unlike the rest of the popup.
  They now use the popup's own font with fixed-width digits.
- **The popup's scrollbar was a light one on a dark panel.** Chrome caps the popup at 600px, and
  with "Customize for this site" open it's taller, so it scrolls. It now uses a thin dark
  scrollbar.

### Removed
- **The website-style footer at the bottom of Settings** (Product / Resources / Project links).
  About Moat already links the privacy policy, changelog and source code. 15 strings removed
  from each language.

## 0.11.184

### Fixed
- **The bundled filter lists were stuck on one August build.** Most of them come from the
  `@adguard/dnr-rulesets` package, and the lists only change when it does. Nothing updated it:
  the weekly refresh rebuilt from the same installed version every time, and the daily
  Dependabot job failed with npm 429 errors (the registry rate-limits this package's very large
  metadata). Upstream has since stopped publishing the 4.x line, so staying on it would have
  frozen the lists for good.
  - **Moved to v5** (`5.0.20260907123943`, from `4.2.20260826030101`). Same file layout, no
    code changes needed. 72,281 rules in total (was about 71,500). Checked on v5: 1,298 unit
    tests, `validate:rules` (Firefox default keeps ads and trackers, 29,525 of 30,000 rules),
    Chrome smoke 31/31, Firefox smoke 10/10.
  - **The weekly refresh now updates the package first.** It installs the newest release in the
    current major line, retrying through 429s, then rebuilds, and its PR includes
    `package.json` and the lockfile. When a new major is out it leaves a warning on the run, so
    the next move is a deliberate PR of its own.
  - **Dependabot config removed.** It only covered this package and never managed a PR.

## 0.11.183

### Fixed
- **Firefox was blocking almost no ads or trackers.** Firefox gives each extension 30,000
  static rules of its own; Chrome shares a much larger pool between extensions. Moat's default
  lists need about 68,000. When the browser refused them all, Moat's fallback dropped lists in
  a fixed order and stopped at the first set that fit. On Firefox that switched off ads,
  trackers, pop-ups, link tracking, oisd and even the phishing lists, leaving five small
  security lists using a third of the space. Measured in Firefox 157: it blocked 12 of 28 test
  hosts Chrome blocks, and none of AdSense, Google's ad tag, Tag Manager, Analytics, Hotjar,
  Taboola or Amazon's ads. Nothing ran the Firefox build before this, so CI stayed green.
  - **Moat now fills the space by importance** (`fillByImportance` in
    `src/background/filterGroupState.ts`). It tries every list first, which is what happens on
    Chrome. If they don't all fit, it adds lists most important first and skips any that don't
    fit, so one big list can't push out several smaller ones. The order is ads first (it's an
    ad blocker), then scam and badware (small, and no daily list covers them), then trackers,
    pop-ups, link tracking and oisd, then the bundled malware and phishing lists, and annoyance
    lists last. On Firefox the default now uses 29,375 of 30,000 rules. Only link tracking and
    the bundled malware and phishing lists are left out.
  - **The daily security lists stay on for lists that didn't fit.** They're dynamic rules,
    which Firefox counts separately. They come from the same sources as the bundled malware
    and phishing lists, so Firefox keeps that protection by domain. They used to switch off
    along with their bundled list.
  - **Firefox now blocks 27 of the 28 test hosts.** The 28th isn't blocked on Chrome either:
    the lists only block specific Facebook script paths, not the whole host.
  - **On Firefox, Settings > Filter lists states Firefox's limit** ("Firefox lets each
    extension use 30,000 blocking rules…") instead of Chrome's shared figure. Lists left out
    for space show "Off to stay within the browser limit". The popup's limit warning now
    appears only if ads or trackers had to go, not on every Firefox page.

### Added
- **`npm run smoke:firefox`, run in CI, release and publish.** It loads the Firefox package in
  headless Firefox with web-ext and checks that 9 ad and tracker hosts are blocked, plus a
  control host that must load. It needs no internet: Firefox's `network.dns.forceResolve`
  sends every hostname to a local server. It fails on 0.11.182 (3 of 10) and passes on this
  version (10 of 10).
- **`validate:rules` simulates Firefox's 30,000-rule limit** and fails the build if the
  default preset would leave out ads or trackers there.

## 0.11.182

### Fixed
- **The background worker's memory grew with every new site you visited.** A heap snapshot
  showed almost all of it was the element-hiding data. The rules for specific sites are split
  into 42 "bucket" files, and every bucket a visited site touched was parsed and kept for the
  life of the worker. Measured after garbage collection, the worker went from 3.9 MB to 13.2 MB
  over 60 different sites, and would keep growing until all 42 were loaded. Now only the 6 most
  recently used buckets stay in memory. Memory stays at about 5.3 MB from 10 sites on (5.38 MB
  at 60). A dropped bucket is a ~110 KB local file, parsed again the next time one of its sites
  loads. The element-hiding smoke checks all pass.

## 0.11.181

### Fixed
- **The picker couldn't be cancelled on a phone.** Its hint said "Press Esc to cancel", and
  touch screens have no Esc key. The only way out was to tap something and then press Cancel on
  the card. The hint now has its own Cancel button. On touch screens (checked with
  `(hover: none)`) it says "Tap anything to hide it." Checked at 390px with touch emulation; the
  card also fits the screen and picks the ad's box on a tap.
- **The picker drew a small dot in the page's top-left corner** before anything was under the
  pointer (an outline box with no size). It stays hidden until there's something to outline.

## 0.11.180

### Fixed
- **23 strings existed only as English in the code.** The Diagnostics page's explanations,
  the results of importing from another blocker, "Never", and the browser and company names had
  no entry in the language files, so every language showed English. They are now translated into
  Spanish, French and German, and so are the browser tab titles of Settings, Diagnostics and the
  blocked-site page.
  - Some had grammar that can't be translated. The Diagnostics note built "doesn't"/"don't" and
    "and" in code, and the import results said "3 blocked domain(s)". They now use a label and a
    number or a list ("Always block: 3", "Not listed because they don't apply to this page:
    …"), which works in every language without plural forms.
  - "— off" is an "Off" tag, and "randomising" and "consent banner" follow the glossary.

## 0.11.179

### Changed
- **The Diagnostics log shows what was blocked, a page at a time.** It listed every rule match
  in one table, including the ones that stop nothing: allow exceptions, header edits and URL
  cleaning. After browsing CNN and the New York Times, 100 of 101 rows were header edits, and
  the page was 6,400px tall.
  - A "Blocked requests only" filter, on by default, leaves those out. It uses the same list
    (`rules/uncounted-rules.json`) the popup already leaves out of its count.
  - The newest 200 rows show first, with "Show 200 more" for the rest.

## 0.11.178

### Changed
- **Hiding an ad no longer leaves its empty frame behind.** Clicking an ad picked the innermost
  element, so the bordered box around it stayed on the page as an empty strip unless you knew to
  press Select more. The picker now starts at up to three wrappers above what you clicked, as
  long as each holds nothing else (no other element, no text of its own) and is at most twice
  the size of what it wraps. That size limit keeps a lone ad from pulling in a whole page
  section. Select less still steps back down.
- **A simpler picker card.** "Gray out instead" moved under Details. The card now has one main
  button, then Hide until reload and Cancel, instead of four choices in three styles.

## 0.11.177

### Changed
- **The popup's site card matches the rest of the popup.** It was the one white block in a dark
  panel, with its own grey text and a blue "protected" label next to a green switch. Now it's a
  dark tile like the others:
  - The site's own icon sits beside its name, using the same code as Settings' site lists, so
    it gets the dark plate for white logos and the letter when Chrome has no icon.
  - The name drops a leading "www." (`youtube.com`), with the full hostname on hover.
  - The status line is neutral with a small green or grey dot; the switch shows on and off.
  - "Customize for this site" uses the popup's own text colours.

## 0.11.176

### Changed
- **Hidden on pages says what you hid.** Each item showed only its CSS selector
  (`#sponsor-box`). It now leads with the kind of thing and the name the page gave it, for
  example **Box “sponsor box”**, using the picker card's own names (Image, Link, Box and so on).
  The selector moves to a small line underneath. Names made of generated hashes, like
  `css-1x9ab2`, are skipped. The logic is in `src/options/ruleLabel.ts`.
- **Overview's company count reads as part of the week's total.** "3 companies · 23 attempts
  blocked this week" looked like a second total that disagreed with the headline number. It now
  says "Of this week's blocks, 23 came from 3 companies Moat can name."

### Not changed
- The audit reported that the Filter lists switches looked disabled (grey knob). Measured in
  Chrome, every switch is enabled, fully opaque and has a white knob. The audit's full-page
  screenshot caught the knob mid-slide, so nothing needed fixing.

## 0.11.175

### Fixed
- **GitHub's icon was a blank white square in Settings' site lists.** GitHub sends a white logo
  to dark-themed browsers, and every icon sat on a white tile. Icons that are mostly white now
  get a dark tile. Moat reads the icon's pixels to tell; the icon comes from Chrome's own cache,
  so nothing is fetched.
- **The letter tile never showed on Chrome.** For a site it has no icon for, Chrome's icon cache
  returns its grey globe instead of an error, so every unknown site got a globe. Moat now
  compares each icon with the one Chrome gives for a site that can't exist
  (`moat-no-icon.invalid`), and keeps the site's first letter when they match.
- **Site lists sort by name, ignoring a leading "www."**, so `www.amazon.com` sits with the a's.

## 0.11.174

### Fixed
- **The popup and Overview said "0 ads" on pages full of ads.** A test page loading AdSense,
  Google's ad tag, Taboola and five tracking scripts showed 0 ads, 6 trackers and "2 not
  sorted". Chrome's own rule matching (`testMatchOutcome`) showed two causes:
  - The oisd community list had no bucket at all, so everything it blocked, AdSense included,
    fell into "not sorted". oisd is mostly ad servers, so its blocks now count as ads.
  - The tracking lists also stop ad servers (Google's ad tag, Taboola), and a block was counted
    under the list whose rule won. A new build-time file, `rules/dnr/ad-rules.json`, lists the
    184 tracking-list rules
    whose single target is an ad server: a site the ads lists block, or one in
    `rules/ad-networks.json`. Their blocks now count as ads. Rules packed with thousands of
    sites can't be told apart this way and keep their list's bucket. Pop-up and security
    rules always keep theirs.
  - The same page now shows 4 ads and 4 trackers, with nothing unsorted.
  - `scripts/build-ad-rules.mjs` writes the file in `filters:update`, right after
    `pack-rules.mjs`, because packing renumbers single-site rules. `validate:rules` checks every
    id in it.

## 0.11.173

### Fixed
- **The popup treated browser pages as websites.** On the new tab page or `chrome://version`
  it showed a "site" called "newtab" or "version", with a pause switch, a blocked count, and
  Hide something, Clear site data and Report a problem buttons. `hostnameOf()` accepted any
  URL; it now only gives a hostname for `http:` and `https:` pages. On browser pages, extension
  pages and extension stores, the popup now says "Moat doesn't run on browser pages like this
  one" and shows nothing that acts on a site. Everything else that asks for a tab's site (the
  company breakdown, filter-list matches, fingerprint seeds, pop-up reports) gets the same
  answer.

## 0.11.172

### Changed
- **String cleanup.** 67 message keys that nothing used any more are gone from all four
  languages. That's 268 strings, which also means 201 fewer translations to keep up. The backup
  hint and the managed-install note in Settings had English written straight into the page; they
  now have keys and translations. The backup hint is one sentence with the file name slotted in,
  and the managed-install note no longer starts with "Managed install:".
- **The English written into the code as a fallback now matches `en.json`.** 21 had drifted, for
  example "Check passwords against known breaches" where the extension says "Warn about leaked
  passwords". Tests and the Diagnostics page use those fallbacks, so they showed old wording.

## 0.11.171

### Changed
- **Wording pass across the popup, Settings, picker, welcome tour and warning page** (from
  `docs/research/ui-copy-audit-2026-09.md`). Updated in English, Spanish, French and German.
  - **One name for each idea.** Hiding part of a page is "Hide something on this page"
    everywhere (it was "Block an element" in some places and "Pick an element" in others). Cookie
    banners are "cookie banners", not also "cookie notices" or "consent pop-ups". The
    cookie-banner and device settings have the same names in the popup and in Settings ("Reject
    cookie banners", "Stop sites recognizing your device"). "Pop-ups" is spelled the way Chrome
    spells it.
  - **Pause and Never block read differently.** Never block now says it lets one address load on
    every site while other ads stay blocked, and its button says "Never block" instead of
    "Allow".
  - **The Strict description says everything Strict does**, including hiding your IP address,
    in plain words instead of "fingerprinting" and "third-party cookies". Light and Balanced
    call harmful sites "dangerous sites" and "fake login sites".
  - **Popup:** the paused banner and the update notice are single sentences that translators
    can reorder. The "Light tracking blocked" line no longer reuses a level name ("A few ads and
    trackers blocked"). Clear site data warns that you'll be signed out. Status labels start
    with a capital letter.
  - **Errors say what to do next:** an invalid site address, a file that can't be read, filter
    lists that can't load, and the picker on a page where extensions can't run.
  - **No dash, "--" or "fix(es)" crutches** in any string the extension uses, and US spelling
    throughout.
  - **The picker's buttons are verbs:** "Select more", "Select less", "Hide until reload".
  - The translations were written without a native-speaker review.

## 0.11.170

### Added
- **Settings lists the settings you changed for one site.** "Customize for this site" in the
  popup lets you turn fingerprint protection, cookie-banner rejection, sponsored-post hiding and
  the low-quality-results filter on or off for a single site. Until now nothing in Settings
  showed those, so the only way to find or undo one was to go back to that site. The Paused sites
  screen is now **Sites**, with a second list, **Changed for one site**: each site with its icon,
  what was changed there ("Block fingerprinting: on"), and Reset, which puts that site back on
  your usual settings (with Undo). The sidebar count covers both lists.

## 0.11.169

### Changed
- **Settings: things moved to where people look for them.** The same nine screens and links;
  only what's on them moved (see `docs/research/settings-ia-2026-09.md`).
  - **Paused sites** has the "Pause Moat on a site" box. It used to be on Always and never block,
    so the list and the way to add to it were on two screens.
  - **Filter lists** no longer repeats the level buttons. One line says which level is in use
    ("Using Balanced. Change level"), or "Your own mix of lists. Reset to Balanced" when the lists
    were picked by hand. The level is now chosen in one place, on Blocking level. Essential has
    no card of its own; it shows as your own mix.
  - **Blocking level's extras are now "Annoyances"**: cookie banners, gray video ads, sponsored
    posts and, moved from Privacy, low-quality search results. The leaked-password check moved
    to Privacy.
  - **Privacy** is split into Tracking, Your device, and Permissions and passwords.
  - **Import from another blocker** moved from Always and never block to Backup and sync.
  - **Section headings use the sidebar's names**, so phones and desktop say the same thing
    (for example "Block and allow" is now "Always and never block" everywhere).
  - **On phones**, Privacy now comes before Filter lists, the same order as the sidebar.
  - The update link on Filter lists is called "Check for filter fixes", like the other two
    buttons that do the same thing.

### Fixed
- **The note under the level cards pointed at a button desktop doesn't have.** "Change it under
  Advanced settings" is now a "See Filter lists" link, which opens the Filter lists screen on
  desktop and opens Advanced and scrolls to it on phones.

## 0.11.168

### Changed
- **Settings: colour icons.** Each screen has its own colour, drawn as a solid tile with a
  white icon, wherever that screen appears: the sidebar, Overview's links and Overview's action
  buttons. This is the way Android and Apple Settings draw theirs. The shades are dark enough
  that the white icon keeps at least 5:1 contrast (WCAG asks 3:1 for icons), and
  `src/options/navTiles.test.ts` fails the build if one drops below that. Red and green are left
  out, because Moat uses them for blocked and allowed. The blue bar beside the current screen is
  gone, since the tile and the highlighted row already mark it.

## 0.11.167

### Changed
- **Settings: "How it works" opens in a drawer, and every screen is the same width.** The side
  column that held the picture is gone. It kept 320px free on seven screens even when there was
  nothing in it, and made the settings narrower there than on Overview and About. Now a small
  info button after a setting's name (and after the screen's title, for the screen's own
  picture) opens a drawer at the right edge of the window. Nothing is kept for it while it's
  closed. From 1280px the page makes room for it while it's open; between 900 and 1280px it
  opens over the page. The close button, Esc, pressing the same info button again, or changing
  screens all close it, and Esc puts focus back on the button. On phones the button opens the
  picture inside the row, as before.
- **Fewer info buttons.** The "How it works" pill on every row is replaced by the info button,
  and rows whose description already says enough don't get one: Say no to cookie banners, Hide
  sponsored posts and Hide low-quality search results. Each button is named for its setting for
  screen readers ("Dim YouTube ads: How it works").

## 0.11.166

### Changed
- **Settings: search sits in the middle of the top bar.** On screens 900px and wider, the top
  bar is logo, search, Help, with the search box (up to 600px) centred on the window and its
  results under it. Phones keep the full-width box.
- **"How it works" stays next to the setting it explains.** The side panel used to change to
  whichever row the mouse passed over, with nothing marking which row it meant, and stayed at
  the top of the page. Now every setting with a picture has a "How it works" button. On wide
  screens it moves the panel level with that row, points at it and highlights the row; pressing
  it again or Esc puts the panel back beside the first section. Below 1280px the same button
  opens the picture inside the row, one at a time. Moving the mouse no longer changes anything.
- **The pictures say what's happening.** A short line under each picture follows its
  animation step by step ("A cookie banner appears", "Moat picks the choice that shares the
  least", "The banner is gone"). With reduced motion on, all the steps are listed at once. New
  wording is in English, Spanish, French and German.
- **Pictures are easier to read.** Text inside them is larger (7-8px up to 9.5px), and
  whatever Moat acts on (the ad, the tracker, the cookie banner, the permission prompt) is
  drawn in amber, so your eye goes to it first.

## 0.11.165

### Added
- **Problem reports send straight to Moat's developer.** The report page from 0.11.163 now has a
  Send button. Reports go to Moat's report service (`report-worker/`, deployed at
  `moat-reports.samuelabhinav37.workers.dev`), which files each one as an issue in a private
  repository. A second report for the same site and problem is added to the open issue instead.
  - Nothing is sent until you press Send, and "What will be sent" shows all of it first.
    Copy report and Open on GitHub stay available if sending fails.
  - Settings > About lists "Problem reports" under what leaves your device, and PRIVACY.md
    (item 6) lists every field a report contains.
  - Checked end to end: a report sent from the built extension in Chrome arrived as an issue
    with the right labels, and a repeat of it became a comment on that issue.

## 0.11.164

### Fixed
- **Live "allow" fixes couldn't unbreak most sites.** Rules from the live quick-fix channel were
  added at priority 1, while about 2,000 bundled block rules sit higher (up to 1,100,201). An
  allow fix lost to all of them, so a fix pushed to unbreak a site often did nothing. Quick
  fixes now have their own band, 1,150,000 (`src/shared/rulePriorities.ts`). That's above every
  bundled ad and tracker rule, below your own "Never block" and pause, and far below the
  security lists, which a fix still can never unblock.

### Added
- **Fixes merged into the live channel are signed and published automatically.** A fix that lands
  in `live/quick-fixes.json` or `live/cosmetic-fixes.json` on master (for example from a problem
  report) is checked, signed with the key only GitHub holds, and published by the new
  `.github/workflows/sign-live.yml`. It reaches every install within a day, with no store release.
  - `scripts/check-live-manifest.mjs` confirms every live file matches its signed hash.
    `publish-live.yml` now runs it first and skips publishing until the manifest is signed,
    since installs would reject the unsigned files anyway.
  - `src/background/liveFixesData.test.ts` checks the committed fix files with the extension's
    own validators before signing, so no merged fix is silently dropped on users' machines.

## 0.11.163

### Added
- **Report a problem, inside Moat.** The popup's "Report a problem…" button, and "Report an
  issue" in Settings, used to open a GitHub form, which needs a GitHub account. They now open
  Moat's own report page (`src/report/`).
  - It's filled in for the site in the current tab. You choose what's wrong (ads still showing,
    site broken, cookie banner still showing, or something else) and say whether pausing Moat
    fixes it. A "Pause Moat here and reload the page" button lets you check. You can add a note.
  - The full page address is only included if you tick the box. Otherwise the report names the
    site alone.
  - "What will be sent" shows the exact report before anything leaves the device: the site,
    what's wrong, your note, Moat's version, the browser, the blocking level and the lists
    switched on. Nothing else. One shared definition (`src/shared/problemReport.ts`) builds and
    checks it, so the preview can't differ from what's sent.
  - In this version the page offers **Copy report** and **Open on GitHub**, and says GitHub
    issues are public. Sending straight to Moat's developer needs the report service
    (`report-worker/`), which isn't switched on yet. Nothing is sent anywhere by this version.
  - Translated into all four languages.

### Removed
- `src/popup/reportIssue.ts`, the GitHub-only report link, replaced by the page above.

## 0.11.162

### Changed
- **Block an element, redesigned.** The old picker opened a box in the bottom-right corner that
  showed a raw CSS selector, used Moat's old red and green, and put four equal buttons in a row.
  - While you pick, a pill at the top of the page says "Click anything to hide it. Esc to cancel."
    and the outline is Moat blue.
  - After a click, the element fades as a preview and a card opens right next to it, staying on
    screen and out of the way. It says what you picked in words ("Image, 300 × 250"). The
    selector is still there under Details.
  - Bigger and Smaller (or the up and down arrow keys) widen the selection to the box around it
    or step back in, so you can catch a whole ad slot and not just its picture.
  - One clear main action, "Hide on example.com". "Just this time", "Gray out instead" and
    Cancel sit below it. Enter confirms and Esc cancels, which puts the page back as it was.
  - The picker's UI lives in a closed shadow root, so a page's own styles can't break it. What
    gets saved is unchanged. Translated into all four languages.
- `npm run smoke` gained a check that picks an element in Chrome, confirms it, and sees it stay
  hidden after a reload.

## 0.11.161

### Changed
- **Levels and counts agree across Settings.**
  - Filter lists offers the same three levels as Blocking level (Light, Balanced, Strict), with
    the same descriptions. Essential only appears while it's the level in use, so anyone who
    chose it still sees it selected.
  - About showed "309,952 blocking rules" while Filter lists said Moat was using 68,018. Both
    were right: one counts the lists' entries, the other the Chrome rules they're packed into
    since 0.11.155. About now says "filter entries", and Filter lists says "Moat packs its
    309,952 filter entries into 68,018 of them". Updated in all four languages; three preset
    hints nothing used any more were removed.

## 0.11.160

### Changed
- **Settings on a fresh install no longer looks empty or broken.**
  - Overview's week chart shows dashed outlines where the bars will be, instead of seven flat
    lines that looked like data.
  - The Trackers summary says "None yet this week" and what will show up, instead of
    "0 companies · 0 attempts blocked this week". Translated into all four languages.
  - Paused sites and Hidden on pages show a flat empty state with an icon, not a box inside the
    panel.
  - Filter lists shows its lists straight away on desktop, where there's room, instead of
    behind "Show all lists".

### Fixed
- Empty-list messages in Settings were forced to `display: block` by script, which overrode
  their own layout. They now fall back to their stylesheet.

## 0.11.159

### Changed
- **Settings visual polish.**
  - Amber now only marks a real risk, like fingerprinting breaking a CAPTCHA. The search-results
    note ("each hidden batch stays one click away") is reassurance, so it's plain grey now.
  - Setting icons are lighter, so a switched-off row no longer looks disabled.
  - "Import from another blocker" opens with the same chevron as every other expander.
  - Always and never block puts pausing, always block and never block in their own cards, and
    the pause card now says what pausing does.
  - "Pick an element" moved to Hidden on pages, next to the list of what it hides.
  - On Overview, the Blocking level card's links sit at the bottom, level with the chart card.

## 0.11.158

### Added
- **Brand logos in Settings.** People spot a logo faster than a name, so settings that act on a
  particular site now show its logo, and every place that names who receives data shows that
  company's logo before the name.
  - Dim YouTube ads shows YouTube's logo, and Hide sponsored posts shows Instagram's and
    YouTube's. LinkedIn's logo isn't included because LinkedIn asked the icon library to remove it.
  - Sync shows Google on Chrome and Firefox on Firefox, in Backup and sync and in About.
  - About's data flows show GitHub for daily updates and Have I Been Pwned for breach checking.
    On Chrome, the Catch hidden trackers note shows Cloudflare's logo.
  - The marks come from Simple Icons (CC0) and ship inside the extension, so nothing is fetched.
    Each is used unaltered and only beside the name it stands for. GitHub and Have I Been Pwned
    use their white versions, since their brand colours are near-black and would disappear on
    the dark page. Credited in NOTICE.md (`src/options/brandIcons.ts`).

## 0.11.157

### Added
- **"How it works" pictures in Settings.** Every protection and feature now has a small looping
  picture of what it does. You can see a cookie banner answered for you, a video ad faded to gray,
  a sponsored post folded out of a feed, or a cookie stopped between two sites. There are pictures
  for the blocking levels, filter lists, paused sites, hidden elements, your own rules and backups
  too. Each comes with one or two plain sentences, in all four languages.
  - On wide screens (1280px and up) they sit in a side panel that follows the setting under the
    pointer or keyboard focus. Narrower screens get a "How it works" link under each setting
    that opens the same picture in place.
  - They're drawn inline in the page's own colours, carry no words beyond example site names, and
    hold still when your system asks for reduced motion (`src/options/explainers.ts`,
    `explainerPanel.ts`).

### Changed
- **Settings uses the whole window on desktop.** The content column used to stop at about 940px
  against the sidebar, leaving the right side of a wide screen empty. It's now centred in the
  space beside the sidebar, with the picture panel next to it from 1280px, and the footer lines up
  with it. Overview and About, which have no pictures, use the full width. Phones keep the single
  scrolling page.
- Every Settings screen shows its subtitle on its own line under the title. Before, it sat beside
  the title on some screens and below it on others.

## 0.11.156

### Added
- **Daily phishing, malicious-URL and scam lists.** Those three lists were only as fresh as the
  last Moat release. `.github/workflows/security-live.yml` now fetches them daily from the same
  upstream sources the bundled copies come from (malware-filter's phishing and URLhaus lists, and
  jarelllama's scam list), signs them into the live channel as `security-domains.json` (about
  0.5 MB compressed), and publishes without waiting for a review. The extension applies them as a
  few packed block rules next to the bundled ones, only for the security lists switched on in
  Settings (`src/background/liveSecurityRules.ts`).
  - They can only add blocks, in the security band: pausing a site or "Never block" still can't
    unblock a known phishing or malware domain, same as the bundled lists.
  - Guardrails on every run (`src/shared/liveSecurity.ts`): only well-formed host names, never an
    IP address, a public suffix (the first run dropped six, such as dynamic-DNS services that host
    thousands of unrelated sites) or a protected site like google.com or paypal.com. A day where
    a list shrank by more than half, or more than max(5,000, 25%) domains changed, isn't published:
    it opens a pull request for review instead.
  - Checked end to end in Chrome: a domain only in the daily list is blocked as a page and as a
    subdomain script, switching Phishing off in Settings removes it and on restores it, a paused
    site stays blocked, and google.com placed in the list is not blocked.
- Settings' About now lists this download ("Daily updates"); PRIVACY.md and the README say so too.

### Fixed
- The browser-driving checks no longer fail on a network blip while looking up the current Chrome
  for Testing version; they fall back to the newest downloaded build.

## 0.11.155

### Changed
- **Domain rules are packed: 313,889 rules become 71,771, with identical blocking.** 78% of Moat's
  rules were plain "block this domain" rules, one domain each. `scripts/pack-rules.mjs` (part of
  `npm run filters:update`) packs each list's rules that are identical apart from the domain into
  `requestDomains` rules, which match a domain and its subdomains exactly as `||domain^` does.
  Every other rule, and every rule a company is attributed to, keeps its form and id.
  - Proof: `scripts/check-rule-packing.mjs` asks Chrome itself what it would do with 527,066
    requests covering every listed domain, packed vs original: 0 differences. CI runs it on a
    sample every push. Live benchmark: same 130/131 test hosts blocked, same 4 ad slots left.
  - Measured (`scripts/benchmark/rules-cost.mjs`): rules compiled and active 3.1 s â†’ 1.9 s,
    compiled rule index 38 MB â†’ 18 MB, rule files 53 MB â†’ 21 MB, match lookup cost unchanged.
    Live benchmark startup 3.6 s â†’ 1.6 s. Moat now uses 22% of Chrome's shared rule limit
    instead of 94%.
  - Settings keeps showing the lists' filter entries (313,889); the Chrome budget line shows the
    real rule count.
  - Write-up: `docs/research/rule-packing-2026-09.md`.

## 0.11.154

### Added
- **This week's ads / trackers / pop-ups split on the Settings Overview.** Moat now also counts,
  per day and on the device only, how many of the blocks it records were ads, trackers or pop-ups
  (from the same rule matches the popup's tiles use, plus the pop-up firewall's catches). The
  Overview shows the week's split under the total, and "N not sorted" for blocks whose kind isn't
  known, including any from before this version. Kept in the same local usage stats, same 14-day
  retention, never synced or exported.

## 0.11.153

### Added
- **Site icons in Settings lists (Chrome).** Paused sites, the always/never block lists and hidden
  elements show each site's icon beside its name, so a long list can be scanned by logo. They come
  from Chrome's own local favicon cache through the new `favicon` permission: no network request,
  nothing sent. Chrome shows no new install warning for it (checked with
  `management.getPermissionWarningsByManifest`, before and after). Firefox has no equivalent and
  shows the site's first letter instead (`src/options/siteIcon.ts`).

## 0.11.152

### Added
- **Bulk actions on Settings site lists.** Paused sites and the always/never block lists get a
  checkbox per row and a bar with "Select all" and "Resume 3" / "Remove 3". While the list's search
  is in use, Select all takes only the matches. Afterwards the toast offers Undo for the whole
  batch (`src/options/bulkSelect.ts`).

## 0.11.151

### Added
- **Undo after removing something in Settings.** Resuming a paused site, removing an always/never
  block entry, or removing a hidden or grayed-out element shows a toast like "Resumed reddit.com"
  with an Undo button for 6 seconds. Undo puts the entry back through the same messages the
  picker and the add fields use, so managed-policy rules still apply.

## 0.11.150

### Changed
- **Settings screens switch instantly on desktop.** Each panel used to replay a staggered rise
  (up to 0.36 s of delay) on every sidebar click; that animation now only plays when Advanced
  settings opens on the single-page phone layout.

## 0.11.149

### Added
- **Overview, the Settings page's new home on desktop.** This week's total with a 7-day chart and
  today's count, your blocking level with its meter, paused and hidden counts linking to their
  screens, and quick actions (Block an element, Save a backup, Check for filter fixes). Below it,
  the tracking companies Moat stopped this week (formerly the Trackers screen; `#trackers` links
  still land here). All from the counts Moat already keeps on the device; nothing new is
  recorded.

### Changed
- **Sidebar grouped by task:** Overview; Protection (Blocking level, Privacy, Filter lists); Your
  exceptions (Paused sites, Hidden on pages, Always and never block); Settings (Backup and sync,
  About Moat).
- **Nothing said twice.** On a screen with one section, that section's own sentence is the page
  subtitle and its heading block is not repeated inside the card.
- The weekly tracker list shows 5 companies with "Show all", like the other long lists.

### Fixed
- "1 sites" under a tracking company now reads "1 site".

## 0.11.148

### Added
- **Search settings.** A search box in the Settings top bar (press `/` to jump to it) finds any
  screen, setting, level or rule field, in whatever language the page is in. Picking a result
  opens its screen, or on a phone opens Advanced settings if needed, then scrolls to it and
  highlights it for a moment (`src/options/settingsSearch.ts`).
- **"Saved" confirmation.** A small toast when a change you made on the Settings page is stored.
  Background writes never trigger it (`src/options/savedToast.ts`).

### Changed
- **About Moat redesigned.** A header card with the version, rule count and a "Check for filter
  fixes" button (with when they were last downloaded, instead of a bare "lists updated: Never").
  "What leaves your device" is now a list showing each item's current state (On, Off, Always on)
  instead of its install default, with a one-line summary of whether anything is being sent. The
  keyboard shortcut is read from the browser and shown as keys, with a Change button that opens
  the browser's shortcut settings instead of a `chrome://` address you can't click. The links are
  a labelled list.

## 0.11.147

### Changed
- **Settings is a dashboard on desktop.** From 900px wide, a sidebar splits the page into screens
  instead of one long scroll: Protection (Blocking, Paused sites, Hidden on pages), Advanced
  (Filter lists, Privacy extras, Block and allow, Trackers) and Moat (Backup and sync, About Moat).
  Each screen has its own title and one-line summary, and its own link (`options.html#paused`,
  ...), so Back and bookmarks work. Paused sites and Hidden on pages show their counts in the
  sidebar. Advanced settings no longer needs expanding on desktop. Phones keep the single page.
  Every section stays in the page; `src/options/dashboard.ts` only marks which ones the current
  screen shows.

## 0.11.146

### Changed
- **Settings page redesign.** One narrower column, each section's title and sentence above its
  controls, so the page no longer has an empty left half on wide screens.
- **"How much to block" is three plain cards.** Each has a radio, a three-step meter for how much it
  blocks, and a sentence saying exactly what it adds over the level below (Light: ads, pop-ups,
  scam and malware sites; Balanced: plus trackers, link tracking and phishing; Strict: plus cookie
  notices, social buttons, fingerprinting and third-party cookies). They replace the looping page
  animations, which caught in a single frame looked identical for all three levels.
- **Removed the "Moat is on" card beside the title.** Turning Moat off stays in the popup and the
  keyboard shortcut.
- **Long lists stay short.** Paused sites, hidden and grayed-out elements, and the always/never
  block lists show their first 5 entries with "Show all N", and a search box from 8 entries
  (`src/options/longList.ts`).
- **Wording.** The Features intro no longer claims trackers are always blocked (they aren't on
  Light). Hidden elements say "Added today · not seen on a page yet" instead of "Added 0 days ago ·
  hidden 0 times since". The leaked-password note is plain text instead of the warning color.
  Empty lists are one slim note instead of a large dashed box.

### Fixed
- Paused sites in Settings were each drawn as a separate small box: the popup's `ul.site-list li`
  rule in `theme.css` outranked the page's own.

## 0.11.145

### Fixed
- **On a repeat visit, reserved ad slots flashed before being hidden.** Generic hiding rules are
  matched to a page's class and id names after it's parsed, so on a fast or cached page the first
  frames showed the slot. The worker now remembers, per site, the generic rules it matched in the
  top frame (`src/background/genericSelectorCache.ts`) and adds them to the stylesheet applied when
  the next page on that site starts loading. Kept in `storage.session` (in memory, gone when the
  browser closes), so it never becomes an on-disk list of visited sites; capped at 500 sites and
  300 rules per site, reset when Moat's version changes. Measured by the smoke test: 5–8 of the
  first 30 frames showed the slot on a repeat visit before, 1 now.
  - Not fixed: the first page after Chrome restarts an idle worker still shows the slot for about 8
    frames even on a visited site, because the stylesheet can't be applied until the worker is
    awake. Fixing that needs the page's own script to apply remembered rules, which brings back
    page-visible style elements Moat moved away from in 0.11.63. Reported by the smoke test as a
    note.

## 0.11.144

### Changed
- **Only the Balanced rulesets are switched on at install.** The manifest used to enable all 25 and
  Moat trimmed them at startup; now the three that Balanced leaves off (social widgets, cookie
  notices, annoyances) start off (`enabledAtInstall` in `scripts/manifest.ts`, reading
  `PRESETS.standard`), and Moat switches them on at startup for anyone who uses them. Measured over
  five fresh installs each: final rulesets in place 3.96 s → 3.53 s; worker start and memory
  unchanged. The startup gap to uBlock Origin Lite (1.1 s) is Chrome compiling Moat's much larger
  rule set before the worker starts (22 rulesets on Balanced vs uBO Lite's 6), which is also where
  Moat's coverage lead comes from, so this change doesn't close it. Verified: 22 rulesets on a fresh
  install, 25 after turning the extra lists on.

## 0.11.143

### Fixed
- **"Always block" and "Never block" lists silently stopped working after 1,000 domains.** Each
  domain was its own dynamic rule and the list was cut at 1,000 with no message: in the test audit's
  stress run, 2,000 domains produced 1,000 rules and the 2,000th was never blocked. Rules now carry
  up to 500 domains each (`condition.requestDomains`, which covers subdomains exactly like the old
  `||domain^` filter), so a list holds up to 500,000 domains; the organisation-managed block list
  gets the same packing. Verified in Chrome for Testing: 2,000 domains become 4 rules, and the
  first, the last and a subdomain of one in the middle are all blocked. No Settings warning was
  added, since the new limit isn't realistically reachable.

## 0.11.142

### Fixed
- **After heavy browsing the popup and badge showed 0 blocked.** The count came only from Chrome's
  `getMatchedRules`, which allows 20 calls per 10 minutes; Moat spends one or two per page load, so
  after about ten pages in ten minutes every read failed and the numbers fell to 0 (found by the test
  audit's stress run: 30 page loads, then 0 on a page with blocks).
  - New `src/background/liveBlocks.ts` counts, per tab and with no quota, every request Chrome's
    blocking engine refuses (`webRequest.onErrorOccurred`, `net::ERR_BLOCKED_BY_CLIENT`) and every
    ad script swapped for one of Moat's stand-ins (`onBeforeRedirect` to
    `web-accessible-resources/redirects/`). The total and the toolbar badge use it, and the badge
    now updates live (at most twice a second per tab).
  - Block times are kept per tab, so the new page's first blocks survive when Chrome reports them
    before the "new page" event reaches the worker (a race the smoke test caught).
  - The ads/trackers/pop-ups tiles still come from the rules that matched. When they lag behind the
    total, the popup says so: "N not sorted yet" (en/es/fr/de).
  - The late 8-second recount is skipped once 15 of the 20 calls are used, leaving room for popup
    opens.
  - New smoke check: 25 quick page loads, then the popup must still count the page (3, as before
    the quota ran out).

## 0.11.141

### Fixed
- **Pages that keep adding content (feeds, infinite scroll) cost far more CPU with Moat on.** Nine
  generic `:has()` selectors from AdGuard's lists sat in the stylesheet injected into every page,
  and Chrome re-checks `:has()` on every DOM change. All nine target a rare Google AMP ad layout.
  They're now left out of the always-on set at build time (`withoutCostlyAlwaysOn` in
  `scripts/lib/genericTokenIndex.mjs`), and `validate-rules.mjs` fails if one comes back.
  Site-specific `:has()` rules are unaffected. On a page adding 5,000 elements: main-thread work
  1.19 s before, 0.36 s after (0.14 s with no blocker); restyling 0.82 s before, 0.11 s after; every
  late-added ad still hidden. Found by the test audit (`docs/research/test-audit-2026-09.md`), and
  the likeliest cause of the slowness reported on LinkedIn's feed.

## 0.11.140

### Fixed
- **On plain-http pages, Moat's page bridge crashed before doing anything.** `bridge.ts` built its
  guard token with `crypto.randomUUID()`, which only exists on secure (https) pages. On http
  sites the pop-up firewall never reported what it caught, pausing never switched the in-page
  guards off, and the fingerprint guard never got its settings. It now uses `getRandomValues()`
  (`src/shared/randomToken.ts`), which works everywhere. Found by the new smoke test.
- **Moat switched off bot-check tokens and Google sign-in on every site.** Three header rules in
  AdGuard's lists append `Permissions-Policy: private-state-token-redemption=()`,
  `private-state-token-issuance=()` and `identity-credentials-get=()` to every page. Permissions
  policy is inherited by frames, so Private State Tokens (anti-fraud tokens that let a browser
  already proven human skip repeat bot checks) were also off inside Cloudflare's challenge frame,
  and FedCM ("Sign in with Google" prompts, used by LinkedIn and Glassdoor) was off on the page.
  `scripts/lib/siteBreakingHeaderRules.mjs` now removes just those three when the lists are
  built. The ad-tech ones (ad auctions, interest groups, Topics) stay. Measured in Cloudflare's
  real Turnstile frame: `allowsFeature("private-state-token-redemption")` was false with Moat, true
  now. Reported as Cloudflare checks getting stuck on Glassdoor; the live challenge was too
  unpredictable to prove this was the whole cause, since Cloudflare also challenged the test
  browser without Moat after repeat visits.
- **cnn.com's video player hammered a blocked request about 280 times a second.** With
  `cdn-media.brightline.tv/config/` blocked, the player re-requested it 5,673 times in 20 seconds.
  A new first-party ruleset in the Ads group (`ruleset_ads-extra`, from
  `scripts/lib/retryLoopStubRules.mjs`) answers it with an empty JSON stand-in instead, so the
  player gets a valid reply and stops. Verified on cnn.com: 5,684 blocked requests in 20 seconds
  before, 12 after. (CNN's ad-stitched live stream, `media.max.com/*/main.mpd`, stays blocked; that
  is AdGuard's deliberate rule.)

### Added
- **`npm run smoke`: live checks in a real Chrome, now part of CI.** Local test pages served under
  real hostnames (Chrome's `--host-resolver-rules`), so Moat's real rules apply while the pages stay
  fixed: generic element hiding, blocked ad requests, empty ad-box collapse, the first painted
  frames, an advanced `:has-text` rule on athlonoutdoors.com, the popup count and width (including
  a long hostname), pausing and unpausing, "Never block", the cookie rejector's script following
  its switch, the retry-loop stand-in, no script errors on http pages, and a service-worker cold
  start, plus a check that bot-check tokens and Google sign-in stay allowed in the page and its
  frames. 29 checks.
  - Known and reported every run as a note, not a failure: generic hiding arrives after the page
    is parsed (the content script asks the worker which token-matched rules apply), so a fast page
    can paint a reserved ad slot first. Measured: 6 to 8 of the first 30 frames on a repeat visit
    to a cached page, 8 to 10 on the first page after Chrome restarts an idle worker (roughly 100
    to 170 ms). Site-specific rules are injected at commit time and aren't affected.

## Unreleased

### Changed
- **New Chrome Web Store images, built from real captures.** The old set was hand-built mock-ups
  with placeholder boxes and made-up numbers, and showed the Settings page from before 0.11.127.
  - Five screenshots: ads disappearing on weather.com, the privacy promise with weather.com's
    real requests, the popup hanging from its toolbar icon, a cookie banner rejected on gov.uk,
    and pausing Moat on a site. A new promo tile and marquee follow the store's guidance: saturated
    color, almost no text, readable at half size.
  - Designed for how the store shows them, measured on five competitor listings: screenshots at
    584×365, promo tiles at 208×133.
  - `npm run store:capture` retakes the captures from live sites with the current build (the popup
    at 2×, stacked from 200px bands because popup windows reject device-scale emulation), and
    `npm run store:build` turns them into the store images. The Chrome for Testing lookup that
    `check-chrome-load.mjs` had is now shared in `scripts/chrome-for-testing.mjs`.

## 0.11.139

### Fixed
- **The popup and toolbar badge undercounted on ad-heavy pages.** They read Chrome's list of
  matched rules once, when the page fired its load event, but most ads load after that. On
  weather.com 7 requests had been blocked at the load event and 23 within twelve seconds; the
  popup said 8.
  - The active tab now gets a second read 8 seconds after load, and the popup reads again when it
    opens. `getMatchedRules` allows 20 calls per 10 minutes (calls tied to a user gesture are
    exempt), so the late read is for the active tab only; if a read fails, the last numbers stand.
  - The weekly usage stats and Athena security events add up whatever they're given, so each read
    now records only what's new since the last read of the same page (`src/shared/statsDelta.ts`).
    That also fixes the weekly totals, which had the same undercount.
  - Verified in Chrome for Testing: weather.com's badge goes from 8 to 20 without opening the
    popup, and the popup shows 22 (3 ads, 18 trackers, 1 pop-up) against 23 blocked requests in
    Chrome's own network log. forbes.com: 21 in the popup, 20 in the log.

## 0.11.138

### Added
- **A first-run tour.** A tab opens once, right after a fresh install, with four short steps:
  1. **Moat is already on.** Real before/after screenshots of weather.com and forbes.com, loaded
     in Chrome with and without Moat. A switch flips between the two.
  2. **How Moat works.** weather.com's real requests, one by one: the page and its maps load;
     doubleclick, rubiconproject, amplitude, newrelic and three others are stopped.
  3. **Pin it.** Steps for Chrome or Firefox (detected), a practice toolbar to click, and a status
     box that reads the browser's real pin state (`action.getUserSettings`, live on Chrome 130+
     through `onUserSettingsChanged`). It says "Already pinned" when the browser pinned Moat on its
     own, which Chrome for Testing 154 already does. Where the browser can't say, the box is hidden.
  4. **Meet the popup.** weather.com's real counts: 27 blocked, 4 ads, 22 trackers, 1 pop-up.
  - Protection never waits on the tour. Closing it early changes nothing.
  - It doesn't open on updates, or when an organization installed Moat through policy
    (`installType` "admin"). Those users still get the popup's one-line first-run card.
  - All text is in English, Spanish, French and German.
  - Verified in Chrome for Testing: the tab opens on install, every step renders at 1280×800 and at
    phone width, the pin status reads the real browser state, and "Start browsing" closes it.
  - Research and measurements: `docs/research/first-run-tour-2026-09.md`.

### Removed
- **The Welcome panel in Settings.** The tour replaces it. Settings now opens straight to settings.

### Fixed
- **The render tests' invisible-text check skipped every theme color.** Colors set through CSS
  variables resolve to hex (`#6f9be0`), and the checker only read `rgb()`, so it treated them as
  "no background". It reads hex now, and caught a grey-on-blue number in the new tour's popup
  illustration straight away.

## 0.11.137

### Added
- **CI now checks that Chrome will actually load Moat.** `web-ext lint` only validates Firefox,
  so Chrome-only rejections passed CI green. That's how Chrome refused the whole extension from
  0.11.31 to 0.11.37. `npm run check:chrome-load` (`scripts/check-chrome-load.mjs`) loads
  `dist/chrome` into Chrome for Testing and fails unless the service worker starts, the version
  matches `package.json`, rulesets are enabled, and the popup, options and logger pages open with
  no script error. It runs in CI, the release workflow and the store-publish workflow.
  - Tested both ways. Re-adding the old `"additionalProperties": false` to `managed_schema.json`
    fails it with Chrome's own "Invalid type for attribute 'additionalProperties'" error, and so
    does a thrown error in `popup.js`. The unmodified build passes.
  - New dev dependencies: `puppeteer-core` 25 and `@puppeteer/browsers` 3 (the 24/2 releases pull
    in a vulnerable `extract-zip`). Chrome for Testing downloads into the gitignored `.cache/`.

### Changed
- **Spanish, French and German caught up with the English copy.** Eight strings still carried
  wording the English had since dropped: "Protection activated" for the master switch, "domains"
  where the hints now say "sites", "only..." and "the Standard level blocks..." in the preset
  hints, a `--` dash, and "breaches" in the leaked-password warning. Found by comparing, per key,
  when the English last changed against when each translation did. The "grayed out" hint now uses
  the same word the rest of each translation already uses.

## 0.11.136

### Changed
- **Cookie banners are rejected by default on new installs.** The store listing already said Moat
  auto-rejects them, but the setting shipped off. It's now on for fresh installs. Known sign-in
  domains still skip it (so a "reject" click can't break a login flow), and it can be turned off
  in Settings or per site from the popup.
  - Existing installs keep their current setting. Saved settings can't tell "chose off" apart from
    "never touched", so Moat doesn't flip it for anyone who already has it.
  - Verified in Chrome for Testing on a fresh profile with no settings changed: the consent
    rejector registers at startup, and GOV.UK's banner is gone with the cookie policy left at
    essential-only. Without Moat the same banner shows.
  - README and the marketing site no longer describe it as opt-in.

## 0.11.135

### Fixed
- **Long hostnames wrapped mid-word in the popup** ("www.theguardian.co" / "m"). The hostname
  could break at any character. It now breaks only after a dot ("www.theguardian." / "com"),
  still clamped to two lines, in both the site card and the "Paused on" banner. A single label
  too long for a line still breaks inside itself, as a last resort. Checked in Chrome for Testing
  on theguardian.com, a four-part hostname and a very long single label.

## 0.11.134

### Fixed
- **The popup counted things that weren't blocked.** It counted every rule Chrome reported as
  matched, including rules that only add a header or allow a request. Seven such rules match on
  every page load: five AdGuard `Permissions-Policy` rules (turning off ad-auction and Topics
  features), one more from the Popups list, and Moat's own Sec-GPC header. So a page that loads
  nothing, like example.com, showed "6 blocked / 5 trackers".
  - `filters:update` now writes `rules/dnr/uncounted-rules.json`: every rule that matches without
    stopping a request (10,628 of them: allow exceptions, header edits, `$removeparam` URL
    cleaning). The popup tiles, the Filter Lists "matched" line, the company breakdown and
    Athena security events all skip those. Blocks and ad-script stand-in redirects still count.
    `validate-rules.mjs` checks every listed id exists.
- **A page could inherit the previous page's count.** Chrome returns a tab's matches from the
  last few minutes, previous pages included. An ad-heavy site's late requests showed up on the
  page that replaced it. The count now only asks for matches since the current page committed.
  Verified in Chrome for Testing: example.com shows 0, both on a fresh tab and right after
  theguardian.com (which shows 7).

## 0.11.133

### Fixed
- **"Never block" couldn't unblock sites that 84,208 bundled rules covered.** Its allow rules ran
  at priority 2. AdGuard's `$important` ad/tracker rules (up to 1,100,201) and most of the
  security lists outranked that, so adding one of those sites did nothing.
  "Never block" now runs at 1,200,000: above every bundled ad, tracker and annoyance rule, below
  the security lists. Known phishing, malware and scam domains still can't be unblocked this way.
  The Settings hint says so in all four languages.
  Verified in Chrome for Testing: `arx8x.net` (blocked by an `$important` ads rule) goes from
  blocked to allowed once it's on "Never block". A phishing-list domain on "Never block" stays
  blocked.

## 0.11.132

### Fixed
- **Pausing a site never stopped network blocking.** Since the first version, pausing only
  switched off the content scripts (element hiding, the popup guard in the page). No
  declarativeNetRequest rule ever mentioned paused sites, so ads and trackers stayed blocked on
  them. Settings promised that pausing lets everything load. Verified in Chrome for Testing
  before the fix: doubleclick and google-analytics were blocked on a paused site.
  - A paused site now gets one `allowAllRequests` rule for its pages and iframes, covering all
    paused sites and their subdomains in a single rule.
  - **Known phishing, malware and scam domains stay blocked on paused sites.** Rule priorities are
    now arranged in bands (`src/shared/rulePriorities.ts`): bundled ad/tracker/annoyance rules,
    then "Never block", then pause, then the security lists, then enterprise policy.
    `update-filters.mjs` moves every security ruleset up by 2,000,000, keeping each list's own
    order. `validate-rules.mjs` fails the build if any bundled rule falls outside its band.
  - Side effect: an allow exception in an ad list can no longer override a phishing or malware
    block.
  - An organisation's managed block list and Athena policy rules now sit at the top band, so
    neither a paused site nor a user's allow entry can reopen them.
  - Verified in Chrome for Testing: on a paused site the tracker loads, the ad request goes out,
    and a phishing-list domain is still blocked. After resuming, all three are blocked again.
- Settings now says what pausing does: ads and trackers load normally, known dangerous sites stay
  blocked (en/es/fr/de).

## 0.11.131

### Fixed
- **"Catch hidden trackers" had never worked on Chrome, and only half-worked on Firefox.** Both
  paths skipped any request with `frameId === 0`, meant to skip page navigations. But frameId 0
  means "made in the top-level frame", so every script and image the main page loads was
  skipped. Only requests inside iframes were ever checked. The Chrome path also required
  `details.documentUrl`, which Chrome's webRequest doesn't have. A top-page request there carries
  only `initiator` (checked in Chrome for Testing 154), so it returned early every time.
  The new `pageHostnameForRequest` skips only real navigations (`type === "main_frame"`) and
  reads the page from `documentUrl`, falling back to `initiator`.
  Note for privacy: Chrome users who turned this on now really send candidate hostnames to
  Cloudflare's DoH resolver, as PRIVACY.md always described.
- **Uncloaking now skips paused sites.** It used to resolve and block on them. On Chrome that
  also means a paused site's hostnames are never sent to the DoH resolver.

### Changed
- **Disguised trackers are now checked against Moat's own lists too, the way uBlock Origin does
  it.** A disguised subdomain is blocked when its real address is on AdGuard's CNAME list **or**
  is already blocked by Moat's tracker or ad lists (106,377 + 52,191 domains, in the new
  `rules/uncloak-domains.json`). Only lists you have on count, so turning Trackers off turns this
  off too. Example checked live: `dii3.bitiba.nl` points at Adobe's `zooplus.tt.omtrdc.net`. That
  address isn't on AdGuard's list, but Moat's tracker list blocks `omtrdc.net`, and Chrome for
  Testing now adds a block rule for it.
  The 3.7 MB file only loads while the opt-in setting is on, and costs about 11 MB of memory in
  the background worker.
- Both paths share one loader (`cnameDestinations.ts`) instead of two copies. New tests cover the
  Firefox listener, which had none, plus the Chrome listener with the real Chrome request shape.

## 0.11.130

### Fixed
- **Every fresh Chrome install lost its tracker lists.** Chrome allows one extension about
  330,000 static rules. The fresh-install preset (Standard) needed 345,378, so Chrome dropped
  the three tracker rulesets and the popup showed "Some filter lists are off" on first open.
  The cause was the oisd community list (56,265 rules). It was added after the presets and never
  added to them, and a group no preset mentions reads as on. So it ran in every preset,
  uncounted.
  - The build now drops oisd domains the `ads` lists already block outright (35,589 of 56,333).
    Only `ads` is used, because it's on in every preset. Standard is now **309,840** rules, and
    even Strict (every list) fits at 313,775.
  - One real difference: oisd rules also blocked typing one of those ad domains straight into
    the address bar, and the ads rules don't. Ads loaded by pages are blocked exactly as before.
  - oisd is now an explicit group in every preset, so turning it off shows as a custom mix.
  - `scripts/validate-rules.mjs` prints each preset's rule total. It fails the build if Standard
    goes over 320,000, so a weekly filter refresh can't quietly bring this back.
  - Verified on a brand-new Chrome for Testing profile: all 21 Standard rulesets on (trackers
    included), no dropped groups, 20,160 rules of headroom, and no limit notice in the popup.

## 0.11.129

### Changed
- **CNAME uncloaking now uses AdGuard's maintained list instead of NextDNS's removed one.**
  The source is [AdguardTeam/cname-trackers](https://github.com/AdguardTeam/cname-trackers)
  (MIT), `combined_original_trackers_justdomains.txt`. It was last updated 2026-09-14.
  The list grows from 35 to 95 tracker domains. Every one of the old 35 is still matched:
  33 are in AdGuard's list, and the other two (`hs.eloqua.com`, `k.madmetrics.com`) are kept
  from NextDNS's final copy. It applies to both the Firefox uncloaking and the Chrome DoH path.
  The build refuses a list under 50 domains or with entries that aren't plain hostnames.
  If the file can't be reached, the committed copy from 0.11.128 is still used.

## 0.11.128

### Fixed
- **Every build failed after NextDNS's CNAME-cloaking list disappeared.** On 2026-09-25 the
  `nextdns/cname-cloaking-blocklist` repo started returning 404 on GitHub, for the repo page and
  the raw file. The rest of the NextDNS organisation is still up, and its own `nextdns/metadata`
  README still links to the repo. `npm run filters:update` runs on every CI push and in the
  weekly refresh, and it stopped at that download.
  The last good copy (35 domains) is now committed at `rules/cname-cloak-destinations.json`.
  It is identical to the Internet Archive's 2026-07-20 capture of the upstream file.
  `fetchAndVendor` takes an optional `snapshotFile`. When the source can't be reached, it builds
  from that copy and posts a warning on the CI run. It still fails when the source answers with
  content that doesn't parse or validate, since that needs a person to look at it.
  The Firefox "Catch hidden trackers" feature keeps the same list it has shipped since July.

## 0.11.127

### Changed
- **Settings is now one calm page instead of six tabs and side drawers.** The main page shows
  only what most people change: the master switch with today's count, "How much to block"
  (Light, Balanced, Strict), four features (cookie banners, dim YouTube ads, sponsored posts,
  leaked passwords), sites you've paused and things you've hidden. Each level card plays a
  short loop of what it removes. The motion stops when reduced motion is on.
  Everything else sits behind one "Advanced settings" button that opens in place: filter lists,
  privacy extras, block and allow, trackers, backup and sync, and About Moat. Nothing was removed.
- **Plainer wording across Settings** in all four languages. For example, "Say no to cookie
  banners", "Keep your IP address private", "Sites you've paused". Standard is now called
  **Balanced** and Lite is called **Light**.
- The oisd list is now named "Community blocklist (oisd)" instead of "Community blocklist -- oisd".

### Fixed
- **The first-run welcome and the Settings page showed at the same time.** A `display: flex`
  rule overrode the `hidden` attribute on the page shell. `[hidden]` now always wins.
- **About Moat said filter fixes came from "Moat's update server".** There is no such server.
  They are one small signed file on GitHub Pages, and the table now says that.
- The About page's rule count and the Filter lists budget line now share a single number.

## 0.11.126

### Security
- **Live-update manifest signing is now actually on.** The Ed25519 public key has shipped since
  0.11.81, but no `live/manifest.json.sig` was ever published, so every client ran the live
  channel on SHA-256 hashes alone and trust rested on the GitHub account, not the offline key.
  The signature is now committed and deployed to GitHub Pages with the rest of `live/`.
  `update-live-manifest.mjs` keeps an existing `.sig` when it still verifies against the shipped
  public key, so CI, release, publish, and fork-PR runs don't need the private key. Only
  `filter-refresh.yml`, the one workflow that changes `live/*.json`, is given
  `LIVE_SIGNING_PRIVATE_KEY`. A live file that changes without the key still fails the run.

### Fixed
- **The weekly filter refresh failed every Monday** at PR creation ("GitHub Actions is not
  permitted to create or approve pull requests"). The repo setting is now on and documented in
  `docs/RELEASING.md`.
- **The store listing had no justification for `browsingData`**, added with the popup's "Clear
  site data…" button. README and PRIVACY.md already disclosed it. The CWS permission table in
  `docs/store-listing.md` now does too, and its privacy-policy URL points at PRIVACY.md itself
  instead of the landing page.
- **jsdom render tests timed out under a loaded full-suite run** on slower machines (5s default,
  a cold page-module import per test). The popup, options and logger render tests now allow 20s.

## 0.11.125

### Fixed
- **The remaining deferred audit items, actioned.**
  - **3 genuine content gaps found and fixed among 26 orphaned i18n keys** (defined, translated,
    referenced nowhere) discovered while fixing the master-toggle subtitle earlier: "Hidden
    elements" had no section heading at all, unlike its "Dimmed elements" sibling right below it
    (both now have matching headings + hints); "Individual filter lists" had no explanatory hint
    below its heading (now does -- clarifies that changing any one list switches you to Custom
    filtering level); the merged camera/mic/location permission-guard row had a title and chips
    but no description at all (now has one). All three keys already existed, translated into all
    4 locales, clearly written for these exact spots -- just never wired into the markup. The
    other 22 confirmed as genuine rename/redesign cruft (a `*ToggleHint` superseded by a
    `*DrawerDesc` key elsewhere, three now-merged per-permission rows from before the chip-based
    redesign, etc.) and removed from all 4 locales. 4 filter-list category keys
    (`categoryAds`/`categorySecurity`/`categoryAnnoyance`/`categoryCore`) left in place,
    unreferenced -- they look like an intended-but-unbuilt "group filter lists by category"
    feature, not simple cruft, and building that UI blind (no live browser this session) isn't
    something to guess at.
  - **Popup design-token consolidation**: found the popup's separate token set is a deliberate,
    documented local design (translucent glass-surface overlays for a popup, vs. the shared
    page design system's opaque cards) rather than an oversight -- confirmed by checking whether
    each "duplicate" token actually resolves to the same value: only one truly did
    (`background: #1b191d` was a literal duplicate of `--bg`, now references it directly). The
    rest -- different alpha-blended surface colors, a deliberately borderless full-width button
    style for the action list -- would require an unverifiable visual redesign to merge, so left
    alone rather than guessed at.
  - **Sync-toggle destination note reworded** without changing any fact it discloses: "Moat has no
    server, so it can't delete them for you" (frames the lack of a server as an inability) becomes
    "...since Moat has no server of its own to hold or delete them" (frames it as the same
    structural fact, just not phrased as a shortcoming) -- matches PRIVACY.md's already-neutral
    register for the same disclosure.
  - **Live-filter-source provenance tracking, implemented.** New tracked `rules/live-filter-
    source-provenance.json` records a SHA-256 + item count for each of the 3 live-fetched sources
    (jarelllama/Scam-Blocklist, Peter Lowe's list, oisd) on every `filters:update` run, and the
    script now logs `first run`/`unchanged`/`CHANGED` per source. This makes the *fact* that one
    of them changed visible in the weekly filter-refresh PR's diff, even though the actual
    expanded rule content still can't be (it's tens of thousands of domains, not something to
    commit). Does not and cannot make builds byte-for-byte reproducible across time -- these
    sources update daily upstream by design, so that's an inherent tradeoff of using live-updated
    lists at all, not a bug; `docs/RELEASING.md` now says so plainly instead of just "known gap."
  - **Store screenshot staleness -- not attempted.** Confirmed `store-assets/*.html` are
    deliberately stylized promotional composites (a fake browser chrome, a simplified single-button
    popup), not literal screenshots -- editing their copy without being able to render and see the
    result risks making them worse, not better. No live browser/rendering capability was available
    this session to verify a change here, so this is left for a session where that's possible.

## 0.11.124

### Fixed
- **Dev-dependency CVEs, all 5 resolved (0 vulnerabilities now, was 5: 1 moderate, 4 high).**
  `npm audit`'s suggested fix for the `web-ext`/`addons-linter` chain was actually a downgrade to
  `web-ext@5.5.0` from the already-latest `10.6.0` -- a real regression, not a fix, so that path
  was rejected. Instead:
  - `vite` bumped from `5.4.x` to `8.3.0` (also fixes `esbuild`'s moderate CVE, pulled in
    transitively). This is genuinely load-bearing, not just a vitest peer -- `scripts/build.mjs`
    calls Vite's `build()` API directly to produce the shipped extension. Vite 8 requires
    `esbuild` as an explicit separate dependency now (previously bundled transitively); added it
    directly. Verified end to end after the bump: `npm run typecheck`, `npm test` (1032 tests),
    `npm run build` (both targets -- confirmed the output is genuinely minified and correctly
    sized), `npm run zip` (produces valid, correctly-sized packages), `npm run lint:firefox` (same
    4 pre-existing warnings, no new ones), and `--watch` dev mode all still work correctly. As a
    side effect, `vitest`'s own previously-separate nested `vite` copy now dedupes to this same
    version, resolving an `ELSPROBLEMS`/invalid-tree warning `npm ls` was already flagging before
    this change.
  - `image-size` (a transitive dependency of `web-ext` via `addons-linter`, vulnerable to two
    infinite-loop DoS advisories in `<=2.0.2`) pinned to `^2.0.4` via a new `overrides` entry,
    since `web-ext`'s own dependency pin hasn't caught up yet.

## 0.11.123

### Fixed
- **5-team audit fixes, batch 6: test coverage for the two highest-traffic untested files.**
  - **`background/index.ts`** (603 lines, ~35-case message router, the single highest-traffic
    file in the extension) had zero test coverage, and unlike most other untested files in this
    codebase, it kept real validation logic inline instead of delegating to an already-tested pure
    module -- `isValidMessageString`, `isHostnameSelectorHits`, and the `record-usage-signal`
    count-clamping logic. Extracted to new `background/messageValidation.ts`, now with 20 direct
    unit tests covering boundary values (exactly-at-cap, one-over-cap, `NaN`, wrong types).
  - **`popupGuard.ts`** (the popup/redirect-firewall safety net) had no test coverage at all, and
    a real evasion: a redirect deliberately delayed to land at/after the 4-second watch window's
    expiry sailed through unchecked -- the `onUpdated` handler checked whether the watch had
    expired *before* ever looking at the URL that arrived in that same event, so an expiring
    update discarded its own URL unread. Malvertisers already use exactly this delayed-redirect
    technique against short heuristic windows. Fixed to check the arriving URL even on the
    update that finds the watch expired (still stops watching afterward either way -- this closes
    the one-event gap at the boundary, not extends the window), and added 7 new tests with a
    real event-capturing mock (not the existing no-op stub) that actually fire
    `webNavigation.onCreatedNavigationTarget`/`tabs.onUpdated`/`tabs.onRemoved` and verify
    behavior, including a fake-timers regression test for the exact delayed-redirect scenario.

## 0.11.122

### Fixed
- **5-team audit fixes, batch 5: process/docs + managed-policy hardening.**
  - **`docs/RELEASING.md` and `filter-refresh.yml`'s PR body no longer overclaim what's
    reviewable.** Both previously implied the weekly automated PR's diff covers "the rule delta"
    -- it only ever covers the small, tracked `live/*.json` slice, since `rules/dnr/` and
    `rules/redirect-resources/` (the ~349,000-rule bulk of the ruleset, regenerated from
    `@adguard/dnr-rulesets` plus three live-fetched third-party sources) are gitignored and
    invisible to `git diff` no matter how much their content shifts. Also documents the resulting
    reproducibility gap: those three sources aren't pinned by `package-lock.json`, so a rebuild
    from an identical tag isn't guaranteed to produce identical output. Not fixed in this batch --
    genuinely needs either content-hash pinning or moving those fetches into the reviewable PR
    flow -- just no longer misdescribed as already covered.
  - **`applyManagedOverrides` now validates the shape of `managedFilterGroups`/
    `managedCustomBlockedDomains` at runtime instead of trusting an unchecked cast.**
    `getManagedPolicy()` casts whatever `browser.storage.managed.get()` returns straight to
    `ManagedPolicy` with no runtime check; Chrome/Firefox validate against `managed_schema.json`
    before the extension ever sees a value, but that's a platform guarantee, not a guarantee about
    this function's own inputs. The dangerous case: a wrong-typed `managedCustomBlockedDomains`
    (a string instead of an array) previously would have been spread character-by-character into
    the block-list (`[...someString]` spreads individual characters), silently corrupting it with
    garbage single-character entries rather than throwing or no-oping. Now ignored outright if it
    isn't genuinely a string array (or `managedFilterGroups` isn't genuinely a boolean record),
    covered by new tests for both malformed shapes plus a "one field malformed doesn't stop
    `forceEnabled` from still applying correctly" case.

## 0.11.121

### Fixed
- **5-team audit fixes, batch 4: networking/privacy.**
  - **PRIVACY.md now discloses the enterprise Athena integration's inbound policy fetch.** Item 5
    previously only described the outbound event-reporting side; it never mentioned that the same
    integration also periodically *receives* a signed domain-block policy from the organization's
    own Athena instance. Purely a documentation gap (the fetch itself was already
    signature-verified before use) but a real one -- PRIVACY.md's own stated goal is to "disclose
    every case where Moat's own code talks to a network at all."
  - **Every real third-party/network `fetch()` call in the codebase now sets `referrerPolicy:
    "no-referrer"` explicitly** (the live-update channel, HIBP breach check, Cloudflare DoH
    lookup, and all three Athena enterprise endpoints) -- previously relying on default browser
    referrer behavior, which is low-risk but not zero-cost to state explicitly for requests
    already designed to minimize what a third party learns. Calls that only ever fetch a bundled
    local `browser.runtime.getURL(...)` resource (verified: none of them reach the network at
    all) were left alone.
  - **The live-update signature-verification gap is now diagnosable, not fixed outright.** A
    public signing key is already baked into this build, but `live/manifest.json.sig` isn't
    actually published in production yet (confirmed via a direct fetch: 404) -- so treating a
    missing signature as a hard rejection today would break the live-update channel for every
    installed copy, and a real attacker capable of tampering with the manifest could just as
    easily fake the same 404 for the signature endpoint, so that specific "reject on missing
    signature" fix wouldn't have closed the gap anyway without the signing pipeline actually
    running in production first (a `LIVE_SIGNING_PRIVATE_KEY` CI-secret / operational step, not a
    code change). `LiveUpdateStatus`/`YoutubeQuickFixesStatus` now record
    `signatureExpectedButMissing` so this is visible via `getLiveUpdateStatus()` instead of
    completely silent, without changing accept/reject behavior. Revisit once the signing pipeline
    is actually live (see `docs/RELEASING.md`'s "Live-update channel" section).

## 0.11.120

### Fixed
- **5-team audit fixes, batch 3: UI/UX.**
  - **Backup tab's "Restore from a file" now actually does what its own copy claims.** The row
    has always said "You'll see what changes before it applies" -- the code applied the imported
    file immediately, with no preview, contradicting its own promise on the single most
    destructive action in the product. Choosing a file now validates it client-side, shows a real
    summary of which categories would change (protection settings, custom rules, site exceptions,
    filter list choices, sync setting -- or "nothing would change" if the file matches current
    settings), and only applies it once "Apply this import" is clicked. New, unit-tested
    `shared/settingsDiff.ts` computes the summary.
  - **Popup's "Clear site data…" button** now carries a caution-colored triangle icon at rest
    (color plus an icon, not color alone, matching this codebase's own "state must not depend on
    hue alone" bar), so it's visually distinguishable from the two harmless buttons next to it
    before a user has already armed its two-click confirm.
  - **Options page's tab rail** now has full ARIA tabpanel wiring (`role="tabpanel"`,
    `aria-labelledby`, matching `aria-controls` on each tab button) and real Up/Down/Home/End
    keyboard navigation between tabs, matching the WAI-ARIA vertical-tablist pattern the markup
    already imitated the static shape of. Covered by new jsdom-based tests that actually simulate
    keydown events and assert the right panel becomes visible, not just that attributes changed.
  - Removed an unexplained "the same one Tor Browser uses" reference from the Firefox
    fingerprint-protection toggle's description -- accurate but liable to make a non-technical
    user think the feature is "for hackers" rather than a reassuring, mature privacy feature.
  - The Protection tab's master on/off switch now has a one-line subtitle clarifying it's global
    ("Turn all blocking on or off, everywhere"), distinguishing it from the popup's separate
    per-site pause toggle, which has no persistent label of its own. This reused an
    already-translated `optionsMasterToggleHint` message key that existed in all 4 locales but
    was never actually wired into the page -- a mirror-image of batch 2's gap (markup referencing
    a key that doesn't exist), worth noting for a future pass: a scan for message keys defined but
    never referenced anywhere in `src/` found roughly two dozen more, left untouched pending
    review since deleting real UI copy is a different risk than adding a missing key.

## 0.11.119

### Fixed
- **5-team audit fixes, batch 2: i18n completeness.** The UI/UX audit found that a third of
  `options.html` (the entire Welcome/onboarding panel, Backup tab, and About tab) and all 16
  `data-i18n` keys in `logger.html` referenced message keys that didn't exist in
  `en/messages.json` at all -- they only ever rendered via `applyStaticI18n`'s missing-key
  fallback (meant for typo recovery during a migration, not as a substitute for real keys), and
  `localeParity.test.ts` couldn't catch it since that test only ever diffs locale files against
  each other, never against actual markup usage. All 82 missing keys (66 in options.html, 16 in
  logger.html) added to all 4 locales (en/de/es/fr) with real translations, preserving the
  existing English copy exactly. `localeParity.test.ts` now also scans every shipped HTML page's
  `data-i18n`/`data-i18n-placeholder`/`data-i18n-aria-label` usage against `en/messages.json`
  directly, so this exact class of gap fails CI instead of silently falling back forever.

## 0.11.118

### Fixed
- **5-team audit fixes, batch 1: correctness/crash/race bugs.**
  - Two prototype-collision crash bugs found by adversarial QA testing: a hostname of `constructor`
    (a plausible bare LAN/intranet hostname) crashed the migration-import parser
    (`shared/filterListImport.ts`), the element-picker's save path (`background/settings.ts`'s
    `addSelectorRule`/`removeSelectorRule`), and the migration-import merge
    (`importCustomRules`) -- all three read a hostname-keyed plain object with `obj[hostname] ??
    fallback`, which resolved through to the inherited `Object.prototype` member instead of
    falling back, and calling an array/Set method on that threw with zero user feedback (the
    element hid locally but the rule silently never persisted). `filterListImport.ts` now uses a
    `Map` internally; `settings.ts` uses `Object.hasOwn` guards.
  - `filterListImport.ts` also now enforces real per-line and total bounds on cosmetic-rule
    domain counts and individual domain/selector string lengths -- previously only line count was
    capped, so one crafted comma-separated line could produce 200,000+ hostnames.
  - A settings toggle wired to a field outside `SETTINGS_PATCH_ALLOWED_FIELDS` used to typecheck
    and build fine, then silently fail to persist forever (the checkbox visibly reverts right
    after every click, with no error anywhere) -- `ProtectionDef.settingKey` is now typed as the
    narrower `SettingsPatchField` instead of `keyof Settings`, so a future mistake here is a
    compile error at the toggle's own definition, not a runtime mystery.
  - `seedFromSyncIfEmpty()`/`applyFreshInstallDefaults()` used to read-then-write
    `storage.local` directly, outside the single-file write queue every other settings mutation
    goes through -- a real user toggle in the first few seconds after install could silently lose
    to one of these two overwriting the whole stored blob moments later, with no conflict signal.
    Both now funnel through the same queue.
  - `scripts/lib/pruneRedundantRules.mjs` tracked redundant rules by `rule.id`, so an upstream
    id-collision (two distinct rule objects sharing an id) would silently drop an unrelated,
    non-redundant rule too -- now tracks by object identity instead.
  - An oversized "Add blocked/allowed domain" input used to clear the field and re-render the
    list as if the add had succeeded, while the background silently rejected it -- the field now
    shows a real reason and isn't cleared on failure, and `normalizeHostname` now rejects
    obviously-oversized input locally (`new URL()` itself enforces no hostname length limit at
    all) instead of round-tripping to the background just to fail there.

## 0.11.117

### Fixed
- **Release-readiness audit findings** (Chrome Web Store / Firefox AMO submission prep):
  - README's permission table was missing the `browsingData` permission added for the popup's
    "Clear site data…" button (shipped in 0.11.115); PRIVACY.md now also discloses that action
    under "What stays on your device". Docs were out of sync with the shipped manifest.
  - `scripts/manifest.ts` -- the file that defines the actual shipped manifest permissions and
    content-script config for both browsers -- was outside `tsconfig.json`'s scope and got zero
    type-checking anywhere (it only ran through Node's untyped TS stripping at build time). New
    `tsconfig.scripts.json` closes that gap; `npm run typecheck` now checks both.
  - `src/warning/warning.html`/`warning.ts` (the enterprise Athena policy "site blocked" page)
    had no i18n at all -- every other page (popup/options/logger) is fully localized into
    de/es/fr, this one wasn't. Now wired through the same `applyStaticI18n`/
    `getMessageOrFallback` pattern as everywhere else, with translated strings added to all 4
    locales.
  - Removed a leftover git worktree and its already-fully-merged branch
    (`worktree-agent-a815e9f7888d0a952`) left over from a prior session.

## 0.11.116

### Changed
- **Rule-count consolidation, Phase 3 of the roadmap plan -- but for 4 domains, not the
  35-domain shortlist `docs/research/consolidation-candidates-reviewed.md` originally listed.**
  Actually checking the real sibling-subdomain rules behind that shortlist (not just the
  sibling counts) found that TrackerDB confirming "one company owns this domain" is close to
  the *wrong* safety signal: most of those 35 (`paypal.com`, `spotify.com`, `reddit.com`,
  `mail.ru`, `adobe.com`, and more) are a company's own primary consumer-facing site, where
  every currently-blocked sibling is a tracking subdomain precisely *because* nothing blocks
  the apex domain today for good reason -- consolidating to `||domain^` would have newly
  blocked the real site itself (PayPal checkout, the Spotify web player, Reddit, Adobe
  account/Creative Cloud login, Mail.ru webmail, ...) for every Moat user, not just saved
  rules. Two more (`b-cdn.net`, `fr.cdn.cloudflare.net`) are shared CDN platforms, not
  single-owner domains at all.
  - Only 4 of the 35 survived per-domain review as genuine standalone tracking infrastructure
    with no legitimate first-party destination: `en25.com` (Oracle Eloqua), `ensighten.com`
    (tag management), `popin.cc` (ad widgets), `appsflyersdk.com` (AppsFlyer's SDK API
    backend). New `scripts/lib/consolidateSiblingRules.mjs`, wired into
    `scripts/update-filters.mjs` right after the existing redundant-rule pruning step, collapses
    each one's sibling subdomain rules into a single apex rule the next time filters update --
    45 rules consolidated in this run. No change to what Moat blocks for any site other than
    these 4 vendors' own tracking infrastructure.
  - `docs/research/dnr-rule-consolidation-audit.md` and `consolidation-candidates-reviewed.mjs`
    both updated in place to record this finding, so the remaining 31 domains from that
    shortlist aren't mistaken for a to-do list.

## 0.11.115

### Added
- **"Clear site data…" button in the popup** (Phase 2 of the roadmap plan
  from `docs/research/tor-browser-anti-tracking-techniques-2026-09.md`): a
  manual, two-click-confirm action that clears the active tab's site's
  cookies, IndexedDB, local storage, and service workers, then reloads the
  tab -- a plain, on-demand privacy reset, never named or framed as
  Tor-style "New Identity"/anonymity. Scoped to the current site only by
  default (not the whole browser), matching Moat's existing posture of
  deciding nothing sweeping without being asked. Hidden entirely on
  internal pages (`chrome://`, `about:`, extension pages, `file://`) where
  there's no real site to clear.
  - Adds the `browsingData` permission (new manifest permission --
    triggers a one-time re-consent prompt on update). New, independently
    unit-tested `src/popup/freshStart.ts` handles the one real
    cross-browser wrinkle here: Chrome's `browsingData.remove()` scopes by
    full origin URLs (`origins`), Firefox's by bare hostnames
    (`hostnames`) -- two non-interchangeable shapes that
    `webextension-polyfill` doesn't paper over, unlike most of this
    codebase's browser API calls. Getting the branch wrong wouldn't throw;
    it would silently ignore the scope and clear more than intended, so
    this is feature-detected (`runtime.getBrowserInfo` existing, the same
    Firefox-only-API-detection posture `background/privacySettings.ts`
    already uses for a different Chrome/Firefox split) rather than guessed.
  - Fresh start's `browsingData.remove()` call deliberately excludes
    `cache` even though Chrome's `origins` filter does support it, so the
    action behaves identically on both browsers rather than Chrome quietly
    clearing more.

## 0.11.114

### Added
- **Three more Tor Browser-inspired spoofs under the existing, opt-in
  `fingerprintResistance` setting** (no new permission, no new UI, no new
  message fields -- same `bridge.ts` `config` message as before):
  - **Window/screen dimension bucketing**: `window.innerWidth`/`outerWidth`/
    `screen.width`/`screen.availWidth` floor to Tor's own 200px bucket size,
    and the height equivalents floor to 100px, both capped at 1000px --
    matching Tor Browser's letterboxing bucket size (though not its
    behavior of actually resizing the window; this is a property-level
    report only, real CSS layout and `getBoundingClientRect()` on actual
    elements still reflect the true window size). Because most real,
    non-Tor monitors exceed 1000px in both dimensions, the cap itself
    becomes the main effect for most Moat users -- disclosed directly in
    `fingerprintNoise.ts`'s own comments, not just here.
  - **Timing clamp**: `performance.now()`, `Date.now()`, and
    `Event.prototype.timeStamp` round down to the nearest 100ms, matching
    Firefox's own documented `resistFingerprinting` time-precision
    reduction. Known, disclosed gap: a `SharedArrayBuffer`/`Atomics`
    busy-loop in a Worker can still reconstruct high-resolution timing
    without calling any patched function -- this closes the common case,
    not the complete one.
  - **AudioContext property spoofing**: `AudioContext.prototype.sampleRate`/
    `outputLatency` report fixed values (44100Hz, a small plausible
    latency) instead of the real device's, the same fixed-constant shape
    as the existing WebGL vendor/renderer spoofing.
  - Sourced from `docs/research/tor-browser-anti-tracking-techniques-2026-09.md`
    (candidates #1, #2, and #4; candidate #3, canvas/WebGL's blank-output-
    or-permission-gate model, was explicitly declined in favor of Moat's
    existing noise-injection approach). First phase of the roadmap plan
    turning that research into sequenced work; a "fresh start" reset button
    (needs a new `browsingData` permission decision) and a rule-consolidation
    pass are tracked separately, not part of this change.

## 0.11.113

### Added
- **Migration import on the Custom Rules tab**: paste (or upload a `.txt`
  file of) a filter-list export from uBlock Origin's "My filters" or
  AdGuard's "User rules" and bring in blocked domains (`||domain^`),
  allowed domains (`@@||domain^`), and per-site element-hiding rules
  (`domain##selector`, including comma-separated multi-domain rules).
  Deliberately conservative, same "never wrong in what it keeps" posture
  as the existing oisd ingestion parser -- generic no-domain `##selector`
  rules (Moat's custom rules are always per-site), regex filters,
  `$`-modifier filters, scriptlet rules (`##+js(...)`), HTML-filter rules
  (`##^...`), and cosmetic exceptions are all recognized and silently
  skipped rather than guessed at, with an honest count shown ("4 line(s)
  skipped, unsupported syntax"). New `shared/filterListImport.ts` (pure,
  unit-tested parser) and `background/settings.ts`'s `importCustomRules`
  (one bulk `mutateSettings` call, not N sequential single-item writes;
  re-validates every selector at the message boundary regardless of what
  the parser already checked, same defense-in-depth posture
  `settingsPortability.ts` already has for the Backup tab's own import).
  The bound-checking helpers backing both import paths
  (`MAX_ARRAY_LENGTH`/`MAX_STRING_LENGTH`/`MAX_RECORD_KEYS`,
  `isBoundedStringArray`, `isSelectorMap`) now live in a shared
  `shared/importBounds.ts` so the two can't drift apart.
  - Second of the three "extension interoperability" items from this
    session's earlier scoping. The first (coexistence robustness) turned
    out to already be shipped since v0.11.25 -- corrected two stale claims
    about it in `docs/research/lightweight-architecture-roadmap.md`. The
    third (an API for other tools) is deliberately deferred to its own
    future conversation; it needs `externally_connectable` and a real
    security review, not something to bolt on here.

## 0.11.112

### Changed
- **Welcome panel proportions, refined.** Bigger headline (23px/600 ->
  34px/700), more generous outer padding and row height, a quieter
  divider, and a bolder CTA button -- taken from the "Dashboard"
  direction picked out of three visual explorations reviewed on a Claude
  Design canvas. Scoped to `.welcome-shell` descendants only, so the
  shared `.protection-row`/`.section-divider` classes the rest of the
  Protection tab also uses are untouched.

## 0.11.111

### Added
- **First-run Welcome panel, reachable but never forced.** An earlier
  in-progress version of this auto-opened `options.html` as a tab on
  install -- caught before release against the README's own explicit
  "no nag screens, no 'rate us' prompts, no onboarding tabs" principle,
  and against a prior audit
  (`docs/research/simplicity-and-completeness-review.md` §1c) that had
  already flagged this exact tension as a decision for the project owner,
  not something to build unilaterally. Researched what uBlock Origin,
  AdGuard, Ghostery and Privacy Badger actually do
  (`docs/research/competitor-onboarding-and-settings-ux-2026-09.md`,
  read from each project's own source, not hearsay) before deciding:
  3 of 4 do auto-open a tab, but the README's literal text still rules
  it out for Moat regardless of how light the content is. Landed
  instead as a panel `options.ts` shows in place of the normal settings
  UI the first time anyone opens Settings, gated by a new
  `hasSeenWelcome` flag (`background/updateNotice.ts`) -- independent of
  the popup's existing `hasSeenOnboarding` card, since the two are
  different surfaces. Nothing auto-opens a tab; a user who never opens
  Settings never sees it, same as before this change. Content: what's
  protecting you by default (standard filter lists, YouTube ad dimming,
  the always-on popup firewall), two off-by-default protections worth
  turning on (fingerprint resistance, leaked-password checking), the
  keyboard shortcut, and a "Continue to Settings" button.

## 0.11.110

### Added
- **Icons on the options page's nav rail and Protection-tab category
  headings.** Every competitor (uBlock Origin, AdGuard, Brave Shields,
  Ghostery) puts an icon on every nav item; Moat's rail was text-only,
  which was the single biggest reason the page read as a developer
  settings screen rather than a finished product. Added a shield
  (Protection), funnel (Filter Lists), cursor (Custom Rules), eye
  (Trackers), download (Backup), and info (About) to the rail, plus a
  lock/bell/shield-check trio on the Privacy/Annoyances/Safety category
  headings.
  - Thin-line style (1.4 stroke, no fill) -- reuses the exact convention
    already established by the drawer-caution, stale-rule, and
    destination-note glyphs elsewhere on the page, rather than
    introducing a new visual language. Icons take their color from
    `currentColor`, so a selected rail item's icon and label always match
    with no separate state to keep in sync.
  - New `buildLineIcon` in `options.ts`, a small data-driven SVG builder
    (DOM construction, not innerHTML -- web-ext lint flags any innerHTML
    assignment it can't statically prove is a literal) since the three
    category headings are built dynamically in `renderProtectionGroups`,
    unlike the six static rail icons.
  - Reviewed as four style candidates (thin line, bold line, duotone, solid
    silhouette) on the real theme colors before picking a direction, and
    the final integration checked against the actual shipped markup --
    not a mockup -- before landing.

## 0.11.109

### Fixed
- **A real regression from 0.11.108's redesign**: several `data-i18n` attributes
  in the new Backup/About/Diagnostics markup reused key names from the
  *old* markup they replaced (`optionsSyncToggleHint`, `optionsPrivacyHeading`,
  `optionsVersionHeading`, `optionsDebuggingHeading`). `applyStaticI18n` only
  falls back to an element's own HTML text when a key is entirely missing --
  when it already exists, the stored message wins silently. Since these keys
  already existed with their *old* wording, production would have shown the
  stale text instead of the new copy -- in `optionsDebuggingHeading`'s case,
  literally showing "Debugging" instead of "Diagnostics" and undoing the
  DR-17 rename outright. Fixed by updating the stored message (all 4
  locales) to match the new copy.
  - Added a permanent regression test for this whole bug class:
    `shared/i18n.test.ts` now checks that every `[data-i18n]` element's HTML
    fallback text agrees with its `en/messages.json` entry whenever that key
    already exists. The existing render-test mocks can't catch this at all
    (`mockExtensionBrowser.ts`'s `i18n.getMessage` always returns `""` on
    purpose, which forces every test onto the fallback path) -- this reads
    the real message catalog and the real page sources instead.
  - Removed 7 keys left fully orphaned by the same redesign
    (`optionsAboutHeading`, `optionsBackupHeading`, `optionsBackupIntro`,
    `optionsExportButton`, `optionsImportButton`, `optionsVersionPrefix`,
    `optionsPrivacyIntro`) across all 4 locales.
- **`liveHeuristics.recordFired` undercounted `searchSlop`.** It always
  incremented by 1 per message, but `searchSlop` reports a real batch size
  (results hidden in one pass) the same way `usageStats.ts` does -- the
  Diagnostics page would have shown "fired 1x" for a pass that actually hid
  5 results. Now takes the same `count` the history write does.
- **`--caution-wash` (added in 0.11.108) was dead.** Defined with a comment
  saying it was for the sync warning box, but that box used `var(--card)`
  instead. Wired it to the element its own comment named.

### Changed
- **Copy pass: removed the " -- " / em-dash crutch from every shipped
  string this project's own recent work introduced or already had**, across
  all 4 locales. Several sentences leaned on the same "X -- Y" shape back to
  back (the Diagnostics "silent" states were the worst offender: all seven
  used the identical "Hasn't X yet -- usually means Y" template), which
  reads as templated rather than written. Rewritten as shorter, plainer
  sentences with varied structure -- two clauses joined by a period or
  "so"/"but" instead of a dash, not a mechanical find-and-replace to a
  different punctuation mark. Left alone: dashes used as a literal range
  ("Mon -- Sun") or a UI separator glyph between two spans, which aren't
  prose and were never the complaint.
- Added interaction-level test coverage for the Backup/About tabs (clicking
  Export actually writes `lastBackupAt` and updates the rail dot live, the
  sync recipient really flips to Mozilla on a Firefox-shaped build) and a
  dedicated `shared/heuristicScope.test.ts` for the Diagnostics scoping
  predicate, cross-checked against the real `content_scripts` match
  patterns in the built manifest.

## 0.11.108

### Added
- **Backup tab, split out of About** -- "Sync settings across devices" was
  the most privacy-relevant toggle in the product and it was living in the
  least functional tab. The new rail item groups its five controls by
  *where the data goes* (a file you keep vs. your browser's own sync
  account), not by verb, since one of those two categories is a group of
  one and that's the point: it's not like the others. The hero value is
  "Never" (not an empty state -- an answer) until a real export happens,
  which now also lights an amber rail dot the same way an unreviewed
  managed-policy change would. Export size, export filename (with today's
  date), and the sync recipient are all read from real state -- the
  recipient specifically reads "Google" or "Mozilla" from the same
  Chrome/Firefox feature-detection the rest of `options.ts` already uses,
  never hardcoded, since a wrong recipient there is a privacy-disclosure
  bug, not a cosmetic one. New `background/backupStats.ts` (storage.local-
  only `lastBackupAt`, same never-synced/never-exported posture as
  `usageStats.ts`) backs the hero value and the dot.
- **About rewritten as a pure record.** Was thirteen paragraphs in one card
  doing four unrelated jobs; now it's the privacy disclosure, version
  details, the keyboard shortcut, and a link to Diagnostics -- nothing
  else. The five bold-led privacy paragraphs are replaced by a 4-column
  disclosure table (feature / what's sent / who receives it / default) --
  a short, scannable first layer is the established answer to "important
  privacy information nobody reads"; five paragraphs of prose never was.
  Version details go from a single line to a `<dl>` (version / build /
  rules active / lists last updated).
- **Diagnostics, rebuilt around what it actually needed to show.**
  `ruleLogger.ts`'s own header comment says the point of this page is
  diagnosing Moat's fragile heuristics "when they break silently after a
  site markup change," naming the YouTube ad dimmer and the feed scanner
  specifically -- but the page was built entirely on
  `onRuleMatchedDebug`, which never fires for either of them (they're
  content scripts, not declarativeNetRequest rules). The page showed the
  one subsystem that essentially never breaks and was blind to the two
  the comment named. Inverted: heuristics first, each with a real
  fired/silent/off state; the rule-match table is demoted below with its
  own "unpacked builds only" caveat, scoped to that section instead of
  the page title (the heuristics half now works on every build, so the
  title no longer needs to declare the whole page dead on a store
  install). New pieces behind it:
  - `shared/heuristicScope.ts` -- a pure `heuristicAppliesTo(kind,
    hostname)` predicate grounded in the real `content_scripts` match
    patterns in `scripts/manifest.ts` (e.g. the grayscale ad dimmer only
    applies on YouTube, the feed scanner also on Instagram/LinkedIn).
    Required, not optional: without it every heuristic reads "silent" on
    every page and the whole surface is noise. Heuristics that don't
    apply to the current page are named in a scope note instead of shown
    as rows.
  - `background/liveHeuristics.ts` -- a per-tab "did this fire on the
    CURRENT page load" counter, reset on navigation, distinct from
    `usageStats.ts`'s rolling multi-day history.
  - "Silent" is worded as an inference throughout ("probably", "usually
    means"), never a confirmed-error claim -- a feed scanner that hasn't
    fired may mean the site's markup changed, or may just mean nothing to
    hide showed up yet.
  - Fixed along the way: `get-log-entries` was resolving the *Diagnostics
    tab's own* `chrome-extension://` URL as "the page it's diagnosing"
    (via `sender.tab`) instead of the last normal web page, same
    extension-page-has-no-page-of-its-own problem the Trackers/Filter
    Lists tabs already solve with `resolveNormalTabId()` -- now uses the
    same fix.
- **Switch and permission-chip hit targets grown to the WCAG 2.2 SC 2.5.8
  24x24px floor** (36x20 -> 44x28 via padding, not a visual resize, so
  density elsewhere on the Protection tab doesn't change) -- `.protection-row`
  padding dropped 13px -> 9px to compensate, keeping rows at the same 46px
  height.
- New strings are English-only for now, same "ship the layout, translate
  once it's stable" call as any other in-flight copy on this page --
  `de`/`es`/`fr` fall back to the English text baked into the markup
  (`shared/i18n.ts`'s existing fallback behavior) until they're filled in.

## 0.11.107

### Added
- **Added two more independent, redundant filter-list sources** -- the
  remaining Tier 1 items from the post-incident research pass (see
  0.11.105/0.11.106): the goal throughout is that a real user doesn't
  reason about *why* a specific ad/popup got through, they just want it
  stopped, so closing gaps proactively across multiple independent sources
  matters more than any single fix.
  - **Peter Lowe's Ad and tracking server list** (`ruleset_peter-lowe`,
    ~3,550 domains, [pgl.yoyo.org](https://pgl.yoyo.org/adservers/)) -- a
    small, hand-curated ad-server list running continuously since 2003.
    Folded into the existing "Tracking Protection" Filter Lists toggle,
    same reasoning as the Scam-Blocklist fold-in below.
  - **oisd small** (`ruleset_oisd`, ~56,000 domains,
    [sjhgvr/oisd](https://github.com/sjhgvr/oisd), GPL-3.0) -- a
    community-maintained aggregate of dozens of independent ad/tracker/
    malware source lists, broader coverage than any single source Moat
    already ships. Ships as Adblock Plus syntax, not bare domains; rather
    than a general (and riskier) ABP-to-DNR compiler, the parser only
    extracts lines that are exactly a plain domain-anchored block rule
    (`||domain^`) and drops everything else (exceptions, regex, cosmetic
    rules) -- conservative in coverage, never wrong in what it keeps.
    Deliberately the "small" variant, not "big" (~247,000 domains -- more
    than Moat's entire current rule count on its own, for comparatively
    thin marginal value). Kept as its own Filter Lists toggle rather than
    folded into an existing one: at this size and given aggregates this
    broad occasionally overblock a real site, a user who hits that should
    be able to turn just this source off without losing core tracker
    blocking. `filterGroups.ts` already drops the least-essential ("ads"
    category, which this sorts under) groups first if the shared
    declarativeNetRequest budget can't hold everything, so this degrades
    gracefully rather than risking the whole extension failing to load.
  - Both fetched at build time (weekly, same `filter-refresh.yml` cadence
    every other filter source here gets) and compiled into bundled static
    rulesets -- no new runtime network dependency. Both attributed in
    `NOTICE.md`; Peter Lowe's list has no stated redistribution license
    (used per long-standing convention, same as pfBlockerNG/AdGuard Home/
    Pi-hole bundle it), noted explicitly rather than assumed. ~349,000
    total rules across 26 rulesets, up from ~289,000/21.

## 0.11.106

### Added
- **Added `jarelllama/Scam-Blocklist` as an independent, daily-updated
  scam/phishing domain source** (~18,000 domains), redundant multi-vendor
  coverage under the existing "Scam" Filter Lists toggle -- the same
  reasoning uBlock Origin ships EasyList *and* Peter Lowe's list *and* its
  own Badware list together rather than trusting one maintainer alone.
  Directly targets the category of gap the `unlimitedadblocker.pro`
  incident exposed: a domain too new to have reached AdGuard's own Scam
  Blocklist yet. Fetched at build time (weekly, same cadence every other
  filter source here already gets, via the existing `filter-refresh.yml`
  automation) and compiled into a bundled static ruleset -- no new runtime
  network dependency, nothing fetched by the installed extension itself.
  Unlike circumvention-service vendors, these domains have no legitimate
  direct-navigation use case, so blocking includes `main_frame` on
  purpose. GPL-3.0, attributed in `NOTICE.md`. ~289,000 total rules across
  21 rulesets, up from ~271,000/20.

### Fixed
- Corrected the Filter Lists tab's description, which said "All six ship
  inside the extension" -- stale even before this change (Moat has 11
  filter groups, not six) and now doubly worth fixing since one of them
  involves an actual (build-time only) fetch. Reworded to not hardcode a
  count that can go stale again, across all 4 locales.

## 0.11.105

### Added
- **Rate-limits how many popups a page can get approved in a short window,
  even when each one individually looks like a real, trusted click.**
  Researched proactive/behavioral detection specifically because the
  previous fix (v0.11.104) only closed one specific domain -- the actual
  gap it exposed is structural: `isPlausibleTrigger.ts` deliberately
  allows a large, genuinely *visible* element to open a popup (its own
  tests encode this on purpose -- a real full-screen modal's close button
  is exactly that shape), so a site that wires its visible video-player
  area (not full-viewport, not invisible -- neither red flag that check
  looks for) to open a new popup on every click passes every single time,
  individually indistinguishable from a real "open in new tab" moment. No
  single click-shape heuristic can tell those apart; frequency can --
  no legitimate page needs more than a couple of genuinely-intentional
  new-tab opens in quick succession. New `popupRateLimit.ts`, same
  "pull the pure logic out so it's testable without a real trusted click"
  pattern `isPlausibleTrigger.ts` already established (script-dispatched
  events can never have `isTrusted: true`, in any test environment or real
  browser -- there was nothing to fix there, this is additive). Domain-
  agnostic: catches the barrage pattern regardless of which site or which
  never-before-seen domain is doing it.

  Also researched three additional filter-list sources (a daily-updated
  NRD-derived scam-domain list, an independently-maintained aggregator,
  and a small independent ad/tracker list) to broaden coverage beyond
  AdGuard's own lists -- follow-on work, not part of this commit.

## 0.11.104

### Fixed
- **`unlimitedadblocker.pro` -- a fake "Ad Blocker Unlimited" install-scam
  popup -- wasn't recognized as a redirect/popup domain.** Reported live:
  an aggressive ad network on a streaming site popped a tab pushing a
  malicious-looking extension install disguised as an ad blocker, and it
  stayed open. Confirmed via direct investigation this wasn't a regression
  -- `popupGuard.ts`/`mainWorldGuard.ts` were untouched all session, and
  Moat's core `declarativeNetRequest` blocking verified working correctly
  against a known ad domain in a live test -- it was a genuine coverage
  gap: this specific domain isn't in AdGuard's own popup-filter list yet.
  Fixed on two tracks:
  - New `rules/known-popup-scam-domains.json`, a hand-curated list in the
    same convention as `ad-networks.json`/`circumvention-services.json`,
    merged into `redirect-domains.json` at build time so it survives every
    future `filters:update` regeneration instead of being a one-off manual
    edit that gets silently wiped.
  - An immediate `live/quick-fixes.json` entry blocking the domain
    outright at the network layer (stronger than the reactive tab-close:
    prevents the navigation from completing at all), reaching every
    already-installed copy via the live-update channel within its normal
    refresh window, no reinstall/rebuild needed on the user's end.

## 0.11.103

### Fixed
- **The managed-policy bypass fix from v0.11.94 only closed the loophole in
  one direction.** An independent audit pass confirmed the gap with a
  concrete repro: `buildCustomAllowRules` blocked a user allow-entry that
  was the managed-blocked domain or a *subdomain* of it, but never checked
  the reverse -- an allow-entry that's the *parent* of a managed-blocked
  domain. Admin blocks `ads.example.com`; user allow-lists `example.com`
  instead of the exact host; `||example.com^` matches every subdomain
  including `ads.example.com`, so the block is undone anyway. New
  `overlapsAnyDomain()` checks both directions. Verified red-before-green:
  reverted to the old one-directional check, confirmed the new tests fail
  exactly as expected, then restored the fix and confirmed they pass.

## 0.11.102

### Added
- **Strips the `Referer` header on cross-site sub-resource requests** —
  Phase 3 item 3 of the cross-team audit. Trackers, ad pixels, and
  analytics beacons embedded on a page otherwise learn exactly which page
  you were on, even under modern browsers' `strict-origin-when-cross-origin`
  default, if the embedding page opts into a more permissive policy for
  its own outgoing requests. Added as a second rule alongside the existing
  GPC header rule in `ruleset_privacy-headers` (same always-on "core"
  category, same `modifyHeaders` mechanism). Scoped to `domainType:
  "thirdParty"` so a site's own same-origin requests are untouched, and
  deliberately excludes `main_frame`/`sub_frame` navigations -- some
  sites' login/payment/OAuth-redirect flows check the navigation referrer
  as an integrity signal, and unlike the sub-resource cases the referrer
  there can serve a purpose a user actually benefits from. Verified
  end-to-end against the real `filters:update` pipeline.

  Skipped, per discussion: an HTTPS-upgrade DNR rule (Phase 3 item 2).
  `declarativeNetRequest`'s `upgradeScheme` action has no fallback the way
  browsers' own native HTTPS-first modes do -- a genuinely HTTP-only site
  would just break outright instead of falling back, which both Chrome
  and Firefox's own increasingly-default HTTPS-first modes already avoid
  more safely than a blanket DNR rule could.

## 0.11.101

### Added
- **Two new opt-in toggles exposing Firefox's own engine-level privacy
  settings** — Phase 3 item 1 of the cross-team audit, the standout idea
  from researching Tor Browser: Firefox ships `resistFingerprinting`
  (window-size letterboxing, font-list restriction, timer-precision
  clamping -- the same protections Tor Browser uses, upstreamed into
  Firefox itself) and `firstPartyIsolate` (real per-top-level-site storage
  partitioning, predating and inspiring Firefox's own Total Cookie
  Protection) as real, user-togglable `browser.privacy.websites`
  BrowserSettings. Neither is something Moat could ever implement itself —
  both reach into the engine in ways a content-script/DNR-based extension
  structurally cannot. Detecting and exposing a toggle for what Mozilla
  already ships is the only way a WebExtension gets this class of
  protection at all.

  Chrome doesn't expose this API surface to extensions at all, so both
  rows only render when `browser.privacy.websites.resistFingerprinting`
  actually exists — a toggle that would silently do nothing is worse than
  not showing it. Off by default, same as every other browser-wide
  privacy toggle Moat has; `firstPartyIsolate` carries a caution that it
  can break logging in with a third-party Google/Facebook account, the
  same class of breakage the login-domain overrides exist to soften for
  Moat's own features elsewhere, except this one is a global Firefox
  setting no per-site override can carve an exception out of.

  Also corrected `docs/design-notes.md`'s fingerprint-resistance section,
  which had gone stale describing the pre-v0.11.96 behavior (a per-install
  seed as what "defeats cross-site correlation," rotation off by default)
  instead of the actual per-site-scoped, rotate-by-default behavior
  shipped in this session's earlier security-audit work.

## 0.11.100

### Changed
- **`proceduralCosmetic.ts` no longer re-parses the same regex pattern on
  every element on every mutation-batch flush.** Phase 2 item 5 of the
  cross-team audit's resource/performance follow-up (scoped down from the
  original idea -- see below). `:has-text()` and `:matches-css()` patterns
  are static once a rule is loaded, but `toRegExp()` was re-parsing the
  same literal `/pattern/flags` string from scratch on every single
  element check, on every one of up to 60 passes, for as long as a page's
  observer stays alive. Now cached by pattern string. Reusing one compiled
  `RegExp` instance safely (rather than a fresh one every call, which is
  what made this safe before caching) required resetting `lastIndex`
  before every `test()` -- a global/sticky-flagged pattern advances that
  as a side effect, which would otherwise make later elements/passes see
  stale, wrong results. Added regression tests that fail without the
  reset (verified red before green) to keep that guarantee.

  Deliberately did **not** attempt the more aggressive "scope
  re-evaluation to the mutated subtree instead of the whole document"
  idea from the original audit finding: correctly scoping arbitrary CSS
  selectors and procedural tasks (`:upward()`, `:matches-css()`,
  sibling/descendant combinators) to just a mutated subtree is a real
  correctness hazard for a security-relevant cosmetic-hiding engine --
  it's easy to silently miss a legitimate match a full-document
  re-query would have caught. The engine is already bounded (300ms
  debounce, max 60 passes, self-disables after 6 quiet flushes), so the
  actual cost this would save is real but modest, and not worth that risk
  without a much more careful design pass.

## 0.11.99

### Changed
- **The Athena flush alarm no longer exists at all on a normal install.**
  Phase 2 item 3 of the cross-team audit's resource/performance follow-up.
  `initAthenaIntegration()` used to unconditionally register a 5-minute
  recurring alarm -- the most frequent scheduled wake in the entire
  extension -- even though every exported function in `athenaIntegration.ts`
  already no-ops instantly unless an org's own MDM/Group Policy has
  provisioned real Athena config, which is true for ~100% of installs (this
  is an open-source extension with no Settings toggle that can turn Athena
  on). New `reconcileAthenaAlarm()` creates the alarm only once
  `isAthenaConfigured()` is actually true, and clears it if policy is later
  removed; hooked into both extension startup and the existing
  managed-policy-change listener, so an org pushing or revoking Athena
  config takes effect immediately, not just on the next restart. Safe to
  call repeatedly -- an already-correct alarm is left alone rather than
  having its schedule reset on every service-worker cold start.

## 0.11.98

### Changed
- **Folded 2 of the small first-party DNR rulesets into `ruleset_trackers-extra.json`**,
  cutting registered rulesets from 22 to 20 with the same 271,274 total
  rules. Phase 2 item 2 of the cross-team audit's resource/performance
  follow-up. `ruleset_server-side-analytics.json` and
  `ruleset_circumvention-services.json` were each a standalone file/manifest
  entry for 1-2 rules; combined into the existing `ruleset_trackers-extra`
  file, with each source's own id range offset (never reordered) to stay
  unique within the one shipped file, which is all `declarativeNetRequest`
  requires. `ruleset_privacy-headers` and `ruleset_url-tracking-extra`
  stay separate on purpose: their only "parent" is the ruleset AdGuard's
  own source regenerates wholesale on every `filters:update`, and splicing
  first-party rules into that would mean either losing them on the next
  regeneration or hand-maintaining an insert step -- a real risk for a
  cosmetic file-count reduction with no user-visible difference either way.
  Verified end-to-end: ran the real `filters:update` pipeline, confirmed
  all 12 merged rules present with unique ids and no functional change,
  and confirmed the built Chrome manifest now registers 20 rulesets.

## 0.11.97

### Changed
- **`fingerprintGuard.ts` no longer patches canvas/audio/WebGL/navigator
  prototypes on every page load when fingerprint resistance is off (the
  default).** Phase 2 item 1 of the cross-team audit's resource/performance
  follow-up. Every visitor was paying the cost of the wrapped
  `toDataURL`/`toBlob`/`getImageData`/`getParameter`/etc. calls -- an extra
  function-call indirection plus a `Function.prototype.toString` side-table
  registration per patched function -- whether or not the feature was ever
  turned on. Patching is now deferred to the first config message that
  actually reports the feature on (covers both "already on at load" and
  "the user flips it on mid-session"), with no change to what protection
  looks like once it's on. While restructuring the four patch calls into
  one guarded entry point, also gave each one its own try/catch so one
  throwing (e.g. a global this file assumes is missing) can't stop the
  others from installing -- closed a related, previously-untested gap
  found while adding this change's own test coverage.

## 0.11.96

### Changed
- **Fingerprint-resistance noise is now scoped per top-level site, and
  session rotation is on by default.** Phase 1c of the cross-team audit,
  directly informed by researching Tor Browser's own design doc: a
  *consistent* per-device randomizer is itself a stable, trackable
  fingerprint -- Moat's canvas/audio noise seed was generated once and
  reused identically on every single site forever, which is internally
  self-consistent (good) but globally stable (the exact failure mode Tor's
  design doc warns is sometimes worse than doing nothing). Two changes:
  - The seed sent to a page is now folded together with the top-level
    site's hostname (`background/settings.ts`'s new
    `scopeFingerprintSeedToSite()`, applied in the `get-fingerprint-seed`
    message handler using `sender.tab.url` -- deliberately never a frame's
    own `location.hostname`, since a third-party iframe's own domain
    doesn't change across the different sites embedding it, which would
    have let exactly the cross-site correlation this closes slip through
    the one place it matters most). Two different sites now get different
    noise; the same site's own repeated reads stay stable, which was
    always the point.
  - `fingerprintRotatePerSession` (session-only seed instead of one
    reused forever) is now the default for anyone who hasn't already made
    an explicit choice, narrowing exposure from "until you reset settings"
    to "until the next browser restart." Kept as a real toggle, not
    removed -- an install-permanent seed is a legitimate choice for
    someone who's decided the stability is worth it.

  This applies to every install immediately (the site-scoping doesn't
  depend on any setting), not just new ones. `fingerprintNoise.ts`'s
  actual noise math is unchanged -- only what seed string feeds it.

## 0.11.95

### Fixed
- **The live-update signing channel could regress from signed to hash-only
  trust silently, with nothing in CI to catch it.** Phase 1b of the
  cross-team audit. `liveSignature.ts` fully implements Ed25519
  verification and a real public key is configured, but no CI workflow has
  ever set `LIVE_SIGNING_PRIVATE_KEY` -- so `update-live-manifest.mjs`
  would take its unsigned fallback path every run and **silently delete**
  any existing `live/manifest.json.sig`, and `validate-rules.mjs` never
  checked a signature was present or valid either way. Fixed on both ends:
  `update-live-manifest.mjs` now refuses to run (loud failure, not a
  silent delete) if a `.sig` exists but no signing key is available for
  that run, and `validate-rules.mjs` now verifies any checked-in
  `live/manifest.json.sig` against `LIVE_MANIFEST_PUBLIC_KEY` and fails CI
  if it doesn't match -- using the same Ed25519/SPKI verification
  `liveSignature.ts` uses at runtime, so anything this check accepts is
  guaranteed to be something the extension itself accepts too. The channel
  still runs on hash-only trust today (nothing generates a `.sig` yet --
  that needs an actual signing key provisioned into CI, a manual step, not
  a code fix), but a future regression can no longer ship unnoticed.

## 0.11.94

### Fixed
- **A managed (enterprise) block could be silently undone by the user's own
  Allowed Sites list.** `managedPolicyMerge.ts`'s own comment says an
  admin-pushed block is "always additive... not a toggle the user could
  sensibly override away," but nothing enforced that: the merged block
  compiled to a priority-1 DNR rule while the user's own allow list compiled
  to priority-2, so anyone who knew the Custom Rules tab existed could type
  the same domain into Allowed Sites and quietly win. `buildCustomAllowRules`
  now takes the managed block list and drops (subdomain-inclusive, matching
  the block rule's own `||domain^` reach) any allow entry that collides with
  it -- found during a cross-team security audit, closed before use, not
  reported from the field. A user's own `customBlockedDomains` entries are
  untouched by this -- allowing back your own earlier block entry is that
  list's documented, intended use; only the managed list is now enforced
  this way.

## 0.11.93

### Added
- **Plain-language pass on Options and the popup**, aimed at readers who
  aren't already familiar with ad-blocker or privacy-tool terminology.
  Researched Nielsen Norman Group's senior-usability findings and plain-
  language guidance first: define technical terms in place or don't use
  them, and don't make a bare number the whole message. Applied:
  - The Protection tab's two most jargon-heavy toggle titles now lead with
    the plain consequence instead of the mechanism -- "Block third-party
    cookies" -> "Stop sites tracking you across the web", "Block browser
    fingerprinting" -> "Stop sites recognizing your device". The technical
    term moves into the row's hint text (drawer copy), not gone, just not
    the first thing a reader has to parse. This is the one line most
    people will actually read, since a collapsed row shows nothing else.
  - The popup's 4 per-site override toggles get a one-line plain-language
    subtitle each (`popup.ts`'s `OVERRIDE_SUBTITLE_KEYS`) -- previously the
    only explanation available was the options page's drawer, which this
    panel has no link to.
  - The hero "blocked today" stat now reads "ads and trackers stopped
    today" -- naming what was stopped, not just a bare count next to an
    unexplained verb. Borrowed from how Safari's own Privacy Report always
    finishes the sentence ("X trackers prevented from profiling you")
    before showing a number.
  - The options drawer, which previously only closed via Esc / outside-click
    / clicking the row again -- none of them visible -- now also has a
    plain close (X) button in its header, for anyone who wouldn't already
    know those conventions.
  - New `data-i18n-aria-label` support in `shared/i18n.ts`, alongside the
    existing `data-i18n`/`data-i18n-placeholder`, so the close button's
    label is translatable like everything else.
  - All new/changed strings translated across all 4 shipped locales
    (en/de/es/fr), not just English.

  Bigger, not-yet-decided items flagged during this pass, not built here:
  Moat still has no first-run onboarding at all (the redesign handoff doc
  already flags this as a real decision, not a copy fix); `blockThirdPartyCookies`
  still can't get a per-site exception the way fingerprintResistance can,
  a `browser.privacy` API limitation, not a copy problem.

## 0.11.92

### Changed
- **Fresh installs now start on the Standard preset** (security + ads +
  trackers + url-tracking) instead of Lite (security + ads only). Lite
  existed purely to dodge Chrome's shared static-rule budget on day one, but
  it meant a brand-new install did no tracker blocking at all -- the actual
  product -- until the user found the Filter Lists tab. Standard still skips
  the two heaviest cosmetic/annoyance groups (only Strict enables those),
  and still leaves fingerprint resistance/third-party-cookie blocking/WebRTC
  protection off (only Strict enables those too, and only Strict has any
  known login-flow friction -- see 0.11.91). Users on a rule-heavy browser
  who hit the budget ceiling, or who just want the smallest footprint, can
  still drop to Lite or Essential from the Filter Lists tab.

## 0.11.91

### Added
- **Fingerprint resistance and cookie-banner auto-reject now default off on
  known login/SSO domains** (Google, Facebook, Microsoft, Apple, Yahoo), even
  under the Strict preset, which turns both on globally. Feedback from real
  testers: spoofing a device fingerprint on Google/Facebook tends to trigger
  their own anti-fraud "verify it's you" checks rather than protect anything,
  and auto-rejecting banners on an identity provider risks mis-clicking a
  real security prompt. Implemented as a built-in default layer in
  `shared/knownLoginDomains.ts`, consulted by `perSiteOverrides.ts`'s
  `effectiveValue()` only after checking for an explicit user override --
  a user who wants full protection on one of these sites anyway can still
  turn it back on there, same as any other per-site override.

### Fixed
- **The Filter Lists budget warning used `--danger` (red)**, the same color
  reserved for "blocked by organization policy," when the rule budget nears
  Chrome's cap -- reading as something failed rather than "worth knowing."
  Design handoff doc's own color rule says red means blocked/refused, amber
  means "this might break something." Switched to `--caution`/new
  `--caution-fg` token.

## 0.11.90

### Added
- **Render + contrast checks in CI**, closing the audit's top-ranked follow-up.
  v0.11.89's two bugs (invisible text, raw-key labels) were only found by manually
  rendering the real pages with mock data in a browser -- that check is now
  permanent: `options.render.test.ts` and `popup.render.test.ts` load the real
  `options.html`/`popup.html` against a mocked `webextension-polyfill`, run the
  real `options.ts`/`popup.ts` source, then assert the page actually finished
  populating real content and that no text renders below a 2:1 contrast ratio
  against its own background (`src/shared/colorContrast.ts` +
  `findInvisibleText.ts`). Verified red-capable against both real historical bugs
  (the v0.11.83 crash and the v0.11.89 invisible-text regression) before calling
  this done -- reintroduced each on top of the new tests and watched them fail,
  then confirmed green again with the real fix restored.
- **Keyboard focus is now visible on every interactive element**, not just
  toggles. `theme.css` had exactly one `:focus-visible` rule, scoped to the
  switch component; everything else (rail tabs, filter presets, clickable
  protection rows, permission chips, disclosures) relied on the browser's own
  default outline. Added one shared rule using the existing `--accent` token,
  matching the polish already given to toggles.

## 0.11.89

### Fixed
- **The popup's "Customize for this site" panel was invisible.** Its text used the
  page's dark-background color tokens (`var(--t1)`/`--t2`/`--t3`, near-white), but the
  panel is nested inside the site-card's *white* background -- rendering as
  near-invisible white-on-white. Never caught until this session's first real visual
  pass in an actual browser (every prior check was jsdom-based, which doesn't compute
  colors against a real background). Fixed to match `.host`/`.site-state`'s existing
  on-white palette.
- **Its 4 toggle labels showed raw setting-key names** ("fingerprintResistance"
  instead of "Block fingerprinting") whenever the i18n lookup came back empty, since
  the fallback argument was accidentally the loop's key variable instead of real
  English text -- inconsistent with every other `getMessageOrFallback` call in the
  codebase, which always passes a real fallback string. Fixed to use the same
  `[messageKey, fallback]` tuple convention `options.ts`'s own toggle list already
  uses. Dormant in production today (the real locale file has always had the correct
  strings), but a real gap if a translation ever went missing.

## 0.11.88

### Fixed
- **"Pick an element" (and the Trackers/Filter Lists tabs' per-tab breakdowns) could
  silently fail from the Settings page**, reported as "its not working." Root cause:
  the Settings page opens in its own tab, so `background/index.ts` tracks "the last
  normal web page you looked at" separately (`lastNormalTab.ts`), reseeded once at
  service-worker startup from whichever tab is currently focused. Manifest V3 kills
  an idle service worker routinely, and if that restart happened while the Settings
  page itself was the focused tab, the reseed saw only an extension page (which this
  tracker always and correctly ignores) and the pointer stayed `null` with nothing
  else to fall back on -- "Pick an element" then failed outright
  ("Couldn't start the picker there"), while the Trackers/Filter Lists tabs just
  quietly showed empty data instead of erroring.

  Fixed by adding a live `browser.tabs.query({active:true})` fallback
  (`resolveNormalTabId` in `background/index.ts`, `pickBestNormalTab` in
  `lastNormalTab.ts`) that runs whenever the cached pointer is missing or its tab
  has since closed, instead of trusting state that may never have existed. Added
  regression tests for the exact failure scenario (every candidate is the
  extension's own page) plus the fallback's tab-selection logic.

## 0.11.87

### Changed
- **"Other annoyances filter" didn't say what it actually blocks.** Renamed to
  "Promo banners & anti-copy scripts filter" in the Filter Lists tab, matching the
  list's own upstream description (promotional offers and restrictions on copying/
  text selection, verified against `filters.adtidy.org`'s own filter metadata).
  Same rule count, same coverage; only the display name changed.
- **Rewrote README.md for readability.** It had 38 em dashes across ~160 lines,
  nearly every bullet following the same "**Title** — description" template.
  Rewrote using varied, plainer punctuation (periods, colons, parentheses) and
  restructured the repeated bullet pattern -- no factual or content changes,
  same permissions table, same feature list, same links.

## 0.11.86

### Fixed
- **The distributed extension package shipped with no license or third-party
  attribution at all.** `LICENSE` and a new consolidated `NOTICE.md` (full license
  text for every bundled third party -- AdGuard/uBlock Origin GPL-3.0, Ghostery
  TrackerDB CC-BY-NC-SA-4.0, Consent-O-Matic and NextDNS MIT, webextension-polyfill
  MPL-2.0) now ship inside `chrome.zip`/`firefox.zip` itself, not just the GitHub
  repo, and are linked from the Options page's About tab ("Third-party licenses").
  Verified against each upstream repo's actual LICENSE file via the GitHub API
  rather than assumed from memory.
- `NOTICE.md` states plainly, in one place, that Ghostery TrackerDB's
  CC-BY-NC-SA-4.0 term is non-commercial-only and load-bearing: compliant today
  because Moat has no ads/paid tier/monetization, but that data source would need
  to be dropped or separately licensed before any future commercial use.

## 0.11.85

### Changed
- **Removed competitor/third-party brand names from what the product itself shows.**
  The Filter Lists tab was literally displaying upstream list names like "AdGuard Base
  filter" and "uBlock Origin - Badware risks" -- renamed to plain functional
  descriptions ("Ads filter", "Malware & badware filter", etc.) in
  `scripts/update-filters.mjs`; rule counts and coverage are unchanged, only the
  display name. The About tab's "Breach checking" blurb named Have I Been Pwned
  directly -- reworded to "a breach-checking service," with a pointer to the full
  privacy policy for anyone who wants the exact name.

  This is a product-surface change only. Required legal attribution (AdGuard/EasyList
  and uBlock Origin's GPL-3.0 terms, Ghostery TrackerDB's CC-BY-NC-SA-4.0, Consent-O-
  Matic's and NextDNS's MIT terms) is untouched in `README.md`'s Licensing note,
  `LICENSE`, and the source comments documenting where ported code and vendored data
  actually came from -- removing those would be a license violation, not a rebrand.
  `PRIVACY.md`'s disclosure of exactly which third party a password hash prefix goes
  to is also untouched, since naming the actual recipient there is the point of a
  privacy policy, not incidental credit.

## 0.11.84

### Fixed
- **The Protection tab was visibly narrower than Filter Lists/Custom Rules/Trackers,
  at all times.** Its content column reserved the slide-out drawer's 352px gutter
  the instant the Protection tab was active, not just while the drawer was actually
  open -- so the tab sat noticeably narrower/more left-aligned even before clicking
  anything. Reworked so `.has-drawer` is only added when a row is actually clicked
  open (`toggleDrawer`) and removed the instant it closes (`closeDrawer`), matching
  the other three tabs' full width by default.

## 0.11.83

### Fixed
- **The entire Options/Settings page could render blank.** All 4 rail-nav buttons
  (Protection/Filter Lists/Custom Rules/Trackers) had `data-i18n` on the `<button>`
  itself, which also nested a badge/count `<span>` (e.g. `#rail-dot-protection`,
  `#rail-count-filters`). `applyStaticI18n()` sets `.textContent` on every
  `[data-i18n]` element by design (see its own tests) -- doing that on these
  buttons silently destroyed their nested badge spans on page load, before
  `render()` ever ran. The very first thing `render()` does is set
  `rail-dot-protection.hidden`, which then threw `Cannot set properties of null`
  and aborted the rest of `render()` entirely -- no filter lists, no custom
  rules, no trackers, no version text, nothing. Fixed by moving `data-i18n`
  onto a dedicated inner `<span>` with no children of its own, matching every
  other `data-i18n` usage in the codebase. Added a regression test
  (`src/shared/i18n.test.ts`) that loads the real HTML for every extension
  page and fails if any `[data-i18n]` element ever gains child elements again.

  Diagnosed without live browser access: built a jsdom harness that loads the
  actual compiled `options.js`/`options.html` with mocked `chrome.*` APIs and
  reproduces the exact crash and stack trace, then bisected line-by-line
  (via an unminified `--watch` build) to the exact `.textContent` assignment
  responsible.

## 0.11.82

### Fixed
- **`live/manifest.json` was stale**, missing the `youtube-quick-fixes.json` entry that
  `live/youtube-quick-fixes.json` and `liveUpdates.ts`'s `fetchAndApplyYoutubeQuickFixes()` have
  both existed for since that channel shipped -- confirmed live on the deployed `gh-pages`
  manifest too. Every fetch attempt was silently failing (`"live manifest has no hash for
  youtube-quick-fixes.json"`, caught by its own try/catch), so this channel has been a
  no-op in production. Regenerated via the existing `node scripts/update-live-manifest.mjs`.

### Added
- **Configured live-update manifest signing.** Generated the Ed25519 keypair and set the
  public key in `src/shared/liveSigningKey.ts`. The private key isn't in this repo -- it
  still needs to go into the `LIVE_SIGNING_PRIVATE_KEY` GitHub Actions secret, then a
  `filters:update` run with that env var set produces `live/manifest.json.sig`, at which
  point verification starts actually rejecting unsigned manifests. Until that `.sig` exists,
  this change alone is a no-op (`verifyLiveManifest()` returns `"unverified"`, falling back
  to the pre-existing hash check, when no signature is supplied).

### Security
- Resolved 2 of 7 `npm audit` findings (`adm-zip` symlink extraction, `js-yaml` CPU-DoS via
  eslint) via `npm audit fix`'s non-breaking transitive bumps. The remaining 5
  (esbuild/vite, image-size via addons-linter/web-ext) only have `--force` fixes that would
  major-bump/downgrade `web-ext` and `vite` -- left alone deliberately, since that's a real
  tradeoff decision and `web-ext` is what `lint:firefox` and the release pipeline depend on.
  All are dev-tooling only; nothing here ships in the built extension.

## 0.11.81

### Added
- **Per-site override panel for 4 protections**, in the popup under a new "Customize for
  this site" disclosure: fingerprint resistance, cookie-banner auto-reject, aggressive
  feed-ad removal, and low-quality search-result hiding can each now be turned on or off
  for one specific site without touching the global setting, with a "Reset" affordance
  that clears the override and reverts to the global value. Scoped down from a prior
  audit's original 4-candidate guess after finding that 2 of the 4
  (`webrtcLeakProtection`, `blockThirdPartyCookies`) apply via `browser.privacy.*`
  APIs with no per-origin variant at all -- not actually implementable per-site. Stored
  as a new `Settings.perSiteOverrides` field (hostname -> per-setting boolean map,
  domain-chain resolved via `shared/perSiteOverrides.ts`'s `effectiveValue()`, most
  specific override wins), included in settings export/import and the opt-in sync
  mirror. Popup-only for this pass; the options page and `cnameUncloaking` are natural
  follow-ons, not built here.

## 0.11.80

### Changed
- **Added an automated watch threshold for the generic-cosmetic-selector split.**
  `scripts/update-cosmetics.mjs` already computed and logged what fraction of the generic
  selector set can't be sharded by content-driven token (the "always-on" `genericHigh`
  slice, injected unconditionally on every page) on every `filters:update` run -- it just
  never surfaced past a log line. Added a `MAX_GENERIC_HIGH_PCT` threshold (15%, current
  real value 6.2%) that prints a loud warning, not a hard failure, if crossed -- this is
  the whole fix for a 2026-09-12 algorithm audit's sharding-drift watch item;
  content-driven (adblock-rust-style) sharding of the always-on set stays correctly
  unbuilt until this actually fires.

## 0.11.79

### Changed
- **Restyled the Filter Lists, Custom Rules, and Trackers tabs** to match the Protection
  tab's hairline-row language (designs `10a`/`10b`/`10c` of the surface-redesign handoff),
  and wired each one to real data instead of leaving it as a plain list:
  - **Filter Lists**: a metric row shows the real sum of currently-enabled rules against
    Chrome's documented global static-rule cap (330,000), a budget bar (turns amber past
    90%), how many domains came from the last daily update, and how long ago that check
    ran. Each list's row now appends "· matched N times on this page" using the real
    per-tab `getMatchedRules` data (already fetched for the popup's ads/trackers/popups
    breakdown, now also kept grouped by filter list). "Check for updates" bypasses the
    daily freshness guard for this one explicit action (`liveUpdates.ts`'s `fetchAndApply`
    gained a `force` option).
  - **Custom Rules**: a new "Pick an element" button starts the picker on whichever normal
    tab was last focused (a new `start-element-picker` message, since the options page is
    its own tab and can't assume it's looking at the right one) -- previously the picker
    could only be started from the toolbar popup. Each hidden/dimmed rule now shows a real
    hit count and "Added N days ago", and a rule that hasn't matched in 30 days is flagged
    stale (dimmed selector, amber note, accent-colored Remove) using v0.11.77's per-rule
    stats layer, joined via a new content-script DOM check
    (`content/cosmeticFilter.ts`/`cosmeticSelectors.ts`) since the CSS-injection path that
    applies these rules has no feedback of its own on whether a selector matched anything.
  - **Trackers**: a weekly metric row (companies seen this week, a 7-day company-count
    sparkline, total attempts blocked) sits above the existing live per-tab breakdown.
    Deliberately **not** implemented as specified: the design mock's sparkline caption
    reads "last 7 weeks" and its per-company "reach" reads as "N of M sites" — this ships
    as a 7-*day* trend (the usage-counter layer only retains 14 days of history) and a
    plain "N sites" count (there's no tracked denominator for "sites visited" to make a
    fraction honest). Bar width is relative to the top company's count, not a total, since
    only a fraction of blocked requests carry a known company mapping.
  - "Clear history" and the two tabs' "N more, show all" truncation from the design mock
    are not implemented — out of scope for this pass.

## 0.11.78

### Changed
- **Rebuilt the Options page's shell and Protection tab** (design `9a` of the surface-
  redesign handoff). The page moves from a top tab bar to a 150px left rail (brand row +
  tab list), each tab now carrying a live indicator — a green dot when master protection
  is on, and an enabled-count for Filter Lists/Custom Rules/Trackers. The Protection tab
  itself drops its eleven identically-weighted bordered cards for borderless hairline rows
  regrouped under three headings (Privacy / Annoyances / Safety instead of one flat "Extra
  protection" list), a real metric row (items blocked today + delta vs. the same weekday
  last week, a 7-day sparkline, sites protected today, protections-on count — all read from
  the usage-counter data layer added in v0.11.77), and a slide-out drawer per setting
  (opens on clicking the row, not the switch) holding that setting's own 7-day bar chart,
  full description, and any caveat that used to live in the row's body copy. Enabled
  protections now show a one-line evidence string ("Blocked on 38 of 42 sites today");
  disabled ones show only their title — the asymmetry is deliberate, so the page's overall
  state reads without opening anything. The three permission-guard toggles (camera/
  microphone/location) collapse into one row with three independent chips, since they were
  one decision presented three times. Toggle labels and hints were rewritten to their first
  sentence, with the caveat/exception prose that used to follow moved into the drawer.
  Filter Lists, Custom Rules, Trackers, and About keep their existing internals for now —
  only the rail/shell around them is new; their own redesigns (`10a`/`10b`/`10c`) are the
  next piece of this handoff. `es`/`fr`/`de` translations added for every new string.

## 0.11.77

### Added
- **Local usage-counter data layer** (part of the surface-redesign handoff; no UI yet --
  this is the plumbing the redesigned Settings page's metric rows/sparkline/drawer charts
  will read from). Two new `storage.local`-only modules, both excluded from the settings
  export/import payload and the opt-in `storage.sync` mirror by construction (separate
  keys, never folded into the main settings blob, same posture as the existing sync-status
  key): `background/usageStats.ts` keeps a rolling 14-day, locally-bucketed count of total
  items blocked, distinct hostnames seen, and per-protection "evidence" events, fed by
  `blockStats.ts` on every navigation/dynamic catch and by a new `record-usage-signal`
  message from content scripts; `background/customRuleStats.ts` tracks each of the user's
  own element-picker rules' hit count and last-matched time, fed by a new content-script
  DOM check (`content/cosmeticFilter.ts`) since the CSS injection path that applies those
  rules has no feedback of its own on whether a selector matched anything.
  - Real per-site evidence is wired for every protection where one actually exists:
    fingerprint resistance (`content/bridge.ts`), auto-rejected cookie banners
    (`content/consentRejector.ts`), aggressive feed-ad removal (`content/feedAdScanner.ts`),
    grayed-out YouTube ads (`content/youtubeAdDimmer.ts`), CNAME-uncloaked trackers
    (`background/cnameUncloak(Chrome).ts`), completed breach checks
    (`content/leakedPasswordCheck.ts`), and hidden search-slop results
    (`content/searchSlopFilterEntry.ts`, which already computed a hidden-count internally
    and simply wasn't reporting it).
  - Third-party-cookie blocking, WebRTC leak protection, and the three permission-guard
    toggles are **not** wired to any evidence signal: all five apply through global
    browser APIs (`browser.privacy.*`, `chrome.contentSettings.*`) with no per-request or
    per-origin feedback at all -- confirmed by reading each implementation, not assumed.
    Fabricating a number for these was explicitly out of scope; the Settings page will
    show these rows without an evidence line rather than a fake one.
  - Also added: a filter-list-group-keyed view over `matchStats.ts`'s existing per-tab
    match data (`getGroupBreakdown`), for a "matched N times on this page" line per filter
    list with no new counter needed.

## 0.11.76

### Changed
- **Polish pass on the warning page and rule-match logger** (part of the surface-redesign
  handoff). Warning page (`src/warning/warning.html`): the card's border is now the ordinary
  `--border` instead of `--danger` — a red outline around the whole page read as "something
  crashed" rather than "policy decision," so red is now confined to the badge. The hostname
  moved out of the `<h1>` into its own bordered, monospaced field, so a long domain can't
  wrap the headline into nonsense. "Go back" is now the solid light button
  (`background:--fg`); "Report a mistake" (renamed from "Report mistake") stays outlined —
  the previous green "Go back" read as "this site is fine, proceed." The report form drops
  the redundant "if they agree, they can update the policy" sentence and gains a "Goes to
  your IT team, not to Moat." caption beside Submit. Rule-match logger
  (`src/logger/logger.html`/`.ts`): gains an "Unpacked builds only" pill next to the title
  (the developer-mode constraint is now visible before reading, not a paragraph after), a
  real `N matches · last Ns` summary computed from the actual span the current ring buffer
  covers (not a hardcoded figure), a ruleset column rendered as a chip, and an `--on`-filled
  "live" chip for rules whose id falls in `liveRedirectRules.ts`'s reserved dynamic-rule
  range (distinguishing the daily-update channel from the bundled rulesets). The table is
  now a CSS grid with the spec's fixed column widths instead of an auto-layout `<table>`,
  with the URL column taking the remaining space and keeping its ellipsis. Both pages are
  English-only static markup already (not wired through the i18n system) — no locale changes
  needed.
- **Added four new `theme.css` tokens** for the surface-redesign handoff: `--hairline`
  (row separator inside a borderless list), `--caution` (amber, for "worth knowing"
  warnings — kept distinct from `--danger`, which means "blocked"), `--selected` (border
  of a selected list row), and `--plate` (extension-icon background plate). No visual
  change on their own; consumed starting with this release's warning/logger pass.

## 0.11.75

### Fixed
- **The extension icon was effectively invisible on a light toolbar.** `icons/logo.svg` (the
  source for `icon16/32/48/128.png`) had no background plate — only `icons/logo-banner.svg`
  did — so the mark rendered white-on-transparent against Chrome's default light toolbar.
  Separately, the two smallest constellation nodes were sub-pixel at 16px (`r="1.43"` on a
  32-unit grid, or 0.7px rendered), and a `feGaussianBlur` glow sized for a full-page mark
  smeared a third of the icon at favicon scale. Fixed by giving both SVGs the same `#030307`
  rounded-rect plate at every size, resizing the four constellation nodes to `4/2.8/2.2/2.0`
  (smallest now a real 1px at 16px), snapping node coordinates to the pixel grid, dropping
  the blur filter and its duplicate blurred circle entirely, and regenerating
  `icon16/32/48/128.png` from the fixed SVG. The inline copy of the old mark in the popup's
  brand row (`src/popup/popup.html`) is replaced the same way; `options.html`'s brand row
  already referenced the PNG and picks up the fix automatically.

## 0.11.74

### Changed
- **Refreshed the Spanish, French, and German translations** for the 30 Settings-page strings
  rewritten in plainer English in v0.11.73 (they'd gone stale against the new wording). Matched
  each locale's existing tone (informal "tú" in Spanish, formal "vous" in French, informal "du"
  in German) and kept each key's existing "off by default" annotation convention rather than
  introducing it inconsistently. `localeParity.test.ts` (key/placeholder parity across locales)
  still passes.

## 0.11.73

### Added
- **Heuristic fallback for cookie banners outside the curated CMP list.** Consent-O-Matic's
  curated rules (`rules/consent-rules.json`) only cover CMPs someone has hand-written a rule for.
  Research (2025-2026) found manipulative visual-dominance patterns — oversized "Accept,"
  visually-buried "Reject" — on 38% of even nominally GDPR-compliant banners that aren't in any
  curated list. New `src/content/consent/heuristicFallback.ts` runs only after
  `runConsentRejection` reports no curated CMP matched the current DOM snapshot: it finds the
  tightest banner-shaped container mentioning cookies/consent/GDPR, then looks for exactly one
  visible, enabled, unambiguous reject-family button by text match inside it. Same
  selector-discovery-and-click boundary as the curated path (never injects or evaluates page
  code), and only acts on genuine ambiguity-free matches — a wrong click here is worse than doing
  nothing, so multiple conflicting candidates or no match at all means "do nothing." Deliberately
  does *not* gate on accept/reject size or contrast (computed and returned for observability only)
  — a reject button a site rendered small specifically to bury it is exactly the case this exists
  to see past, not a reason to refuse to click it.

### Fixed
- **The leaked-password check silently stopped retrying after one failed HaveIBeenPwned
  request.** `checkPassword()` marked a typed password as "already checked" before the network
  call actually succeeded — a transient failure (offline, HIBP unreachable, non-2xx) permanently
  suppressed future checks for that exact value on that field for the rest of the page's life,
  with no retry and no visible signal. Now only marks a value checked once the request succeeds.
- **Two tabs opened near-simultaneously right after a browser restart could get two different
  fingerprint seeds.** `getOrCreateSessionFingerprintSeed`/`getOrCreateFingerprintSeed` were only
  ever called from `bridge.ts`, a content script instantiated fresh per tab/frame — each tab's
  copy of the generate-if-absent logic had its own independent state, so two racing first callers
  could each mint a different seed, breaking the "one seed per browser session" guarantee. Now
  routed through a new `get-fingerprint-seed` message to the background worker (the one shared
  realm every tab's request funnels through), matching how every other settings mutation in this
  codebase is already routed rather than imported directly into a content script. Side benefit:
  `bridge.js` no longer bundles settings.ts's entire mutateSettings/applyEffectiveSettings
  pipeline into every page's content script — shrinks from ~21.1KB to ~12.5KB unminified.
- **Chrome's "Uncloak disguised trackers" path never actually activated.** `isSupported()`
  checked `typeof browser.webRequest?.onBeforeRequest === "function"` — `onBeforeRequest` is a
  `chrome.events.Event` instance, never itself a function, so this was false in every real
  browser. The whole Chrome DoH-based CNAME-uncloaking feature silently no-opped since it
  shipped; the toggle could be switched on, but nothing happened, and the options page showed the
  "not supported on this browser" hint instead of the intended trade-offs hint. Fixed to check
  existence instead, matching the Firefox sibling file's own `isSupported()`. Also fixed:
  disabling the toggle only ever removed the `webRequest` listener, never the
  `declarativeNetRequest` dynamic rules already added for hostnames discovered that session —
  they stayed blocked permanently. Cleanup now runs whenever the feature should not be running,
  not just on the on-to-off transition, so rules left over from before this fix (or from a worker
  restart while already off) get removed too.
- **`applyCustomRules.ts`'s block/allow rules could end up inconsistent with each other.** Two
  sequential `updateDynamicRules` calls meant a failure on the second (a dynamic-rule budget hit
  shared with CNAME uncloaking, live redirect domains, and quick fixes) left custom block rules
  updated to the new list while allow rules stayed stuck on the old one. Now one atomic call.
- **`options.ts`'s entire settings-mutation surface (~20 call sites — every toggle, preset, and
  list removal) bypassed the background worker**, importing `setSettings`/`setSiteDisabled`/
  `removeCustomCosmeticRule`/`removeGrayscaleRule` directly from `background/settings.ts` into the
  options page's own separate realm — the same class of cross-realm lost-update race `bridge.ts`
  had. Two realms mutating settings around the same moment (the options page open while a popup
  toggle, an element-picker save, or a managed-policy sync also touches settings) could silently
  overwrite one another's already-applied change. Routed through message-passing, matching every
  other part of the codebase. Also fixed a worse, related bug in the custom block/allow domain
  lists specifically: the add/remove logic computed a full replacement array from a snapshot read
  separately in the options page's own realm, a race message-passing alone wouldn't have fixed —
  the add/remove decision now happens atomically inside the same mutation that reads current
  settings, mirroring `setSiteDisabled`'s existing safe pattern.
- **The search-slop filter (Google/Bing/DuckDuckGo low-quality-result hiding) was a near-total
  no-op on live search pages**, confirmed by testing against real results pages. Each engine's
  `linkSelector` was a single comma-separated CSS selector string with a specific selector first
  and a generic `a[href]` fallback last — but `querySelector("A, B, C")` returns whichever
  alternative's match comes first in *document order*, not whichever is listed first. Any result
  card with an earlier, unrelated anchor (DuckDuckGo: a same-page "site:" refinement link; some
  Google cards: an internal google.com thumbnail/favicon link) silently picked the wrong host, and
  Bing wraps every result in a same-origin click-tracking redirect that never exposes the real
  destination as a plain href at all — the actual host was recoverable only from the citation
  element's display text. Fixed: an explicit ordered fallback chain per engine instead of one
  comma-joined selector, an `a:has(h3)`-anchored primary selector for Google, and a citation-text
  fallback for Bing.
- **A crafted settings-import file could write an unbounded number of `filterGroups` keys.**
  Every other array/record field in the import validator is length-capped against exactly this
  (untrusted file content, not just untrusted shape) — `isBooleanRecord` was the one exception.
- **Athena's enterprise security-event queue could silently drop an event.** `queueSecurityEvent`/
  `flushSecurityEvents` did an unserialized read-modify-write of the same `storage.session` key —
  the same race class as the fingerprint-seed bug above, but fully contained within the background
  worker's one realm this time, so a straightforward serialization queue closes it without a
  message-passing redesign.
- **The "Managed by your organization" badge and the filter-budget warning banner rendered on
  every install, not just managed/budget-capped ones.** Both `.locked-badge` and `.budget-warning`
  set their own `display` property, which overrides the `[hidden]` attribute's native browser
  default — author CSS always wins over the user-agent stylesheet regardless of selector
  specificity. `options.ts` correctly set `.hidden = true` on a normal install; it just had no
  visible effect. Added the same `.class[hidden] { display: none; }` re-assertion `.toggle-row`
  and `[data-tab-panel]` already had.

### Changed
- **Rewrote the Settings page's toggle labels and descriptions in plainer language**, aimed at
  someone without a technical background — dropped unexplained jargon (WebRTC, cosmetic filtering,
  per-request attribution, SHA-1 hash, rule budget) for concrete, everyday phrasing, and tightened
  hedging/dense sentences (the fingerprinting and search-slop hints especially) into shorter, more
  direct ones, while keeping every real caveat the original text carried. The `es`/`fr`/`de`
  machine translations are now stale against this wording and need a fresh translation pass.

## 0.11.72

### Added
- **A second, faster live-update channel scoped to YouTube.** The general live-update channel
  (`live/redirect-domains.json`/`quick-fixes.json`/`cosmetic-fixes.json`) refreshes at most once a
  day (18h freshness guard on a 24h alarm) — deliberately conservative across every domain it
  covers. YouTube's own ad-slot markup churns faster than that, which research credits as part of
  why uBlock Origin's dedicated "Quick Fixes" list keeps pace there specifically. New
  `live/youtube-quick-fixes.json` (same `{hostname: [selector]}` shape as `cosmetic-fixes.json`)
  gets its own alarm — 60min period, 45min freshness guard — reusing the exact same
  hash-manifest-verify (+ optional Ed25519 signature) trust model as the other three files, not a
  parallel mechanism. Selectors merge into the existing cosmetic injection path
  (`background/cosmeticInject.ts`) alongside the general live-fix map, scoped naturally by hostname
  (a non-YouTube hostname never sees these selectors, whatever the file happens to contain).
  Settings shows a separate "N YouTube quick fix(es)" line once the channel has something active.
  Ships empty, same as every other live channel.

## 0.11.71

### Added
- **Anti-adblock-circumvention service blocklist.** A dedicated industry (AdDefend, and AdThrive —
  now rebranded Raptive) sells publishers tooling specifically to proxy/obfuscate ad requests so
  filter lists can't recognize them. A build-time audit of the vendored AdGuard ads/trackers
  rulesets found neither `addefend.com` nor `adthrive.com` present as an actual network block-rule
  domain (`adthrive.com` was already in `ad-networks.json`, but only for `adCollapse.ts`'s cosmetic
  empty-box collapse — that hides the aftermath, it doesn't stop the circumvention script from
  running). New first-party ruleset (`ruleset_circumvention-services.json`, folded into the
  existing Tracking Protection group), sourced from a new hand-curated
  `rules/circumvention-services.json` (same convention as `ad-networks.json`/
  `seo-spam-domains.json`). Deliberately small and conservative — Publica (also named in the
  original research) and Raptive's own post-rebrand serving domain were both left out rather than
  guessed, since neither had a confirmable domain. See `scripts/lib/circumventionServiceRules.mjs`
  for the full rationale.

## 0.11.70

### Added
- **Server-side/proxied Google Analytics detection.** A growing share of sites now proxy Google
  Analytics through their own first-party domain via a direct A/AAAA record (no CNAME at all,
  specifically to defeat CNAME-based ad blockers) — SST-Guard (arXiv:2604.27497, 2026) measured
  this on ~4.2% of the Tranco top 150k. It slips straight past `cnameUncloak.ts` since there's
  nothing to uncloak. New first-party ruleset (`ruleset_server-side-analytics.json`, 2 regex DNR
  rules, folded into the existing Tracking Protection group) targets GA's wire format instead of
  any specific domain: GA4's Measurement Protocol path (`/g/collect` + a `tid=G-…` param) and
  legacy Universal Analytics (`/collect` + `tid=UA-…`), so it catches the proxy regardless of what
  domain it's served from. Regex patterns and their false-positive-avoidance rationale live in
  `scripts/lib/serverSideAnalyticsRules.mjs`, independently tested.

698/698 tests (9 new), typecheck/build/lint:firefox clean (4 known warnings, same baseline as
before). DNR regex-rule budget: 264/1000 used, no live smoke test needed (deterministic
request-blocking, not UI/timing-sensitive).

## 0.11.69

### Added
- **Procedural (extended-selector) cosmetic filtering.** Rules a plain `<style>` can't express —
  `:has-text()` / `:contains()`, `:matches-css()` (+`-before`/`-after`), `:xpath()`, `:upward()`
  (n hops or a selector), `:min-text-length()`, `:remove()` — are now parsed at build time into a
  task-chain shape (`scripts/lib/parseProceduralSelector.mjs`) and evaluated against the live DOM
  by a new content-script engine (`src/content/proceduralCosmetic.ts`): an initial pass, then a
  budgeted `MutationObserver` that self-disables once it stops finding anything, same discipline as
  the generic-selector surveyor. Each rule is re-validated (`src/shared/proceduralSafety.ts` —
  length caps, no braces/backticks/angle brackets) and its evaluation is isolated so a bad rule
  can't break the page or the others. `<html>`/`<head>`/`<body>` are never removed.
- **uBlock Origin's "Annoyances – others" list, cosmetic rules only.** Added as a cosmetic source
  in `update-cosmetics.mjs` — its **network** rules are not touched, so there's **no
  declarativeNetRequest-budget impact**. It's the procedural-heavy list the engine above is paired
  with (AdGuard's MV3 lists barely use the syntax); it also adds in-page-annoyance cosmetic
  coverage (newsletter modals, app-install interstitials, cookie-wall leftovers). Result:
  **~2,100 procedural rules** across ~1,700 domains, plus ~650 more plain domain selectors.

`cosmetics-meta.json` grows ~699 KB → ~900 KB (the `proceduralPerDomain` section is ~214 KB after
the build strips each rule's original-selector string except where a `#@#` exception names it).
It's fetched and parsed once by the service worker (v0.11.63), never on the page thread.
`cosmetic-filter.js` 15.3 → 18.6 KB (the engine).

664/664 tests (34 new), typecheck/build/lint:firefox clean (4 known warnings). **Live smoke test
before release:** on annoyance-heavy pages (news sites with newsletter modals, forums), confirm
procedural rules hide/remove the right elements and nothing legitimate; watch for any main-thread
cost from the engine on a complex page.

## 0.11.68

### Changed
- **Cosmetic CSS is now injected by the service worker, not built on the page.** Completes the
  drawback-fix 2.2 split that v0.11.63 started. The worker (`background/cosmeticInject.ts`) builds
  the bundled + user cosmetic CSS for the committed URL and applies it with
  `scripting.insertCSS({ origin: "USER" })` on `webNavigation.onCommitted` (top frame); the DOM
  surveyor's later matches are injected the same way from the `get-cosmetic-generics` handler. The
  content script (`cosmeticFilter.ts`, 17 → 15.3 KB) no longer builds any `<style>` — it runs only
  `adCollapse` and the surveyor. The `get-cosmetic-slice` message is gone. Parity, not new
  behaviour: injected once per top-frame navigation, gone with the document on the next; pausing a
  site mid-page still takes effect only on the next navigation. No per-tab `removeCSS` bookkeeping.

  **Timing trade-off:** `insertCSS` fired from `onCommitted` is roughly `document_start`-class but
  can land slightly later than a declared `document_start` content script. **This needs a live
  smoke test on ad-heavy pages before any release** — confirm no first-paint flash of unhidden ads
  and that cosmetic hiding still works after a service-worker cold start.

630/630 tests (10 new), typecheck/build/lint:firefox clean (4 known warnings).

## 0.11.67

### Added
- **Firefox for Android: the popup fills the action panel.** Firefox Android opens the toolbar
  popup as a full-width panel with no anchor, where Moat's fixed 260 px column reads as a narrow
  strip. `popup.ts` now adds a `width=device-width` viewport meta and a `.moat-android` class
  (stylesheet widens `body` to `100%`, `box-sizing: border-box`) — **only when
  `navigator.userAgent` contains "Android"**. Desktop Chrome/Firefox never see the viewport meta or
  the override, so this cannot regress the desktop popup the way the unconditional v0.11.62 attempt
  did. **The Android layout itself is still unverified on a real device** — smoke test on Firefox
  Android before relying on it.

620/620 tests, typecheck/build/lint:firefox clean (4 known warnings).

## 0.11.66

### Added
- **The popup now echoes the filter-budget warning.** When the browser's shared DNR rule budget
  forces some of your ad/tracker lists off (another rule-heavy extension is the usual cause),
  `background/filterGroups.ts` already drops the least-essential groups and records it — the
  options page shows the detail and a per-list "Not active (rule budget)" badge. The popup was
  silent about it. It now shows a one-line notice ("Some filter lists are off … Open Settings")
  whenever `get-status` reports a non-empty `droppedFilterGroups`, linking to Settings. en/es/fr/de
  strings added.

620/620 tests, typecheck/build/lint:firefox clean (4 known warnings).

## 0.11.65

### Changed
- **The optional content scripts are no longer parsed on every page.** `element-picker.js` (~14 KB),
  `consent-rejector.js` (~18 KB), and `leaked-password-check.js` (~13 KB) were registered
  statically on `<all_urls>`, so ~45 KB of JS was parsed and executed on every page load even
  though the picker is a one-shot manual action and the other two back features that are **off by
  default**. Now: the picker is injected on click by `popup.ts` (`scripting.executeScript`, the
  path it already used as a stale-tab fallback), and `consent-rejector` / `leaked-password-check`
  are registered at runtime by the new `background/optionalContentScripts.ts` — via
  `scripting.registerContentScripts` — only while their setting is on, reconciled on every
  settings change and service-worker cold start (alongside the existing `reapplySettings` fan-out).
  Each script keeps its own `isEnabled()` guard as the correctness boundary. `youtube-ad-dimmer.js`
  and `feed-ad-scanner.js` stay static — already scoped to YouTube / IG+LI, so no `<all_urls>`
  cost. No user-visible behaviour change; a feature toggled on while a tab is already open takes
  effect on that tab's next navigation, same as before.

620/620 tests (10 new), typecheck/build/lint:firefox clean (4 known warnings). Live check with the
extension loaded (enable/disable "Auto-reject cookie banners", confirm the script loads/unloads;
"Block an element" still works) recommended before release.

## 0.11.64

### Fixed
- **The toolbar popup rendered shrunk.** v0.11.62 added a `width=device-width` viewport meta and a
  `max-width: 100vw` / `@media (min-width: 400px)` rule to the popup `<body>` for Firefox Android's
  full-width action panel. On Chrome the toolbar popup has no fixed viewport — it sizes itself to
  its content — so a viewport meta plus a `vw`-based width puts it in a mobile viewport model where
  `100vw` and the content width feed back on each other, Chrome resolves `100vw` small, and the
  popup settles at a shrunken width. Reverted: the popup is a fixed 260 px column again, with a
  comment blocking a re-introduction. `options.html` / `warning.html` keep their viewport meta
  (real pages, opened in a tab — unaffected). Making the popup fill the Firefox Android panel needs
  a separate, device-tested treatment.

## 0.11.63

### Changed
- **The bundled cosmetic dataset is now parsed by the service worker, not the page.**
  `content/cosmeticFilter.ts` used to `fetch` and `JSON.parse` `rules/cosmetics-meta.json`
  (~684 KB) plus 1–3 `rules/cosmetics-bucket-N.json` shards (~110 KB each) on the **page main
  thread** at `document_start`, every top-frame navigation — ~1 MB of parsing contending with the
  page's own critical-path work. `background/cosmeticIndex.ts` now owns that data: it fetches and
  parses the meta file and each domain bucket **once**, keeps them in memory for the life of the
  worker, and answers two messages — `get-cosmetic-slice` (this hostname's per-domain +
  generic-high + injection rules, up front) and `get-cosmetic-generics` (the DOM surveyor's
  token-hash batches → generic selectors). The content script still injects the same `<style>`
  blocks with the same timing; its per-navigation work drops to two `runtime.sendMessage`
  round-trips (~1–5 ms against a warm worker) plus the small `<style>` build. `cosmeticSurveyor.ts`
  no longer holds the generic index — it takes an async `resolveHashes` and keeps one request in
  flight at a time. The user's own element-picker / custom / live-fix cosmetic rules are now built
  independently of the bundled-list request, so a transient worker hiccup no longer drops them
  too. Partial form of drawback fix 2.2 from `docs/research/fixing-the-drawbacks-2026-09.md`
  (the full `scripting.insertCSS`-from-worker variant stays deferred — it only moves *where*
  injection happens, for a smaller gain and real lifecycle/timing risk).
- **`rules/cosmetics-*.json` dropped from `web_accessible_resources`.** The service worker fetches
  it via `runtime.getURL` from its own context, which needs no WAR entry — and removing it closes
  a directly-probeable `chrome-extension://<id>/rules/cosmetics-meta.json` fingerprinting surface.
  `rules/consent-rules.json` and `rules/ad-networks.json` (still fetched from content scripts) stay.

610/610 tests (updated `cosmeticSurveyor.test.ts` + new `cosmeticIndex.test.ts`),
typecheck/build/lint:firefox clean (4 known warnings). Live smoke test with the extension loaded
(cosmetic hiding on ad-heavy sites; behaviour after a service-worker cold start) recommended
before release.

## 0.11.62

### Added
- **Firefox for Android support.** `scripts/manifest.ts` now emits
  `browser_specific_settings.gecko_android` (min version 142 — the release that taught Android
  `data_collection_permissions`), which is all the existing Firefox build needs to be offered on
  Android: same content scripts, same MV3 `declarativeNetRequest` engine, no Android-specific code.
  The popup, options, and warning pages get a `width=device-width` viewport meta, and the popup
  lays out fluid — capped and centred instead of a fixed 260 px column — so it reads on a phone,
  where the action popup opens as a full-width panel. Desktop layout is unchanged. Drawback fix 3.2
  from `docs/research/fixing-the-drawbacks-2026-09.md`. Also clears a pre-existing
  `FIREFOX_ANDROID_UNSUPPORTED_BY_MIN_VERSION` web-ext warning (5 → 4).

602/602 tests, typecheck/build/lint:firefox clean (4 known warnings).

## 0.11.61

### Added
- **Collapse the empty box a blocked ad leaves behind.** `src/content/adCollapse.ts` (started from
  the cosmetic content script) does one pass on `load` plus a delayed second over
  `iframe[src] / img[src] / ins.adsbygoogle`, hides any whose `src` host is on a new curated
  `rules/ad-networks.json` (~100 display/native/video ad-network domains, each verified present in
  Moat's own DNR block set — checked into the repo, not generated) plus unfilled AdSense slots, and
  collapses up to three ancestors that were only reserving space for it (≥ 20 px tall or a standard
  IAB box size; never `<body>`/`<main>`/`<section>`/`<article>`/a landmark). Not selector-based, so
  it doesn't touch the style-engine hot path; wrapped so a failure can't break the page. Drawback
  fix 2.3 (curated-set route) from `docs/research/fixing-the-drawbacks-2026-09.md`. `ad-networks.json`
  is validated by `validate-rules.mjs` and copied into the build + web-accessible resources.

602/602 tests (14 new), typecheck/build/lint:firefox clean. Live smoke test with the extension
loaded (where DNR blocking is what creates the empty slots) still recommended before release.

## 0.11.60

### Changed
- **Dropped the flat `generic` array from `cosmetics-meta.json`.** Follow-up to v0.11.59 — nothing
  reads it now that the runtime uses `genericByHash` + `genericHigh`. `validate-rules.mjs` checks
  the two new fields' shape; the "partition drops nothing" assertion stays in `update-cosmetics.mjs`
  (which still has the parser's flat list to compare against). Meta file is ~683 KB raw / ~214 KB
  gzipped — the ~14.8k short hash keys cost ~100 KB gzipped over the old flat list, a one-time
  cached fetch traded for never building the 17k-selector `<style>` or running the post-`load`
  trim. Completes drawback fix 2.1.

588/588 tests, typecheck/build/lint:firefox clean.

## 0.11.59

### Changed
- **Generic cosmetic filtering now surveys the page instead of injecting all ~17k selectors.**
  The generic (no-hostname) element-hiding selectors are split at build time by the hash of each
  selector's anchoring class/id token (`scripts/lib/genericTokenIndex.mjs`): against the current
  lists, 1,068 have no usable anchor (`genericHigh`, ~6%) and the other ~16k are filed under
  14,792 token buckets. `cosmeticFilter.ts` injects only `genericHigh` up front; a new
  `cosmeticSurveyor.ts` (a batched `MutationObserver`, self-disabling once it stops finding
  anything or after 100k nodes) watches which class/id tokens actually appear in the DOM and adds
  just the matching generic selectors. The style engine now evaluates the dozens of generic
  selectors relevant to a page, not all 17,148, and the post-`load` `trimUnmatchedGenericRules`
  pass (~0.5–4 s of main-thread work on complex pages) is deleted along with `selectorsStillMatching`.
  Per-domain, custom, live, and CSS-injection cosmetic paths are unchanged. Drawback fix 2.1 from
  `docs/research/fixing-the-drawbacks-2026-09.md`. `cosmetics-meta.json` still carries the flat
  `generic` array for one release; a follow-up drops it.

588/588 tests (26 new), typecheck/build/lint:firefox clean. Live smoke test on ad-heavy sites
still recommended before release.

## 0.11.58

### Changed
- **The "Paused sites" list moved to the Custom Rules tab.** It was an "Exceptions" card at the
  bottom of the Protection tab, separate from the blocked/allowed/hidden-element lists it belongs
  with. Now every override — paused sites, custom block/allow domains, hidden and dimmed elements —
  is on one "what have I overridden" surface. The card is retitled *Paused sites* and its hint now
  says the pause covers subdomains too (true since v0.11.47). No behaviour or storage change; the
  list, its add box, and the Resume buttons are the same wiring. Drawback fix 3.3 from
  `docs/research/fixing-the-drawbacks-2026-09.md`.

562/562 tests, typecheck/build/lint:firefox clean.

## 0.11.57

### Changed
- **Live-update files now come from GitHub Pages, not jsDelivr.** A jsDelivr `@master` branch path
  can serve a stale copy for up to 7 days and needed a flaky manual purge; GitHub Pages sends
  `Cache-Control: max-age=600`, is Cloudflare-fronted, has no rate limit or CDN-use restriction,
  and a push propagates in minutes. New `.github/workflows/publish-live.yml` copies `live/` (and
  `site/`, if present) to a `gh-pages` branch on any push that touches them. `scripts/purge-live-cdn.mjs`
  is deleted. `LIVE_BASE_URL` in `src/background/liveUpdates.ts` is the single knob if this moves
  again — the signature + SHA-256 checks make the host untrusted regardless. **One-time setup:**
  enable Pages on the `gh-pages` branch after the workflow's first run; until then the live fetch
  404s and the extension keeps its bundled baseline (harmless while the payloads ship empty).
  Drawback fix 1.2 from `docs/research/fixing-the-drawbacks-2026-09.md`.

562/562 tests, typecheck/build/lint:firefox clean.

## 0.11.56

### Added
- **Optional Ed25519 signing for the live-update manifest.** With a public key configured in
  `src/shared/liveSigningKey.ts` (generate the pair with `node scripts/gen-live-signing-key.mjs`,
  put the private key in the `LIVE_SIGNING_PRIVATE_KEY` CI secret), `scripts/update-live-manifest.mjs`
  writes a detached `live/manifest.json.sig`, and `src/background/liveUpdates.ts` rejects any
  manifest whose signature doesn't verify (`src/background/liveSignature.ts`, WebCrypto Ed25519).
  Trust then rests on the offline signing key, not on the GitHub account or the CDN — a compromised
  account can no longer push block/allow rules. **Dormant until a key is set:** with no key, and on
  engines without WebCrypto Ed25519 (Chrome < 137), the check returns `"unverified"` and the
  channel runs on the per-payload SHA-256 check exactly as before. First of the drawback fixes from
  `docs/research/fixing-the-drawbacks-2026-09.md` (1.1).

562/562 tests (6 new), typecheck/build/lint:firefox clean.

## 0.11.55

### Fixed
- **popupGuard's live redirect-domain slice now survives a service-worker cold start.** The 18 h
  freshness guard added in 0.11.52 can skip a day's live fetch, and that fetch was the only thing
  populating `popupGuard.ts`'s in-memory live set — so after a worker restart the tab safety net
  could run on the bundled baseline alone until the next non-skipped refresh. `liveUpdates.ts` now
  persists the validated live redirect-domain list (`LIVE_REDIRECT_DOMAINS_KEY`) and
  `popupGuard.initPopupGuard()` re-hydrates from it on start. (The dynamic DNR block rules for the
  same domains were already durable across restarts; this is the fallback-of-a-fallback.)

### Changed
- **`publish.yml` targets the Chrome Web Store API v2**, not v1 — v1 is turned off 2026-10-15.
  New `chromewebstore.googleapis.com` endpoints; adds a `CWS_PUBLISHER_ID` secret. Still dormant
  until the `CWS_*` / `AMO_*` secrets exist.
- **`live/manifest.json` dropped its `generatedAt` field** so re-running `update-live-manifest.mjs`
  (every `filters:update`, every CI run) produces no git diff unless a live file's hash actually
  changed.
- Corrected the jsDelivr cache note in `liveUpdates.ts` / `purge-live-cdn.mjs`: a branch (`@master`)
  path can serve stale bytes for up to jsDelivr's **7-day** max-age, so running
  `scripts/purge-live-cdn.mjs` after a live/ change is required, not optional. `LIVE_BASE_URL` can
  be pointed at GitHub Pages (~10-min cache, refreshed on push, no purge step) if this channel is
  used often — the hash check makes the host swappable.

556/556 tests, typecheck/build/lint:firefox clean.

## 0.11.54

### Added
- **Live cosmetic-fix channel** (`live/cosmetic-fixes.json`, ships empty). A `{ "<hostname>":
  ["<selector>", ...] }` map the content script hides — plain CSS *data*, consumed via the same
  `customSelectorsForHostname` path as the user's own element-picker rules, and validated on the
  way in by the same `isSafeCosmeticSelector` sink (no `{ } < \``, bounded length; caps of 500
  domains / 50 selectors each). Where the redirect-domain list and quick-fixes compile to
  `declarativeNetRequest` rules — the grey zone of "remote content applied as rules" — a cosmetic
  fix never becomes a rule, so this is the policy-clean way to patch the most common breakage
  wave (a site changed the markup around its ad slot and the bundled selector went stale) without
  waiting on a store review. `src/background/liveUpdates.ts` fetches + hash-verifies it alongside
  the other two live files and writes the sanitised map to `storage.local`
  (`LIVE_COSMETIC_FIXES_KEY`); `src/content/cosmeticFilter.ts` reads it and merges the
  domain-scoped selectors in, kept out of the generic-selector trim. Options → live-update
  status line shows an active count (`optionsLiveStatusCosmeticFixes`, es/fr/de added). B6b from
  `docs/research/adblocker-update-feature-and-scale-mechanics-vs-moat-2026-09.md`.

556/556 tests (7 new), typecheck/build/lint:firefox clean.

## 0.11.53

### Changed
- **Live-update files now come from jsDelivr instead of `raw.githubusercontent.com`, with a
  SHA-256 payload check.** `raw.githubusercontent.com` is IP-rate-limited and its Acceptable Use
  Policy forbids CDN-style use; jsDelivr is a real CDN built to front GitHub repos. New
  `scripts/update-live-manifest.mjs` (run as the last step of `npm run filters:update`) writes
  `live/manifest.json` — a SHA-256 index of the live payload files. `src/background/liveUpdates.ts`
  fetches that manifest first, then verifies each payload's bytes against it before applying;
  a mismatch (CDN corruption, or a stale payload racing a fresh manifest during jsDelivr
  propagation) keeps the bundled baseline rather than half-applying an update. This is **not** a
  signature — TLS + the GitHub account are still the source of trust, and the runtime shape
  validators still bound what a compromised source could do (block/allow a set of domains —
  nothing that can send traffic anywhere). New `scripts/purge-live-cdn.mjs` drops jsDelivr's
  branch-path cache after a push so a fix propagates in minutes rather than up to ~12 h.
  Third of the live-update-channel hardening set from
  `docs/research/adblocker-update-feature-and-scale-mechanics-vs-moat-2026-09.md` (B2).

549/549 tests (2 new), typecheck/build/lint:firefox clean.

## 0.11.52

### Changed
- **Live-update fetch cadence hardened** (`src/background/liveUpdates.ts`), so the daily
  `raw.githubusercontent.com` fetch stays ~daily regardless of how often the service worker
  cycles, and stays polite at scale:
  - The alarm is now **created only if it doesn't already exist**. `alarms.create` with an
    existing name *replaces* it and resets its schedule, and `initLiveUpdates()` runs on every
    service-worker cold start — so the old fixed `delayInMinutes: 1` could re-arm and fire far
    more than once a day on a browser that churns its worker.
  - A **freshness guard** (`shouldSkipRefetch`, pure + unit-tested): if the last fetch *succeeded*
    within 18 h, the periodic tick does the filter-group budget re-check but skips the network
    work. The 24 h alarm period still guarantees at least a daily refresh.
  - The **first-ever** fetch delay is now jittered 30–180 min, so freshly-installed copies don't
    hit the host in a synchronized burst.
  - Dropped **`cache: "no-store"`** from both `fetch()` calls — it forced every request past the
    CDN edge to origin. With the guard keeping this to ~once/day, honouring the host's
    `Cache-Control` (an edge hit / 304) is the cheaper path.
  - Second of the live-update-channel hardening set from
    `docs/research/adblocker-update-feature-and-scale-mechanics-vs-moat-2026-09.md` (B3, B4).

547/547 tests (5 new), typecheck/build/lint:firefox clean.

## 0.11.51

### Changed
- **The live "quick fixes" channel now only carries `block`/`allow` rules — the query-param-strip
  (`stripParams`) shape is removed.** `stripParams` compiled to a `redirect`/`queryTransform`
  `declarativeNetRequest` rule, and `redirect` is an *unsafe* DNR action type. Applying an unsafe
  rule from a *remotely fetched* source (`live/quick-fixes.json`) is exactly the pattern Chrome's
  MV3 Web Store review enforced against when it made AdGuard permanently remove its "Quick Fixes
  filter" in early 2025. `block` and `allow` are *safe* action types and cannot send traffic
  anywhere, so they're the whole surface this remote channel gets now. The channel ships empty
  (`live/quick-fixes.json` is `[]`), so this is a policy-posture change with no behaviour change.
  A query-param strip that genuinely needs a fast push belongs in a bundled static ruleset
  refreshed by `npm run filters:update`. (`src/background/quickFixRules.ts`; first of a set of
  live-update-channel hardening changes from `docs/research/adblocker-update-feature-and-scale-mechanics-vs-moat-2026-09.md`.)

542/542 tests, typecheck/build/lint:firefox clean.

## 0.11.50

### Added
- **"Uncloak disguised trackers" now works on Chrome too**, not just Firefox. Chrome has neither
  `dns.resolve()` nor a blocking `webRequest` listener (MV3 removed the latter), so this can't be a
  port of the Firefox path (`background/cnameUncloak.ts`): the new `background/cnameUncloakChrome.ts`
  observes (non-blocking) the same "is this hostname a disguised subdomain of the page you're on"
  candidates Firefox already gates on, resolves via Cloudflare's public DoH endpoint, and on a
  confirmed cloak adds a dynamic `declarativeNetRequest` block rule for that specific hostname going
  forward. Two real, disclosed trade-offs against the Firefox path, spelled out in this setting's own
  Chrome-specific copy in Settings, the README, and `PRIVACY.md`: the very first request to a
  newly-discovered cloak in a session isn't blocked (nothing can synchronously delay a real request
  while an async DoH lookup completes under MV3), and candidate hostnames are sent to a third party
  (Cloudflare) rather than staying inside the browser's own resolver the way Firefox's path does.
  Requires a new Chrome-only, non-blocking `webRequest` permission (added to `scripts/manifest.ts`) --
  called out here rather than left for users to notice in an update diff. Stays opt-in, off by
  default, same `cnameUncloaking` setting as before.

542/542 tests (11 new), typecheck/build/lint:firefox clean.

## 0.11.49

### Added
- **Cosmetic filtering now supports AdGuard's CSS-injection rules (`#$#`/`#@$#`),** not just plain
  `##` hide rules. Measured directly against Moat's 7 bundled AdGuard filter lists before building
  anything: of 119,391 real cosmetic-syntax lines, 8,778 (7.4%) are CSS-injection — most commonly a
  cookie-banner hide paired with an `overflow`/`position` reset that un-sticks page scroll once the
  banner's gone — silently dropped until now. Still plain CSS a `<style>` tag can express (no JS
  engine, no MutationObserver, no new trust boundary): `scripts/lib/parseCosmeticRules.mjs` parses
  the new syntax, `scripts/update-cosmetics.mjs` validates each declaration with a real jsdom CSS
  parse (not just a substring check) plus a fast blocklist for known escape vectors (`</style`,
  backtick, `@import`, `expression(`), and ships it through the same 64-bucket domain-hash sharding
  hide selectors already use — no extra fetch per page load. `src/content/cosmeticFilter.ts`
  injects matched rules into their own `<style>` block, kept separate from the generic hide block so
  the existing `document_idle` unmatched-selector trim can never wipe them out.
- **Decided not to build AdGuard/uBO's "extended selector" (procedural) filters** (`:contains()`,
  `:matches-css()`, `:xpath()`, etc.), on the record. Same measurement pass found only 7 of 119,391
  real cosmetic lines (0.0%) use this syntax — building a JS-matching-engine, MutationObserver-driven
  architecture for 7 rules isn't justified. Documented in `docs/design-notes.md`'s "Researched but
  not built yet" section alongside the reasoning for declining a countermeasure to YouTube's
  ad-blocker-detection-and-playback-block escalation (first-party, server-side, actively litigated —
  Moat's existing `youtubeAdDimmer.ts` already solves the narrower, safer problem of dimming ad
  content, and that stays the right scope boundary).

531/531 tests (23 new), typecheck/build/lint:firefox/validate:rules clean.

## 0.11.48

### Fixed
- **Toggle switches had no visible keyboard focus indicator.** The real `<input>` behind every
  `.switch` (popup pause toggle, the 9 Settings toggles, sync toggle) is zeroed to 0x0px so only its
  `.track`/`.thumb` siblings render — with no `:focus-visible` rule anywhere in `theme.css`, a
  keyboard user tabbing through either surface had no way to see which toggle was focused. Added
  `.switch input:focus-visible + .track { outline: 2px solid var(--accent); outline-offset: 2px; }`,
  shared by both popup and Settings.
- **Popup status text failed WCAG AA contrast.** `.site-state`'s blue (`#3f78e0`) computed to 4.22:1
  against the card's white background, just under the 4.5:1 threshold for text this size. Darkened
  to `#3572d6` (same hue, 4.6:1), applied to both the text and its status dot.
- **Two popup actions failed silently on a background-worker hiccup.** `renderUiNotices()` (the
  onboarding/"what's new" cards) and the "Report a problem…" click handler both called
  `browser.runtime.sendMessage` with no error handling — the former left an unhandled promise
  rejection in the console with the cards just never appearing (harmless enough to skip silently,
  now explicitly caught with a comment saying so); the latter left a user's click doing nothing with
  zero feedback, now caught and flashed onto the button itself via a new `popupReportError` locale
  key (added to all 4 locales, i18n test suite still green).
- **A dynamic-rule-apply failure in custom block/allow rules vanished with no diagnostic trail.**
  `applyCustomRules.ts`'s outer `catch` swallowed everything unconditionally — malformed domains are
  already filtered out upstream (`customRules.ts`'s `filterValidDomains`, which does `console.warn`
  per-skipped entry), so anything actually reaching this catch is a real rule-budget hit or API
  failure, not the benign case the old comment implied. Now logs via `console.warn` instead of
  disappearing silently.

508/508 tests, typecheck/build/lint:firefox clean.

## 0.11.47

### Fixed
- **"Pause on this site" ignored subdomains.** `disabledSites` was checked with a plain
  `.includes(hostname)` in three places — `background/settings.ts`'s `isSiteDisabled` (drives the
  popup's pause toggle and site-disabled badge), `content/siteDisabled.ts`'s `isDisabled` (read by
  `cosmeticFilter.ts`, `consentRejector.ts`, `leakedPasswordCheck.ts`, `feedAdScanner.ts`, and
  `youtubeAdDimmer.ts`), and `content/bridge.ts`'s `sendConfig` (drives the MAIN-world popup guard
  and fingerprint guard). Pausing Moat on `example.com` left it fully active on `shop.example.com`
  or `www.example.com` — the one hostname list in the codebase that didn't get subdomain-inclusive
  matching, despite three other domain lists (`cosmeticSelectors.ts`, `cnameUncloakMatch.ts`,
  `redirectDomainMatch.ts`) already having it via the shared `domainChain()` helper. Added
  `matchesDomainOrSubdomain()` to `src/shared/domainChain.ts` and switched all three call sites to
  it, so pausing a site now pauses that site and every subdomain of it, consistent with how the
  rest of Moat already treats domain lists.

508/508 tests (9 new), typecheck/test/build/lint:firefox clean.

## 0.11.46

### Changed
- **Cut redundant per-page-load settings reads.** Up to 5 separate content scripts
  (`cosmeticFilter.ts`, `consentRejector.ts`, `feedAdScanner.ts`, `youtubeAdDimmer.ts`,
  `leakedPasswordCheck.ts`) each independently called `getEffectiveSettingsHere()` on every page
  load — each its own `storage.local.get` + `storage.managed.get` pair for the identical data, up
  to 5x redundant browser-storage IPC round trips per navigation. Each is built as its own
  self-contained bundle (see `scripts/build.mjs`), so a plain module-level cache wouldn't have
  deduped across them — they only share the page's JS global object, not any imported module's
  state. The cache now lives on `globalThis` instead, shared across whichever of the 5 scripts
  actually run on a given page, and is invalidated on the same `storage.onChanged` event several of
  them already listen to for their own live-toggle behavior (e.g. `feedAdScanner.ts` stopping its
  observer immediately when a setting is switched off in Settings, without needing a reload) — so
  this doesn't trade the redundant reads for stale settings mid-session. New
  `src/content/siteDisabled.test.ts` (7 tests) covers the caching, the cross-module sharing, and
  the invalidation paths directly.

499/499 tests (7 new), validate:rules/typecheck/build/lint:firefox clean.

## 0.11.45

### Fixed
- **The Chrome Web Store / AMO submission zip was not actually a zip file.** `scripts/zip.mjs`
  shelled out to `tar -a -c -f x.zip ...`, assuming Windows' bsdtar. GNU tar (which shadows
  Windows' bsdtar on this machine's PATH via Git Bash, and is what `ubuntu-latest` uses in
  `.github/workflows/release.yml`) doesn't know how to produce the zip container format via `-a` —
  it silently fell through to writing a plain uncompressed tar archive with a `.zip` extension
  (confirmed: `file chrome.zip` reported "POSIX tar archive," not a zip). Every past tagged
  release's store-upload artifacts were almost certainly the same broken non-zip file, not just a
  local dev-machine issue. Now uses each platform's real zip tool instead — `Compress-Archive` on
  Windows, the `zip` CLI on POSIX/CI — verified end-to-end (`unzip -t` integrity check on every
  entry, both targets).
- **A test file (`src/_locales/localeParity.test.ts`) was shipping inside every built extension's
  `_locales/` folder** — Chrome Web Store, AMO, and every local unpacked load included. Found while
  fixing the zip script above (`scripts/build.mjs`'s `_locales` copy was a blanket recursive copy
  with no filter). Harmless functionally, but real dead weight in every submission.
- **Fixed a real bug in the zip fix's own first draft**: `Get-ChildItem -Exclude` is silently a
  no-op when combined with `-LiteralPath` on Windows — caught by manually re-creating the exact
  scenario it's meant to guard (a stale `_metadata/` dir from loading unpacked for local testing)
  and confirming it still leaked into the archive. Switched to `-Path` with a wildcard, which is
  what actually makes `-Exclude` take effect.

492/492 tests, validate:rules/typecheck/build/lint:firefox clean; `unzip -t` integrity-verified
both `chrome.zip` and `firefox.zip`, with and without a `_metadata/` dir present.

## 0.11.44

### Fixed
- **Cosmetic filtering and consent auto-reject were silently broken in real Chrome usage.**
  Live-testing the previous release surfaced `cosmetic-filter.js`/`consent-rejector.js` failing to
  fetch `rules/cosmetics-manifest.json`/`rules/consent-rules.json` with "Resources must be listed
  in the web_accessible_resources manifest key" — a pre-existing gap, not something the previous
  release introduced (confirmed against this file's full history: `rules/*` was never declared).
  Chrome attributes an isolated-world content script's `fetch()` of a `chrome-extension://` URL to
  the page's own origin, so any resource it fetches needs the same `web_accessible_resources`
  listing a page script would. Since cosmetic filtering runs on every page by default, this meant
  the ad-remnant-hiding half of Moat (network blocking itself was unaffected) likely never actually
  worked end-to-end in a real browser. New entry covers `rules/cosmetics-*.json` (manifest, meta,
  and all 64 shard buckets) and `rules/consent-rules.json`; gets the same `use_dynamic_url` Chrome
  treatment as the rest of `web_accessible_resources` automatically.

492/492 tests, validate:rules/typecheck/build/lint:firefox clean.

## 0.11.43

### Security
- **Reduced how easily Moat itself can be fingerprinted by fraud/bot-detection scripts.** Traced a
  real report of banking/checkout and e-commerce sites hard-blocking or CAPTCHA-looping until Moat
  was uninstalled to two documented detection techniques Moat had no defense against:
  - **Chrome only:** the redirect-stub and Athena-warning `web_accessible_resources` entries used a
    static, extension-ID-keyed path, directly probeable via
    `fetch("chrome-extension://<id>/...")` — a known technique fraud vendors use to fingerprint
    which extensions are installed. Now declared with `use_dynamic_url: true`, the same mitigation
    uBlock Origin Lite ships for its own DNR-redirect resources; a fresh, unguessable path is
    generated per browser session instead. Firefox needs no equivalent — it already randomizes the
    per-install extension UUID by design.
  - **Both browsers:** every native function/getter Moat patches (`window.open` — always installed,
    not just opt-in; plus, only when fingerprint resistance is on, canvas `toDataURL`/`toBlob`/
    `getImageData`, `AudioBuffer.getChannelData`, WebGL `getParameter`, and the
    `hardwareConcurrency`/`deviceMemory` getters) still returned real JS source from
    `Function.prototype.toString`, the standard native-tamper check fraud-detection vendors use —
    ironically making the fingerprint-resistance feature *more* detectable than doing nothing. New
    `src/content/nativeToString.ts` masks all of them to report as `[native code]`, matching what
    the unpatched API would have returned.

492/492 tests (6 new), validate:rules/typecheck/build/lint:firefox clean.

## 0.11.42

### Fixed
- **A long hostname no longer pushes the popup's on/off toggle out of the site card.** The
  hostname sits in a flex child that kept its full intrinsic width, so a hostname with no break
  opportunity (one long label, no dots) shoved the switch past the card's right edge and out of
  view. The wrapper now gets `min-width: 0`, and `.host` breaks anywhere and clamps to two lines
  with an ellipsis instead of overflowing. The paused banner, which interpolates the same string
  into a sentence, gets `overflow-wrap: anywhere` for the same reason.

486/486 tests, typecheck/build/lint:firefox clean.

## 0.11.41

### Changed
- **Visual polish across the popup and Settings.**
  - **Links are now a distinct blue and underlined.** `--accent` was `#d7dae0`, near-white and
    indistinguishable from body text; it's now `#6f9be0`, matching the blue the popup already uses
    for the "protected" state.
  - **Toned down the toggle-on green** from the acid `#4ae03f` to `#43c13a`.
  - **Popup: removed the brown gradient.** The body faded from charcoal to an olive-brown
    (`#34322d`); it's a flat neutral dark now. The dozen scattered `rgba(255,255,255,…)` values are
    consolidated into four popup-local tokens.
  - Popup: the Ads/Trackers/Popups chips are rounded rectangles instead of full pills, with 10px
    (was 9px) labels; the three action buttons are one stacked group instead of a two-button row
    plus a lone third.
  - Settings: tighter type hierarchy (card titles 13px, hints 12.5px, section labels 11px bold),
    and the Trackers tab uses spacing instead of divider lines between rows, with descriptions
    trimmed to the first sentence (`buildCompanyInfo`) and clamped to two lines.

486/486 tests (1 new), validate:rules/typecheck/build/lint:firefox clean.

## 0.11.40

### Added
- **A "Trackers" tab in Settings** — the Ghostery-style per-company drill-down from the
  competitive-gap audit (item c), redone without touching the popup. The popup's flat "By company"
  list is unchanged; the new tab shows the same list for whichever normal tab you last had open,
  each company with a one-sentence description and website link. (An earlier version, v0.11.13,
  put an expanding drill-down *inside* the popup and was reverted as unwanted popup UI.)
  - Descriptions come from Ghostery's TrackerDB, already bundled for the attribution itself. A new
    build step writes `rules/dnr/company-info.json` (company name → description + URL, deduped to
    the ~1,300 companies actually attributed to a shipped rule — 1,313 this build). The options
    page fetches it lazily, only when the tab is opened; it's never loaded by the popup.
  - The background worker records the last focused `http(s)` tab (`src/background/lastNormalTab.ts`)
    so the Settings page — which has no page of its own — knows which tab to report on. It holds a
    single tab id and nothing about its contents.
  - Firefox shows the tab with an explanatory line: per-request attribution needs
    `declarativeNetRequest.getMatchedRules`, which Firefox doesn't implement.

13 new tests (485/485 overall), validate:rules/typecheck/build/lint:firefox clean (5 warnings,
unchanged).

## 0.11.39

### Changed
- **Rewrote the Settings page copy.** A pass over every label and hint on the options page,
  checked against how uBlock Origin, AdGuard, and Ghostery word their own settings:
  - **Removed the competitor reference.** The "New noise each session" hint (formerly "Rotate
    noise every browser session") explained itself as "closer to Brave's model" in three sentences
    with a semicolon and a philosophical aside. It's now two plain sentences that say what the
    toggle does. The "Brave" name is gone from the English string and all three translations.
  - **Dropped "(Off by default)" from every hint.** No mainstream blocker annotates default state
    in the description -- the toggle already shows it, and the text is wrong-looking once a user
    turns the setting on.
  - **Consistent style:** sentence-case section headers ("Advanced protection", "Filter updates",
    "Cosmetic filtering", previously Title Case), hyphenated compounds ("third-party" not "third
    party"), verb-first labels, and one plain sentence per hint instead of two or three.
  - **Tightened the About tab.** The Privacy section's dense `Label:` paragraphs are one line
    each; the rule-match-logger and managed-install notes are shorter.
  - Spanish/French/German keep the older wording for the other strings for now (still first-draft
    machine translations) -- only the Brave reference was removed there. `localeParity.test.ts`
    stays green (no keys or placeholders changed).

472/472 tests unchanged, typecheck/build/lint:firefox clean.

## 0.11.38

### Fixed
- **The extension would not load in Chrome at all** -- `chrome://extensions` "Load unpacked"
  failed with *"Invalid type for attribute 'additionalProperties'. Could not load manifest."*
  A regression from v0.11.31: that release added `"additionalProperties": false` to
  `src/managed_schema.json` (three places -- the root, `athena`, and `athena.policyPublicKey`).
  Chrome's managed-storage schema compiler is a restricted subset of JSON Schema where
  `additionalProperties` **must** be a schema object (as `managedFilterGroups` already uses,
  `{ "type": "boolean" }`); a bare `false` -- valid in standard JSON Schema -- makes Chrome
  reject the whole file, and with it the extension. Firefox's `web-ext lint` doesn't validate
  this, so CI stayed green and it only surfaced on a manual Chrome load. All three are removed;
  disallowing unknown managed keys was documentation intent only (Chrome ignores unknown policy
  keys regardless). New `src/managedSchema.test.ts` walks the schema and fails if any
  `additionalProperties` is a boolean again.

3 new tests, 472/472 overall, validate:rules/typecheck/build/lint:firefox clean.

## 0.11.37

### Added
- **Closed the surviving coverage gaps from the competitive-gap audit**
  (`docs/research/competitive-gap-audit.md`, section 3f): a new first-party ruleset
  (`ruleset_trackers-extra.json`, generated in `scripts/update-filters.mjs` alongside the existing
  GPC and ClearURLs-gap rules so it survives `filters:update` reruns) adds plain block rules for
  eight error-reporting and social ad/conversion endpoints the bundled AdGuard lists verifiably
  miss. Each was checked against the shipped rulesets first:
  - **Bugsnag** (`notify.bugsnag.com`, `sessions.bugsnag.com`) and the **Sentry ingest hosts**
    (`ingest.sentry.io`, `ingest.us.sentry.io`, `ingest.de.sentry.io`) had no domain-anchored rule
    at all; `sentry-cdn.com` and `bugsnag.com` were only blocked behind an `adblock-tester.com`
    initiator -- a test-page rule that never fires on a real site. `sentry-cdn.com` (the SDK
    loader) is now blocked outright.
  - **`an.facebook.com`** (Facebook Audience Network) was only touched by a param-strip redirect on
    `||facebook.com^`, which neither blocks nor matches the subdomain.
  - **`ads.pinterest.com`** (the Pinterest tag / conversions API) is nominally caught by AdGuard's
    generic `://ads.` rule, but that rule excludes the `image` and `xmlhttprequest` resource types
    -- exactly how the tag phones home.

  Scoped to the telemetry hostnames, not the vendors' own dashboards (`app.bugsnag.com`,
  `sentry.io`), so using those products is unaffected; `main_frame` is left out of the rules'
  resource types so a direct navigation to one of these hosts still resolves rather than hitting a
  block. Folds into the existing "AdGuard Tracking Protection filter" row in Filter Lists and the
  popup's Trackers bucket rather than adding a separate row.

469/469 tests unchanged, validate:rules/typecheck/build/lint:firefox clean.

## 0.11.36

### Security
- **Hardened the content-script `postMessage` trust boundary**, closing three findings from an
  internal security pass. None were data exfiltration or RCE -- Moat's zero-telemetry posture was
  never in question -- but each let a visited page weaken a protection or pollute a log it should
  not be able to reach.
  - **`blocked` messages are now token-guarded.** `bridge.ts` forwarded any same-window
    `{source:"moat", type:"blocked"}` message to the background; only the `config` direction
    carried the per-page-load `guardToken`. A page could post fake block events to inflate the
    badge or, on an Athena-connected enterprise install, feed the org a fabricated
    `popup-redirect` security event with an attacker-chosen domain. The guards now echo the
    locked token and `bridge.ts` forwards only when it matches.
  - **The `config` trust-on-first-use lock no longer loses the race.** `bridge.ts` sent its real
    `config` message only after an async storage read, so a page's first inline script could post
    its own `config` first and win the guards' lock -- pinning `disabled:true` (popup guard
    silently off) or a known `fingerprintSeed` (predictable noise) while the popup still showed
    protection as on. `bridge.ts` now claims the lock synchronously at `document_start`, before
    any page script runs, with placeholder values matching the guards' existing pre-config
    defaults; the real values follow under the same token.
  - **Cosmetic-selector validation is unified.** The element-picker save path
    (`settings.ts` `addSelectorRule`) skipped the `` `{ } < ` `` check that the settings-import
    path already applied, though both feed the same injected `<style>` block. Both now call one
    shared `isSafeCosmeticSelector` (`src/shared/selectorSafety.ts`). Not web-exploitable today
    (no `externally_connectable`; `generateSelector.ts` never emits those characters), a
    defense-in-depth consistency fix.

4 new tests, 469/469 overall, typecheck/build/lint:firefox clean.

## 0.11.35

### Added
- **"Report card"-style popup summary**, closing another open competitive-gap-audit item. A small
  qualitative line under the existing block count -- "Light"/"Moderate"/"Heavy tracking blocked" --
  reframing DuckDuckGo's most legible non-technical pattern over data the popup already computes.
  Deliberately not a before/after grade the way DuckDuckGo's is: Moat has no counterfactual
  measurement of what a page would have loaded without it, so `shared/protectionLevel.ts` buckets
  the same real, already-accurate count rather than fabricating a comparison. New locale strings
  translated across all 3 languages shipped last version, keeping `localeParity.test.ts` green.

5 new tests, 465/465 overall, typecheck/build/lint:firefox clean.

## 0.11.34

### Added
- **First real translations: Spanish, French, and German**, closing the oldest open item from the
  competitive-gap-audit (i18n infrastructure has existed since 0.11.8–10 with zero non-English
  locales shipped until now). First-draft machine translations across all 119 message keys, not
  yet reviewed by a native speaker -- treat as provisional. New
  `src/_locales/localeParity.test.ts` checks every non-English locale against English for
  identical keys and identical `$PLACEHOLDER$` tokens, so future drift (a new English string added
  without its translations) fails CI immediately instead of surfacing as a silent fallback or a
  literal `$COUNT$` shown to a user.

10 new tests, 460/460 overall, typecheck/build/lint:firefox clean.

## 0.11.33

### Changed
- **Athena security events now carry the actual domain, closing the audit finding that quietly
  capped the new cross-product correlation feature.** `security-rule` events (Moat's malicious-
  urls/phishing-urls/scam/badware DNR matches -- the primary detection path) and `popup-redirect`
  events previously only carried an opaque `{rulesetId, ruleId}` reference or nothing at all, so
  Athena's correlation query (which matches on domain) could essentially only ever fire for the
  rare "override" event category. New `background/securityRuleDomain.ts` resolves a matched
  security rule back to its domain by fetching and indexing the bundled ruleset -- only when
  Athena is actually connected, so this costs nothing on a normal install even one that hits a
  security-list match. `popup-redirect` events now read the domain directly off the intercepted
  request, which was already available and simply wasn't being passed through. Deliberately more
  permissive than the original design: the domain was never new information (it's already public,
  sitting in Moat's own openly-published AdGuard-sourced filter lists), and this path only ever
  runs under enterprise-managed, consented monitoring -- keeping it opaque only prevented the one
  thing an Athena-connected deployment most wants.

8 new tests (`securityRuleDomain.test.ts`), 450/450 overall, typecheck/build/lint:firefox clean.

## 0.11.32

### Changed
- **The Athena integration client (0.11.31) now speaks Athena's real, implemented API** instead of
  a placeholder contract: `ManagedPolicy.athena` gained a required `agentId` (Athena's
  `security_agents` identifier), the bootstrap exchange sends
  `{tenant_id, agent_id, enrollment_secret}` and expects `{access_token, expires_at}` matching
  Athena's actual `/v1/security/agent-token` endpoint, and outgoing security events now match
  Athena's real `/v1/security/events` schema (`source_event_id`, `occurred_at`, `action`,
  `severity`, `rule_id`, `target_indicator`, `evidence`) instead of Moat's own invented shape.
  Policy-artifact signing moved from ECDSA P-256 to **Ed25519**, matching Athena's own signing key
  type. Also lands `athenaPolicyRules.ts`/`athenaPolicySync.ts` (the signed policy-fetch pipeline)
  and the `warning.html` interstitial for Athena-policy-blocked domains, previously built but not
  yet committed. Verified this pass by reading Athena's actual FastAPI routes/schemas
  (`apps/api/src/athena/routes/security_events.py`, `schemas.py`) directly, not assumed.
- **`canonicalPolicyPayload` (new in this pass, `shared/athenaPolicySignature.ts`) reconstructs the
  exact canonical JSON bytes Athena signed** -- sorted keys, no whitespace, matching Athena's own
  `json.dumps(value, sort_keys=True, separators=(",", ":"))` -- since Athena's real policy response
  returns a parsed `policy` object, not a pre-serialized string the way the earlier placeholder
  assumed. Added 6 tests pinning its exact output, including a full sign/verify round-trip using
  the same call shape `athenaPolicySync.ts` actually uses. One documented, currently-dormant gap:
  Python's `json.dumps` escapes non-ASCII by default and `JSON.stringify` doesn't -- harmless today
  since the policy schema's only string field (`blockedDomains`) is validated ASCII-only, flagged
  in code for whoever adds a free-text policy field later.

### Fixed
- Two stale doc comments left over from the ECDSA-P256-to-Ed25519 signing-algorithm switch (one
  self-contradicting sentence in `athenaPolicySignature.ts`, one in `types.ts`) and one describing
  the bootstrap request's old placeholder shape instead of Athena's real one.
- README's Permissions section still said "the two narrow cases where its own code talks to a
  network at all" -- stale since well before this pass; PRIVACY.md has documented five for a while.

## 0.11.31

### Added
- **Optional, enterprise-only Athena integration (client half).** No Settings toggle, no effect on
  any normal install -- it activates only when an organization's own `chrome.storage.managed`
  policy provisions a new `athena` object (`src/managed_schema.json`). When present,
  `src/background/athenaIntegration.ts` exchanges a provisioned bootstrap secret for a short-lived
  session token (`browser.storage.session` only, same pattern as the per-session
  fingerprint-rotation seed), then flushes a batch of minimized security events every five minutes:
  one per request blocked by the malicious-urls/phishing-urls/scam/badware filter lists
  specifically (via a new `src/shared/securityRuleCategories.ts` classifier over the same
  `getMatchedRules()` data the popup's block-count breakdown already uses), and one per
  popup/redirect-firewall catch (Firefox-compatible, since `getMatchedRules` isn't). Every event
  carries a category, a risk tier, and an opaque `{rulesetId, ruleId}` reference -- never the URL,
  page content, or browsing history that triggered the block. Blocking itself never depends on any
  of this: events are queued after a block already happened locally, and a flush failure just
  retries next tick. See the README's new "Athena integration" section and `PRIVACY.md` item 5 for
  the full disclosure. Athena's own corresponding server endpoints aren't built yet, so this stays
  entirely inert on both sides for now -- this is the client half only.

## 0.11.30

### Fixed
- **5 content scripts read the same settings blob twice per page load.** `cosmeticFilter.ts`,
  `consentRejector.ts`, `leakedPasswordCheck.ts`, `feedAdScanner.ts`, and `youtubeAdDimmer.ts` each
  independently called `browser.storage.local.get` for their own feature flag, then separately
  called `isDisabledHere()` (via `siteDisabled.ts`), which did its own independent read of the exact
  same key plus a managed-policy fetch. `siteDisabled.ts` now exposes a single
  `getEffectiveSettingsHere()` that reads once and returns the full effective settings; all 5
  scripts derive both their feature flag and the disabled-here check from that one read. Cuts each
  script from 2 `storage.local` reads to 1, on the single most-executed code path in the extension.
- **`npm run zip` had no exclusion filter**, so Chrome's own `_metadata/generated_indexed_rulesets/`
  (written into `dist/<target>` the first time that build is loaded unpacked for local testing, not
  produced by `npm run build`) would silently ship inside a Chrome Web Store submission zip if `zip`
  were ever run without a preceding rebuild -- the same class of mistake that produced a
  stale-version zip earlier in this project's history, caught only by manually inspecting the zip's
  bundled manifest. `zip.mjs` now excludes `_metadata` explicitly and prints a non-fatal warning if
  it finds that directory present, recommending a rebuild.
- **Opt-in settings sync failed silently, with zero indication anywhere in the UI.**
  `browser.storage.sync` caps at ~100KB total / ~8KB per item; a user with enough custom rules or
  site-list entries could exceed that and never find out sync had stopped working, since the failure
  was caught and swallowed with no status recorded. Sync attempts now record `{ok, when}` to a
  dedicated (non-synced) storage key, and the options page shows a hint under the sync toggle when
  the last attempt actually failed -- silent otherwise, same "only speak up when something's wrong"
  posture as the filter-budget warning.

## 0.11.29

### Fixed
- **`PRIVACY.md` and the options page's About-tab privacy summary no longer match what Moat
  actually does.** Found while assessing Chrome Web Store launch readiness: neither document
  mentioned the leaked-password check (sends a 5-character hash prefix to Have I Been Pwned,
  opt-in) or the quick-fixes live-update channel, and both overstated "everything stays local" now
  that opt-in settings sync exists. Both documents now accurately disclose every case where Moat's
  code talks to a network, what's sent, and that opt-in features go to a third party (HIBP) or the
  user's own browser-vendor sync account -- never to Moat's developer. Added a direct link to the
  full privacy policy from the About tab (previously only linked from the README).

## 0.11.28

### Fixed
- **An internationalized custom-rule domain (e.g. `münchen.de`) was silently rejected.**
  `customRules.ts`'s hostname validation is ASCII-only by construction (it gets interpolated
  straight into a DNR `urlFilter`), so any non-ASCII domain failed outright with no visible
  feedback beyond a `console.warn` in the background service worker's own console -- invisible to
  a real user, who'd just see their custom block/allow rule for a real domain silently not exist.
  Domains are now run through the `URL` API's own host parser first, which performs the same
  IDNA-to-punycode conversion a real request's hostname is normalized to anyway (`münchen.de` ->
  `xn--mnchen-3ya.de`). Guarded so this can't accept more than the old check did -- a domain with
  a path, port, or credentials attached is still rejected exactly as before.

## 0.11.27

### Fixed
- **The cosmetic-filter document-idle cleanup pass could block the main thread for several
  seconds on a complex page.** `trimUnmatchedGenericRules` ran `document.querySelector` once per
  generic selector (~17,000 of them) in a single synchronous pass; measured directly in real
  Chrome (not jsdom, which badly overstates the cost): 4.1 seconds against a 5,000-element DOM
  (roughly a long feed page), 560ms even on a modest 800-element page. Now runs in 200-selector
  batches scheduled across `requestIdleCallback` slices -- worst single batch measured at 52ms
  after the fix, page stays fully interactive throughout. Ad-hiding itself is unaffected either
  way (it's driven by the full, untrimmed selector set the whole time); this only speeds up when
  the style-engine bookkeeping optimization kicks in.

## 0.11.26

### Added
- **Already-redundant rules are now pruned automatically at build time.** `scripts/update-filters.mjs`
  runs a new `scripts/lib/pruneRedundantRules.mjs` over every non-security ruleset: a rule
  blocking `sub.example.com` is dropped when another rule in the same list already blocks an
  ancestor domain (`example.com`) with an equal `resourceTypes` set, since `declarativeNetRequest`'s
  own `||` domain anchor already matches every subdomain -- no change in what's actually blocked,
  verified by a regression test asserting the pruned rule set blocks exactly the same sample
  requests as the unpruned one. Automates Finding 1 from
  `docs/research/dnr-rule-consolidation-audit.md`; today's run pruned 4,726 rules (271,262 shipped
  total, down from ~276,000).

## 0.11.25

### Changed
- **`applyFilterGroupState` no longer reapplies an unchanged, fully-successful state on every
  service-worker cold start.** MV3 service workers re-run their whole top-level module (including
  the reapply that runs at startup) on every wake -- any page navigation after ~30s idle is
  enough, not just an actual settings change. A fingerprint of the desired state (settings +
  manifest) is now cached in `storage.session` after a fully successful apply and checked first;
  a degraded (budget-limited) state is never cached this way, so it keeps retrying as before.
- **Budget that frees up (e.g. from disabling another extension, which Moat's own warning already
  suggests) is now proactively rechecked once a day**, piggybacked on the existing `liveUpdates.ts`
  alarm rather than a new one -- no new permission needed. Previously this only recovered
  whenever a service-worker cold start happened to occur on its own.

## 0.11.24

### Fixed
- **Settings import validated shape but not content for `customCosmeticRules`/`customGrayscaleRules`.**
  Their selector strings end up live in an injected `<style>` element (`cosmeticFilter.ts`); a
  selector containing `}` could close that block early and inject an unrelated CSS rule into
  every matching page. Can't lead to script execution (`textContent` never re-enters the HTML
  parser) and only reaches a victim if they import an untrusted settings file themselves, but
  flagged by this session's security-review pass as worth closing regardless. `validateImportedSettings`
  now rejects selectors containing `{`, `}`, `<`, or `` ` `` (none of which a real CSS selector
  needs), and every imported array/record field is now length-capped -- an import is untrusted
  file content, not just untrusted shape.

## 0.11.23

### Added
- **A fresh install now starts from a much smaller "Lite" filter preset instead of implicitly
  enabling every filter group.** `filterGroups: {}` (the untouched default) reads as "every group
  on" -- summing Moat's 11 bundled groups comes to roughly 276,000 rules, about 9x the 30,000
  static rules Chrome guarantees any one extension, with the rest drawn from a budget shared across
  every installed extension (see the graceful-degradation work in 0.11.19-0.11.22). A brand new
  install now seeds `filterGroups` to the new "Lite" preset (~89,000 rules: Essential's ads/popup/
  malware/scam coverage, minus the single largest security list) via
  `browser.runtime.onInstalled`'s `details.reason === "install"` -- the one signal that
  distinguishes a true fresh install from every later browser restart or extension update, which
  are left untouched. Existing installs are unaffected; a synced settings copy from another device
  (`seedFromSyncIfEmpty`) still takes priority over the new default when one exists. "Lite" is also
  now a selectable preset in Settings alongside Off/Essential/Standard/Strict, not just an
  install-time default.
- Moved `filterPresets.ts` from `src/options/` to `src/shared/` (pure module, no browser APIs) --
  the background bundle now needs it too, to apply the "Lite" preset on fresh installs.

## 0.11.22

### Fixed
- **A filter list's toggle could show "on" while actually being inactive**, with no per-row
  indication -- only a summary line at the top of the tab named which lists the rule-budget retry
  had to drop. Prompted by the reasonable question of what a toggle is even for if it doesn't
  reflect what's really happening: each row for a list in `droppedGroups` now shows a "Not active
  (rule budget)" badge next to its name, so it's obvious at a glance which specific toggles aren't
  actually doing anything right now, not just a general warning above the whole list.

### Added
- **Stress-tested the drop-priority logic with Moat's real 11 filter groups and their actual
  bundled rule counts**, not just small toy examples -- specifically because a toy example is what
  let the front/back drop-direction bug (v0.11.20 to v0.11.21) through review undetected. New tests
  assert every annoyance-category group ranks before every ads-category group before every
  security-category group across the full real set, and simulate the actual retry loop under a
  constrained budget to confirm no security group is ever dropped while a non-security group
  remains enabled.

## 0.11.21

### Fixed
- **v0.11.20's graceful-degradation fix dropped security lists first instead of last -- the exact
  opposite of what it was supposed to do.** Confirmed live: a user's Settings showed "Phishing URL
  Blocklist, Online Malicious URL Blocklist, uBlock Origin - Badware risks, Scam Blocklist" left
  disabled, while annoyance/ads/tracker lists stayed on. `orderGroupsByDropPriority` correctly
  orders groups least-essential-first, but `filterGroups.ts`'s retry loop was dropping from the
  *end* of that list (`slice(-drop)`) instead of the front -- security, sorted last because it's
  meant to be kept longest, was actually removed first. Fixed to drop from the front
  (`wantOn.slice(drop)` / `wantOn.slice(0, drop)`). Added a regression test
  (`filterGroups.test.ts`) mocking a tight budget and asserting the annoyance-category list is
  dropped before the security-category one -- this test fails against the previous code.

## 0.11.20

### Fixed
- **A tight shared static-rule budget could leave every filter list disabled, not just the ones
  that didn't fit.** Found via live troubleshooting: a user's browser reported only 374 static
  rules available across every installed extension -- Moat's own ~274,000-rule footprint, not
  competing extensions, was the actual ceiling. `declarativeNetRequest.updateEnabledRulesets()` is
  atomic (the whole requested change succeeds or the whole thing rejects), so the previous
  single-attempt call could fail completely and leave *nothing* enabled even when most lists would
  have fit comfortably alone. `src/background/filterGroups.ts` now retries, dropping the
  least-essential lists first (annoyance/cosmetic categories, then ads/trackers, security last --
  see the new `orderGroupsByDropPriority` in `filterGroupState.ts`) until something fits, so a tight
  budget degrades gracefully instead of collapsing to zero protection.
- **The Filter Lists warning now names exactly which lists got left disabled**, instead of a
  generic "something didn't fit" -- or, on total failure, Chrome's own real remaining-rule count
  (added in v0.11.19) rather than a vague warning.

## 0.11.19

### Added
- **The filter-list rule-budget warning now shows a real number.** Prompted by live troubleshooting
  where the warning persisted after removing other extensions -- with no diagnostic beyond a
  boolean "something didn't fully apply," there was no way to tell "genuinely out of shared budget"
  from "some other, unrelated `updateEnabledRulesets` failure" from the outside. `filterGroups.ts`
  now also captures `declarativeNetRequest.getAvailableStaticRuleCount()` when the call fails, and
  Settings' Filter Lists tab shows it: "Chrome currently reports N static rules still available
  across every installed extension." A near-zero number even with no other extensions installed
  means Moat's own bundled rule count is the actual ceiling, not extension competition -- steers
  toward turning off a filter list instead of hunting for more extensions to disable.

## 0.11.18

### Fixed
- **Popup had too many competing colors** -- bright neon-green "Reload page" and bright-red
  "Block an element…" buttons, plus a brown/tan "Paused on" banner and paused-state dot, on top
  of the existing blue "protected" state. Researched Ghostery's actual design tokens
  (`ghostery/ghostery-extension`'s `src/ui/styles.css`/`components/button.js`) for comparison:
  their buttons default to a neutral/outline style and reserve solid color for real semantic
  meaning, and their own pause state uses the same neutral/brand treatment as everything else --
  no separate warning color. Applied the same restraint here: both action buttons now use the
  existing neutral `.secondary` style (same treatment as "Report a problem…"), and the paused
  banner/dot use a neutral gray instead of brown -- pausing on a site isn't a warning state.
- **Action buttons still looked oversized after the previous pass** -- reduced padding, font size,
  and font weight (700 to 600) to match Ghostery's own button proportions more closely.

## 0.11.17

### Fixed
- **Popup's "Reload page"/"Block an element…" buttons looked oversized and pill-shaped** --
  `border-radius: 999px` on generous padding read as circular rather than as a button. Toned down
  to a standard rounded rectangle (`border-radius: 10px`, tighter vertical padding).

## 0.11.16

### Removed
- **Reverted the popup company drill-down and report-card summary line from v0.11.13**, per
  direct feedback that the popup UI change wasn't wanted. `src/popup/popup.ts`/`popup.html` are
  back to the pre-0.11.13 layout: a flat, non-interactive "By company" list and no summary line
  above the Ads/Trackers/Popups breakdown. The supporting build-time output
  (`rules/company-info.json`) and its generation code are removed with it, since nothing else
  used that data.

## 0.11.15

### Added
- **Opt-in per-session fingerprint noise rotation** (item g of the competitive gap audit), nested
  under the existing fingerprint-resistance toggle and off by default. Moat's canvas/audio/WebGL
  noise has always been deterministic per install, forever; Brave rotates its own noise per
  session specifically because a fingerprint that never changes can itself become a durable
  cross-site identifier. Rather than change that default for every existing user, this ships as a
  separate opt-in: when on, `src/content/bridge.ts` sources the noise seed from
  `browser.storage.session` (cleared on browser/extension restart) instead of the permanent
  per-install one. The background worker grants content scripts access to session storage once at
  startup (`storage.session.setAccessLevel`); a page load that races that call falls back to the
  permanent seed rather than failing.
- **`docs/research/competitive-gap-audit.md`** updated with a status line on every ranked item —
  done/pending/declined, with the reasoning, closing the loop on the audit's own open questions.

## 0.11.14

### Added
- **Emergency "quick-fix" filter channel** (item e of the competitive gap audit), AdGuard's
  "Quick Fixes filter" pattern applied to Moat's existing daily live-update pipeline instead of
  new infrastructure. `src/background/liveUpdates.ts` now also fetches `live/quick-fixes.json`
  on the same daily alarm and applies validated entries as dynamic `declarativeNetRequest` rules
  (`src/background/quickFixRules.ts`, id range 950,000-950,499 -- clear of the existing custom-rule
  and live-redirect ranges). An entry can only block, allow, or strip query params; there's no
  `action.redirect.url`/`regexSubstitution` shape, so a compromised feed can't be used to redirect
  traffic anywhere. Empty by default -- this is the channel, not an active patch. Settings' live
  status line only mentions it when a fix is actually active.

## 0.11.13

### Added
- **Click-through company detail in the popup's "By company" list.** Each row now expands, on
  click, to a short description, category, and website link sourced from Ghostery's TrackerDB --
  the same data source already used for the company attribution itself, just more of it. A new
  build-time output, `rules/company-info.json` (deduped to only the ~1,380 companies actually
  attributed to a shipped rule, not TrackerDB's full ~2,600-organization catalog), is fetched
  lazily on first click rather than bundled into every popup open.
- **A plain-language summary line** above the Ads/Trackers/Popups breakdown ("Nothing to block on
  this page" / "A few trackers blocked" / "Heavily tracked page"), bucketed from the same real
  block count already shown in the hero number -- not a fabricated site-safety grade, since Moat
  has no independent data on the site itself to grade, unlike DuckDuckGo's letter-grade feature
  this was inspired by.

  **Reverted in v0.11.16** -- see above.

## 0.11.12

### Added
- **Closed the material gaps found in the ClearURLs comparison** (`docs/research/clearurls-gap-audit.md`,
  Finding 3): a new first-party ruleset (`ruleset_url-tracking-extra.json`, generated in
  `scripts/update-filters.mjs` alongside the existing GPC rule so it survives `filters:update`
  reruns) strips tracking params AdGuard's bundled URL Tracking filter misses on google.com search
  results, facebook.com, amazon.*, bing.com, twitter.com/x.com, reddit.com, twitch.tv, and
  youtube.com. Google's `ie` and `dpr` are deliberately left out -- not obviously tracking-only by
  name alone, per the audit's own caveat.

### Fixed
- **`npm run filters:update` was broken** -- `@adguard/dnr-rulesets` moved its rulesets from
  `dist/filters/declarative/` to `dist/filters/chromium-mv3/declarative/` in a recent release
  (still within this project's `^4.0.x` semver range), so every ruleset regeneration since
  v0.11.11 was silently impossible. `scripts/update-filters.mjs`'s source path now matches.

## 0.11.11

### Added
- **Leaked-password check, off by default.** A new "Check passwords against known breaches"
  toggle (Advanced Protection) warns -- via a small, non-blocking inline tooltip -- when a
  password you type into a page has appeared in a known data breach. Uses HaveIBeenPwned's
  Pwned Passwords k-anonymity API: only a 5-character SHA-1 hash prefix ever leaves your
  device, never the password or its full hash. Off by default, since (unlike every other
  toggle in this section) it involves a network request derived from what you typed --
  toggling it on is a deliberate trust decision, not a free privacy win. Top-frame only, so
  a cross-origin login iframe isn't covered. Never blocks or clears the field either way.

## 0.11.10

### Added
- **i18n migration: options page.** All user-facing strings in `options.html`/`options.ts`
  (73 static `data-i18n`/`data-i18n-placeholder` keys, 21 dynamic `browser.i18n.getMessage()`
  call sites -- presets, category labels, live-status text, rule counts, import/export
  status, the version string) now route through `_locales/en/messages.json`. A handful of
  About-tab paragraphs that mix plain text with an inline link/emphasis are deliberately left
  as English-only static markup -- `applyStaticI18n` replaces an element's whole `textContent`,
  which would silently delete an embedded `<a>`/`<strong>`/`<code>`; documented in place with
  an HTML comment rather than risked. No behavior or visual change otherwise. This completes
  the i18n infrastructure work (0.11.8-0.11.10) -- English-only for now, no translations yet.

## 0.11.9

### Added
- **i18n migration: popup.** All user-facing strings in `popup.html`/`popup.ts` (~16 keys)
  now route through `_locales/en/messages.json` via `data-i18n` attributes (static markup)
  or `browser.i18n.getMessage()` (the "protected"/"paused" state text and the load-error
  fallback). English text stays in the HTML as a dev-readability fallback. No behavior or
  visual change -- infrastructure migration, not a new language yet.

## 0.11.8

### Added
- **i18n infrastructure (manifest/build plumbing).** `default_locale: "en"` +
  `src/_locales/en/messages.json`, `__MSG_extName__`/`__MSG_extDescription__` in the
  manifest, a new `scripts/build.mjs` copy step for `_locales/`, and a shared
  `applyStaticI18n`/`getMessageOrFallback` helper (`src/shared/i18n.ts`) for the popup/
  options migration that follows. English-only for now, no translations yet -- this is the
  prerequisite plumbing, not a feature on its own. `getMessage` returning `""` for an
  unresolved key would otherwise silently blank UI text during the migration; the fallback
  wrapper turns that into visible (kept) text instead.

## 0.11.7

### Added
- **A brief first-run card in the popup** introducing the per-site pause toggle and
  Settings, and **a small "what's new" link after an update**, pointing at the CHANGELOG.
  Both are "view = dismiss" -- shown once, gone on the next open, no explicit close button
  needed. Tracked under a new, separate `uiState` storage key, deliberately kept out of
  `Settings`/the export-import and sync payloads since neither flag is a user preference.

## 0.11.6

### Added
- **Opt-in settings sync via `storage.sync`** (new toggle in Backup & restore, off by
  default). Seeds a fresh install from an existing synced copy if one exists, then mirrors
  local changes going forward -- last-write-wins, no live cross-device merge, not a
  real-time sync engine. The per-install fingerprint-resistance identifier is never synced.
  A sync-quota failure (storage.sync caps at ~100KB total / ~8KB per item) fails silently,
  same posture as everything else here that stays invisible until turned on.

## 0.11.5

### Added
- **Settings export/import**, in a new "Backup & restore" section on the About tab. Download
  writes the current settings as JSON (excluding the per-install fingerprint-resistance
  identifier); Upload validates the file's shape field-by-field before applying anything --
  a malformed or unrelated JSON file is rejected outright rather than partially applied.
  Export always reads raw settings, never the managed-policy-merged view, so an
  organization's forced/locked values can never be captured as if they were the user's own
  preference and later "restored" as such on an unmanaged device.

## 0.11.4

### Added
- **A "Report a problem" button in the popup**, opening a pre-filled GitHub issue with the
  site's hostname (never the full URL, to avoid leaking tracking/session query params into
  a public issue) and the filter groups currently enabled globally. Uses only cross-browser,
  cheap data (`summarizeFilterLists`/`effectiveFilterGroupState`), not Chrome-only
  `getMatchedRules`, so it works identically on both browsers. Hidden on pages with no
  hostname (e.g. `chrome://` pages), matching the existing site-card behavior.

## 0.11.3

### Added
- **A keyboard shortcut (default Ctrl+Shift+M / Cmd+Shift+M) to toggle protection globally**,
  without needing to open the popup. Mentioned in the About tab along with the
  `chrome://extensions/shortcuts` rebind page. No extra visual feedback on toggle -- same as
  flipping the master switch by hand, consistent with the project's "no nag UI" stance.
- `short_name` and `homepage_url` manifest fields, closing two small gaps in the manifest
  metadata ahead of a Chrome Web Store listing.

## 0.11.2

### Added
- **Accessible names on every toggle switch, in both the popup and options pages.** Every
  switch (`<label class="switch">…`) wrapped only the visual track/thumb, leaving its
  descriptive text as a disconnected sibling -- a screen reader landed on each one and
  announced "checkbox, not checked" with no name at all. Added `id`s to the 8 static toggle
  titles in the Protection tab plus the per-site pause toggle in the popup, and
  `aria-labelledby` on each matching input; the dynamically generated per-filter-list
  toggles (`renderFilterLists` in `options.ts`) now get an id assigned at creation time too.

## 0.11.1

### Added
- **A `LICENSE` file (GPL-3.0) and `package.json`'s `license` field.** The project had no
  license anywhere for its own code -- only the README's Licensing note, which covered the
  bundled third-party filter/tracker/consent data, never Moat's own source. GPL-3.0 chosen to
  match the license already covering the bundled AdGuard/EasyList filter data, so the whole
  distributed package sits under one consistent license rather than mixing families.

## 0.11.0

Release-readiness pass, aimed at getting the extension into shape for a Chrome Web Store
submission: build performance, CI reliability, a real privacy policy, and a documented,
now-surfaced-in-the-UI gap in Chrome's rule-count budget.

### Changed
- **Content scripts and the background worker now ship minified.** `scripts/build.mjs` had
  `minify: false` hardcoded since the first build script -- every entry (background worker,
  9 content scripts, popup, options, logger) is injected on every matching page load, so
  shipping them unminified was pure dead weight. Minified only for real builds; `--watch`
  (dev) stays unminified so stack traces and breakpoints remain readable. Cuts total JS
  payload across all 12 entries from ~450KB to ~160KB.
- **`npm run filters:update`'s live network fetches now retry on transient failure.**
  `update-cosmetics.mjs` (7 fetches to filters.adtidy.org) and the two `scripts/vendor-*.mjs`
  scripts (via `scripts/lib/vendorFetch.mjs`, fetching from raw.githubusercontent.com) each
  made a single unretried `fetch()` call -- one dropped connection or transient 5xx/429 from
  either upstream failed the whole chain, which `.github/workflows/ci.yml` runs on every push
  and PR. New `scripts/lib/fetchWithRetry.mjs` retries network errors and 429/5xx responses
  (3 attempts, exponential backoff) before giving up; a real 4xx, or any error from the
  caller's own parsing/validation, still fails immediately since that's a real bug, not a
  transient blip.
- Reinstalled `node_modules` from the committed lockfile -- local `node_modules` had drifted
  to vite@8.2.2 against the lockfile's pinned 5.4.21 (likely a stray `npm install` outside the
  lockfile), which is what surfaced the missing-`esbuild`-package failure while enabling
  minification above. `npm ci` restores the pinned version; this wasn't a repo-tracked issue.
- Ran `npm audit fix` (non-breaking): resolved the axios (via `@adguard/dnr-rulesets`) and
  js-yaml (via `@adguard/scriptlets`) advisories. Two remaining advisories (esbuild via vite's
  dev server, image-size via web-ext's addons-linter) only have `--force` fixes that bump
  major versions already confirmed to break this project's build/lint scripts -- deferred
  rather than risked; both are dev-tooling-only and never ship in the built extension.

### Added
- **Test coverage tooling** (`@vitest/coverage-v8`, `npm run test:coverage`). No coverage gate
  added to CI yet -- the current ~33% statement coverage is mostly the browser-API entry
  points (background/index.ts, popup.ts, options.ts, content script bootstraps) that need a
  real browser to exercise meaningfully, versus the pure-logic modules underneath them
  (consent engine, cosmetic selectors, rule company lookup, etc.), which mostly sit at
  85-100%. Available as a real number now instead of a file-count impression.
- **A Filter Lists warning banner for when Chrome's shared DNR rule budget is exceeded.**
  Chrome guarantees only 30,000 enabled static rules per extension
  (`GUARANTEED_MINIMUM_STATIC_RULES`); Moat ships 274,186 across 18 rulesets, with anything
  beyond the guaranteed floor drawn from a pool shared across every extension installed in the
  browser. The background worker already detected and recorded when
  `declarativeNetRequest.updateEnabledRulesets()` failed for this reason (added in 0.10.0's
  audit pass, via `getFilterGroupStatus()`) but nothing in the UI ever read it -- the Filter
  Lists tab in Settings now shows a warning when that's happened, instead of toggles silently
  not taking effect. See the new Known Limitations entry in the README.
- **`PRIVACY.md`**, linked from the README's Permissions section and Contents. States plainly
  that Moat collects, stores, and transmits no user data, and discloses the two narrow
  exceptions where its own code talks to a network at all (the daily redirect-domain-list
  refresh, and Firefox-only opt-in CNAME-uncloak DNS resolution) -- required reading material
  for the Chrome Web Store's Privacy practices dashboard field before submission.

## 0.10.1

### Changed
- Implemented the four low-severity audit findings 0.10.0 deliberately left as-is (each had been
  judged not worth the churn at the project's actual scale, but doing them properly turned out to
  be reasonably contained):
  - `ruleLogger.ts`'s diagnostic per-tab match buffer is now a real fixed-capacity ring buffer
    (`push` is O(1); the old array + `shift()` was O(n) once full) instead of just being named
    one. `push` happens on every matched request; the O(n) cost of materializing an ordered
    snapshot now only happens on `getEntries()`, which is only called when the diagnostic logger
    page is actually open.
  - `options.ts`'s five removable lists (paused sites, custom block/allow, the picker's two
    saved-rule lists) now each re-render just themselves after an add/remove instead of the
    page-level `render()` tearing down and rebuilding every list plus the filter-groups
    checkboxes for a single-item change.
  - `build.mjs`'s 12 independent per-entry Rollup builds now run via `Promise.all` instead of
    one at a time -- each is a fully independent graph with no shared state.
  - `chunkBySize.mjs` now documents in a comment that its size check measures UTF-16 code units
    rather than bytes (a non-issue at these rules' effectively-ASCII content, but worth naming).

## 0.10.0

### Security
- **postMessage config messages between the isolated- and MAIN-world content scripts were
  spoofable by the page itself.** `mainWorldGuard.ts` and `fingerprintGuard.ts` trusted any
  `window.postMessage` shaped like `{source: "moat", ...}`, authenticated only by
  `event.source === window` -- true for the page's own scripts too. Any page could spoof a
  config message (e.g. `{disabled: true}`) with one line and silently switch off the
  popup/redirect guard or fingerprint resistance. `bridge.ts` now mints a random
  `crypto.randomUUID()` token once per page load and includes it on every config message; both
  guards lock onto the first token they see and ignore anything that doesn't match it after
  that. This doesn't make it unspoofable -- same-window `postMessage` can always be observed
  once sent -- but raises the bar from zero-effort to "must eavesdrop the real message first."

### Fixed
- **Two rapid settings writes could silently clobber each other.** `settings.ts`'s
  `addSelectorRule`/`removeSelectorRule`/`getOrCreateFingerprintSeed`/`setSiteDisabled` each did
  an unserialized read-modify-write; two concurrent calls (two fast element picks, a toggle flip
  mid-save) could both read the same stale snapshot and the second write would drop the first's
  change. All settings mutations now funnel through one module-level FIFO queue. The same race
  existed in `options.ts`'s filter-list checkbox handler (each read `getSettings()` fresh instead
  of reusing `render()`'s already-fetched snapshot) and in the live redirect-domain refresh and
  custom-rule domain lists, which had no validation at all -- a single malformed entry (a pasted
  full URL, a stray space) threw and silently dropped the entire batch of dynamic rules, not just
  the bad one. All three now validate/serialize independently.
- **`applyPrivacySettings` never actually relinquished control of a toggle once touched.**
  Chrome's `.set({value: "default"})` still marks a privacy setting "controlled by this
  extension," unlike `.clear()` -- contradicted the file's own comment that these settings "only
  take effect once the user explicitly flips them on." Now clears instead of setting the default
  when a toggle is off.
- **A consent banner's "manage partners"-style link silently fought `mainWorldGuard.ts`'s own
  popunder blocker.** `consent/actions.ts`'s `openInTab` action dispatched a synthetic ctrl-click
  to simulate a new-tab open; a `target="_blank"` anchor made that indistinguishable from the
  exact ad-popunder pattern `mainWorldGuard.ts` blocks. Now calls `window.open()` directly.
  Separately, `feedAdLabel.ts`'s label normalizer had `.replace(/ /g, " ")` -- a literal no-op,
  almost certainly meant to collapse non-breaking spaces (` `) that some platforms embed in
  short labels like "Paid partnership," which silently defeated the exact-match sponsored-post
  detector.
- **Settings changes didn't reach already-open tabs.** `feedAdScanner.ts`, `youtubeAdDimmer.ts`,
  and `consentRejector.ts` each read their enabled-toggle once at content-script startup with no
  `storage.onChanged` listener -- turning a setting off did nothing on an already-open tab until
  reload. All three now react live, matching the pattern `bridge.ts`/`cosmeticFilter.ts` already
  used.
- **A corrupted or missing `rules/manifest.json` took down the whole options page.**
  `loadRulesetManifest`'s fetch/parse had no error handling; a failure threw partway through
  `render()` and silently aborted every section after it (custom lists, version text, the
  managed-policy notice). Now renders a visible "Couldn't load filter lists" state and lets the
  rest of the page render independently.
- **`youtubeAdDimmer.ts`'s player-wait observer never gave up.** Most YouTube pages (search,
  channel, home) never have a `#movie_player` at all; the fallback `MutationObserver` watching
  all of `document.body` ran for the tab's entire lifetime regardless, on one of the web's most
  mutation-heavy SPAs. Now disconnects after 15 seconds if no player ever appears.
- **The live redirect-domain safety net only ever grew, never shrank.**
  `popupGuard.ts`'s `addLiveRedirectDomains` merged each day's refresh into a `Set` that was
  never reset -- a domain removed upstream (a fixed false positive) stayed blocked locally until
  the worker restarted. The daily refresh fetches the full current list each time, not a diff, so
  this now replaces the live slice instead of merging into it, while keeping the bundled baseline
  separate and permanent.
- **`filterGroups.ts` swallowed `updateEnabledRulesets` failures entirely.** Hitting Chrome's
  enabled-ruleset budget (or a stale cached manifest) left the Options UI showing a toggle as
  changed with no indication it hadn't actually applied. Now records an ok/timestamp status the
  options page can surface, mirroring the existing live-update status pattern.
- Background message handling (`index.ts`) now validates incoming runtime messages have a shape
  before switching on `.type`, and validates `hostname`/`selector` string fields independently at
  that boundary instead of trusting the sender's shape unconditionally.
- `cnameUncloak.ts` no longer caches a failed DNS resolution forever -- a single transient
  lookup failure used to permanently disable uncloak-checking for that hostname until the
  background context restarted; failures are retried on the next request instead, and the
  positive-result cache is now capped rather than unbounded.
- `liveUpdates.ts` now validates the fetched redirect-domain list is actually an array of
  hostnames before applying it, instead of trusting the remote JSON's shape unconditionally.

### Changed
- `filterGroups.ts` and `matchStats.ts` each fetched and cached their own separate copy of
  `rules/manifest.json` in the same background worker -- factored into one shared loader.
  Similarly, `matchStats.ts`/`badge.ts`'s identical per-tab-map "reset"/"forget" function pairs
  now share one implementation each instead of two independently-maintained copies.
- `options.ts`'s three near-identical "clear list, sort, build `<li>` rows with a remove button"
  helpers are now one shared `renderRows` generic, also used by the two custom block/allow lists.
  `popup.html`'s hardcoded button colors now reference `theme.css`'s `--on`/`--danger` tokens
  instead of repeating literal hex values that could silently drift from the shared palette.
- `isPlausibleTrigger.ts`'s popunder heuristic now also catches `visibility: hidden` and
  clip-collapsed elements, not just near-zero opacity.
- `consent/engine.ts`'s CMP list is now built once per page load and reused across every
  `consentRejector.ts` retry attempt (up to 8 seconds of polling), instead of rebuilding all
  ~100+ CMP entries from scratch on every attempt; `Cmp` similarly runs its detector-matching
  scan once per check instead of twice (`isPresent` + `isShowing` back to back).
- `scripts/manifest.ts` reads its `version` field from `package.json` instead of a hand-copied
  literal, which had already drifted stale for a full release cycle once before. `build.mjs`'s
  `dist/` cleanup now prints a clear message when the directory is locked by another process
  (an editor, a stray preview server, the browser with the unpacked extension loaded) instead of
  a raw Node EPERM stack trace. `vendor-consent-rules.mjs` now fails the build loudly if
  Consent-O-Matic's upstream rules ever reference an action type the interpreter doesn't
  recognize, instead of silently shipping unvalidated surface to the runtime engine.
  `update-cosmetics.mjs` now asserts a byte-size floor on each fetched filter list and logs a
  diff against the previously-committed selector counts. `validate-rules.mjs` now checks
  `action.type` against DNR's actual legal enum. `filters:update` now chains `validate:rules`
  instead of requiring a maintainer to remember to run it separately. `vendor-cname-list.mjs` and
  `vendor-consent-rules.mjs`'s near-identical fetch/validate/write logic is now a shared
  `fetchAndVendor` helper in `scripts/lib/`.
- Managed-policy documentation (`managedPolicyMerge.ts`, `managed_schema.json`) now spells out
  that `lockProtectionToggle` alone only locks the UI toggle -- `forceEnabled` must also be set
  for an admin policy to actually force protection back on for a user who'd already disabled it.

### Removed
- **`scripts/generate-icons.mjs`.** Dead code: not referenced by any `package.json` script,
  untouched since the project's first commit, and rendered the pre-redesign color scheme --
  actively misleading rather than just unused, since running it would have silently overwritten
  the real icons with a stale, wrong design.
- `theme.css`'s unused `button.danger` rule, which never actually painted anywhere (popup.html's
  own higher-specificity local override always won the cascade).

This release is the result of a full-codebase audit for correctness, security, complexity, and
dead code across every area -- content scripts, the background worker, the UI, and the build
pipeline. A few low-severity findings were deliberately left as-is, each because the audit's own
assessment was that fixing them wasn't worth the churn at the project's actual scale: `ruleLogger.ts`'s
dev-mode-only diagnostic buffer is described as a "ring buffer" but implemented with
`push`/`shift` (O(n) once full, inconsequential at 200 entries); `options.ts`'s `render()` does a
full teardown/rebuild of every list on any single mutation (harmless at realistic scale of tens of
entries); `build.mjs` runs its 12 Rollup builds sequentially instead of via `Promise.all` (keeps
build output deterministic, a judgment call rather than a defect); and `chunkBySize.mjs` measures
selector size in UTF-16 code units rather than bytes (a non-issue at these rules' effectively-ASCII
content).

## 0.9.2

### Fixed
- **"Block an element..." silently did nothing on tabs opened before the extension was last
  loaded/reloaded.** `element-picker.js` is a `document_idle` content script, which only
  auto-injects as pages load -- a tab left open from before an install/reload has no listener,
  so `popup.ts`'s `browser.tabs.sendMessage` had nowhere to go and failed silently.
  `src/popup/popup.ts` now falls back to `browser.scripting.executeScript` to inject the content
  script on demand and retries once if the first send fails. Added the `scripting` permission
  (`scripts/manifest.ts`) for this. `manifest.ts`'s own hardcoded `version` field had also drifted
  out of sync with `package.json` since 0.9.0 -- brought back in line and will be checked at each
  future bump.

### Changed
- **Options page and element-picker dialog now match the popup's redesign.** Both were still on
  the pre-redesign palette, which read as two different products. `src/ui/theme.css`'s shared
  `--accent` token drops the blue in favor of a greyish-white (`#d7dae0`) pulled from
  `icons/logo.svg`'s own line/dot colors -- affects `options.html` only (links, row icons, hover
  borders), since `popup.html` already hardcodes its own colors independently. Added an `--on`
  token (`#4ae03f`) so the toggle-checked and primary-button green stays a distinct affirmative
  color from the link/icon accent, matching the popup's toggle. The element-picker's floating
  panel (`src/content/elementPicker.ts`) -- the "Hide on this site / Hide for now / Gray out /
  Cancel" dialog that appears after clicking an element -- moves off its old hardcoded teal/orange
  palette onto the same dark/green/coral system, with pill-shaped buttons to match.
- **Rewrote all options.html copy.** Full pass on every card title, hint, empty state, and button
  label, plus new group headings ("Advanced Protection", "Filter Updates", "Cosmetic Filtering")
  above related cards. "Paused sites" is now "Exceptions"; "Grayed-out elements" is now "Dimmed
  elements". `options.ts`'s `PRESET_HINTS.standard` string updated to match so the "Filtering
  level" hint doesn't flash old text before the new copy loads.

## 0.9.1

### Changed
- **Redesigned the popup.** Explored ten real ad-blocker visual languages (uBlock Origin,
  AdGuard, Brave Shields, Ghostery, Privacy Badger, AdBlock Plus, 1Blocker, Wipr,
  Malwarebytes, DuckDuckGo) side by side, rebuilt with Moat's own content so they were
  directly comparable, then picked and iterated on one. `src/popup/popup.html` moves to a
  dark-to-gray gradient body, a centered hero stat card, pill-shaped Ads/Trackers/Popups
  chips, a white site card with a blue "protected" state and a green toggle, and a coral
  pill-shaped "Block an element..." button. Settings moved into the header row. The header
  mark is the existing `icons/logo.svg` constellation, inlined -- no new icon, no ghost or
  other borrowed mascot. Deliberately did not adopt the reference direction's Google Font
  (`Baloo 2`): a privacy tool that avoids external network calls by design shouldn't add one
  for its own popup chrome, so the rounded/friendly feel comes from weight and radius on the
  existing system font stack instead. No changes to `popup.ts` -- all element ids/classes it
  depends on are unchanged, this is a markup/CSS-only pass.

## 0.9.0

### Added
- **Uncloak disguised trackers (Firefox only, off by default).** A CNAME-cloaked tracker hides
  behind a subdomain of the site you're on (e.g. `trk.example.com`) that secretly resolves
  elsewhere via DNS, specifically to defeat domain-based blocking -- the 274,000 static rules
  never see the real destination. Chrome has no DNS-resolution API for extensions at all,
  confirmed as a hard platform gap (no workaround exists, not a missing permission). Firefox
  exposes `dns.resolve()`, the same API uBlock Origin uses there. `src/background/cnameUncloak.ts`
  adds a blocking `webRequest.onBeforeRequest` listener (Firefox still allows this under MV3;
  Chrome no longer does) that resolves the real canonical name for candidate requests and cancels
  them if it leads into a known tracker destination
  (`rules/dnr/cname-cloak-destinations.json`, vendored from
  [NextDNS's public list](https://github.com/nextdns/cname-cloaking-blocklist), MIT-licensed).
  Firefox's blocking listeners support returning a `Promise` (since Firefox 52), so this resolves
  DNS directly in the listener per candidate request rather than needing a separate cache-warming
  pass with a fail-open compromise.
- Scoped to actual candidate requests only: a subresource is only checked if its hostname shares
  the current page's own domain apex (`cnameUncloakMatch.ts`'s `isCandidateForUncloak`, tested) --
  that's the entire cloaking technique, so a request to a domain that doesn't share the page's
  apex is already visible to and blockable by the static rules directly and skips the DNS lookup
  entirely. Own in-memory cache on top of Firefox's own DNS cache to avoid redundant resolves
  within a session.
- Design correction during implementation: the original plan considered a static-list-only
  approach (no live DNS resolution) as lower-risk. Checking NextDNS's own README first showed
  that's a non-starter -- their list only works "wildcard matched against CNAMEs," which requires
  actually resolving the chain; a static list alone has nothing to compare a disguised hostname
  against. Corrected to real resolution before writing any code, scoped to Firefox only where an
  API for it actually exists.

## 0.8.0

### Added
- **Auto-reject cookie banners** (Settings → Protection, off by default). Cosmetic filtering
  already hides banners that match a plain selector, but the "click reject for me" half was a
  known gap -- AdGuard's own Cookie Notices list mostly handles that via scriptlets, arbitrary
  injected JS Moat deliberately never executes. `src/content/consent/` is a from-scratch
  interpreter for [Consent-O-Matic](https://github.com/cavi-au/Consent-O-Matic)'s declarative
  rule format (MIT-licensed) instead: inert JSON describing which selector to click, the same
  trust boundary as Moat's own cosmetic selectors, not a scriptlet engine. Ported by hand from
  their actual source (`Tools.js`/`Matcher.js`/`Action.js`/`CMP.js`/`ConsentEngine.js`), not
  guessed from the schema alone -- caught two real schema-vs-implementation mismatches doing
  that (a `styleFilter` field the shipped code never actually reads; `DOMSelection`'s nominally
  recursive shape only ever resolved one level deep in practice) and matched what the extension
  actually does today.
- Supports the full action/matcher vocabulary needed for correct default-reject behavior,
  including the checkbox/consent-matrix system (IAB-style category codes) most major CMPs
  require to reach a real "reject all" rather than just clicking whatever's labeled "Decline" --
  every category defaults to reject (`consent/types.ts`'s `REJECT_ALL`), Consent-O-Matic's own
  out-of-the-box default too, not a stricter policy invented here. Vendors a few dozen of the
  most widely-reused consent platforms (OneTrust, Cookiebot, Didomi, Quantcast, TrustArc,
  Sourcepoint, and others -- `rules/dnr/consent-rules.json`, `scripts/vendor-consent-rules.mjs`),
  not Consent-O-Matic's separate 200+ per-site bespoke rule catalog.
- Deliberately narrower than upstream in a few places, each with its reasoning in
  `src/content/consent/`'s file headers: no drag-simulated consent sliders; `close` is a safe
  no-op rather than `window.close()` (this only ever runs in the page's own tab, where closing
  the window would close the user's actual browser tab); no progress-dialog/PIP visual chrome,
  since Moat has nowhere it would show; `CheckboxMatcher`/`OnOffMatcher` fail safe (report "not
  enabled") rather than throw when their target can't be resolved, so one missing element on a
  slightly different page variant can't abort a whole method.
- **Verified end-to-end against real, currently-vendored rule content, not just unit tests of
  the interpreter in isolation**: `consent/engine.test.ts` runs the actual Cookiebot and
  OneTrust rules (frozen fixtures, pasted from the live source) against simulated realistic
  banner markup and confirms the default-reject path clicks only "Decline"/unchecks pre-checked
  categories -- never "Accept" -- for both the direct-checkbox (Cookiebot) and parent-scoped
  category-panel (OneTrust, the single highest-market-share CMP) patterns. 63 new tests total
  across `consent/tools.test.ts`, `matchers.test.ts`, `actions.test.ts`, `cmp.test.ts`, and
  `engine.test.ts`.
- Design note: the original plan considered a smaller "simple tier only" interpreter (click/
  hide/wait/ifcss/waitcss, skipping the checkbox-matrix system entirely) to avoid the larger
  implementation surface. Investigating Cookiebot's actual `SAVE_CONSENT` rule showed why that
  would have been wrong, not just less capable: on CMPs with a "levels" consent UI, the button
  that commits the user's selection is often literally labeled "Accept" -- correct only because
  `DO_CONSENT` (the checkbox-matrix step) already zeroed out every category first. A simple-tier
  interpreter would have needed to either skip those sites entirely or risk clicking that
  "Accept"-labeled commit button without ever having unchecked anything -- confirming the fuller
  implementation was the safer choice, not just the more thorough one.

## 0.7.8

### Added
- **Idle-time trim for unmatched generic cosmetic selectors.** The ~17k generic (no-hostname)
  selectors were being injected into a `<style>` block and kept live for the rest of the page's
  life whether or not anything on the page actually matched them. `cosmeticFilter.ts` now splits
  injection into two `<style>` blocks -- one for per-domain/custom selectors (unchanged, never
  trimmed), one for generic selectors -- and, once on the `window` `load` event (not a
  MutationObserver, not per-mutation), checks which generic selectors still match anything via
  the new `selectorsStillMatching` (`src/content/cosmeticSelectors.ts`, tested against real jsdom
  DOM matching) and rebuilds that block's text from just the survivors. `document_start`
  injection itself is untouched -- same CSS, same timing, zero added FOUC risk -- so this is a
  style-engine cleanup (fewer live selectors for the browser to keep evaluating on every later
  recalc, most relevant on long-lived SPA tabs like Instagram/YouTube/LinkedIn), not a network
  optimization: the full generic set is still fetched and injected upfront exactly as before.
  Deliberately rebuilds from the already-known selector array rather than parsing pruned
  selectors back out of the CSSOM's rendered `selectorText` -- some kept selectors (native
  `:has(a, b)`) contain commas of their own that a naive text re-split would have corrupted.
  `selectorsForHostname` is now composed from two new exported halves,
  `genericSelectorsForHostname`/`domainSelectorsForHostname`, each independently tested; existing
  behavior and its existing tests are unchanged.

## 0.7.7

### Added
- **Rule-match logger, a development tool.** `src/logger/logger.html` (linked from Settings →
  About → Debugging) lists every request `declarativeNetRequest.onRuleMatchedDebug` saw on the
  active tab and which of Moat's compiled rules matched it -- built to help diagnose the
  already-flagged fragile heuristics (the YouTube ad dimmer, the feed scanner) when they break
  silently after a site markup change, instead of guessing. Deliberately scoped as a diagnostic
  tool, not a general feature: Chrome only fires that event for extensions loaded unpacked
  (developer mode), never a Web Store install, and Firefox doesn't implement it at all --
  `src/background/ruleLogger.ts` feature-detects it and keeps an in-memory, per-tab ring buffer
  (last 200 matches, evicted oldest-first -- tested via the pulled-out pure `appendEntry`), not
  persisted to storage. The page itself shows a clear "not available" message rather than an
  empty table when unsupported.

## 0.7.6

### Added
- **Optional "By company" breakdown in the popup.** The existing Ads/Trackers/Popups strip now
  has a collapsed-by-default `<details>` disclosure underneath it attributing as many blocked
  requests as possible to the actual organization behind them (Google, Amazon, Criteo, etc.),
  purely informational -- no new decision asked of anyone, and it's hidden entirely when nothing
  is attributed. Attribution happens at filter-update time, not at runtime: a new pure module,
  `scripts/lib/ruleCompany.mjs` (tested, including a cross-check against the existing
  `src/shared/domainChain.ts` runtime copy), extracts each compiled rule's target domain from its
  `urlFilter` and looks it up against Ghostery's TrackerDB (`@ghostery/trackerdb`'s bundled
  `dist/trackerdb.json`, CC-BY-NC-SA-4.0 -- confirmed compatible with Moat's non-commercial
  status), walking the domain chain so a subdomain still resolves via its registrable parent. The
  result is written to `rules/dnr/rule-companies.json`, keyed by `rulesetId` then `ruleId` to
  avoid collisions across chunked rulesets (DNR rule ids are only unique per-ruleset). At
  runtime, `getMatchedRules()`'s previously-discarded `ruleId` field (see
  `src/background/matchStats.ts`) is now kept and joined against this map by a new pure module,
  `src/shared/matchedRuleCompanies.ts` (tested).
- **Caught and fixed a real correctness bug before shipping this**: naively correlating every
  ruleset would have attributed thousands of malicious/phishing-URL blocks to "GitHub, Inc." and
  "Weebly" -- those rulesets block arbitrary bad content parked on free hosting platforms by
  domain, and domain-chain-walking up to the platform's own registrable domain (`github.io`,
  `weebly.com`) falsely credited the platform itself as the tracker. Verified live against the
  actual generated data (6,303 and 4,344 rules respectively) before restricting attribution to
  ad/tracking rulesets only, where the blocked domain genuinely is the tracker's own
  infrastructure -- 11,635 rules attributed after the fix, none of them security-list false
  positives.

## 0.7.5

### Added
- **Stopped dropping ~990 `$redirect` filter rules.** These rules neutralize ad scripts by
  redirecting them to a bundled no-op resource (`nooptext.js`, `1x1-transparent.gif`,
  `click2load.html`, etc.) instead of a plain block, but we didn't ship the resource files
  those rules point at, so `scripts/update-filters.mjs` silently dropped the whole slice.
  `@adguard/scriptlets` -- already a transitive dependency of `@adguard/dnr-rulesets` -- ships
  exactly the resource files AdGuard's own rules reference: a new pure helper,
  `resolveRedirectResource` (`scripts/lib/redirectResources.mjs`, tested), resolves each rule's
  `extensionPath` against what's actually available and only drops a rule if its specific
  resource genuinely isn't shipped (confirmed live against the current rule set: 0 of the 30
  referenced files are missing). The needed resource files are vendored into
  `rules/redirect-resources/` at filter-update time, copied into
  `web-accessible-resources/redirects/` at build time, and declared in the manifest's new
  `web_accessible_resources` entry -- no rule rewriting needed, the paths AdGuard's rules
  already encode just resolve now. Recovered rule count verified via `npm run validate:rules`:
  274,186 total rules, up from ~273,000.

## 0.7.4

### Changed
- **Cosmetic filtering fetches ~85% less data per page load.** `cosmeticFilter.ts` used to fetch
  and parse the *entire* per-domain selector index -- every domain's rules, for every site --
  before checking whether any of it even applied to the current page, because the files were
  split purely by size (`chunkBySize`), not by relevance. That was ~5.3MB of JSON on `<all_urls>`
  at `document_start`, on every single navigation. Replaced with domain-hash bucketing
  (`bucketForDomain` in `src/shared/domainBucket.ts`, mirrored in `scripts/lib/domainBucket.mjs`
  for the build script -- cross-checked by `scripts/lib/domainBucket.test.mjs` so the two copies
  can't silently drift): each domain is assigned to one of 64 shard files by a hash of its name,
  and the content script now only fetches the 1-3 buckets its own domain chain hashes into.
  Verified live (real `fetch()` calls against a served build, not just unit tests): youtube.com
  now pulls ~700KB across 3 files instead of ~5.8MB across all 66, and still resolves the correct,
  YouTube-only selectors -- nothing got lost or misrouted in the split.

## 0.7.3

### Removed
- **Dead message type.** `SetEnabledMessage`/`case "set-enabled"` in the background worker had no
  sender anywhere in the codebase -- options.ts calls `setSettings()` directly (it's a privileged
  page, no message-passing needed), so this was leftover from an earlier design. Removed.
- Un-exported six internal-only types/constants (`LiveUpdateStatus`, `AD_CONTAINER_SELECTOR`,
  `PresetDefinition`, `BreakdownBucket`, `MatchedRuleRef`, `FilterListSummary`) that were never
  imported by name outside their own module -- structurally still used internally, just tightened
  each module's actual public surface to what's really consumed elsewhere.

## 0.7.2

### Fixed
- **LinkedIn's real container wasn't `[data-urn]` or `.feed-shared-update-v2`.** Verified live
  against an actual "Promoted" post: neither matched. The real current wrapper is
  `[role="listitem"]` -- added as the primary LinkedIn container selector; the other two stay as
  harmless fallbacks in case an older LinkedIn layout still uses them.

## 0.7.1

### Fixed
- **LinkedIn was never actually in scope for the feed scanner** -- the content script's `matches`
  only covered Instagram and YouTube, so it silently did nothing there. Added
  `*://www.linkedin.com/*`, plus `"promoted"` (LinkedIn's actual label) to the recognized set, and
  `[data-urn]`/`.feed-shared-update-v2` as LinkedIn container selectors (`[data-urn]` is the more
  reliable of the two -- LinkedIn has migrated most of its class names to hashed CSS modules, the
  same pattern that already defeats fixed selectors on Instagram).
- **The exact-text match was too strict for Instagram specifically.** Feeds render the label
  sharing one text node with adjacent metadata -- e.g. a post header renders as one node reading
  "Sponsored · 2h", the same way an organic post's is "username · 2h". `isAdLabel` now splits on
  the separators these sites actually use (`•`, `·`, `|`, " - ") and checks each segment on its
  own, still an exact match per segment -- so this closes the gap without turning into a
  substring test that could start matching prose.

## 0.7.0

### Added
- **Aggressive feed ad removal** (Settings → Protection, off by default) -- a persistent scanner
  for Instagram and YouTube that watches feeds as you scroll and removes any post/card labeled
  "Sponsored," "Ad," or "Paid partnership" the instant it renders, instead of relying on a fixed
  selector. This exists because infinite-scroll feeds render sponsored content with class names
  that are often randomized per session specifically to defeat static filter-list rules -- a
  MutationObserver-driven text-label match (`src/content/feedAdScanner.ts`,
  `src/content/feedAdLabel.ts`) doesn't depend on any particular class name surviving. Off by
  default since a label match, unlike a fixed selector, carries a small false-positive risk (the
  match is an exact, trimmed, case-insensitive check against a whole text node, not a substring,
  specifically to keep that risk low).

## 0.6.1

### Changed
- **YouTube ad dimming is on by default now**, not opt-in. Verified live against a real ad on a
  news livestream (2026-08-23): confirmed `getMatchedRules`-independent detection via
  `#movie_player`'s own `ad-showing` class fired correctly, and the video's computed style came
  back `filter: grayscale(1)` as expected. Detection is now also more resilient: it checks
  `.ytp-ad-module` having content as a second, independent signal alongside the player's own
  ad-state class, so a future change to either alone won't silently disable it.
- **YouTube's sidebar/in-feed "Sponsored" cards are now hidden outright**, not just the in-stream
  video ads. Found live testing: a real sponsored card (`ytd-ad-slot-renderer` /
  `ytd-in-feed-ad-layout-renderer`) was rendering fully visible next to the video list, unmatched
  by AdGuard's bundled selectors. Added as first-party additions in `update-cosmetics.mjs`
  (`OWN_DOMAIN_SELECTORS`) rather than waiting on upstream -- these are static cards, so hiding
  them outright is safe, unlike the in-stream ads that need the grayscale treatment instead.

## 0.6.0

### Added
- **Gray out unblockable video ads** (Settings → Protection, off by default) -- dims in-stream
  video ads on YouTube instead of leaving them at full color. They play through the same `<video>`
  element as real content, so they can't be network-blocked or hidden without breaking the player;
  this watches the same `ad-showing`/`ad-interrupting` class YouTube's own player already toggles
  and applies `filter: grayscale(1)` while it's present (`src/content/youtubeAdDimmer.ts`). It's a
  first-party DOM observation, not a third-party script -- and it's a heuristic tied to YouTube's
  current markup, not a guarantee, so it's opt-in.
- **"Gray out" mode in the element picker** -- alongside "Hide on this site" and "Hide for now",
  the picker now has a third option that dims an element instead of removing it, for anything
  where hiding would break the page's layout. Saved picks are listed and removable under Custom
  Rules → Grayed-out elements, the same way hidden picks already were.

## 0.5.0

### Added
- **Real ads/trackers/popups breakdown in the popup.** Backed by declarativeNetRequest's own
  match-feedback API (`getMatchedRules`, gated behind the new `declarativeNetRequestFeedback`
  permission), refreshed once per page load and mapped from the 11 bundled filter-list groups
  to three buckets. Counts start at zero on a fresh page and fill in as the page's requests are
  actually matched -- nothing here is estimated. Chrome-only: Firefox hasn't implemented
  `getMatchedRules` yet, so the breakdown stays at zero there (`web-ext lint` flags this as an
  expected, benign `UNSUPPORTED_API` warning); the existing popup/redirect firewall count still
  works on both browsers and folds into the "Popups" bucket.

### Changed
- **Transparent icon.** Dropped the solid background square from the logo mark -- toolbar icon,
  store listing, and the options-page header now show just the mark. The source SVG lives at
  `icons/logo.svg`.
- **Popup site card** drops the "Protection on {site}" phrasing in favor of the hostname as the
  primary line, with "protected"/"paused" underneath it next to the toggle.
- **Options page visual pass**: cards now sit on a distinct background instead of just a border,
  the tab switcher is a segmented control instead of underlined tabs, and section headers got a
  consistent title treatment.

## 0.4.0

### Changed
- **Renamed to Moat.** New icon set (toolbar, store listing, options page) generated from a real
  logo mark, replacing the placeholder icons. The GitHub repo moved to
  `github.com/Samuelabhinav37/moat`; the About tab's links and the live redirect-domain fetch URL
  were updated to match.
- **Popup redesign** — the toolbar popup now leads with the logo and a single hero stat ("Blocked
  on this page") instead of a bare label-over-number card, and shows an explicit paused state:
  when protection is off for the current site, the popup swaps in a banner and a "Reload page"
  button instead of silently leaving stale counts on screen. "Block an element…" is now styled as
  a danger action (reusing the same accent the element picker highlights with) rather than a
  plain button, so its color matches what it actually does.
- Rewrote the About tab's copy to drop the dash-heavy phrasing in favor of plainer, shorter
  sentences.

## 0.3.0

### Added
- **Element picker** — "Block an element…" in the toolbar popup: hover and click anything on a
  page, then choose "Hide on this site" (saved, reapplied on future visits) or "Hide for now"
  (applies immediately, nothing saved) — the same two behaviors as uBlock Origin's separate
  Element Picker and Element Zapper tools, combined into one flow. Saved picks are listed and
  removable under Custom Rules → Hidden elements.

## 0.2.0

### Added
- **Filter Lists tab** — a filtering-level preset picker (Off / Essential / Standard / Strict)
  plus individual on/off switches for each of the 11 bundled filter lists, applied instantly at
  runtime via `declarativeNetRequest.updateEnabledRulesets` (no rebuild or reinstall needed).
- **Custom Rules tab** — user-added block list and allow list (exceptions), applied as dynamic
  `declarativeNetRequest` rules.
- **Enterprise-managed policy** — an admin can push settings via Chrome's `ExtensionSettings`
  policy or Firefox's `policies.json` (`managed_schema.json`), including forcing protection on,
  locking the filter-list toggles, and adding an org-wide blocklist. Locked controls show a
  "Managed by your organization" badge in Settings.
- **About tab** — privacy policy, version, links to this changelog and the source repo.
- Settings restructured into tabs (Protection / Filter Lists / Custom Rules / About).

## 0.1.0

Initial release.

- `declarativeNetRequest` rulesets from 11 AdGuard filter lists (ads, trackers, security/
  phishing/malware, social/annoyance), refreshed via `@adguard/dnr-rulesets`.
- Popup/redirect firewall: a MAIN-world content script guards `window.open` and synthetic clicks
  against hijacked popups/redirects, backed by a background tab safety net.
- Cosmetic filtering (element hiding) for leftover ad containers and cookie banners.
- Global Privacy Control header + `navigator.globalPrivacyControl`.
- Opt-in browser-wide privacy toggles (third-party cookies, WebRTC leak protection) and opt-in
  fingerprint resistance (canvas/audio/WebGL noise, navigator property bucketing).
- Live daily refresh of the known popup/redirect domain list from a tracked file in this repo,
  without waiting on a new store release.
- Per-site pause, master switch, no nag UI. Chrome and Firefox builds from one codebase.
