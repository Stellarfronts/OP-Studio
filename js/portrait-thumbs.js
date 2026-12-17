const portraitThumbs = (() => {
    const ordered = photo => Number.isSafeInteger(photo.uploadOrder) && photo.uploadOrder > 0;
    function choose(images) {
        let first;
        for (const photo of Array.isArray(images) ? images : []) {
            if (!photo?.src) continue;
            if (photo.primary === true) return photo;
            if (!first || (ordered(photo) && (!ordered(first) || photo.uploadOrder < first.uploadOrder))) first = photo;
        }
        return first;
    }

    // Capture insertion order only when a drag would otherwise lose it.
    function rememberOrder(images) {
        let next = images.reduce((n, p) => ordered(p) ? Math.max(n, p.uploadOrder) : n, 0);
        for (const photo of images) if (!ordered(photo)) photo.uploadOrder = ++next;
    }

    function toggle(images, photo) {
        if (!images.includes(photo)) return;
        const clear = photo.primary === true;
        for (const item of images) delete item.primary;
        if (!clear) photo.primary = true;
    }

    const cache = new WeakMap();
    function miniature(photo) {
        if (cache.has(photo)) return cache.get(photo);
        const task = (async () => {
            // Only decode embedded uploads. Never request URLs supplied by other users.
            if (!/^data:image\//i.test(photo.src)) throw Error("Invalid photo");
            const original = new Image();
            original.src = photo.src;
            await original.decode();
            const canvas = document.createElement("canvas");
            const {x, y, width, height} = photo.crop || {
                x:0, y:0, width:original.naturalWidth, height:original.naturalHeight
            };
            const scale = Math.min(1, 160 / Math.max(width, height));
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            const ctx = canvas.getContext("2d");
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(original, x, y, width, height, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL("image/webp", 0.88);
        })();
        cache.set(photo, task);
        return task;
    }

    const pending = new WeakMap();
    async function load(element) {
        const photo = pending.get(element);
        if (!photo) return;
        pending.delete(element);
        try {
            const img = new Image();
            img.alt = "";
            img.draggable = false;
            img.loading = "lazy";
            img.decoding = "async";
            img.src = await miniature(photo);
            element.replaceChildren(img);
        } catch { /* Keep the neutral silhouette for unreadable files. */ }
    }
    const observer = typeof IntersectionObserver === "function" && new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
            observer.unobserve(entry.target);
            load(entry.target);
        }
    }, {rootMargin: "100px"});

    if (observer) customElements.define("op-portrait", class extends HTMLElement {
        connectedCallback() { if (pending.has(this)) observer.observe(this); }
        disconnectedCallback() { observer.unobserve(this); }
    });

    function isPhotoSource(url) {
        return /^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|(?:www\.)?flickr\.com\/photos\/)/i.test(url);
    }

    function thumb(images, link = false) {
        const photo = choose(images);
        const credit = photo?.portrait;
        const source = link && isPhotoSource(credit?.source);
        const frame = document.createElement(source ? "a" : "span");
        frame.className = "portrait-frame";
        if (credit) frame.title = [credit.title, credit.author, credit.license].filter(Boolean).join(" · ");
        if (source) {
            frame.href = credit.source;
            frame.target = "_blank";
            frame.rel = "noopener noreferrer";
            frame.setAttribute("aria-label", "Photo source " + frame.title);
        }
        const face = document.createElement("op-portrait");
        face.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg>';
        frame.append(face);
        if (photo) {
            pending.set(face, photo);
            if (!observer) load(face);
        }
        return frame;
    }

    function decorate(card, typing) {
        const summary = document.createElement("div");
        summary.className = "portrait-summary";
        summary.append(thumb(typing.data?.images, true), card.querySelector(".typing-card-header"), card.querySelector("h2"));
        card.prepend(summary);
    }

    return {choose, rememberOrder, toggle, thumb, decorate, isPhotoSource};
})();
