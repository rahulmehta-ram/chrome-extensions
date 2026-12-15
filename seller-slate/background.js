const API_BASE = "https://sr.oneclickoms.com/api/v1";
const LOGIN_URL = "https://sr.oneclickoms.com/api/auth/sign-in";
const SIGNUP_URL = "https://sr.oneclickoms.com/api/auth/sign-up";
const PAYMENT_URL = "https://sr.oneclickoms.com/api/payment/submit";
const AUTH_COOKIE_NAME = "auth_token_seller";
const EMAIL_COOKIE_NAME = "email_seller";
const FULL_NAME_COOKIE_NAME = "full_name_seller";
const PLAN_EXPIRE_COOKIE_NAME = "plan_expire_seller";
const AUTH_COOKIE_URL = "https://meesho.com/";

chrome.webNavigation.onHistoryStateUpdated.addListener(
  (details) => {
    if(details.frameId!==0)return;
    chrome.tabs.sendMessage(details.tabId, { type: "SPA_URL", url: details.url }, () => {
      void chrome.runtime.lastError;
    });
  },
  { url: [{ hostSuffix: "meesho.com" }] }
);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {

  if (!["https://meesho.com","https://www.meesho.com"].includes(sender.origin)) return false;
  if (msg?.type === "auth_status") {
    isLoggedIn().then(({token,...status})=>sendResponse(status));
    return true;
  }

  if (msg?.type === "logout") {
    chrome.cookies.remove({ url: AUTH_COOKIE_URL, name: AUTH_COOKIE_NAME }, () =>
      chrome.cookies.remove({ url: AUTH_COOKIE_URL, name: EMAIL_COOKIE_NAME }, () =>
        chrome.cookies.remove({ url: AUTH_COOKIE_URL, name: PLAN_EXPIRE_COOKIE_NAME }, () =>
          chrome.cookies.remove({ url: AUTH_COOKIE_URL, name: FULL_NAME_COOKIE_NAME }, () => {
            const err = chrome.runtime.lastError;
            sendResponse({ ok: !err, error: err?.message || null });
          })
        )
      )
    );
    return true;
  }

  if (msg?.type === "refresh_user") {
    isLoggedIn().then(async (authData) => {
      if (!authData.loggedIn || !authData.token) {
        sendResponse({ ok: false, error: "Not logged in" });
        return;
      }
      try {
        const resp = await fetch("https://sr.oneclickoms.com/api/user/me", {
          headers: { "Authorization": `Bearer ${authData.token}` }
        });
        const data = await resp.json();
        if (data.email && resp.ok) {
          const exp = (Date.now() / 1000) + (86400 * 30);
          await new Promise(r => chrome.cookies.set({ url: AUTH_COOKIE_URL, secure:true,httpOnly:true,name: EMAIL_COOKIE_NAME, value: data.email, expirationDate: exp }, r));
          await new Promise(r => chrome.cookies.set({ url: AUTH_COOKIE_URL, secure:true,httpOnly:true,name: FULL_NAME_COOKIE_NAME, value: data.full_name, expirationDate: exp }, r));
          await new Promise(r => chrome.cookies.set({ url: AUTH_COOKIE_URL, secure:true,httpOnly:true,name: PLAN_EXPIRE_COOKIE_NAME, value: String(data.plan_expired||""), expirationDate: exp }, r));
          sendResponse({ ok: true, data });
        } else {
          sendResponse({ ok: false, error: "Invalid response" });
        }
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      }
    });
    return true;
  }

  if (msg.action === "download") {
    if (msg.url && /^https:\/\//i.test(msg.url)) {
      chrome.downloads.download({
        url: msg.url,
        filename: msg.filename || "meesho-product.webp",
        conflictAction: "uniquify",
        saveAs: false
      });
    }
    if (msg.csv) {
      const csvText = "\uFEFF" + msg.csv;
      const dataUrl = "data:text/csv;charset=utf-8," + encodeURIComponent(csvText);
      chrome.downloads.download({
        url: dataUrl,
        filename: msg.filename || `reviews_${new Date().toISOString().slice(0, 10)}.csv`,
        conflictAction: "uniquify",
        saveAs: false
      });
      sendResponse({ ok: true });
      return true;
    }
  }

  if (msg?.type === "MEESHO_LIST") {
    ListingProduct(msg?.query)
      .then(data => sendResponse({ ok: true, data }))
      .catch(err => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (msg?.type === "MEESHO_DETAIL") {
    ProductDetail(msg?.query)
      .then(data => sendResponse({ ok: true, data }))
      .catch(err => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (msg?.type === "auth_login") {
    sendLoginData(msg?.payload)
      .then(data => sendResponse({ ok: true, data }))
      .catch(e => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  if (msg?.type === "auth_signup") {
    sendSignupData(msg?.payload)
      .then(data => sendResponse({ ok: true, data }))
      .catch(e => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  if (msg?.type === "submit_payment") {
    submitPayment(msg?.payload)
      .then(data => sendResponse({ ok: true, data }))
      .catch(e => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  if (msg?.type === "get_plans") {
    getPlans()
      .then(data => sendResponse({ ok: true, data }))
      .catch(e => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  if (msg?.type === "set_cookie") {
    const { url, name, value, days = 30 } = msg;
    if(url!==AUTH_COOKIE_URL || ![AUTH_COOKIE_NAME,EMAIL_COOKIE_NAME,PLAN_EXPIRE_COOKIE_NAME,FULL_NAME_COOKIE_NAME].includes(name)){
      sendResponse({ok:false,error:"Invalid account field"});return false;
    }
    const expirationDate = Math.floor(Date.now() / 1000) + days * 24 * 60 * 60;
    chrome.cookies.set(
      { url, name, value:String(value??""), path: "/", secure: true, httpOnly:true, sameSite: "no_restriction", expirationDate },
      (cookie) => {
        const err = chrome.runtime.lastError;
        if (err) sendResponse({ ok: false, error: err.message });
        else sendResponse({ ok: true });
      }
    );
    return true;
  }

  sendResponse({ ok: true });
});

chrome.cookies.onChanged.addListener((changeInfo) => {
  if (changeInfo.cookie?.name !== AUTH_COOKIE_NAME) return;
  chrome.tabs.query({ url: ["https://www.meesho.com/*", "https://meesho.com/*"] }, (tabs) => {
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { type: "auth_changed" }, () => {
          void chrome.runtime.lastError;
        });
      }
    }
  });
});

function getCookie(name) {
  return new Promise((resolve) => {
    chrome.cookies.get({ url: AUTH_COOKIE_URL, name }, (cookie) => resolve(cookie?.value || null));
  });
}

async function isLoggedIn() {
  const token      = await getCookie(AUTH_COOKIE_NAME);
  const email      = await getCookie(EMAIL_COOKIE_NAME);
  const full_name  = await getCookie(FULL_NAME_COOKIE_NAME);
  const plan_expire = await getCookie(PLAN_EXPIRE_COOKIE_NAME);
  return { loggedIn: Boolean(token), token, email, full_name, plan_expire };
}

async function apiGet(path, { headers = {}, params = {}, timeoutMs = 30000 } = {}) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort("timeout"), timeoutMs);
  const queryString = Object.keys(params).length ? `?${new URLSearchParams(params)}` : "";
  const res = await fetch(`${API_BASE}${path}${queryString}`, {
    method: "GET", headers, signal: controller.signal
  }).finally(() => clearTimeout(t));
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  try { return await res.json(); } catch { return await res.text(); }
}

async function ListingProduct(productIds) {
  try {
    const token = await getCookie(AUTH_COOKIE_NAME);
    if (!token) throw new Error("No auth cookie found");
    const data = await apiGet("/listing-data", {
      headers: { Authorization: `Bearer ${token}` },
      params: { product_ids: productIds }
    });
    if (data?.detail?.toLowerCase().includes("plan has expired")) {
      return { error: "plan_expired", detail: data.detail };
    }
    return data;
  } catch (e) {
    return { error: e.message };
  }
}

async function ProductDetail(productId) {
  try {
    const token = await getCookie(AUTH_COOKIE_NAME);
    if (!token) throw new Error("No auth cookie found");
    const data = await apiGet("/product-detail", {
      headers: { Authorization: `Bearer ${token}` },
      params: { product_id: productId }
    });
    if (data?.detail?.toLowerCase().includes("plan has expired")) {
      return { error: "plan_expired", detail: data.detail };
    }
    return data;
  } catch (e) {
    return { error: e.message };
  }
}

async function sendListingData(data) {
  const token = await getCookie(AUTH_COOKIE_NAME);
  if (!token) throw new Error("No auth cookie found");
  const res = await fetch(`${API_BASE}/listing-data`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`ListingData HTTP ${res.status} ${res.statusText}`);
  return await res.json();
}

async function sendLoginData(data) {
  const res = await fetch(LOGIN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.detail || `LoginData HTTP ${res.status}`);
  return json;
}

async function sendSignupData(data) {
  const res = await fetch(SIGNUP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.detail || `SignupData HTTP ${res.status}`);
  return json;
}

async function submitPayment(data) {
  const token = (await chrome.cookies.get({ url: AUTH_COOKIE_URL, name: AUTH_COOKIE_NAME }))?.value;
  if (!token) throw new Error("Not authenticated. Please login first.");
  const res = await fetch(PAYMENT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`Payment HTTP ${res.status} ${res.statusText}`);
  return await res.json();
}

async function getPlans() {
  const token = (await chrome.cookies.get({ url: AUTH_COOKIE_URL, name: AUTH_COOKIE_NAME }))?.value;
  if (!token) throw new Error("Not authenticated. Please login first.");
  const res = await fetch("https://sr.oneclickoms.com/api/payment/plans", {
    method: "GET",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(`Plans HTTP ${res.status} ${res.statusText}`);
  return await res.json();
}
