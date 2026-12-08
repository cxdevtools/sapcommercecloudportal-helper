# SAP Commerce Cloud Environment Status

This Chrome extension adds a collapsible sidebar beside the SAP Commerce Cloud Portal. The sidebar appears when you select a subscription, and the portal resizes to fit beside it.

- At the subscription level, the sidebar shows the name, technical code, status, and lock status of every environment.
- On an environment detail page, the sidebar shows the selected environment and its endpoints, including maintenance mode, external monitoring, and IP access. The monitoring status appears when external monitoring is enabled.
- Collapse or expand the sidebar using the button in the divider. The CXDEV Tools logo appears at the top in both states. On an environment detail page, the divider shows the lock status even when collapsed. The dot is red when locked, green when unlocked, and gray when the status is unknown.
- The link icons open the environment or endpoint edit page in the same tab.
- Use the eye icon next to an endpoint name to hide or show it. Hidden endpoints appear in a compact list at the bottom under **Hidden** (**Ausgeblendet** in German). Chrome saves the setting locally for each combination of subscription, environment, and endpoint.
- The sidebar fetches data when you open or switch subscriptions or environments, then every 15 seconds. Chrome may extend this interval in background tabs. The status refreshes as soon as you return to the tab.

The extension uses your existing SAP portal session to make read-only GET requests to the same domain.

The sidebar uses German when the browser's locale is German and English for all other locales. The timestamp follows the browser's locale.

## Load the extension in Chrome

1. In Chrome 120 or later, open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the project folder containing `manifest.json`.
3. Open or reload the [SAP Commerce Cloud Portal](https://portal.commerce.ondemand.com/) and select a subscription.
