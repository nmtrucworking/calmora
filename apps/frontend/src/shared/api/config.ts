const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1"]);

export function getApiBaseUrl() {
  const configured = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
  if (!configured || typeof window === "undefined" || !window.location?.hostname) {
    return configured;
  }
  const pageHost = window.location.hostname;
  if (!LOOPBACK_HOSTS.has(pageHost)) {
    return configured;
  }
  try {
    const parsed = new URL(configured);
    if (LOOPBACK_HOSTS.has(parsed.hostname) && parsed.hostname !== pageHost) {
      parsed.hostname = pageHost;
      return parsed.toString().replace(/\/+$/, "");
    }
  } catch {
    return configured;
  }
  return configured;
}

export function hasApiBaseUrl() {
  return getApiBaseUrl().length > 0;
}

export function canUseDevFixtures() {
  return import.meta.env.DEV && !hasApiBaseUrl();
}

export function isTraceSimulationEnabled() {
  return (import.meta.env.VITE_ENABLE_TRACE_SIMULATION ?? "true") !== "false";
}
