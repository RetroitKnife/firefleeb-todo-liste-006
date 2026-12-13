// Entry point: build the store on top of this browser's localStorage, wire the
// UI to it, render once.

import { createStore } from './store.js';
import { createUi } from './ui.js';

const store = createStore(window.localStorage);
const ui = createUi(store);

ui.render();
