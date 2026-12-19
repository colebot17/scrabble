function manageNotifications() {
    $('#notificationManagerModal').modalOpen();
    emailBox.value = "";
    addEmailButton.disabled = true;
    displayNotificationMethods();
    setNotificationPage();
}

function displayNotificationMethods() {
    const container = document.getElementById("notificationMethodsList");
    container.innerHTML = "";

    for (let i = 0; i < account.notificationMethods.length; i++) {
        const met = account.notificationMethods[i];

        const methodEl = document.createElement("div");
        methodEl.className = "friendListItem notificationMethod";
        
        const methodInfo = document.createElement("div");
        methodInfo.className = "method-info";

        const methodTitle = document.createElement("span");
        methodTitle.className = "method-title";

        methodInfo.appendChild(methodTitle);

        methodEl.appendChild(methodInfo);

        if (met.methodId) {
            const removeMethodButton = document.createElement("button");
            removeMethodButton.className = "iconButton";
            removeMethodButton.addEventListener("click", () => removeNotificationMethod(met.methodId));
            removeMethodButton.innerHTML = /* html */ `<span class="material-symbols-rounded">remove</span>`;
            methodEl.appendChild(removeMethodButton);
        }

        switch (met.type) {
            case "email": 
                methodTitle.innerHTML = met.address;
                if (!met.enabled) {
                    const disabledChip = document.createElement("span");
                    disabledChip.className = "chip disabled-label finePrint";
                    disabledChip.innerHTML = "Unsubscribed";
                    methodInfo.appendChild(disabledChip);
                }
                break;
            case "push":
                methodTitle.innerHTML = "Push Notifications";

                const otherBrowserPrint = document.createElement("span");
                otherBrowserPrint.className = "finePrint";
                otherBrowserPrint.innerHTML = met.userAgent;
                methodInfo.appendChild(otherBrowserPrint);

                const chipRow = document.createElement("div");
                chipRow.className = "emptyHidden flex wrap flexStart";
                methodInfo.appendChild(chipRow);

                let expiredChip;
                if (!met.enabled) {
                    expiredChip = document.createElement("span");
                    expiredChip.className = "chip disabled-label finePrint";
                    expiredChip.innerHTML = "Expired";
                    chipRow.appendChild(expiredChip);
                }

                function addThisBrowserChip() {
                    otherBrowserPrint.remove();

                    const thisBrowserChip = document.createElement("span");
                    thisBrowserChip.className = "chip this-browser finePrint";
                    thisBrowserChip.innerHTML = "This Browser";
                    chipRow.prepend(thisBrowserChip);

                    if (Notification?.permission !== "granted") {
                        const permissionChip = document.createElement("span");
                        permissionChip.className = "chip finePrint";

                        if (Notification?.permission === "default") {
                            permissionChip.classList.add("permission-needed");
                            permissionChip.innerHTML = "Permission Needed";
                            permissionChip.addEventListener("click", () => attemptAddPushMethod());
                        } else {
                            permissionChip.classList.add("permission-blocked");
                            permissionChip.innerHTML = "Permission Blocked";
                        }

                        chipRow.appendChild(permissionChip);
                        expiredChip.remove();
                    }
                }
                
                if (met.deviceId && localStorage.getItem("did")) {
                    if (localStorage.getItem("did") === met.deviceId) {
                        addThisBrowserChip();
                    }
                } else {
                    getExistingPushSubscription().then(sub => {
                        if (sub?.endpoint && sub.endpoint === met.subscription.endpoint) {
                            addThisBrowserChip();
                            if (met.deviceId) localStorage.setItem("did", met.deviceId);
                        }
                    });
                }

                break;
            default:
                break;
        }

        if (met.loading) {
            const spinner = document.createElement("span");
            spinner.className = "material-symbols-rounded smallIcon spins";
            spinner.innerHTML = "progress_activity";
            methodTitle.appendChild(spinner);
        }
        if (met.error) {
            const error = document.createElement("span");
            error.className = "chip error-label finePrint";
            error.style.color = "red";
            error.innerHTML = "Sync Error";
            methodTitle.appendChild(error);
        }

        container.appendChild(methodEl);
    }

    if (account.notificationMethods.length === 0) {
        container.innerHTML = "<span class='friendListItem'>Add a method below to receive notifications.</span>";
    }
}


const EMAIL_REGEX = /.+\@.+\..+/i;

const emailBox = document.getElementById('addNotificationEmailBox');
const addEmailButton = document.getElementById('addEmailNotificationMethodButton');
emailBox.addEventListener('keyup', e => {
    if (e.key === "Enter") {
        addEmailNotificationMethod();
    } else {
        addEmailButton.disabled = !EMAIL_REGEX.test(emailBox.value);
    }
});

