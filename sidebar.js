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
      noEndpoints: "Keine Endpoint-Daten verfügbar.",
      hidden: "Ausgeblendet",
      visibilityLoadError: "Ausgeblendete Endpoints konnten nicht geladen werden.",
      visibilitySaveError: "Sichtbarkeit konnte nicht gespeichert werden.",
      hideEndpoint: name => `${name} ausblenden`,
      showEndpoint: name => `${name} einblenden`,
      openInPortal: name => `${name} im Portal öffnen`,
      lockStatus: "Sperrstatus",
      locked: "Gesperrt",
      unlocked: "Nicht gesperrt",
      unknown: "Unbekannt",
      maintenanceMode: "Wartungsmodus",
      monitored: "Überwacht",
      monitoringStatus: "Monitoringstatus",
      ipAccess: "IP-Zugriff",
      ipAccessValues: {
        DENY_ALL: "Nur freigegebene IPs",
        ALLOW_ALL: "Offen (außer gesperrte IPs)"
      },
      statusValues: { AVAILABLE: "Verfügbar", ON: "An", OFF: "Aus" },
      yes: "Ja",
      no: "Nein"
    },
    en: {
      collapseSidebar: "Collapse status sidebar",
      expandSidebar: "Expand status sidebar",
      loading: "Loading status …",
      httpError: status => `Status unknown · SAP API returned HTTP ${status}.`,
      requestError: "Status unknown · Could not reach the SAP API.",
      updatedAt: time => `As of ${time}`,
      noEnvironments: "No environments found.",
      noEndpoints: "No endpoint data available.",
      hidden: "Hidden",
      visibilityLoadError: "Could not load hidden endpoints.",
      visibilitySaveError: "Could not save visibility.",
      hideEndpoint: name => `Hide ${name}`,
      showEndpoint: name => `Show ${name}`,
      openInPortal: name => `Open ${name} in the portal`,
      lockStatus: "Lock status",
      locked: "Locked",
      unlocked: "Unlocked",
      unknown: "Unknown",
      maintenanceMode: "Maintenance mode",
      monitored: "Monitored",
      monitoringStatus: "Monitoring status",
      ipAccess: "IP access",
      ipAccessValues: {
        DENY_ALL: "Only allowed IPs",
        ALLOW_ALL: "Open (except blocked IPs)"
      },
      statusValues: { AVAILABLE: "Available", ON: "On", OFF: "Off" },
      yes: "Yes",
      no: "No"
    }
  };
  const text = translations[language];
  const visibilityPrefix = "hidden-endpoint:";
  const changesDuringLoad = new Map();
  const pendingVisibilityChanges = new Set();
  const iconPaths = {
    link: "M10 13a4 4 0 0 0 6 0l3-3a4 4 0 1 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 1 0 6 6l2-2",
    eye: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    eyeOff: "M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6.5 6.5C3.5 8.3 2 12 2 12s3.5 6 10 6a10 10 0 0 0 5.5-1.6M10 6.2a10 10 0 0 1 2-.2c6.5 0 10 6 10 6a14 14 0 0 1-1.6 2.2"
  };
  let activeView;
  let hiddenEndpoints;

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
    }
  `);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, portalLayout];

  const shadow = host.attachShadow({ mode: "open" });
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    :host {
      all: initial;
      display: block;
      color: #17283e;
      font: 14px/1.45 system-ui, sans-serif;
    }

    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }

    .dock { display: flex; height: 100dvh; }

    .divider {
      display: flex;
      flex-direction: column;
      width: 20px;
      border-inline-start: 1px solid #c9d6e5;
      background: #edf2f7;
    }

    .divider-logo {
      display: block;
      width: 100%;
      height: 24px;
      padding-block: 2px;
      object-fit: contain;
      border-bottom: 1px solid #dce5ef;
    }

    .lock-indicator {
      display: grid;
      place-items: center;
      height: 26px;
      border-bottom: 1px solid #dce5ef;
    }
    .lock-indicator::before {
      content: "";
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #667789;
    }
    .lock-indicator[data-locked="true"]::before { background: #b42318; }
    .lock-indicator[data-locked="false"]::before { background: #20734a; }

    .toggle {
      display: grid;
      place-items: center;
      width: 100%;
      min-height: 32px;
      padding: 0;
      border: 0;
      border-bottom: 1px solid #dce5ef;
      background: transparent;
      color: #506177;
      cursor: pointer;
    }
    .toggle:hover { background: #e5edf6; color: #103c6b; }
    .toggle:focus-visible { outline: 2px solid #103c6b; outline-offset: -4px; }
    .toggle::before {
      content: "";
      width: 6px;
      height: 6px;
      border: solid currentColor;
      border-width: 2px 2px 0 0;
      transform: translateX(-2px) rotate(45deg);
    }
    .toggle[aria-expanded="false"]::before {
      transform: translateX(2px) rotate(-135deg);
    }

    .panel {
      display: flex;
      flex-direction: column;
      width: min(340px, 42vw);
      border-inline-start: 1px solid #dce5ef;
      background: #f3f6fa;
      overflow: hidden;
    }

    .header {
      display: flex;
      align-items: flex-start;
      gap: 5px;
      padding: 8px 12px 9px 7px;
      border-bottom: 1px solid #dce5ef;
      background: #fff;
    }
    .header-logo { flex: 0 0 34px; width: 34px; height: 34px; }
    .header-copy { min-width: 0; overflow-wrap: anywhere; }
    .title { margin: 0; font-size: 15px; }
    .view-title { color: #506177; font-size: 12px; }
    .timestamp { display: block; color: #506177; font-size: 12px; }
    .message { margin: 0; padding: 14px 15px; color: #506177; }
    .message:empty { display: none; }
    .message[data-error] { color: #8d291f; }

    .results {
      min-height: 0;
      overflow: auto;
      overscroll-behavior: contain;
      padding: 12px;
    }
    .results:empty { display: none; }
    .list { display: grid; gap: 9px; margin: 0; padding: 0; list-style: none; }
    .card { padding: 10px 12px; border: 1px solid #dce5ef; border-radius: 8px; background: #fff; }
    .card-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; }
    .heading-group { display: inline-flex; min-width: 0; align-items: center; gap: 2px; }
    .card-name { margin: 0; font-size: 14px; overflow-wrap: anywhere; }
    .code {
      color: #506177;
      font: 12px/1.4 ui-monospace, monospace;
      overflow-wrap: anywhere;
    }
    .icon-control {
      display: inline-grid;
      flex: 0 0 24px;
      place-items: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: #506177;
      cursor: pointer;
    }
    .icon-control:hover { background: #e5edf6; color: #103c6b; }
    .icon-control:focus-visible { outline: 2px solid #103c6b; outline-offset: -2px; }
    .icon-control svg { width: 14px; height: 14px; }

    .fields { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 5px 12px; margin: 8px 0 0; font-size: 12px; }
    .fields dt { color: #506177; }
    .fields dd { margin: 0; overflow-wrap: anywhere; }
    .badge { display: inline-block; padding: 1px 7px; border-radius: 4px; background: #edf1f6; font-weight: 650; }
    .badge[data-locked="true"] { color: #8d291f; background: #fce9e5; }
    .badge[data-locked="false"] { color: #185e40; background: #e2f4e9; }
    .section-title { margin: 14px 0 7px; font-size: 13px; }
    .hidden-list { display: block; }
    .hidden-row { padding: 1px 2px; border-bottom: 1px solid #dce5ef; color: #506177; }
    .hidden-row:last-child { border-bottom: 0; }
    .hidden-row .card-name { font-size: 12px; font-weight: 500; }
    .visibility-message { margin: 0; padding: 0 15px 10px; color: #8d291f; font-size: 12px; }
    .visibility-message:empty { display: none; }
    .empty { margin: 0; color: #506177; }

    @media (max-width: 640px) {
      .results { padding: 6px; }
      .card { padding-inline: 8px; }
      .fields { grid-template-columns: minmax(0, 1fr); gap: 1px; }
      .fields dd + dt { margin-top: 5px; }
    }
  `);
  shadow.adoptedStyleSheets = [styles];

  const logoUrl = chrome.runtime.getURL("icons/icon48.png");
  const dividerLogo = element("img", "divider-logo");
  dividerLogo.alt = brandName;
  dividerLogo.src = logoUrl;
  const dock = element("div", "dock");
  const divider = element("div", "divider");
  const lockIndicator = element("span", "lock-indicator");
  lockIndicator.setAttribute("role", "img");
  lockIndicator.hidden = true;
  const toggle = element("button", "toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-controls", "status-panel");
  divider.append(dividerLogo, lockIndicator, toggle);

  const panel = element("aside", "panel");
  panel.id = "status-panel";
  panel.setAttribute("aria-labelledby", "status-title");
  const header = element("header", "header");
  const headerLogo = element("img", "header-logo");
  headerLogo.alt = "";
  headerLogo.src = logoUrl;
  const headerCopy = element("div", "header-copy");
  const title = element("h2", "title", brandName);
  title.id = "status-title";
  const viewTitle = element("div", "view-title");
  const timestamp = element("time", "timestamp");
  timestamp.hidden = true;
  headerCopy.append(title, viewTitle, timestamp);
  header.append(headerLogo, headerCopy);

  const message = element("p", "message");
  message.setAttribute("role", "status");
  const visibilityMessage = element("p", "visibility-message");
  visibilityMessage.setAttribute("role", "status");
  const results = element("div", "results");
  panel.append(header, message, results, visibilityMessage);
  dock.append(divider, panel);
  shadow.append(dock);
  setCollapsed(false);

  toggle.addEventListener("click", () => setCollapsed(!panel.hidden));
  chrome.storage.local.onChanged.addListener(syncEndpointVisibility);
  loadEndpointVisibility();
  window.navigation.addEventListener("currententrychange", syncView);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && activeView && !activeView.request) {
      poll(activeView);
    }
  });
  syncView();

  function element(tag, className = "", label = "") {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = label;
    return node;
  }

  function setCollapsed(collapsed) {
    panel.hidden = collapsed;
    dividerLogo.hidden = !collapsed;
    const label = collapsed ? text.expandSidebar : text.collapseSidebar;
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }

  function syncView() {
    // Narrow the subscription-wide view only on the commerce-cloud environment route.
    const [subscription, environment] = portalRoute(location.pathname);
    const path = subscription && `/v1/subscriptions/${subscription}/environments${environment ? `/${environment}` : ""}`;
    if (path === activeView?.path) return;

    if (activeView) {
      clearTimeout(activeView.timer);
      activeView.request?.abort();
    }
    if (!path) {
      activeView = undefined;
      host.remove();
      return;
    }

    const environmentsUrl = `/subscription/${subscription}/applications/commerce-cloud/environments`;
    const environmentUrl = environment && `${environmentsUrl}/${environment}`;
    activeView = { path, environment, environmentsUrl, environmentUrl };
    viewTitle.textContent = environment ? "Environment" : "Environments";
    visibilityMessage.textContent = "";
    showMessage(text.loading);
    if (!host.isConnected) document.body.append(host);
    poll(activeView);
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

  async function poll(view) {
    clearTimeout(view.timer);
    const started = performance.now();
    const request = new AbortController();
    view.request = request;

    try {
      const response = await fetch(new URL(view.path, location.origin), {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        redirect: "error",
        headers: { Accept: "application/json" },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(requestTimeout)])
      });

      if (!response.ok) {
        if (activeView === view) {
          showMessage(text.httpError(response.status), true);
        }
        return;
      }

      const data = await response.json();
      if (activeView === view) showData(view, normalize(data, view.environment));
    } catch {
      if (activeView === view) showMessage(text.requestError, true);
    } finally {
      if (activeView === view) {
        view.request = undefined;
        const delay = Math.max(0, pollInterval - (performance.now() - started));
        view.timer = setTimeout(() => poll(view), delay);
      }
    }
  }

  function normalize(data, environment) {
    if (!environment && !Array.isArray(data)) throw new Error("Expected an environment list");
    if (environment && data?.code !== decodeURIComponent(environment)) {
      throw new Error("Unexpected environment code");
    }

    const environments = (environment ? [data] : data).map(({ code, name, status, locked }) => ({
      code, name, status, locked
    }));
    const endpoints = environment && Array.isArray(data.endpoints)
      ? data.endpoints.map(({ code, name, maintenanceMode, externallyMonitorable, externalMonitoringStatus, access }) => ({
        code, name, maintenanceMode, externallyMonitorable, externalMonitoringStatus, access
      }))
      : [];
    return { environments, endpoints };
  }

  function showMessage(label, error = false) {
    updateLockIndicator(activeView);
    if (message.textContent !== label) message.textContent = label;
    message.toggleAttribute("data-error", error);
    timestamp.hidden = true;
    results.replaceChildren();
    activeView.data = undefined;
    activeView.rendered = undefined;
  }

  function showData(view, data) {
    updateLockIndicator(view, data.environments[0]?.locked);
    view.data = data;
    if (view.environment && !hiddenEndpoints) return;

    const rendered = JSON.stringify(data);
    const now = new Date();
    timestamp.dateTime = now.toISOString();
    timestamp.textContent = text.updatedAt(timeFormat.format(now));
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

  function updateLockIndicator(view, locked) {
    lockIndicator.hidden = !view.environment;
    if (!view.environment) return;

    const label = lockLabel(locked);
    if (lockIndicator.title === label) return;
    lockIndicator.dataset.locked = typeof locked === "boolean" ? String(locked) : "unknown";
    lockIndicator.title = label;
    lockIndicator.setAttribute("aria-label", label);
  }

  function renderResults(view) {
    const data = view.data;
    const focusedKey = shadow.activeElement?.dataset.endpointKey;
    if (data.environments.length === 0) {
      results.replaceChildren(element("p", "empty", text.noEnvironments));
    } else {
      results.replaceChildren(cardList(data.environments.map(environment => environmentCard(view, environment))));
    }
    if (!view.environment) return;

    results.append(element("h3", "section-title", "Endpoints"));
    if (data.endpoints.length === 0) {
      results.append(element("p", "empty", text.noEndpoints));
      return;
    }

    const visible = [];
    const hidden = [];
    for (const endpoint of data.endpoints) {
      const code = pathSegment(endpoint.code);
      const url = code && `${view.environmentUrl}/endpoints/${code}/edit`;
      const key = url && visibilityKey(view, code);
      const isHidden = key && hiddenEndpoints.has(key);
      const control = key && visibilityButton(view, endpoint, key, isHidden);
      const heading = cardHeading(endpoint, "h4", url, control);

      if (isHidden) {
        const row = element("li", "hidden-row");
        row.append(heading);
        hidden.push(row);
      } else {
        visible.push(endpointCard(endpoint, heading));
      }
    }

    if (visible.length) results.append(cardList(visible));
    if (hidden.length) {
      const list = cardList(hidden);
      list.classList.add("hidden-list");
      results.append(element("h3", "section-title", text.hidden), list);
    }

    if (focusedKey) {
      const button = Array.from(results.querySelectorAll("button")).find(node => node.dataset.endpointKey === focusedKey);
      button?.focus({ preventScroll: true });
    }
  }

  function cardList(rows) {
    const list = element("ul", "list");
    list.setAttribute("role", "list");
    list.append(...rows);
    return list;
  }

  function pathSegment(code) {
    if (typeof code !== "string" || !code || code === "." || code === ".." || !code.isWellFormed()) return undefined;
    return encodeURIComponent(code);
  }

  function visibilityKey(view, endpointSegment) {
    return `${visibilityPrefix}${view.environmentUrl}/${endpointSegment}`;
  }

  async function loadEndpointVisibility() {
    let saved = {};
    let failed = false;
    try {
      saved = await chrome.storage.local.get(null);
    } catch {
      failed = true;
    }
    hiddenEndpoints = new Set(Object.keys(saved).filter(key => key.startsWith(visibilityPrefix) && saved[key] === true));
    for (const [key, isHidden] of changesDuringLoad) {
      if (isHidden) hiddenEndpoints.add(key);
      else hiddenEndpoints.delete(key);
    }
    changesDuringLoad.clear();
    if (activeView?.environment) {
      if (failed) visibilityMessage.textContent = text.visibilityLoadError;
      if (activeView.data) showData(activeView, activeView.data);
    }
  }

  function syncEndpointVisibility(changes) {
    const view = activeView;
    const viewPrefix = view?.environment && visibilityKey(view, "");
    let redraw = false;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (!key.startsWith(visibilityPrefix)) continue;
      const isHidden = newValue === true;
      if (!hiddenEndpoints) changesDuringLoad.set(key, isHidden);
      else if (isHidden) hiddenEndpoints.add(key);
      else hiddenEndpoints.delete(key);
      if (viewPrefix && key.startsWith(viewPrefix)) redraw = true;
    }
    if (redraw && hiddenEndpoints && view.data) renderResults(view);
  }

  function visibilityButton(view, endpoint, key, isHidden) {
    const button = element("button", "icon-control");
    const name = endpoint.name || endpoint.code;
    const label = isHidden ? text.showEndpoint(name) : text.hideEndpoint(name);
    button.type = "button";
    button.dataset.endpointKey = key;
    setIcon(button, isHidden ? "eye" : "eyeOff", label);
    button.addEventListener("click", async () => {
      if (pendingVisibilityChanges.has(key)) return;
      pendingVisibilityChanges.add(key);
      visibilityMessage.textContent = "";
      try {
        if (isHidden) await chrome.storage.local.remove(key);
        else await chrome.storage.local.set({ [key]: true });
      } catch {
        if (activeView === view) visibilityMessage.textContent = text.visibilitySaveError;
      } finally {
        pendingVisibilityChanges.delete(key);
      }
    });
    return button;
  }

  function setIcon(control, kind, label) {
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
    control.setAttribute("aria-label", label);
    control.title = label;
    control.append(svg);
  }

  function environmentCard(view, environment) {
    const lock = element("span", "badge", lockLabel(environment.locked));
    if (typeof environment.locked === "boolean") lock.dataset.locked = String(environment.locked);
    const code = pathSegment(environment.code);
    const url = code && `${view.environmentsUrl}/${code}`;
    return card(cardHeading(environment, "h3", url), [
      ["Status", readableStatus(environment.status)],
      [text.lockStatus, lock]
    ]);
  }

  function endpointCard(endpoint, heading) {
    const access = Object.hasOwn(text.ipAccessValues, endpoint.access) ? text.ipAccessValues[endpoint.access] : text.unknown;
    const fields = [
      [text.maintenanceMode, yesNo(endpoint.maintenanceMode)],
      [text.monitored, yesNo(endpoint.externallyMonitorable)]
    ];
    if (endpoint.externallyMonitorable === true) {
      fields.push([text.monitoringStatus, readableStatus(endpoint.externalMonitoringStatus)]);
    }
    fields.push([text.ipAccess, access]);
    return card(heading, fields);
  }

  function cardHeading({ name, code }, headingTag, url, control) {
    const heading = element("div", "card-heading");
    const nameGroup = element("div", "heading-group");
    nameGroup.append(element(headingTag, "card-name", name || code || text.unknown));
    if (control) nameGroup.append(control);
    heading.append(nameGroup);

    const codeGroup = element("div", "heading-group");
    if (code && name && code !== name) codeGroup.append(element("code", "code", code));
    if (url) {
      const link = element("a", "icon-control");
      link.href = new URL(url, location.origin).href;
      link.target = "_self";
      setIcon(link, "link", text.openInPortal(name || code));
      codeGroup.append(link);
    }
    if (codeGroup.hasChildNodes()) heading.append(codeGroup);
    return heading;
  }

  function card(heading, fields) {
    const item = element("li", "card");
    const values = element("dl", "fields");
    for (const [label, value] of fields) {
      const entry = element("dd");
      entry.append(value);
      values.append(element("dt", "", label), entry);
    }
    item.append(heading, values);
    return item;
  }

  function readableStatus(status) {
    if (typeof status !== "string" || !status) return text.unknown;
    if (Object.hasOwn(text.statusValues, status)) return text.statusValues[status];
    if (!/^[A-Z_]+$/.test(status)) return status;
    return status[0] + status.slice(1).toLowerCase().replaceAll("_", " ");
  }

  function yesNo(value) {
    if (value === true) return text.yes;
    if (value === false) return text.no;
    return text.unknown;
  }
})();
