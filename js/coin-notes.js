const coinNotes = (() => {
    const groups = [
        ["O vs D", "#ef4444", "od"],
        ["Oe vs Oi · De vs Di", "#f97316", "oiOe", "diDe"],
        ["N vs S · F vs T", "#ffc83d", "ns", "ft"],
        ["C vs B", "#22c55e", "cb"],
        ["S vs P", "#3b82f6", "sp"],
        ["mDe · fDe · mS · fS", "#6366f1", "fDeMDe", "fSmS"],
        ["Int drive · Ext drive · Spec · Gen", "#a855f7", "numOneFour", "numTwoThree"],
        ["General", "#94a3b8"],
        ["(C) vs (S) vs (P) vs (B)", "#36a9a2", "special"],
        ["Animal pair", "#28aba9", "pairCS", "pairCP", "pairBS", "pairBP"]
    ];
    // Group indices are saved with each note. Keep General at its original index.
    const general = 7;
    const sortIndex = entry => entry.group === general ? groups.length : entry.group;
    const titles = {
        od: "O vs D", oiOe: "Oe vs Oi", diDe: "De vs Di",
        ns: "N vs S", ft: "F vs T", cb: "C vs B", sp: "S vs P",
        fDeMDe: "mDe vs fDe", fSmS: "mS vs fS",
        numOneFour: "Int vs Ext", numTwoThree: "Gen vs Spec",
        pairCS: "(C) vs (S)", pairCP: "(C) vs (P)", pairBS: "(B) vs (S)", pairBP: "(B) vs (P)",
        special: "(C) vs (S) vs (P) vs (B)"
    };
    // Older entries only recorded a color group. Infer a coin only when unique.
    function coinOf(entry) {
        const ids = groups[entry.group].slice(2);
        return ids.includes(entry.coin) ? entry.coin : ids.length === 1 ? ids[0] : null;
    }
    let area, template, locked, save, entries, order, editor;
    let selected = null;
    let grouped = false;
    let undoAll = null;

    // A textarea's native selection stops at its boundary. For cross-note drags
    // mirror the text at the same size so the browser can hit-test wrapped lines.
    let drag, ranges, scrollFrame;
    const syncFields = new WeakMap();
    function clearSelection() {
        area.classList.remove("all-selected", "drag-selected");
        if (ranges) {
            for (const {mirror, field} of ranges) {
                mirror.remove();
                field.parentElement.classList.remove("title-selected");
            }
            ranges = null;
        }
        drag = null;
        cancelAnimationFrame(scrollFrame);
    }

    function mirrorField(field) {
            const mirror = document.createElement("div");
            mirror.className = "note-mirror";
            mirror.setAttribute("aria-hidden", "true");
            const style = getComputedStyle(field);
            for (const key of ["font", "fontFamily", "fontSize", "fontWeight", "lineHeight",
                "letterSpacing", "padding", "whiteSpace", "overflowWrap", "wordBreak", "textAlign"]) {
                mirror.style[key] = style[key];
            }
            const card = field.parentElement;
            const rect = field.getBoundingClientRect(), parent = card.getBoundingClientRect();
            Object.assign(mirror.style, {left: rect.left - parent.left + "px", top: rect.top - parent.top + "px",
                width: rect.width + "px", height: rect.height + "px"});
            mirror.textContent = field.value;
            card.append(mirror);
            return {field, mirror, start: 0, end: 0};
    }

    function mirrorNotes() {
        ranges = [...area.querySelectorAll("textarea")].map(mirrorField);
        area.classList.add("drag-selected");
    }

    function offsetAt(item, x, y) {
        const {mirror, field} = item;
        const rect = mirror.getBoundingClientRect();
        if (y < rect.top || !field.value) return 0;
        if (y >= rect.bottom) return field.value.length;
        mirror.textContent = field.value;
        mirror.style.pointerEvents = "auto";
        const px = Math.max(rect.left + 1, Math.min(x, rect.right - 1));
        const point = document.caretPositionFromPoint?.(px, y);
        const range = point ? null : document.caretRangeFromPoint?.(px, y);
        mirror.style.pointerEvents = "";
        if (point?.offsetNode === mirror.firstChild) return point.offset;
        if (range?.startContainer === mirror.firstChild) return range.startOffset;
        return x < rect.left + rect.width / 2 ? 0 : field.value.length;
    }

    function paintDrag() {
        if (!drag || !ranges) return;
        const {x, y, anchor, field} = drag;
        const bounds = area.getBoundingClientRect();
        const py = Math.max(bounds.top + 2, Math.min(y, bounds.bottom - 2));
        const origin = ranges.findIndex(item => item.field === field);
        let target = ranges.findIndex(item => item.field.parentElement.getBoundingClientRect().bottom > py);
        if (target < 0) target = ranges.length - 1;
        const end = offsetAt(ranges[target], x, py);
        const forward = target > origin || (target === origin && end >= anchor);
        const first = Math.min(origin, target), last = Math.max(origin, target);
        ranges.forEach((item, index) => {
            const {field, mirror} = item;
            const inside = index >= first && index <= last;
            item.start = index === first ? (forward ? anchor : end) : 0;
            item.end = !inside ? 0 : index === last ? (forward ? end : anchor) : field.value.length;
            const title = inside && field.dataset.noteTitle &&
                (item.end > item.start || index !== first || drag.fromTitle);
            field.parentElement.classList.toggle("title-selected", Boolean(title));
            const mark = document.createElement("span");
            mark.textContent = field.value.slice(item.start, item.end);
            mirror.replaceChildren(field.value.slice(0, item.start), mark, field.value.slice(item.end));
        });
        const speed = Math.min(18, Math.max(0, 18 - Math.min(y - bounds.top, bounds.bottom - y)));
        if (speed && drag.down) {
            const before = area.scrollTop;
            area.scrollTop += y < bounds.top + 18 ? -speed : speed;
            if (before !== area.scrollTop) scrollFrame = requestAnimationFrame(paintDrag);
        }
    }

    function wireDragSelection() {
        area.addEventListener("dragstart", event => event.preventDefault());
        area.addEventListener("pointerdown", event => {
            if (event.button !== 0) return;
            if (ranges && editor) editor.setSelectionRange(0, 0);
            clearSelection();
            if (event.pointerType === "touch") return;
            const card = event.target.closest(".note-entry");
            if (!card) return;
            const field = card.querySelector("textarea");
            drag = {field, fromTitle: event.target !== field, down: true,
                x: event.clientX, y: event.clientY, scroll: area.scrollTop};
        });
        document.addEventListener("pointermove", event => {
            if (!drag?.down || !(event.buttons & 1)) return;
            if (!ranges) {
                const rect = drag.field.getBoundingClientRect();
                if (!drag.fromTitle && event.clientY >= rect.top && event.clientY <= rect.bottom) return;
                if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 3) return;
                drag.field.focus({preventScroll: true});
                mirrorNotes();
                const start = ranges.find(item => item.field === drag.field);
                drag.anchor = drag.fromTitle ? 0 : offsetAt(start, drag.x, drag.y + drag.scroll - area.scrollTop);
            }
            drag.x = event.clientX;
            drag.y = event.clientY;
            cancelAnimationFrame(scrollFrame);
            paintDrag();
        });
        document.addEventListener("pointerup", () => {
            if (!drag) return;
            drag.down = false;
            if (!ranges) { drag = null; return; }
            const item = ranges.find(item => item.end > item.start);
            if (item) {
                item.field.focus({preventScroll: true});
                item.field.setSelectionRange(item.start, item.end);
            }
        });
        document.addEventListener("pointercancel", clearSelection);
        window.addEventListener("blur", () => { if (drag?.down) clearSelection(); });
        area.addEventListener("click", event => {
            if (ranges) { event.preventDefault(); event.stopImmediatePropagation(); }
        }, true);
    }

    function noteText(field) {
        return field.hasAttribute("data-list-draft") ? field.value.replace(/(?:^|\n)- $/, "") : field.value;
    }

    function hasNoteText(field) {
        return Boolean(noteText(field));
    }

    function selectNotes(event) {
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey ||
            event.key.toLowerCase() !== "a") return;
        clearSelection();
        const fields = [...area.querySelectorAll("textarea")].filter(hasNoteText);
        if (!fields.length) return;
        event.preventDefault();
        const field = hasNoteText(event.target) ? event.target : fields[0];
        field.focus({preventScroll: true});
        field.select();
        if (fields.length > 1 || field.hasAttribute("data-list-draft")) area.classList.add("all-selected");
    }

    function copyNotes(event) {
        if (!event.clipboardData) return;
        if (ranges) {
            const text = ranges.map(({field, start, end}) => {
                const value = noteText(field).slice(start, end);
                const title = field.parentElement.classList.contains("title-selected") && field.dataset.noteTitle;
                return [title, value].filter(Boolean).join("\n");
            }).filter(Boolean).join("\n");
            event.preventDefault();
            event.clipboardData.setData("text/plain", text);
            if (event.type === "cut" && !locked) {
                const part = ranges.find(item => item.end > item.start);
                if (part) replaceText(part.field, part.start, part.end, "");
            }
            return;
        }
        const all = area.classList.contains("all-selected");
        const field = event.target;
        if (!all && (!field.matches("textarea[data-note-title]") ||
            field.selectionStart === field.selectionEnd)) return;

        // One heading per visible run, in the current display order.
        const fields = all ? [...area.querySelectorAll("textarea")] : [field];
        const text = fields.map(item => {
            const value = noteText(item);
            const selectedText = all ? value : value.slice(item.selectionStart, item.selectionEnd);
            const title = item.dataset.noteTitle;
            return title && selectedText ? title + "\n" + selectedText : selectedText;
        }).filter(Boolean).join("\n");
        if (!text) return;
        event.preventDefault();
        event.clipboardData.setData("text/plain", text);
        if (event.type === "cut" && !locked) {
            if (all) replaceText(editor, 0, editor.value.length, "");
            else replaceText(field, field.selectionStart, field.selectionEnd, "");
        }
    }

    function updateGeneralPrompt() {
        const field = area.querySelector(".general-note textarea");
        if (!field) return;
        const hasHighlights = entries.some(e => e.group !== general && e.text.trim());
        field.placeholder = hasHighlights ? "" : "Type your notes here\u2026";
    }

    function persistNotes() {
        updateGeneralPrompt();
        template.noteEntries = entries.filter(e => e.text).map(e => ({...e}));
        template.notes = template.noteEntries.map(e => e.text).join("\n");
        save();
    }

    function mount(root, current, readonly, persist) {
        if (template === current && locked === readonly) return;
        area = root;
        template = current;
        locked = readonly;
        save = persist;
        selected = null;
        undoAll = null;
        entries = Array.isArray(current.noteEntries)
            ? current.noteEntries.filter(e => e && Number.isInteger(e.group) &&
                groups[e.group] && typeof e.text === "string").map(e => ({...e}))
            : [];
        if (entries.map(e => e.text).join("\n") !== (current.notes || "")) {
            entries = [{group: general, text: current.notes}];
        }
        // General text can surround a categorized line. Only merge adjacent runs in render.
        const bullet = document.getElementById("bulletBtn");
        bullet.hidden = locked;
        if (!order) {
            order = document.createElement("button");
            order.type = "button";
            order.className = "note-order";
            order.onclick = () => {
                grouped = !grouped;
                render();
                area.scrollTop = 0;
            };
            bullet.before(order);
            area.addEventListener("keydown", selectNotes);
            area.addEventListener("copy", copyNotes);
            area.addEventListener("cut", copyNotes);
            wireDragSelection();
            area.addEventListener("focusout", event => {
                if (!area.contains(event.relatedTarget) && !drag?.down) clearSelection();
            });
            area.addEventListener("click", event => {
                if (locked || event.target !== area) return;
                start(null);
            });
            const refitNotes = () => area.querySelectorAll("textarea").forEach(fit);
            new ResizeObserver(refitNotes).observe(area);
            document.addEventListener("studiofontchange", refitNotes);
        }
        render();
        area.scrollTop = 0;
    }

    function addButton(row, id, left = false) {
        const group = groups.findIndex(g => g.slice(2).includes(id));
        if (group < 0) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "note-control coin-note";
        if (left) button.classList.add("coin-note-left");
        const gradientId = left ? id + "-left" : id;
        button.dataset.coin = id;
        const color = "#efbd42";
        button.style.setProperty("--ink", color);
        button.innerHTML = `
            <svg class="star-light" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                <defs>
                    <radialGradient id="glow-${gradientId}" gradientUnits="userSpaceOnUse" cx="14" cy="14" r="11">
                        <stop stop-color="#fffefa"/>
                        <stop offset=".36" stop-color="${color}"/>
                        <stop offset=".58" stop-color="${color}" stop-opacity=".75"/>
                        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
                    </radialGradient>
                    <radialGradient id="diagonal-${gradientId}" href="#glow-${gradientId}" r="7.78" style="color:color-mix(in srgb, ${color} 75%, white)">
                        <stop stop-color="#fffefa"/>
                        <stop offset=".46" stop-color="currentColor" stop-opacity=".95"/>
                        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
                    </radialGradient>
                    <radialGradient id="haze-${gradientId}">
                        <stop stop-color="#fffefa" stop-opacity=".94"/>
                        <stop offset=".3" stop-color="${color}" stop-opacity=".35"/>
                        <stop offset=".65" stop-color="${color}" stop-opacity=".09"/>
                        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
                    </radialGradient>
                </defs>
                <circle cx="14" cy="14" r="6.5" fill="url(#haze-${gradientId})"/>
                <g fill="none" stroke-width=".4" stroke-linecap="butt">
                    <path stroke="url(#glow-${gradientId})" d="M14 3V25 M3 14H25"/>
                    <path stroke="url(#diagonal-${gradientId})" d="M8.5 8.5L19.5 19.5 M19.5 8.5L8.5 19.5"/>
                </g>
            </svg>`;
        button.title = (locked ? "Highlight notes for " : "Highlight and add notes for ") + titles[id];
        button.setAttribute("aria-label", button.title);
        button.setAttribute("aria-pressed", selected === id);
        button.onclick = () => start(id);
        row.append(button);
        return button;
    }

    function start(id) {
        const reuseGeneral = !id && !selected && area.querySelector(".general-note textarea");
        selected = locked && selected === id ? null : id;
        document.querySelectorAll(".coin-note").forEach(button =>
            button.setAttribute("aria-pressed", button.dataset.coin === selected));
        if (reuseGeneral) {
            editor = reuseGeneral;
        } else {
            render(true);
        }
        const target = locked ? area.querySelector(".is-highlighted") : editor;
        target?.scrollIntoView({block: "nearest"});
        if (!locked) {
            editor.focus();
            editor.setSelectionRange(editor.value.length, editor.value.length);
        }
    }

    function fit(field) {
        const scroll = area.scrollTop;
        field.style.height = "auto";
        field.style.height = field.scrollHeight + "px";
        area.scrollTop = scroll;
    }

    // One native selection per visible run. Keep the backing entries in time order,
    // including when By coin brings otherwise distant notes together.
    function updateRun(run, value) {
        let first = 0, last = run.length - 1;
        while (first < last && value.startsWith(run[first].text + "\n")) {
            value = value.slice(run[first++].text.length + 1);
        }
        while (last > first && value.endsWith("\n" + run[last].text)) {
            value = value.slice(0, -run[last--].text.length - 1);
        }
        // Keep existing line boundaries for edits within multiple entries.
        const lines = value.split("\n");
        for (let i = first; i <= last; i++) {
            const count = i === last ? lines.length : run[i].text.split("\n").length;
            run[i].text = lines.splice(0, count).join("\n");
        }
    }

    function render(addDraft = false) {
        picker?.close();
        clearSelection();
        order.textContent = grouped ? "Chronological" : "By coin";
        area.replaceChildren();
        editor = null;
        entries = entries.filter(e => e.text !== "");
        const needsDraft = addDraft && (selected || !entries.some(e => e.group === general));
        if (!locked && (needsDraft || !entries.length)) {
            const group = selected ? groups.findIndex(g => g.slice(2).includes(selected)) : general;
            entries.push({group, coin: selected, text: ""});
        }
        const display = entries.slice();
        if (grouped) display.sort((a, b) => sortIndex(a) - sortIndex(b) ||
            groups[a.group].indexOf(coinOf(a)) - groups[b.group].indexOf(coinOf(b)));
        const runs = [];
        for (const item of display) {
            const previous = runs.at(-1)?.[0];
            if (previous && previous.group === item.group && coinOf(previous) === coinOf(item)) {
                runs.at(-1).push(item);
            } else runs.push([item]);
        }
        for (const run of runs) {
            const entry = run[0];
            const [legacyTitle, color] = groups[entry.group];
            const coin = coinOf(entry);
            const title = titles[coin] || legacyTitle;
            const card = document.createElement("label");
            card.className = "note-entry";
            card.classList.toggle("general-note", entry.group === general);
            if (entry.group !== general) {
                card.dataset.noteGroup = entry.group;
                if (coin) card.dataset.noteCoin = coin;
                card.style.setProperty("--category-ink", color);
            }
            card.classList.toggle("is-highlighted", selected !== null && coin === selected);
            if (entry.group !== general) {
                const heading = document.createElement("span");
                heading.className = "note-title";
                heading.textContent = title;
                card.append(heading);
            }
            const field = document.createElement("textarea");
            if (entry.group !== general) field.dataset.noteTitle = title;
            field.setAttribute("aria-label", title + " notes");
            field.rows = 1;
            // Seed only the editor so an untouched dash never becomes a saved note.
            const listDraft = !locked && entry.group !== general && !run.at(-1).text;
            field.value = run.map(item => item.text || (listDraft ? "- " : "")).join("\n");
            let previousValue = field.value;
            field.toggleAttribute("data-list-draft", listDraft);
            field.readOnly = locked;
            field.placeholder = "Type your notes here…";
            if (addDraft && !selected ? entry.group === general : run.includes(entries.at(-1))) editor = field;
            field.onfocus = () => { editor = field; };
            function syncField() {
                previousValue = field.value;
                updateRun(run, field.value);
                const emptyDraft = listDraft && run.at(-1).text === "- ";
                if (emptyDraft) run.at(-1).text = "";
                field.toggleAttribute("data-list-draft", emptyDraft);
                fit(field);
            }
            syncFields.set(field, syncField);
            field.oninput = event => {
                if (locked) return;
                if (event.inputType === "historyUndo" || event.inputType === "historyRedo") clearSelection();
                if (undoAll && event.inputType === "historyUndo" && field === undoAll.field &&
                    field.value === undoAll.original) {
                    entries = undoAll.entries;
                    undoAll = null;
                    render();
                    persistNotes();
                    return;
                }
                if (ranges) {
                    const parts = ranges;
                    clearSelection();
                    undoAll = {field, original: previousValue, entries: entries.map(e => ({...e}))};
                    for (const part of parts) {
                        if (part.field === field || part.start === part.end) continue;
                        part.field.setRangeText("", part.start, part.end);
                        syncFields.get(part.field)();
                    }
                }
                if (area.classList.contains("all-selected")) {
                    // The browser edits the focused field. Apply that replacement to
                    // the whole selection, keeping the other categories for Undo.
                    undoAll = {field, original: previousValue, entries: entries.map(e => ({...e}))};
                    clearSelection();
                    entries = [entry];
                    run.length = 1;
                    for (const sibling of [...area.children]) {
                        if (sibling !== card) sibling.remove();
                    }
                }
                syncField();
                persistNotes();
            };
            field.onclick = event => {
                if (!locked && field.selectionStart === field.selectionEnd) pickCoin(field, run, event);
            };
            field.onkeydown = event => {
                if (!locked && event.altKey && event.key === "Enter" && !event.isComposing) {
                    event.preventDefault();
                    pickCoin(field, run);
                } else listKey(event);
            };
            field.onbeforeinput = event => {
                if (event.inputType === "insertLineBreak" && event.cancelable) listKey(event);
            };
            card.append(field);
            area.append(card);
            fit(field);
        }
        updateGeneralPrompt();
        area.dispatchEvent(new Event("scroll"));
    }

    const marker = /^([ \t]*)([-•])[ \t]/;
    const indent = "  ";

    let picker;
    function pickCoin(field, run, click) {
        const start = field.value.slice(0, field.selectionStart).lastIndexOf("\n") + 1;
        const line = field.value.slice(start).split("\n", 1)[0];
        const match = marker.exec(line);
        if (!match) return;
        const offset = start + match[1].length;
        if (click && field.selectionStart > offset + 2) return;

        // Measure the actual dash, including indentation and preceding soft wraps.
        const {mirror} = mirrorField(field);
        const range = document.createRange();
        range.setStart(mirror.firstChild, offset);
        range.setEnd(mirror.firstChild, offset + 1);
        const rect = range.getBoundingClientRect();
        mirror.remove();
        if (click && (click.clientX < rect.left - 6 || click.clientX > rect.right + 4 ||
            Math.abs(click.clientY - (rect.top + rect.bottom) / 2) > parseFloat(getComputedStyle(field).lineHeight) / 2)) return;

        let local = start;
        const source = run.find(item => {
            if (local <= item.text.length) return true;
            local -= item.text.length + 1;
            return false;
        });
        if (!source) return;
        if (!picker) {
            picker = document.createElement("dialog");
            picker.id = "noteCoinPicker";
            picker.setAttribute("aria-label", "Choose a coin for this line");
            picker.onclick = event => { if (event.target === picker) picker.close(); };
            document.body.append(picker);
        }
        picker.replaceChildren();
        for (const [id, title] of Object.entries(titles)) {
            if (id === "special") continue; // Legacy combined animal category.
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = title;
            button.setAttribute("aria-pressed", String(coinOf(source) === id));
            button.onclick = () => {
                picker.close();
                if (locked || !field.isConnected || !entries.includes(source) || coinOf(source) === id) return;
                const group = groups.findIndex(g => g.slice(2).includes(id));
                const parts = [];
                if (local) parts.push({...source, text: source.text.slice(0, local - 1)});
                const target = {...source, group, coin: id, text: line};
                parts.push(target);
                const end = local + line.length;
                if (end < source.text.length) parts.push({...source, text: source.text.slice(end + 1)});
                entries.splice(entries.indexOf(source), 1, ...parts);
                undoAll = null;
                selected = null;
                document.querySelectorAll(".coin-note").forEach(b => b.setAttribute("aria-pressed", "false"));
                const top = area.scrollTop;
                render();
                area.scrollTop = top;
                persistNotes();
            };
            picker.append(button);
        }
        picker.showModal();
        const x = Math.min(rect.left, innerWidth - picker.offsetWidth - 8);
        const y = rect.bottom + picker.offsetHeight + 8 <= innerHeight ? rect.bottom : rect.top - picker.offsetHeight;
        picker.style.left = Math.max(8, x) + "px";
        picker.style.top = Math.max(8, y) + "px";
    }

    function replaceText(field, start, end, text, left = start + text.length, right = left) {
        if (document.activeElement !== field) field.focus({preventScroll: true});
        field.setSelectionRange(start, end);
        // Use the native editing transaction where supported so Undo works.
        const command = text ? "insertText" : "delete";
        if (!document.execCommand?.(command, false, text)) {
            field.setRangeText(text, start, end, "end");
            field.dispatchEvent(new Event("input", {bubbles: true}));
        }
        field.setSelectionRange(left, right);
    }

    function formatLines(field, mode) {
        const {value, selectionStart: left, selectionEnd: right} = field;
        const start = value.slice(0, left).lastIndexOf("\n") + 1;
        const trailingBreak = right > left && value[right - 1] === "\n";
        const newline = value.indexOf("\n", trailingBreak ? right - 1 : right);
        const end = newline < 0 ? value.length : newline;
        const lines = value.slice(start, end).split("\n");
        const remove = lines.every(line => marker.exec(line)?.[2] === "-");
        const result = lines.map(line => {
            if (mode === "indent") return indent + line;
            if (mode === "outdent") return line.replace(/^(?: {1,2}|\t)/, "");
            if (remove) return line.replace(marker, "$1");
            if (marker.test(line)) return line.replace(marker, "$1- ");
            return line.replace(/^[ \t]*/, "$&- ");
        });
        const text = result.join("\n");
        if (text === value.slice(start, end)) return;
        const caret = Math.max(start, left + result[0].length - lines[0].length);
        if (left === right) replaceText(field, start, end, text, caret);
        else replaceText(field, start, end, text, start, start + text.length + Number(trailingBreak));
    }

    function listKey(event) {
        if (ranges) {
            if (/^(Escape|Arrow|Home|End|Page|Tab)/.test(event.key || "")) clearSelection();
            else return;
        }
        if (area.classList.contains("all-selected")) {
            if (event.key === "Escape" || /^(Arrow|Home|End|Page|Tab)/.test(event.key || "")) {
                clearSelection();
                if (event.key === "Escape") event.currentTarget.setSelectionRange(0, 0);
            }
            return;
        }
        if (locked || event.isComposing || event.defaultPrevented) return;
        const field = event.currentTarget;
        const key = event.key || "Enter";
        const shortcut = event.ctrlKey || event.metaKey;
        if (shortcut && event.shiftKey && (event.code === "Digit8" || key === "*")) {
            event.preventDefault();
            formatLines(field, "toggle");
            return;
        }
        if (!["Enter", "Backspace", "Tab", "[", "]", " "].includes(key)) return;
        const {value, selectionStart: left, selectionEnd: right} = field;
        const start = value.slice(0, left).lastIndexOf("\n") + 1;
        const newline = value.indexOf("\n", left);
        const end = newline < 0 ? value.length : newline;
        const line = value.slice(start, end);
        const match = marker.exec(line);
        if (key === " " && !shortcut && /^[ \t]*[•*]$/.test(value.slice(start, left))) {
            event.preventDefault();
            replaceText(field, left - 1, right, "- ");
            return;
        }
        if (!match && left !== right && !shortcut && key === "Enter") return;
        if (key === "Tab" || (shortcut && (key === "[" || key === "]"))) {
            if (!match && !value.slice(left, right).split("\n").some(s => marker.test(s))) return;
            event.preventDefault();
            formatLines(field, key === "[" || event.shiftKey ? "outdent" : "indent");
            return;
        }
        if (shortcut || event.altKey) return;
        // Shift+Enter continuation lines align with the text of the parent item.
        let parent = match;
        let pos = start;
        while (!parent && pos > 0 && line.startsWith(indent)) {
            const previous = value.slice(0, pos - 1).lastIndexOf("\n") + 1;
            const above = value.slice(previous, pos - 1);
            parent = marker.exec(above);
            if (!parent && !above.startsWith(indent)) return;
            pos = previous;
        }
        if (!parent || (!match && !line.startsWith(parent[1] + indent))) return;
        const prefix = parent[1];
        const body = start + parent[0].length;
        if (key === "Backspace" && match && left === right && left === body) {
            event.preventDefault();
            if (prefix) formatLines(field, "outdent");
            else replaceText(field, start, body, "");
        } else if (key === "Enter") {
            event.preventDefault();
            if (event.shiftKey) {
                replaceText(field, left, right, "\n" + prefix + indent);
            } else if (match && !line.slice(match[0].length).trim() && right <= end) {
                if (prefix) formatLines(field, "outdent");
                else replaceText(field, start, end, "");
            } else if (match && left < body && left === right) {
                replaceText(field, start, start, prefix + "- \n", body);
            } else {
                replaceText(field, left, right, "\n" + prefix + "- ");
            }
        }
    }

    function bullet() {
        if (locked) return;
        if (!editor || (document.activeElement !== editor && editor.value)) start(selected);
        formatLines(editor, "toggle");
    }

    const colorFor = id => groups.find(group => group.includes(id))?.[1];
    return {mount, addButton, bullet, colorFor};
})();
