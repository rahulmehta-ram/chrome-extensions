# Media Crate 4.0.0

Free MIT-licensed Chrome extension. Download product image files from the current page in a toolbar popup. No screenshots, new tabs, account, subscription or processing server.

## Install and use

Disable earlier versions. Extract the ZIP, enable Developer mode at chrome://extensions and Load unpacked from the media-crate folder. Choose a product and variant. Click Media Crate, review the displayed hosts and choose Download all photos. Approve site access if prompted. Once the popup says Started, you can close it. The toolbar badge shows progress, ZIP while packing, OK for completion or ! for a partial or failed job. Reopen the popup for a summary. Keep Chrome running. One ZIP runs at a time. The product title becomes the filename prefix. Change it in Local files & ZIP settings.

Version 4 requires Chrome 116 or newer. The downloads permission saves the ZIP and checks its completion. The offscreen permission keeps an invisible ZIP builder running without opening a tab. The popup must remain open during preview loading and until a job is acknowledged.

Preview & select downloads the detected candidates into memory so you can uncheck photos before saving. Missing photos? Scan more images broadens detection to other page images and requires manual selection. If a gallery loads only after interaction, open it on the site first and rescan. Rescan returns to product mode.

The default preserves the downloaded bytes. Optional JPEG conversion flattens transparency on white and saves still images. Local files & ZIP settings can separately pack local files and supported attachments from saved Chrome MHTML pages. Local imports use a file picker. The former workspace tab, drop zone, screenshot crops and link-list export are removed.

## Permissions and limits

activeTab and scripting read the current page when you open the popup. No image requests occur until you choose Download or Preview. The optional HTTPS permission lets the popup request access to the listed hosts. Chrome can retain this access until revoked in extension settings. A page can supply third-party URLs. Decline unexpected hosts. Image hosts receive your IP and the requested URL. Requests omit cookies and referrer, and reject redirects.

The scanner includes Amazon gallery and full-size URL handling, Flipkart image sizing, Myntra product album extraction, Etsy listing images and Shopify product data. It tries higher resolution variants on recognized image hosts and keeps alternatives. The generic scanner examines product metadata, galleries, responsive sizes, open shadow roots and zoom attributes. It ranks alternate sizes and tries fallbacks. It cannot guarantee complete or product-only results on every site. Protected, signed, dynamically loaded, non-HTTPS and frame-only images may be missing. Some sites return thumbnails. Limits are 100 groups, six alternatives per group, 32 MiB per image and 256 MiB per ZIP. Byte-identical files are removed from gallery downloads.

## Verification and references

Saved FYE and Monster Pet Supplies HTML from [extruct](https://github.com/scrapinghub/extruct/tree/master/tests/samples) each yielded two product image groups. Chromium tests used simulated Chrome APIs and image responses for permission denial, preview, full ZIP, single selection and wider search. Version 4 tests covered five store fixtures, a generic gallery, popup closure while fetching, selection without refetching, ZIP names and the worker's blob-origin check. Browser APIs and image responses were simulated. Live stores and Chrome installation need verification.

The independent implementation was informed by [PactInteractive Image Downloader](https://github.com/PactInteractive/image-downloader) and [Amazon Product Image Download](https://github.com/aotr/amazon-product-image-download). No third-party extension code or runtime dependencies are bundled.
