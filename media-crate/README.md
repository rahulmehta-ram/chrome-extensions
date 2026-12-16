# Media Crate 1.0.0

Independent MIT-licensed Chrome extension. The source files in this folder are the complete application. No build step, third-party libraries, accounts, analytics or backend.

## Quick start

1. Extract the ZIP. In chrome://extensions enable Developer mode and choose Load unpacked. Select the media-crate folder containing manifest.json.
2. Click the toolbar icon on a page you have permission to use. In the new tab click Scan page, or add local files or a folder. You can also drag files into the tab.
3. Filter by name or type. All added items start selected. To save only matches, click Deselect all and then Select visible. Check the total, choose a prefix and click Save ZIP.
4. Clear crate or close the tab to discard the in-memory collection. Saved archives remain on disk.

## Privacy and limits

Only activeTab and scripting are requested. The scanner runs on demand in the original tab's main frame. It reads already loaded HTML images through canvas and saves still PNG copies at their browser-reported natural dimensions. It never requests a media URL. The site itself may use the network independently. Chrome internal pages, cross-origin images without canvas permission, streaming video, CSS backgrounds, unloaded items and frames are outside the scanner's scope. The scanner may include unrelated images. Review before exporting.

A scan accepts up to 100 images, 12 megapixels each and 16 million total data URL characters. Import local PNG, JPEG, AVIF, GIF, BMP, WebP, MP4, WebM, MOV and M4V files to preserve the original bytes. The collection holds up to 500 files or 256 MiB. Browser codec support determines previews. SHA-256 removes identical files. ZIP entries use numbered filenames. Only share media you have rights to distribute.

## Manual checks

- Load unpacked, check the icon at 16, 32, 48 and 128 px, then open from a normal page.
- Scan twice, check duplicate counts and try a restricted page. Verify no outbound requests from the extension.
- Disconnect the network, import a folder with images and videos and try drag and drop. Check filtering, keyboard navigation and the selected count.
- Export, unzip and compare the originals. Clear the collection and check that saving is disabled.

Local Chromium tests used a simulated scripting API. Live store pages and toolbar activation still need manual verification.
