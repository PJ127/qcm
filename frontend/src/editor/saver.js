const addressOf = (id) => `/__editor/${encodeURIComponent(id)}`;

let lastSave = Promise.resolve();

async function request(url, options) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) {
    throw Object.assign(new Error(body.error), { status: response.status });
  }
  return body;
}

export async function loadContent(id) {
  // The question may be opened again while its last change is on its way.
  await lastSave;
  return request(addressOf(id));
}

// Saves one content at a time, shortly after the last change. `onStatus` receives
// "unsaved", "saving", "saved", "error" or "conflict".
export function createSaver({ id, version, onStatus, delay = 600 }) {
  let waiting = null;
  let timer;
  let queue = Promise.resolve();
  let hasConflict = false;

  const run = async () => {
    while (waiting && !hasConflict) {
      const content = waiting;
      waiting = null;
      onStatus("saving");
      try {
        const body = JSON.stringify({ ...content, version });
        const headers = { "Content-Type": "application/json" };
        const saved = await request(addressOf(id), { method: "PUT", headers, body });
        version = saved.version;
        onStatus(waiting ? "unsaved" : "saved");
      } catch (error) {
        waiting ??= content;
        hasConflict = error.status === 409;
        onStatus(hasConflict ? "conflict" : "error");
        return;
      }
    }
  };

  const flush = () => {
    clearTimeout(timer);
    queue = queue.then(run);
    lastSave = queue;
    return queue;
  };

  return {
    save: (content) => {
      if (hasConflict) return;
      waiting = content;
      onStatus("unsaved");
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
  };
}
