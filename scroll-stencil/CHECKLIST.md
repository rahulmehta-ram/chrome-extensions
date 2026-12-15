# Scroll Stencil • 2.0.6

Previously Scrolling screenshot tool & screen capture. The page outline and downward arrow represent scrolling capture. Version 2.0.6 updates the loading logo and handles unavailable tabs and receivers. It removes the unsupported container manifest key. This is an unpacked visual revision, independent of the original publisher.

## Listing draft

Scroll Stencil — Capture a scrolling page, a selection, a visible tab area or a window. Open an image in the editor, annotate your capture and save the result. Use My screenshots to revisit local images.

## Installation and checks

- [ ] Extract the ZIP. Open chrome://extensions or edge://extensions, turn on Developer mode and load the directory containing manifest.json. Inspect errors and the background service worker before use.
- [ ] Pin the extension and check 16 and 32 px toolbar icons, 48 px management icon and 128 px artwork. Check legacy 19 and 38 px sizes and high DPI.
- [ ] On a non-sensitive test page, check Selected Area, drag handles, resize, cancel, copy and capture. Test near the page edges and at 125% zoom.
- [ ] Test Full Page on a long page. Check progress, stop, fixed headers and seams. Compare Visible Part with the current viewport.
- [ ] Test Whole Screen & Window, including cancellation and denied access. Check restricted pages and iframe selection.
- [ ] Open Editor, drop a local file, annotate, crop, undo, redo, resize, save and export. Check the resulting pixels and filename.
- [ ] Check My screenshots, preview and deletion with a disposable image. Change Options and shortcuts, reopen and verify persistence.
- [ ] Check dialogs, notices, feedback, clipboard, downloads, keyboard focus, contrast, long localized strings and the legacy dark popup. Ensure ordinary pages are unaffected.
- [ ] If exposed by this build, verify recording, camera, microphone, notification, video history and uploads on a test account. Confirm sharing destinations before sending anything.

## Review before use

The original service worker and content scripts are minified. This is not a security audit. Original broad site access, desktop capture, scripting, unlimited storage, optional downloads, OAuth configuration and third-party integrations remain. Unpacked extension IDs may affect authorization. Service references identify the actual provider. The original manifest lists camera.html, camera-embed.html and images/success.gif, which were absent in the supplied ZIP. No substitutes were added.

The original Chrome Web Store verification metadata is excluded from the modified unpacked build. Original third-party notices are retained. No project-wide license granting redistribution was found. Verify rights before publishing. The store listing is a draft only.

## Changes and hooks

The manifest, locale branding, HTML titles, icons and styling changed. Only display strings changed in the option, feedback and edit bundles. See neubrutalism.css and stylesheets/selected.css. Keep #app, #edit-page, #selected, #visible, #entire, #desktop, .short-cut-tip, #dropZone, #image_file and the #awesome_screenshot_* overlay IDs intact. The popup was checked with simulated APIs. Real capture, account flows and full accessibility conformance require manual verification.
