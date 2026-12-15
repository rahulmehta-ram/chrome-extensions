import { STORE_CODE, getStoreRestBaseUrl } from './extension-config.js'

const BACKGROUND_TASK_MESSAGE_TYPE = 'LCT_RUN_BACKGROUND_TASK'

const getMagentoRestBase = () => getStoreRestBaseUrl()

async function getStoredToken() {
  const stored = await chrome.storage.local.get(['tracked_api_token'])
  return String(stored?.tracked_api_token || '').trim()
}

function normalizeApiResult(raw) {
  if (Array.isArray(raw)) {
    return {
      status: raw[0],
      message: raw[1],
      data: raw[2],
    }
  }

  return {
    status: raw?.status,
    message: raw?.message,
    data: raw?.data,
  }
}

async function getAuthHeaders() {
  const token = await getStoredToken()
  if (!token) {
    const error = new Error('Unauthorized: missing authentication token. Please login again.')
    error.code = 'UNAUTHORIZED'
    throw error
  }

  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

function buildStorePayload(payload) {
  return {
    ...payload,
    store_code: STORE_CODE,
  }
}

function arrayBufferToBase64(bufferLike) {
  const bytes = bufferLike instanceof Uint8Array ? bufferLike : new Uint8Array(bufferLike)
  let binary = ''
  const chunkSize = 0x8000

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...slice)
  }

  return btoa(binary)
}

function serializeError(error) {
  return {
    message: String(error?.message || 'Unknown background task error.'),
    code: String(error?.code || ''),
    status: Number(error?.status || 0),
  }
}

async function postMagentoJson(path, payload, { keepalive = false } = {}) {
  const restBase = getMagentoRestBase()
  const headers = await getAuthHeaders()
  const response = await fetch(`${restBase}${path}`, {
    method: 'POST',
    headers,
    keepalive,
    body: JSON.stringify({
      payload: buildStorePayload(payload),
    }),
  })

  if (response.status === 401) {
    const error = new Error('Unauthorized response from labelcropping.com. Please login again.')
    error.code = 'UNAUTHORIZED'
    error.status = 401
    throw error
  }

  const raw = await response.json().catch(() => ({}))
  const result = normalizeApiResult(raw)

  if (!response.ok || result.status !== 'success') {
    const error = new Error(result.message || `Background request failed (${response.status})`)
    error.code = String(result?.data?.reason || result?.status || '')
    error.status = response.status
    throw error
  }

  return result.data || {}
}

const backgroundTaskHandlers = {
  async uploadPdfRecord(payload = {}) {
    const pdfBase64 = String(payload?.pdfBase64 || '').trim()
      || (payload?.pdfBytes ? arrayBufferToBase64(payload.pdfBytes) : '')

    return postMagentoJson('/V1/labelcroppingtool/pdf-archive/upload', {
      seller_id: payload?.sellerId || '',
      file_name: payload?.fileName || '',
      pdf_base64: pdfBase64,
      pdf_type: payload?.metadata?.pdfType || '',
      download_mode: payload?.metadata?.downloadMode || '',
      location_name: payload?.metadata?.locationName || '',
      page_count: Number(payload?.metadata?.pageCount || 0),
      shipment_count: Number(payload?.metadata?.shipmentCount || 0),
      single_shipment_count: Number(payload?.metadata?.singleShipmentCount || 0),
      multi_shipment_count: Number(payload?.metadata?.multiShipmentCount || 0),
      primary_sku: payload?.metadata?.primarySku || '',
      sku_summary: Array.isArray(payload?.metadata?.skuSummary) ? payload.metadata.skuSummary : [],
      crop_settings: payload?.metadata?.cropSettings && typeof payload.metadata.cropSettings === 'object'
        ? payload.metadata.cropSettings
        : {},
      filter_settings: payload?.metadata?.filterSettings && typeof payload.metadata.filterSettings === 'object'
        ? payload.metadata.filterSettings
        : {},
      generated_groups: Array.isArray(payload?.metadata?.generatedGroups) ? payload.metadata.generatedGroups : [],
    })
  },

  async trackProcessing(payload = {}) {
    return postMagentoJson('/V1/labelcroppingtool/tracking/processing', payload, { keepalive: true })
  },

  async trackActivity(payload = {}) {
    return postMagentoJson('/V1/labelcroppingtool/tracking/activity', payload, { keepalive: true })
  },

  async trackActivityEvent(payload = {}) {
    return postMagentoJson('/V1/labelcroppingtool/tracking/activity-event', payload, { keepalive: true })
  },

  async trackError(payload = {}) {
    return postMagentoJson('/V1/labelcroppingtool/tracking/error', payload, { keepalive: true })
  },
}

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({
    url: chrome.runtime.getURL('index.html'),
  })
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== BACKGROUND_TASK_MESSAGE_TYPE) {
    return undefined
  }

  const handler = backgroundTaskHandlers[String(message.task || '').trim()]
  if (typeof handler !== 'function') {
    sendResponse({
      ok: false,
      error: {
        message: 'Unknown background task.',
        code: 'UNKNOWN_TASK',
      },
    })
    return true
  }

  ;(async () => {
    try {
      const data = await handler(message.payload || {}, sender)
      sendResponse({ ok: true, data })
    } catch (error) {
      console.error('Background task failed:', message.task, error)
      sendResponse({ ok: false, error: serializeError(error) })
    }
  })()

  return true
})
