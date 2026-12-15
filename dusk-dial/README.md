# Dusk Dial

Adjust website brightness, contrast, sepia, grayscale and fonts. Use a per-site theme, follow your system appearance or set a schedule.

[Download Dusk Dial 4.9.135](https://raw.githubusercontent.com/rahulmehta-ram/chrome-extensions/main/downloads/dusk-dial-v4.9.135.zip) · [Popup preview](https://github.com/rahulmehta-ram/chrome-extensions/blob/main/previews/dusk-dial.png)

## Installation

Extract the ZIP. Open `chrome://extensions`, enable Developer mode and click **Load unpacked**. Select the **dusk-dial** folder containing manifest.json. Pin the crescent icon. Disable any other color-changing extensions while testing and refresh existing tabs.

## About this build

Dusk Dial is an independent visual modification of [Dark Reader 4.9.135](https://github.com/darkreader/darkreader/tree/v4.9.135) by Alexander Shutau. Copyright © 2026 Dark Reader Ltd. See [MIT license](LICENSE) and [font license](ui/assets/fonts/LICENSE.txt). The original version number is retained. The black crescent indicates active mode and an outlined disc indicates inactive mode. The shared stylesheet is in ui/neubrutalism.css.

The original site access and content scripts let the extension change website colors in pages and frames. Alarms, storage, scripting and font settings are required. Context menus are optional. The upstream help, donations, news, support, mobile and configuration links still point to their original destinations. No account or purchase rights transfer with this modification.

## Verification checklist

- [ ] Load unpacked in Chrome 106 or newer. Check the extension error log and inspect icons at 16, 19, 32, 38 and 48 px plus the 128 px image.
- [ ] Use On and Off and Alt+Shift+D on a regular website. Verify the toolbar icon changes and the page returns to its original colors.
- [ ] Try light and dark modes, brightness, contrast, sepia, grayscale, reset, custom fonts, text stroke and all four rendering engines.
- [ ] Test site lists, per-site overrides, Alt+Shift+A, already-dark sites, embedded frames and PDF settings.
- [ ] Check system, time and location automation. Restart Chrome and check saved settings, sync, shortcuts and optional context menus.
- [ ] Check the classic and preview popups, settings tabs, dialogs, keyboard focus, high zoom and longer translations. Inspect the developer tools and CSS editor on a test site.
- [ ] Verify upstream links and any account-dependent integration before relying on them.

## Maintenance

Keep the UI hooks .js-search and .color-dropdown__picker, the dr_active icon paths in background/index.js and the original darkreader identifiers used by the page scripts. The locale descriptions are packaged copy. No browser store listing was submitted.
