# Night Paper 1.0.0

Independent MIT-licensed dark mode for desktop Chrome. No build, external libraries, online configuration, redirects, accounts or analytics. No Dark Reader code or assets are bundled.

## Start

Extract the ZIP. Enable Developer mode at chrome://extensions and choose Load unpacked. Select the night-paper directory. Refresh existing tabs. Disable other color extensions such as Dusk Dial to avoid conflicting styles.

Choose Always on, Off, Follow device or Schedule. Schedule uses the local clock, crosses midnight and treats equal times as all day. A site override takes priority over the global setting and existing dark theme detection. Select Use global setting to remove it. Reset global settings preserves your site choices.

## Design and privacy

settings.js defines the clock and defaults. theme.js applies a removable CSS stylesheet to each regular HTTP or HTTPS top-level page. It follows device color changes and checks common page theme attributes. popup.js stores preferences and host overrides in chrome.storage.local. activeTab identifies the current host when the toolbar is clicked. Automatic styling requires Chrome's access to regular websites. No browsing history or page content is saved. The extension makes no web requests. Sites can still load their own resources.

The style rules target common HTML. Custom components, frames, image backgrounds and complex layouts may look different. Brightness and contrast changes affect media too and can affect positioning of fixed elements. Choose Leave unchanged for incompatible sites. Browser settings, protected pages and the Chrome Web Store cannot be themed.

## Verification

- Load unpacked, refresh a light site and check the 16, 32, 48 and 128 px icons.
- Switch palettes, adjust sliders, reset and reopen. Check the site override on two hosts.
- Check a native dark page, follow-device changes and an overnight interval.
- Confirm disabling restores the original page. Inspect the extension network log offline.

Chromium tests with simulated extension APIs covered popup controls, overnight scheduling, dark detection, override precedence and style removal. Full installation and live site compatibility need manual verification.
