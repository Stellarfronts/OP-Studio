const checklistOrder = ["od", "diDe", "oiOe", "ns", "ft", "cb", "sp", "fDeMDe", "fSmS", "numOneFour", "numTwoThree"];

function previewRows(coins) {
    const rank = coin => {
        if (coin.id === "stateDefinitions") return Infinity;
        const index = checklistOrder.indexOf(coin.id);
        return index < 0 ? checklistOrder.length : index;
    };
    // Keep legacy animal definitions in the copy payload, as the editor does.
    return coins.filter(coin => coin?.id !== "special" && Array.isArray(coin?.options) && coin.options.some(Boolean))
        .sort((a, b) => rank(a) - rank(b));
}

function definitionCoinCount(coins) {
    const count = previewRows(coins).filter(coin => coin.id !== "stateDefinitions").length;
    return count + (count === 1 ? " coin" : " coins");
}

function showDefinitionPreview(set) {
    const coins = Array.isArray(set.coins) ? set.coins : [];
    const modal = document.createElement("dialog");
    modal.className = "definition-preview-modal";
    modal.setAttribute("aria-labelledby", "preview-title");
    modal.innerHTML = `
        <header class="typing-access-header">
            <div><h2 id="preview-title"></h2><small></small></div>
            <button class="close-definitions-btn" type="button" aria-label="Close definitions">×</button>
        </header>
        <div class="definition-preview-coins" tabindex="0"></div>
        <footer class="typing-access-actions">
            <button class="copy-definitions-btn" type="button">Copy Definitions</button>
        </footer>`;
    modal.querySelector("h2").textContent = set.title || "Untitled Definitions";
    modal.querySelector("small").textContent = set.username ? "by " + set.username : "";
    const list = modal.querySelector(".definition-preview-coins");
    const copy = modal.querySelector(".copy-definitions-btn");
    const numberedLabels = { "#1": "Int", "#2": "Gen", "#3": "Spec", "#4": "Ext" };
    const rows = previewRows(coins);
    const disclosures = [];
    for (const coin of rows) {
        const states = coin.id === "stateDefinitions";
        const row = document.createElement("dl");
        row.className = states ? "state-definition-row" : "coin-option-row";
        const labels = [];
        for (const option of coin.options.filter(Boolean)) {
            const item = document.createElement("div");
            item.className = states ? "state-definition-card" : "option-card";
            const label = document.createElement("dt");
            const text = document.createElement("dd");
            label.textContent = numberedLabels[option.value] || option.label || option.value;
            if (states) label.className = "state-definition-label";
            labels.push(label.textContent);
            text.textContent = option.definition || "Not defined";
            item.append(label, text);
            row.append(item);
        }
        list.append(row);
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "preview-toggle";
        toggle.hidden = true;
        const setOpen = open => {
            row.classList.toggle("definitions-open", open);
            toggle.setAttribute("aria-expanded", String(open));
            toggle.textContent = open ? "Show less" : "Show more";
            toggle.setAttribute("aria-label", toggle.textContent + " · " + labels.join(" / "));
        };
        setOpen(false);
        toggle.onclick = () => setOpen(!row.classList.contains("definitions-open"));
        list.append(toggle);
        disclosures.push(() => {
            const lines = Number(getComputedStyle(row).getPropertyValue("--definition-lines")) || 4;
            const long = [...row.querySelectorAll("dd")].some(text =>
                text.scrollHeight > lines * parseFloat(getComputedStyle(text).lineHeight) + 1);
            toggle.hidden = !long;
            if (!long) setOpen(false);
        });
    }
    if (!list.querySelector("dt")) {
        list.textContent = "This set contains no definitions.";
        copy.disabled = true;
    } else if (!rows.some(coin => coin.id === "stateDefinitions")) {
        const notice = document.createElement("p");
        notice.textContent = "This set has no Savior or Demon states. Copying keeps your existing states.";
        list.append(notice);
    }
    copy.onclick = () => {
        try {
            sessionStorage.setItem("opsPendingCopiedDefinitions", JSON.stringify(coins));
        } catch {
            copy.textContent = "Copy failed. Check browser storage and retry.";
            return;
        }
        window.location.href = "index.html?definitionsCopied=1";
    };
    modal.querySelector(".close-definitions-btn").onclick = () => modal.close();
    const observer = new ResizeObserver(() => disclosures.forEach(update => update()));
    modal.addEventListener("close", () => {
        observer.disconnect();
        modal.remove();
    }, {once: true});
    modal.addEventListener("click", event => {
        if (event.target !== modal) return;
        const rect = modal.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
    });
    document.body.append(modal);
    modal.showModal();
    disclosures.forEach(update => update());
    observer.observe(list);
}
