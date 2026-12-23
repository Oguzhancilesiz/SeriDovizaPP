export const SITE = (process.env.EXPO_PUBLIC_SITE_URL || 'https://seridoviz.com').replace(/\/$/, '');

/** GET as JSON with a time limit. Throws on any failure. */
export async function getJson<T>(path: string, timeoutMs = 8000): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const r = await fetch(SITE + path, { signal: abort.signal, headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
