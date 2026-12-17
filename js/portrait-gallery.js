const portraitGallery = (() => {
    const byId = id => document.getElementById(id);
    const dialog = byId("portraitFinder"), open = byId("findPortraits"), form = byId("portraitSearch");
    const name = byId("portraitName"), preset = byId("portraitPreset"), grid = byId("portraitGrid");
    const preview = byId("portraitPreview"), status = byId("portraitStatus"), add = byId("portraitAdd");
    const external = byId("portraitExternal"), body = byId("portraitBody");
    const selected = new Set();
    let target, controller, previewed, lastScroll, busy, results = [];

    function element(tag, text, cls) {
        const item = document.createElement(tag);
        if (text) item.textContent = text;
        if (cls) item.className = cls;
        return item;
    }
    function button(label, action, cls) {
        const el = element("button", label, cls);
        el.type = "button";
        el.onclick = action;
        return el;
    }
    function link(label, href) {
        const a = element("a", label);
        a.href = href;
        a.rel = "noopener noreferrer";
        a.target = "_blank";
        return a;
    }
    function validTarget() {
        return !viewMode && !readOnlyMode && !workspaceLoading && target && target === getActiveTemplate();
    }
    function alreadyAdded(item) {
        return target?.images?.some(image => image.portrait?.source === item.source);
    }
    function update() {
        for (const toggle of dialog.querySelectorAll(".portrait-choice")) {
            const item = results[Number(toggle.dataset.index)];
            const chosen = selected.has(item);
            toggle.setAttribute("aria-pressed", chosen);
            toggle.textContent = alreadyAdded(item) ? "Added" : chosen ? "✓ Selected" : "Select";
            toggle.disabled = busy || alreadyAdded(item) || item.failed;
        }
        add.disabled = busy || !selected.size;
        add.textContent = selected.size ? "Add " + selected.size + (selected.size === 1 ? " photo" : " photos") : "Add selected";
        for (const el of form.elements) el.disabled = busy;
    }
    function choice(item) {
        const toggle = button("Select", () => {
            if (selected.has(item)) selected.delete(item);
            else selected.add(item);
            update();
        }, "portrait-choice");
        toggle.dataset.index = results.indexOf(item);
        toggle.setAttribute("aria-label", "Select " + item.title);
        return toggle;
    }
    function photo(item, large) {
        const img = new Image();
        img.alt = item.title;
        img.referrerPolicy = "no-referrer";
        img.loading = large ? "eager" : "lazy";
        img.crossOrigin = "anonymous";
        img.onerror = () => {
            if (!results.includes(item)) return;
            item.failed = true;
            selected.delete(item);
            img.alt = "Unavailable · see source";
            update();
        };
        img.src = item.url;
        return img;
    }
    function showGrid() {
        preview.hidden = true;
        preview.replaceChildren();
        grid.hidden = false;
        status.hidden = false;
        body.scrollTop = lastScroll || 0;
        dialog.scrollTop = 0;
        previewed?.focus({preventScroll:true});
    }
    function showPhoto(item, opener) {
        lastScroll = body.scrollTop;
        previewed = opener;
        grid.hidden = true;
        status.hidden = true;
        preview.hidden = false;
        const back = button("‹ Gallery", showGrid);
        const controls = element("div","","portrait-actions");
        controls.append(back,choice(item));
        const info = element("div","","portrait-credit");
        info.append(link(item.title + " ↗", item.source),
            element("p",item.author), element("p",item.width + " × " + item.height + " · " +
                (item.year ? "Possible date " + item.year : "Photo date unknown")));
        if (/^https:\/\/creativecommons\.org\//i.test(item.licenseUrl)) {
            info.append(link(item.license + " ↗",item.licenseUrl));
        } else info.append(element("p",item.license));
        info.append(element("p","Check attribution, share-alike terms and personality rights before republishing. Imported copies are resized and compressed."));
        preview.replaceChildren(controls,photo(item,true),info);
        dialog.scrollTop = 0;
        update();
        body.scrollTop = 0;
        back.focus({preventScroll:true});
    }

    function draw() {
        for (const item of results) {
            const card = element("article");
            const view = button("", () => showPhoto(item,view), "portrait-thumbnail");
            view.setAttribute("aria-label","Preview " + item.title);
            view.append(photo(item,false));
            card.append(view,link(item.license + " ↗", item.source),choice(item));
            grid.append(card);
        }
        update();
    }
    function reset() {
        controller?.abort();
        selected.clear();
        results = [];
        busy = false;
        previewed = null;
        lastScroll = 0;
        grid.replaceChildren();
        showGrid();
        external.hidden = true;
        update();
    }
    async function search() {
        reset();
        const term = name.value.trim().replace(/\s+/g," ").slice(0,100);
        if (!term) {
            status.textContent = "Enter a name and press Search. Only the search term is sent to Wikimedia.";
            name.focus();
            return;
        }
        const current = controller = new AbortController();
        const timeout = setTimeout(() => current.abort(), 20000);
        const mode = preset.value;
        status.textContent = "Searching Wikimedia Commons…";
        external.href = "https://www.google.com/search?tbm=isch&safe=active&q=" +
            encodeURIComponent(term + " adult " + portraits.presets[mode][1]);
        try {
            const found = await portraits.search(term,mode,current.signal);
            if (controller !== current || !dialog.open) return;
            if (found.blocked) {
                status.textContent = "The matching biography may be under 18. No suggestions are shown.";
                return;
            }
            external.hidden = false;
            if (!found.items.length) {
                status.textContent = "No suitable Commons matches. Try another spelling or search externally, then use Add image for photos you can use.";
                return;
            }
            status.textContent = "Checking thumbnails…";
            const ranked = await rankThumbnails(found.items,current.signal);
            if (controller !== current || !dialog.open) return;
            results = ranked;
            status.textContent = portraits.presets[mode][0] + " suggestions for " + term + ". " +
                (found.person.birth ? "Dates are incomplete. " : "Age could not be checked. ") +
                "Tap a photo for credits. Pose and age are unverified.";
            if (found.person.id) status.append(" ", link("Name match ↗","https://www.wikidata.org/wiki/" + found.person.id));
            draw();
        } catch (error) {
            if (controller !== current || !dialog.open) return;
            external.hidden = false;
            status.textContent = error.message === "429" ? "Wikimedia is limiting searches. Please try again later." :
                "Commons search is unavailable. Search externally and use Add image for photos you can use.";
        } finally {
            clearTimeout(timeout);
        }
    }

    // Estimate detail and uneven lighting in the central region. This samples
    // pixels, not faces. Slow thumbnails keep their original metadata ranking.
    async function rankThumbnails(items,signal) {
        const scores = new Map();
        const samples = items.slice(0, 8).map(async item => {
            const img = photo(item,true);
            await img.decode();
            if (signal.aborted) return;
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 48;
            const context = canvas.getContext("2d");
            context.drawImage(img, img.naturalWidth*.2, img.naturalHeight*.1,
                img.naturalWidth*.6, img.naturalHeight*.65, 0,0,48,48);
            const pixels = context.getImageData(0,0,48,48).data;
            let balance = 0, clipped = 0, detail = 0, previous = 0;
            for (let i=0; i<pixels.length; i+=4) {
                const x = (i/4)%48;
                const light = .299*pixels[i] + .587*pixels[i+1] + .114*pixels[i+2];
                balance += x < 24 ? light : -light;
                if (light < 8 || light > 247) clipped++;
                if (x) detail += Math.abs(light - previous);
                previous = light;
            }
            const count = 48*48;
            scores.set(item, Math.min(10,detail/count) - (Math.abs(balance)*.3 + clipped*35)/count);
        });
        await Promise.race([Promise.allSettled(samples),new Promise(resolve => setTimeout(resolve,1800))]);
        const score = item => item.score + (scores.get(item) || 0);
        return items.sort((a,b) => score(b)-score(a));
    }

    async function importPhoto(item,signal) {
        const image = grid.querySelectorAll("img")[results.indexOf(item)];
        image.loading = "eager";
        await image.decode();
        if (signal.aborted) throw new Error("Cancelled");
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 900 / Math.max(image.naturalWidth,image.naturalHeight));
        canvas.width = Math.max(1,Math.round(image.naturalWidth*scale));
        canvas.height = Math.max(1,Math.round(image.naturalHeight*scale));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        const src = canvas.toDataURL("image/jpeg",.86);
        const aspectRatio = canvas.height / canvas.width;
        const size = Math.min(canvas.width,Math.max(140,byId("imagePreviewContainer").clientWidth || 220));
        const {source,title,author,license} = item;
        return {src, size, height:Math.round(size * aspectRatio), aspectRatio,
            portrait:{source,title,author,license}};
    }
    add.onclick = async () => {
        if (busy || !selected.size) return;
        const batch = [...selected];
        const current = controller;
        busy = true;
        update();
        showGrid();
        body.scrollTop = 0;
        status.textContent = "Preparing photos…";
        const imported = [];
        try {
            for (const item of batch) {
                if (!validTarget()) throw new Error("changed");
                if (!alreadyAdded(item)) imported.push(await importPhoto(item,current.signal));
            }
            if (!dialog.open || controller !== current) return;
            if (!validTarget()) throw new Error("changed");
            const previous = target.images || [];
            const editedAt = target.editedAt;
            target.images = previous.concat(imported);
            try {
                saveTypingEdit(target);
            } catch {
                target.images = previous;
                target.editedAt = editedAt;
                throw new Error("storage");
            }
            dialog.close();
            renderImageGallery(target);
        } catch (error) {
            if (controller !== current || !dialog.open) return;
            status.textContent = error.message === "changed" ? "Typing changed. Close this window and start again." :
                error.message === "storage" ? "Not enough browser storage. No photos added. Try fewer photos." :
                "A photo could not be imported. No photos added. Try another selection or use the source link.";
            busy = false;
            update();
        }
    };
    for (const [key,[label]] of Object.entries(portraits.presets)) preset.add(new Option(label,key));
    form.onsubmit = event => { event.preventDefault(); search(); };
    open.onclick = () => {
        target = getActiveTemplate();
        if (!validTarget()) return;
        name.value = byId("templateTitle").value.trim();
        preset.value = "neutral";
        dialog.showModal();
        search();
    };
    byId("portraitClose").onclick = () => dialog.close();
    dialog.oncancel = event => {
        if (!preview.hidden) {event.preventDefault();showGrid();}
    };
    dialog.onclose = () => {
        reset();
        target = controller = null;
    };

    function credit(image) {
        const p = image.portrait;
        if (!p || !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/i.test(p.source)) return null;
        const a = link("ⓘ",p.source);
        a.className = "portrait-source";
        a.title = [p.title,p.author,p.license,"Resized JPEG · Wikimedia Commons"].join(" · ");
        a.setAttribute("aria-label",a.title);
        a.draggable = false;
        return a;
    }
    return {credit};
})();
