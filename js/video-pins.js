const videoPins = (() => {
    const byId = id => document.getElementById(id);
    const titles = new Map();
    const pending = new Map();
    const retryAfter = new Map();
    function cleanTitle(id, value) {
        const text = typeof value === "string" ? value.trim() : "";
        if (text === id || text === "YouTube " + id ||
            /^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtu\.be|youtube(?:-nocookie)?\.com)\//i.test(text)) return "";
        return text.slice(0, 160);
    }
    const valid = id => typeof id === "string" && /^[\w-]{11}$/.test(id);
    let previewId = "", lastRender, lastTemplateId;

    // The publication boundary accepts video references only, never playback state.
    function list(template) {
        const unique = new Map();
        if (Array.isArray(template?.pinnedVideos)) {
            for (const pin of template.pinnedVideos) {
                if (!valid(pin?.videoId) || unique.has(pin.videoId)) continue;
                const title = cleanTitle(pin.videoId, pin.title) || titles.get(pin.videoId) || "";
                unique.set(pin.videoId, {videoId: pin.videoId, title});
            }
        }
        return [...unique.values()];
    }

    function remember(id, title) {
        const text = cleanTitle(id, title);
        if (valid(id) && text) titles.set(id, text);
    }

    async function lookup(id) {
        const video = "https://www.youtube.com/watch?v=" + id;
        try {
            const response = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(video));
            if (response.ok) remember(id, (await response.json()).title);
        } catch { /* Some videos restrict embedding. */ }
        if (!titles.has(id) && typeof YOUTUBE_API_KEY !== "undefined" && YOUTUBE_API_KEY) {
            try {
                const response = await fetch("https://www.googleapis.com/youtube/v3/videos?part=snippet&id=" +
                    id + "&key=" + encodeURIComponent(YOUTUBE_API_KEY), {referrerPolicy:"origin"});
                if (response.ok) remember(id, (await response.json()).items?.[0]?.snippet?.title);
            } catch { /* Leave the pin playable when offline. */ }
        }
        if (!titles.has(id)) retryAfter.set(id, Date.now() + 60000);
        return titles.get(id);
    }

    function resolveTitle(template, id, newPin) {
        if (retryAfter.get(id) > Date.now()) return;
        if (!pending.has(id)) pending.set(id, lookup(id).finally(() => pending.delete(id)));
        pending.get(id).then(title => {
            if (!title || template !== getActiveTemplate()) return;
            // Only save metadata on the pin the user just added. Reading old
            // or published pins must never change a typing's edit timestamp.
            if (newPin && !viewMode && !readOnlyMode && !workspaceLoading &&
                template.pinnedVideos?.includes(newPin) && !newPin.title) {
                newPin.title = title;
                saveTypingEdit(template);
            }
            render(template);
        });
    }

    function toggle(id, removeOnly = false) {
        const template = getActiveTemplate();
        if (viewMode || readOnlyMode || workspaceLoading || !template || !valid(id)) return;
        const pins = list(template);
        let newPin;
        if (pins.some(pin => pin.videoId === id)) {
            template.pinnedVideos = pins.filter(pin => pin.videoId !== id);
        } else {
            if (removeOnly || template.youtube?.videoId !== id) return;
            const data = youtubePlayer?.getVideoData?.();
            if (data?.video_id === id) remember(id, data.title);
            newPin = {videoId: id, title: titles.get(id) || ""};
            template.pinnedVideos = [...pins, newPin];
        }
        saveTypingEdit(template);
        render(template, newPin);
    }

    function play(id) {
        const template = getActiveTemplate();
        if (!list(template).some(pin => pin.videoId === id)) return;
        if (viewMode) {
            previewId = id;
            byId("youtubePlayer").style.display = "";
        } else {
            if (workspaceLoading || readOnlyMode || !template.youtube) return;
            Object.assign(template.youtube, {videoId: id, currentTime: 0, enabled: true});
            saveTypingEdit(template);
        }
        byId("pinnedList").hidePopover();
        document.body.classList.remove("youtube-disabled");
        byId("youtubeBrowsePanel").classList.remove("open");
        byId("youtubeIframe").src = "https://www.youtube.com/embed/" + id + "?enablejsapi=1&autoplay=1";
        render(template);
    }

    function closePreview() {
        previewId = "";
        document.body.classList.add("youtube-disabled");
        byId("youtubeIframe").src = "about:blank";
        render(getActiveTemplate());
    }

    function render(template, newPin) {
        const pins = list(template);
        const current = viewMode ? previewId : template?.youtube?.videoId;
        const editable = !viewMode && !readOnlyMode;
        const pin = byId("pinVideo");
        const pinned = pins.some(item => item.videoId === current);
        pin.disabled = !editable || !valid(current);
        pin.querySelector("span").textContent = pinned ? "Pinned" : "Pin";
        pin.title = pin.disabled ? "Choose a video to pin" : pinned ? "Unpin current video" : "Pin current video to this typing";
        pin.setAttribute("aria-label", pin.title);
        pin.setAttribute("aria-pressed", String(pinned));

        // Coin edits also render the studio. Leave the list and its scroll position intact.
        const key = JSON.stringify([template?.id, pins, current, editable]);
        if (lastRender === key) return;
        lastRender = key;
        const panel = byId("videoPins");
        const rows = byId("pinnedList");
        if (!pins.length || lastTemplateId !== template?.id) rows.hidePopover?.();
        lastTemplateId = template?.id;
        panel.hidden = !pins.length;
        panel.textContent = "Pinned videos (" + pins.length + ")";
        rows.replaceChildren();
        for (const {videoId, title} of pins) {
            const row = document.createElement("div");
            const button = document.createElement("button");
            button.type = "button";
            button.className = "play-pin";
            const thumb = new Image();
            thumb.alt = "";
            thumb.loading = "lazy";
            thumb.referrerPolicy = "no-referrer";
            thumb.src = "https://i.ytimg.com/vi/" + videoId + "/mqdefault.jpg";
            if (!title) resolveTitle(template, videoId, newPin?.videoId === videoId ? newPin : null);
            const label = title || "YouTube video";
            button.append(thumb, document.createTextNode(label));
            button.title = "Play " + label;
            button.onclick = () => play(videoId);
            row.append(button);
            const link = document.createElement("a");
            link.href = "https://www.youtube.com/watch?v=" + videoId;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "\u2197";
            link.title = "Open on YouTube";
            link.setAttribute("aria-label", "Open " + label + " on YouTube");
            row.append(link);
            if (editable) {
                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = "\u00d7";
                remove.title = "Unpin video";
                remove.setAttribute("aria-label", "Unpin " + label);
                remove.onclick = () => toggle(videoId, true);
                row.append(remove);
            }
            rows.append(row);
        }
    }

    function setup() {
        const rows = byId("pinnedList");
        rows.onbeforetoggle = event => {
            if (event.newState !== "open") return;
            const panel = byId("mediaPanel").getBoundingClientRect();
            const button = byId("videoPins").getBoundingClientRect();
            const width = Math.min(panel.width - 16, 420, innerWidth - 16);
            rows.style.width = width + "px";
            rows.style.left = Math.max(8, Math.min(innerWidth - width - 8, panel.left + (panel.width - width) / 2)) + "px";
            rows.style.top = button.bottom + 4 + "px";
        };
        byId("pinVideo").onclick = () => toggle(getActiveTemplate()?.youtube?.videoId);
    }

    return {list, render, remember, setup, closePreview};
})();
