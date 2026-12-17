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
        ["(C) vs (S) vs (P) vs (B)", "#36a9a2", "special"]
    ];
    // Group indices are saved with each note. Keep General at its original index.
    const general = 7;
    const sortIndex = entry => entry.group === general ? groups.length : entry.group;
    const titles = {
        od: "O vs D", oiOe: "Oe vs Oi", diDe: "De vs Di",
        ns: "N vs S", ft: "F vs T", cb: "C vs B", sp: "S vs P",
        fDeMDe: "mDe vs fDe", fSmS: "mS vs fS",
        numOneFour: "Int vs Ext", numTwoThree: "Gen vs Spec",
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

    function clearSelection() {
        area.classList.remove("all-selected");
    }

    function selectNotes(event) {
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey ||
            event.key.toLowerCase() !== "a") return;
        const fields = [...area.querySelectorAll("textarea")].filter(field => field.value);
        if (!fields.length) return;
        event.preventDefault();
        const field = event.target.value ? event.target : fields[0];
        field.focus({preventScroll: true});
        field.select();
        if (fields.length > 1) area.classList.add("all-selected");
    }

    function copyNotes(event) {
        if (!area.classList.contains("all-selected") || !event.clipboardData) return;
        event.preventDefault();
        // DOM order follows Chronological / By coin. Exclude labels and empty drafts.
        const text = [...area.querySelectorAll("textarea")].map(field => field.value)
            .filter(Boolean).join("\n");
        event.clipboardData.setData("text/plain", text);
        if (event.type === "cut" && !locked) replaceText(editor, 0, editor.value.length, "");
    }

    function persistNotes() {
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
        // Consolidate older General blocks in reading order, without saving on load.
        const generalNotes = entries.filter(e => e.group === general);
        if (generalNotes.length > 1) {
            generalNotes[0].text = generalNotes.map(e => e.text).filter(Boolean).join("\n");
            entries = entries.filter(e => e.group !== general || e === generalNotes[0]);
        }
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
            area.addEventListener("pointerdown", clearSelection);
            area.addEventListener("focusout", clearSelection);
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

    function addButton(row, id) {
        const group = groups.findIndex(g => g.slice(2).includes(id));
        if (group < 0) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "note-control coin-note";
        button.dataset.coin = id;
        button.style.setProperty("--ink", groups[group][1]);
        const color = groups[group][1];
        button.innerHTML = `
            <svg class="star-light" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                <defs>
                    <radialGradient id="glow-${id}" gradientUnits="userSpaceOnUse" cx="14" cy="14" r="11">
                        <stop stop-color="#fffefa"/>
                        <stop offset=".36" stop-color="${color}"/>
                        <stop offset=".58" stop-color="${color}" stop-opacity=".75"/>
                        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
                    </radialGradient>
                    <radialGradient id="diagonal-${id}" href="#glow-${id}" r="7.78" style="color:color-mix(in srgb, ${color} 75%, white)">
                        <stop stop-color="#fffefa"/>
                        <stop offset=".46" stop-color="currentColor" stop-opacity=".95"/>
                        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
                    </radialGradient>
                    <radialGradient id="haze-${id}">
                        <stop stop-color="#fffefa" stop-opacity=".94"/>
                        <stop offset=".3" stop-color="${color}" stop-opacity=".35"/>
                        <stop offset=".65" stop-color="${color}" stop-opacity=".09"/>
                        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
                    </radialGradient>
                </defs>
                <circle cx="14" cy="14" r="6.5" fill="url(#haze-${id})"/>
                <g fill="none" stroke-width=".4" stroke-linecap="butt">
                    <path stroke="url(#glow-${id})" d="M14 3V25 M3 14H25"/>
                    <path stroke="url(#diagonal-${id})" d="M8.5 8.5L19.5 19.5 M19.5 8.5L8.5 19.5"/>
                </g>
            </svg>`;
        button.title = (locked ? "Highlight notes for " : "Highlight and add notes for ") + titles[id];
        button.setAttribute("aria-label", button.title);
        button.setAttribute("aria-pressed", selected === id);
        button.onclick = () => start(id);
        row.append(button);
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

    function render(addDraft = false) {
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
        for (const entry of display) {
            const [legacyTitle, color] = groups[entry.group];
            const coin = coinOf(entry);
            const title = titles[coin] || legacyTitle;
            const card = document.createElement("label");
            card.className = "note-entry";
            card.classList.toggle("general-note", entry.group === general);
            if (entry.group !== general) card.style.setProperty("--ink", color);
            card.classList.toggle("is-highlighted", selected !== null && coin === selected);
            if (entry.group !== general) card.textContent = title;
            const field = document.createElement("textarea");
            field.setAttribute("aria-label", title + " notes");
            field.rows = 1;
            field.value = entry.text;
            field.readOnly = locked;
            field.placeholder = "Type your notes here…";
            if (addDraft && !selected ? entry.group === general : entry === entries.at(-1)) editor = field;
            field.onfocus = () => { editor = field; };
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
                if (area.classList.contains("all-selected")) {
                    // The browser edits the focused field. Apply that replacement to
                    // the whole selection, keeping the other categories for Undo.
                    undoAll = {field, original: entry.text, entries: entries.map(e => ({...e}))};
                    clearSelection();
                    entries = [entry];
                    for (const sibling of [...area.children]) {
                        if (sibling !== card) sibling.remove();
                    }
                }
                entry.text = field.value;
                fit(field);
                persistNotes();
            };
            field.onkeydown = listKey;
            field.onbeforeinput = event => {
                if (event.inputType === "insertLineBreak" && event.cancelable) listKey(event);
            };
            card.append(field);
            area.append(card);
            fit(field);
        }
        area.dispatchEvent(new Event("scroll"));
    }

    const marker = /^([ \t]*)([-•])[ \t]/;
    const indent = "  ";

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
