// Fetching for the Adapters: three attempts, a timeout, and an error that names the URL.
// A network blip must not cost a whole run.

const HEADERS = {
  "user-agent": "techinveneto-collector (+https://github.com/davideimola/techinveneto)",
};

export async function fetchText(url: string, attempts = 3): Promise<string> {
  let last: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`answered ${res.status}`);
      return await res.text();
    } catch (err) {
      last = err;
      if (attempt < attempts) await new Promise((r) => setTimeout(r, 2_000 * attempt));
    }
  }
  throw new Error(`${url}: ${last instanceof Error ? last.message : String(last)}`);
}

export async function fetchJson(url: string): Promise<unknown> {
  const text = await fetchText(url);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${url}: did not answer with JSON`);
  }
}
