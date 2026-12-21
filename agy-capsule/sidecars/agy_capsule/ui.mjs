// Shared presentation only. Token counts and breakdown arithmetic stay unchanged.
import { createTurnPresentation } from './turn_ui.mjs';

export function createPresentation(turnFactory = createTurnPresentation) {
  const dictionaries = {
    en: {
      cache: 'Cache', turn0: 'Turn0', read: 'Read', think: 'Think', write: 'Write',
      used: 'used', fiveHours: '5 Hours', weekly: 'Weekly', soon: 'soon', active: 'Active',
      settings: 'Display settings', language: "Display language",
      cdpTitle: 'Footer capsule is off',
      cdpBody: "agy-capsule can't reach Antigravity's debugging port, so it can't show the capsule under the input box. Newer Antigravity versions don't open this port by default. Sidebar stats still work.",
      cdpHow: 'How to enable', cdpScript: 'One step (Windows): in the folder you downloaded agy-capsule to, run', cdpManual: 'Or by hand: add this to the end of the Target field of your Antigravity shortcut', cdpRestart: 'Then quit Antigravity completely and open it again.',
      cdpRestartTitle: "Footer capsule didn't load this launch (no plugin update needed)",
      cdpRestartBodyShortcutOk: "Your shortcut still has the debugging switch. Antigravity's auto-update restarts without using your shortcut — just quit Antigravity completely and reopen it from your shortcut. No agy-capsule update needed.",
      cdpRestartBodyShortcutMissing: "Antigravity's update likely recreated your shortcut and cleared the debugging switch (no agy-capsule update needed). Restore the switch below, then quit Antigravity completely and reopen it from your shortcut.",
      cdpRestartBodyGeneric: "The footer capsule worked here before, so you don't need to update agy-capsule. Antigravity's auto-update restarts without your shortcut — quit Antigravity completely and reopen it from your shortcut or launcher icon.",
      cdpRestartHow: 'Troubleshooting & manual setup',
      cdpFixShortcutBtn: 'Restore shortcut switch', cdpFixShortcutBusy: 'Restoring…',
      cdpFixShortcutDone: 'Shortcut restored. Quit Antigravity completely and reopen it from your shortcut.',
      cdpFixShortcutPartial: 'The shortcuts we found have the debugging switch, but some folders could not be checked. If the problem persists, run the script below manually.',
      cdpFixShortcutAdmin: 'Some all-users shortcuts need administrator permission. Run the script below in an elevated PowerShell.',
      cdpFixShortcutNotFound: 'No Antigravity shortcuts were found to restore. Check the manual setup steps below.',
      cdpFixShortcutError: 'Could not run shortcut repair. Try running the script below manually.',
      cdpNotifyTitle: 'agy-capsule: No plugin update needed',
      cdpNotifyBodyOk: 'Antigravity restarted without your shortcut (e.g. after a client update). Quit Antigravity completely and reopen from your shortcut to restore the footer capsule.',
      cdpNotifyBodyMissing: 'An Antigravity update cleared your shortcut switch (no plugin update needed). Open the agy-capsule sidebar to restore it in one click, then restart from your shortcut.',
      notifyCdpRestart: 'Restart recovery notice',
      showSideChatCapsules: 'Side chat capsules',
      showGitBranch: 'Git branch in footer',
      gitBranchTip: 'Show the branch for each chat. Click to pin the panel and copy the branch or folder path. Hidden outside Git repositories.',
      gitBranch: 'Branch', gitCommit: 'Detached HEAD', gitPath: 'Folder', gitLocal: 'Local', gitWorktree: 'Worktree',
      gitCopy: 'Click to copy', gitCopied: 'Copied', gitCopyFailed: 'Copy failed',
      showTimeline: 'Conversation timeline',
      showDesktopPet: 'Windows desktop',
      desktopPetTip: 'Show a draggable desktop pet for chat activity and quick prompts.',
      notifyUpdates: 'Update alerts', notifyUpdatesHelp: 'Check GitHub automatically and show new releases in the sidebar. Turning this off stops background checks.',
      versionForkWarning: 'Custom fork notice: Update checks still point to upstream Lumidarin/agy-capsule. Installing an upstream update will overwrite this fork’s custom features (step-level errors, subagent error & stall alerts).',
      versionCapsule: 'Update capsule', versionCapsuleHelp: 'Show update alerts in the chat input bar. Turning off Update alerts hides this capsule and remembers your choice. Other capsules are unaffected.',
      versionCheck: 'Check updates', versionChecking: 'Checking…', versionUpToDate: 'Up to date',
      versionAvailable: 'Update available', versionChanges: "What's new", versionRelease: 'Release notes', versionDismiss: 'Not now', versionClose: 'Dismiss notice',
      versionUpdate: 'Update', versionUpdating: 'Updating…', versionUpdated: 'Update complete. Reloading…',
      versionUpdateFailed: 'Update failed', versionDownloadFailed: 'Download failed', versionUpdateManual: 'Manual update', versionRetry: 'Retry',
      versionUpdateBusy: 'An update is already running.', versionUpdateTimeout: 'The download timed out.',
      versionUpdateChanged: 'The latest version has changed. Check again first.', versionUpdateRelease: 'Could not verify the latest release.',
      versionUpdateDownload: 'Could not download the GitHub archive.', versionUpdateRedirect: 'GitHub returned an unexpected download link.',
      versionUpdateSize: 'The archive exceeds the size limit.', versionUpdateArchive: 'The archive is incomplete or did not pass validation.',
      versionUpdateNotInstalled: 'This is not an installed copy of the plugin.', versionUpdateInstall: 'Could not complete the local update.',
      versionUpdatePermission: 'Access to the update files was denied. Check the plugin folder and its parent folder permissions.',
      versionUpdateLocked: 'An update file is in use. Quit Antigravity completely, then update manually.',
      versionUpdatePathConflict: 'An existing file or folder conflicts with the update.',
      versionUpdateRestored: 'The previous version was restored.',
      versionUpdateRecovery: 'Could not restore all files. Reinstall the plugin manually.',
      versionCopyDiagnostics: 'Copy diagnostics', versionDiagnosticsCopied: 'Diagnostics copied.',
      versionCopyPrompt: 'Copy AI prompt', versionPromptCopied: 'Prompt copied. Paste it into your AI chat.',
      versionUpdatePrompt: 'Help me update agy-capsule to the target version below. Download and extract the source ZIP from the official GitHub release: {release}. If the update can run without closing Antigravity, use {script}, preserve my settings, and verify the installed version. Do not quit or restart Antigravity for me. End with “What you need to do yourself” and list what I still need to click or run, or say no manual steps are needed.',
      versionPromptLocked: 'The update files are in use. Download and extract the release, but do not run the installer. Give me all remaining steps before I quit: (1) quit Antigravity completely, (2) run {script} from the extracted folder—give me the full path and exactly what to double-click or what command to run, and (3) reopen Antigravity and check the installed version. Do not ask me to wait for you to continue after I quit.',
      versionDiagnosticsManual: 'Clipboard unavailable. Copy the selected text manually.',
      versionCheckFailed: 'Check failed', versionNetwork: 'Could not reach GitHub.', versionTimeout: 'GitHub took too long to respond.',
      versionSidecar: 'The sidebar version service could not be reached.',
      versionRateLimit: 'GitHub is rate-limiting requests. Try again later.', versionNoRelease: 'GitHub did not return a published release.',
      versionRateLimitUntil: 'GitHub is rate-limiting requests. Try again after {time}.',
      versionInvalidRelease: 'GitHub returned an invalid release version.', versionLocalMissing: 'The installed version could not be read.', versionHttp: 'GitHub returned HTTP {status}.',
      cdpRestartPreview: 'Notify once if a client update restart skips the shortcut',
      sideChatCapsulesTip: 'Also show capsules in the side chat composer, next to its model button',
      showTimelineTip: 'Reveal a minimal turn timeline on the right edge of the chat: hover for first-line summary & timestamp, click to jump',
      sidebarStats: 'Statistics', sidebarSettings: 'Settings', sidebarFx: 'Models', sidebarNavigation: 'Sidebar view',
      settingsLanguage: 'Settings language', modelEffortPicker: 'Enhanced model capsule', nativeModelCapsule: 'Revert to native model capsule', nativeModelCapsuleTip: 'Reverting temporarily disables all features on this page.', hideModelTags: 'Hide model tags', hideDefaultEffort: 'Hide default effort', customizeModelList: 'Customize models', modelPickerEmpty: 'Enable the footer capsule and open an existing conversation to list its models.', modelPickerUnconfirmed: 'Selection unconfirmed. Check the native menu.', highlightActiveModel: 'Highlight active model', childRequestModel: 'Model used in the last request',
      hideUnavailableQuota: 'Hide absent quota windows',
      showGeminiResets: 'Show Gemini reset updates',
      showGeminiResetsSource: 'Source link',
      showGeminiResetsTip: 'Automatically checks gemini-resets.com while active. Pin the quota panel to open the original posts.',
      exportQuotaJson: 'Export quota JSON for external tools',
      exportQuotaJsonTip: 'Exports to ~/.gemini/config/agy-capsule/quota-export.json from the existing cache when enabled and on normal quota refreshes. Cached data may be stale when Antigravity is inactive. Disable the source in your external HUD when turning this off.',
      showCacheHitInFooter: 'Cache hit rate', cacheHitDecimal: '1 decimal', cacheMissSuffix: ' ({n} miss)', compactionPrefix: '{n} comp · ', avgSpeedLabel: 'Session avg', showAvgTps: 'Session avg', showCompactionCount: 'Compaction count', showConversationUsage: 'Session usage', avgSpeedTip: 'Weighted average output speed across measured requests in this session (± standard deviation).', convUsageLabel: 'This chat', convUsageRequests: '{n} reqs', usageUncached: 'Uncached', usageCacheRead: 'Cache read', usageOutput: 'Output',
      cacheHitRate: 'Cache hit rate',
      showCacheWarnings: 'Cache expiry alert',
      cacheWarnMin: 'Yellow alert (min)', cacheColdMin: 'Red alert (min)',
      showContextWarnings: 'Context overload alert', contextWarnPct: 'Warning threshold (%)', contextCriticalPct: 'Overload threshold (%)', showRequestErrors: 'Request failure alert',
      showQueueWarnings: 'First-token wait alert', queueWarnSec: 'Wait alert threshold (s)',
      showSubagentAlerts: 'Subagent error & stall alert', subagentStallMin: 'Stall threshold (min)',
      showSubagentAlertsTip: 'Aggregate active child subagent/Swarm errors and stalls in the parent conversation alert capsule.',
      subagentErrorShort: 'Subagent error', subagentErrorHeading: 'Subagent error ({count})',
      subagentErrorDetail: '{count} active subagent(s) reported an error. Open the subagent conversation to inspect or intervene.',
      subagentStallShort: 'Subagent stall', subagentStallHeading: 'Subagent may be stalled ({count})',
      subagentStallDetail: '{count} active subagent(s) had no new step for at least {min} min.',
      subagentStallRow: '• {name} · stalled {min}m (last step #{step})',
      subagentStallRowNoStep: '• {name} · stalled {min}m',
      subagentDiagnosticPrefix: 'Subagents:',
      queueShort: 'Wait', queueHeading: 'First-token wait',
      queueDetail: '{count} wait interval(s) reached {sec}s this turn. Times come from reported TTFT or local step timing. The cause is unknown.',
      queueLiveNow: 'Estimated current wait: {sec}s.',
      queueDiagnostic: 'Slow waits this turn: {list} (threshold {sec}s)',
      highContextTip: 'Context usage is high. Consider compacting or starting a new chat.',
      overflowContextTip: 'Latest request exceeded the model context limit.',
      requestFailure: 'Request failure', retryAfter: 'Server-reported retry wait:',
      error_quota_exhausted: 'Quota exhausted', error_rate_limited: 'Rate limited', error_request_timeout: 'Request timed out', error_network_error: 'Disconnected', error_auth_error: 'Authentication error', error_service_unavailable: 'Service busy', error_output_limit: 'Output limit', error_unknown: 'Unknown reason',
      detail_quota_exhausted: 'The request reported quota exhaustion. Switch to an available model or wait for its quota reset.',
      detail_rate_limited: 'The request was rate limited. Wait and retry.',
      detail_request_timeout: 'This model request timed out. The turn may still continue.',
      detail_network_error: 'The connection for this model request failed. Check the connection and retry.',
      detail_auth_error: 'The request failed authentication or permission checks. Check sign-in and account access.',
      detail_service_unavailable: 'The model service is temporarily unavailable. Retry later or switch models.',
      detail_output_limit: 'The response exceeded the model output token limit and was discarded. Waiting for retry or a shorter response.',
      detail_unknown: 'The model request failed, but the reported information does not identify a known cause.',
      showSpeed: 'Generation speed', showRequestMetrics: 'Last request', showUsageCapsule: 'Show this capsule', showUsageCapsuleTip: 'Controls whether the usage capsule appears in the chat input bar; does not affect the persistent usage panels in the sidebar.', usageCapsule: 'Today’s usage', showUsageActivity: 'By date', showModelUsage: 'By model', showQuotaHistory: 'Plan quota history', showQuotaHistoryTip: 'Records official subscription quota snapshots locally while Antigravity is active and plots 5h / weekly bars in Statistics. Excludes third-party APIs and pay-as-you-go. Turning off stops recording while keeping saved history.', usageTooltipDelay: 'Hover tooltip delay', usageTooltipDelayTip: 'Wait 1 second before showing usage chart hover tooltips. Off by default (shows immediately).',
      speedAnimation: 'Effects',
      saveFailed: 'Could not save. Please try again.',
      panelAuthFailed: 'This panel is not authorized and cannot display statistics. Close it and reopen agy-capsule from Antigravity. (S1)',
      healthCode: 'Code', healthSidebarTitle: 'Sidebar statistics unavailable', healthStatsTitle: 'Check sidebar statistics', healthFooterTitle: 'Footer capsule paused',
      healthS2: 'The plugin backend is not responding. The figures below may be out of date. Close and reopen the sidebar. If that does not help, quit Antigravity completely and restart it.',
      healthS3: 'The conversation data folder could not be found. Sidebar statistics are unavailable. Antigravity may have changed where it stores conversations. Update agy-capsule to the latest version; if this still appears, ask your AI assistant to open a GitHub issue at Lumidarin/agy-capsule with code S3.',
      healthS4: 'Conversation data could not be read. Sidebar statistics may be inaccurate. Quit Antigravity completely and restart it.',
      healthS5: 'The agy-capsule sidebar could not start because Antigravity did not supply authorization. Update both Antigravity and agy-capsule. If it still fails, ask your AI assistant to open a GitHub issue at Lumidarin/agy-capsule with code S5.',
      healthF2: 'The plugin could not verify that this window belongs to Antigravity, so it did not attach the footer. Antigravity may have changed its internals. Update agy-capsule to the latest version; if this still appears, ask your AI assistant to open a GitHub issue at Lumidarin/agy-capsule with code F2. Sidebar statistics still work.',
      healthF3: 'If you are in a conversation but cannot see the footer capsule, the Antigravity layout may have changed. Update agy-capsule to the latest version; if this still appears, ask your AI assistant to open a GitHub issue at Lumidarin/agy-capsule with code F3. Sidebar statistics still work.',
      healthF4: 'The footer capsule could not attach. Quit Antigravity completely and restart it. If it still fails, ask your AI assistant to open a GitHub issue at Lumidarin/agy-capsule with code F4. Sidebar statistics still work.',
      newChat: 'New conversation', cached: 'cached',
      cachedInput: 'Cached input', lastActivity: 'Last recorded activity', cacheWarning: 'Approaching the {m}m reminder threshold', cacheCold: '{m}m threshold reached; cache may be cold',
      context: 'Context details', quota: 'Model quotas',
      contextUsed: 'Used', contextLimit: 'Limit', contextRemaining: 'Remaining', uncachedInput: 'Uncached input', ofLimit: '{pct} of context limit', resetAt: 'Resets', resetUnknown: 'Reset time not reported',
      contextScope: 'Current request input context (excludes its new output).',
      contextCompactionEstimate: 'Antigravity’s estimate after compaction. The next measured request replaces it.',
      turn0Tip: 'Starting context baseline for this cycle (system prompt and carried history).',
      readTip: 'Added context input (user messages, read files, and tool outputs).',
      writeTip: 'Prior model replies and tool calls kept in current context (excludes latest reply).',
      thinkTip: 'Prior model thinking kept in current context (excludes latest reply).',
      output: "Total output", reply: 'Response / tool calls', thinking: 'Thinking',
      totalTime: "Request duration", streamTime: 'Stream',
      speedTip: "Generation speed = total output ÷ request duration (TTFT + stream).",
      outputTip: "Output of latest request",
      ttftTip: "First-token wait to total duration of the latest request.",
      totalTimeTip: "Request duration (TTFT + stream); excludes tool execution.",
      appearanceSection: 'Global appearance', featuresSection: 'Features', sessionCapsuleSection: 'Session', quotaCapsuleSection: 'Quota', alertCapsuleSection: 'Alerts', chatWindowSection: 'Chat window', usageSection: 'Usage',
      surfaceCapsule: 'Capsule', surfaceSidebar: 'Sidebar', surfaceCapsuleTip: 'Show in input bar capsule', surfaceSidebarTip: 'Show in sidebar',
      sidebarEmptyTitle: 'No sidebar modules enabled', sidebarEmptyAction: 'Open settings',
      fxSliderSection: 'Effort slider', fxOrchestratorSection: 'Orchestrator capsule', fxPreviewSection: 'Live preview',
      effortMotion: 'Animation speed', motionFast: 'Fast', motionFull: 'Slow',
      effortTicks: 'Tier marks', ticksHighlight: 'Bright', ticksDim: 'Dim', ticksHidden: 'Hidden',
      showModelDots: 'Model dots',
      effortTheme: 'Style', themeAuto: 'Auto', themeGemini: 'Gemini', themeClaude: 'Claude', themeCodex: 'Codex',
      geminiTheme: 'Gemini', geminiPhysical: 'Physical', geminiRibbon: 'Ribbon', geminiNebula: 'Nebula',
      claudeTheme: 'Claude', claudeMatrix: 'Matrix', claudeBars: 'Weave', claudeSpark: 'Starburst',
      codexTheme: 'Codex', codexNebula: 'Nebula', codexBeam: 'Beam', codexOrb: 'Liquid orb',
      orchestratorMode: 'Mode', orchModeFollow: 'Follow', orchModeDock: 'Dock', orchModeCustom3d: 'Custom',
      orchestrator3dStyle: 'Custom style', orch3dChamber: 'Chamber', orch3dHelix: 'Helix', orch3dOrbital: 'Orbital', orch3dMatrix: 'Matrix 3D', orch3dLouver: 'Louver', orch3dSpark: '✦ Spark',
      orchestratorIcon: 'Icon', orchIconPrism: 'Prism', orchIconGravity: 'Gravity', orchIconSemicircle: 'Fan', orchIconNone: 'None',
      showEffortBar: 'Effort slider and Orchestrator capsule', effortLevel: 'Effort level', effortBarCredit: 'Base slider engine and classic Codex/Claude styles adapted from ', effortBarCreditSuffix: ' (MIT); additional themes and animations are original.',
      effortBarOptions: {
        title: 'Effort bar',
        tabs: ['Slider', 'Orchestrator'],
        motion: ['Animation speed', 'Fast', 'Slow'],
        ticks: ['Reached tier marks', 'Bright', 'Dim', 'Hidden'],
        theme: ['Style', 'Follow model', 'Gemini', 'Claude', 'Codex'],
        geminiTheme: ['Gemini theme', 'Physical', 'Ribbon', 'Nebula'],
        claudeTheme: ['Claude theme', 'Matrix', 'Verse weave', 'Starburst'],
        codexTheme: ['Codex theme', 'Nebula', 'Border beam', 'Liquid orb'],
        orchestratorMode: ['Effect mode', 'Follow theme', 'Command dock', 'Custom'],
        orchestrator3dStyle: ['Custom style', 'Chamber', 'Helix', 'Orbital', 'Matrix 3D', 'Louver', '✦ Spark', 'Nebula', 'Border beam', 'Liquid orb'],
        orchestratorIcon: ['Orchestrator icon', 'Prism', 'Gravity', 'Semicircle', 'None'],
      },
      languageScopeNote: "These only change agy-capsule's own panels. They don't translate Antigravity itself.",
      speedPairTip: 'Capsule speed: last completed request in the current turn (— until ready). Effects: breathing dot while running; holds speed color 15s after stopping (≥25 green, 10–25 yellow, <10 red).',
      requestSectionTip: 'Shows Last request (TTFT–total duration and generation speed of the latest recorded call) in panels. Independent of capsule speed.',
      turnSectionTip: 'Aggregates requests, elapsed wall time, write, and thinking tokens from your latest user message to completion.',
      usageSectionTip: 'Reads local conversation databases in the current product folder only when enabled and Statistics is open. Totals include cache reads (no direct conversion to quota), exclude deleted chats, stay in memory only, and are not a bill.',
      inputPetSection: 'Pet [Experimental, AI-chan coming soon]', inputPet: 'Top-right of input box', inputPetTip: 'A small pixel cat stands on the top-right corner of the input box and follows the conversation: idle, working, done, error, and asleep after 10 minutes. Click it for a little hop.', inputPetKind: 'Look', inputPetKindSprite: 'Pixel cat', inputPetKindCustom: 'My pictures', inputPetSize: 'Size', inputPetCustomHint: 'One picture per state; Idle is used when a state has none. GIF, APNG and animated WebP play as they are.',
      sshSection: 'SSH Remote', sshBridgeEnabled: 'Auto SSH CDP bridge', sshBridgeTip: 'Automatically reverse-forward your local Antigravity debugging port over SSH so remote Linux hosts can render footer capsules. Runs on the local desktop host; leave targets blank to auto-detect active Antigravity SSH connections.', sshBridgeTargets: 'SSH hosts (optional)', sshBridgeTargetsHint: 'Leave blank to auto-detect, or enter ~/.ssh/config aliases (comma-separated)', sshBridgeRestart: 'Restart bridge', sshBridgeRestarting: 'Restarting...', sshBridgeStatusRemote: 'Remote host session (managed by local Antigravity)', sshBridgeStatusDisabled: 'Disabled', sshBridgeStatusWaitingCdp: 'Waiting for local --remote-debugging-port', sshBridgeStatusIdle: 'No active Antigravity SSH session detected', sshBridgeStatusRunning: 'Bridging', sshBridgeStatusReconnecting: 'Reconnecting',
      petState_idle: 'Idle', petState_running: 'Working', petState_done: 'Done', petState_failed: 'Error', petState_sleeping: 'Asleep',
      pet_idle: 'Here with you', pet_running: 'Working on it…', pet_done: 'All done!', pet_failed: 'Something went wrong…', pet_sleeping: 'Asleep zzz',
      launchSection: 'Launch panel', launchPanel: 'Show launch panel on new conversations', launchPanelTip: 'A card above the input box on the New Conversation page: greeting, quota, usage and activity. Usage and activity read the same local conversation files as Usage history, only while the panel is on.',
      launchWallpaper: 'Wallpaper gallery', launchWallpaperPick: 'Add image / HTML…', launchWallpaperCrop: 'Adjust crop', launchWallpaperNone: 'None', launchWallpaperRemove: 'Remove', launchWallpaperLimit: 'Gallery is full (max 30)', launchWallpaperUnreadable: 'Can\'t read this file', launchWallpaperFailed: 'Could not save',
      launchLayout: 'Info position', launchLayoutTopLeft: 'Top-left', launchLayoutBottomLeft: 'Bottom-left', launchLayoutTopRight: 'Top-right', launchLayoutBottomRight: 'Bottom-right',
      launchArrangement: 'Arrangement', launchArrVertical: 'Vertical', launchArrCompact: 'Horizontal compact', launchArrFill: 'Horizontal fill',
      launchStyle: 'Style', launchStyleGlass: 'Floating glass', launchStyleDock: 'Frosted dock', launchStyleSplit: 'Clean split',
      launchHeaderStyle: 'Greeting style', launchHeaderPoster: 'Top-left poster', launchHeaderPosterBottom: 'Bottom-left poster', launchHeaderPosterTopRight: 'Top-right poster', launchHeaderPosterBottomRight: 'Bottom-right poster', launchHeaderPill: 'Bottom-left pill', launchHeaderPillBottomRight: 'Bottom-right pill', launchHeaderPillTopLeft: 'Top-left pill', launchHeaderPillTopRight: 'Top-right pill', launchHeaderInfoTop: 'Info header',
      launchImageEdge: 'Image edge', launchEdgeCrisp: 'Crisp hairline', launchEdgeFrame: 'Inset frame',
      launchPanelWidth: 'Card width', launchWidthNarrow: 'Narrow', launchWidthWide: 'Wide', launchPanelHeight: 'Card height', launchHeightAuto: 'Short', launchHeightTall: 'Tall', launchInfoWidth: 'Info width', launchInfoTransparency: 'Info transparency', launchImageSmall: 'Small', launchImageLarge: 'Large', launchFocusY: 'Image focus', launchFocusTop: 'Top', launchFocusBottom: 'Bottom',
      launchCropTitle: 'Adjust wallpaper framing', launchCropHint: 'Drag to pan, scroll or slide to zoom', launchCropZoom: 'Zoom', launchCropReset: 'Reset', launchCropCancel: 'Cancel', launchCropSave: 'Apply',
      launchGreeting: 'Greeting', launchGreetingHint: 'Greeting: leave empty for "Good afternoon". Separate several with | to rotate daily. Use {period}, {weekday} or {date}.',
      launchShowQuota: 'Quota', launchShowUsage: 'Usage', launchShowHeatmap: 'Activity', launchShowModels: 'Model share',
      launchModelsStyle: 'Model share bar', launchModelsVertical: 'Vertical links', launchModelsHorizontal: 'Compact bar',
      bgWallpaperSection: 'Background wallpaper', bgWallpaperEnabled: 'Custom window wallpaper',
      bgWallpaper: 'Wallpaper gallery', bgWallpaperPick: 'Add image / GIF…', bgWallpaperCrop: 'Adjust crop',
      bgWallpaperPreset: 'Scope preset', bgWallpaperPresetInner: 'Inner frame', bgWallpaperPresetOuter: 'Outer frame', bgWallpaperPresetAll: 'Full window',
      bgInnerOpacity: 'Inner transparency', bgOuterOpacity: 'Outer transparency', bgBlur: 'Backdrop blur',
      bgWallpaperHint: 'Supports static images & animated GIF / WebP / APNG (max 8 MB). Adjust inner & outer frame transparency independently (0–100%).',
      lpFiveHours: '5h', lpWeekly: 'Week', lpResetsIn: 'resets in {t}', lpToday: 'Today', lpWeek: 'This week', lpCache: 'Cache', lpWeeks: 'Last {n} weeks', lpActive: '{d} active days',
      lpPaceAhead: '{n}% more left than an even pace', lpModels: 'Models', lpPeriodWeek: 'Wk', lpPeriodMonth: 'Mo', lpPeriodAll: 'All', lpOtherModels: 'Other', lpNoUsage: 'No usage yet', lpPaceBehind: '{n}% less left than an even pace',
      fontFamily: 'Font', themeColor: 'Theme color', fontSourceHan: 'Noto Sans SC / Source Han', fontGoogleSans: 'Google Sans', fontSystem: 'System', fontCustom: 'Custom', fontPresets: 'Presets', customFont: 'Custom font', customLatinFont: 'Latin / Numbers', customCjkFont: 'Chinese (CJK)', customLatinFontPlaceholder: 'Optional, e.g. Inter, Google Sans', customCjkFontPlaceholder: 'Default: Noto Sans SC / Source Han',
      otherFeaturesSection: 'Other features', customBubbleColor: 'Bubble color follows theme', customBubbleColorHint: 'Applies the global theme color to user bubbles and reply accents; hover a message dot to override individually.', bubbleColorNone: 'Theme', bubblePreviewUser: 'How do I fix this build error?', bubblePreviewAgent: 'Checking the stack trace and related files…',
      panelLayout: 'Panel height', naturalLayout: 'Natural', matchedLayout: 'Matched',
      panelAnimation: 'Panel fade-in', animNone: 'None', animSlow: 'Slow', animFast: 'Fast', panelShadow: 'Panel shadow', shadowNone: 'None', shadowSubtle: 'Light', shadowRich: 'Deep', panelTransparency: 'Panel transparency', panelBgColor: 'Panel background', panelBgLight: 'Day', panelBgDark: 'Night', panelBgReset: 'Reset to default', hoverModelMenu: 'Open model menu on hover',
      density: 'Panel spacing', compact: 'Compact', standard: 'Standard', spacious: 'Spacious',
      quotaIndicator: 'Quota indicator', cacheIndicator: 'Cache indicator', cacheIndicatorIcon: 'Icon', ring: 'Ring', bar: 'Bar',
      labelCase: 'Label casing', lowercase: 'Lowercase', titlecase: 'Title case',
      contextLayout: 'Context breakdown', turnLayout: 'Turn metrics style', layoutColumns: 'Columns', layoutRows: 'Rows', contextMarker: 'Context marker', turnMarker: 'Turn marker', showContextBreakdown: 'Context breakdown', markerSquare: 'Square', markerDot: 'Dot',
      columnLabel: 'Names in columns', columnValue: 'Values in columns', columnPercent: 'Percentages in columns', fieldName: 'Name', fieldValue: 'Value', fieldPercent: '%', fieldDragTip: 'Drag to reorder; the switch hides or shows this line.',
      resetFormat: 'Reset countdown', compactTime: 'Compact', localizedTime: 'Localized', localizedTimeSample: '4 hr 55 min',
      resetDay: '{n} d', resetHour: '{n} hr', resetMinute: '{n} min', resetMinuteOnly: '{n} min', resetJoin: ' ',
    },
    'zh-CN': {
      cache: '缓存', turn0: '首轮', read: '读取', think: '思考', write: '写入',
      used: '已用', fiveHours: '5小时', weekly: '每周', soon: '即将重置', active: '当前',
      settings: '显示设置', language: "显示语言",
      cdpTitle: '底栏胶囊未启用',
      cdpBody: '插件连不上 Antigravity 的调试端口，无法在输入框下方显示胶囊。新版 Antigravity 默认不开这个端口。侧栏统计不受影响。',
      cdpHow: '设置方法', cdpScript: '一键设置（Windows）：在下载 agy-capsule 的文件夹里运行', cdpManual: '或手动：在 Antigravity 快捷方式的「目标」末尾加上', cdpRestart: '然后完全退出 Antigravity，再重新打开。',
      cdpRestartTitle: '底栏胶囊本次未加载（无需更新插件）',
      cdpRestartBodyShortcutOk: '检测到快捷方式参数仍在，无需更新或重装 agy-capsule。Antigravity 自动更新后自行重启不会经过快捷方式，只需完全退出 Antigravity，再从桌面或开始菜单快捷方式重新打开即可恢复。',
      cdpRestartBodyShortcutMissing: 'Antigravity 更新可能重建了快捷方式并清除了调试参数（无需更新 agy-capsule）。点击下方按钮补回参数后，完全退出 Antigravity 并从快捷方式重新打开即可恢复。',
      cdpRestartBodyGeneric: '之前已启用过底栏胶囊，无需更新或重装 agy-capsule。Antigravity 自动更新后自行重启不会经过快捷方式，只需完全退出 Antigravity，再从快捷方式或启动图标重新打开即可恢复。',
      cdpRestartHow: '排查与手动配置',
      cdpFixShortcutBtn: '一键补回快捷方式参数', cdpFixShortcutBusy: '正在补回…',
      cdpFixShortcutDone: '已补回快捷方式参数。请完全退出 Antigravity，再从快捷方式重新打开即可恢复。',
      cdpFixShortcutPartial: '找到的快捷方式已带上调试参数，但部分目录未能检查。如果问题仍然存在，请手动运行下方脚本重试。',
      cdpFixShortcutAdmin: '部分全局快捷方式需要管理员权限，请以管理员身份运行下方脚本补回。',
      cdpFixShortcutNotFound: '未找到可修复的快捷方式。请参考下方的手动配置说明。',
      cdpFixShortcutError: '快捷方式修复脚本执行失败，请手动运行下方脚本重试。',
      cdpNotifyTitle: 'agy-capsule：无需更新插件',
      cdpNotifyBodyOk: '本次启动未经过快捷方式（常见于客户端更新后自动重启）。完全退出 Antigravity 并从快捷方式重新打开即可恢复底栏胶囊。',
      cdpNotifyBodyMissing: '客户端更新清除了快捷方式调试参数（无需更新插件）。可在侧栏 agy-capsule 一键补回，再完全退出从快捷方式重开。',
      notifyCdpRestart: '更新重启失效提醒',
      showSideChatCapsules: '侧边聊天胶囊',
      showGitBranch: '底栏 Git 分支',
      gitBranchTip: '显示每个对话所在的分支。点击固定面板后，可复制分支名或目录路径。非 Git 目录自动隐藏。',
      gitBranch: '分支', gitCommit: '游离 HEAD', gitPath: '目录', gitLocal: '本地', gitWorktree: 'Worktree',
      gitCopy: '点击复制', gitCopied: '已复制', gitCopyFailed: '复制失败',
      showTimeline: '右侧对话时间轴',
      showDesktopPet: 'Windows 桌面',
      desktopPetTip: '在桌面显示可拖动的桌宠，用于查看会话状态或发起新对话。',
      notifyUpdates: '更新提醒', notifyUpdatesHelp: '自动查询 GitHub 并在侧栏提示新版本；关闭后不再后台检查。',
      versionForkWarning: '自定义 Fork 提示：更新源仍指向上游 Lumidarin/agy-capsule。开启并执行上游一键更新会覆盖本分支的新增功能（步骤级报错、子 Agent 异常与卡顿提醒）。',
      versionCapsule: '更新胶囊', versionCapsuleHelp: '在输入框底部显示更新提醒。关闭「更新提醒」时一起隐藏，重新开启后恢复原来的选择；不影响其他胶囊。',
      versionCheck: '检查更新', versionChecking: '检查中…', versionUpToDate: '已是最新版本',
      versionAvailable: '发现新版本', versionChanges: '更新内容', versionRelease: '版本说明', versionDismiss: '暂不更新', versionClose: '关闭提示',
      versionUpdate: '更新', versionUpdating: '更新中…', versionUpdated: '更新完成，正在重新加载…',
      versionUpdateFailed: '更新失败', versionDownloadFailed: '下载失败', versionUpdateManual: '手动更新', versionRetry: '重试',
      versionUpdateBusy: '已有更新正在进行。', versionUpdateTimeout: '下载超时。',
      versionUpdateChanged: '最新版本已变化，请重新检查。', versionUpdateRelease: '无法确认最新版本。',
      versionUpdateDownload: '无法下载 GitHub 归档。', versionUpdateRedirect: 'GitHub 返回了意外的下载地址。',
      versionUpdateSize: '归档超过大小限制。', versionUpdateArchive: '归档不完整或未通过校验。',
      versionUpdateNotInstalled: '当前运行的不是已安装插件。', versionUpdateInstall: '无法完成本地更新。',
      versionUpdatePermission: '访问更新文件被拒绝，请检查插件目录及其上一级目录的权限。',
      versionUpdateLocked: '更新文件被占用，请完全退出 Antigravity 后手动更新。',
      versionUpdatePathConflict: '已有文件或文件夹与更新路径冲突。',
      versionUpdateRestored: '已恢复到原版本。',
      versionUpdateRecovery: '未能恢复全部文件，请手动重新安装插件。',
      versionCopyDiagnostics: '复制诊断信息', versionDiagnosticsCopied: '已复制诊断信息。',
      versionCopyPrompt: '复制 AI 提示词', versionPromptCopied: '已复制更新提示词，可粘贴给 AI。',
      versionUpdatePrompt: '请帮我把 agy-capsule 更新到下方的目标版本。从官方 GitHub 发布页下载并解压源码 ZIP：{release}。如果不用退出 Antigravity，就用 {script} 更新，保留现有设置并核对版本。不要替我退出或重启 Antigravity。回答最后请用「接下来需要你手动做什么」列出我还要自己点或运行的操作；没有的话就写「无需手动操作」。',
      versionPromptLocked: '这次失败是因为更新文件被占用。请先下载并解压新版，不要运行更新脚本。在我退出之前，把剩下的步骤一次说完：1. 完全退出 Antigravity；2. 在解压目录运行 {script}（写出完整路径，以及要双击哪个文件或运行哪条命令）；3. 重新打开 Antigravity，确认安装版本。不要让我退出后等你继续。',
      versionDiagnosticsManual: '无法访问剪贴板，请手动复制已选中的文本。',
      versionCheckFailed: '检测失败', versionNetwork: '无法连接 GitHub。', versionTimeout: 'GitHub 响应超时。',
      versionSidecar: '无法连接侧栏的版本检测服务。',
      versionRateLimit: 'GitHub 限制了请求频率，请稍后再试。', versionNoRelease: 'GitHub 未返回已发布的版本。',
      versionRateLimitUntil: 'GitHub 暂时限制请求，{time} 后可重试。',
      versionInvalidRelease: 'GitHub 返回的版本号无效。', versionLocalMissing: '无法读取已安装的版本号。', versionHttp: 'GitHub 返回 HTTP {status}。',
      cdpRestartPreview: '客户端更新重启未走快捷方式时，弹一次系统提醒',
      sideChatCapsulesTip: '在侧边聊天输入框的模型按钮旁也显示胶囊',
      showTimelineTip: '在对话右侧边缘显露极简刻度线：悬停查看首行摘要与时间，点击快捷跳转',
      sidebarStats: '统计', sidebarSettings: '设置', sidebarFx: '模型', sidebarNavigation: 'Sidebar 页面',
      settingsLanguage: '设置语言', modelEffortPicker: '优化模型胶囊', nativeModelCapsule: '退回原生模型胶囊', nativeModelCapsuleTip: '退回后本页所有功能均暂时失效', hideModelTags: '隐藏模型标签', hideDefaultEffort: '隐藏默认强度', customizeModelList: '定制模型列表', modelPickerEmpty: '请启用底栏胶囊并打开已有对话，以列出该对话可用的模型。', modelPickerUnconfirmed: '尚未确认切换，请查看原生菜单。', highlightActiveModel: '突出当前模型', childRequestModel: '最近一次请求使用的模型',
      hideUnavailableQuota: '隐藏不存在的配额',
      showGeminiResets: '显示 Gemini 重置动态',
      showGeminiResetsSource: '显示来源链接',
      showGeminiResetsTip: '窗口活跃时自动查询 gemini-resets.com。点击固定额度面板后可打开原帖。',
      exportQuotaJson: '导出配额 JSON 供外部工具使用',
      exportQuotaJsonTip: '开启时复用已有缓存，随后随正常额度刷新导出到 ~/.gemini/config/agy-capsule/quota-export.json。Antigravity 未激活时数据可能过期；关闭本功能时请同时关闭外部 HUD 的数据源。',
      showCacheHitInFooter: '缓存命中率', cacheHitDecimal: '保留一位小数', cacheMissSuffix: ' ({n} 未命中)', compactionPrefix: '{n} 压·', avgSpeedLabel: '全对话平均', showAvgTps: '全对话均值', showCompactionCount: '显示压缩轮数', showConversationUsage: '全对话累计', avgSpeedTip: '本对话所有已测请求的加权平均生成速度（± 标准差）。', convUsageLabel: '全对话累计', convUsageRequests: '{n} 次', usageUncached: '非缓存输入', usageCacheRead: '缓存输入', usageOutput: '输出',
      cacheHitRate: '缓存命中率',
      showCacheWarnings: '缓存过期提醒',
      cacheWarnMin: '变黄时间（分钟）', cacheColdMin: '变红时间（分钟）',
      showContextWarnings: '上下文过载提醒', contextWarnPct: '提醒阈值（%）', contextCriticalPct: '过载阈值（%）', showRequestErrors: '请求失败提醒',
      showQueueWarnings: '首字等待提醒', queueWarnSec: '等待提醒阈值（秒）',
      showSubagentAlerts: '子 Agent 异常与卡顿提醒', subagentStallMin: '卡顿预警阈值（分钟）',
      showSubagentAlertsTip: '在父对话的警报胶囊中聚合活跃子 Agent / Swarm Worker 的报错与长时间无响应卡顿。',
      subagentErrorShort: '子 Agent 异常', subagentErrorHeading: '子 Agent 异常 ({count})',
      subagentErrorDetail: '有 {count} 个活跃子 Agent 出现报错，可点开对应子对话查看或处理。',
      subagentStallShort: '子 Agent 卡顿', subagentStallHeading: '子 Agent 可能卡顿 ({count})',
      subagentStallDetail: '有 {count} 个活跃子 Agent 超过 {min} 分钟没有产生新步骤。',
      subagentStallRow: '• {name} · 已停滞 {min}m（最后一步：第 {step} 步）',
      subagentStallRowNoStep: '• {name} · 已停滞 {min}m',
      subagentDiagnosticPrefix: '子 Agent 状态：',
      queueShort: '等待', queueHeading: '首字等待',
      queueDetail: '本轮有 {count} 段等待达到 {sec} 秒。耗时来自请求 TTFT 或本地步骤估算，具体原因未知。',
      queueLiveNow: '当前已等待约 {sec} 秒。',
      queueDiagnostic: '本轮达阈等待：{list}（阈值 {sec}s）',
      highContextTip: '上下文占用较高，建议压缩或开启新对话。',
      overflowContextTip: '最近一次请求已超出上下文上限。',
      requestFailure: '请求失败', retryAfter: '服务端报告的重试等待：',
      error_quota_exhausted: '额度耗尽', error_rate_limited: '429 限流', error_request_timeout: '请求超时', error_network_error: '断连', error_auth_error: '验证异常', error_service_unavailable: '服务繁忙', error_output_limit: '输出超限', error_unknown: '未知原因',
      detail_quota_exhausted: '请求报告额度耗尽。可切换其他可用模型，或等待额度重置。',
      detail_rate_limited: '本次模型请求受到频率限制，请稍后重试。',
      detail_request_timeout: '这次模型请求超时，本轮仍可能继续。',
      detail_network_error: '这次模型请求连接失败，请检查连接后重试。',
      detail_auth_error: '本次请求未通过验证或权限检查，请检查登录状态和账号权限。',
      detail_service_unavailable: '模型服务暂不可用，可稍后重试或切换其他模型。',
      detail_output_limit: '本次生成的思考与回复合计超出输出 token 上限，已被系统丢弃，等待自动重试或缩短输出。',
      detail_unknown: '本次模型请求失败，但报告的信息不足以识别已知原因。',
      showSpeed: '生成速度', showRequestMetrics: '最近请求', showUsageCapsule: '显示该胶囊', showUsageCapsuleTip: '决定输入框中是否显示用量胶囊，不影响侧栏的常驻显示。', usageCapsule: '今日用量', showUsageActivity: '按日期统计', showModelUsage: '按模型统计', showQuotaHistory: '套餐额度历史', showQuotaHistoryTip: '在活跃使用时本地记录官方订阅套餐额度变化，并在统计页展示 5 小时 / 每周柱状图。不计入第三方 API 与按量计费。关闭后停止采集与计算，但保留已保存的历史文件。', usageTooltipDelay: '悬浮提示延迟', usageTooltipDelayTip: '开启后鼠标悬停在用量图表上需等待 1 秒才弹出提示卡片；默认关闭（立即显示）。',
      speedAnimation: '动效',
      saveFailed: '保存失败，请重试。',
      panelAuthFailed: '此面板未获授权，无法显示统计。请关闭侧栏，再从 Antigravity 中重新打开 agy-capsule。（S1）',
      healthCode: '代码', healthSidebarTitle: '侧栏统计不可用', healthStatsTitle: '侧栏统计需要留意', healthFooterTitle: '底栏胶囊已暂停',
      healthS2: '插件后台没有响应，下面的数据可能已过时。请关闭侧栏后重新打开；仍不行请完全退出并重启 Antigravity。',
      healthS3: '找不到对话数据目录，侧栏暂时无法统计。Antigravity 可能更改了存储位置。请先把 agy-capsule 更新到最新版；已是最新版仍出现，请让 AI 助手到 GitHub 的 Lumidarin/agy-capsule 提交 issue，并附上代码 S3。',
      healthS4: '读取对话数据失败，侧栏统计可能不准。通常完全退出并重启 Antigravity 即可恢复。',
      healthS5: 'agy-capsule 侧栏没能启动：Antigravity 没有提供授权信息。请把 Antigravity 和 agy-capsule 都更新到最新版；仍不行请让 AI 助手到 GitHub 的 Lumidarin/agy-capsule 提交 issue，并附上代码 S5。',
      healthF2: '没能确认这是 Antigravity 自己的窗口，因此没有加载底栏胶囊。Antigravity 可能更改了内部格式。请先把 agy-capsule 更新到最新版；已是最新版仍出现，请让 AI 助手到 GitHub 的 Lumidarin/agy-capsule 提交 issue，并附上代码 F2。侧栏统计不受影响。',
      healthF3: '如果你正在对话页面却看不到底栏胶囊，可能是 Antigravity 界面改版了。请先把 agy-capsule 更新到最新版；已是最新版仍出现，请让 AI 助手到 GitHub 的 Lumidarin/agy-capsule 提交 issue，并附上代码 F3。侧栏统计不受影响。',
      healthF4: '底栏胶囊加载失败。请完全退出并重启 Antigravity；仍不行请让 AI 助手到 GitHub 的 Lumidarin/agy-capsule 提交 issue，并附上代码 F4。侧栏统计不受影响。',
      newChat: '新对话', cached: '缓存',
      cachedInput: '缓存输入', lastActivity: '最近记录距今', cacheWarning: '接近 {m} 分钟提醒阈值', cacheCold: '已达 {m} 分钟阈值，缓存可能已冷却',
      context: '上下文明细', quota: '模型配额',
      contextUsed: '已用', contextLimit: '上限', contextRemaining: '剩余', uncachedInput: '非缓存输入', ofLimit: '占上限 {pct}', resetAt: '重置时间', resetUnknown: '未提供重置时间',
      contextScope: '最近一次请求的输入上下文（不含刚生成的输出）。',
      contextCompactionEstimate: 'Antigravity 提供的压缩后估算；下一次请求返回实测值后会替换。',
      turn0Tip: '当前周期起始输入基线，包含系统提示词与初始历史。',
      readTip: '对话中新增的输入内容，包括用户消息、读取的文件与工具返回结果。',
      writeTip: '留在当前上下文中的累计回复与工具调用（不含最近一次生成）。',
      thinkTip: '留在当前上下文中的累计思考输出（不含最近一次生成）。',
      output: "总输出", reply: '回复/调用', thinking: '思考',
      totalTime: "请求耗时", streamTime: '流式耗时',
      speedTip: "生成速度 = 总输出 ÷ 单次请求总耗时（首字等待 + 流式输出）。",
      outputTip: "最近一次请求输出",
      ttftTip: "首字等待耗时 – 单次请求总耗时（已包含首字等待）。",
      totalTimeTip: "请求总耗时（首字等待 + 流式输出，不含工具执行）。",
      appearanceSection: '全局外观', featuresSection: '功能', sessionCapsuleSection: '会话', quotaCapsuleSection: '额度', alertCapsuleSection: '提醒', chatWindowSection: '聊天窗口', usageSection: '用量',
      surfaceCapsule: '胶囊', surfaceSidebar: '侧栏', surfaceCapsuleTip: '在输入框底部显示胶囊', surfaceSidebarTip: '在侧边栏中显示',
      sidebarEmptyTitle: '当前未开启任何侧边栏模块', sidebarEmptyAction: '前往设置',
      fxSliderSection: '思考强度滑条', fxOrchestratorSection: 'Orchestrator 胶囊', fxPreviewSection: '实时预览',
      effortMotion: '动画速度', motionFast: '快速', motionFull: '慢速',
      effortTicks: '刻度点', ticksHighlight: '亮白显示', ticksDim: '全部同色', ticksHidden: '隐藏',
      showModelDots: '模型圆点',
      effortTheme: '样式', themeAuto: '跟随模型', themeGemini: 'Gemini', themeClaude: 'Claude', themeCodex: 'Codex',
      geminiTheme: 'Gemini', geminiPhysical: '物理本征', geminiRibbon: '丝滑光带', geminiNebula: '星云粒子',
      claudeTheme: 'Claude', claudeMatrix: '像素矩阵', claudeBars: '诗行织纹', claudeSpark: '星芒散落',
      codexTheme: 'Codex', codexNebula: '星云充能', codexBeam: '流光边界', codexOrb: '液态流珠',
      orchestratorMode: '模式', orchModeFollow: '跟随主题', orchModeDock: '指挥舱', orchModeCustom3d: '指定样式',
      orchestrator3dStyle: '指定样式', orch3dChamber: '磁约束腔', orch3dHelix: '螺旋星流', orch3dOrbital: '双核星轨', orch3dMatrix: '曲面点阵', orch3dLouver: '动态光栅', orch3dSpark: '✦ 星花轨',
      orchestratorIcon: '图标', orchIconPrism: '棱镜', orchIconGravity: '引力', orchIconSemicircle: '扇形', orchIconNone: '无',
      showEffortBar: '思考强度滑条和Orchestrator胶囊', effortLevel: '思考强度', effortBarCredit: '滑条基础引擎与 Codex / Claude 经典样式改编自 ', effortBarCreditSuffix: '（MIT），其余主题与动效为原创扩展。',
      effortBarOptions: {
        title: '思考强度滑条',
        tabs: ['滑条', 'Orchestrator'],
        motion: ['动画速度', '快速', '慢速'],
        ticks: ['已到达档位的刻度点', '亮白显示', '全部同色', '隐藏'],
        theme: ['样式', '跟随模型', 'Gemini', 'Claude', 'Codex'],
        geminiTheme: ['Gemini 主题', '物理本征', '丝滑光带', '星云粒子'],
        claudeTheme: ['Claude 主题', '像素矩阵', '诗行织纹', '星芒散落'],
        codexTheme: ['Codex 主题', '星云充能', '流光边界', '液态流珠'],
        orchestratorMode: ['动效模式', '跟随主题', '指挥舱', '指定样式'],
        orchestrator3dStyle: ['指定样式', '磁约束腔', '螺旋星流', '双核星轨', '曲面点阵', '动态光栅', '✦ 星花轨', '星云充能', '流光边界', '液态流珠'],
        orchestratorIcon: ['Orchestrator 图标', '棱镜分流', '引力核心', '扇形声部', '无图标'],
      },
      languageScopeNote: '只影响 agy-capsule 自己的界面，不会翻译 Antigravity 本身。',
      speedPairTip: '底栏速度：本轮最近一次已完成请求的速度（未完成显示 —）。动效：运行中圆点呼吸，结束后保色 15 秒再变灰（≥25 绿、10–25 黄、<10 红）。',
      requestSectionTip: '在面板展示最近一次请求的 TTFT–总耗时与生成速度，与底栏胶囊独立。',
      turnSectionTip: '从最近一条用户消息到结束，按整轮累计请求数、耗时、写入与思考。',
      usageSectionTip: '仅在开启且打开统计页时读取当前产品目录的本机对话文件，结果不落盘、不上传。合计包含缓存读取（与额度消耗无直接换算），不含已删除对话，不等于账单。',
      inputPetSection: '桌宠【实验性，后续补入AI娘】', inputPet: '输入框右上角', inputPetTip: '一只像素小猫站在输入框右上角，跟着对话变化：空闲、工作中、完成、出错，闲置 10 分钟后睡着。点它会跳一下。', inputPetKind: '形象', inputPetKindSprite: '像素猫', inputPetKindCustom: '我的图片', inputPetSize: '大小', inputPetCustomHint: '每个状态一张图，没设的状态用「空闲」的图。GIF、APNG、WebP 动图会直接播放。',
      sshSection: 'SSH 远程', sshBridgeEnabled: '自动 SSH 调试端口转发', sshBridgeTip: '在本地电脑后台自动通过 SSH 反向转发本地调试端口，让远程 Linux 上的插件直接显示底栏胶囊。目标主机留空时自动探测 Antigravity 的 SSH 连接。', sshBridgeTargets: 'SSH 目标主机（可选）', sshBridgeTargetsHint: '留空自动探测，或填 ~/.ssh/config 别名（逗号分隔）', sshBridgeRestart: '重启转发', sshBridgeRestarting: '正在重启...', sshBridgeStatusRemote: '当前为远程主机（由本地 Antigravity 托管转发）', sshBridgeStatusDisabled: '已关闭', sshBridgeStatusWaitingCdp: '等待本地 --remote-debugging-port', sshBridgeStatusIdle: '未检测到活跃的 Antigravity SSH 连接', sshBridgeStatusRunning: '转发中', sshBridgeStatusReconnecting: '重连中',
      petState_idle: '空闲', petState_running: '工作中', petState_done: '完成', petState_failed: '出错', petState_sleeping: '睡着',
      pet_idle: '在这儿陪你', pet_running: '正在努力…', pet_done: '完成啦！', pet_failed: '出错了…', pet_sleeping: '睡着了 zzz',
      launchSection: '启动面板', launchPanel: '新对话页显示启动面板', launchPanelTip: '在新对话页输入框上方显示一张卡片：问候、额度、用量和活跃度。用量与活跃度读取的本机对话文件与「用量统计」相同，只在面板开启时读取。',
      launchWallpaper: '壁纸图库', launchWallpaperPick: '添加图片 / HTML…', launchWallpaperCrop: '调整构图', launchWallpaperNone: '无', launchWallpaperRemove: '移除', launchWallpaperLimit: '图库已满（最多 30 项）', launchWallpaperUnreadable: '无法读取这个文件', launchWallpaperFailed: '保存失败',
      launchLayout: '信息位置', launchLayoutTopLeft: '左上', launchLayoutBottomLeft: '左下', launchLayoutTopRight: '右上', launchLayoutBottomRight: '右下',
      launchArrangement: '排列方式', launchArrVertical: '竖排', launchArrCompact: '横排紧凑', launchArrFill: '横排填充',
      launchStyle: '图文风格', launchStyleGlass: '悬浮毛玻璃', launchStyleDock: '半透融合', launchStyleSplit: '图文分割',
      launchHeaderStyle: '问候样式', launchHeaderPoster: '左上无框海报', launchHeaderPosterBottom: '左下无框海报', launchHeaderPosterTopRight: '右上无框海报', launchHeaderPosterBottomRight: '右下无框海报', launchHeaderPill: '左下短胶囊', launchHeaderPillBottomRight: '右下短胶囊', launchHeaderPillTopLeft: '左上短胶囊', launchHeaderPillTopRight: '右上短胶囊', launchHeaderInfoTop: '信息区顶栏',
      launchImageEdge: '边缘样式', launchEdgeCrisp: '锐利微线', launchEdgeFrame: '装裱画框',
      launchPanelWidth: '卡片宽度', launchWidthNarrow: '窄', launchWidthWide: '宽', launchPanelHeight: '卡片高度', launchHeightAuto: '低', launchHeightTall: '高', launchInfoWidth: '信息栏宽度', launchInfoTransparency: '信息框透明度', launchImageSmall: '小', launchImageLarge: '大', launchFocusY: '图片位置', launchFocusTop: '顶部', launchFocusBottom: '底部',
      launchCropTitle: '调整壁纸构图', launchCropHint: '拖拽平移，滚轮或滑块缩放', launchCropZoom: '缩放', launchCropReset: '重置', launchCropCancel: '取消', launchCropSave: '确定',
      launchGreeting: '问候语', launchGreetingHint: '问候语：留空则显示「下午好」等。用 | 分隔多条，每天轮换；可用 {时段} {星期} {日期}。',
      launchShowQuota: '额度', launchShowUsage: '用量', launchShowHeatmap: '活跃度', launchShowModels: '模型占比',
      launchModelsStyle: '占比样式', launchModelsVertical: '竖条连线', launchModelsHorizontal: '横条紧凑',
      bgWallpaperSection: '背景壁纸', bgWallpaperEnabled: '自定义窗口壁纸',
      bgWallpaper: '壁纸图库', bgWallpaperPick: '添加图片 / 动图…', bgWallpaperCrop: '调整构图',
      bgWallpaperPreset: '范围预设', bgWallpaperPresetInner: '仅内框', bgWallpaperPresetOuter: '仅外框', bgWallpaperPresetAll: '全局',
      bgInnerOpacity: '内框透明', bgOuterOpacity: '外框透明', bgBlur: '背景模糊',
      bgWallpaperHint: '支持静态图与 GIF / 动态 WebP / APNG（最大 8 MB）；可独立调节内框与外框透明度（0–100%）。',
      lpFiveHours: '5h', lpWeekly: '本周', lpResetsIn: '{t} 后重置', lpToday: '今日', lpWeek: '本周', lpCache: '缓存', lpWeeks: '近 {n} 周', lpActive: '活跃 {d} 天',
      lpPaceAhead: '比匀速参考多剩 {n}%', lpModels: '模型占比', lpPeriodWeek: '周', lpPeriodMonth: '月', lpPeriodAll: '全部', lpOtherModels: '其他', lpNoUsage: '暂无记录', lpPaceBehind: '比匀速参考少剩 {n}%',
      fontFamily: '字体', themeColor: '主题色', fontSourceHan: '思源黑体 / Noto', fontGoogleSans: 'Google Sans', fontSystem: '系统默认', fontCustom: '自定义', fontPresets: '预设', customFont: '自定义中英文字体', customLatinFont: '英文 / 数字', customCjkFont: '中文', customLatinFontPlaceholder: '留空跟随默认，如 Inter, Google Sans', customCjkFontPlaceholder: '留空默认 Noto Sans SC / 思源黑体',
      otherFeaturesSection: '其他功能', customBubbleColor: '气泡颜色跟随主题色', customBubbleColorHint: '开启后对话气泡与 AI 回复竖线自动使用全局主题色；悬停消息右下角圆点仍可单独调整某一条。', bubbleColorNone: '跟随主题', bubblePreviewUser: '帮我看看这个报错怎么修？', bubblePreviewAgent: '正在排查堆栈信息与相关代码…',
      panelLayout: '面板高度', naturalLayout: '自然高度', matchedLayout: '对齐高度',
      panelAnimation: '面板渐显动画', animNone: '无', animSlow: '慢', animFast: '快', panelShadow: '面板阴影', shadowNone: '无', shadowSubtle: '轻', shadowRich: '深', panelTransparency: '面板透明度', panelBgColor: '面板底色', panelBgLight: '日间', panelBgDark: '夜间', panelBgReset: '恢复默认', hoverModelMenu: '悬停展开模型菜单',
      density: '面板间距', compact: '紧凑', standard: '标准', spacious: '舒展',
      quotaIndicator: '额度图形', cacheIndicator: '缓存图形', cacheIndicatorIcon: '图标', ring: '圆环', bar: '进度条',
      labelCase: '面板大小写', lowercase: '全小写', titlecase: '首字母大写',
      contextLayout: '上下文明细', turnLayout: '本轮统计样式', layoutColumns: '竖线', layoutRows: '横条', contextMarker: '上下文标记', turnMarker: '本轮标记', showContextBreakdown: '上下文明细', markerSquare: '方块', markerDot: '圆点',
      columnLabel: '竖线显示名称', columnValue: '竖线显示数值', columnPercent: '竖线显示百分比', fieldName: '名称', fieldValue: '数值', fieldPercent: '百分比', fieldDragTip: '拖动调整顺序，开关控制这一行显示或隐藏。',
      resetFormat: '重置倒计时', compactTime: '简写', localizedTime: '本地化', localizedTimeSample: '4小时55分',
      resetDay: '{n}天', resetHour: '{n}小时', resetMinute: '{n}分', resetMinuteOnly: '{n}分钟', resetJoin: '',
    },
    'zh-TW': {
      cache: '快取', turn0: '首輪', read: '讀取', think: '思考', write: '寫入',
      used: '已用', fiveHours: '5小時', weekly: '每週', soon: '即將重設', active: '目前',
      settings: '顯示設定', language: "顯示語言",
      cdpTitle: '底欄膠囊未啟用',
      cdpBody: '外掛連不上 Antigravity 的偵錯連接埠，無法在輸入框下方顯示膠囊。新版 Antigravity 預設不開這個連接埠。側欄統計不受影響。',
      cdpHow: '設定方法', cdpScript: '一鍵設定（Windows）：在下載 agy-capsule 的資料夾裡執行', cdpManual: '或手動：在 Antigravity 捷徑的「目標」末尾加上', cdpRestart: '然後完全結束 Antigravity，再重新開啟。',
      cdpRestartTitle: '底欄膠囊本次未載入（無需更新外掛）',
      cdpRestartBodyShortcutOk: '偵測到捷徑參數仍在，無需更新或重裝 agy-capsule。Antigravity 自動更新後自行重啟不會經過捷徑，只需完全結束 Antigravity，再從桌面或開始功能表捷徑重新開啟即可恢復。',
      cdpRestartBodyShortcutMissing: 'Antigravity 更新可能重建了捷徑並清除了偵錯參數（無需更新 agy-capsule）。點擊下方按鈕補回參數後，完全結束 Antigravity 並從捷徑重新開啟即可恢復。',
      cdpRestartBodyGeneric: '先前已啟用過底欄膠囊，無需更新或重裝 agy-capsule。Antigravity 自動更新後自行重啟不會經過捷徑，只需完全結束 Antigravity，再從捷徑或啟動圖示重新開啟即可恢復。',
      cdpRestartHow: '排查與手動設定',
      cdpFixShortcutBtn: '一鍵補回捷徑參數', cdpFixShortcutBusy: '正在補回…',
      cdpFixShortcutDone: '已補回捷徑參數。請完全結束 Antigravity，再從捷徑重新開啟即可恢復。',
      cdpFixShortcutPartial: '找到的捷徑已帶上偵錯參數，但部分資料夾未能檢查。如果問題仍然存在，請手動執行下方腳本重試。',
      cdpFixShortcutAdmin: '部分全域捷徑需要系統管理員權限，請以管理員身分執行下方腳本補回。',
      cdpFixShortcutNotFound: '未找到可修復的捷徑。請參考下方的手動設定說明。',
      cdpFixShortcutError: '捷徑修復腳本執行失敗，請手動執行下方腳本重試。',
      cdpNotifyTitle: 'agy-capsule：無需更新外掛',
      cdpNotifyBodyOk: '本次啟動未經過捷徑（常見於用戶端更新後自動重啟）。完全結束 Antigravity 並從捷徑重新開啟即可恢復底欄膠囊。',
      cdpNotifyBodyMissing: '用戶端更新清除了捷徑偵錯參數（無需更新外掛）。可在側欄 agy-capsule 一鍵補回，再完全結束從捷徑重開。',
      notifyCdpRestart: '更新重啟失效提醒',
      showSideChatCapsules: '側邊聊天膠囊',
      showGitBranch: '底欄 Git 分支',
      gitBranchTip: '顯示每個對話所在的分支。點擊固定面板後，可複製分支名稱或目錄路徑。非 Git 目錄自動隱藏。',
      gitBranch: '分支', gitCommit: '游離 HEAD', gitPath: '目錄', gitLocal: '本機', gitWorktree: 'Worktree',
      gitCopy: '點擊複製', gitCopied: '已複製', gitCopyFailed: '複製失敗',
      showTimeline: '右側對話時間軸',
      showDesktopPet: 'Windows 桌面',
      desktopPetTip: '在桌面顯示可拖曳的桌寵，用於查看會話狀態或開啟新對話。',
      notifyUpdates: '更新提醒', notifyUpdatesHelp: '自動查詢 GitHub 並在側欄提示新版本；關閉後不再於背景檢查。',
      versionForkWarning: '自訂 Fork 提示：更新來源仍指向上游 Lumidarin/agy-capsule。開啟並執行上游一鍵更新會覆蓋本分支的新增功能（步驟級報錯、子 Agent 異常與卡頓提醒）。',
      versionCapsule: '更新膠囊', versionCapsuleHelp: '在輸入框底部顯示更新提醒。關閉「更新提醒」時一起隱藏，重新開啟後恢復原來的選擇；不影響其他膠囊。',
      versionCheck: '檢查更新', versionChecking: '檢查中…', versionUpToDate: '已是最新版本',
      versionAvailable: '發現新版本', versionChanges: '更新內容', versionRelease: '版本說明', versionDismiss: '暫不更新', versionClose: '關閉提示',
      versionUpdate: '更新', versionUpdating: '更新中…', versionUpdated: '更新完成，正在重新載入…',
      versionUpdateFailed: '更新失敗', versionDownloadFailed: '下載失敗', versionUpdateManual: '手動更新', versionRetry: '重試',
      versionUpdateBusy: '已有更新正在進行。', versionUpdateTimeout: '下載逾時。',
      versionUpdateChanged: '最新版本已變更，請重新檢查。', versionUpdateRelease: '無法確認最新版本。',
      versionUpdateDownload: '無法下載 GitHub 封存檔。', versionUpdateRedirect: 'GitHub 傳回了非預期的下載網址。',
      versionUpdateSize: '封存檔超過大小限制。', versionUpdateArchive: '封存檔不完整或未通過驗證。',
      versionUpdateNotInstalled: '目前執行的不是已安裝外掛。', versionUpdateInstall: '無法完成本機更新。',
      versionUpdatePermission: '存取更新檔案遭拒，請檢查外掛資料夾及其上層資料夾的權限。',
      versionUpdateLocked: '更新檔案使用中，請完全結束 Antigravity 後手動更新。',
      versionUpdatePathConflict: '現有檔案或資料夾與更新路徑衝突。',
      versionUpdateRestored: '已還原至原本的版本。',
      versionUpdateRecovery: '未能還原所有檔案，請手動重新安裝外掛。',
      versionCopyDiagnostics: '複製診斷資訊', versionDiagnosticsCopied: '已複製診斷資訊。',
      versionCopyPrompt: '複製 AI 提示詞', versionPromptCopied: '已複製更新提示詞，可貼給 AI。',
      versionUpdatePrompt: '請幫我將 agy-capsule 更新到下方的目標版本。從官方 GitHub 發布頁下載並解壓縮原始碼 ZIP：{release}。如果不用結束 Antigravity，就用 {script} 更新，保留現有設定並確認版本。不要替我結束或重新啟動 Antigravity。回答最後請用「接下來需要你手動做什麼」列出我還要自己點選或執行的操作；沒有的話就寫「無需手動操作」。',
      versionPromptLocked: '這次失敗是因為更新檔案使用中。請先下載並解壓縮新版，不要執行更新指令碼。在我結束之前，把剩下的步驟一次說完：1. 完全結束 Antigravity；2. 在解壓縮目錄執行 {script}（寫出完整路徑，以及要按兩下哪個檔案或執行哪條指令）；3. 重新開啟 Antigravity，確認安裝版本。不要讓我結束後等你繼續。',
      versionDiagnosticsManual: '無法存取剪貼簿，請手動複製選取的文字。',
      versionCheckFailed: '檢查失敗', versionNetwork: '無法連線至 GitHub。', versionTimeout: 'GitHub 回應逾時。',
      versionSidecar: '無法連線至側欄的版本檢查服務。',
      versionRateLimit: 'GitHub 限制了請求頻率，請稍後再試。', versionNoRelease: 'GitHub 未傳回已發佈的版本。',
      versionRateLimitUntil: 'GitHub 暫時限制請求，{time} 後可重試。',
      versionInvalidRelease: 'GitHub 傳回的版本號無效。', versionLocalMissing: '無法讀取已安裝的版本號。', versionHttp: 'GitHub 傳回 HTTP {status}。',
      cdpRestartPreview: '用戶端更新重啟未走捷徑時，彈一次系統提醒',
      sideChatCapsulesTip: '在側邊聊天輸入框的模型按鈕旁也顯示膠囊',
      showTimelineTip: '在對話右側邊緣顯露極簡刻度線：懸停查看首行摘要與時間，點擊快捷跳轉',
      sidebarStats: '統計', sidebarSettings: '設定', sidebarFx: '模型', sidebarNavigation: 'Sidebar 頁面',
      settingsLanguage: '設定語言', modelEffortPicker: '最佳化模型膠囊', nativeModelCapsule: '退回原生模型膠囊', nativeModelCapsuleTip: '退回後本頁所有功能均暫時失效', hideModelTags: '隱藏模型標籤', hideDefaultEffort: '隱藏預設強度', customizeModelList: '自訂模型清單', modelPickerEmpty: '請啟用底欄膠囊並開啟已有對話，以列出該對話可用的模型。', modelPickerUnconfirmed: '尚未確認切換，請查看原生選單。', highlightActiveModel: '突出目前模型', childRequestModel: '最近一次請求使用的模型',
      hideUnavailableQuota: '隱藏不存在的配額',
      showGeminiResets: '顯示 Gemini 重設動態',
      showGeminiResetsSource: '顯示來源連結',
      showGeminiResetsTip: '視窗作用中時自動查詢 gemini-resets.com。點擊固定額度面板後可開啟原文。',
      exportQuotaJson: '匯出配額 JSON 供外部工具使用',
      exportQuotaJsonTip: '啟用時重用既有快取，之後隨正常額度更新匯出至 ~/.gemini/config/agy-capsule/quota-export.json。Antigravity 未啟用時資料可能過期；關閉本功能時請同時關閉外部 HUD 的資料源。',
      showCacheHitInFooter: '快取命中率', cacheHitDecimal: '保留一位小數', cacheMissSuffix: ' ({n} 未命中)', compactionPrefix: '{n} 壓·', avgSpeedLabel: '全對話平均', showAvgTps: '全對話均值', showCompactionCount: '顯示壓縮輪數', showConversationUsage: '全對話累計', avgSpeedTip: '本對話所有已測請求的加權平均生成速度（± 標準差）。', convUsageLabel: '全對話累計', convUsageRequests: '{n} 次', usageUncached: '非快取輸入', usageCacheRead: '快取輸入', usageOutput: '輸出',
      cacheHitRate: '快取命中率',
      showCacheWarnings: '快取過期提醒',
      cacheWarnMin: '變黃時間（分鐘）', cacheColdMin: '變紅時間（分鐘）',
      showContextWarnings: '上下文過載提醒', contextWarnPct: '提醒閾值（%）', contextCriticalPct: '過載閾值（%）', showRequestErrors: '請求失敗提醒',
      showQueueWarnings: '首字等待提醒', queueWarnSec: '等待提醒閾值（秒）',
      showSubagentAlerts: '子 Agent 異常與卡頓提醒', subagentStallMin: '卡頓預警閾值（分鐘）',
      showSubagentAlertsTip: '在父對話的警報膠囊中彙整活躍子 Agent / Swarm Worker 的報錯與長時間無回應卡頓。',
      subagentErrorShort: '子 Agent 異常', subagentErrorHeading: '子 Agent 異常 ({count})',
      subagentErrorDetail: '有 {count} 個活躍子 Agent 出現報錯，可點開對應子對話檢視或處理。',
      subagentStallShort: '子 Agent 卡頓', subagentStallHeading: '子 Agent 可能卡頓 ({count})',
      subagentStallDetail: '有 {count} 個活躍子 Agent 超過 {min} 分鐘沒有產生新步驟。',
      subagentStallRow: '• {name} · 已停滯 {min}m（最後一步：第 {step} 步）',
      subagentStallRowNoStep: '• {name} · 已停滯 {min}m',
      subagentDiagnosticPrefix: '子 Agent 狀態：',
      queueShort: '等待', queueHeading: '首字等待',
      queueDetail: '本輪有 {count} 段等待達到 {sec} 秒。耗時來自請求 TTFT 或本機步驟估算，具體原因未知。',
      queueLiveNow: '目前已等待約 {sec} 秒。',
      queueDiagnostic: '本輪達閾等待：{list}（閾值 {sec}s）',
      highContextTip: '上下文佔用較高，建議壓縮或開啟新對話。',
      overflowContextTip: '最近一次請求已超出上下文上限。',
      requestFailure: '請求失敗', retryAfter: '服務端回報的重試等待：',
      error_quota_exhausted: '額度耗盡', error_rate_limited: '429 限流', error_request_timeout: '請求逾時', error_network_error: '斷連', error_auth_error: '驗證異常', error_service_unavailable: '服務繁忙', error_output_limit: '輸出超限', error_unknown: '未知原因',
      detail_quota_exhausted: '請求回報額度耗盡。可切換其他可用模型，或等待額度重設。',
      detail_rate_limited: '本次模型請求受到頻率限制，請稍後重試。',
      detail_request_timeout: '這次模型請求逾時，本輪仍可能繼續。',
      detail_network_error: '這次模型請求連線失敗，請檢查連線後重試。',
      detail_auth_error: '本次請求未通過驗證或權限檢查，請檢查登入狀態和帳號權限。',
      detail_service_unavailable: '模型服務暫不可用，可稍後重試或切換其他模型。',
      detail_output_limit: '本次生成的思考與回覆合計超出輸出 token 上限，已被系統丟棄，等待自動重試或縮短輸出。',
      detail_unknown: '本次模型請求失敗，但回報的資訊不足以識別已知原因。',
      showSpeed: '生成速度', showRequestMetrics: '最近請求', showUsageCapsule: '顯示該膠囊', showUsageCapsuleTip: '決定輸入框中是否顯示用量膠囊，不影響側欄的常駐顯示。', usageCapsule: '今日用量', showUsageActivity: '依日期統計', showModelUsage: '依模型統計', showQuotaHistory: '方案額度歷史', showQuotaHistoryTip: '在活躍使用時於本機記錄官方訂閱方案額度變化，並在統計頁顯示 5 小時 / 每週長條圖。不計入第三方 API 與按量計費。關閉後停止採集與計算，但保留已儲存的歷史檔案。', usageTooltipDelay: '懸浮提示延遲', usageTooltipDelayTip: '開啟後滑鼠懸停在用量圖表上需等待 1 秒才彈出提示卡片；預設關閉（立即顯示）。',
      speedAnimation: '動效',
      saveFailed: '儲存失敗，請重試。',
      panelAuthFailed: '此面板未獲授權，無法顯示統計。請關閉側欄，再從 Antigravity 中重新開啟 agy-capsule。（S1）',
      healthCode: '代碼', healthSidebarTitle: '側欄統計無法使用', healthStatsTitle: '請留意側欄統計', healthFooterTitle: '底欄膠囊已暫停',
      healthS2: '外掛程式沒有回應，下方的資料可能已過時。請關閉側欄後重新開啟；若仍無效，請完全結束並重新啟動 Antigravity。',
      healthS3: '找不到對話資料夾，側欄暫時無法統計。Antigravity 可能更改了儲存位置。請先將 agy-capsule 更新至最新版；若已是最新版仍出現，請讓 AI 助理到 GitHub 的 Lumidarin/agy-capsule 提交 issue，並附上代碼 S3。',
      healthS4: '讀取對話資料失敗，側欄統計可能不準確。通常完全結束並重新啟動 Antigravity 即可恢復。',
      healthS5: 'agy-capsule 側欄未能啟動：Antigravity 沒有提供授權資訊。請將 Antigravity 和 agy-capsule 都更新至最新版；若仍無效，請讓 AI 助理到 GitHub 的 Lumidarin/agy-capsule 提交 issue，並附上代碼 S5。',
      healthF2: '無法確認這是 Antigravity 自己的視窗，因此沒有載入底欄膠囊。Antigravity 可能變更了內部格式。請先將 agy-capsule 更新至最新版；若已是最新版仍出現，請讓 AI 助理到 GitHub 的 Lumidarin/agy-capsule 提交 issue，並附上代碼 F2。側欄統計不受影響。',
      healthF3: '如果你在對話頁面卻看不到底欄膠囊，可能是 Antigravity 的介面改版了。請先將 agy-capsule 更新至最新版；若已是最新版仍出現，請讓 AI 助理到 GitHub 的 Lumidarin/agy-capsule 提交 issue，並附上代碼 F3。側欄統計不受影響。',
      healthF4: '底欄膠囊載入失敗。請完全結束並重新啟動 Antigravity；若仍無效，請讓 AI 助理到 GitHub 的 Lumidarin/agy-capsule 提交 issue，並附上代碼 F4。側欄統計不受影響。',
      newChat: '新對話', cached: '快取',
      cachedInput: '快取輸入', lastActivity: '最近記錄距今', cacheWarning: '接近 {m} 分鐘提醒閾值', cacheCold: '已達 {m} 分鐘閾值，快取可能已冷卻',
      context: '上下文明細', quota: '模型配額',
      contextUsed: '已用', contextLimit: '上限', contextRemaining: '剩餘', uncachedInput: '非快取輸入', ofLimit: '佔上限 {pct}', resetAt: '重設時間', resetUnknown: '未提供重設時間',
      contextScope: '最近一次請求的輸入上下文（不含剛產生的輸出）。',
      contextCompactionEstimate: 'Antigravity 提供的壓縮後估算；下一次請求回傳實測值後會取代它。',
      turn0Tip: '目前週期起始輸入基線，包含系統提示詞與初始歷史。',
      readTip: '對話中新增的輸入內容，包括使用者訊息、讀取的檔案與工具回傳結果。',
      writeTip: '留在目前上下文中的累計回覆與工具呼叫（不含最近一次生成）。',
      thinkTip: '留在目前上下文中的累計思考輸出（不含最近一次生成）。',
      output: "總輸出", reply: '回覆/呼叫', thinking: '思考',
      totalTime: "請求耗時", streamTime: '串流耗時',
      speedTip: "生成速度 = 總輸出 ÷ 單次請求總耗時（首字等待 + 串流輸出）。",
      outputTip: "最近一次請求輸出",
      ttftTip: "首字等待耗時 – 單次請求總耗時（已包含首字等待）。",
      totalTimeTip: "請求總耗時（首字等待 + 串流輸出，不含工具執行）。",
      appearanceSection: '全域外觀', featuresSection: '功能', sessionCapsuleSection: '會話', quotaCapsuleSection: '額度', alertCapsuleSection: '提醒', chatWindowSection: '聊天視窗', usageSection: '用量',
      surfaceCapsule: '膠囊', surfaceSidebar: '側欄', surfaceCapsuleTip: '在輸入框底部顯示膠囊', surfaceSidebarTip: '在側邊欄中顯示',
      sidebarEmptyTitle: '目前未開啟任何側邊欄模組', sidebarEmptyAction: '前往設定',
      fxSliderSection: '思考強度滑條', fxOrchestratorSection: 'Orchestrator 膠囊', fxPreviewSection: '即時預覽',
      effortMotion: '動畫速度', motionFast: '快速', motionFull: '慢速',
      effortTicks: '刻度點', ticksHighlight: '亮白顯示', ticksDim: '全部同色', ticksHidden: '隱藏',
      showModelDots: '模型圓點',
      effortTheme: '樣式', themeAuto: '跟隨模型', themeGemini: 'Gemini', themeClaude: 'Claude', themeCodex: 'Codex',
      geminiTheme: 'Gemini', geminiPhysical: '物理本徵', geminiRibbon: '絲滑光帶', geminiNebula: '星雲粒子',
      claudeTheme: 'Claude', claudeMatrix: '像素矩陣', claudeBars: '詩行織紋', claudeSpark: '星芒散落',
      codexTheme: 'Codex', codexNebula: '星雲充能', codexBeam: '流光邊界', codexOrb: '液態流珠',
      orchestratorMode: '模式', orchModeFollow: '跟隨主題', orchModeDock: '指揮艙', orchModeCustom3d: '指定樣式',
      orchestrator3dStyle: '指定樣式', orch3dChamber: '磁約束腔', orch3dHelix: '螺旋星流', orch3dOrbital: '雙核星軌', orch3dMatrix: '曲面點陣', orch3dLouver: '動態光柵', orch3dSpark: '✦ 星花軌',
      orchestratorIcon: '圖示', orchIconPrism: '稜鏡', orchIconGravity: '引力', orchIconSemicircle: '扇形', orchIconNone: '無',
      showEffortBar: '思考強度滑條和Orchestrator膠囊', effortLevel: '思考強度', effortBarCredit: '滑條基礎引擎與 Codex / Claude 經典樣式改編自 ', effortBarCreditSuffix: '（MIT），其餘主題與動效為原創擴充。',
      effortBarOptions: {
        title: '思考強度滑條',
        tabs: ['滑條', 'Orchestrator'],
        motion: ['動畫速度', '快速', '慢速'],
        ticks: ['已到達檔位的刻度點', '亮白顯示', '全部同色', '隱藏'],
        theme: ['樣式', '跟隨模型', 'Gemini', 'Claude', 'Codex'],
        geminiTheme: ['Gemini 主題', '物理本徵', '絲滑光帶', '星雲粒子'],
        claudeTheme: ['Claude 主題', '像素矩陣', '詩行織紋', '星芒散落'],
        codexTheme: ['Codex 主題', '星雲充能', '流光邊界', '液態流珠'],
        orchestratorMode: ['動效模式', '跟隨主題', '指揮艙', '指定樣式'],
        orchestrator3dStyle: ['指定樣式', '磁約束腔', '螺旋星流', '雙核星軌', '曲面點陣', '動態光柵', '✦ 星花軌', '星雲充能', '流光邊界', '液態流珠'],
        orchestratorIcon: ['Orchestrator 圖示', '稜鏡分流', '引力核心', '扇形聲部', '無圖示'],
      },
      languageScopeNote: '只影響 agy-capsule 自己的介面，不會翻譯 Antigravity 本身。',
      speedPairTip: '底欄速度：本輪最近一次已完成請求的速度（未完成顯示 —）。動效：執行中圓點呼吸，結束後保色 15 秒再變灰（≥25 綠、10–25 黃、<10 紅）。',
      requestSectionTip: '於面板展示最近一次請求的 TTFT–總耗時與生成速度，與底欄膠囊獨立。',
      turnSectionTip: '從最近一條使用者訊息到結束，依整輪累計請求數、耗時、寫入與思考。',
      usageSectionTip: '僅在開啟且開啟統計頁時讀取目前產品目錄的本機對話檔案，結果不落碟、不上傳。合計包含快取讀取（與額度消耗無直接換算），不含已刪除對話，不等於帳單。',
      inputPetSection: '桌寵【實驗性，後續補入AI娘】', inputPet: '輸入框右上角', inputPetTip: '一隻像素小貓站在輸入框右上角，跟著對話變化：閒置、工作中、完成、出錯，閒置 10 分鐘後睡著。點它會跳一下。', inputPetKind: '形象', inputPetKindSprite: '像素貓', inputPetKindCustom: '我的圖片', inputPetSize: '大小', inputPetCustomHint: '每個狀態一張圖，沒設的狀態用「閒置」的圖。GIF、APNG、WebP 動圖會直接播放。',
      sshSection: 'SSH 遠端', sshBridgeEnabled: '自動 SSH 除錯埠轉發', sshBridgeTip: '在本機背景自動透過 SSH 反向轉發本機除錯埠，讓遠端 Linux 上的外掛直接顯示底欄膠囊。目標主機留空時自動偵測 Antigravity 的 SSH 連線。', sshBridgeTargets: 'SSH 目標主機（可選）', sshBridgeTargetsHint: '留空自動偵測，或填 ~/.ssh/config 別名（逗號分隔）', sshBridgeRestart: '重啟轉發', sshBridgeRestarting: '正在重啟...', sshBridgeStatusRemote: '目前為遠端主機（由本機 Antigravity 託管轉發）', sshBridgeStatusDisabled: '已關閉', sshBridgeStatusWaitingCdp: '等待本機 --remote-debugging-port', sshBridgeStatusIdle: '未偵測到活躍的 Antigravity SSH 連線', sshBridgeStatusRunning: '轉發中', sshBridgeStatusReconnecting: '重連中',
      petState_idle: '閒置', petState_running: '工作中', petState_done: '完成', petState_failed: '出錯', petState_sleeping: '睡著',
      pet_idle: '在這兒陪你', pet_running: '正在努力…', pet_done: '完成啦！', pet_failed: '出錯了…', pet_sleeping: '睡著了 zzz',
      launchSection: '啟動面板', launchPanel: '新對話頁顯示啟動面板', launchPanelTip: '在新對話頁輸入框上方顯示一張卡片：問候、額度、用量和活躍度。用量與活躍度讀取的本機對話檔案與「用量統計」相同，只在面板開啟時讀取。',
      launchWallpaper: '桌布圖庫', launchWallpaperPick: '新增圖片 / HTML…', launchWallpaperCrop: '調整構圖', launchWallpaperNone: '無', launchWallpaperRemove: '移除', launchWallpaperLimit: '圖庫已滿（最多 30 項）', launchWallpaperUnreadable: '無法讀取這個檔案', launchWallpaperFailed: '儲存失敗',
      launchLayout: '資訊位置', launchLayoutTopLeft: '左上', launchLayoutBottomLeft: '左下', launchLayoutTopRight: '右上', launchLayoutBottomRight: '右下',
      launchArrangement: '排列方式', launchArrVertical: '豎排', launchArrCompact: '橫排緊湊', launchArrFill: '橫排填滿',
      launchStyle: '圖文風格', launchStyleGlass: '懸浮毛玻璃', launchStyleDock: '半透融合', launchStyleSplit: '圖文分割',
      launchHeaderStyle: '問候樣式', launchHeaderPoster: '左上無框海報', launchHeaderPosterBottom: '左下無框海報', launchHeaderPosterTopRight: '右上無框海報', launchHeaderPosterBottomRight: '右下無框海報', launchHeaderPill: '左下短膠囊', launchHeaderPillBottomRight: '右下短膠囊', launchHeaderPillTopLeft: '左上短膠囊', launchHeaderPillTopRight: '右上短膠囊', launchHeaderInfoTop: '資訊區頂欄',
      launchImageEdge: '邊緣樣式', launchEdgeCrisp: '銳利微線', launchEdgeFrame: '裝裱畫框',
      launchPanelWidth: '卡片寬度', launchWidthNarrow: '窄', launchWidthWide: '寬', launchPanelHeight: '卡片高度', launchHeightAuto: '低', launchHeightTall: '高', launchInfoWidth: '資訊欄寬度', launchInfoTransparency: '資訊框透明度', launchImageSmall: '小', launchImageLarge: '大', launchFocusY: '圖片位置', launchFocusTop: '頂部', launchFocusBottom: '底部',
      launchCropTitle: '調整桌布構圖', launchCropHint: '拖曳平移，滾輪或滑桿縮放', launchCropZoom: '縮放', launchCropReset: '重設', launchCropCancel: '取消', launchCropSave: '確定',
      launchGreeting: '問候語', launchGreetingHint: '問候語：留空則顯示「下午好」等。用 | 分隔多條，每天輪換；可用 {時段} {星期} {日期}。',
      launchShowQuota: '額度', launchShowUsage: '用量', launchShowHeatmap: '活躍度', launchShowModels: '模型佔比',
      launchModelsStyle: '佔比樣式', launchModelsVertical: '豎條連線', launchModelsHorizontal: '橫條緊湊',
      bgWallpaperSection: '背景桌布', bgWallpaperEnabled: '自訂視窗桌布',
      bgWallpaper: '桌布圖庫', bgWallpaperPick: '新增圖片 / 動圖…', bgWallpaperCrop: '調整構圖',
      bgWallpaperPreset: '範圍預設', bgWallpaperPresetInner: '僅內框', bgWallpaperPresetOuter: '僅外框', bgWallpaperPresetAll: '全域',
      bgInnerOpacity: '內框透明', bgOuterOpacity: '外框透明', bgBlur: '背景模糊',
      bgWallpaperHint: '支援靜態圖與 GIF / 動態 WebP / APNG（最大 8 MB）；可獨立調整內框與外框透明度（0–100%）。',
      lpFiveHours: '5h', lpWeekly: '本週', lpResetsIn: '{t} 後重設', lpToday: '今日', lpWeek: '本週', lpCache: '快取', lpWeeks: '近 {n} 週', lpActive: '活躍 {d} 天',
      lpPaceAhead: '比勻速參考多剩 {n}%', lpModels: '模型佔比', lpPeriodWeek: '週', lpPeriodMonth: '月', lpPeriodAll: '全部', lpOtherModels: '其他', lpNoUsage: '暫無紀錄', lpPaceBehind: '比勻速參考少剩 {n}%',
      fontFamily: '字體', themeColor: '主題色', fontSourceHan: '思源黑體 / Noto', fontGoogleSans: 'Google Sans', fontSystem: '系統預設', fontCustom: '自訂', fontPresets: '預設', customFont: '自訂中英文字體', customLatinFont: '英文 / 數字', customCjkFont: '中文', customLatinFontPlaceholder: '留空跟隨預設，如 Inter, Google Sans', customCjkFontPlaceholder: '留空預設 Noto Sans SC / 思源黑體',
      otherFeaturesSection: '其他功能', customBubbleColor: '氣泡顏色跟隨主題色', customBubbleColorHint: '開啟後對話氣泡與 AI 回覆豎線自動使用全域主題色；懸停訊息右下角圓點仍可單獨調整某一條。', bubbleColorNone: '跟隨主題', bubblePreviewUser: '幫我看看這個報錯怎麼修？', bubblePreviewAgent: '正在排查堆疊資訊與相關程式碼…',
      panelLayout: '面板高度', naturalLayout: '自然高度', matchedLayout: '對齊高度',
      panelAnimation: '面板漸顯動畫', animNone: '無', animSlow: '慢', animFast: '快', panelShadow: '面板陰影', shadowNone: '無', shadowSubtle: '輕', shadowRich: '深', panelTransparency: '面板透明度', panelBgColor: '面板底色', panelBgLight: '日間', panelBgDark: '夜間', panelBgReset: '恢復預設', hoverModelMenu: '懸停展開模型選單',
      density: '面板間距', compact: '緊湊', standard: '標準', spacious: '舒展',
      quotaIndicator: '額度圖形', cacheIndicator: '快取圖形', cacheIndicatorIcon: '圖示', ring: '圓環', bar: '進度條',
      labelCase: '面板大小寫', lowercase: '全小寫', titlecase: '首字母大寫',
      contextLayout: '上下文明細', turnLayout: '本輪統計樣式', layoutColumns: '豎線', layoutRows: '橫條', contextMarker: '上下文標記', turnMarker: '本輪標記', showContextBreakdown: '上下文明細', markerSquare: '方塊', markerDot: '圓點',
      columnLabel: '豎線顯示名稱', columnValue: '豎線顯示數值', columnPercent: '豎線顯示百分比', fieldName: '名稱', fieldValue: '數值', fieldPercent: '百分比', fieldDragTip: '拖動調整順序，開關控制這一行顯示或隱藏。',
      resetFormat: '重設倒數', compactTime: '簡寫', localizedTime: '在地化', localizedTimeSample: '4小時55分',
      resetDay: '{n}天', resetHour: '{n}小時', resetMinute: '{n}分', resetMinuteOnly: '{n}分鐘', resetJoin: '',
    },
  };
  function locale(prefs = {}, candidates = []) {
    if (dictionaries[prefs.language]) return prefs.language;
    for (const raw of candidates) {
      const value = String(raw || '').toLowerCase().replace(/_/g, '-');
      if (!value) continue;
      if (value.startsWith('zh')) return /hant|tw|hk|mo/.test(value) ? 'zh-TW' : 'zh-CN';
      if (value.startsWith('en')) return 'en';
    }
    return 'en';
  }
  function systemLocale(prefs) {
    return locale(prefs, [navigator.language, ...(navigator.languages || [])]);
  }
  function formatTokens(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
    const n = Math.max(0, Number(value));
    if (n < 1000) return String(Math.round(n));
    const k = Math.round(n / 100) / 10;
    if (k < 100) return k.toFixed(1) + 'K';
    const kInt = Math.round(n / 1000);
    if (kInt < 1000) return kInt + 'K';
    const m = Math.round(n / 100000) / 10;
    return m >= 100 ? Math.round(n / 1000000) + 'M' : m.toFixed(1) + 'M';
  }
  const { dictionaries: turnDictionaries, ...turnMethods } = turnFactory(formatTokens);
  for (const language of Object.keys(dictionaries)) Object.assign(dictionaries[language], turnDictionaries[language]);
  function cacheThresholds(prefs = {}) {
    const rawWarn = Number(prefs?.cacheWarnMin);
    const rawCold = Number(prefs?.cacheColdMin);
    let warnMin = Number.isInteger(rawWarn) && rawWarn >= 1 && rawWarn <= 998 ? rawWarn : 3;
    let coldMin = Number.isInteger(rawCold) && rawCold >= 2 && rawCold <= 999 ? rawCold : 4;
    if (coldMin <= warnMin) coldMin = Math.min(999, warnMin + 1);
    return { warnMin, coldMin, warnSec: warnMin * 60, coldSec: coldMin * 60 };
  }
  function contextThresholds(prefs = {}) {
    const rawWarn = Number(prefs?.contextWarnPct);
    const rawCrit = Number(prefs?.contextCriticalPct);
    let warnPct = Number.isInteger(rawWarn) && rawWarn >= 1 && rawWarn <= 98 ? rawWarn : 75;
    let criticalPct = Number.isInteger(rawCrit) && rawCrit >= 2 && rawCrit <= 99 ? rawCrit : 90;
    if (criticalPct <= warnPct) criticalPct = Math.min(99, warnPct + 1);
    return { warnPct, criticalPct };
  }
  function makeCacheRingSvg(progress, color, size = 14) {
    const clamped = Math.max(0, Math.min(1, Number(progress || 0)));
    const r = 6.5;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - clamped);
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 18 18" style="transform: rotate(-90deg); flex-shrink: 0;">' +
      '<circle cx="9" cy="9" r="' + r + '" fill="none" stroke="rgba(142,142,147,0.28)" stroke-width="2.4"/>' +
      (clamped > 0
        ? '<circle cx="9" cy="9" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linecap="round" ' +
          'stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"/>'
        : '') +
      '</svg>'
    );
  }
  function cacheTooltip(data = {}, t = dictionaries.en, nowMs = Date.now(), prefs = {}) {
    const context = Number(data.contextTokens) || 0;
    if (context <= 0) return `0 / 0 ${t.cached} · ${t.newChat}`;
    const timestamp = Number(data.lastStepEpochMs);
    const seconds = Number.isFinite(timestamp) && timestamp > 0 ? Math.max(0, Math.floor((nowMs - timestamp) / 1000)) : null;
    const minutes = seconds === null ? null : Math.floor(seconds / 60);
    const age = minutes === null ? '—' : minutes < 1 ? '<1m' : minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ''}`;
    const { warnSec, coldSec, coldMin } = cacheThresholds(prefs);
    const warn = prefs?.showCacheWarnings !== false && seconds !== null;
    const state = !warn ? '' : seconds >= coldSec ? t.cacheCold.replace('{m}', String(coldMin)) : seconds >= warnSec ? t.cacheWarning.replace('{m}', String(coldMin)) : '';
    return `${t.cachedInput}: ${formatTokens(data.cachedIn ?? 0)} / ${formatTokens(context)} tokens · ${t.lastActivity}: ${age}${state ? ' · ' + state : ''}`;
  }
  function cacheView(data = {}, prefs = {}, nowMs = Date.now(), labels = null) {
    const ctx = data.contextTokens || 0;
    const cached = data.cachedIn || 0;
    const hitPct = ctx > 0 ? ((cached / ctx) * 100).toFixed(prefs?.cacheHitDecimal === true ? 1 : 0) : '0';
    const missCount = Number(data.cacheMissCount) || 0;
    const dict = labels || dictionaries[locale(prefs)] || dictionaries.en;
    const missSuffix = missCount > 0 ? String(dict.cacheMissSuffix || ' ({n} miss)').replace('{n}', String(missCount)) : '';
    const hitText = hitPct + '%' + missSuffix;
    const warn = prefs?.showCacheWarnings !== false;
    const { warnSec, coldSec } = cacheThresholds(prefs);
    const indicator = ['ring', 'bar'].includes(prefs?.cacheIndicator) ? prefs.cacheIndicator : 'icon';
    const ts = Number(data.lastStepEpochMs);
    const hasAge = ctx > 0 && Number.isFinite(ts) && ts > 0;
    const elapsedSec = warn && hasAge ? Math.max(0, (nowMs - ts) / 1000) : 0;
    const idleSec = Math.floor(elapsedSec);
    const progress = warn && hasAge && coldSec > 0 ? Math.min(1, elapsedSec / coldSec) : 0;
    const progressPct = progress >= 1 ? '100%' : (progress * 100).toFixed(1) + '%';
    if (idleSec >= coldSec) {
      const progressColor = '#e06c75';
      const iconSvg = indicator === 'bar' ? ''
        : indicator === 'ring' ? makeCacheRingSvg(1, progressColor)
        : '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#e06c75" stroke-width="2" stroke-linecap="round"><line x1="2.2" y1="2.2" x2="9.8" y2="9.8"/><line x1="9.8" y1="2.2" x2="2.2" y2="9.8"/></svg>';
      return {
        status: 'cold', indicator, progress: 1, progressPct: '100%', progressColor,
        iconSvg,
        valColor: '', valDeco: 'line-through', valOp: '0.5', text: hitText, countdown: '',
        ctxIconColor: 'rgba(208, 122, 128, 0.88)',
      };
    }
    if (idleSec >= warnSec) {
      const progressColor = '#d4940a';
      const remMin = Math.max(1, Math.ceil((coldSec - idleSec) / 60));
      const iconSvg = indicator === 'bar' ? ''
        : indicator === 'ring' ? makeCacheRingSvg(progress, progressColor)
        : '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#d4940a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="4.8"/><polyline points="6 3.5 6 6 7.8 7.2"/></svg>';
      return {
        status: 'warning', indicator, progress, progressPct, progressColor,
        iconSvg,
        valColor: '#d4940a', valDeco: 'none', valOp: '1', text: hitText, countdown: '~' + remMin + 'm',
        ctxIconColor: 'rgba(206, 168, 92, 0.88)',
      };
    }
    const progressColor = '#4ea84e';
    const iconSvg = indicator === 'bar' ? ''
      : indicator === 'ring' ? makeCacheRingSvg(progress, progressColor)
      : '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 6.5 4.8 9.2 10 3"/></svg>';
    return {
      status: 'fresh', indicator, progress, progressPct, progressColor,
      iconSvg,
      valColor: '', valDeco: 'none', valOp: '1', text: hitText, countdown: '',
      ctxIconColor: '',
    };
  }
  function contextBreakdown(data = {}) {
    const estimate = data.contextEstimate;
    const estimated = Boolean(estimate);
    const maxCtx = estimate?.limit ?? (data.maxContextTokens || 0);
    const ctx = estimate?.tokens ?? (data.contextTokens || 0);
    const cached = estimated ? 0 : data.cachedIn || 0;
    const out = estimated ? 0 : data.totalOutputTokens || 0;
    const think = estimated ? 0 : data.totalThinkingTokens || 0;
    const turn0 = estimated ? 0 : data.turn0Tokens || 0;
    const read = estimated ? 0 : Math.max(0, ctx - turn0 - out - think);
    const hasMax = maxCtx > 0;
    const usedPctNum = hasMax ? Math.round((ctx / maxCtx) * 100) : 0;
    const usedPctExact = hasMax ? Math.min(100, (ctx / maxCtx) * 100) : 0;
    const compSum = read + out + think + turn0;
    const scale = compSum > 0 ? usedPctExact / compSum : 0;
    const pctStr = (val) => (hasMax ? Math.round((val / maxCtx) * 100) + '%' : (ctx === 0 ? '0%' : '--%'));
    const usedPct = hasMax ? usedPctNum + '%' : (ctx === 0 ? '0%' : '--%');
    return {
      ctx, maxCtx, cached, turn0, read, think, out, estimated,
      usedPct,
      usedFrac: formatTokens(ctx) + ' / ' + (hasMax ? formatTokens(maxCtx) : '--'),
      segEstimateW: (estimated ? usedPctExact : 0).toFixed(2) + '%',
      segTurn0W: (turn0 * scale).toFixed(2) + '%',
      segReadW: (read * scale).toFixed(2) + '%',
      segThinkW: (think * scale).toFixed(2) + '%',
      segOutW: (out * scale).toFixed(2) + '%',
      turn0Pct: pctStr(turn0),
      readPct: pctStr(read),
      thinkPct: pctStr(think),
      outPct: pctStr(out),
      turn0K: formatTokens(turn0),
      readK: formatTokens(read),
      thinkK: formatTokens(think),
      outK: formatTokens(out),
    };
  }
  function contextTooltips(data = {}, t = dictionaries.en) {
    const { ctx: context, maxCtx: limit, cached, turn0, read, think, out: write, estimated } = contextBreakdown(data);
    if (estimated) return { overview: `${t.contextCompactionEstimate}\n${t.contextUsed} ${formatTokens(context)} / ${t.contextLimit} ${formatTokens(limit)}` };
    const row = (key, value) => `${t[key]}: ${formatTokens(value)} tokens${limit > 0 ? ` · ${t.ofLimit.replace('{pct}', Math.round(value / limit * 100) + '%')}` : ''}\n${t[key + 'Tip']}`;
    return {
      overview: `${t.contextScope}\n${t.contextUsed} ${formatTokens(context)} / ${t.contextLimit} ${limit > 0 ? formatTokens(limit) : '—'} · ${t.contextRemaining} ${limit > 0 ? formatTokens(Math.max(0, limit - context)) : '—'}\n${t.cachedInput} ${formatTokens(cached)} · ${t.uncachedInput} ${formatTokens(data.uncachedIn ?? Math.max(0, context - cached))}`,
      turn0: row('turn0', turn0), read: row('read', read), write: row('write', write), think: row('think', think),
    };
  }
  function renderContextTooltips(root, data, t) {
    const tips = contextTooltips(data, t);
    for (const node of root.querySelectorAll('[data-context-tip]')) node.title = tips[node.dataset.contextTip] || '';
  }
  function quotaTooltip(data, t = dictionaries.en) {
    const date = data.resetTime ? new Date(data.resetTime) : null;
    const pad = n => String(n).padStart(2, '0');
    return date && Number.isFinite(date.getTime())
      ? `${t.resetAt} ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`
      : t.resetUnknown;
  }
  function applyQuotaTooltips(root, t) {
    for (const row of root.querySelectorAll('[data-quota-tooltip]')) row.title = quotaTooltip(JSON.parse(row.dataset.quotaTooltip), t);
  }
  function quotaColor(frac) {
    const clamped = Math.max(0, Math.min(1, Number(frac || 0)));
    const pctLeft = Math.round(clamped * 100);
    return pctLeft <= 10 ? '#ef4444' : pctLeft <= 25 ? '#f59e0b' : '#4ea84e';
  }
  function makeRingSvg(frac, size = 16) {
    const clamped = Math.max(0, Math.min(1, Number(frac || 0)));
    const r = 6.5;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - clamped);
    const color = quotaColor(clamped);
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 18 18" style="transform: rotate(-90deg); flex-shrink: 0;">' +
      '<circle cx="9" cy="9" r="' + r + '" fill="none" stroke="rgba(142,142,147,0.28)" stroke-width="2.2"/>' +
      '<circle cx="9" cy="9" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round" ' +
      'stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"/>' +
      '</svg>'
    );
  }
  function formatGroupTitle(raw) {
    const s = String(raw || '').trim();
    if (s === 'Gemini Models') return 'Gemini';
    if (s.toLowerCase().startsWith('claude')) return 'Claude';
    return s;
  }
  function formatBucketLabel(bucket = {}, t = dictionaries.en) {
    if (bucket.window === 'weekly') return t.weekly;
    if (bucket.window === '5h') return t.fiveHours;
    return String(bucket.displayName || bucket.window || '')
      .replace(/\s*limit\b/gi, '')
      .replace(/\b5h(?:ours)?\b/gi, '5 Hours')
      .trim();
  }
  function activeGroupColor(group = {}) {
    // Weekly exhaustion overrides 5h; zero is not a missing window.
    const knownBuckets = (group.buckets || []).filter(b => Number.isFinite(b.remainingFraction));
    const weeklyBucket = knownBuckets.find(b => b.window === 'weekly');
    const activeBucket = knownBuckets.find(b => b.window === '5h') || weeklyBucket;
    const activeFraction = weeklyBucket && Math.round(weeklyBucket.remainingFraction * 100) <= 0 ? 0 : activeBucket?.remainingFraction;
    return activeBucket ? quotaColor(activeFraction) : 'var(--muted-foreground, #8e8e93)';
  }
  function quotaStaleNote(at, prefs = {}, paused = false) {
    const lang = prefs?.language || 'en';
    const hasAt = Number.isFinite(at) && at > 0;
    const timePart = hasAt
      ? (lang.startsWith('zh') ? '上次更新 ' : 'Last updated ') + new Date(at).toLocaleTimeString(lang, { hour12: false })
      : '';
    if (paused) {
      const pausedText = lang === 'zh-TW' ? '已暫停 · 點擊重試'
        : lang.startsWith('zh') ? '已暂停 · 点击重试'
        : 'Paused · click to retry';
      return timePart ? pausedText + ' · ' + timePart : pausedText;
    }
    return timePart;
  }
  function quotaView(groups = [], prefs = {}, t = dictionaries.en, now = Date.now()) {
    if (!Array.isArray(groups) || groups.length === 0) return [];
    const windowOrder = { '5h': 0, weekly: 1 };
    return groups.map(g => {
      const rawName = String(g.displayName || '').trim().toLowerCase();
      const title = formatGroupTitle(g.displayName);
      const descMatch = String(g.description || '').match(/models within this group:\s*([^\n.]+)/i);
      const modelsInGroup = descMatch ? descMatch[1].toLowerCase() : '';
      let q5h = '--%';
      let qWk = '--%';
      const sorted = [...(g.buckets || [])].sort(
        (a, b) => (windowOrder[a.window] ?? 2) - (windowOrder[b.window] ?? 2)
      );
      const buckets = sorted.map(b => {
        const label = formatBucketLabel(b, t);
        const labelKey = b.window === 'weekly' ? 'weekly' : b.window === '5h' ? 'fiveHours' : '';
        const resetShort = formatReset(b.resetTime, prefs, now);
        const pctLeft = Math.round((b.remainingFraction || 0) * 100);
        if (b.window === '5h') q5h = pctLeft + '%';
        if (b.window === 'weekly') qWk = pctLeft + '%';
        return {
          window: b.window,
          remainingFraction: b.remainingFraction,
          label,
          labelKey,
          resetShort,
          pctLeft,
          barWidth: Math.max(0, Math.min(100, pctLeft)),
          color: quotaColor(pctLeft / 100),
          tooltip: { pool: title, window: b.window, displayName: b.displayName, remainingFraction: b.remainingFraction, resetTime: b.resetTime },
        };
      });
      return { title, rawName, modelsInGroup, activeColor: activeGroupColor(g), q5h, qWk, buckets };
    });
  }
  function alertView(data = {}, prefs = {}, t = dictionaries.en, nowMs = Date.now(), running = false) {
    const visibleKinds = ['quota_exhausted', 'rate_limited', 'request_timeout', 'network_error', 'auth_error', 'service_unavailable', 'output_limit', 'unknown'];
    const kind = data.requestError?.kind || 'none';
    const limit = data.contextEstimate?.limit ?? data.maxContextTokens;
    const tokens = data.contextEstimate?.tokens ?? data.contextTokens;
    const ratio = limit > 0 ? (tokens || 0) / limit : 0;
    const overflow = kind === 'context_overflow' && !data.contextEstimate;
    const { warnPct, criticalPct } = contextThresholds(prefs);
    const contextTone = prefs.showContextWarnings === false ? '' : overflow || ratio >= criticalPct / 100 ? 'error' : ratio >= warnPct / 100 ? 'warning' : '';
    const contextTip = !contextTone ? '' : overflow ? t.overflowContextTip : t.highContextTip;
    const subagentEnabled = prefs.showSubagentAlerts !== false;
    const rawStallMin = Number(prefs.subagentStallMin);
    const stallThresholdMin = Number.isInteger(rawStallMin) && rawStallMin >= 1 && rawStallMin <= 120 ? rawStallMin : 5;
    const subErrors = subagentEnabled && Array.isArray(data.subagentAlerts?.errors)
      ? data.subagentAlerts.errors.filter(item => item && visibleKinds.includes(item.kind))
      : [];
    const subStalled = subagentEnabled && Array.isArray(data.subagentAlerts?.running)
      ? data.subagentAlerts.running
        .filter(item => item && Number.isFinite(item.lastActivityMs) && item.lastActivityMs > 0)
        .map(item => ({ ...item, stalledMin: Math.floor(Math.max(0, nowMs - item.lastActivityMs) / 60_000) }))
        .filter(item => item.stalledMin >= stallThresholdMin)
        .sort((a, b) => b.stalledMin - a.stalledMin)
      : [];
    const formatSubErrorLines = list => list.map(item => {
      const kindLabel = t['error_' + item.kind] || t.error_unknown;
      const head = `• ${item.name} · ${kindLabel}`;
      const diag = String(item.diagnostic || '').trim();
      return diag ? `${head}\n  ${diag}` : head;
    });
    const formatSubStallLines = list => list.map(item => (
      Number.isInteger(item.lastStepIdx)
        ? t.subagentStallRow.replace('{name}', item.name).replace('{min}', String(item.stalledMin)).replace('{step}', String(item.lastStepIdx))
        : t.subagentStallRowNoStep.replace('{name}', item.name).replace('{min}', String(item.stalledMin))
    ));
    const subSummaryLines = [...formatSubErrorLines(subErrors), ...formatSubStallLines(subStalled)];
    const errorVisible = prefs.showRequestErrors !== false && visibleKinds.includes(kind);
    if (errorVisible) {
      const label = t['error_' + kind];
      const wait = data.requestError?.retryAfterSec;
      const detail = t['detail_' + kind] + (kind === 'rate_limited' && typeof wait === 'number' ? ` ${t.retryAfter} ${wait}s` : '');
      const baseDiagnostic = data.requestError?.diagnostic || '';
      const subBlock = subSummaryLines.length ? `${t.subagentDiagnosticPrefix}\n${subSummaryLines.join('\n')}` : '';
      const diagnostic = [baseDiagnostic, subBlock].filter(Boolean).join('\n\n');
      return { contextTone, contextTip, mode: 'error', visible: true, label, heading: label, detail, diagnostic, queueCount: 0, liveWaitSec: 0 };
    }
    if (subErrors.length > 0) {
      const count = subErrors.length;
      const label = `${t.subagentErrorShort} ×${count}`;
      const heading = t.subagentErrorHeading.replace('{count}', String(count));
      const detail = t.subagentErrorDetail.replace('{count}', String(count));
      const diagnostic = subSummaryLines.join('\n');
      return { contextTone, contextTip, mode: 'error', visible: true, label, heading, detail, diagnostic, queueCount: 0, liveWaitSec: 0 };
    }
    if (subStalled.length > 0) {
      const count = subStalled.length;
      const maxMin = subStalled[0].stalledMin;
      const mult = count > 1 ? `×${count}` : '';
      const label = `${t.subagentStallShort}${mult} ${maxMin}m`;
      const heading = t.subagentStallHeading.replace('{count}', String(count));
      const detail = t.subagentStallDetail.replace('{count}', String(count)).replace('{min}', String(stallThresholdMin));
      const diagnostic = formatSubStallLines(subStalled).join('\n');
      return { contextTone, contextTip, mode: 'queue', visible: true, label, heading, detail, diagnostic, queueCount: 0, liveWaitSec: 0 };
    }
    const rawQueueSec = Number(prefs.queueWarnSec);
    const thresholdSec = Number.isInteger(rawQueueSec) && rawQueueSec >= 1 && rawQueueSec <= 999 ? rawQueueSec : 30;
    const queueEnabled = prefs.showQueueWarnings !== false;
    const turnQueue = data.turnQueue || null;
    const slowWaits = Array.isArray(turnQueue?.waits)
      ? turnQueue.waits.filter(v => Number.isFinite(v) && v >= thresholdSec)
      : [];
    const canLiveWait = Boolean(turnQueue && !turnQueue.turnTerminal && Number.isFinite(turnQueue.waitingSinceMs) && turnQueue.waitingSinceMs > 0 && (running || turnQueue.hasPendingPlanner));
    const liveWaitSec = canLiveWait ? Math.max(0, (nowMs - turnQueue.waitingSinceMs) / 1000) : 0;
    const liveExceeded = canLiveWait && liveWaitSec >= thresholdSec;
    const queueCount = slowWaits.length + (liveExceeded ? 1 : 0);
    if (queueEnabled && queueCount > 0) {
      const liveInt = Math.floor(liveWaitSec);
      const mult = queueCount > 1 ? `×${queueCount}` : '';
      const label = liveExceeded
        ? `${t.queueShort}${mult} ${liveInt}s`
        : `${t.queueShort}${mult}`;
      const heading = `${t.queueHeading}${mult ? ' ' + mult : ''}`;
      const baseDetail = t.queueDetail.replace('{count}', String(queueCount)).replace('{sec}', String(thresholdSec));
      const detail = liveExceeded ? `${baseDetail} ${t.queueLiveNow.replace('{sec}', String(liveInt))}` : baseDetail;
      const list = [...slowWaits.map(v => Math.round(v) + 's'), ...(liveExceeded ? [liveInt + 's+'] : [])].join(', ');
      const diagnostic = t.queueDiagnostic.replace('{list}', list).replace('{sec}', String(thresholdSec));
      return { contextTone, contextTip, mode: 'queue', visible: true, label, heading, detail, diagnostic, queueCount, liveWaitSec };
    }
    return { contextTone, contextTip, mode: 'none', visible: false, label: '', heading: '', detail: '', diagnostic: '', queueCount: 0, liveWaitSec: 0 };
  }
  function renderAlerts(root, data, prefs, t, nowMs = Date.now(), running = false) {
    const view = alertView(data, prefs, t, nowMs, running);
    root.dataset.contextTone = view.contextTone;
    if (view.contextTip) for (const node of root.querySelectorAll('[data-context-tip="overview"]')) node.title += '\n' + view.contextTip;
    for (const node of root.querySelectorAll('[data-request-error]')) {
      node.textContent = view[node.dataset.requestError];
    }
    const capsuleVisible = view.visible && prefs.showAlertCapsule !== false;
    const group = root.querySelector('[data-el="grpError"]');
    if (group) {
      group.hidden = !capsuleVisible;
      group.dataset.alertMode = capsuleVisible ? view.mode : 'none';
      const prefix = view.mode === 'queue'
        ? (view.queueCount > 0 ? t.queueHeading : (view.heading || t.queueHeading))
        : t.requestFailure;
      const pill = group.querySelector('.dk-pill');
      pill.setAttribute('aria-label', `${prefix}: ${view.label}`);
      if (view.mode === 'queue') pill.removeAttribute('title');
      else pill.title = [view.heading || view.label, view.detail, view.diagnostic].filter(Boolean).join('\n');
    }
    return group ? { ...view, visible: capsuleVisible } : view;
  }
  function generationText(g = {}, t = dictionaries.en) {
    const seconds = n => n !== null && n !== undefined && Number.isFinite(n) ? n.toFixed(1) + 's' : '—';
    const split = g.reply !== null && g.reply !== undefined && g.thinking !== null && g.thinking !== undefined
      ? `${t.reply} ${formatTokens(g.reply)} + ${t.thinking} ${formatTokens(g.thinking)}` : '';
    const ttft = seconds(g.ttft);
    const totalTime = seconds(g.duration);
    const timing = ttft !== '—' && totalTime !== '—' ? `${ttft}–${totalTime}` : ttft;
    const outputLine = g.output !== null && g.output !== undefined
      ? `\n${t.outputTip}: ${formatTokens(g.output)} tokens${split ? ` (${split})` : ''}`
      : '';
    const timingTitle = `${t.ttftTip}\nTTFT ${ttft} · ${t.streamTime} ${seconds(g.streaming)} · ${t.totalTime} ${totalTime}`;
    const totalTimeTitle = `${t.totalTimeTip}\nTTFT ${ttft} · ${t.streamTime} ${seconds(g.streaming)} · ${t.totalTime} ${totalTime}`;
    return {
      speed: g.tps !== null && g.tps !== undefined ? g.tps.toFixed(1) + ' tok/s' : '—',
      output: formatTokens(g.output),
      ttft,
      totalTime,
      timing,
      speedTitle: `${t.speedTip}${outputLine}`,
      outputTitle: `${t.outputTip}: ${formatTokens(g.output)} tokens${split ? ` (${split})` : ''}`,
      ttftTitle: t.ttftTip,
      totalTimeTitle,
      timingTitle,
    };
  }
  function generationMarkup() {
    return `<div data-generation-group="request"><div class="generation-grid"><div class="generation-row" data-generation-row="timing"><span>TTFT</span><span data-generation="timing">—</span></div><div class="generation-row" data-generation-row="speed"><span data-generation="speed">—</span></div></div><div class="generation-row generation-avg-row" data-generation-row="avg" hidden><span data-i18n="avgSpeedLabel">Avg</span><span data-generation="avg">—</span></div></div>`;
  }
  function renderGeneration(root, generation, labels, prefs = {}, avgSpeed = null) {
    const view = generationText(generation || {}, labels);
    for (const key of ['timing', 'speed']) {
      for (const node of root.querySelectorAll(`[data-generation="${key}"]`)) {
        node.hidden = false;
        if (node.textContent !== view[key]) node.textContent = view[key];
        if (node.title !== view[key + 'Title']) node.title = view[key + 'Title'];
      }
      for (const row of root.querySelectorAll(`[data-generation-row="${key}"]`)) {
        row.hidden = false;
        row.title = view[key + 'Title'];
      }
    }
    const avgValid = prefs?.showAvgTps !== false && avgSpeed && Number.isFinite(avgSpeed.avgTps) && avgSpeed.avgTps > 0;
    const avgText = avgValid
      ? (Number.isFinite(avgSpeed.tpsStdDev) && avgSpeed.measuredRequests >= 2
          ? `${avgSpeed.avgTps.toFixed(1)} ± ${avgSpeed.tpsStdDev.toFixed(1)} tok/s`
          : `${avgSpeed.avgTps.toFixed(1)} tok/s`)
      : '—';
    const avgTitle = labels?.avgSpeedTip || '';
    for (const node of root.querySelectorAll('[data-generation="avg"]')) {
      if (node.textContent !== avgText) node.textContent = avgText;
      if (node.title !== avgTitle) node.title = avgTitle;
    }
    for (const row of root.querySelectorAll('[data-generation-row="avg"]')) {
      row.hidden = !avgValid;
      row.title = avgTitle;
    }
    for (const block of root.querySelectorAll('[data-generation-block]')) block.hidden = prefs.showRequestMetrics === false || !generation || generation.requestIndex == null;
    return view;
  }
  function compactionPrefix(count, labels = dictionaries.en, prefs = {}) {
    if (prefs?.showCompactionCount === false) return '';
    const n = Number(count);
    if (!Number.isInteger(n) || n <= 0) return '';
    return String(labels?.compactionPrefix || '{n} comp · ').replace('{n}', String(n));
  }
  function conversationUsageMarkup() {
    return `<div class="conv-usage-block" data-conv-usage-block hidden><div class="conv-usage-head"><span class="conv-usage-label"><span data-i18n="convUsageLabel"></span> <span class="conv-usage-reqs" data-conv-usage="reqs"></span></span><span class="conv-usage-total" data-conv-usage="total">—</span></div><div class="conv-usage-bar" aria-hidden="true"><span class="cu-seg cu-read" data-conv-seg="cacheRead"></span><span class="cu-seg cu-uncached" data-conv-seg="uncached"></span><span class="cu-seg cu-out" data-conv-seg="output"></span></div></div>`;
  }
  function renderConversationUsage(root, usage, labels = dictionaries.en, prefs = {}) {
    const valid = Boolean(prefs?.showConversationUsage !== false && usage && Number.isFinite(usage.total) && usage.total > 0 && usage.requests > 0);
    for (const block of root.querySelectorAll('[data-conv-usage-block]')) {
      block.hidden = !valid;
      if (!valid) continue;
      const reqNode = block.querySelector('[data-conv-usage="reqs"]');
      const totalNode = block.querySelector('[data-conv-usage="total"]');
      const reqText = '(' + String(labels?.convUsageRequests || '{n} reqs').replace('{n}', String(usage.requests)) + ')';
      const totalText = formatTokens(usage.total);
      if (reqNode && reqNode.textContent !== reqText) reqNode.textContent = reqText;
      if (totalNode && totalNode.textContent !== totalText) totalNode.textContent = totalText;
      const barTotal = (usage.cacheRead || 0) + (usage.uncached || 0) + (usage.output || 0) || 1;
      for (const k of ['cacheRead', 'uncached', 'output']) {
        const seg = block.querySelector(`[data-conv-seg="${k}"]`);
        if (seg) seg.style.width = ((usage[k] || 0) / barTotal * 100).toFixed(2) + '%';
      }
      block.title = [
        `${labels.usageCacheRead || 'Cache read'}: ${formatTokens(usage.cacheRead)}`,
        `${labels.usageUncached || 'Uncached'}: ${formatTokens(usage.uncached)}`,
        `${labels.usageOutput || 'Output'}: ${formatTokens(usage.output)}`,
      ].join('\n');
    }
  }
  const FONT_STACKS = {
    sourceHan: '"Noto Sans SC", "Source Han Sans CN", "思源黑体 CN", "Source Han Sans SC", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", Arial, sans-serif',
    googleSans: '"Google Sans Flex", "Google Sans", "Noto Sans SC", "Source Han Sans CN", "思源黑体 CN", "Source Han Sans SC", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", Arial, sans-serif',
    system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", Roboto, "Helvetica Neue", Arial, sans-serif',
  };
  const GENERIC_FONTS = new Set(['sans-serif', 'serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded', 'cursive', 'fantasy']);
  function parseFontList(raw) {
    return String(raw || '')
      .replace(/[;{}\r\n]/g, '')
      .split(',')
      .map(part => part.trim().replace(/^['"]+|['"]+$/g, '').replace(/["\\]/g, '').trim())
      .filter(Boolean)
      .map(name => GENERIC_FONTS.has(name.toLowerCase()) ? name.toLowerCase() : '"' + name + '"');
  }
  function resolveFontStack(prefs = {}) {
    if (prefs.fontFamily === 'custom') {
      const latin = parseFontList(prefs.customLatinFont || (!prefs.customCjkFont ? prefs.customFont : ''));
      const cjk = parseFontList(prefs.customCjkFont);
      if (latin.length && cjk.length) return [...latin, ...cjk, FONT_STACKS.system].join(', ');
      if (latin.length) return [...latin, FONT_STACKS.sourceHan].join(', ');
      if (cjk.length) return [...cjk, FONT_STACKS.system].join(', ');
      return FONT_STACKS.sourceHan;
    }
    return FONT_STACKS[prefs.fontFamily] || FONT_STACKS.sourceHan;
  }
  function detectDarkTheme(root) {
    try {
      const doc = root?.ownerDocument || (typeof document !== 'undefined' ? document : null);
      const html = doc?.documentElement;
      if (html?.classList?.contains('dark')) return true;
      if (html?.classList?.contains('light')) return false;
      if (typeof getComputedStyle === 'function') {
        const probe = doc?.body || html;
        const bg = probe ? getComputedStyle(probe).backgroundColor : '';
        const m = bg && bg.match(/[\d.]+/g);
        if (m && m.length >= 3 && (m.length < 4 || Number(m[3]) >= 0.5)) {
          return (0.2126 * Number(m[0]) + 0.7152 * Number(m[1]) + 0.0722 * Number(m[2])) / 255 < 0.5;
        }
      }
      if (typeof matchMedia === 'function') return matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {}
    return false;
  }
  function panelSurface(prefs = {}, isDark, root) {
    const rawTr = prefs.panelTransparency;
    const transparency = rawTr !== '' && rawTr !== null && rawTr !== undefined && Number.isFinite(Number(rawTr))
      ? Math.max(0, Math.min(100, Math.round(Number(rawTr)))) : 0;
    const opacity = 100 - transparency;
    const dark = typeof isDark === 'boolean' ? isDark : detectDarkTheme(root);
    const rawHex = dark ? prefs.panelBgDark : prefs.panelBgLight;
    const hex = typeof rawHex === 'string' && /^#[0-9a-f]{6}$/i.test(rawHex.trim()) ? rawHex.trim().toLowerCase() : '';
    const alphaNum = opacity / 100;
    const alpha = alphaNum.toFixed(2);
    const menuAlpha = (Math.max(85, opacity) / 100).toFixed(2);
    let bg = '', bgSolid = '', bgMenu = '', contrast = '', menuContrast = '', fg = '';
    if (!hex) {
      bg = opacity === 100 ? '' : (opacity === 0 ? 'transparent' : 'color-mix(in srgb, var(--card, rgb(19, 19, 23)) ' + opacity + '%, transparent)');
      bgMenu = opacity === 100 ? '' : 'color-mix(in srgb, var(--card, rgb(19, 19, 23)) ' + Math.max(85, opacity) + '%, transparent)';
    } else {
      const n = parseInt(hex.slice(1), 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      bgSolid = hex;
      bg = opacity === 100 ? hex : (opacity === 0 ? 'transparent' : 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')');
      bgMenu = opacity === 100 ? hex : 'rgba(' + r + ', ' + g + ', ' + b + ', ' + menuAlpha + ')';
      const baseRgb = dark ? [26, 27, 30] : [255, 255, 255];
      const compR = r * alphaNum + baseRgb[0] * (1 - alphaNum);
      const compG = g * alphaNum + baseRgb[1] * (1 - alphaNum);
      const compB = b * alphaNum + baseRgb[2] * (1 - alphaNum);
      const compLum = (0.2126 * compR + 0.7152 * compG + 0.0722 * compB) / 255;
      if (opacity > 0) {
        const compDark = compLum < 0.5;
        if (opacity >= 35 && compDark !== dark) {
          contrast = compDark ? 'dark' : 'light';
          fg = compDark ? '#ebebeb' : '#18181b';
        } else if (opacity >= 65) {
          contrast = compDark ? 'dark' : 'light';
          fg = compDark ? '#ebebeb' : '#18181b';
        }
      }
      const menuAlphaNum = Math.max(85, opacity) / 100;
      const menuLum = (0.2126 * (r * menuAlphaNum + baseRgb[0] * (1 - menuAlphaNum))
        + 0.7152 * (g * menuAlphaNum + baseRgb[1] * (1 - menuAlphaNum))
        + 0.0722 * (b * menuAlphaNum + baseRgb[2] * (1 - menuAlphaNum))) / 255;
      const menuDark = menuLum < 0.5;
      if (menuDark !== dark) menuContrast = menuDark ? 'dark' : 'light';
    }
    const blur = opacity === 0 ? 'none' : (opacity < 100 ? 'blur(14px) saturate(135%)' : '');
    return { transparency, opacity, dark, hex, bg, bgSolid, bgMenu, blur, contrast, menuContrast, fg };
  }
  function appearance(prefs = {}) {
    return { fontFamily: ['sourceHan', 'googleSans', 'system', 'custom'].includes(prefs.fontFamily) ? prefs.fontFamily : 'sourceHan', panelLayout: prefs.panelLayout || 'natural', density: prefs.density || 'compact', panelAnimation: ['none', 'slow', 'fast'].includes(prefs.panelAnimation) ? prefs.panelAnimation : 'fast', panelShadow: ['none', 'subtle', 'rich'].includes(prefs.panelShadow) ? prefs.panelShadow : 'rich', quotaIndicator: prefs.quotaIndicator || 'ring', cacheIndicator: ['ring', 'bar'].includes(prefs.cacheIndicator) ? prefs.cacheIndicator : 'icon', labelCase: prefs.labelCase || 'lowercase', resetFormat: prefs.resetFormat === 'localized' ? 'localized' : 'compact', contextLayout: prefs.contextLayout === 'rows' ? 'rows' : 'columns', turnLayout: prefs.turnLayout === 'rows' ? 'rows' : 'columns', contextMarker: prefs.contextMarker === 'dot' ? 'dot' : 'square', turnMarker: prefs.turnMarker === 'dot' ? 'dot' : 'square', showContextBreakdown: String(prefs.showContextBreakdown !== false), columnLabel: String(prefs.columnLabel !== false), columnValue: String(prefs.columnValue !== false), columnPercent: String(prefs.columnPercent === true) };
  }
  function formatReset(isoStr, prefs = {}, now = Date.now()) {
    if (!isoStr) return '';
    const diffMs = new Date(isoStr).getTime() - now;
    if (!Number.isFinite(diffMs)) return '';
    const t = dictionaries[systemLocale(prefs)] || dictionaries.en;
    if (diffMs <= 0) return t.soon;
    const totalMin = Math.floor(diffMs / 60000);
    const d = Math.floor(totalMin / 1440);
    const h = Math.floor((totalMin % 1440) / 60);
    const m = totalMin % 60;
    if (appearance(prefs).resetFormat === 'localized') {
      const unit = (key, n) => t[key].replace('{n}', n);
      if (d > 0) return unit('resetDay', d) + t.resetJoin + unit('resetHour', h);
      if (h > 0) return unit('resetHour', h) + t.resetJoin + unit('resetMinute', m);
      return unit('resetMinuteOnly', Math.max(1, m));
    }
    if (d > 0) return d + 'd ' + String(h).padStart(2, '0') + 'h';
    if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm';
    return Math.max(1, m) + 'm';
  }
  function apply(root, prefs = {}) {
    root.style.colorScheme = '';
    for (const key of ['--background', '--foreground', '--card', '--muted-foreground', '--secondary', '--secondary-foreground', '--border']) {
      if (root.style.getPropertyValue(key) !== '') root.style.removeProperty(key);
    }
    const visual = appearance(prefs);
    for (const [key, value] of Object.entries(visual)) root.dataset[key] = value;
    const surface = panelSurface(prefs, undefined, root);
    for (const [prop, val] of [['--agy-panel-bg', surface.bg], ['--agy-panel-bg-solid', surface.bgSolid], ['--agy-panel-bg-menu', surface.bgMenu], ['--agy-panel-blur', surface.blur], ['--agy-panel-fg', surface.fg]]) {
      if (val) root.style.setProperty(prop, val);
      else root.style.removeProperty(prop);
    }
    if (surface.contrast) root.dataset.panelContrast = surface.contrast;
    else delete root.dataset.panelContrast;
    if (surface.menuContrast) root.dataset.menuContrast = surface.menuContrast;
    else delete root.dataset.menuContrast;
    root.style.setProperty('--agy-font-family', resolveFontStack(prefs));
    const fieldOrder = String(prefs.columnOrder || 'label,value,percent').split(',');
    for (const field of ['label', 'value', 'percent']) root.style.setProperty('--agy-order-' + field, String(Math.max(0, fieldOrder.indexOf(field))));
    const scale = { compact: [4, 6, 8, 10], standard: [6, 8, 10, 12], spacious: [8, 11, 12, 14] }[visual.density] || [4, 6, 8, 10];
    for (const [index, key] of ['--agy-row-gap', '--agy-section-gap', '--agy-pad-y', '--agy-pad-x'].entries()) root.style.setProperty(key, scale[index] + 'px');
    root.dataset.highlightActiveModel = prefs.highlightActiveModel === true ? 'true' : 'false';
    const language = systemLocale(prefs);
    root.dataset.language = language;
    const t = dictionaries[language];
    const settingsLanguage = dictionaries[prefs.settingsLanguage] ? prefs.settingsLanguage : 'zh-CN';
    const settings = root.querySelector('.settings');
    if (settings) settings.lang = settingsLanguage;
    for (const node of root.querySelectorAll('[data-i18n]')) {
      const dict = node.closest('.settings') ? dictionaries[settingsLanguage] : t;
      const value = dict[node.dataset.i18n];
      if (value && node.textContent !== value) node.textContent = value;
    }
    for (const node of root.querySelectorAll('[data-stats-i18n]')) {
      const value = t[node.dataset.statsI18n];
      if (value && node.textContent !== value) node.textContent = value;
    }
    applyQuotaTooltips(root, t);
    return t;
  }
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return { version: 114, dictionaries, locale, systemLocale, apply, appearance, panelSurface, resolveFontStack, formatReset, escapeHtml, formatTokens, cacheThresholds, contextThresholds, compactionPrefix, makeCacheRingSvg, cacheTooltip, cacheView, contextBreakdown, contextTooltips, renderContextTooltips, quotaTooltip, applyQuotaTooltips, quotaColor, makeRingSvg, formatGroupTitle, formatBucketLabel, activeGroupColor, quotaView, quotaStaleNote, alertView, renderAlerts, generationText, generationMarkup, renderGeneration, conversationUsageMarkup, renderConversationUsage, ...turnMethods };
}

export const getPresentationScript = () => `if (globalThis.__agyCapsulePresentation?.version !== 114) globalThis.__agyCapsulePresentation = (${createPresentation.toString()})(${createTurnPresentation.toString()});`;
