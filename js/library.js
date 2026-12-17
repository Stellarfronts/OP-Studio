// The library uses the editor's live workspace. Sorting and searching only
// change the displayed rows; drag operations update the persisted arrays.
const savedLibrary = (() => {
    const menu = document.getElementById("projectsMenu");
    const trigger = document.getElementById("projectsBtn");
    const compactTrigger = document.getElementById("openLibrary");
    const list = menu.querySelector(".library-list");
    const search = menu.querySelector("input");
    const pop = menu.querySelector(".library-pop");
    const create = menu.querySelector('[data-command="new"]');
    const sort = menu.querySelector('[data-command="sort"]');
    const footer = menu.querySelector('[data-command="trash"]');
    const palette = {
        Slate: "#8795aa", Ocean: "#6592ba", Sage: "#78a18c",
        Honey: "#bf975a", Rose: "#c38491", Iris: "#9786bf"
    };
    const paths = {
        grip: "M7 8h10M7 12h10M7 16h10",
        new: "M3 19V5h7l2 3h9v5M3 19h9m6-5v8m-4-4h8",
        folder: "M2 19V5h8l2 3h10v11z",
        open: "M2 19V5h8l2 3h8v3M2 19l3-8h17l-3 8z",
        file: "M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4",
        search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
        sort: "M6 4v16m-4-4 4 4 4-4M11 5h11m-11 5h8m-6 5h3",
        trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
        back: "M20 12H4m7-7-7 7 7 7",
        chevron: "m9 6 6 6-6 6",
        more: "M5 12h.1M12 12h.1M19 12h.1",
        rename: "m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4",
        duplicate: "M9 9h12v12H9zM5 15H3V3h12v2",
        restore: "M4 5v6h6M4 11a8 8 0 1 1 2 7",
        check: "m4 12 5 5L20 6"
    };
    const sorts = ["Manual order", "Recently edited", "Alphabetical", "Completion progress"];
    let order = 0;
    let workspace;
    let anchor;
    let drag;
    let hoverTimer;
    let hoverRow;
    const targets = new WeakMap();
    const progressCache = new WeakMap();

    function node(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text != null) el.textContent = text;
        return el;
    }

    function icon(name) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("class", "lib-" + name + "-icon");
        const path = document.createElementNS(svg.namespaceURI, "path");
        path.setAttribute("d", paths[name]);
        svg.append(path);
        return svg;
    }

    function button(label, symbol, action, compact = false) {
        const btn = node("button");
        btn.type = "button";
        if (symbol) btn.append(icon(symbol));
        if (compact) {
            btn.title = label;
            btn.setAttribute("aria-label", label);
        } else {
            btn.append(node("span", "", label));
        }
        btn.onclick = () => action(btn);
        return btn;
    }

    function progress(template) {
        const key = JSON.stringify(template.selections || {});
        const cached = progressCache.get(template);
        if (cached?.key === key && cached.types === typeLibrary) return cached.value;
        const remaining = filterTypesBySelections(typeLibrary, template.selections || {}).length;
        const value = Math.round(100 * (typeLibrary.length - remaining) / (typeLibrary.length || 1));
        progressCache.set(template, {key, value, types: typeLibrary});
        return value;
    }

    function position() {
        const rect = (trigger.offsetWidth ? trigger : compactTrigger).getBoundingClientRect();
        const height = window.visualViewport?.height || innerHeight;
        const top = Math.min(rect.bottom + 8, Math.max(8, height - 250));
        menu.style.top = top + "px";
        menu.style.maxHeight = Math.max(0, height - top - 10) + "px";
        menu.style.right = Math.max(8, Math.min(innerWidth - rect.right, innerWidth - menu.offsetWidth - 8)) + "px";
    }

    function closePop() {
        anchor?.setAttribute("aria-expanded", "false");
        anchor = null;
        pop.hidden = true;
        pop.replaceChildren();
    }

    function popup(btn, ...items) {
        closePop();
        anchor = btn;
        anchor.setAttribute("aria-expanded", "true");
        pop.replaceChildren(...items);
        pop.hidden = false;
        positionPopup();
        pop.querySelector("input,button")?.focus({preventScroll: true});
    }

    function positionPopup() {
        const rect = menu.getBoundingClientRect();
        const source = anchor.getBoundingClientRect();
        const below = source.bottom - rect.top + 3;
        const above = source.top - rect.top - pop.offsetHeight - 3;
        const limit = rect.height - pop.offsetHeight - 6;
        pop.style.top = Math.max(6, below <= limit ? below : Math.min(above, limit)) + "px";
    }

    function askName(btn, label, value, submit) {
        const form = node("form");
        const field = node("input");
        field.spellcheck = false;
        field.autocomplete = "off";
        field.setAttribute("autocorrect", "off");
        field.value = value;
        field.required = true;
        field.setAttribute("aria-label", label);
        const save = node("button", "lib-save", "Save");
        form.append(node("strong", "", label), field, save);
        form.onsubmit = event => {
            event.preventDefault();
            if (field.value.trim()) submit(field.value.trim());
        };
        popup(btn, form);
        field.select();
    }

    function confirmAction(btn, message, label, run) {
        const cancel = button("Cancel", null, () => closePop());
        const ok = button(label, "trash", () => {
            closePop();
            run();
        });
        ok.className = "lib-danger";
        popup(btn, node("p", "", message), cancel, ok);
    }

    function commit() {
        saveAll();
        draw();
    }

    function folderActions(btn, folder) {
        const actions = [];
        if (canRemoveFolder(folder)) {
            actions.push(button("Rename", "rename", () =>
                askName(btn, "Folder name", folder.title, name => {
                    renameFolder(folder.id, name);
                    commit();
                })));
            const remove = button("Delete folder", "trash", () =>
                confirmAction(btn, "Delete “" + folder.title + "”? Its typings will move to Unfiled.", "Delete folder", () => {
                    removeFolder(folder.id);
                    commit();
                }));
            remove.className = "lib-danger";
            actions.push(remove);
        }
        const colors = node("div", "lib-colors");
        for (const [name, color] of Object.entries(palette)) {
            const swatch = button(name, null, () => {
                folder.color = name;
                commit();
            }, true);
            swatch.style.setProperty("--swatch", color);
            if ((folder.color || "Slate") === name) swatch.append(icon("check"));
            colors.append(swatch);
        }
        popup(btn, ...actions, node("small", "", "Folder color"), colors);
    }

    const titleOf = template => template.title || "Untitled";

    function sendToTrash(btn, template) {
        confirmAction(btn, "Move “" + titleOf(template) + "” to Trash? You can restore it for 30 days.", "Move to trash", () => {
            moveTemplateToTrash(template.id);
        });
    }

    function typingActions(btn, template) {
        const rename = button("Rename", "rename", () => askName(btn, "Typing title", template.title || "", name => {
            template.title = name;
            if (activeTemplateId === template.id) document.getElementById("templateTitle").value = name;
            saveTypingEdit(template);
            draw();
        }));
        const duplicate = button("Duplicate", "duplicate", () => {
            const copy = structuredClone(template);
            copy.id = "copy-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
            copy.title = titleOf(template) + " (Copy)";
            copy.publicTypingId = null;
            copy.publicVisibility = null;
            copy.editedAt = Date.now();
            templates.splice(templates.indexOf(template) + 1, 0, copy);
            try {
                saveAll();
            } catch (error) {
                templates.splice(templates.indexOf(copy), 1);
                closePop();
                showError("Could not duplicate typing", "Your original is unchanged. Check available browser storage.");
                return;
            }
            draw();
        });
        const move = button("Move to folder", "folder", () => {
            const destinations = folders.map(folder => {
                const choice = button(folder.title, "folder", () => {
                    moveTemplateToFolder(template.id, folder.id);
                    commit();
                });
                choice.disabled = template.folderId === folder.id;
                return choice;
            });
            popup(btn, node("small", "", "Move to folder"), ...destinations);
        });
        const remove = button("Move to trash", "trash", () => sendToTrash(btn, template));
        remove.className = "lib-danger";
        popup(btn, rename, duplicate, move, remove);
    }

    function openTyping(template) {
        saveYouTubeProgress();
        activeTemplateId = template.id;
        showProjectsMenu = false;
        saveAll();
        render();
        loadYouTubeForActiveTemplate();
    }

    function typingRow(template, deleted) {
        const row = node("div", "lib-row lib-typing");
        const title = titleOf(template);
        const preview = getTemplatePreview(template);
        const main = node(deleted ? "div" : "button", "lib-main");
        const thumb = node("span", "lib-thumb");
        const src = template.images?.[0]?.src;
        if (src) {
            const img = node("img");
            img.alt = "";
            img.draggable = false;
            img.loading = "lazy";
            img.onerror = () => thumb.replaceChildren(icon("file"));
            img.src = src;
            thumb.append(img);
        } else thumb.append(icon("file"));
        const info = node("span", "lib-info");
        const percent = progress(template);
        const track = node("span", "lib-progress");
        const fill = node("span");
        fill.style.width = percent + "%";
        track.append(fill);
        main.title = title + " · " + preview + " · " + percent + "% eliminated";
        info.append(node("span", "lib-title", title), node("span", "lib-preview", preview), track);
        main.append(thumb, info);
        row.append(main);
        if (deleted) {
            const restore = button("Restore " + title, "restore", () => {
                restoreTemplateFromTrash(deleted.id);
            }, true);
            const erase = button("Delete permanently", "trash", btn =>
                confirmAction(btn, "Permanently delete “" + title + "”? This cannot be undone.", "Delete permanently", () => {
                    trash = trash.filter(entry => entry !== deleted);
                    commit();
                }), true);
            erase.className = "lib-danger";
            row.append(restore, erase);
        } else {
            if (activeTemplateId === template.id) {
                row.classList.add("is-current");
                main.setAttribute("aria-current", "true");
            }
            main.onclick = () => openTyping(template);
            row.append(button("Actions for " + title, "more", btn => typingActions(btn, template), true));
            draggable(row, "typing", template, title);
            dropTarget(row, "typing", template);
        }
        return row;
    }

    function folderGroup(folder, items, searching) {
        const section = node("div", "lib-group");
        const row = node("div", "lib-row lib-folder");
        const toggle = node("button", "lib-main");
        const children = node("div", "lib-children");
        const label = node("span", "lib-title", folder.title);
        label.title = folder.title;
        function expand(open) {
            toggle.setAttribute("aria-expanded", open);
            const symbol = icon(open ? "open" : "folder");
            symbol.style.color = palette[folder.color] || palette.Slate;
            toggle.replaceChildren(icon("chevron"), symbol, label, node("span", "lib-count", items.length));
            children.hidden = !open;
            if (open && !children.childElementCount) {
                for (const template of items) children.append(typingRow(template));
                if (!items.length) children.append(node("div", "lib-empty", "Empty folder"));
            }
        }
        toggle.onclick = () => {
            const open = children.hidden;
            expand(open);
            if (!searching) {
                folder.open = open;
                saveAll();
            }
        };
        expand(searching || folder.open);
        row.append(toggle, button("Actions for " + folder.title, "more", btn => folderActions(btn, folder), true));
        section.append(row, children);
        if (!order && !searching) draggable(row, "folder", folder, folder.title);
        dropTarget(row, "folder", folder, () => expand(true));
        dropTarget(children, "contents", folder);
        return section;
    }

    function draw() {
        closePop();
        const top = list.scrollTop;
        list.replaceChildren();
        const term = search.value.toLowerCase().trim();
        const matches = t => !term || [titleOf(t), getTemplatePreview(t)].some(s => s.toLowerCase().includes(term));
        menu.querySelector("h2").textContent = showTrash ? "Trash" : "Saved Typings";
        create.hidden = showTrash;
        sort.hidden = showTrash;
        sort.title = "Sort by " + sorts[order];
        sort.classList.toggle("is-sorted", order !== 0);
        footer.replaceChildren(icon(showTrash ? "back" : "trash"),
            node("span", "", showTrash ? "Back to Saved Typings" : "Trash"));
        if (showTrash) {
            list.append(node("p", "lib-hint", "Items are permanently deleted after 30 days."));
            for (const entry of trash.slice().reverse()) {
                if (matches(entry.template)) list.append(typingRow(entry.template, entry));
            }
        } else {
            footer.append(node("span", "lib-count", trash.length));
            const groups = new Map(folders.map(f => [f.id, []]));
            for (const t of templates) {
                if (matches(t)) groups.get(t.folderId)?.push(t);
            }
            const compare = [
                null,
                (a,b) => (b.editedAt || 0) - (a.editedAt || 0),
                (a,b) => titleOf(a).localeCompare(titleOf(b), undefined, {numeric:true, sensitivity:"base"}),
                (a,b) => progress(b) - progress(a)
            ][order];
            for (const folder of folders) {
                const items = groups.get(folder.id);
                if (term && !items.length) continue;
                if (compare) items.sort(compare);
                list.append(folderGroup(folder, items, Boolean(term)));
            }
        }
        if (!list.querySelector(".lib-row")) {
            list.append(node("div", "lib-empty", term ? "No matching typings" : "Trash is empty"));
        }
        list.scrollTop = top;
    }

    function clearHover() {
        clearTimeout(hoverTimer);
        hoverRow?.removeAttribute("data-drop");
        hoverRow = null;
    }

    function endDrag() {
        clearHover();
        cancelAnimationFrame(drag?.scrollFrame);
        drag?.source.classList.remove("is-dragging");
        drag?.ghost.remove();
        drag = null;
    }

    function draggable(row, kind, item, title) {
        row.draggable = true;
        function begin() {
            closePop();
            const ghost = node("div", "lib-ghost", title);
            menu.append(ghost);
            drag = {kind, item, source: row, ghost};
            row.classList.add("is-dragging");
        }
        row.ondragstart = event => {
            if (drag) return event.preventDefault();
            begin();
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("application/x-op-library", kind);
            event.dataTransfer.setDragImage(drag.ghost, 12, 12);
        };
        row.ondragend = endDrag;

        // Only the grab handle claims touch movement. The row still scrolls.
        const grip = node("span", "lib-grip");
        grip.append(icon("grip"));
        grip.title = "Drag " + title;
        row.prepend(grip);
        grip.onpointerdown = event => {
            if (event.button !== 0 || drag) return;
            event.preventDefault();
            begin();
            drag.pointer = event.pointerId;
            grip.setPointerCapture(event.pointerId);
            drag.ghost.classList.add("touch-preview");
            trackTouch(event);
        };
        grip.onpointermove = trackTouch;
        grip.onpointerup = event => {
            if (drag?.pointer !== event.pointerId) return;
            const target = touchTarget(event);
            if (target) target.drop(event);
            else endDrag();
        };
        grip.onlostpointercapture = grip.onpointercancel = event => {
            if (drag?.pointer === event.pointerId) endDrag();
        };
    }

    function touchTarget(event) {
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        return targets.get(hit?.closest(".lib-row,.lib-children,[data-command=trash]"));
    }

    function trackTouch(event) {
        if (drag?.pointer !== event.pointerId) return;
        cancelAnimationFrame(drag.scrollFrame);
        drag.ghost.style.left = Math.max(0, Math.min(innerWidth - drag.ghost.offsetWidth, event.clientX + 8)) + "px";
        drag.ghost.style.top = Math.max(0, event.clientY - 38) + "px";
        const target = touchTarget(event);
        if (target) target.over(event);
        else clearHover();
        const bounds = list.getBoundingClientRect();
        const y = event.clientY;
        if (y < bounds.top || y > bounds.bottom) return;
        const step = y < bounds.top + 25 ? -5 : y > bounds.bottom - 25 ? 5 : 0;
        if (step) {
            const before = list.scrollTop;
            list.scrollTop += step;
            if (list.scrollTop !== before) drag.scrollFrame = requestAnimationFrame(() => trackTouch(event));
        }
    }

    function dropTarget(row, kind, item, expand) {
        function mode(event) {
            if (!drag || row === drag.source) return "";
            const manual = !order && !search.value.trim();
            if (drag.kind === "folder") {
                if (!manual || kind !== "folder") return "";
            } else {
                if (kind === "trash") return showTrash ? "" : "inside";
                if (kind !== "typing") return item.id !== drag.item.folderId ? "inside" : "";
                if (!manual) return item.folderId !== drag.item.folderId ? "inside" : "";
            }
            const rect = row.getBoundingClientRect();
            return event.clientY < rect.top + rect.height / 2 ? "before" : "after";
        }
        row.ondragover = event => {
            event.stopPropagation();
            const target = mode(event);
            if (!target) return clearHover();
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
            if (hoverRow !== row) {
                clearHover();
                hoverRow = row;
                if (expand && drag.kind === "typing") hoverTimer = setTimeout(expand, 550);
            }
            row.dataset.drop = target;
        };
        row.ondragleave = event => {
            if (row === hoverRow && !row.contains(event.relatedTarget)) clearHover();
        };
        row.ondrop = event => {
            event.preventDefault();
            event.stopPropagation();
            const target = mode(event);
            const moved = drag;
            endDrag();
            if (!target) return;
            if (kind === "trash") return sendToTrash(footer, moved.item);
            if (moved.kind === "folder") {
                reorderLibraryItem(folders, moved.item.id, item.id, target === "after");
            } else {
                const destination = kind === "typing" ? item.folderId : item.id;
                moveTemplateToFolder(moved.item.id, destination, target === "inside" ? null : item.id, target === "after");
            }
            commit();
        };
        targets.set(row, {over: row.ondragover, drop: row.ondrop});
    }

    create.append(icon("new"));
    create.title = "New folder";
    create.onclick = () => askName(create, "New folder", "", name => {
        createFolder(name);
        search.value = "";
        commit();
        list.scrollTop = list.scrollHeight;
    });
    search.parentElement.prepend(icon("search"));
    search.form.onsubmit = event => event.preventDefault();
    search.oninput = () => {
        list.scrollTop = 0;
        draw();
    };
    sort.append(icon("sort"));
    sort.onclick = () => popup(sort, ...sorts.map((label, index) => {
        const option = button(label, null, () => {
            order = index;
            draw();
            sort.focus();
        });
        if (index === order) option.append(icon("check"));
        return option;
    }));
    footer.onclick = () => {
        showTrash = !showTrash;
        search.value = "";
        list.scrollTop = 0;
        draw();
    };
    dropTarget(footer, "trash");
    menu.addEventListener("click", event => {
        event.stopPropagation();
        if (anchor && !event.composedPath().includes(pop) && !event.composedPath().includes(anchor)) closePop();
    });
    menu.addEventListener("keydown", event => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (anchor) {
            anchor.focus();
            closePop();
        } else {
            showProjectsMenu = false;
            renderProjectsMenu();
            (trigger.offsetWidth ? trigger : compactTrigger).focus();
        }
    });
    function reposition() {
        if (showProjectsMenu) {
            position();
            if (anchor) positionPopup();
        }
    }
    window.addEventListener("resize", reposition);
    window.visualViewport?.addEventListener("resize", reposition);
    return {
        render() {
            const open = showProjectsMenu && !workspaceLoading && !viewMode && !readOnlyMode;
            const opening = !menu.classList.contains("open");
            menu.classList.toggle("open", open);
            trigger.setAttribute("aria-expanded", open);
            compactTrigger.setAttribute("aria-expanded", open);
            if (!open) {
                endDrag();
                closePop();
                list.replaceChildren();
                return;
            }
            if (workspace !== activeWorkspaceKey) {
                workspace = activeWorkspaceKey;
                order = 0;
            }
            if (opening) {
                pruneTrash();
                search.value = "";
                list.scrollTop = 0;
            }
            position();
            draw();
        }
    };
})();
