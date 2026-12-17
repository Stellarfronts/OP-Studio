// Keep one original in the private workspace. Publish only the rendered pixels.
const photoCrop = (() => {
    const byId = id => document.getElementById(id);
    const dialog = byId("cropDialog"), source = byId("cropSource");
    const stage = byId("cropStage"), box = byId("cropBox");
    const ratio = byId("cropRatio");
    const cache = new WeakMap();
    let edit, rect, drag;

    function valid(r, w, h) {
        return r && [r.x,r.y,r.width,r.height].every(Number.isSafeInteger) &&
            r.x >= 0 && r.y >= 0 && r.width > 0 && r.height > 0 &&
            r.x + r.width <= w && r.y + r.height <= h;
    }

    async function pixels(photo) {
        if (!photo.crop) return photo.src;
        if (cache.has(photo)) return cache.get(photo);
        const image = new Image();
        image.src = photo.src;
        await image.decode();
        const r = photo.crop;
        if (!valid(r,image.naturalWidth,image.naturalHeight)) throw Error("Invalid crop");
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 4096 / Math.max(r.width,r.height));
        canvas.width = Math.max(1, Math.round(r.width * scale));
        canvas.height = Math.max(1, Math.round(r.height * scale));
        canvas.getContext("2d").drawImage(image,r.x,r.y,r.width,r.height,0,0,canvas.width,canvas.height);
        const url = canvas.toDataURL("image/webp", .95);
        if (!url.startsWith("data:image/")) throw Error("Could not render crop");
        cache.set(photo,url);
        return url;
    }

    async function sharedCopy(photo) {
        if (!photo.crop) return structuredClone(photo);
        const copy = structuredClone(photo);
        copy.src = await pixels(photo);
        delete copy.crop;
        if (copy.portrait) copy.portrait.cropped = true;
        return copy;
    }

    function paint() {
        const w = source.naturalWidth, h = source.naturalHeight;
        Object.assign(box.style, {
            left: rect.x/w*100+"%", top: rect.y/h*100+"%",
            width: rect.width/w*100+"%", height: rect.height/h*100+"%"
        });
        box.setAttribute("aria-label", "Move crop, " + rect.width + " by " + rect.height + " pixels");
    }
    function reset() {
        ratio.value = "free";
        rect = {x:0,y:0,width:source.naturalWidth,height:source.naturalHeight};
        paint();
    }
    async function open(template, photo) {
        if (dialog.open) return;
        const session = edit = {template,photo};
        const credit = portraitGallery.credit(photo);
        if (credit) credit.textContent = credit.title;
        byId("cropCredit").replaceChildren(...(credit ? [credit] : []));
        source.src = photo.src;
        try { await source.decode(); } catch {
            if (edit === session) showError("Crop unavailable", "This image could not be opened.");
            return;
        }
        if (session !== edit || !editable()) return;
        stage.style.setProperty("--crop-ratio", source.naturalWidth / source.naturalHeight);
        ratio.value = "free";
        if (valid(photo.crop,source.naturalWidth,source.naturalHeight)) rect = {...photo.crop};
        else reset();
        paint();
        dialog.showModal();
        box.focus({preventScroll:true});
    }
    function editable() {
        return edit && !viewMode && !readOnlyMode && getActiveTemplate() === edit.template &&
            edit.template.images.includes(edit.photo);
    }

    const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,Math.round(v)));
    ratio.onchange = () => {
        if (ratio.value === "free") return;
        const [a,b] = ratio.value.split(":").map(Number);
        const w = source.naturalWidth, h = source.naturalHeight;
        const units = Math.floor(Math.min(w/a,h/b));
        if (!units) { ratio.value = "free"; return; }
        const width = a*units, height = b*units;
        rect = {width,height,
            x:clamp(rect.x+(rect.width-width)/2,0,w-width),
            y:clamp(rect.y+(rect.height-height)/2,0,h-height)};
        paint();
    };
    function adjust(start, corner, dx, dy) {
        const w = source.naturalWidth, h = source.naturalHeight;
        if (!corner) {
            rect = {...start, x:clamp(start.x+dx,0,w-start.width), y:clamp(start.y+dy,0,h-start.height)};
        } else if (ratio.value !== "free") {
            // Anchor the opposite corner. Whole units keep the export ratio exact.
            const [a,b] = ratio.value.split(":").map(Number);
            const left = corner.includes("w"), top = corner.includes("n");
            const x = left ? start.x+start.width : start.x;
            const y = top ? start.y+start.height : start.y;
            const max = Math.floor(Math.min((left ? x : w-x)/a,(top ? y : h-y)/b));
            const min = Math.ceil(Math.max(42*w/stage.clientWidth/a,42*h/stage.clientHeight/b));
            const changeX = (left ? -dx : dx)/a, changeY = (top ? -dy : dy)/b;
            const delta = Math.abs(changeX) >= Math.abs(changeY) ? changeX : changeY;
            const units = clamp(start.width/a+delta,Math.min(min,start.width/a),max);
            const width = units*a, height = units*b;
            rect = {x:left ? x-width : x,y:top ? y-height : y,width,height};
        } else {
            const minX = Math.min(start.width,Math.ceil(42*w/Math.max(1,stage.clientWidth)));
            const minY = Math.min(start.height,Math.ceil(42*h/Math.max(1,stage.clientHeight)));
            let {x,y} = start, right = x+start.width, bottom = y+start.height;
            if (corner.includes("w")) x = clamp(x+dx,0,right-minX);
            else right = clamp(right+dx,x+minX,w);
            if (corner.includes("n")) y = clamp(y+dy,0,bottom-minY);
            else bottom = clamp(bottom+dy,y+minY,h);
            rect = {x,y,width:right-x,height:bottom-y};
        }
        paint();
    }
    box.onpointerdown = e => {
        if (drag || e.button !== 0) return;
        drag = {id:e.pointerId, x:e.clientX, y:e.clientY, start:rect, corner:e.target.dataset.corner};
        box.setPointerCapture(e.pointerId);
    };
    box.onpointermove = e => {
        if (drag?.id !== e.pointerId) return;
        adjust(drag.start,drag.corner,(e.clientX-drag.x)*source.naturalWidth/stage.clientWidth,
            (e.clientY-drag.y)*source.naturalHeight/stage.clientHeight);
    };
    box.onlostpointercapture = box.onpointercancel = () => { drag = null; };
    box.onkeydown = e => {
        const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if (!delta) return;
        e.preventDefault();
        e.stopPropagation();
        const step = (e.shiftKey ? 10 : 1) * (e.target.dataset.corner && ratio.value !== "free" ? 4 : 1);
        adjust(rect,e.target.dataset.corner,delta[0]*step,delta[1]*step);
    };
    byId("cropReset").onclick = reset;
    byId("cropCancel").onclick = () => dialog.close();
    dialog.onclose = () => { edit = drag = null; source.removeAttribute("src"); };
    byId("cropApply").onclick = async () => {
        if (!editable()) return dialog.close();
        const session = edit;
        const {template,photo} = session;
        const aspectRatio = rect.height / rect.width;
        const next = {...photo,aspectRatio,height:Math.round((photo.size || 220)*aspectRatio)};
        if (rect.width === source.naturalWidth && rect.height === source.naturalHeight) delete next.crop;
        else next.crop = {...rect};
        try {
            await pixels(next);
            if (session !== edit || !editable()) return;
            const index = template.images.indexOf(photo);
            const editedAt = template.editedAt;
            template.images[index] = next;
            try { saveTypingEdit(template); }
            catch (error) {
                template.images[index] = photo;
                template.editedAt = editedAt;
                throw error;
            }
            dialog.close();
            renderImageGallery(template);
            renderProjectsMenu();
        } catch {
            dialog.close();
            showError("Crop unavailable", "Could not save this crop. Try a smaller area or check available storage.");
        }
    };
    return {open, pixels, sharedCopy};
})();
