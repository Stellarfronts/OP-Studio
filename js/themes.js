// Only trusted, bundled packs. A saved ID can never provide CSS or an asset URL.
const studioThemes = (() => {
    const packs = new Map([
        ["default", {name: "OP Studio", defaults: {}}],
        ["sample", {name: "Studio sample", defaults: {
            font: "pixel", lighting: "low", format: "letters", colors: "true"
        }}]
    ]);
    const fields = {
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
        const id = read(key);
        saved = packs.has(id) ? id : "default";
        overrides = {};
        for (const [field, [name, ...values]] of Object.entries(fields)) {
            const value = read(name);
            if (values.includes(value)) overrides[field] = value;
        }
        cancel();
    }
    function get(field) {
        return draft[field] ?? packs.get(selected).defaults[field] ?? fields[field][1];
    }
    function pending() {
        return selected !== saved || Object.keys(fields).some(k => draft[k] !== overrides[k]);
    }
    function refresh() {
        if (selected === "default") delete root.dataset.pack;
        else root.dataset.pack = selected;
        for (const listener of listeners) listener();
    }
    function subscribe(listener) {
        listeners.add(listener);
        listener();
    }
    function preview(id, clear = false) {
        if (!packs.has(id)) return;
        selected = id;
        if (clear) draft = {};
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
            if (draft[field] !== overrides[field]) write(name, draft[field]);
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
        const menu = document.getElementById("settingsMenu");
        const actions = document.getElementById("packActions");
        const defaults = document.getElementById("packDefaults");
        for (const [id, pack] of packs) picker.add(new Option(pack.name, id));
        subscribe(() => {
            picker.value = selected;
            actions.hidden = !pending();
            defaults.disabled = !Object.keys(draft).length;
            document.getElementById("packReset").disabled = selected === "default";
        });
        picker.onchange = () => preview(picker.value);
        defaults.onclick = () => preview(selected, true);
        document.getElementById("packReset").onclick = () => {
            draft = {...overrides};
            preview("default");
        };
        document.getElementById("packApply").onclick = apply;
        document.getElementById("packCancel").onclick = cancel;
        new MutationObserver(() => {
            if (!menu.classList.contains("open") && pending()) cancel();
        }).observe(menu, {attributes: true, attributeFilter: ["class"]});
        window.addEventListener("pagehide", () => { if (pending()) cancel(); });
    });
    return {get, set, subscribe};
})();
