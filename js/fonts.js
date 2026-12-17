(() => {
    const key = "opsFont";
    const root = document.documentElement;
    const choices = ["default", "pixel", "times", "hand", "script"];
    function apply(value) {
        const font = choices.includes(value) ? value : "default";
        if (font === "default") delete root.dataset.font;
        else root.dataset.font = font;
        const radio = document.querySelector('#fontChoices input[value="' + font + '"]');
        if (radio) radio.checked = true;
        if (document.body) requestAnimationFrame(() => {
            document.fonts.ready.then(() => document.dispatchEvent(new Event("studiofontchange")));
        });
    }

    let saved;
    try { saved = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
    apply(saved);
    window.addEventListener("storage", event => {
        if (event.key === key || event.key === null) apply(event.newValue);
    });
    document.addEventListener("DOMContentLoaded", () => {
        const picker = document.getElementById("fontChoices");
        if (!picker) return;
        apply(root.dataset.font);
        picker.addEventListener("change", event => {
            const value = event.target.value;
            apply(value);
            try { localStorage.setItem(key, value); } catch { /* Keep the session preference. */ }
        });
    });
})();
