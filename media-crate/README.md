# Media Crate 2.1.0

Independent MIT-licensed Chrome extension. No account, payment, analytics or third-party processing service.

## Save one product gallery

1. Extract the ZIP. Enable Developer mode at chrome://extensions, disable the previous version and load the new media-crate folder with Load unpacked.
2. Open one product, choose the color or style, and let the gallery load. Click the extension and choose Find product photos.
3. Review the listed image hosts. Click Download product ZIP and approve those hosts if you trust them. This action downloads all detected gallery photo candidates. Local checkboxes affect only Save local ZIP.
4. Check the final count. If the store loads extra photos only after interaction, open its gallery or scroll through it and scan again. When no gallery is detected, choose local images manually.

The detector looks at the current Product schema, gallery regions, open shadow roots, lazy image attributes, responsive sizes, high-resolution links, visible CSS backgrounds and selected Amazon gallery metadata. It tries higher-ranked sources first and falls back to another listed size on failure. Byte-identical downloads are removed. Metadata can be incomplete, stale or shared by several variants. The count before download is a candidate count. Site layouts, protected media and content hidden until interaction can cause missing or unrelated photos. No guarantee of original resolution. Up to 100 candidate groups with five sources each, 32 MiB per file and 256 MiB per ZIP.

## Network and privacy

activeTab and scripting allow a user-triggered scan. Scanning issues no remote image requests. The extension can take local screen crops of visible images that cannot be read directly. Crops may contain overlays or other information. Review before sharing. The optional HTTPS host permission allows Chrome to prompt for the specific source hosts listed for the product. These permissions may remain until revoked under extension site access. URLs are supplied by the page and host ownership cannot be verified automatically. Decline unexpected hosts.

Only Download product ZIP requests remote image files. The selected hosts see your IP and requested URL, which may include tokens. Requests omit credentials and referrer, reject redirects and accept supported raster image types only. The ZIP is assembled locally. No remote video download. Exported link lists may contain private URLs.

## Local mode

Use Open local files or skip the direct download button. Add images, videos, a folder or a saved .mhtml page. Import reads supported embedded media only, without executing page HTML. Use a saved page under 128 MiB. The local collection holds 500 items or 256 MiB. Screen crops reflect display resolution. Save local ZIP preserves imported bytes by default. JPEG conversion flattens transparency and saves still frames. Clear crate or close the results tab to discard in-memory data.

## Verification

Chromium fixtures with simulated extension APIs and image endpoints covered product selection, recommendation exclusion, shadow DOM, a failed size with fallback, duplicates, local crops, saved page import and ZIP integrity. Real store layouts, Chrome permission prompts and installation still need live verification. Test on a product with a known number of angles, check each angle and variant, deny site access and verify that local export still works.
