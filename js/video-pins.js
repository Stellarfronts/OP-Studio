const videoPins = (() => {
    const byId = id => document.getElementById(id);
    const titles = new Map();
    const valid = id => typeof id === "string" && /^[\w-]{11}$/.test(id);
    let previewId = "", lastRender, lastTemplateId;

    // The publication boundary accepts video references only, never playback state.
    function list(template) {
        const unique = new Map();
        if (Array.isArray(template?.pinnedVideos)) {
            for (const pin of template.pinnedVideos) {
                if (!valid(pin?.videoId) || unique.has(pin.videoId)) continue;
                const title = typeof pin.title === "string" ? pin.title.trim().slice(0, 160) : "";
                unique.set(pin.videoId, {videoId: pin.videoId, title});
            }
        }
        return [...unique.values()];
    }

    function remember(id, title) {
        if (valid(id) && typeof title === "string" && title.trim()) titles.set(id, title.trim().slice(0, 160));
    }

    function toggle(id, removeOnly = false) {
        const template = getActiveTemplate();
        if (viewMode || readOnlyMode || workspaceLoading || !template || !valid(id)) return;
        const pins = list(template);
        if (pins.some(pin => pin.videoId === id)) {
            template.pinnedVideos = pins.filter(pin => pin.videoId !== id);
        } else {
            if (removeOnly || template.youtube?.videoId !== id) return;
            const data = youtubePlayer?.getVideoData?.();
            if (data?.video_id === id) remember(id, data.title);
            template.pinnedVideos = [...pins, {videoId: id, title: titles.get(id) || ""}];
        }
        saveTypingEdit(template);
        render(template);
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

    function render(template) {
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
            const label = title || "YouTube " + videoId;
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
