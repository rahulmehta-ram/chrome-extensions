# Seller Slate 1.1.0

No extension account, subscription or payment required. Disable v1.0.0, extract the new ZIP into a fresh folder and enable Developer mode at chrome://extensions. Click Load unpacked, select seller-slate and refresh open Meesho tabs.

## Using the extension

- **Search** — Enter keywords or a catalog ID. Search by image uploads the selected photo to Meesho. On a supplier inventory catalog, use Find on Meesho. The supplier panel may require its own login.
- **Research** — Open a Meesho product and select Research. Read current page refreshes the results. You can export reviews and save images available on the page. SellerRadar account services and private estimates such as daily orders and quality scores are removed.
- **Orders** — Export an orders CSV in the supplier panel and choose it in Orders. The report uses Reason for Credit Entry, Order Status or Status. Delivered, Cancelled, RTO_COMPLETE, Lost and RTO_LOCKED are counted. Returned and Locked are also accepted. Total is the number of matched rows, not unique orders. Other statuses are excluded from the chart.
- **Report details** — Optional amount, date and supplier columns show all-row value, monthly amounts and top suppliers while the popup is open. Date formats include day-month-year and year-month-day. Values are sums of supplied rows, not verified settlements. The raw file stays on your device. Only status counts are retained in extension storage. Clear removes them.

The extension uses Meesho site access, downloads and storage. It no longer requests cookies or web navigation access.

## Checks after installation

- [ ] Check the popup and icons at 16, 32, 48 and 128 px.
- [ ] Try keyword, catalog, photo and supplier inventory searches.
- [ ] Compare Research with two live product pages. Check review CSV and image downloads.
- [ ] Import two reports, compare counts, check invalid headers and clear saved counts.
- [ ] Check Chrome's extension errors. Tests used simulated pages and browser APIs. Verify live page selectors in content.js and inventory.js.

## Credits

Adapted from the supplied SellerRadar 1.8.1 by OneClickOMS, find-your-product-on-meesho 0.0.7 by github.com/slim-python, and Meesho Supplier Analytics 2.0. Independent combined build. No project-wide redistribution licenses were found for the three supplied extensions. Confirm rights before publishing. See libs for the MIT licenses for Chart.js 4.5.0 and Papa Parse 5.4.1.
