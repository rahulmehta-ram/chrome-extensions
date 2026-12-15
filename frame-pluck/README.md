# Frame Pluck

Copy English text from a paused video in desktop Chrome. Recognition runs on your device. No account, subscription, or external OCR service is required.

[Download Frame Pluck v1.0.2](https://raw.githubusercontent.com/rahulmehta-ram/chrome-extensions/main/downloads/frame-pluck-v1.0.2.zip)

## Install

1. Extract the ZIP and keep the folder on your computer.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click **Load unpacked** and select the **frame-pluck** folder containing manifest.json.
4. Pin Frame Pluck from Chrome's Extensions menu.

## Use

Pause a video, click Frame Pluck, and drag a box around text in the preview. Review the result and click **Copy text** before closing the popup. Reopen it for a fresh capture.

The extension captures the visible tab when opened and writes text to the clipboard when you click Copy. Protected video may appear black. Some managed browsers restrict unpacked extensions.

## License

Apache 2.0. See LICENSE.txt and NOTICE.txt for bundled OCR software and model credits.

## Version 1.0.2

Loads the original OCR engine from a bundled WebAssembly file so recognition works with the existing security policy.

## Version 1.0.1

Frame Pluck was previously called Frame Copy. This version changes the branding, popup styling, selection colors, and icon. The local recognition engine and permissions are unchanged. The SVG and PNG icons use a letter T inside selection corners.

## Store listing

**Frame Pluck** — Select English text in a paused video, edit it and copy it. Frame Pluck reads the image on your device.

Open the popup on the frame you want. Drag around captions, a slide, or a label. Check the recognized words, correct any mistakes, and copy them to your clipboard. English recognition works offline.

## Test checklist

- [ ] Extract the ZIP. Load the frame-pluck directory in Chrome or Edge using Developer mode. Check for errors and confirm only activeTab and clipboardWrite in manifest.json.
- [ ] Check the toolbar at 16 and 32 px and inspect icons/48.png and icons/128.png at actual size. Confirm the black T and four corners stay distinct.
- [ ] Pause a video. Open the popup and drag around English words in both directions. Check that selection edges match at different zoom levels.
- [ ] Check the tiny selection warning, blank selection, second selection, and a new capture after reopening.
- [ ] Disconnect after loading a page. Confirm recognition still works. Edit the result, clear it, then type again. Check Copy availability and paste the copied result in a text editor.
- [ ] Check keyboard focus, hover, pressed state, long results, and the manual copy prompt if clipboard access fails.
- [ ] Check the capture error on an unsupported page and inspect the popup for clipping on your device.

## Maintenance

The first canvas, textarea, span (status), and button in read.html are the hooks for read.js. Keep the minified Tesseract scripts, compiled core, and English data together. Check capture and clipboard behavior in a real extension popup before store submission.
