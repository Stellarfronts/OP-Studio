(() => {
    const body = document.body;
    const viewport = window.visualViewport;
    const byId = id => document.getElementById(id);

    if (!body.classList.contains("studio")) {
        if (localStorage.getItem("opsDarkMode") === "true") {
            body.classList.add("dark");
            document.documentElement.style.colorScheme = "dark";
        }
        return;
    }

    const actions = byId("studioActions");
    const toggle = byId("openActions");
    const library = byId("openLibrary");
    const tabs = document.querySelectorAll("[data-show]");
    const split = matchMedia("(min-width: 740px) and (max-width: 959px) and (min-height: 541px)");

    function panel(name) {
        body.dataset.panel = name;
        const active = split.matches && name === "typing" ? "notes" : name;
        tabs.forEach(tab => tab.setAttribute("aria-pressed", tab.dataset.show === active));
    }

    function setMenu(open) {
        actions.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", open);
    }

    function closeDropdowns() {
        showProjectsMenu = false;
        showNotificationsMenu = false;
        renderProjectsMenu();
        document.querySelectorAll(".account-menu.open,.settings-menu.open,#notificationsMenu.open")
            .forEach(el => el.classList.remove("open"));
    }

    toggle.onclick = event => {
        event.stopPropagation();
        closeDropdowns();
        setMenu(!actions.classList.contains("open"));
    };
    library.onclick = event => {
        event.stopPropagation();
        byId("projectsBtn").click();
    };
    tabs.forEach(tab => tab.onclick = event => {
        event.stopPropagation();
        closeDropdowns();
        panel(tab.dataset.show);
    });
    document.addEventListener("click", event => {
        if (!toggle.contains(event.target)) setMenu(false);
        if (event.target.closest(".coin-note") && innerWidth < 960) {
            panel("notes");
        }
        if (event.target.closest("#newTemplateBtn") && innerWidth < 960) panel("typing");
    }, true);
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && actions.classList.contains("open")) {
            setMenu(false);
            toggle.focus();
        }
    });
    panel(body.dataset.panel);
    split.addEventListener("change", () => panel(body.dataset.panel));

    // Older mobile browsers need explicit textarea heights for one continuous swipe.
    if (!CSS.supports("field-sizing", "content")) {
        const coins = byId("coinContainer");
        const narrow = matchMedia("(max-width: 1200px)");
        const fields = ".option-definition, .state-definition-input";
        function fitDefinitions() {
            if (!narrow.matches) return;
            const inputs = [...coins.querySelectorAll(fields)];
            const top = coins.scrollTop;
            inputs.forEach(input => input.style.removeProperty("--definition-height"));
            const heights = inputs.map(input => input.scrollHeight);
            inputs.forEach((input, i) => input.style.setProperty("--definition-height", heights[i] + "px"));
            coins.scrollTop = top;
        }
        new ResizeObserver(fitDefinitions).observe(coins);
        new MutationObserver(() => requestAnimationFrame(fitDefinitions))
            .observe(coins, {childList: true});
        coins.addEventListener("input", event => {
            if (narrow.matches && event.target.matches(fields)) fitDefinitions();
        });
        narrow.addEventListener("change", fitDefinitions);
        document.addEventListener("studiofontchange", fitDefinitions);
    }

    // A note can be taller than the viewport. Measure the line at the caret,
    // rather than scrolling the entire textarea into view on keyboard resize.
    function revealCaret() {
        const field = document.activeElement;
        if (!field?.matches("#notesArea textarea")) return;
        const area = byId("notesArea");
        const bounds = area.getBoundingClientRect();
        const rect = field.getBoundingClientRect();
        // Auto-sized notes end at the last line, including a new blank line.
        const style = getComputedStyle(field);
        if (rect.bottom >= bounds.top + parseFloat(style.lineHeight) && field.selectionEnd === field.value.length &&
            field.closest(".note-entry") === area.lastElementChild) {
            if (rect.bottom > bounds.bottom) area.scrollTop = area.scrollHeight;
            return;
        }
        const mirror = document.createElement("div");
        Object.assign(mirror.style, {
            position: "fixed", top: "0", left: "0", visibility: "hidden",
            width: rect.width + "px", boxSizing: "border-box", padding: style.padding,
            font: style.font, lineHeight: style.lineHeight, whiteSpace: "pre-wrap",
            overflowWrap: "anywhere", tabSize: style.tabSize
        });
        mirror.textContent = field.value.slice(0, field.selectionEnd);
        const marker = document.createElement("span");
        marker.textContent = "\u200b";
        mirror.append(marker);
        body.append(mirror);
        const y = rect.top + marker.offsetTop;
        mirror.remove();
        const bottom = y + parseFloat(style.lineHeight) + 12;
        if (bottom > bounds.bottom) area.scrollTop += bottom - bounds.bottom;
        else if (y < bounds.top) area.scrollTop += y - bounds.top - 8;
    }

    function resizeWorkspace() {
        const height = Math.round(viewport?.height || innerHeight);
        body.style.setProperty("--visible-height", height + "px");
        if (innerWidth <= 1200 && (!viewport || viewport.scale === 1)) {
            requestAnimationFrame(revealCaret);
        }
    }
    viewport?.addEventListener("resize", resizeWorkspace);
    byId("notesArea").addEventListener("input", () => {
        requestAnimationFrame(revealCaret);
    });
    window.addEventListener("resize", resizeWorkspace);
    resizeWorkspace();
})();
