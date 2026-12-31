/**
 * Tells the host each change at once, one request at a time (0.248.0): while one is on its way, only the newest of each thing waits, so
 * a fast typist never queues a request for every key. A crash of the window then loses nothing that the host has heard.
 */
export function makeTelling<T>(send: (key: string, what: T) => Promise<void>) {
  const waiting = new Map<string, T>();
  let sending = false;

  async function sendAll() {
    sending = true;
    try {
      for (;;) {
        const next = waiting.entries().next();
        if (next.done) return;
        const [key, what] = next.value;
        waiting.delete(key);
        await send(key, what);
      }
    } finally {
      sending = false;
    }
  }

  return (key: string, what: T) => {
    waiting.set(key, what);
    if (!sending) void sendAll();
  };
}
