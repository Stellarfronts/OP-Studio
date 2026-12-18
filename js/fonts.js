(() => {
    const root = document.documentElement;
    let previous;
    function sync() {
        const font = studioThemes.get("font");
        if (font === "default") delete root.dataset.font;
        else root.dataset.font = font;
        const picker = document.getElementById("fontChoices");
        if (picker) picker.value = font;
        if (document.body && previous !== font) {
            previous = font;
            requestAnimationFrame(() => {
                document.fonts.ready.then(() => document.dispatchEvent(new Event("studiofontchange")));
            });
        }
    }
    studioThemes.subscribe(sync);
    document.addEventListener("DOMContentLoaded", () => {
        sync();
        document.getElementById("fontChoices")?.addEventListener("change", event => {
            studioThemes.set("font", event.target.value);
        });
    });
})();
