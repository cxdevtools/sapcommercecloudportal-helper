(() => {
  const pollInterval = 15_000;
  const requestTimeout = 12_000;
  const brandName = "CXDEV Tools";
  const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "medium" });
  const browserLanguage = new Intl.Locale(timeFormat.resolvedOptions().locale).language;
  const language = browserLanguage === "de" ? "de" : "en";
  const translations = {
    de: {
      collapseSidebar: "Status-Sidebar einklappen",
      expandSidebar: "Status-Sidebar ausklappen",
      loading: "Status wird geladen …",
      httpError: status => `Status unbekannt · SAP-API antwortet mit HTTP ${status}.`,
      requestError: "Status unbekannt · SAP-API konnte nicht abgefragt werden.",
      updatedAt: time => `Stand ${time}`,
      noEnvironments: "Keine Environments vorhanden.",
      environmentsUnavailable: "Weitere Environments konnten nicht geladen werden.",
      noEndpoints: "Keine Endpoint-Daten verfügbar.",
      loadingEndpoints: "Endpoints werden geladen …",
      endpointsUnavailable: "Endpoints konnten nicht geladen werden.",
      noServices: "Keine Services vorhanden.",
      servicesUnavailable: "Service-Daten konnten nicht geladen werden.",
      servicesNotLoaded: "Service-Daten wurden noch nicht geladen.",
      loadingServices: "Services werden geladen …",
      moreDetails: "Weitere Details",
      fewerDetails: "Weniger Details",
      notRunnable: "Nicht ausführbar",
      runningServices: (running, total) => `${running} von ${total} aktiv`,
      autoRefresh: "Auto-Refresh",
      enableAutoRefresh: "Auto-Refresh einschalten",
      disableAutoRefresh: "Auto-Refresh ausschalten",
      refresh: "Aktualisieren",
      about: "Über",
      moreExtensions: "Weitere Extensions",
      supportProject: "Projekt unterstützen",
      settingsLoadError: "Einstellungen konnten nicht geladen werden.",
      settingsSaveError: "Einstellung konnte nicht gespeichert werden.",
      openInPortal: name => `${name} im Portal öffnen`,
      lockStatus: "Sperrstatus",
      hibernationStatus: "Ruhezustand",
      locked: "Gesperrt",
      unlocked: "Nicht gesperrt",
      unknown: "Unbekannt",
      timezone: "Zeitzone",
      maintenance: "Wartung",
      monitored: "Überwacht",
      ipRestricted: "IP-Zugriff abgesichert",
      ipOpen: "IP-Zugriff offen",
      statusValues: { AVAILABLE: "Verfügbar", ON: "An", OFF: "Aus" }
    },
    en: {
      collapseSidebar: "Collapse status sidebar",
      expandSidebar: "Expand status sidebar",
      loading: "Loading status …",
      httpError: status => `Status unknown · SAP API returned HTTP ${status}.`,
      requestError: "Status unknown · Could not reach the SAP API.",
      updatedAt: time => `As of ${time}`,
      noEnvironments: "No environments found.",
      environmentsUnavailable: "Could not load other environments.",
      noEndpoints: "No endpoint data available.",
      loadingEndpoints: "Loading endpoints …",
      endpointsUnavailable: "Could not load endpoints.",
      noServices: "No services found.",
      servicesUnavailable: "Could not load service data.",
      servicesNotLoaded: "Service data has not been loaded yet.",
      loadingServices: "Loading services …",
      moreDetails: "More details",
      fewerDetails: "Fewer details",
      notRunnable: "Not runnable",
      runningServices: (running, total) => `${running} of ${total} running`,
      autoRefresh: "Auto refresh",
      enableAutoRefresh: "Enable auto refresh",
      disableAutoRefresh: "Disable auto refresh",
      refresh: "Refresh",
      about: "About",
      moreExtensions: "More extensions",
      supportProject: "Support the project",
      settingsLoadError: "Could not load settings.",
      settingsSaveError: "Could not save setting.",
      openInPortal: name => `Open ${name} in the portal`,
      lockStatus: "Lock status",
      hibernationStatus: "Hibernation status",
      locked: "Locked",
      unlocked: "Unlocked",
      unknown: "Unknown",
      timezone: "Timezone",
      maintenance: "Maintenance",
      monitored: "Monitored",
      ipRestricted: "IP access restricted",
      ipOpen: "IP access open",
      statusValues: { AVAILABLE: "Available", ON: "On", OFF: "Off" }
    }
  };
  const text = translations[language];
  const expandedPrefix = "sidebar-expanded:";
  const autoRefreshPrefix = "auto-refresh:";
  const changesDuringLoad = new Map();
  const pendingSubscriptionChanges = new Set();
  const snapshots = new Map();
  const serviceSnapshots = new Map();
  const endpointSnapshots = new Map();
  const iconPaths = {
    external: "M13 5h6v6m0-6-9 9m-1-8H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-3",
    arrow: "M4 12h15m-6-6 6 6-6 6",
    chevron: "m6 9 6 6 6-6",
    sidebar: "m9 7-5 5 5 5m6-10 5 5-5 5",
    info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-10-1v5m0-8h.01",
    refresh: "M20 6v5h-5m5 0a8 8 0 1 0-1.6 6",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2",
    status: "M3 12h4l3-6 4 12 3-6h4",
    moon: "M20 15a8.5 8.5 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z",
    lock: "M7 11V7a5 5 0 0 1 10 0v4M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Zm7 4v2",
    unlock: "M7 11V7a5 5 0 0 1 9.5-2M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Zm7 4v2",
    eye: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
  };
  let activeView;
  let settings;

  const host = document.createElement("div");
  host.id = "cxdev-environment-status-sidebar";
  host.lang = language;

  const portalLayout = new CSSStyleSheet();
  portalLayout.replaceSync(`
    body:has(> cp-root):has(> #cxdev-environment-status-sidebar) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
    }

    body:has(> #cxdev-environment-status-sidebar) > cp-root {
      grid-area: 1 / 1;
      box-sizing: border-box;
      min-inline-size: 0;
      max-inline-size: 100%;
      /* Give SAP's absolute shell and fixed header the portal column as their containing block. */
      contain: layout;
      min-block-size: 100dvh;
    }

    body > #cxdev-environment-status-sidebar {
      grid-area: 1 / 2;
      align-self: start;
      position: sticky;
      top: 0;
      z-index: 1;
    }
  `);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, portalLayout];

  const shadow = host.attachShadow({ mode: "open" });
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    :host {
      all: initial;
      display: block;
      color: var(--sapTextColor, #17283e);
      font: 14px/1.45 system-ui, sans-serif;
      --highlight: var(--sapHighlightColor, rgb(0, 100, 217));
      --muted: var(--sapContent_LabelColor, #506177);
      --border: var(--sapGroup_ContentBorderColor, #dce5ef);
      --card-background: var(--sapGroup_ContentBackground, #fff);
    }

    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }

    .panel {
      display: flex;
      flex-direction: column;
      width: min(360px, 62vw);
      min-width: 48px;
      height: 100dvh;
      border-inline-start: 1px solid var(--border);
      background: var(--sapBackgroundColor, #f3f6fa);
      box-shadow: -4px 0 12px rgb(23 40 62 / .09);
    }

    .header {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 10px;
      border-bottom: 1px solid var(--border);
    }
    .brand, .actions { display: flex; align-items: center; gap: 6px; }
    .logo { flex: 0 0 30px; width: 30px; height: 30px; }
    .title { flex: 1; margin: 0; font-size: 15px; }
    .about { position: relative; }
    .about-popover {
      position: absolute;
      z-index: 2;
      top: calc(100% + 5px);
      right: 0;
      display: grid;
      min-width: max-content;
      padding: 4px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--card-background);
      box-shadow: 0 4px 12px rgb(23 40 62 / .16);
      font-size: 12px;
    }
    .about-popover a {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 6px 8px;
      border-radius: 4px;
    }
    .about-popover a:hover { background: var(--sapList_Hover_Background, #e5edf6); }
    .timestamp { display: block; color: var(--muted); font-size: 12px; }
    .message { margin: 0; padding: 10px 12px; color: var(--muted); }
    .message:empty { display: none; }
    .message[data-error], .resource-error { color: var(--sapNegativeTextColor, #8d291f); }

    .control {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-width: 28px;
      min-height: 28px;
      padding: 2px 6px;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .control:disabled { opacity: .5; cursor: default; }
    .control:hover:not(:disabled), .control[aria-pressed="true"] {
      background: var(--sapList_Hover_Background, #e5edf6);
      color: var(--highlight);
    }
    :is(a, button):focus-visible { outline: 2px solid var(--highlight); outline-offset: -2px; }
    svg { flex: none; width: 15px; height: 15px; }
    .control.toggle {
      position: absolute;
      z-index: 1;
      bottom: 0;
      left: 0;
      transform: translate(-50%, 50%);
      min-width: 26px;
      min-height: 26px;
      padding: 0;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--card-background);
      box-shadow: 0 1px 3px rgb(23 40 62 / .10);
    }

    .panel[data-collapsed] { width: 48px; }
    .panel[data-collapsed] .header { padding: 7px 0; }
    .panel[data-collapsed] :is(.brand, .actions) { flex-direction: column; }
    .panel[data-collapsed] .about-popover { top: 0; right: calc(100% + 15px); }
    .panel[data-collapsed] :is(.title, .timestamp, .control-label, .message, .settings-message,
      .section-title, .environment-name, .environment-link svg, .environment-details, .environment-badges, .empty) {
      display: none;
    }
    .panel[data-collapsed] .results { padding: 10px 2px 4px; scrollbar-width: thin; }
    .panel[data-collapsed] .list { gap: 2px; }
    .panel[data-collapsed] .card {
      padding: 0;
      border: 0;
      background: transparent;
    }
    .panel[data-collapsed] .environment-link {
      justify-content: center;
      width: 100%;
      min-height: 34px;
      gap: 3px;
      padding-inline: 1px;
    }
    .panel[data-collapsed] :is(.lock-dot, .environment-code) { display: block; }
    .environment-code {
      display: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .lock-dot {
      display: none;
      flex: none;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--muted);
    }
    .lock-dot[data-locked="true"] { background: var(--sapNegativeColor, #b42318); }
    .lock-dot[data-locked="false"] { background: var(--sapPositiveColor, #20734a); }

    .results {
      min-height: 0;
      overflow: auto;
      overscroll-behavior: contain;
      padding: 10px;
    }
    .results:empty { display: none; }
    .list { display: grid; gap: 9px; margin: 0; padding: 0; list-style: none; }
    .card { padding: 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--card-background); }
    .card-name { margin: 0; font-size: 14px; overflow-wrap: anywhere; }
    .code {
      color: var(--muted);
      font: 12px/1.4 ui-monospace, monospace;
      overflow-wrap: anywhere;
    }
    .link { display: inline-flex; align-items: center; gap: 4px; min-width: 0; color: inherit; text-decoration: none; }
    .link:is(:hover, :focus-visible), .link:is(:hover, :focus-visible) .code { color: var(--highlight); }
    .link:hover { text-decoration: underline; }
    .environment-badges, .quicklinks { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
    .environment-badges { margin-bottom: 5px; }
    .environment-region { margin: 2px 0 0; color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
    .quicklinks { gap: 4px 12px; margin-top: 6px; color: var(--sapLinkColor, var(--highlight)); font-size: 12px; }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 1px 6px;
      border-radius: 4px;
      background: var(--sapList_Hover_Background, #edf1f6);
      font-size: 11px;
      font-weight: 650;
      overflow-wrap: anywhere;
    }
    .badge svg { width: 12px; height: 12px; }
    .badge[data-locked="true"], .badge[data-service-status="STOPPED"] {
      color: var(--sapNegativeTextColor, #8d291f);
      background: var(--sapErrorBackground, #fce9e5);
    }
    .badge[data-locked="false"], .badge[data-service-status="STARTED"], .badge[data-maintenance="false"] {
      color: var(--sapPositiveTextColor, #185e40);
      background: var(--sapSuccessBackground, #e2f4e9);
    }
    .badge[data-service-status="PROCESSING"], .badge[data-maintenance="true"] {
      color: var(--sapCriticalTextColor, #8a4b08);
      background: var(--sapWarningBackground, #fff2d6);
    }
    .section-title { margin: 0 0 6px; font-size: 13px; }
    .environment-detail-lists, .environment-services { margin-top: 10px; border-top: 1px solid var(--border); padding-top: 8px; }
    .detail-disclosure { margin-top: 5px; }
    .detail-disclosure .environment-detail-lists { margin: 0; border-top: 0; padding-top: 4px; }
    .detail-toggle { width: 100%; padding-inline: 0; color: var(--sapLinkColor, var(--highlight)); }
    .detail-toggle::before, .detail-toggle::after {
      content: "";
      flex: 1;
      border-top: 1px solid var(--border);
    }
    .detail-toggle:hover:not(:disabled) { background: transparent; text-decoration: underline; }
    .detail-toggle[aria-expanded="true"] svg { transform: rotate(180deg); }
    .service-heading { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 8px; }
    .service-summary, .resource-empty, .resource-error { margin: 0 0 5px; font-size: 12px; }
    .service-summary, .resource-empty { color: var(--muted); }
    .resource-list { gap: 0; padding-inline: 6px; border-radius: 4px; background: var(--sapList_AlternatingBackground, #f3f6fa); }
    .resource-row { display: flex; align-items: center; min-width: 0; }
    .resource-row + .resource-row { border-top: 1px solid var(--border); }
    .resource-content {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: space-between;
      gap: 4px 8px;
      min-width: 0;
      padding-block: 5px;
      font-size: 12px;
    }
    .resource-name { min-width: 0; overflow-wrap: anywhere; }
    .resource-meta { display: inline-flex; flex: none; align-items: center; gap: 4px; }
    .resource-indicator { display: inline-flex; color: var(--muted); }
    .settings-message { margin: 0; padding: 0 12px 10px; color: var(--sapNegativeTextColor, #8d291f); font-size: 12px; }
    .settings-message:empty { display: none; }
    .empty { margin: 0; color: var(--muted); }

    @media (max-width: 640px) {
      .results { padding: 6px; }
      .card { padding-inline: 8px; }
    }

    @media (max-width: 420px) {
      .endpoint-row .resource-content { flex-wrap: wrap; }
    }
  `);
  shadow.adoptedStyleSheets = [styles];

  const panel = element("aside", "panel");
  panel.setAttribute("aria-labelledby", "status-title");
  const header = element("header", "header");
  const brand = element("div", "brand");
  const logo = element("img", "logo");
  logo.alt = "";
  logo.src = chrome.runtime.getURL("icons/icon48.png");
  const title = element("h2", "title", brandName);
  title.id = "status-title";
  const toggle = element("button", "control toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-controls", "status-results");
  toggle.append(icon("sidebar"));

  const about = element("div", "about");
  const aboutButton = element("button", "control");
  aboutButton.type = "button";
  aboutButton.setAttribute("aria-label", text.about);
  aboutButton.title = text.about;
  aboutButton.setAttribute("aria-controls", "cxdev-about");
  aboutButton.append(icon("info"), element("span", "control-label", text.about));
  const aboutPopover = element("nav", "about-popover");
  aboutPopover.id = "cxdev-about";
  aboutPopover.setAttribute("aria-label", text.about);
  aboutPopover.append(
    labeledLink(text.moreExtensions, "https://cxdev.me", "_blank"),
    labeledLink("GitHub", "https://github.com/cxdevtools", "_blank"),
    labeledLink(text.supportProject, "https://github.com/sponsors/cxdevtools", "_blank")
  );
  about.append(aboutButton, aboutPopover);
  brand.append(logo, title, about);

  const actions = element("div", "actions");
  const autoRefreshButton = element("button", "control");
  autoRefreshButton.type = "button";
  autoRefreshButton.setAttribute("aria-label", text.autoRefresh);
  autoRefreshButton.append(icon("clock"), element("span", "control-label", text.autoRefresh));
  const refreshButton = element("button", "control");
  refreshButton.type = "button";
  refreshButton.setAttribute("aria-label", text.refresh);
  refreshButton.title = text.refresh;
  refreshButton.append(icon("refresh"), element("span", "control-label", text.refresh));
  actions.append(autoRefreshButton, refreshButton);

  const timestamp = element("time", "timestamp");
  timestamp.hidden = true;
  header.append(brand, actions, timestamp, toggle);

  const message = element("p", "message");
  message.setAttribute("role", "status");
  const settingsMessage = element("p", "settings-message");
  settingsMessage.setAttribute("role", "status");
  const results = element("div", "results");
  results.id = "status-results";
  panel.append(header, message, settingsMessage, results);
  shadow.append(panel);
  setCollapsed(true);
  setAboutOpen(false);

  toggle.addEventListener("click", () => toggleSubscriptionSetting(expandedPrefix));
  autoRefreshButton.addEventListener("click", () => toggleSubscriptionSetting(autoRefreshPrefix));
  aboutButton.addEventListener("click", () => setAboutOpen(aboutPopover.hidden));
  document.addEventListener("click", dismissAboutOutside);
  document.addEventListener("focusin", dismissAboutOutside);
  shadow.addEventListener("focusin", dismissAboutOutside);
  shadow.addEventListener("keydown", event => {
    if (event.key !== "Escape" || aboutPopover.hidden || !event.composedPath().includes(about)) return;
    event.stopPropagation();
    setAboutOpen(false);
    aboutButton.focus();
  });
  refreshButton.addEventListener("click", () => {
    if (activeView) poll(activeView, true);
  });
  chrome.storage.local.onChanged.addListener(syncSettings);
  init();

  function element(tag, className = "", label = "") {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = label;
    return node;
  }

  function labeledLink(label, url, target) {
    const link = portalLink(url, "", target);
    link.append(label, icon("external"));
    return link;
  }

  function setAboutOpen(open) {
    aboutPopover.hidden = !open;
    aboutButton.setAttribute("aria-expanded", String(open));
  }

  function dismissAboutOutside(event) {
    if (!aboutPopover.hidden && !event.composedPath().includes(about)) setAboutOpen(false);
  }

  function setCollapsed(collapsed) {
    panel.toggleAttribute("data-collapsed", collapsed);
    const label = collapsed ? text.expandSidebar : text.collapseSidebar;
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }

  async function init() {
    await loadSettings();
    window.navigation.addEventListener("currententrychange", syncView);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && activeView) poll(activeView);
    });
    syncView();
  }

  function subscriptionKey(view, prefix) {
    return prefix + view.subscription;
  }

  function autoRefreshEnabled(view) {
    return settings.has(subscriptionKey(view, autoRefreshPrefix));
  }

  function updateAutoRefreshButton(view) {
    const enabled = autoRefreshEnabled(view);
    autoRefreshButton.title = enabled ? text.disableAutoRefresh : text.enableAutoRefresh;
    autoRefreshButton.setAttribute("aria-pressed", String(enabled));
  }

  async function toggleSubscriptionSetting(prefix) {
    if (!activeView) return;
    const subscription = activeView.subscription;
    const key = subscriptionKey(activeView, prefix);
    if (pendingSubscriptionChanges.has(key)) return;
    pendingSubscriptionChanges.add(key);
    settingsMessage.textContent = "";
    try {
      await chrome.storage.local.set({ [key]: !settings.has(key) });
    } catch {
      if (activeView?.subscription === subscription) settingsMessage.textContent = text.settingsSaveError;
    } finally {
      pendingSubscriptionChanges.delete(key);
    }
  }

  function updateSidebar(view) {
    const expanded = settings.has(subscriptionKey(view, expandedPrefix));
    if (expanded === (toggle.getAttribute("aria-expanded") === "true")) return;
    setCollapsed(!expanded);
    setAboutOpen(false);
    if (!expanded) {
      if (!view.environment) stopDetailRequests(view);
      return;
    }
    if (view.data) {
      if (view.openDetails) loadDetails(view, view.data, true);
      renderResults(view);
    }
    poll(view);
  }

  function stopPolling(view) {
    clearTimeout(view.timer);
    view.request?.abort();
    view.request = undefined;
    refreshButton.disabled = false;
    stopDetailRequests(view);
  }

  function stopDetailRequests(view) {
    for (const { controller } of view.detailRequests.values()) controller.abort();
    view.detailRequests.clear();
  }

  function syncView() {
    // Narrow the subscription-wide view only on the commerce-cloud environment route.
    const [subscription, environment] = portalRoute(location.pathname);
    const apiBase = subscription && `/v1/subscriptions/${subscription}/environments`;
    const path = apiBase && (environment ? `${apiBase}/${environment}` : apiBase);
    if (path === activeView?.path) return;

    if (activeView) stopPolling(activeView);
    setAboutOpen(false);
    if (!path) {
      activeView = undefined;
      host.remove();
      return;
    }

    const environmentsUrl = `/subscription/${subscription}/applications/commerce-cloud/environments`;
    activeView = { path, subscription, environment, apiBase, environmentsUrl, detailRequests: new Map() };
    setCollapsed(!settings.has(subscriptionKey(activeView, expandedPrefix)));
    updateAutoRefreshButton(activeView);
    const snapshot = snapshots.get(path);
    if (snapshot) showData(activeView, snapshot.data, snapshot.updatedAt);
    else showMessage(text.loading);
    if (!host.isConnected) document.body.append(host);
    results.scrollTop = 0;
    poll(activeView, !snapshot || Boolean(environment && !snapshots.has(apiBase)));
  }

  function portalRoute(pathname) {
    const match = /^\/subscription\/([^/]+)(?:\/applications\/commerce-cloud\/environments\/([^/]+))?(?=\/|$)/.exec(pathname);
    if (!match) return [];
    try {
      return match.slice(1).map(segment => segment && encodeURIComponent(decodeURIComponent(segment)));
    } catch {
      return [];
    }
  }

  async function fetchJson(path, request) {
    const response = await fetch(new URL(path, location.origin), {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      headers: { Accept: "application/json" },
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(requestTimeout)])
    });
    if (!response.ok) throw new Error("SAP API request failed", { cause: response.status });
    return response.json();
  }

  async function poll(view, manual = false) {
    if (view !== activeView || view.request || (!manual && !autoRefreshEnabled(view))) return;
    clearTimeout(view.timer);
    const started = performance.now();
    const request = new AbortController();
    view.request = request;
    refreshButton.disabled = true;
    if (!view.data && message.textContent !== text.loading) showMessage(text.loading);
    const isCurrent = () => activeView === view && view.request === request;

    try {
      const primary = fetchJson(view.path, request);
      const environments = view.environment ? refreshEnvironmentList(view, request) : undefined;
      const response = await primary;
      if (!isCurrent()) return;
      const data = normalize(response, view.environment);
      if (view.openDetails && !data.environments.some(({ code }) => pathSegment(code) === view.openDetails)) {
        stopDetailRequests(view);
        view.openDetails = undefined;
      }
      const details = loadDetails(view, data);
      showData(view, data, new Date());
      await Promise.all([details, environments]);
    } catch (error) {
      if (isCurrent()) {
        request.abort();
        stopDetailRequests(view);
        const status = error?.cause;
        showMessage(Number.isInteger(status) ? text.httpError(status) : text.requestError, true);
      }
    } finally {
      if (isCurrent()) {
        view.request = undefined;
        refreshButton.disabled = false;
        if (autoRefreshEnabled(view)) {
          const delay = Math.max(0, pollInterval - (performance.now() - started));
          view.timer = setTimeout(() => poll(view), delay);
        }
      }
    }
  }

  async function refreshEnvironmentList(view, request) {
    const isCurrent = () => activeView === view && view.request === request && !request.signal.aborted;
    try {
      const response = await fetchJson(view.apiBase, request);
      if (!isCurrent()) return;
      const data = normalize(response);
      const previous = snapshots.get(view.apiBase)?.data;
      snapshots.set(view.apiBase, { data, updatedAt: new Date() });
      const hadError = view.environmentListError;
      view.environmentListError = false;
      if (view.data && (hadError || JSON.stringify(previous) !== JSON.stringify(data))) renderResults(view);
    } catch {
      if (!isCurrent() || snapshots.has(view.apiBase)) return;
      view.environmentListError = true;
      if (view.data) renderResults(view);
    }
  }

  function loadDetails(view, data, reuseCached = false) {
    const segment = view.environment || (!panel.hasAttribute("data-collapsed") && view.openDetails);
    if (!segment) return;
    const environment = data.environments.find(({ code }) => pathSegment(code) === segment);
    if (!environment) return;

    const path = `${view.apiBase}/${segment}`;
    const servicesPath = `${path}/services`;
    const requests = [
      loadDetail(view, servicesPath, serviceSnapshots, controller => fetchServices(servicesPath, controller), reuseCached)
    ];
    if (!view.environment && environment.endpoints === undefined) {
      requests.push(loadDetail(view, path, endpointSnapshots, async controller => {
        const detail = normalize(await fetchJson(path, controller), segment);
        return detail.environments[0].endpoints ?? [];
      }, reuseCached));
    }
    return Promise.all(requests);
  }

  function loadDetail(view, path, cache, read, reuseCached) {
    if (reuseCached && cache.has(path)) return;
    const pending = view.detailRequests.get(path);
    if (pending) return pending.promise;

    const controller = new AbortController();
    const promise = read(controller).then(finish, () => finish(null));
    view.detailRequests.set(path, { controller, promise });
    if (!cache.has(path)) view.rendered = undefined;
    return promise;

    function finish(data) {
      if (view !== activeView || view.detailRequests.get(path)?.controller !== controller) return;
      view.detailRequests.delete(path);
      const previous = cache.get(path);
      cache.set(path, data);
      if (JSON.stringify(previous) !== JSON.stringify(data)) renderResults(view);
    }
  }

  async function fetchServices(path, request) {
    const data = await fetchJson(path, request);
    if (!Array.isArray(data)) throw new Error("Expected a service list");
    return data
      .map(service => {
        const { code, name, runnable, availableReplicas, desiredReplicas } = service;
        return { code, name, runnable, availableReplicas, desiredReplicas, status: serviceStatus(service) };
      })
      .sort((a, b) => Number(a.runnable === false) - Number(b.runnable === false));
  }

  function serviceStatus({ availableReplicas, desiredReplicas, runnable }) {
    if (availableReplicas === 0) return "STOPPED";
    if (Number.isInteger(availableReplicas) && availableReplicas === desiredReplicas) return "STARTED";
    if (runnable === false && availableReplicas == null && desiredReplicas == null) return undefined;
    return "PROCESSING";
  }

  function normalize(data, environment) {
    if (!environment && !Array.isArray(data)) throw new Error("Expected an environment list");
    if (environment && data?.code !== decodeURIComponent(environment)) {
      throw new Error("Unexpected environment code");
    }

    const environments = (environment ? [data] : data).map(entry => {
      const { code, name, status, locked, hibernationStatus, cloudPortalDeepLink, locale, timezone, endpoints,
        deploymentConfigurations, dynatraceUrl, loggingUrl } = entry;
      const deploymentConfiguration = Array.isArray(deploymentConfigurations) ? deploymentConfigurations[0] : undefined;
      return { code, name, status, locked, hibernationStatus, cloudPortalDeepLink, locale, timezone,
        deploymentConfiguration, dynatraceUrl, loggingUrl, endpoints: normalizeEndpoints(endpoints) };
    });
    return { environments };
  }

  function normalizeEndpoints(endpoints) {
    if (Array.isArray(endpoints)) {
      return endpoints.map(({ code, name, k8sService, maintenanceMode, externallyMonitorable, access }) => ({
        code, name, k8sService, maintenanceMode, externallyMonitorable, access
      }));
    }
  }

  function showMessage(label, error = false) {
    if (message.textContent !== label) message.textContent = label;
    message.toggleAttribute("data-error", error);
    timestamp.hidden = true;
    results.replaceChildren();
    activeView.data = undefined;
    activeView.rendered = undefined;
    snapshots.delete(activeView.path);
  }

  function showData(view, data, updatedAt) {
    view.data = data;
    snapshots.set(view.path, { data, updatedAt });

    const rendered = JSON.stringify(data);
    timestamp.dateTime = updatedAt.toISOString();
    timestamp.textContent = text.updatedAt(timeFormat.format(updatedAt));
    timestamp.hidden = false;
    message.removeAttribute("data-error");
    message.textContent = "";
    if (rendered === view.rendered) return;

    renderResults(view);
    view.rendered = rendered;
  }

  function lockLabel(locked) {
    if (locked === true) return text.locked;
    if (locked === false) return text.unlocked;
    return text.unknown;
  }

  function renderResults(view) {
    const data = view.data;
    const focusedElement = shadow.activeElement;
    const content = [];
    const environments = [...data.environments];
    if (view.environment) {
      const activeCode = environments[0]?.code;
      const subscriptionEnvironments = snapshots.get(view.apiBase)?.data.environments ?? [];
      environments.push(...subscriptionEnvironments.filter(({ code }) => code !== activeCode));
    }
    if (!view.environment) content.push(element("h3", "section-title", "Environments"));
    content.push(environments.length
      ? cardList(environments.map(environment => environmentCard(view, environment)))
      : element("p", "empty", text.noEnvironments));
    if (view.environmentListError) content.push(element("p", "resource-error", text.environmentsUnavailable));
    results.replaceChildren(...content);

    if (focusedElement?.dataset.detailCode) {
      const buttons = Array.from(results.querySelectorAll("button[data-detail-code]"));
      buttons.find(button => button.dataset.detailCode === focusedElement.dataset.detailCode)?.focus({ preventScroll: true });
    } else if (focusedElement?.href) {
      const links = Array.from(results.querySelectorAll("a[href]"));
      links.find(link => link.href === focusedElement.href)?.focus({ preventScroll: true });
    }
  }

  function cardList(rows, className = "") {
    const list = element("ul", "list");
    if (className) list.classList.add(className);
    list.setAttribute("role", "list");
    list.append(...rows);
    return list;
  }

  function pathSegment(code) {
    if (typeof code !== "string" || !code || code === "." || code === ".." || !code.isWellFormed()) return undefined;
    return encodeURIComponent(code);
  }

  function isSettingKey(key) {
    return key.startsWith(expandedPrefix) || key.startsWith(autoRefreshPrefix);
  }

  async function loadSettings() {
    let saved = {};
    try {
      saved = await chrome.storage.local.get(null);
    } catch {
      settingsMessage.textContent = text.settingsLoadError;
    }
    settings = new Set(Object.keys(saved).filter(key => isSettingKey(key) && saved[key] === true));
    for (const [key, enabled] of changesDuringLoad) {
      if (enabled) settings.add(key);
      else settings.delete(key);
    }
    changesDuringLoad.clear();
  }

  function syncSettings(changes) {
    const view = activeView;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (!isSettingKey(key)) continue;
      const enabled = newValue === true;
      if (!settings) changesDuringLoad.set(key, enabled);
      else if (enabled) settings.add(key);
      else settings.delete(key);
    }
    if (!view) return;
    if (Object.hasOwn(changes, subscriptionKey(view, expandedPrefix))) updateSidebar(view);
    if (Object.hasOwn(changes, subscriptionKey(view, autoRefreshPrefix))) {
      updateAutoRefreshButton(view);
      if (autoRefreshEnabled(view)) poll(view);
      else clearTimeout(view.timer);
    }
  }

  function icon(kind) {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(namespace, "path");
    path.setAttribute("d", iconPaths[kind]);
    svg.append(path);
    return svg;
  }

  function environmentCard(view, environment) {
    const item = element("li", "card");
    const heading = element(view.environment ? "h3" : "h4", "card-name");
    const { code, name: environmentName, locale, timezone } = environment;
    const segment = pathSegment(code);
    const active = Boolean(view.environment && view.environment === segment);
    const name = environmentName || code || text.unknown;
    const codeSuffix = environmentName && code ? ` (${code})` : "";
    const label = name + codeSuffix;
    const locked = lockLabel(environment.locked);
    const url = environmentUrl(view, environment);
    const title = url ? portalLink(url, "environment-link") : element("span", "link environment-link");
    title.title = `${label} · ${locked}`;
    if (url) title.setAttribute("aria-label", `${text.openInPortal(label)} · ${locked}`);
    if (active && url) title.setAttribute("aria-current", "true");
    const dot = element("span", "lock-dot");
    dot.dataset.locked = String(environment.locked);
    dot.setAttribute("aria-hidden", "true");
    const displayName = element("span", "environment-name", name);
    if (codeSuffix) displayName.append(element("span", "code", codeSuffix));
    title.append(dot, element("span", "code environment-code", code || name), displayName);
    if (url) title.append(icon("external"));
    heading.append(title);

    const badges = element("div", "environment-badges");
    const lock = badge(text.lockStatus, locked);
    lock.dataset.locked = String(environment.locked);
    badges.append(
      lock,
      badge("Status", readableStatus(environment.status), "status"),
      badge(text.hibernationStatus, readableStatus(environment.hibernationStatus), "moon")
    );
    item.append(badges, heading);

    const details = element("div", "environment-details");
    const region = [[text.timezone, timezone], ["Locale", locale]]
      .filter(([, value]) => typeof value === "string" && value.trim())
      .map(([label, value]) => `${label}: ${value.trim()}`)
      .join(" - ");
    if (region) details.append(element("p", "environment-region", region));
    const links = environmentQuicklinks(url, environment);
    if (links.childElementCount) details.append(links);
    if (active) details.append(environmentDetailLists(view, environment, segment, url));
    else if (!view.environment && segment) details.append(detailDisclosure(view, environment, segment, url, name));
    item.append(details);
    return item;
  }

  function environmentQuicklinks(base, { deploymentConfiguration, dynatraceUrl, loggingUrl }) {
    const links = element("div", "quicklinks");
    if (base) {
      links.append(labeledLink("Deployment History", appendPath(base, "deployments")));
      const configuration = pathSegment(deploymentConfiguration);
      if (configuration) {
        links.append(labeledLink("Deployment Config", appendPath(base, `deployment-configuration/${configuration}`)));
      }
      links.append(
        labeledLink("WAF Config", appendPath(base, "waf-configuration/edit")),
        labeledLink("Data Backups", appendPath(base, "databackups"))
      );
    }

    for (const [label, value] of [["Dynatrace", dynatraceUrl], ["Logging", loggingUrl]]) {
      const url = externalUrl(value);
      if (url) links.append(labeledLink(label, url, "_blank"));
    }
    return links;
  }

  function externalUrl(value) {
    if (typeof value !== "string") return undefined;
    try {
      const url = new URL(value);
      if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) return url;
    } catch {
      return undefined;
    }
  }

  function detailDisclosure(view, environment, segment, url, name) {
    const expanded = view.openDetails === segment;
    const disclosure = element("div", "detail-disclosure");
    const lists = expanded ? environmentDetailLists(view, environment, segment, url) : element("div");
    lists.id = `environment-details-${segment}`;
    lists.hidden = !expanded;

    const label = expanded ? text.fewerDetails : text.moreDetails;
    const button = element("button", "control detail-toggle");
    button.type = "button";
    button.dataset.detailCode = segment;
    button.setAttribute("aria-label", `${label} · ${name}`);
    button.setAttribute("aria-expanded", String(expanded));
    button.setAttribute("aria-controls", lists.id);
    button.append(label, icon("chevron"));
    button.addEventListener("click", () => {
      stopDetailRequests(view);
      view.openDetails = expanded ? undefined : segment;
      if (view.openDetails) loadDetails(view, view.data);
      renderResults(view);
    });
    disclosure.append(button, lists);
    return disclosure;
  }

  function environmentUrl(view, environment) {
    if (typeof environment.cloudPortalDeepLink === "string" && environment.cloudPortalDeepLink.trim()) {
      try {
        const url = new URL(environment.cloudPortalDeepLink, location.origin);
        if (url.origin === location.origin && url.protocol === location.protocol && !url.username && !url.password) return url;
      } catch {
        // Fall back to the environment route when the API link is malformed.
      }
    }
    const code = pathSegment(environment.code);
    return code && new URL(`${view.environmentsUrl}/${code}`, location.origin);
  }

  function appendPath(base, path) {
    const url = new URL(base);
    url.pathname = `${url.pathname.replace(/\/+$/, "")}/${path}`;
    return url;
  }

  function portalLink(url, className = "", target = "_self") {
    const link = element("a", "link");
    if (className) link.classList.add(className);
    link.href = new URL(url, location.origin).href;
    link.target = target;
    if (target === "_blank") link.rel = "noopener noreferrer";
    return link;
  }

  function badge(label, value, kind) {
    const node = element("span", "badge");
    node.title = `${label}: ${value}`;
    if (kind) node.append(icon(kind));
    node.append(element("span", "", value));
    return node;
  }

  function environmentDetailLists(view, environment, segment, url) {
    const lists = element("div", "environment-detail-lists");
    const path = `${view.apiBase}/${segment}`;
    const headingTag = view.environment ? "h4" : "h5";
    lists.append(
      endpointSection(view, environment, segment, path, headingTag),
      serviceSection(view, `${path}/services`, url, headingTag)
    );
    return lists;
  }

  function endpointSection(view, environment, segment, path, headingTag) {
    const section = element("section", "environment-endpoints");
    section.append(element(headingTag, "section-title", "Endpoints"));
    const endpoints = environment.endpoints ?? (view.environment ? [] : endpointSnapshots.get(path));
    if (!endpoints) {
      if (endpoints === null) section.append(element("p", "resource-error", text.endpointsUnavailable));
      else section.append(element("p", "resource-empty", view.detailRequests.has(path) ? text.loadingEndpoints : text.noEndpoints));
      return section;
    }
    if (!endpoints.length) {
      section.append(element("p", "resource-empty", text.noEndpoints));
      return section;
    }
    const portalPath = `${view.environmentsUrl}/${segment}/endpoints`;
    section.append(cardList(endpoints.map(endpoint => {
      const code = pathSegment(endpoint.code);
      return endpointRow(endpoint, code && `${portalPath}/${code}/edit`);
    }), "resource-list"));
    return section;
  }

  function serviceSection(view, path, url, headingTag) {
    const section = element("section", "environment-services");
    const heading = element("div", "service-heading");
    heading.append(element(headingTag, "section-title", "Services"));
    section.append(heading);
    const services = serviceSnapshots.get(path);
    if (!services) {
      if (services === null) section.append(element("p", "resource-error", text.servicesUnavailable));
      else section.append(element("p", "resource-empty", view.detailRequests.has(path) ? text.loadingServices : text.servicesNotLoaded));
      return section;
    }
    if (services.length === 0) {
      section.append(element("p", "resource-empty", text.noServices));
      return section;
    }

    const running = services.filter(service => service.status === "STARTED").length;
    heading.append(element("p", "service-summary", text.runningServices(running, services.length)));
    section.append(cardList(services.map(service => serviceRow(url, service)), "resource-list"));
    return section;
  }

  function serviceRow(base, service) {
    const row = element("li", "resource-row");
    const code = pathSegment(service.code);
    const url = base && code && appendPath(base, `services/${code}`);
    const content = url ? portalLink(url, "resource-content") : element("div", "resource-content");
    const { name, availableReplicas, desiredReplicas } = service;
    const replicas = `(${availableReplicas ?? "—"} / ${desiredReplicas ?? "—"})`;
    const status = element("span", "badge", service.status ?? text.notRunnable);
    if (service.status) status.dataset.serviceStatus = service.status;
    const meta = element("span", "resource-meta");
    meta.append(status);
    if (url) meta.append(icon("arrow"));
    content.append(element("span", "resource-name", `${name || service.code || text.unknown} ${replicas}`), meta);
    row.append(content);
    return row;
  }

  function endpointRow({ name, k8sService, maintenanceMode, externallyMonitorable, access }, url) {
    const row = element("li", "resource-row endpoint-row");
    const content = url ? portalLink(url, "resource-content") : element("div", "resource-content");
    const label = name || text.unknown;
    const nameWithService = k8sService ? `${label} (${k8sService})` : label;
    if (url) content.title = text.openInPortal(label);
    const meta = element("span", "resource-meta");
    if (externallyMonitorable === true) meta.append(resourceIndicator("eye", text.monitored));
    if (access === "DENY_ALL") meta.append(resourceIndicator("lock", text.ipRestricted));
    if (access === "ALLOW_ALL") meta.append(resourceIndicator("unlock", text.ipOpen));

    let statusLabel = text.unknown;
    if (maintenanceMode === true) statusLabel = text.maintenance;
    else if (maintenanceMode === false) statusLabel = readableStatus("AVAILABLE");
    const status = element("span", "badge", statusLabel);
    if (typeof maintenanceMode === "boolean") status.dataset.maintenance = String(maintenanceMode);
    meta.append(status);
    if (url) meta.append(icon("arrow"));

    content.append(element("span", "resource-name", nameWithService), meta);
    row.append(content);
    return row;
  }

  function resourceIndicator(kind, label) {
    const indicator = element("span", "resource-indicator");
    indicator.title = label;
    indicator.setAttribute("role", "img");
    indicator.setAttribute("aria-label", label);
    indicator.append(icon(kind));
    return indicator;
  }

  function readableStatus(status) {
    if (typeof status !== "string" || !status) return text.unknown;
    if (Object.hasOwn(text.statusValues, status)) return text.statusValues[status];
    if (!/^[A-Z_]+$/.test(status)) return status;
    return status[0] + status.slice(1).toLowerCase().replaceAll("_", " ");
  }
})();
