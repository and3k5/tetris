import { options } from ".";

export function initOptionsFromUrl(url: URL) {
    if (url.searchParams.get("setup") != null) options.setup = url.searchParams.get("setup");

    if (url.searchParams.get("next") != null) options.next = url.searchParams.get("next");

    if (url.searchParams.get("simulate") != null)
        options.simulate = url.searchParams.get("simulate") === "1";

    if (url.searchParams.get("speed") != null) options.speed = url.searchParams.get("speed");

    if (url.searchParams.get("smart") != null) options.smart = url.searchParams.get("smart");

    if (url.searchParams.get("clickTick") != null)
        options.clickTick = url.searchParams.get("clickTick") === "1";

    if (url.searchParams.get("view") != null) options.view = url.searchParams.get("view");
}
