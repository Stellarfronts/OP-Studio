const portraitGallery = (() => {
    const byId = id => document.getElementById(id);
    const dialog = byId("portraitFinder"), open = byId("findPortraits"), form = byId("portraitSearch");
    const name = byId("portraitName"), preset = byId("portraitPreset");
    let target;

    function link(label, href) {
        const a = document.createElement("a");
        a.textContent = label;
        a.href = href;
        a.rel = "noopener noreferrer";
        a.target = "_blank";
        return a;
    }
    function validTarget() {
        return !viewMode && !readOnlyMode && !workspaceLoading && target && target === getActiveTemplate();
    }
    for (const [key,[label]] of Object.entries(portraits.presets)) preset.add(new Option(label,key));
    form.onsubmit = event => {
        event.preventDefault();
        if (!validTarget() || !name.value.trim()) return name.focus();
        const url = new URL("https://www.google.com/search");
        url.search = new URLSearchParams({tbm:"isch", safe:"active", q:portraits.queryFor(name.value,preset.value)});
        window.open(url.href, "_blank", "noopener,noreferrer");
        dialog.close();
    };
    open.onclick = () => {
        target = getActiveTemplate();
        if (!validTarget()) return;
        name.value = byId("templateTitle").value.trim();
        preset.value = "neutral";
        dialog.showModal();
    };
    byId("portraitClose").onclick = () => dialog.close();
    dialog.onclose = () => { target = null; };

    function credit(image) {
        const p = image.portrait;
        if (!portraitThumbs.isPhotoSource(p?.source)) return null;
        const host = p.source.includes("commons.wikimedia.org/") ? "Wikimedia Commons" : "Flickr";
        const a = link("Photo source",p.source);
        a.title = [p.title,p.author,p.license,image.crop || p.cropped ? "Cropped" : "Resized JPEG",host].join(" · ");
        a.setAttribute("aria-label",a.title);
        a.draggable = false;
        return a;
    }
    return {credit};
})();
