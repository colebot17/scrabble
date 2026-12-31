export function el(tag, props = {}) {
    const element = document.createElement(tag);
    for (const key of Object.keys(props)) element[key] = props[key];
    return element;
}

export function classEl(tag, className, props) {
    return el(tag, { ...props, className });
}

export function idEl(tag, id, props) {
    return el(tag, { ...props, id });
}

export function iconEl(icon, small = false) {
    const icn = classEl("span", "material-symbols-rounded");
    if (small) icn.classList.add("smallIcon");
    icn.innerHTML = icon;
    return icn;
}

export function iconButtonEl(icon, small) {
    const btn = classEl("button", "iconButton");
    const icn = iconEl(icon, small);
    btn.appendChild(icn);
    return btn;
}