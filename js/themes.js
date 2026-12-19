// Only trusted, bundled packs. A saved ID can never provide CSS or an asset URL.
const studioThemes = (() => {
    const packs = new Map([
        ["default", {name: "Original OP Studio", defaults: {}}],
        ["original",{name:"White",page:"original",defaults:{}}],
        ["scarlet", {name:"Scarlet Conservatory", page:"ivory", night:"royal", nav:"velvet",
            defaults:{font:"times", lighting:"medium", royalDecor:"false", jewelLevel:"ornate",
                jewelDesign:"key", jewelMetal:"gold", jewelStone:"sapphire", jewelSides:"false", progress:"brass"}}],
        ["cards", {name: "Playing Cards", page:"ivory", night:"charcoal", nav:"royal",
            defaults:{font:"times", royalDecor:"true", progress:"brass"}}],
    ]);
    const backgrounds = new Map([
        ["pine","Evergreen & colored lights"], ["stars","Celestial starlight"],
        ["original","White"], ["custom","Uploaded image"]
    ]);
    for (const [page,name] of backgrounds) {
        if (!packs.has(page)) packs.set(page,{name,page,defaults:{}});
    }
    packs.set("ink",{name:"Chinese Ink Landscape", page:"ink", night:"ink",
        defaults:{font:"times", royalDecor:"false"}});
    const packOnly = {
        jewelLevel:"off", jewelMetal:"silver", jewelStone:"emerald", jewelDesign:"pendant",
        jewelMotion:"true", jewelNav:"true", jewelSides:"true", jewelPanels:"false", jewelPortraits:"false",
        progress:"star"
    };
    const fields = {
        emblem: ["opsEmblemStyle", "off", "pennant", "insignia", "ancient"],
        highlights: ["opsHighlights", "glass", "heritage"],
        royalDecor: ["opsRoyalDecor", "true", "false"],
        font: ["opsFont", "default", "pixel", "times", "hand", "script"],
        lighting: ["opsDecorativeLighting", "off", "low", "medium", "high"],
        format: ["opsResultFormat", "standard", "functions", "letters", "axes"],
        colors: ["opsResultColors", "false", "true"]
    };
    const key = "opsThemePack";
    const root = document.documentElement;
    const listeners = new Set();
    let saved, selected, overrides, draft;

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
        saved = packs.has(id) ? id : "default";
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
        cancel();
    }
    function get(field) {
        return draft[field] ?? packs.get(selected).defaults[field] ?? packOnly[field] ?? fields[field][1];
    }
    function pending() {
        return selected !== saved || Object.keys(fields).some(k => draft[k] !== overrides[k]);
    }
    function refresh() {
        const pack = backgrounds.has(selected) ? "default" : selected;
        if (pack === "default") delete root.dataset.pack;
        else root.dataset.pack = pack;
        if (pack === "default") delete root.dataset.finish;
        else root.dataset.finish = pack;
        root.dataset.progress = get("progress");
        root.dataset.highlights = get("highlights");
        root.dataset.royalDecor = get("royalDecor");
        for (const listener of listeners) listener();
    }
    function subscribe(listener) {
        listeners.add(listener);
        listener();
    }
    function preview(id) {
        if (!packs.has(id)) return;
        selected = id;
        refresh();
    }
    function cancel() {
        selected = saved;
        draft = {...overrides};
        refresh();
    }
    function apply() {
        if (selected !== saved) write(key, selected);
        for (const [field, [name]] of Object.entries(fields)) {
            if (draft[field] !== overrides[field]) {
                write(name, draft[field]);
                if (field === "highlights" && !draft[field]) {
                    for (const old of ["opsCoinColor","opsCoinPalette","opsNotePalette"]) write(old,null);
                }
            }
        }
        saved = selected;
        overrides = {...draft};
        refresh();
    }
    function set(field, value) {
        const [name, ...values] = fields[field];
        if (!values.includes(value)) return;
        if (!pending()) {
            overrides[field] = value;
            write(name, value);
        }
        draft[field] = value;
        refresh();
    }
    restore();
    window.addEventListener("storage", event => {
        if (event.key === null || event.key === key || Object.values(fields).some(([name]) => event.key === name)) restore();
    });
    document.addEventListener("DOMContentLoaded", () => {
        const picker = document.getElementById("themePack");
        if (!picker) return;
        for (const style of ["glass","heritage"]) {
            const button = document.getElementById(style+"Highlights");
            button.onchange = () => { if (button.checked) set("highlights",style); };
            subscribe(() => button.checked = get("highlights") === style);
        }
        const royal = document.getElementById("royalDecor");
        royal.onchange = () => set("royalDecor", String(royal.checked));
        subscribe(() => {
            royal.checked = get("royalDecor") === "true";
        });
        const menu = document.getElementById("settingsMenu");
        const actions = document.getElementById("packActions");
        for (const [id, pack] of packs) {
            const option = new Option(pack.name, id);
            option.hidden = id === "custom";
            picker.add(option);
        }
        subscribe(() => {
            picker.value = selected;
            actions.hidden = !pending();
        });
        picker.onchange = () => preview(picker.value);
        document.getElementById("packApply").onclick = apply;
        document.getElementById("packCancel").onclick = cancel;
        new MutationObserver(() => {
            if (!menu.classList.contains("open") && pending()) cancel();
        }).observe(menu, {attributes: true, attributeFilter: ["class"]});
        window.addEventListener("pagehide", () => { if (pending()) cancel(); });
    });
    function backdrop(target,dark) {
        const pack = packs.get(selected);
        return (target === "nav" ? pack.nav : dark && pack.night || pack.page) || "theme";
    }
    function removeUpload() {
        if (saved==="custom") {
            saved="default";
            write(key,saved);
        }
        if (selected==="custom") selected=saved;
        refresh();
    }
    return {get, set, subscribe, backdrop, preview, removeUpload};
})();
