// this file is responsible for the settings dialog. it handles when it should
// open, it handles updating settings when options change, and it handles routing
// button presses to their appropriate actions. it also handles the dialog pages.

import { getSetting, setSetting, bindSetting } from "./settings.js";
import { legacy } from "./legacy.js";
import { changeUsername, changePassword } from "./accounts-module.js";
import { attemptAddPushMethod, addEmailMethod } from "./notifications.js";

const dialog = document.getElementById("settings-dialog");
const feedbackPopover = document.getElementById("feedback-popover");

/*
initializes the settings dialog by:
- binding settings and controls
- setting up the navigation
*/
export function initDialog() {
    // add listeners to update settings when the user changes them in the dialog
    addSettingListeners();

    // add listeners to all navigation buttons
    addNavigationListeners();
}

export function popo(msg, success, anchor) {
    if (!feedbackPopover) return false;
    feedbackPopover.style.positionAnchor = anchor;
    feedbackPopover.className = success ? "success" : "error";
    feedbackPopover.innerHTML = msg;
    feedbackPopover.showPopover();
}
export function popoEl(msg, success, el) {
    if (!feedbackPopover) return false;
    const anchor = "--" + crypto.randomUUID();
    el.style.anchorName = anchor;
    popo(msg, success, anchor);
}

function addSettingListeners() {
    const segmentedSettings = dialog.getElementsByClassName("segmented-setting");
    for (const el of segmentedSettings) {
        const settingName = el.dataset.setting;
        const segmentedControl = el.getElementsByClassName("segmented-control")[0];
        bindSegCtlSetting(segmentedControl, settingName);
    }


    document.getElementById("signout-button")?.addEventListener("click", () => {
        legacy.signOut(false);
        closeDialog();
    });


    feedbackPopover?.addEventListener("click", () => feedbackPopover.hidePopover());
    const inputs = dialog.querySelectorAll("input");
    for (const input of inputs) {
        input.addEventListener("input", () => feedbackPopover?.hidePopover());
    }

    async function tryChangeUsername() {
        const uEl = document.getElementById("change-username-username");
        const pEl = document.getElementById("change-username-password");
        const username = uEl?.value, password = pEl?.value;
        if (!username && !password) return;

        feedbackPopover?.hidePopover();

        uEl.disabled = true;
        pEl.disabled = true;

        try {
            await changeUsername(username, password);

            popo("Username Changed", true, "--password");

            uEl.value = "";
            pEl.value = "";
        } catch (err) {
            popo(err.message, false, err.field ?? "--password");
            console.error(err);
        } finally {
            uEl.disabled = false;
            pEl.disabled = false;
        }
    }

    const changeUsernameInputs = document.getElementById("change-username-form")?.querySelectorAll("input")
    if (changeUsernameInputs) for (const input of changeUsernameInputs) {
        input.addEventListener("keyup", e => {
            if (e.key === "Enter") tryChangeUsername();
        });
    }
    document.getElementById("change-username-button")?.addEventListener("click", tryChangeUsername);


    async function tryChangePassword() {
        const oEl = document.getElementById("change-password-old");
        const nEl = document.getElementById("change-password-new");
        const cEl = document.getElementById("change-password-confirm");
        const oldPwd = oEl?.value, newPwd = nEl?.value, confirm = cEl?.value;
        if (!oldPwd && !newPwd && !confirm) return;

        feedbackPopover?.hidePopover();

        oEl.disabled = true;
        nEl.disabled = true;
        cEl.disabled = true;

        try {
            await changePassword(oldPwd, newPwd, confirm);

            popo("Password Changed", true, "--new");

            oEl.value = "";
            nEl.value = "";
            cEl.value = "";
        } catch (err) {
            popo(err.message, false, err.field ?? "--new");
            console.error(err);
        } finally {
            oEl.disabled = false;
            nEl.disabled = false;
            cEl.disabled = false;
        }
    }

    const changePasswordInputs = document.getElementById("change-password-form")?.querySelectorAll("input");
    if (changePasswordInputs) for (const input of changePasswordInputs) {
        input.addEventListener("keyup", e => {
            if (e.key === "Enter") tryChangePassword();
        });
    }
    document.getElementById("change-password-button")?.addEventListener("click", tryChangePassword);

    // push notification setup button
    if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) {
        document.getElementById("push-notifications-settings-row")?.classList.remove("hidden");
        document.getElementById("push-notifications-setup-button")?.addEventListener("click", attemptAddPushMethod);
    }

    // email notification add button
    const addEmailInput = document.getElementById("email-notification-add-input");
    addEmailInput?.addEventListener("keyup", e => { if (e.key === "Enter") addEmailMethod(addEmailInput?.value); });
    document.getElementById("email-notification-add-button")?.addEventListener("click", () => addEmailMethod(addEmailInput?.value));
}

