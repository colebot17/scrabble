import { FieldError } from "./error.js";
import { request } from "./util-module.js";
import { legacy } from "./legacy.js";

export async function changeUsername(username, password) {
    // process username
    username = username.trim();

    if (password !== legacy.account().pwd)
        throw new FieldError("Incorrect Password", "--password");
    if (username.length < 2)
        throw new FieldError("Username must be at least 2 characters", "--username");

    const res = await request("change-username.php", { user: legacy.account().id, pwd: password, newName: username });
    if (res.errorLevel > 0) throw res.field ? new FieldError(res.message, res.field) : new Error(res.message);

    // re-sign-in
    legacy.signIn(username, legacy.account().pwd, false);
}

export async function changePassword(oldPassword, newPassword, confirmPassword) {
    if (oldPassword !== legacy.account().pwd)
        throw new FieldError("Incorrect Old Password", "--old");
    if (newPassword.length < 8)
        throw new FieldError("Password must be at least 8 characters", "--new");
    if (new TextEncoder().encode(newPassword).length > 72)
        throw new FieldError("Password cannot be longer than 72 bytes", "--new");
    if (newPassword !== confirmPassword)
        throw new FieldError("Passwords don't match", "--confirm");

    const res = await request("change-password.php", { user: legacy.account().id, pwd: oldPassword, newPwd: newPassword });
    if (res.errorLevel > 0) throw res.field ? new FieldError(res.message, res.field) : new Error(res.message);

    // re-sign-in
    legacy.signIn(legacy.account().name, newPassword, false);
}