// State and persistence for the to-do list.
//
// No DOM here on purpose: everything a test needs can be handed in, so this
// module runs unchanged in the browser and in `node --test`.

const STORAGE_KEY = 'aufgaben.v1';
const INVALID_KEY = 'aufgaben.v1.invalid';
export const MAX_LENGTH = 200;

function isTask(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof value.id === 'string' &&
    typeof value.text === 'string' &&
    typeof value.done === 'boolean'
  );
}

function newId() {
  // crypto.randomUUID only exists in a secure context; a page served from a LAN
  // address over plain http is not one, so keep a fallback that still works.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createStore(storage) {
  let tasks = read();

  function read() {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return [];

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }

    if (!Array.isArray(parsed)) {
      // Keep whatever was there instead of dropping it: a broken payload is
      // data we cannot read, not data the user agreed to lose.
      storage.setItem(INVALID_KEY, raw);
      storage.removeItem(STORAGE_KEY);
      return [];
    }

    // One malformed entry must not cost the whole list.
    return parsed.filter(isTask).map((task) => ({
      id: task.id,
      text: task.text,
      done: task.done,
      createdAt: typeof task.createdAt === 'string' ? task.createdAt : new Date(0).toISOString(),
    }));
  }

  function persist() {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Quota or blocked storage: the caller decides what to tell the user.
      throw new Error('storage');
    }
  }

  return {
    getAll() {
      return tasks.map((task) => ({ ...task }));
    },

    // Returns a reason instead of throwing, so the UI can phrase the message.
    add(text) {
      const value = String(text ?? '').trim();
      if (value === '') return { ok: false, reason: 'empty' };
      if (value.length > MAX_LENGTH) return { ok: false, reason: 'too-long' };

      const task = {
        id: newId(),
        text: value,
        done: false,
        createdAt: new Date().toISOString(),
      };
      tasks = [...tasks, task];
      persist();
      return { ok: true, task };
    },

    toggle(id) {
      tasks = tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
      persist();
    },

    remove(id) {
      tasks = tasks.filter((task) => task.id !== id);
      persist();
    },
  };
}
