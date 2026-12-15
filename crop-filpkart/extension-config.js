export const STORE_CODE = 'label_cropping_tool'

// Change this single value when you want to point the extension to another Magento base URL.
// Keep the trailing slash.
export const MAGENTO_BASE_URL = 'https://labelcropping.com/'

// Keep PDF text options such as "Print SKU in bold" on the PDF.js worker path.
// This controls the PDF.js worker, not the Chrome extension background.js service worker.
// Set this to false only if you explicitly want inline processing again.
export const FORCE_PDF_TEXT_OPTIONS_BACKGROUND_WORKER = true

// In fast mode, process PDF text options in small parallel batches for speed without
// overwhelming the browser. Increase cautiously if your browser stays stable.
export const PDF_TEXT_OPTIONS_FAST_MODE_CONCURRENCY = 2

export const normalizeMagentoBaseUrl = (baseUrl = MAGENTO_BASE_URL) => {
  const normalized = String(baseUrl || '').trim()
  if (!normalized) {
    return MAGENTO_BASE_URL
  }

  return normalized.endsWith('/') ? normalized : `${normalized}/`
}

export const getMagentoBaseUrl = () => normalizeMagentoBaseUrl(MAGENTO_BASE_URL)

export const buildMagentoUrl = (path = '') => {
  const cleanPath = String(path || '').replace(/^\/+/, '')
  return `${getMagentoBaseUrl()}${cleanPath}`
}

export const getStoreRestBaseUrl = (baseUrl = MAGENTO_BASE_URL) => {
  return `${normalizeMagentoBaseUrl(baseUrl)}rest/${encodeURIComponent(STORE_CODE)}`
}
