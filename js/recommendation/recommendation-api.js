/* Memoria Lab – Vũ Huy: gọi API đề xuất sản phẩm.
 * GET /api/recommendations — server tự nhận diện khách từ phiên đăng nhập hoặc cookie khách (HttpOnly);
 * trang không gửi user_id hay mã khách. Có hạn thời gian để trang chủ không chờ mãi. */
(() => {
  "use strict";
  const ENDPOINT = "/api/recommendations";

  function timeoutSignal(ms) {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms);
    const controller = new AbortController();
    setTimeout(() => controller.abort(), ms);
    return controller.signal;
  }

  async function fetchRecommendations({ limit = 4, timeoutMs = 6000 } = {}) {
    const safeLimit = Math.min(12, Math.max(1, Number.parseInt(limit, 10) || 4));
    const response = await fetch(`${ENDPOINT}?limit=${safeLimit}`, {
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      signal: timeoutSignal(timeoutMs)
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success !== true || !Array.isArray(payload.data?.items)) {
      throw new Error("RECOMMENDATION_UNAVAILABLE");
    }
    return payload.data;
  }

  window.MemoriaRecommendationApi = Object.freeze({ fetchRecommendations, ENDPOINT });
})();
