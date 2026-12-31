import { legacy } from "./legacy.js";

export function request(filename, dataObj) {
	const url = '//' + location.host + location.pathname + '/php/' + filename;
	const data = new URLSearchParams(dataObj).toString();

	return new Promise((resolve, reject) => {
		fetch(url, {
			method: 'POST',
			body: data,
			headers: {'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'}
		}).then(response => response.json()).then(res => resolve(res)).catch(reason => reject(reason));
	});
}

export async function accountRequest(filename, dataObj) {
	return await request(filename, { user: legacy.account().id, pwd: legacy.account().pwd, ...dataObj });
}

export function titleCase(s) {
    return s.split(" ").map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}