// Only trusted, bundled packs. A saved ID can never provide CSS or an asset URL.
const studioThemes = (() => {
    const packs = new Map([
        ["original",{name:"White",page:"original",defaults:{}}],
        ["default", {name: "Cream", defaults: {}}],
        ["cards", {name: "Playing Cards", page:"ivory", night:"charcoal", nav:"royal",
            defaults:{font:"times", progress:"brass"}}],
    ]);
    const backgrounds = new Map([
        ["pine","Evergreen & colored lights"], ["stars","Celestial starlight"],
        ["original","White"]
    ]);
    for (const [page,name] of backgrounds) {
        if (!packs.has(page)) packs.set(page,{name,page,defaults:{}});
    }
    packs.set("ink",{name:"Chinese Ink Landscape", page:"ink", night:"ink",
        defaults:{font:"times"}});
    const packOnly = {
        jewelLevel:"off", jewelMetal:"silver", jewelStone:"emerald", jewelDesign:"pendant",
        jewelMotion:"true", jewelNav:"true", jewelSides:"true", jewelPanels:"false", jewelPortraits:"false",
        progress:"star"
    };
    const fields = {
        headerIcons: ["opsHeaderIcons", "glass", "classic", "photos", "mono"],
        emblem: ["opsEmblemStyle", "off", "pennant", "insignia", "ancient"],
        highlights: ["opsHighlights", "glass", "heritage"],
        font: ["opsFont", "default", "pixel", "times", "hand", "script"],
        lighting: ["opsDecorativeLighting", "off", "low", "medium", "high"],
        format: ["opsResultFormat", "standard", "functions", "letters", "axes"],
        colors: ["opsResultColors", "false", "true"]
    };
    const key = "opsThemePack";
    const root = document.documentElement;
    const listeners = new Set();
    let selected, overrides;

    function read(name) {
        try { return localStorage.getItem(name); } catch { return null; }
    }
    function write(name, value) {
        try {
            if (value == null) localStorage.removeItem(name);
            else localStorage.setItem(name, value);
        } catch { /* Continue with in-memory preferences. */ }
    }
    function restore() {
        let id = read(key);
        // Older standalone backgrounds used a separate preference and image slot.
        if (!id) {
            const prefix = "ops.backgrounds.v1.";
            const slot = read(prefix+"sharedSlot") || (read("opsDarkMode")==="true" ? "dark.page" : "light.page");
            try {
                const legacy = JSON.parse(read(prefix+slot))?.name;
                if (backgrounds.has(legacy)) id = legacy;
            } catch { /* Ignore invalid legacy JSON. */ }
        }
        selected = packs.has(id) ? id : "original";
        overrides = {};
        for (const [field, [name, ...values]] of Object.entries(fields)) {
            const value = read(name);
            if (values.includes(value)) overrides[field] = value;
        }
        // Keep an explicit matching pair. Mixed and retired settings start in Glass.
        if (!overrides.highlights && read("opsCoinColor")==="true" &&
            read("opsCoinPalette")==="heritage" && read("opsNotePalette")==="heritage") {
            overrides.highlights="heritage";
        }
        refresh();
    }
    function get(field) {
        return overrides[field] ?? packs.get(selected).defaults[field] ?? packOnly[field] ?? fields[field][1];
    }
    function refresh() {
        const pack = backgrounds.has(selected) ? "default" : selected;
        if (pack === "default") delete root.dataset.pack;
        else root.dataset.pack = pack;
        if (pack === "default") delete root.dataset.finish;
        else root.dataset.finish = pack;
        root.dataset.progress = get("progress");
        root.dataset.highlights = get("highlights");
        root.dataset.headerIcons = get("headerIcons");
        root.dataset.background = selected;
        for (const listener of listeners) listener();
    }
    function subscribe(listener) {
        listeners.add(listener);
        listener();
    }
    function set(field, value) {
        const [name, ...values] = fields[field];
        if (!values.includes(value)) return;
        overrides[field] = value;
        write(name, value);
        refresh();
    }
    restore();
    window.addEventListener("storage", event => {
        if (event.key === null || event.key === key || Object.values(fields).some(([name]) => event.key === name)) restore();
    });
    document.addEventListener("DOMContentLoaded", () => {
        const picker = document.getElementById("themePack");
        if (!picker) return;
        const icons = document.getElementById("headerIcons");
        icons.onchange = () => set("headerIcons", icons.value);
        subscribe(() => { icons.value = get("headerIcons"); });
        for (const style of ["glass","heritage"]) {
            const button = document.getElementById(style+"Highlights");
            button.onchange = () => { if (button.checked) set("highlights",style); };
            subscribe(() => button.checked = get("highlights") === style);
        }
        for (const [id, pack] of packs) picker.add(new Option(pack.name, id));
        subscribe(() => { picker.value = selected; });
        picker.onchange = () => {
            if (!packs.has(picker.value)) return;
            selected = picker.value;
            write(key, selected);
            refresh();
        };
    });
    function backdrop(target,dark) {
        const pack = packs.get(selected);
        return (target === "nav" ? pack.nav : dark && pack.night || pack.page) || "theme";
    }
    return {get, set, subscribe, backdrop};
})();