async function addEmailNotificationMethod() {
    const email = document.getElementById('addNotificationEmailBox').value.trim();

    if (!email) return;
    if (!EMAIL_REGEX.test(email)) {
        textModal("Error", "Not a valid email address");
        return;
    }
    if (account.notificationMethods.find(a => a.type === "email" && a.enabled === true && a.address === email)) {
        textModal("Error", "You're already getting notifications at this address.");
        return;
    }

    addEmailButton.disabled = true;

    try {
        const mid = crypto.randomUUID();
        const res = await request('notifications/addEmail.php', {
            user: account.id,
            pwd: account.pwd,
            address: email,
            methodId: mid
        });

        if (res.errorLevel) throw new Error(res.message);

        account.notificationMethods.push({
            type: "email",
            enabled: true,
            address: email,
            methodId: mid
        });
        displayNotificationMethods();

        toast("Email Added", "Check your email for a confirmation");
    } catch (error) {
        textModal("Error", error.message);
    } finally {
        emailBox.value = "";
        addEmailButton.disabled = false;
        setNotificationPage();
    }
}

async function getExistingPushSubscription() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;

    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return null;

    return reg.pushManager.getSubscription();
}

function initializePush() {
    if (!("serviceWorker" in navigator && "PushManager" in window)) return;

    const btn = document.getElementById('pushSubscribeButton');
    btn.disabled = false;
    btn.title = "";
    
    navigator.serviceWorker.register("pushWorker.js?v=18");

    btn.addEventListener('click', () => {
        attemptAddPushMethod();
    });
}

initializePush();

async function attemptAddPushMethod() {
    const perm = await Notification.requestPermission();

    displayNotificationMethods();

    switch (perm) {
        case "granted":
            const worker = await navigator.serviceWorker.ready;
            const sub = await worker.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlB64ToUint8Array("BDFxOE30BWtMOXpSGFdcTY5GrhGeI4EZZJG-TOVnK56J5Ehg-UTTevPDsuZ5owHVYYgBV_A8pdHFc-cDrhQWyFU")
            });
            addPushNotificationMethod(sub);
            return true;
        case "default":
            textModal("Permission Error", "You didn't allow notifications. Try again and press \"Allow\" in the browser pop-up.");
            return false;
        case "denied":
            textModal("Permission Error", "You've denied notifications. Enable them in your browser settings to receive notifications through this browser.");
            return false;
    }
}

async function addPushNotificationMethod(subscription) {
    let did = localStorage.getItem("did");
    if (!did) {
        did = crypto.randomUUID();
        localStorage.setItem("did", did);
    }

    let existingMethod;
    for (const met of account.notificationMethods) {
        if (met.type === "push" && (met.subscription.endpoint === subscription.endpoint || met.deviceId === did)) {
            existingMethod = met;
        }
    }

    if (!existingMethod) {
        const mid = crypto.randomUUID();
        existingMethod = {
            type: "push",
            enabled: true,
            subscription,
            userAgent: navigator.userAgent,
            deviceId: did,
            methodId: mid
        };
        account.notificationMethods.push(existingMethod);
    }

    existingMethod.loading = true;
    displayNotificationMethods();

    try {
        const res = await request('notifications/addPush.php', {
            user: account.id,
            pwd: account.pwd,
            subscription: JSON.stringify(subscription),
            userAgent: navigator.userAgent,
            deviceId: did,
            methodId: existingMethod.methodId
        });

        if (res.errorLevel > 0) throw new Error(res.message);

        existingMethod.enabled = true;
        delete existingMethod.error;
    } catch (error) {
        textModal("Error", error.message);
        existingMethod.error = true;
    } finally {
        delete existingMethod.loading;
        displayNotificationMethods();
    }
}

async function removeNotificationMethod(mid) {
    let deleteMethod;
    for (const met of account.notificationMethods) {
        if (met.methodId === mid) deleteMethod = met;
    }
    if (!deleteMethod) {
        displayNotificationMethods();
        return;
    }

    deleteMethod.loading = true;
    displayNotificationMethods();

    try {
        const res = await request('notifications/removeMethod.php', {
            user: account.id,
            pwd: account.pwd,
            mid: deleteMethod.methodId
        });

        if (res.errorLevel) throw new Error(res.message);

        account.notificationMethods.splice(account.notificationMethods.indexOf(deleteMethod), 1);
    } catch (error) {
        textModal("Error", error.message);
        delete deleteMethod.loading;
        deleteMethod.error = true;
    } finally {
        displayNotificationMethods();
    }
}