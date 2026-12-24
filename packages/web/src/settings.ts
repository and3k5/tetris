/** Reads and writes on/off settings. Storage can be unavailable, e.g. in private browsing. */
export function loadSetting(name: string, defaultValue: boolean) {
    try {
        const value = localStorage.getItem(`tetris.${name}`);
        return value == null ? defaultValue : value === "1";
    } catch {
        return defaultValue;
    }
}

export function saveSetting(name: string, value: boolean) {
    try {
        localStorage.setItem(`tetris.${name}`, value ? "1" : "0");
    } catch {
        // the setting then only lasts until the page is closed
    }
}

export function loadNumber(name: string, defaultValue: number) {
    try {
        const value = Number(localStorage.getItem(`tetris.${name}`) ?? defaultValue);
        return Number.isFinite(value) ? value : defaultValue;
    } catch {
        return defaultValue;
    }
}

export function saveNumber(name: string, value: number) {
    try {
        localStorage.setItem(`tetris.${name}`, String(value));
    } catch {
        // the number then only lasts until the page is closed
    }
}
