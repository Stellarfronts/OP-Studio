const resultInfo = (() => {
    const result = document.getElementById("typingPreview");
    const open = document.getElementById("openInsights");
    const dialog = document.getElementById("typingInsights");
    const body = dialog.querySelector(".insight-body");
    const tip = document.getElementById("resultHint");
    const exploreTip = document.getElementById("exploreTypingTip");
    let anchor, pinned = false, timer, request = 0;

    function node(tag, text, cls) {
        const el = document.createElement(tag);
        if (text) el.textContent = text;
        if (cls) el.className = cls;
        return el;
    }
    function button(label, action) {
        const el = node("button", label);
        el.type = "button";
        el.onclick = action;
        return el;
    }
    function line(parent, title, value) {
        const row = node("div", "", "insight-line");
        row.append(node("strong", title), node("span", value));
        parent.append(row);
    }
    function section(title, expanded = false) {
        const el = node("details");
        el.open = expanded;
        el.append(node("summary",title));
        body.append(el);
        return el;
    }
    function hide() {
        hideExploreTip();
        clearTimeout(timer);
        if (anchor) anchor.removeAttribute("aria-describedby");
        tip.hidden = true;
        pinned = false;
        anchor = null;
    }
    function show(target, pin) {
        if (!target || !window.getSelection().isCollapsed) return;
        hide();
        const template = getActiveTemplate();
        if (!template) return;
        const model = typingInsights.describe(template, typeLibrary);
        const {title, lines} = typingInsights.hint(model, target.dataset.topic);
        anchor = target;
        pinned = pin;
        tip.replaceChildren(node("strong",title));
        for (const text of lines) tip.append(node("p",text));
        const actions = node("div","","hint-actions");
        const move = delta => {
            const all = [...result.querySelectorAll("[data-topic]")];
            show(all[(all.indexOf(anchor) + delta + all.length) % all.length], true);
        };
        const prev = button("‹", () => move(-1)), next = button("›", () => move(1));
        prev.setAttribute("aria-label","Previous component");
        next.setAttribute("aria-label","Next component");
        actions.append(prev, next, button("Explore typing", expand));
        tip.append(actions);
        target.setAttribute("aria-describedby", tip.id);
        tip.hidden = false;
        const box = target.getBoundingClientRect();
        tip.style.left = Math.max(8, Math.min(box.left + box.width/2 - tip.offsetWidth/2,
            innerWidth - tip.offsetWidth - 8)) + "px";
        tip.style.top = Math.max(8, Math.min(box.bottom + 8, innerHeight - tip.offsetHeight - 8)) + "px";
    }

    function expand() {
        hide();
        const template = getActiveTemplate();
        if (!template) return;
        const m = typingInsights.describe(template, typeLibrary);
        const version = ++request;
        dialog.querySelector("h2").textContent = result.textContent;
        body.replaceChildren();
        const style = studioThemes.get("emblem");
        if (style !== "off") {
            const emblem = personalityEmblems.image(template.selections,style);
            emblem.className = "insight-emblem";
            body.append(emblem);
        }
        body.append(node("p", m.valid
            ? (m.complete ? "Complete typing" : m.count + " possible types · Only resolved information is shown.")
            : "These selections conflict. Check the animal choices against Oi/Oe and Di/De before interpreting the stack.", "insight-caption"));

        if (m.valid && Object.keys(m.s).length) {
            const data = section("How common is this result?", true);
            comparePublic(data, template, m, version);
        }

        const defs = section("Coin definitions", !m.complete);
        if (!Object.keys(m.s).length) defs.append(node("p","Select a coin to see its definition and related patterns."));
        for (const [key,d] of Object.entries(m.definitions)) {
            line(defs, d.name, d.custom || d.meaning);
        }
        if (template.saviorState) line(defs,"Savior state",template.saviorState);
        if (template.demonState) line(defs,"Demon state",template.demonState);
        defs.append(node("small","Definitions saved with this typing take priority. Empty fields use OPS descriptions."));

        if (Object.keys(m.s).length) {
            const stack = section("Functions and animals", true);
            if (m.slots.length) line(stack, "Function order", m.slots.join(" → "));
            for (const [savior, demon] of m.roles) {
                line(stack, "Savior " + savior, typingInsights.responsibilities[savior]);
                line(stack, "Demon " + demon, typingInsights.responsibilities[demon]);
            }
            if (m.roles.length) stack.append(node("p","In OPS, a savior is a responsibility taken on readily. The opposing demon responsibility may need more deliberate attention."));
            if (m.valid && m.stack.some(a => a !== "X")) {
                line(stack, "Animal order", m.stack.map(a => typingInsights.animals[a]?.[0] || "…").join(" → "));
                m.stack.forEach((a,i) => {
                    const animal = typingInsights.animals[a];
                    if (animal) line(stack, (i < 2 ? "Savior " : "Demon ") + animal[0], m.pairing(a) + " · " + animal[3]);
                });
            }
            if (m.activation) {
                line(stack,"Double activation", m.activation.functions.join(" and ") + " each occur twice in the first three animals. " + m.activation.animal + " uses both.");
                line(stack,m.activation.dominant + " dominant",m.activation.dominant === "Energy"
                    ? "Sleep and Play both appear in the first three." : "Consume and Blast both appear in the first three.");
            }
            if (!m.slots.length && !m.activation) stack.append(node("small","More coin selections are needed to place the full stacks."));
            if (m.patterns.length) {
                const interpretations = section("Patterns to check");
                interpretations.append(node("p","OPS theory · Compare these prompts with repeated situations. They are not observations about this person.", "insight-caption"));
                for (const [label, text] of m.patterns) line(interpretations,label,text);
            }
        }
        if (m.complete) {
            const compare = section("Similar and opposite types");
            compare.append(node("p","Compared by the number of different stored coin choices, including the last animal. These are structural comparisons, not predictions of compatibility."));
            typingInsights.comparisons(m,typeLibrary).forEach((items,i) => {
                const count = items[0].distance;
                compare.append(node("h3",(i ? "Most different" : "Closest") + " · " + count + (count === 1 ? " difference" : " differences")));
                for (const item of items) line(compare,item.label,item.changes.join(", "));
            });
        }
        const source = node("a","Objective Personality · Official website ↗");
        source.href = "https://www.objectivepersonality.com/";
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        body.append(source);
        dialog.showModal();
        body.scrollTop = 0;
    }

    function comparePublic(panel, template, model, version) {
        const editable = !viewMode && !readOnlyMode;
        const tags = typingTags.clean(template.publicationTags);
        const title = typingTags.titleTag(template.title);
        let active = tags[0] || "";
        let sample;
        const filters = node("div", "", "compare-filters");
        const output = node("div");
        const form = node("form", "", "compare-tags");
        const input = node("input");
        input.placeholder = "Add a custom tag";
        input.setAttribute("aria-label", "Custom comparison tag");
        const add = node("button", "Add");
        add.type = "submit";
        form.append(input, add);
        const suggest = button("Use title · " + title, () => include(title));
        panel.append(filters, form, suggest, node("small", editable
            ? "Tags save with this typing. Publish to share them."
            : "Tag changes here only affect this comparison."), output);
        function changed() {
            if (editable && template === getActiveTemplate()) {
                template.publicationTags = [...tags];
                saveTypingEdit(template);
            }
            refresh();
        }
        function include(value) {
            const additions = typingTags.clean(value.split(","));
            if (!additions.length) return;
            for (const tag of additions) {
                active = tags.find(t => t.toLowerCase() === tag.toLowerCase()) || tag;
                if (!tags.includes(active)) tags.push(active);
            }
            input.value = "";
            changed();
        }
        form.onsubmit = event => {
            event.preventDefault();
            include(input.value);
        };
        function refresh() {
            filters.replaceChildren();
            for (const tag of ["", ...tags]) {
                const chip = button(tag ? "#" + tag : "All public", () => {
                    active = tag;
                    refresh();
                });
                chip.setAttribute("aria-pressed", String(active === tag));
                filters.append(chip);
            }
            if (active) {
                filters.append(button("Remove tag", () => {
                    tags.splice(tags.indexOf(active), 1);
                    active = tags[0] || "";
                    changed();
                }));
            }
            suggest.hidden = !title || tags.some(t => t.toLowerCase() === title.toLowerCase());
            if (sample) drawComparison(output, model, sample, active);
        }
        async function load() {
            output.replaceChildren(node("p", "Checking public typings…"));
            try {
                const {data,error} = await supabaseClient.rpc("get_visible_typings")
                    .select("id,user_id,visibility,selections:data->selections,tags:data->tags,notes:data->>notes")
                    .eq("visibility","public");
                if (request !== version) return;
                if (error || !Array.isArray(data)) throw error;
                sample = tagStats.sample(data, template.publicTypingId);
                refresh();
            } catch {
                if (request !== version) return;
                output.replaceChildren(node("p","Public comparisons are unavailable."), button("Retry", load));
            }
        }
        refresh();
        load();
    }

    function drawComparison(output, model, sample, tag) {
        const rows = sample(tag);
        const overall = typingInsights.statistics(model, sample(), typeLibrary);
        const stats = tag ? typingInsights.statistics(model, rows, typeLibrary) : overall;
        const percent = n => n === null ? "—" : n + "%";
        const rate = group => group.total
            ? percent(Number((100 * group.matched / group.total).toFixed(2))) : "—";
        const heading = model.complete ? "Exact type matches" : "Matches on selected coins";
        const summary = node("div", "", "compare-summary");
        summary.setAttribute("role", "status");
        for (const [label,group] of [[tag ? "#" + tag : "All public",stats], ...(tag ? [["All public",overall]] : [])]) {
            const card = node("div");
            card.append(node("span",label), node("strong",rate(group)),
                node("small",group.total ? group.matched + " of " + group.total + " complete" : "No complete typings"));
            summary.append(card);
        }
        output.replaceChildren(node("h3",heading),summary,
            node("small","Based on other visible public typings. Each publication counts once."));
        if (!rows.length) {
            output.append(node("p",tag ? "No other public typings with this exact tag yet. Try another tag or All public." : "No other public typings yet."));
            return;
        }
        const breakdown = entries => tagStats.breakdown(entries.map(row => personalityResult.resolved(row.selections || {})));
        const all = breakdown(sample());
        const group = tag ? breakdown(rows) : all;
        const coins = node("details", "", "compare-coins");
        coins.open = true;
        coins.append(node("summary","Coin breakdown · " + rows.length + (rows.length === 1 ? " typing" : " typings")),
            node("small","Each percentage uses only resolved answers for that coin. A check marks your selection."));
        const table = node("table");
        const header = table.createTHead().insertRow();
        for (const label of ["Choice", ...(tag ? ["Same tag"] : []), "All public"]) header.append(node("th",label));
        for (const [i,coin] of group.entries()) {
            const block = table.createTBody();
            const name = node("th",coin.name);
            name.colSpan = header.cells.length;
            name.scope = "rowgroup";
            block.insertRow().append(name);
            coin.choices.forEach((choice,j) => {
                const row = block.insertRow();
                const selected = model.s[coin.id] === choice.value;
                if (selected) row.className = "compare-selected";
                row.append(node("td",(selected ? "✓ " : "") + choice.label));
                for (const item of tag ? [coin,all[i]] : [coin]) {
                    const {count,percent:share} = item.choices[j];
                    const cell = node("td",percent(share));
                    cell.append(node("small", count + "/" + item.total));
                    row.append(cell);
                }
            });
        }
        coins.append(table);
        output.append(coins);
        if (!model.complete) output.append(node("p","Complete the typing to see exact type matches."));
        output.append(node("h3","Community notes"));
        if (stats.repeated.length) {
            output.append(node("p","Checked " + stats.notes + " matching notes for a fixed list of phrases. Counts show distinct publishers who used each phrase. Wording alone cannot establish a trait."));
            for (const [phrase,count] of stats.repeated) line(output,"“" + phrase + "”",count + " publishers");
        } else {
            output.append(node("p","A tracked phrase must appear in matching notes by at least two publishers."));
        }
    }
    function hideExploreTip() {
        if (exploreTip.matches(":popover-open")) exploreTip.hidePopover();
    }
    function showExploreTip() {
        if (dialog.open || pinned) return;
        hide();
        const box = open.getBoundingClientRect();
        exploreTip.showPopover();
        const left = box.left + (box.width - exploreTip.offsetWidth) / 2;
        exploreTip.style.left = Math.max(8, Math.min(left, innerWidth - exploreTip.offsetWidth - 8)) + "px";
        exploreTip.style.top = (box.bottom + 10 + exploreTip.offsetHeight <= innerHeight
            ? box.bottom + 10 : box.top - exploreTip.offsetHeight - 10) + "px";
    }
    open.addEventListener("pointerenter", event => {
        if (event.pointerType === "mouse") showExploreTip();
    });
    open.addEventListener("pointerleave", hideExploreTip);
    open.addEventListener("focus", () => {
        if (open.matches(":focus-visible")) showExploreTip();
    });
    open.addEventListener("blur", hideExploreTip);
    window.addEventListener("scroll", hideExploreTip, true);
    open.onclick = expand;
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.addEventListener("close", () => { request++; });
    dialog.addEventListener("click", e => {
        if (e.target === dialog && window.getSelection().isCollapsed) dialog.close();
    });
    result.addEventListener("pointerover", event => {
        if (event.pointerType !== "mouse" || event.buttons || pinned) return;
        clearTimeout(timer);
        const target = event.target.closest("[data-topic]");
        timer = setTimeout(() => show(target,false), 230);
    });
    const leave = () => {
        clearTimeout(timer);
        if (!pinned) timer = setTimeout(hide, 220);
    };
    result.addEventListener("pointerleave",leave);
    tip.addEventListener("pointerenter",() => clearTimeout(timer));
    tip.addEventListener("pointerleave",leave);
    result.addEventListener("click", event => {
        if (event.detail > 1 || !window.getSelection().isCollapsed) return;
        const target = event.target.closest("[data-topic]");
        // Let a double click or long press start native selection.
        clearTimeout(timer);
        timer = setTimeout(() => show(target,true), 250);
    });
    document.addEventListener("pointerdown", e => {
        if (!tip.contains(e.target)) hide();
    },true);
    document.addEventListener("selectionchange", () => {
        if (!window.getSelection().isCollapsed) hide();
    });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape") hide();
    });
    window.addEventListener("resize", hide);
    return {hide};
})();
