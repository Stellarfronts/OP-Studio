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

    function mount(root, current, readonly, persist) {
        if (template === current && locked === readonly) return;
        area = root;
        template = current;
        locked = readonly;
        save = persist;
        selected = null;
        entries = Array.isArray(current.noteEntries)
            ? current.noteEntries.filter(e => e && Number.isInteger(e.group) &&
                groups[e.group] && typeof e.text === "string").map(e => ({...e}))
            : [];
        if (entries.map(e => e.text).join("\n") !== (current.notes || "")) {
            entries = [{group: general, text: current.notes}];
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
            area.addEventListener("click", event => {
                if (locked || event.target !== area) return;
                if (selected || entries.at(-1)?.text) {
                    start(null);
                    return;
                }
                const field = area.lastElementChild.querySelector("textarea");
                field.focus();
                field.setSelectionRange(field.value.length, field.value.length);
            });
            new ResizeObserver(() => area.querySelectorAll("textarea").forEach(fit)).observe(area);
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
                        <stop offset=".24" stop-color="${color}"/>
                        <stop offset=".58" stop-color="${color}" stop-opacity=".75"/>
                        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
                    </radialGradient>
                    <radialGradient id="haze-${id}">
                        <stop stop-color="#fffefa" stop-opacity=".94"/>
                        <stop offset=".3" stop-color="${color}" stop-opacity=".35"/>
                        <stop offset=".65" stop-color="${color}" stop-opacity=".09"/>
                        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
                    </radialGradient>
                </defs>
                <circle cx="14" cy="14" r="8" fill="url(#haze-${id})"/>
                <g fill="url(#glow-${id})">
                    <path d="M14 3 L14.55 13.45 L25 14 L14.55 14.55 L14 25 L13.45 14.55 L3 14 L13.45 13.45Z"/>
                    <path d="M9.5 9.5 L14 13.45 L18.5 9.5 L14.55 14 L18.5 18.5 L14 14.55 L9.5 18.5 L13.45 14Z"/>
                </g>
            </svg>`;
        button.title = (locked ? "Highlight notes for " : "Highlight and add notes for ") + titles[id];
        button.setAttribute("aria-label", button.title);
        button.setAttribute("aria-pressed", selected === id);
        button.onclick = () => start(id);
        row.append(button);
    }

    function start(id) {
        selected = locked && selected === id ? null : id;
        document.querySelectorAll(".coin-note").forEach(button =>
            button.setAttribute("aria-pressed", button.dataset.coin === selected));
        render(true);
        const target = locked ? area.querySelector(".is-highlighted") : editor;
        target?.scrollIntoView({block: "nearest"});
        if (!locked) editor.focus();
    }

    function fit(field) {
        const scroll = area.scrollTop;
        field.style.height = "auto";
        field.style.height = field.scrollHeight + "px";
        area.scrollTop = scroll;
    }

    function render(addDraft = false) {
        order.textContent = grouped ? "Chronological" : "By coin";
        area.replaceChildren();
        editor = null;
        entries = entries.filter(e => e.text !== "");
        if (!locked && (addDraft || !entries.length)) {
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
            if (entry.group !== general) card.style.setProperty("--ink", color);
            card.classList.toggle("is-highlighted", selected !== null && coin === selected);
            if (entry.group !== general) card.textContent = title;
            const field = document.createElement("textarea");
            field.setAttribute("aria-label", title + " notes");
            field.rows = 1;
            field.value = entry.text;
            field.readOnly = locked;
            field.placeholder = "Type your notes here…";
            if (!entry.text || entry === entries.at(-1)) editor = field;
            field.onfocus = () => { editor = field; };
            field.oninput = () => {
                if (locked) return;
                entry.text = field.value;
                fit(field);
                template.noteEntries = entries.filter(e => e.text).map(e => ({...e}));
                template.notes = template.noteEntries.map(e => e.text).join("\n");
                save();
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

    return {mount, addButton, bullet};
})();
