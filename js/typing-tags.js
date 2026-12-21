const typingTags = (() => {
    const suggestions = ["Weekly Typing Class", "Singer", "Actor", "Performer", "Artist",
        "Political", "Criminal", "Musician", "Athlete", "Comedian", "Creator", "Writer",
        "Entrepreneur", "Scientist", "Educator", "Journalist", "Historical figure"];
    const key = text => text.toLowerCase();
    function clean(values) {
        const unique = new Map();
        if (!Array.isArray(values)) return [];
        for (const value of values) {
            if (typeof value !== "string") continue;
            const label = value.trim().replace(/^#+/, "").trim().replace(/\s+/g, " ");
            if (label && !unique.has(key(label))) unique.set(key(label), label);
        }
        return [...unique.values()];
    }

    function matches(typing, query) {
        return clean(typing.data?.tags).some(tag => key(tag).includes(key(query).replace(/^#/, "")));
    }

    function display(container, values, onSelect) {
        const tags = clean(values);
        container.hidden = !tags.length;
        container.replaceChildren(...tags.map(tag => {
            const chip = document.createElement(onSelect ? "button" : "span");
            if (onSelect) {
                chip.type = "button";
                chip.title = "View coin statistics for " + tag;
                chip.setAttribute("aria-label", chip.title);
                chip.setAttribute("aria-haspopup", "dialog");
                chip.onclick = () => onSelect(tag);
            }
            chip.textContent = tag;
            return chip;
        }));
    }

    function decorate(card, typing, onSelect) {
        const tags = document.createElement("div");
        tags.className = "typing-tags";
        display(tags, typing.data?.tags, onSelect);
        if (!tags.hidden) card.querySelector(".portrait-summary").after(tags);
    }

    function titleTag(title) {
        return clean([title?.replaceAll(",", " ")])[0] || "";
    }

    function edit(values, title) {
        const field = document.getElementById("publishTags");
        const options = document.getElementById("tagOptions");
        field.value = clean(values).join(", ");
        const read = () => clean(field.value.split(","));
        const refresh = () => {
            const selected = read().map(key);
            for (const button of options.children) {
                button.setAttribute("aria-pressed", String(selected.includes(key(button.textContent))));
            }
        };
        options.replaceChildren(...clean([titleTag(title), ...suggestions, ...read()]).map(tag => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = tag;
            button.onclick = () => {
                const selected = read();
                field.value = (selected.some(item => key(item) === key(tag))
                    ? selected.filter(item => key(item) !== key(tag)) : [...selected, tag]).join(", ");
                refresh();
            };
            return button;
        }));
        field.oninput = refresh;
        refresh();
        return read;
    }
    return {clean, matches, display, decorate, edit, titleTag};
})();
