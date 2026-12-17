// File picker and drops share the same checks, sizing and workspace save path.
function wireImageImport(area, input) {
    const editable = () => !viewMode && !readOnlyMode && !workspaceLoading;
    const raster = /^image\/(jpeg|png|gif|webp|avif|bmp)(?:;|$)/i;
    const maxWebImage = 16 * 1024 * 1024;

    function droppedUrls(transfer) {
        const candidates = new Set();
        const link = transfer.getData("text/uri-list").split(/\r?\n/).find(s => s && !s.startsWith("#"))
            || transfer.getData("text/plain").trim();
        // Parse inertly. Never insert external markup into the document.
        const template = document.createElement("template");
        template.innerHTML = transfer.getData("text/html");
        const src = template.content.querySelector("img")?.getAttribute("src");
        try {
            const url = new URL(link);
            if (/^(www\.)?google\.com$/.test(url.hostname)) candidates.add(url.searchParams.get("imgurl"));
        } catch { /* The drag may only contain an image. */ }
        candidates.add(src);
        candidates.add(link);
        return [...candidates].filter(value => /^https:\/\/|^data:image\//i.test(value));
    }

    async function webPhoto(urls) {
        for (const url of urls) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 12000);
            try {
                const response = await fetch(url, {
                    mode:"cors", credentials:"omit", referrerPolicy:"no-referrer", signal:controller.signal
                });
                if (!response.ok || !raster.test(response.headers.get("content-type")) ||
                    Number(response.headers.get("content-length")) > maxWebImage) {
                    controller.abort();
                    continue;
                }
                const blob = await response.blob();
                if (blob.size && blob.size <= maxWebImage) return blob;
            } catch { /* Try another representation supplied by the drag. */ }
            finally { clearTimeout(timer); }
        }
        throw Error("This site may block dragging. Save the image to your device, then drop the file here or use Add image.");
    }

    async function prepare(file) {
        if (!file.type.startsWith("image/")) throw Error("Please choose an image file.");
        const src = await new Promise((resolve,reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(Error("Could not read this file."));
            reader.readAsDataURL(file);
        });
        const probe = new Image();
        probe.src = src;
        await probe.decode();
        const aspectRatio = probe.naturalHeight / probe.naturalWidth;
        const width = Math.max(140, document.getElementById("imagePreviewContainer").clientWidth);
        const height = Math.min(width * aspectRatio, Math.max(160,area.clientHeight-24));
        return {src, aspectRatio, size:Math.round(Math.max(140,height/aspectRatio)), height:Math.round(height)};
    }

    async function add(files,urls = []) {
        const target = getActiveTemplate();
        if (!editable() || !target) return;
        const current = () => editable() && getActiveTemplate() === target;
        try {
            if (!files.length) files = [await webPhoto(urls)];
            const prepared = [];
            for (const file of files) {
                if (!current()) return;
                prepared.push(await prepare(file));
            }
            if (!current()) return;
            const {images,editedAt} = target;
            target.images = [...(images || []), ...prepared];
            try { saveTypingEdit(target); }
            catch {
                Object.assign(target,{images,editedAt});
                throw Error("Not enough storage. Try a smaller image.");
            }
            renderImageGallery(target);
            renderProjectsMenu();
        } catch (error) {
            if (current()) showError("Could not add photo", error.message);
        }
    }

    input.addEventListener("change", () => {
        const files = Array.from(input.files);
        input.value = "";
        if (files.length) add(files);
    });
    area.addEventListener("dragover", event => {
        event.preventDefault();
        const allowed = editable() && [...event.dataTransfer.types].some(type =>
            ["Files","text/uri-list","text/html","text/plain"].includes(type));
        event.dataTransfer.dropEffect = allowed ? "copy" : "none";
        area.classList.toggle("drop-active",allowed);
    });
    area.addEventListener("dragleave", event => {
        if (!area.contains(event.relatedTarget)) area.classList.remove("drop-active");
    });
    area.addEventListener("drop", event => {
        event.preventDefault();
        area.classList.remove("drop-active");
        if (!editable()) return;
        const files = Array.from(event.dataTransfer.files).filter(file => file.type.startsWith("image/"));
        add(files,files.length ? [] : droppedUrls(event.dataTransfer));
    });
}
