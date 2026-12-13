// Rendering and event wiring. Reads from the store, never mutates it directly.

import { MAX_LENGTH } from './store.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const MESSAGES = {
  empty: 'Bitte zuerst eine Aufgabe eintragen.',
  'too-long': `Höchstens ${MAX_LENGTH} Zeichen pro Aufgabe.`,
  storage: 'Der Browser konnte die Änderung nicht speichern.',
  unexpected: 'Unerwarteter Fehler – bitte die Seite neu laden.',
};

const EMPTY_TEXT = {
  open: 'Nichts offen.',
  done: 'Noch nichts erledigt.',
};

function icon(href) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', href);
  svg.append(use);
  return svg;
}

function actionButton(className, action, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.dataset.action = action;
  if (label !== null) button.textContent = label;
  return button;
}

export function createUi(store) {
  const input = document.querySelector('#task-input');
  const errorBox = document.querySelector('#form-error');
  const main = document.querySelector('main');
  const lists = {
    open: document.querySelector('[data-list="open"]'),
    done: document.querySelector('[data-list="done"]'),
  };
  const counts = {
    open: document.querySelector('[data-count="open"]'),
    done: document.querySelector('[data-count="done"]'),
  };

  function setError(message) {
    errorBox.textContent = message;
  }

  function taskItem(task) {
    const item = document.createElement('li');
    item.className = task.done ? 'task task--done' : 'task';
    item.dataset.id = task.id;

    const text = document.createElement('p');
    text.className = 'task-text';
    text.textContent = task.text; // textContent, never innerHTML

    const complete = actionButton('btn btn-complete', 'toggle', 'Erledigen');
    complete.setAttribute('aria-pressed', String(task.done));

    const remove = actionButton('btn btn-delete btn--icon', 'remove', null);
    remove.setAttribute('aria-label', 'Löschen');
    remove.title = 'Löschen';
    remove.append(icon('#i-trash'));

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.append(complete, remove);

    item.append(text, actions);
    return item;
  }

  function emptyItem(label) {
    const item = document.createElement('li');
    item.className = 'list-empty';
    item.textContent = label;
    return item;
  }

  function render() {
    const tasks = store.getAll();

    for (const key of Object.keys(lists)) {
      const group = tasks.filter((task) => task.done === (key === 'done'));
      const nodes = group.length
        ? group.map(taskItem)
        : [emptyItem(EMPTY_TEXT[key])];

      lists[key].replaceChildren(...nodes);
      counts[key].textContent = String(group.length);
    }
  }

  // Paste, drag-and-drop, autofill and session restore all slip past maxlength,
  // and once the field is over the limit maxlength blocks every keystroke that
  // would bring it back down — a state the user cannot type their way out of.
  // Clamping here is what keeps that state from existing.
  function clampInput() {
    if (input.value.length > MAX_LENGTH) {
      input.value = input.value.slice(0, MAX_LENGTH);
    }
  }

  function addTask() {
    clampInput();

    let result;
    try {
      result = store.add(input.value);
    } catch {
      setError(MESSAGES.storage);
      return;
    }

    if (!result.ok) {
      // Whitespace only: empty the field, otherwise it keeps sitting on the limit.
      if (result.reason === 'empty' && input.value !== '') input.value = '';
      setError(MESSAGES[result.reason]);
      input.focus();
      return;
    }

    input.value = '';
    setError('');
    render();
    input.focus();
  }

  // Which control had focus, so it can be put back after the list is rebuilt:
  // replaceChildren throws the old nodes away and focus with them.
  function focusedControl() {
    const active = document.activeElement;
    const item = active?.closest?.('.task');
    if (!item || !active.dataset.action) return null;
    return { id: item.dataset.id, action: active.dataset.action };
  }

  function restoreFocus(previous) {
    if (!previous) return;
    const selector = `.task[data-id="${CSS.escape(previous.id)}"] [data-action="${previous.action}"]`;
    // A removed task has nowhere to return to, so the input takes the focus.
    (document.querySelector(selector) ?? input).focus();
  }

  function handleTaskAction(button) {
    const item = button.closest('.task');
    if (!item) return;

    const id = item.dataset.id;
    const previous = focusedControl();
    try {
      if (button.dataset.action === 'toggle') store.toggle(id);
      else if (button.dataset.action === 'remove') store.remove(id);
      else return;
    } catch {
      setError(MESSAGES.storage);
      return;
    }

    setError('');
    render();
    restoreFocus(previous);
  }

  main.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    if (button.dataset.action === 'add') addTask();
    else handleTaskAction(button);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    addTask();
  });

  // The message described a state the user is already fixing.
  input.addEventListener('input', () => {
    clampInput();
    if (errorBox.textContent) setError('');
  });

  // Anything unexpected still has to reach the user instead of leaving a dead page.
  window.addEventListener('error', () => {
    if (!errorBox.textContent) setError(MESSAGES.unexpected);
  });

  return { render };
}
