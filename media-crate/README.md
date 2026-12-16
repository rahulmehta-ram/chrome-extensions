# Media Crate 2.0.0

Independent MIT-licensed Chrome extension. The source files in this folder are the complete application. No build step, third-party libraries, accounts, analytics or backend.

## Quick start

1. Extract the ZIP. In chrome://extensions enable Developer mode and choose Load unpacked. Select the media-crate folder containing manifest.json.
2. Click the toolbar icon on a page you have permission to use. Keep the product visible and choose Scan product images. Wait for the results tab. For a new angle, change the product view and repeat from the toolbar. Open files only skips scanning. You can also drag files into the tab.
3. Filter by name or type. All added items start selected. To save only matches, click Deselect all and then Select only visible. Check the total, choose a prefix and click Save ZIP.
4. Clear crate or close the tab to discard the in-memory collection. Saved archives remain on disk.

## Privacy and limits

Only activeTab and scripting are requested. The scanner runs on demand in the original tab's main frame. It saves readable loaded images at their natural dimensions as still PNGs. For blocked images or CSS backgrounds it can capture the visible tab and crop the displayed rectangles locally. Only the crops are offered for export. Files named crop are screen resolution and may include overlays or partial images. Check them before saving. Rescan loaded images only retries canvas extraction. It never requests a media URL. The site itself may use the network independently. Chrome internal pages, offscreen blocked images, streaming video, unloaded items and frames are outside the scanner's scope. The scanner may include unrelated images. Review before exporting.

A scan accepts up to 100 images, 12 megapixels each and 16 million total data URL characters. Import local PNG, JPEG, AVIF, GIF, BMP, WebP, MP4, WebM, MOV and M4V files to preserve the original bytes. The collection holds up to 500 files or 256 MiB. Browser codec support determines previews. SHA-256 removes identical files. ZIP entries use numbered filenames. Only share media you have rights to distribute.

## Manual checks

- Load unpacked, check the icon at 16, 32, 48 and 128 px, then open from a normal page.
- Scan twice, check duplicate counts and try a restricted page. Verify no outbound requests from the extension.
- Disconnect the network, import a folder with images and videos and try drag and drop. Check filtering, keyboard navigation and the selected count.
- Export, unzip and compare the originals. Clear the collection and check that saving is disabled.

Local Chromium tests covered two origins, a CSS background, a readable image, filtering and ZIP export with simulated browser extension APIs. Live store pages and toolbar activation still need manual verification.

## Product galleries in 2.0

Choose Gallery picks and Select only visible to export just the matches. The scanner looks for gallery regions, structured product data, zoom attributes and responsive sources. These are heuristics. The product links panel can list URLs for additional photos and video sources, including variants that have no preview. The extension never follows these URLs. Keep exported text private because URLs may include temporary access tokens.

For original files from another image host, save the loaded page in Chrome as Webpage, Single File if available. Choose Import saved page and select the .mhtml file. Only supported base64 media already embedded in the archive is read. No HTML runs. Archives can contain private page data, logos and unrelated media. Limit 128 MiB per archive and 500 supported parts. If single-file saving is unavailable, save as Webpage, Complete and import the companion folder. Browser page saving may independently request resources.

Keep formats preserves imported bytes. Images to JPEG flattens transparency against white and saves a still frame of animations. Videos keep their original format. Live video streams and remote files are never downloaded. The extension itself works locally without a backend or accounts.

Tested with a Chromium-generated MHTML containing two source origins. Both exported files matched the embedded originals byte for byte. Gallery filtering, high-resolution URL listing and JPEG ZIP export passed local tests with simulated extension APIs. Marketplace layouts can change and were not verified live.
