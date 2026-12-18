const resultInfo = (() => {
    const result = document.getElementById("typingPreview");
    const open = document.getElementById("openInsights");
    const dialog = document.getElementById("typingInsights");
    const body = dialog.querySelector(".insight-body");
    const tip = document.getElementById("resultHint");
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
        if (m.valid && Object.keys(m.s).length) {
            const data = section("Database and community");
            data.ontoggle = () => {
                if (data.open && data.ontoggle) {
                    data.ontoggle = null;
                    loadData(data,m,version);
                }
            };
        }
        const source = node("a","Objective Personality · Official website ↗");
        source.href = "https://www.objectivepersonality.com/";
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        body.append(source);
        dialog.showModal();
        body.scrollTop = 0;
    }

    async function loadData(section, model, version) {
        const status = node("p","Checking visible public records…");
        section.replaceChildren(section.querySelector("summary"),status);
        try {
            // Use the same access-controlled RPC as the database. Request no images,
            // names, unlisted entries or private account data.
            const {data,error} = await supabaseClient.rpc("get_visible_typings")
                .select("id,user_id,visibility,selections:data->selections,notes:data->>notes")
                .eq("visibility","public");
            if (request !== version) return;
            if (error || !Array.isArray(data)) throw error;
            const stats = typingInsights.statistics(model,data,typeLibrary);
            if (!stats.total) {
                status.textContent = "No complete public typings available for comparison.";
                return;
            }
            status.textContent = "Database sample · Complete public entries returned for this viewer. This measures frequency in the sample, not population rarity.";
            const percent = (100 * stats.matched / stats.total).toLocaleString(undefined,{maximumFractionDigits:2});
            line(section,model.complete ? "Exact type" : "Selected coins only",
                stats.matched + " of " + stats.total + " entries (" + percent + "%)");
            if (!model.complete) section.append(node("p","Exact type rarity is unavailable until the typing is complete."));
            section.append(node("h3","Community notes"));
            if (stats.repeated.length) {
                section.append(node("p","Checked " + stats.notes + " matching notes for a fixed list of phrases. Counts show distinct publishers who used each phrase. Wording alone cannot establish a trait."));
                for (const [phrase,count] of stats.repeated) line(section,"“" + phrase + "”",count + " publishers");
            } else {
                section.append(node("p","Too little evidence to report a recurring theme. A tracked phrase must appear in matching notes by at least two publishers."));
            }
        } catch {
            if (request !== version) return;
            status.textContent = "Public statistics and community notes are unavailable.";
            section.append(button("Retry", () => loadData(section,model,version)));
        }
    }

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