function boolify(val) {
    const vall = val.toLowerCase();
    if (vall === "true") return true;
    if (vall === "false") return false;
    return val;
}

// binds a segmented control to completely reflect and control a setting
function bindSegCtlSetting(el, setting) {
    // initialize the control to the current value of the setting
    setSegmentedControl(el, getSetting(setting).toString());

    // update the setting when the control is changed (user interaction)
    segmentedControlListener(el, async v => {
        try {
            await setSetting(setting, boolify(v));
        } catch (error) {
            popoEl(error.message, false, el.parentElement);
        }
    });

    // update the control when the setting is changed (from elsewhere in the code)
    bindSetting(setting, v => setSegmentedControl(el, v.toString()));
}

// calls fn with the new value when the segmented control is changed
function segmentedControlListener(el, fn) {
    const inputs = el.querySelectorAll("input");
    for (const input of inputs) {
        input.addEventListener("change", () => fn(input.value));
    }
}

// sets the given segmented control to the provided value
function setSegmentedControl(el, value) {
    const input = el.querySelector("input[value='" + value + "']");
    if (input) input.checked = true;
}

function addNavigationListeners() {
    // open button
    const openButton = document.getElementById("settings-dialog-open-button");
    openButton.addEventListener("click", () => openDialog());

    // close button
    const closeButton = document.getElementById("settings-dialog-close-button");
    closeButton.addEventListener("click", () => closeDialog());

    // side navigation
    const sideNavButtons = dialog.querySelectorAll("button.nav-item");
    for (const btn of sideNavButtons) {
        btn.addEventListener("click", () => smoothSetPage(btn.dataset.page));
    }

    // back button
    const backButton = document.getElementById("settings-dialog-back-button");
    backButton?.addEventListener("click", () => {
        dialog.classList.remove("open");
    });
}

// store the current page for view transition purposes
let currentPage = "display";

// thin wrapper over setPage to handle view transitions if supported
function smoothSetPage(p) {
    const box = dialog.querySelector(".pages");
    if (box.startViewTransition && p !== currentPage) {
        box.startViewTransition({ update() { setPage(p, true) } });
    } else {
        setPage(p, true);
    }
}

// navigate to a specific page within the settings
function setPage(p = "display", open = false) {
    // show the correct page (and hide all others)
    const pages = dialog.querySelectorAll(".pages .page");
    for (const page of pages) {
        if (page.dataset.page === p) {
            page.classList.remove("hidden");
        } else {
            page.classList.add("hidden");
        }
    }

    // store the current page
    currentPage = p;

    // highlight the correct button (and unhighlight all others)
    const buttons = dialog.querySelectorAll("button.nav-item");
    for (const btn of buttons) {
        if (btn.dataset.page === p) {
            btn.classList.add("open");
        } else {
            btn.classList.remove("open");
        }
    }

    if (open) dialog.classList.add("open");
    else dialog.classList.remove("open");

    feedbackPopover?.hidePopover();
}

function resetState() {
    const inputs = dialog.querySelectorAll("input[type=text], input[type=password]");
    for (const input of inputs) input.value = "";

    const popovers = dialog.querySelectorAll("[popover]");
    for (const popover of popovers) popover.hidePopover();
}

// opens the dialog
export function openDialog() {
    resetState();
    setPage();
    dialog.showModal();
}

// closes the dialog
export function closeDialog() {
    dialog.close();
}