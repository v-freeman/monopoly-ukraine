export type OnlineTransportMode = 'php' | 'socket';

let cachedTransport: OnlineTransportMode | null = null;

export async function detectOnlineTransport(): Promise<OnlineTransportMode> {
  if (cachedTransport) return cachedTransport;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const res = await fetch('./api.php?op=ping', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { ok?: boolean; transport?: string };
      if (data && data.ok === true && data.transport === 'php') {
        cachedTransport = 'php';
        return 'php';
      }
    }
  } catch {
    // PHP endpoint not present -> fallback to Socket.io
  }

  cachedTransport = 'socket';
  return 'socket';
}

export async function phpApiCall<T = Record<string, unknown>>(
  op: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`./api.php?op=${encodeURIComponent(op)}`, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ op, ...payload }),
  });

  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      'Сервер PHP повернув некоректну відповідь. Перевірте підтримку PHP на хостингу.'
    );
  }
}
