# Seller Slate 1.0.0

One Chrome extension for catalog lookup, product research and order reports. The black shopping bag contains three sales bars.

## Install

1. Extract the ZIP. Disable the three separate extensions to avoid duplicate buttons, requests and charts. Keep the folder on your computer.
2. Open chrome://extensions and enable Developer mode. Click Load unpacked and select the seller-slate folder containing manifest.json.
3. Pin Seller Slate and refresh any open Meesho and supplier panel tabs.

## Use

- **Catalog** — Enter a numeric catalog ID, with or without the s- prefix. Alternatively open a catalog in the supplier inventory and click Find on Meesho. Results open in a separate tab.
- **Research** — Choose a photo only if you want it sent to Meesho. On a regular Meesho page, click the yellow bag to use your SellerRadar account. Use SellerRadar credentials only. OneClickOMS handles registration, sign-in, account details, pricing and payments. Check the provider and any payment request independently. Live data depends on the provider, your account and subscription.
- **Product pages** — Where the service supplies data, check prices, shipping, category, state, order estimates, quality, catalog information and ratings. The detail panel includes a review history chart, a CSV export and image downloads. Page layout changes can affect these integrations.
- **Orders** — Export an orders CSV in the supplier panel and choose it in Orders. The report uses Reason for Credit Entry, Order Status or Status. Delivered, Cancelled, RTO_COMPLETE, Lost and RTO_LOCKED are counted. Returned and Locked are also accepted. Total is the number of matched rows, not unique orders. Other statuses are excluded from the chart.
- **Report details** — Optional amount, date and supplier columns show all-row value, monthly amounts and top suppliers while the popup is open. Date formats include day-month-year and year-month-day. Values are sums of supplied rows, not verified settlements. The raw file stays on your device. Only status counts are retained in extension storage. Clear removes them.

## Privacy and permissions

The extension uses Meesho site access, web navigation for in-page changes, cookies for SellerRadar, downloads for review CSVs and product images, and local storage for report counts. SellerRadar session and account fields use its original Meesho-domain cookie names. Disable the separate extension to avoid conflicting sessions. OneClickOMS receives product IDs and, when you use account functions, the corresponding account or payment details. It is an external service. This build does not include the supplier script's remote promotion or Mixpanel tracking. No new backend or remote scripts were added.

## Sources and checks

Adapted from the supplied SellerRadar 1.8.1 by OneClickOMS, find-your-product-on-meesho 0.0.7 by github.com/slim-python, and Meesho Supplier Analytics 2.0. Independent combined build. No project-wide redistribution licenses were found for the three supplied extensions. Confirm rights before publishing. See libs for the MIT licenses for Chart.js 4.5.0 and Papa Parse 5.4.1.

- [ ] Confirm the popup opens and inspect the 16, 32, 48 and 128 px icons.
- [ ] Check direct catalog search, switching between inventory catalogs and opening a new search tab.
- [ ] Check Meesho search, image upload, sign-in, product cards, direct product links, price and shipping breakdowns, review export, image downloads and logout. Check account status without making a payment.
- [ ] Import two different reports in sequence, compare totals with the source, try a wrong header, reopen Orders and clear saved counts.
- [ ] Check the extension error log after navigation. Test with non-sensitive samples first.

The browser tests used simulated page layouts and API responses. No live credentials or payments were used. Check current Meesho selectors in inventory.js and content.js, and OneClickOMS service availability in background.js if a feature stops responding.
