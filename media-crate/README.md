# Media Crate 3.0.0

Free MIT-licensed Chrome extension. Download product image files from the current page in a toolbar popup. No screenshots, new tabs, account, subscription or processing server.

## Install and use

Disable earlier versions. Extract the ZIP, enable Developer mode at chrome://extensions and Load unpacked from the media-crate folder. Choose a product and variant. Click Media Crate, review the displayed hosts and choose Download all photos. Approve site access if prompted. Keep the popup open until the ZIP is requested.

Preview & select downloads the detected candidates into memory so you can uncheck photos before saving. Missing photos? Scan more images broadens detection to other page images and requires manual selection. If a gallery loads only after interaction, open it on the site first and rescan. Rescan returns to product mode.

The default preserves the downloaded bytes. Optional JPEG conversion flattens transparency on white and saves still images. Local files & ZIP settings can separately pack local files and supported attachments from saved Chrome MHTML pages. Local imports use a file picker. The former workspace tab, drop zone, screenshot crops and link-list export are removed.

## Permissions and limits

activeTab and scripting read the current page when you open the popup. No image requests occur until you choose Download or Preview. The optional HTTPS permission lets the popup request access to the listed hosts. Chrome can retain this access until revoked in extension settings. A page can supply third-party URLs. Decline unexpected hosts. Image hosts receive your IP and the requested URL. Requests omit cookies and referrer, and reject redirects.

The scanner examines product metadata, galleries, responsive sizes, open shadow roots and zoom attributes. It ranks alternate sizes and tries fallbacks. It cannot guarantee complete or product-only results on every site. Protected, signed, dynamically loaded, non-HTTPS and frame-only images may be missing. Some sites return thumbnails. Limits are 100 groups, six alternatives per group, 32 MiB per image and 256 MiB per ZIP. Byte-identical files are removed from gallery downloads.

## Verification and references

Saved FYE and Monster Pet Supplies HTML from [extruct](https://github.com/scrapinghub/extruct/tree/master/tests/samples) each yielded two product image groups. Chromium tests used simulated Chrome APIs and image responses for permission denial, preview, full ZIP, single selection and wider search. Live stores and Chrome installation need verification.

The independent implementation was informed by [PactInteractive Image Downloader](https://github.com/PactInteractive/image-downloader) and [Amazon Product Image Download](https://github.com/aotr/amazon-product-image-download). No third-party extension code or runtime dependencies are bundled.
