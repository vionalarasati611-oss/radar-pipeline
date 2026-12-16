/**
 * Helper HTTP: timeout + retry sederhana.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function request(url, options, parse, { retries = 2, timeoutMs = 15000 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchWithTimeout(url, options, timeoutMs);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText} - ${url}`);
      }
      return await parse(res);
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

export function fetchJson(url, options = {}, opts = {}) {
  return request(url, options, (res) => res.json(), opts);
}

export function fetchText(url, options = {}, opts = {}) {
  return request(url, options, (res) => res.text(), opts);
}
