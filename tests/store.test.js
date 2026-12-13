import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createStore, MAX_LENGTH } from '../js/store.js';

const KEY = 'aufgaben.v1';
const INVALID_KEY = 'aufgaben.v1.invalid';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    get size() {
      return data.size;
    },
    raw: data,
  };
}

test('starts empty when nothing is stored', () => {
  assert.deepEqual(createStore(fakeStorage()).getAll(), []);
});

test('adds a task and trims surrounding whitespace', () => {
  const store = createStore(fakeStorage());
  const result = store.add('  Angebot nachfassen  ');

  assert.equal(result.ok, true);
  assert.equal(result.task.text, 'Angebot nachfassen');
  assert.equal(result.task.done, false);
  assert.equal(store.getAll().length, 1);
});

test('rejects empty and whitespace-only input', () => {
  const store = createStore(fakeStorage());

  assert.deepEqual(store.add(''), { ok: false, reason: 'empty' });
  assert.deepEqual(store.add('   '), { ok: false, reason: 'empty' });
  assert.deepEqual(store.add(undefined), { ok: false, reason: 'empty' });
  assert.equal(store.getAll().length, 0);
});

test('documents the limit the UI and the README quote', () => {
  assert.equal(MAX_LENGTH, 200);
});

test('accepts a task of exactly the character limit', () => {
  const store = createStore(fakeStorage());
  const longest = 'x'.repeat(MAX_LENGTH);
  const result = store.add(longest);

  assert.equal(result.ok, true);
  assert.equal(result.task.text.length, MAX_LENGTH);
  assert.equal(store.getAll()[0].text, longest);
});

test('keeps a limit-length task intact through a reload', () => {
  const storage = fakeStorage();
  const longest = 'ü'.repeat(MAX_LENGTH);
  createStore(storage).add(longest);

  const reloaded = createStore(storage).getAll();

  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0].text, longest);
});

test('rejects text longer than the limit', () => {
  const store = createStore(fakeStorage());
  const result = store.add('x'.repeat(MAX_LENGTH + 1));

  assert.deepEqual(result, { ok: false, reason: 'too-long' });
  assert.equal(store.getAll().length, 0);
});

test('toggles a task between open and done', () => {
  const store = createStore(fakeStorage());
  const { task } = store.add('Bericht senden');

  store.toggle(task.id);
  assert.equal(store.getAll()[0].done, true);

  store.toggle(task.id);
  assert.equal(store.getAll()[0].done, false);
});

test('toggling an unknown id leaves the list untouched', () => {
  const store = createStore(fakeStorage());
  store.add('eine Aufgabe');

  store.toggle('does-not-exist');
  assert.equal(store.getAll()[0].text, 'eine Aufgabe');
  assert.equal(store.getAll()[0].done, false);
});

test('removes a task by id and keeps the rest', () => {
  const store = createStore(fakeStorage());
  const first = store.add('erste').task;
  const second = store.add('zweite').task;

  store.remove(first.id);

  const remaining = store.getAll();
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, second.id);
});

test('persists through a reload', () => {
  const storage = fakeStorage();
  const first = createStore(storage);
  first.add('bleibt erhalten');
  first.add('wird erledigt');
  const id = first.getAll()[1].id;
  first.toggle(id);

  // A second store on the same storage is what a page reload looks like.
  const reloaded = createStore(storage).getAll();

  assert.equal(reloaded.length, 2);
  assert.equal(reloaded[0].text, 'bleibt erhalten');
  assert.equal(reloaded[1].done, true);
});

test('writes nothing to storage for rejected input', () => {
  const storage = fakeStorage();
  createStore(storage).add('   ');

  assert.equal(storage.getItem(KEY), null);
});

test('parses stored JSON into tasks', () => {
  const storage = fakeStorage({
    [KEY]: JSON.stringify([
      { id: 'a', text: 'aus dem Speicher', done: true, createdAt: '2026-01-01T00:00:00.000Z' },
    ]),
  });

  const tasks = createStore(storage).getAll();

  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].text, 'aus dem Speicher');
  assert.equal(tasks[0].done, true);
});

test('keeps reading when a single stored entry is malformed', () => {
  const storage = fakeStorage({
    [KEY]: JSON.stringify([
      { id: 'a', text: 'in Ordnung', done: false },
      { id: 'b', text: 42, done: false },
      null,
    ]),
  });

  const tasks = createStore(storage).getAll();

  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].text, 'in Ordnung');
});

test('sets unreadable storage aside instead of overwriting it', () => {
  const storage = fakeStorage({ [KEY]: '{not json' });

  const store = createStore(storage);

  assert.deepEqual(store.getAll(), []);
  assert.equal(storage.getItem(INVALID_KEY), '{not json');
  assert.equal(storage.getItem(KEY), null);
});

test('surfaces a storage write failure to the caller', () => {
  const storage = fakeStorage();
  storage.setItem = () => {
    throw new Error('QuotaExceededError');
  };

  const store = createStore(storage);

  assert.throws(() => store.add('passt nicht mehr rein'), /storage/);
});
