// this is the main module. it will be the only module file (and ultimately, only
// script file) that is imported directly from the html. its job is simply to give
// everything its initial kick, and then the rest of everything is handled from
// event listeners and import statements.

import { initSettings, getSetting, setSetting } from "./settings.js";
if (localStorage.settings) initSettings(JSON.parse(localStorage.settings));

import { initDialog as initSettingsDialog } from "./settings-dialog.js";
initSettingsDialog(); 

// expose useful module functions to legacy scripts
import { updateGamesList } from "./games-list.js";
import { initMethods } from "./notifications.js";
window.app = { getSetting, setSetting, initSettings, updateGamesList, setMethods: initMethods };