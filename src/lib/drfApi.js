const RAW = import.meta.env.VITE_API_BASE_URL;

function defaultApiBase() {
  if (typeof window === "undefined") return "/api";

  const { hostname, port, protocol } = window.location;
  const isFrontendDevServer = ["5173", "4173", "5174"].includes(port);
  const isLocalHost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname);

  if (isFrontendDevServer && isLocalHost) {
    return `${protocol}//${hostname === "0.0.0.0" ? "127.0.0.1" : hostname}:8000/api`;
  }

  return "/api";
}

const API_BASE =
  `${(RAW || "").replace(/\/$/, "") || defaultApiBase()}`.replace(/\/$/, "");

async function parseJson(res) {
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    return res.json().catch(() => ({}));
  }
  const text = await res.text().catch(() => "");
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text?.slice(0, 200) || `HTTP ${res.status}` };
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    token,
    skipAuth = false,
    raw = false,
  } = options;
  const headers = {};
  if (body !== undefined && body !== null && !raw) {
    headers["Content-Type"] = "application/json";
  }
  const t = token ?? localStorage.getItem("auth_token");
  if (t && !skipAuth) {
    headers.Authorization = `Bearer ${t}`;
  }
  let res;
  const url = `${API_BASE}${path}`;
  try {
    res = await fetch(url, {
      method,
      headers,
      body:
        raw && body !== undefined
          ? body
          : body !== undefined
            ? JSON.stringify(body)
            : undefined,
    });
  } catch (error) {
    throw new Error(
      `Could not reach the API at ${API_BASE}. Make sure the Django server is running on port 8000 and CORS allows this frontend origin.`,
      { cause: error },
    );
  }

  const data = await parseJson(res);

  if (!res.ok) {
    const msg =
      data.detail ||
      data.message ||
      (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) ||
      `Request failed (${res.status})`;
    const err = new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

export function setAuthTokens(access, refresh) {
  if (access) localStorage.setItem("auth_token", access);
  else localStorage.removeItem("auth_token");
  if (refresh) localStorage.setItem("refresh_token", refresh);
  else localStorage.removeItem("refresh_token");
}

export function clearAuthTokens() {
  setAuthTokens(null, null);
}

/** --- Kiosk (no auth) --- */
export function getKioskMenu(params = {}) {
  const sp = new URLSearchParams();
  if (params.search) sp.set("search", params.search);
  if (params.category) sp.set("category", params.category);
  const q = sp.toString();
  return apiRequest(`/kiosk/menu/${q ? `?${q}` : ""}`, { skipAuth: true });
}

export function createKioskOrder(payload) {
  return apiRequest("/kiosk/orders/", {
    method: "POST",
    body: payload,
    skipAuth: true,
  });
}

export function getKioskReceipt(referenceCode) {
  return apiRequest(`/kiosk/orders/${encodeURIComponent(referenceCode)}/`, {
    skipAuth: true,
  });
}

export function submitKioskFeedback(referenceCode, payload) {
  return apiRequest(
    `/kiosk/orders/${encodeURIComponent(referenceCode)}/feedback/`,
    {
      method: "POST",
      body: payload,
      skipAuth: true,
    },
  );
}

/** --- Staff auth --- */
export async function staffLogin(employee_id, password) {
  const data = await apiRequest("/auth/login/", {
    method: "POST",
    body: { employee_id, password },
    skipAuth: true,
  });
  if (data.access) {
    setAuthTokens(data.access, data.refresh);
    return { success: true };
  }
  return { success: false, error: "No access token returned" };
}

export async function staffMe() {
  return apiRequest("/auth/me/");
}

export async function updateStaffProfile(payload) {
  return apiRequest("/auth/me/", { method: "PATCH", body: payload });
}

export async function staffLogout() {
  clearAuthTokens();
}

export function registerStaff(payload) {
  return apiRequest("/auth/register-staff/", { method: "POST", body: payload });
}

export function adminListStaff() {
  return apiRequest("/admin/staff/");
}

export function adminDeleteStaff(id) {
  return apiRequest(`/admin/staff/${id}/`, { method: "DELETE" });
}

/** --- Orders (staff JWT) --- */
export function getPendingPaymentOrders() {
  return apiRequest("/orders/pending_payment/");
}

export function lookupOrderByReference(ref) {
  return apiRequest(`/orders/lookup/${encodeURIComponent(ref)}/`);
}

export function patchOrderItems(orderId, payload) {
  return apiRequest(`/orders/${orderId}/items/`, {
    method: "PATCH",
    body: payload,
  });
}

export function markOrderPaid(orderId) {
  return apiRequest(`/orders/${orderId}/mark_paid/`, { method: "POST" });
}

export function getKitchenQueue() {
  return apiRequest("/orders/kitchen_queue/");
}

export function kitchenMarkPreparing(orderId) {
  return apiRequest(`/orders/${orderId}/kitchen_preparing/`, {
    method: "POST",
  });
}

export function kitchenMarkReady(orderId) {
  return apiRequest(`/orders/${orderId}/kitchen_ready/`, { method: "POST" });
}

export function kitchenMarkCompleted(orderId) {
  return apiRequest(`/orders/${orderId}/kitchen_completed/`, {
    method: "POST",
  });
}

/** --- Admin --- */
export function getAdminStats() {
  return apiRequest("/admin/stats/");
}

export function getAdminOrders(limit = 200) {
  return apiRequest(`/admin/all-orders/?limit=${limit}`);
}

export function adminListCategories() {
  return apiRequest("/admin/categories/");
}

export function adminCreateCategory(body) {
  return apiRequest("/admin/categories/", { method: "POST", body });
}

export function adminPatchCategory(id, body) {
  return apiRequest(`/admin/categories/${id}/`, { method: "PATCH", body });
}

export function adminDeleteCategory(id) {
  return apiRequest(`/admin/categories/${id}/`, { method: "DELETE" });
}

export function adminListMenuItems() {
  return apiRequest("/admin/menu-items/");
}

export function adminCreateMenuItem(body) {
  return apiRequest("/admin/menu-items/", { method: "POST", body });
}

export function adminPatchMenuItem(id, body) {
  return apiRequest(`/admin/menu-items/${id}/`, { method: "PATCH", body });
}

export function adminDeleteMenuItem(id) {
  return apiRequest(`/admin/menu-items/${id}/`, { method: "DELETE" });
}

/** --- Cashier --- */
export function getCashierStats() {
  return apiRequest("/cashier/stats/");
}

export default {
  apiRequest,
  getKioskMenu,
  createKioskOrder,
  getKioskReceipt,
  submitKioskFeedback,
  staffLogin,
  staffMe,
  updateStaffProfile,
  staffLogout,
  registerStaff,
  adminListStaff,
  adminDeleteStaff,
  getPendingPaymentOrders,
  lookupOrderByReference,
  patchOrderItems,
  markOrderPaid,
  getKitchenQueue,
  kitchenMarkPreparing,
  kitchenMarkReady,
  kitchenMarkCompleted,
  getAdminStats,
  getAdminOrders,
  adminListCategories,
  adminCreateCategory,
  adminPatchCategory,
  adminDeleteCategory,
  adminListMenuItems,
  adminCreateMenuItem,
  adminPatchMenuItem,
  adminDeleteMenuItem,
  getCashierStats,
};
