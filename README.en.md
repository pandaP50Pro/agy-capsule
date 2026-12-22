> [!NOTE]
> **Fork Notice ([pandaP50Pro/agy-capsule](https://github.com/pandaP50Pro/agy-capsule))**
> This repository is a custom fork of [Lumidarin/agy-capsule](https://github.com/Lumidarin/agy-capsule) (MIT License; preserves the original [LICENSE](./LICENSE) and [THIRD-PARTY-NOTICES.md](./agy-capsule/THIRD-PARTY-NOTICES.md), currently based on upstream `v1.11.3`), adding:
> - **Step-level error & output-limit parsing**: decodes local SQLite `steps.error_details` and `ERROR_MESSAGE` steps (such as responses discarded for exceeding the output token limit) and clears them automatically on recovery.
> - **Parent-level subagent / Swarm error & stall alerts**: reuses the third footer alert capsule and sidebar alert card (`parent error > subagent error > subagent stall > parent first-token wait`), filtering out finished/killed and idle `swarm_wait` workers; configurable under **Settings → Alerts** (default stall threshold `5` min).
> - **Self-contained fork updates & provenance**: built-in one-click updates point to `pandaP50Pro/agy-capsule` Releases so upstream updates never overwrite custom features; install scripts, sidebar, and composer update popovers clearly indicate fork provenance and upstream base version.
>
> **Install**: run `git clone https://github.com/pandaP50Pro/agy-capsule.git ~/agy-capsule && cd ~/agy-capsule && sh install.sh` (or `install.bat` on Windows, or send this fork's `docs/*-install.md` to Antigravity). Please file fork-specific issues in this repository.

<p align="center">
  <img src="agy-capsule/logo.svg" width="76" alt="" />
</p>

<h1 align="center">agy-capsule</h1>

<p align="center">
  <b>A status bar for your Antigravity composer.</b><br />See how much context is left, when quotas reset and how long you’ve been waiting.
</p>

<p align="center">
  <a href="./README.md">中文</a> · <b>English</b> · <a href="#installation">Install</a> · <a href="#context">Features</a> · <a href="#faq">FAQ</a> · <a href="https://github.com/pandaP50Pro/agy-capsule/releases">Releases</a>
</p>

<p align="center">
  <img src="assets/readme/hero.gif" width="100%" alt="Hovering the context, quota and request-failure capsules in turn to open their panels" />
</p>

<p align="center">
  Hover for details. Click to pin a panel. The demo cycles through context, quota and a failed request.
</p>

**VS Code Preview**: [Download the 0.2.12 VSIX](https://github.com/Lumidarin/agy-capsule/releases/download/v1.9.0/agy-capsule-ide-0.2.12.vsix) and follow the [launch instructions](./ide/README.md#vs-code-desktop). Desktop updates do not install the extension.

Using **standalone Antigravity IDE** or **Google Antigravity in VS Code**? Both use the same `agy-capsule-ide` extension. See the [installation guide](./ide/README.md), or use [Open VSX](https://open-vsx.org/extension/lumidarin/agy-capsule-ide/) for Standalone. The rest of this page describes the desktop App.

Promo video (v1.4, also on [Bilibili](https://www.bilibili.com/video/BV1bayvz5Ey1/)):

https://github.com/user-attachments/assets/3857a452-9fac-42b0-8f26-57759af8fefc

<details>
<summary>Earlier promo video (v1.1)</summary>

Also on [Bilibili](https://www.bilibili.com/video/BV1ggsy6rEQM/):

https://github.com/user-attachments/assets/9f5bf1c6-1284-4e17-a380-defdee83f60c

</details>

Almost every feature in this plugin is highly customizable, from a minimal footer to a full-featured monitor — items marked with `☑` below can be freely toggled or configured in sidebar [Settings](#settings).

## Context

Shows context usage, cache hit rate and cache status. The limit is read live for the current session and model.

☑ **Show cache hit rate**: Off by default. When enabled, the first capsule shows the cache hit rate next to context usage, with an optional decimal place. The footer omits the rate when no measured data is available or space is tight.

☑ **Cache expiry alert**: The capsule icon turns yellow at 3 minutes after the last turn and red at 4 by default, meaning the `Cache` has expired. Both thresholds can be customized inline in Settings (up to 998 / 999 minutes). The panel's Cache row updates with it.

☑ **Context overload alert**: The capsule number turns yellow above 75% and red above 90% by default; both thresholds are customizable.

☑ **Generation speed**: Shows the speed of this turn's latest request, updated each time a request completes.

☑ **Speed effects**: A dot that breathes while the model is generating. Red below 10 tok/s, yellow from 10 to under 25, green at 25 and above. After generation stops it keeps its color for 15 seconds, then grays out.

☑ **Context breakdown**: Splits the context into turn0 (first turn), read, think and write, showing each value and share. Choose rows or columns. Rows can use square or dot markers; columns let you toggle name, value and percent and reorder them.

☑ **Last request**: Shows the range from first token to the end of the latest request (e.g. `4.5s–8.6s`) and its generation speed.

☑ **Turn metrics**: Shows this turn's elapsed time, requests, thinking and write.

☑ **Session avg**: Shows the weighted average generation speed and standard deviation across measured requests in this conversation.

☑ **Compaction count**: Shows the number of context compactions in the current conversation.

☑ **Session usage**: Shows the current conversation's cumulative request count and token usage, independently of usage history.

## Quota

Shows the remaining 5-hour and weekly quotas and their reset countdowns for the current pool or all pools.

**Vertex AI (Google Cloud pay-as-you-go):** When no subscription quota is returned and Antigravity confirms the account uses Cloud pay-as-you-go billing, the entire quota capsule is hidden.

☑ **Highlight active model**: Highlights the pool of the selected model and dims the others.

☑ **Hide absent quota windows**: Hides any 5-hour or weekly window not returned by the host. A measured 0% remaining quota is still shown.

☐ **Show Gemini reset updates** (desktop, off by default): Enable under Settings → Quota to see hints, scheduled resets and announcements from [Gemini Resets](https://gemini-resets.com/?ref=gh-agy-capsule) at the top of the quota panel. Updates are fetched while the window is active. Click the capsule to pin the panel, then click an update to open the original post. Turning off **Source link** hides only the site link. Hints are third-party predictions; use the quota readings to check your own balance. No account or quota data is sent. Thanks to @legitimate-apps for [#46](https://github.com/Lumidarin/agy-capsule/issues/46).

☐ **Export quota JSON for external tools** (desktop, off by default): Enabling immediately exports an existing successful snapshot, retaining its original observation time; if none exists, it waits for the next normal refresh. Existing successful quota refreshes atomically write the measured 5h / Week used percentages, known reset times, and observation timestamps for the available pools to `~/.gemini/config/agy-capsule/quota-export.json` (Windows: `%USERPROFILE%\.gemini\config\agy-capsule\quota-export.json`). No extra polls, requests, account details or uploads. Missing or failed observations do not advance the previous snapshot's timestamp. Turning the option off removes the export file. Select it under AI usage / Custom (JSON file) in [Mac Island & Dock](https://island.caliberda.com.br/ai/mac-island-help.md) 3.3+. When Antigravity is inactive or closed, the snapshot can be stale; a HUD may infer a reset without a fresh observation. Also disable that HUD source when turning the export off. Thanks to @ffainy for [Issue #36](https://github.com/Lumidarin/agy-capsule/issues/36).

## Error & first-token wait alerts

Shared on the third footer capsule (request failures take priority when both are active):

☑ **Request failure alert**: Appears in red only when a request fails; hover or click it to see the raw error and an explanation. Request timeouts and connection failures are shown separately; a timeout does not mean the turn stopped. Other reasons include quota exhaustion, rate limiting (429), authentication errors, service busy and unknown errors.

☑ **First-token wait alert**: An amber capsule appears when a wait reaches the threshold (default `30s`, range `1–999s`). `Wait×2 40s` means two intervals reached the threshold this turn, including a current estimate of 40 seconds. Active tools and streaming stop the live clock. Earlier slow waits remain visible in the panel.

## Models

Turn off **Revert to native model capsule** at the top of the Models tab to replace the footer’s model button with a panel that matches the native look. Click a model to keep your current effort level. The enhanced model menu also supports choosing custom agents from the host's available options. Reverting pauses the features on this tab without changing your saved choices.

<p align="center">
  <img src="assets/readme/models.gif" width="300" alt="Switching between Claude and Gemini and adjusting effort" />
</p>

☑ **Hide model tags**: Hides tag badges such as `New` and `Notice` inside the dropdown.

☑ **Hide default effort**: Hides effort previews in the model dropdown list (the footer button and hover effort submenu still show tiers, and direct clicks still inherit your current effort).

☑ **Model dots**: Shows colored dots next to model names.

☑ **Customize models**: Automatically expands the list of available models so you can toggle individual models on or off (at least one model always remains visible).

☑ **Effort slider and Orchestrator capsule**: Keeps the menu open when you switch models and replaces hover submenus with a slider. Click or use the arrow keys to switch tiers immediately. Drag to preview tiers, then release to apply the selection. Shows the Orchestrator capsule when the host supports it. Right-click the slider to change animation, tick marks, or style; Orchestrator effects can follow the theme, use the command dock, or use a custom style. Turn it off to restore hover submenus.

## Usage history

Optional sections at the bottom of the sidebar’s Statistics page, plus an optional footer capsule. All are off by default.

<p align="center">
  <img src="assets/readme/usage.png" width="370" alt="Daily token heatmap and stacked bars by model" />
</p>

☑ **Today's usage capsule**: Shows today's token usage in the composer footer, independently of the sidebar charts.

☑ **Plan quota history** (desktop, off by default): Enable it under Settings → Usage to record official 5-hour and weekly quotas locally. Clear history in the sidebar, or use the swap arrows to view it in the usage capsule.

☑ **Token activity**: Shows today's, this week's, this month's and all-time usage, and an activity map of the past year that switches between Daily (one cell per day) and Weekly (one cell per week); a darker cell means more usage. A narrow sidebar keeps only the most recent weeks. Point at a summary total or a cell to see its request count and the split across uncached input, cache reads, cache writes and output.

☑ **Usage by model**: Stacked bars that split usage by model family, by Day (14 days a page), Week (12 weeks) or Month (12 months); ‹ › page back to earlier periods; the calendar picker can also select dates. Below the bars, each model family on the page is listed with its tokens and share; effort-tier suffixes are grouped under their model family by default, and pointing at a model shows its four-part token breakdown plus per-tier usage.

☑ **Hover tooltip delay**: Usage charts show themed detail cards when hovered. They appear immediately by default, or after one second if the delay is enabled.

## Launch panel

Desktop App only; the IDE edition (`agy-capsule-ide`) does not support it. Off by default; turn it on under Settings → Launch panel in the sidebar.

<p align="center">
  <img src="assets/readme/launcher.png" width="100%" alt="Launch panel with an illustrated wallpaper and a lower-left quota and usage card" />
</p>

On the New Conversation page, a card above the input box shows a greeting, the 5-hour and weekly quota left in each pool, today's and this week's usage with this week's cache share, each model's share of tokens (switch between week, month and all time), and the last year of token activity. The mark on each quota bar is where an even pace would leave you: a gap inside the coloured bar means you are using quota more slowly than that, a line past its end means faster.

☑ **Wallpaper gallery**: Add and switch between static images and HTML live wallpapers (up to 30 items). Static images are scaled to at most 1600px on their longest side and saved as WebP with transparency kept; animated GIFs keep their first frame. Pan and zoom to adjust the crop; the card takes its colours from the wallpaper. HTML wallpapers pause when out of view; only add HTML files you trust.

☑ **Layout and style**: Place the information in any of the four corners, with vertical, horizontal compact or horizontal fill layouts. Choose floating glass, frosted dock or clean split, and adjust card size, info width, greeting style and image edge.

☑ **Displayed content**: Toggle quota, usage, activity and model share independently; model share supports vertical links or a compact horizontal bar.

The greeting is yours to write: separate several with `|` to rotate daily, and use `{period}`, `{weekday}` or `{date}`. While the card is shown it hides Antigravity's own logo and greeting; when the window is too short the card hides itself and they come back.

## Pets

Experimental, desktop App only; the IDE edition does not support them. Off by default; enable them under Settings → Pets in the sidebar.

☑ **Input pet**: A slim pixel cat in profile (the Gemini character as a blue-violet cat with red and gold eyes) stands on the top-right corner of the main input box and follows the conversation: it blinks when idle, sparkles while the agent works, hops when a turn finishes, frowns and sweats on an error, and falls asleep after 10 idle minutes. Hover for its state; clicking makes it hop with a heart and does nothing else. The size is adjustable, and you can use your own pictures instead, one per state; GIF, APNG and animated WebP play as they are.

☑ **Windows desktop**: An independent, draggable desktop pet for viewing chat activity or starting a new conversation. Windows only.

<p align="center">
  <img src="assets/readme/gemini-pet.gif" width="210" alt="Gemini desktop pet animations on Windows" />
</p>

## Chat window

☐ **Git branch in footer** (desktop app, off by default). Enable it under **Settings → Chat window → Git branch in footer**. Each split pane shows the current branch of its chat’s folder, or a short commit hash for a detached HEAD. Hover to see the full branch name, folder path and whether the checkout is a linked worktree. Click the capsule to pin the panel, then click the branch name or path to copy it. The capsule stays hidden outside Git repositories and in chats with multiple workspaces.

☑ **Conversation timeline**: Minimal ticks on the right edge of the chat; hover to preview the first line and timestamp, click to jump. On by default.

<p align="center">
  <img src="assets/readme/timeline.png" width="100%" alt="Timeline preview of the third message asking for dark mode" />
</p>

☑ **Bubble color follows theme**: Applies the theme color to user bubbles and reply accents; individual messages can be colored and marked using their adjacent dot, with marks reflected in the timeline.

☑ **Side chat capsules**: Adds capsules next to the side chat's model button. Off by default; requires local conversation records.

## Language and appearance

☑ **Settings language**: English, Simplified Chinese, Traditional Chinese. The language of the settings page.

☑ **Display language**: English, Simplified Chinese, Traditional Chinese. The language of the panels. (Both language settings only affect agy-capsule's own interface and don't translate Antigravity itself.)

☑ **Font**: Noto Sans SC / Source Han, Google Sans, system or custom. Set separate Latin / number and CJK fonts.

☑ **Theme color**: Choose from preset colors.

☑ **Panel fade-in**: None, slow, fast.

☑ **Panel shadow**: None, light, deep.

☑ **Open model menu on hover**: Open the enhanced model menu by hovering.

☑ **Panel height**: Natural height sizes each panel to its content; matched height gives every panel the same height.

☑ **Panel spacing**: Compact, standard, spacious.

☑ **Label casing**: Lowercase, title case.

☑ **Quota indicator**: Ring, bar.

☑ **Cache indicator**: Icon, ring, bar. Ring and bar fill linearly over time since the last activity, turning yellow then red, and stay full once expired.

☑ **Reset countdown**: Compact, localized.

### Chinese localization for Antigravity

To translate Antigravity itself, choose one of these third-party patches. Each was tested separately on **Windows with Antigravity 2.34.0**. The agy-capsule sidebar and footer both kept their own language settings.

- **Recommended**: [Antigravity-Chinese-Localization v2.34.0](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization/releases/tag/v2.34.0).
- **Also tested and compatible**: [antigravity2-cn (commit `f7a0c4e`)](https://github.com/qqxpee/antigravity2-cn/tree/f7a0c4ebe088917bdc5121ac9b3bbad1c89b6059).

If you run into a compatibility issue, please [report it on GitHub](https://github.com/pandaP50Pro/agy-capsule/issues). Include your Antigravity, agy-capsule, and localization patch versions, and where the problem appears so we can reproduce and follow up.

## Settings

Open **… → Extensions → agy-capsule** from the conversation header, then use the Statistics, Settings, and Models tabs at the top.

The **Settings** tab shows the installed version, **Update alerts** and **Update capsule** switches (both on by default), and a **Check updates** button. Turning alerts off stops background checks and hides the update capsule, but leaves manual checks available. When a new release is available, the card shows the installed and new versions. Click **Update** to download, verify, and reload the plugin without restarting Antigravity or losing your settings. Click **Release notes** to open the GitHub release, or × to dismiss. If an update fails, the card shows why and offers **Retry**, **Manual update**, and **Copy diagnostics**. Use **Copy AI prompt** to send the update steps and diagnostics to an AI assistant.

When an update is available, the composer footer also shows an update capsule with a localized release summary. Turn off **Update capsule** to hide it while keeping automatic checks and sidebar alerts. Turning **Update alerts** off and back on restores your previous capsule choice. Sidebar-only users can permanently dismiss the F1 notice with its × button without hiding other error notices. Settings sections can be collapsed.

Preferences live in <code>~/.gemini/config/agy-capsule/settings.json</code> (<code>%USERPROFILE%\.gemini\config\agy-capsule\settings.json</code> on Windows). Updates and uninstalls keep them; options missing from older files fall back to defaults.

## Performance and resource usage

- **Work on demand**: Sidebar polling pauses when hidden or collapsed to 0×0 and refreshes on reopening; history caches are released when all history usage features are off, and consumers share the same statistics.
- **Incremental reads and aggregation**: Database fingerprints preserve unchanged results; only changed databases' contributions to the history totals are updated, preserving exact cross-database deduplication and read-only access.
- **Memory efficiency**: Compact request records and indexes avoid full-size intermediate arrays during scans, reducing retained memory and temporary allocation for large histories.
- **Interface and animation**: Incremental footer updates and throttled DOM changes avoid unnecessary work; HTML live wallpapers pause out of view and their existing instance is reused on returning to New Conversation.
- **Quota refreshes**: Scheduled according to window activity, with backoff on failures. Quota JSON export reuses existing refresh results without additional network requests.

See [PR #37](https://github.com/Lumidarin/agy-capsule/pull/37) for the history cache optimization and reproduction steps. Resource usage varies with conversation history and the host environment.

## Installation

### Windows

Follow the [Windows installation guide](./docs/windows-install.md#english). It covers downloading, installing, the footer capsule setup, updating, uninstalling and troubleshooting.

To have an AI install it, send this to Antigravity:

```text
Please install agy-capsule for me following https://github.com/pandaP50Pro/agy-capsule/blob/main/docs/windows-install.md
```

### macOS

Follow the [macOS installation guide](./docs/macos-install.md#english). It covers downloading, installing, the footer capsule setup, updating, uninstalling and troubleshooting.

If you don't use Terminal, send this to Antigravity and let it install for you:

```text
Please install agy-capsule for me following https://github.com/pandaP50Pro/agy-capsule/blob/main/docs/macos-install.md
```

### Linux

Follow the [Linux installation guide](./docs/linux-install.md#english). It covers downloading, installing, the footer capsule setup, updating, uninstalling and troubleshooting.

To have an AI install it, send this to Antigravity:

```text
Please install agy-capsule for me following https://github.com/pandaP50Pro/agy-capsule/blob/main/docs/linux-install.md
```

### SSH remote Linux

When Antigravity Desktop connects to a remote Linux host over SSH, **install and enable v1.8.0 or later on both your local computer and the remote server**, and launch local Antigravity with `--remote-debugging-port=0`.

The local plugin forwards the debugging port automatically by default. Open **Settings → SSH Remote** in the local sidebar to view status, specify a host, or restart forwarding. See the [SSH remote guide](./docs/ssh-remote.md#english) for the full setup.

### FAQ

> **The capsule disappeared after an Antigravity update — do I need to update agy-capsule?**
> **No.** On Windows, Antigravity may restart after an automatic update through its existing Start menu shortcut with `--remote-debugging-port=0`. Only if the restart omits the debugging flag will the capsule disappear because the debug port is closed. Sidebar stats are unaffected. Just **quit Antigravity completely and reopen it from the shortcut with the flag (or your macOS launcher)** to restore the capsule. Once the capsule has worked on your machine before, agy-capsule recognizes this automatically: the sidebar banner clarifies no plugin update is needed (on Windows it also checks whether the installer wiped your shortcut switch and offers a one-click restore button), and an optional one-shot desktop notification alerts you once per launch (on by default in Settings).

## Metric definitions

- **Generation speed** = total output ÷ (TTFT + streaming time). It includes the wait for the first token.
- **Last request** covers only the most recent model request, not the whole turn; missing values show `—`.
- **Turn metrics** start at your latest message; elapsed time includes queueing, waiting and tool execution.
- **Cache expiry alerts are only a guide**: the cache state (yellow at 3 minutes, expired at 4 by default; configurable in Settings) is estimated locally from the time since the last turn; actual cache hits depend on the server.
- **First-token wait alert** combines reported request TTFT with local step timing. The live estimate may start when processing the message begins or after a previous step finishes; it does not use the time the message was queued. The cause is unknown. The count resets when processing the next message begins.
- **Usage history** adds up the uncached input, cache reads, cache writes and output that each model request recorded in the current product folder's local conversation databases. Totals include cache reads (which usually dominate long conversations and do not convert directly to quota consumption) and are not a bill. Only conversations in the current product folder are counted; deleted conversations are excluded (so all-time totals drop if chats are removed), and a response stored in more than one conversation file counts once. Days follow the local time zone and weeks start on Monday. Point at a summary total or activity cell to see the four-part breakdown. Sidebar statistics, today's usage capsule and the launch panel's historical statistics share incremental reads on demand; when all history usage features are off, scanning stops and caches are released: idle closed databases without a non-empty `-wal` are opened with `immutable=1` to avoid leaving stray `-wal`/`-shm` files, while active or recently modified databases use plain read-only with before/after `.db`/`-wal` fingerprint verification (discarding torn mid-read writes for the next scan). Totals stay in memory and are neither written to disk nor sent anywhere. Usage by model prefers `model_display_name`, falling back to `response_model` (or "Unknown model"), and merges effort-tier suffixes into their model family by default (tier splits appear in the hover tooltip); with more than 6 model families, those with the least all-time usage are combined as "Other models".

<details>
<summary>Details</summary>

**Last request**

- The speed's numerator is total output: response (including tool-call instructions) plus thinking. Incomplete or zero timings produce no speed.
- TTFT and streaming time come from Antigravity's records, and request duration is their sum, excluding tool execution. TTFT's timer start and first-token boundary are unverified, so it is not a prefill-only measurement.

**Turn metrics**

- Starts at the latest sent user message, including queueing; each new message resets the totals.
- Elapsed time uses wall-clock boundaries, including waits and tools. It advances locally while running and freezes at a known end; if a cancellation has no clear timestamp it shows unknown.
- Requests include recorded retries, excluding pure preflight and injected responses; unrecorded backend calls are not guaranteed to be covered.

</details>

## Development tests

Run the Node tests from the repository root. Playwright is not required:

```sh
node --test "test/*.test.mjs"
```

Browser regression tests are optional. With Playwright and Chromium installed, run `node test/browser-regressions.mjs` separately.

## Other environments

- **Split view**: Every visible main conversation shows its own footer capsules at the same time; the sidebar follows the focused conversation.
- **Subagent conversations**: Subagent conversations include all footer capsule features except quota (with a read-only model badge, and turn metrics counted per latest execution). Each capsule stays hidden when its own data is unavailable; it never substitutes data from the parent conversation.
- **Cloud projects**: Cloud project conversations already show the footer capsules (context, speed, latest request, etc.), though the Antigravity host does not yet expose the plugin sidebar in cloud windows. Settings are shared with local windows and can be adjusted from any local project's sidebar.
- **SSH remote Linux**: Footer capsules work in SSH remote windows, with local and remote windows updating independently. Install and enable the plugin on both hosts; see the [SSH remote guide](./docs/ssh-remote.md#english).
- **Antigravity CLI (`agy`)**: If you also use `agy` in the terminal, check out the companion project **[agy-capsule-cli](https://github.com/Lumidarin/agy-capsule-cli)** — a customizable statusline for Antigravity CLI with per-item toggles, custom colors, and an [online configurator](https://lumidarin.github.io/agy-capsule-cli/).

## Next stops

Directions we may explore later, with no committed timeline:

- **WSL windows**: Show capsules in WSL windows.
- **Pets**: Further refine the existing pet features.
- **Introductory video**: Showcase the launch panel and pets.

## Contributing

Issues and pull requests are welcome. See the [contribution guide](./CONTRIBUTING.md#english).

## Acknowledgments and notices

1. **Inspired by @z21100644 ([PR #1](https://github.com/Lumidarin/agy-capsule/pull/1))**: Thanks for the ideas behind multilingual support, parts of the panel design, click-to-pin, active-model highlighting, generation metrics and speed effects, consistent `K` / `M` token formatting, cache and quota tooltips, context overload alerts, request error classification, and hiding absent quota windows. This version also drew on style isolation, SQLite read caching, incremental CDP updates, installation and maintenance, and Sidecar auto-reload, reimplemented to fit this project. It does not include seven-category context estimates or attachment scanning. Separate settings and display languages, independent appearance controls, the request failure capsule, the new footer's collapse order, turn metrics, and Sidebar interactions were designed separately for this release. Also thanks for the compatibility report in [Issue #8](https://github.com/Lumidarin/agy-capsule/issues/8), shared UI calculations in [PR #10](https://github.com/Lumidarin/agy-capsule/pull/10), and the Token activity and usage-by-model implementations in [PR #14](https://github.com/Lumidarin/agy-capsule/pull/14) and [PR #15](https://github.com/Lumidarin/agy-capsule/pull/15).
2. **Inspired by @Krwaby123 ([PR #2](https://github.com/Lumidarin/agy-capsule/pull/2))**: Thanks for reporting quota panel overflow with page-translation extensions and proposing shared column alignment with widths that adapt to longer translations. This version uses a different grid across quota groups and marks percentages and countdowns as not translatable. Chinese countdowns are still available in Settings.
3. **Thanks to @Anothers ([PR #17](https://github.com/Lumidarin/agy-capsule/pull/17))**: Optional side chat capsules.
4. **Thanks to @Fona1347 ([PR #22](https://github.com/Lumidarin/agy-capsule/pull/22))**: Fix for queued messages covering footer popovers.
5. **Thanks to @ccawmiku ([PR #31](https://github.com/Lumidarin/agy-capsule/pull/31))**: Capsules in multiple Split view panes.
6. **Thanks to @5mghost ([PR #33](https://github.com/Lumidarin/agy-capsule/pull/33))**: Manual dismissal of the F1 notice.
7. **Thanks to @xswt442-cmd ([PR #35](https://github.com/Lumidarin/agy-capsule/pull/35))**: Themed usage tooltips and hover delay. Plan quota history: [PR #51](https://github.com/Lumidarin/agy-capsule/pull/51).
8. **Thanks to @NoFires ([Issue #30](https://github.com/Lumidarin/agy-capsule/issues/30))**: Reporting background sidebar polling and history memory usage, prompting performance improvements.
9. **Thanks to @ffainy ([Issue #36](https://github.com/Lumidarin/agy-capsule/issues/36))**: Suggesting quota JSON export for external desktop HUDs.
10. **Thanks to @kj1534 ([PR #42](https://github.com/Lumidarin/agy-capsule/pull/42))**: Fixing one-click updates when the home or plugin parent directory contains a directory link.
11. **Thanks to @ebrong ([PR #43](https://github.com/Lumidarin/agy-capsule/pull/43))**: Adding an independent update capsule switch.
12. **Thanks to @1130752682** for measuring footer misalignment with custom fonts ([Issue #54](https://github.com/Lumidarin/agy-capsule/issues/54)) and tracking down and testing a fix for the native model picker flashing when switching chats ([Issue #55](https://github.com/Lumidarin/agy-capsule/issues/55)).
13. **Thanks to @Apparux** for suggesting a per-chat Git branch and worktree capsule and explaining how to read the branch in [Issue #53](https://github.com/Lumidarin/agy-capsule/issues/53).
14. **Thanks to @FurudeKanri** for pinpointing why ancestor dotfiles Git repositories triggered false-positive one-click update blocks and suggesting how to distinguish them in [Issue #56](https://github.com/Lumidarin/agy-capsule/issues/56).
15. **Thanks to @Omewater** for tracing the split across usage statistics and quota history after Gemini dropped the `4` prefix and outlining a self-contained normalization approach in [Issue #57](https://github.com/Lumidarin/agy-capsule/issues/57).
16. **Thanks to @Tookiiiii ([PR #58](https://github.com/Lumidarin/agy-capsule/pull/58))**: Anchoring the enhanced model menu flush to the composer's left edge so it stays stable while switching models, effort tiers, or Orchestrator.

### Third-party projects

1. **Inspired by [antigravity-Codex-Claude-effort-slider](https://github.com/LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider)**: Thanks for the approach of reading host model options from the Antigravity model button's React fiber tree and submitting a model + effort pair in one step. Reimplemented here on top of agy-capsule's CDP injector with Antigravity 2.33 and new-conversation support, hover effort submenus, effort inheritance, and customizable model visibility.
   The optional effort bar incorporates the original starfield, dot matrix, and slider motion with the author's permission. Model selection still uses agy-capsule's integration. See the [third-party license](agy-capsule/THIRD-PARTY-NOTICES.md).
2. **Inspired by [wycocoyu/agy-context-dashboard](https://github.com/wycocoyu/agy-context-dashboard) (MIT)**: The daily / weekly activity map and usage-by-model bars of the usage history follow the idea of that project's usage window, reimplemented to fit this project: it reads the local conversation databases directly, without calling the local API or keeping a ledger of its own.

## License

[MIT](./LICENSE)
