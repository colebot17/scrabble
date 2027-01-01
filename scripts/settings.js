// this file will handle everything about settings.

import { toast } from "./toast.js";
import { request, titleCase } from "./util-module.js";
import { updateGamesList } from "./games-list.js";
import { legacy } from "./legacy.js";

function saveToLs(key, value, def) {
    const s = JSON.parse(localStorage.settings || "{}");

    if (value === def) {
        // no need to store the default value
        delete s[key];
    } else {
        s[key] = value;
    }

    if (Object.keys(s).length === 0) {
        // no need to store an empty settings object
        localStorage.removeItem("settings");
    } else {
        localStorage.settings = JSON.stringify(s);
    }
}

const SETTINGS = {
    "theme": {
        default: "default",
        apply(v) { /* set the theme attribute */
            const grid = document.getElementById("scrabbleGrid");
            if (grid) grid.dataset.theme = v;
        },
        async store(v) { /* store to local storage */
            saveToLs("theme", v, "default");
        }
    },
    "game_list_view": {
        default: "grid",
        apply(v) { /* set data-displaymode on the games cell */
            const gamesCell = document.getElementById("gamesCell");
            if (gamesCell) {
                const mode = v === "list" ? "list" : "card";
                gamesCell.dataset.displaymode = mode;
                updateGamesList(mode);
            }
        },
        async store(v) { /* save to local storage */
            saveToLs("game_list_view", v, "card");
        }
    },
    "hide_chat": {
        default: false,
        apply(v) { /* set data-hidechatbox on the scrabble grid */
            const grid = document.getElementById("scrabbleGrid");
            if (grid) grid.dataset.hidechatbox = v;
        },
        async store(v) {
            saveToLs("hide_chat", v, false);
        }
    },
    "default_language": {
        default: "english",
        apply(_v) { /* refresh the places where the language is shown */
            updateGamesList();
            legacy.updateGameInfo();
        },
        async store(v) { /* post to setDefaultLang.php */
            const res = await request("set-account-setting.php", { user: legacy.account().id, pwd: legacy.account().pwd, setting: "default_language", value: v });
            if (res.errorLevel > 0) throw new Error(res.message);
            toast("Language", "Your default language has been set to " + titleCase(v));
        }
    },
    "allow_stranger_games": {
        default: "1",
        apply(v) { /* none */ },
        async store(v) { /* post to setAccountSetting.php */
            const res = await request("set-account-setting.php", { user: legacy.account().id, pwd: legacy.account().pwd, setting: "allow_stranger_games", value: v });
            if (res.errorLevel > 0) throw new Error(res.message);
            toast("Allowed Games", v ? "Anyone can add you to a game by your username" : "Only your friends can add you to new games");
        }
    }
};

const settingValues = {};
const settingBinds = {};

export function initSettings(settings) {
    // applies a group of settings at once
    // called when any set of settings is available
    // (on page load for ls settings, on sign in for account settings)
    for (const s in settings) {
        applySetting(s, settings[s]);
    }
}

export function getSetting(key) {
    return settingValues[key] ?? SETTINGS[key]?.default;
}

// stores and applies a setting. reverts setting if it cannot be stored
export async function setSetting(key, value) {
    const oldValue = getSetting(key);
    try {
        await SETTINGS[key]?.store(value);
        applySetting(key, value);
    } catch (error) {
        console.error(key + " could not be set to " + value + ": " + error.message);
        applySetting(key, oldValue);
        throw error;
    }
}

// applies a setting without storing it
function applySetting(key, value) {
    settingValues[key] = value;
    SETTINGS[key]?.apply(value);
    runBinds(key, value);
}

// registers a function (fn) to run every time a setting (key) changes
export function bindSetting(key, fn) {
    if (typeof fn !== "function") return;
    if (!settingBinds[key]) settingBinds[key] = [];
    settingBinds[key].push(fn);
}

function runBinds(key, value) {
    if (settingBinds[key]?.length)
        for (let i = 0; i < settingBinds[key].length; i++)
            if (typeof settingBinds[key][i] === "function")
                settingBinds[key][i](value);
}