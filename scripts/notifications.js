import Bowser from "../libraries/bowser.js";
import { classEl, iconButtonEl } from "./element.js";
import { accountRequest } from "./util-module.js";
import { popo } from "./settings-dialog.js";

let methods = [];

export function initMethods(notificationMethods) {
    methods = notificationMethods;
    fillLists();
}

function fillLists() {
    const lists = document.getElementsByClassName("notification-methods-list");
    for (const list of lists) {
        list.innerHTML = "";
        for (const method of methods) {
            const methodEl = classEl("div", "notification-method");

            const infoEl = classEl("span", "notification-method-info");
            switch (method.type) {
                case "email":
                    infoEl.innerHTML = method.address;
                    break;
                case "push":
                    if (method.platform) {
                        const line1 = classEl("span", "small", { innerHTML: method.platform });
                        infoEl.appendChild(line1);
                        const line2 = classEl("span", "small textColorLight", { innerHTML: "Push" });
                        infoEl.appendChild(line2);
                    } else {
                        infoEl.innerHTML = "Push";
                    }
                    break;
                default:
                    infoEl.innerHTML = method.type;
                    break;
            }
            methodEl.appendChild(infoEl);

            const controlsEl = classEl("span", "flex");

            const spinnerEl = classEl("span", "material-symbols-rounded smallIcon spins hidden");
            spinnerEl.innerHTML = "progress_activity";
            controlsEl.appendChild(spinnerEl);

            const chipListEl = classEl("span", "chip-list emptyHidden");
            let disabledChip;
            if (!method.enabled) {
                const text = method.type === "email" ? "Unsubscribed" : method.type === "push" ? "Expired" : "Disabled";
                disabledChip = classEl("span", "chip error-label", { innerHTML: text });
                chipListEl.appendChild(disabledChip);
            }
            function addThisBrowserChip() {
                const thisBrowserChip = classEl("span", "chip", { innerHTML: "This Browser" });
                chipListEl.prepend(thisBrowserChip);

                if (Notification?.permission !== "granted") {
                    const blocked = Notification?.permission === "denied";
                    const permissionChip = classEl(
                        "span",
                        "chip" + (blocked ? " permission-blocked" : " permission-needed"),
                        { innerHTML: blocked ? "Permission Blocked" : "Permission Needed" }
                    );
                    if (!blocked) permissionChip.addEventListener("click", () => attemptAddPushMethod());
                    chipListEl.appendChild(permissionChip);
                    disabledChip?.remove();
                }
            }
            if (method.type === "push") {
                if (method.did && localStorage.getItem("did")) {
                    if (localStorage.getItem("did") === method.did) {
                        addThisBrowserChip();
                    }
                } else {
                    getExistingPushSubscription().then(sub => {
                        if (sub?.endpoint && sub.endpoint === method.subscription.endpoint) {
                            addThisBrowserChip();
                            if (method.did) localStorage.setItem("did", method.did);
                        }
                    });
                }
            }
            controlsEl.appendChild(chipListEl);

            const removeButton = iconButtonEl("remove", true);
            removeButton.addEventListener("click", async () => {
                try {
                    spinnerEl.classList.remove("hidden");
                    await removeMethod(method.mid);
                } catch (err) {
                    spinnerEl.classList.add("hidden");
                    popo(err.message, false, "--methods-list");
                    console.error(err);
                }
            });
            controlsEl.appendChild(removeButton);

            methodEl.appendChild(controlsEl);

            list.appendChild(methodEl);
        }
    }
}

export async function attemptAddPushMethod() {
    const perm = await Notification.requestPermission();

    fillLists();

    switch (perm) {
        case "granted":
            const worker = await navigator.serviceWorker.ready;
            const sub = await worker.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlB64ToUint8Array("BDFxOE30BWtMOXpSGFdcTY5GrhGeI4EZZJG-TOVnK56J5Ehg-UTTevPDsuZ5owHVYYgBV_A8pdHFc-cDrhQWyFU")
            });
            await addPushMethod(sub);
            return true;
        case "default":
            popo("You didn't allow notifications", false, "--methods-list");
            return false;
        case "denied":
            popo("You denied notifications", false, "--methods-list");
            return false;
    }
}

async function addPushMethod(subscription) {
    let did = localStorage.getItem("did");
    if (!did) {
        did = crypto.randomUUID();
        localStorage.setItem("did", did);
    }

    const platform = getCurrentPlatform();
    
    const spinner = document.getElementById("push-notifications-spinner");
    const button = document.getElementById("push-notifications-setup-button");
    spinner?.classList?.remove("hidden");
    if (button) button.disabled = true;

    const existingMethod = methods.find(a => 
        a.type === "push" &&
        (a.subscription.endpoint === subscription.endpoint ||
            a.did === did)
    );

    try {
        const res = await accountRequest("notifications/add-push.php", {
            subscription: JSON.stringify(subscription),
            platform: platform, did,
            mid: existingMethod?.mid 
        });
        if (res.errorLevel) throw new Error(res.message);

        if (existingMethod) {
            existingMethod.enabled = true;
            existingMethod.subscription = subscription;
            existingMethod.platform = platform;
            existingMethod.did = did;
        } else {
            methods.push({
                type: "push", enabled: true,
                subscription, did, platform
            });
        }
    } catch (error) {
        popo(error.message, false, "--push-row");
        console.error(error);
    } finally {
        fillLists();
        spinner?.classList?.add("hidden");
        if (button) button.disabled = false;
    }
}

async function getExistingPushSubscription() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;

    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return null;

    return reg.pushManager.getSubscription();
}

export async function addEmailMethod(email) {
    if (!email) return;
    email = email.trim().toLowerCase();
    if (!/.+\@.+\..+/i.test(email)) {
        popo("Invalid Email Address", false, "--notification-email");
        return;
    }

    const input = document.getElementById("email-notification-add-input");
    const addButton = document.getElementById("email-notification-add-button");
    if (addButton) addButton.disabled = true;

    try {
        const res = await accountRequest("notifications/add-email.php", {
            address: email
        });
        if (res.errorLevel) throw new Error(res.message);

        const existingMethod = methods.find(a => a.type === "email" && a.address === email);
        if (existingMethod) {
            existingMethod.enabled = true;
            existingMethod.mid = res.mid;
            popo("Method Updated", true, "--notification-email");
        } else {
            methods.push({
                type: "email", enabled: true,
                address: email, mid: res.mid
            });
            popo("Method Added", true, "--notification-email");
        }
        if (input) input.value = "";    
    } catch (err) {
        popo(err.message, false, "--notification-email");
        console.error(err);
    } finally {
        fillLists();
        if (addButton) addButton.disabled = false;
    }
}

async function removeMethod(mid) {
    await accountRequest("notifications/remove-method.php", { mid });
    methods.splice(methods.findIndex((a => a.mid === mid)), 1);
    fillLists();
}

function getCurrentPlatform() {
    const { browser, os } = Bowser.parse(navigator.userAgent, navigator.userAgentData);
    if (browser?.name && os?.name) {
        return browser.name + " / " + os.name;
    }
    if (browser.name) return browser.name;
    if (os.name) return os.name;
    return undefined;
}