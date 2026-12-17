(() => {
    function sync() {
        const value = studioThemes.get("lighting");
        const root = document.documentElement;
        if (value === "off") delete root.dataset.lighting;
        else root.dataset.lighting = value;
        const picker = document.getElementById("lightingMode");
        if (picker) picker.value = value;
    }
    studioThemes.subscribe(sync);
    document.addEventListener("DOMContentLoaded", () => {
        sync();
        document.getElementById("lightingMode")?.addEventListener("change", event => {
            studioThemes.set("lighting", event.target.value);
        });
    });
})();
