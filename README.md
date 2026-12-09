# SAP Commerce Cloud Environment Status

This Chrome extension adds a collapsible sidebar beside the SAP Commerce Cloud Portal. The sidebar appears when you select a subscription, and the portal resizes to fit beside it.

- At the subscription level, each environment card shows its lock, status, and hibernation badges above the name, plus links to Services and Data Backups. Select **More details** to open and load the Services list for one environment at a time.
- On an environment detail page, Services are always expanded inside the environment card. Endpoint cards below it show maintenance mode, external monitoring, and IP access. The monitoring status appears when external monitoring is enabled.
- Service rows link to the portal and show available and desired replicas. Zero available replicas means **STOPPED**. Matching replica counts means **STARTED** when available replicas are above zero. Other replica counts show **PROCESSING**. Services marked as non-runnable appear last and show **Not runnable** when both replica counts are missing.
- Use the toggle on the sidebar’s left edge to collapse or expand it. It starts collapsed and remembers its state for each subscription. In the 48-pixel collapsed sidebar, each environment code links to its portal page. The dot is red when locked, green when unlocked, or gray when the status is unknown.
- Open **About** (**Über** in German) from the info icon for links to other CXDEV Tools extensions, GitHub, and GitHub Sponsors.
- Use the eye icon next to an endpoint name to hide or show it. Hidden endpoints appear in a compact list at the bottom under **Hidden** (**Ausgeblendet** in German). Chrome saves the setting locally for each combination of subscription, environment, and endpoint.
- **Refresh** loads data manually. **Auto refresh** is off by default and can be enabled for each subscription. When enabled, it runs every 15 seconds and when you switch environments or return to the tab. The sidebar loads data when you open a view for the first time.

The extension uses your existing SAP portal session to make read-only GET requests to the same domain.

The sidebar uses German when the browser's locale is German and English for all other locales. The timestamp follows the browser's locale.

## Load the extension in Chrome

1. In Chrome 120 or later, open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the project folder containing `manifest.json`.
3. Open or reload the [SAP Commerce Cloud Portal](https://portal.commerce.ondemand.com/) and select a subscription.
