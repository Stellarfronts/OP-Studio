function definitionCoinCount(coins) {
    const count = coins.filter(coin => coin?.id !== "stateDefinitions").length;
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
    for (const coin of coins) {
        if (!Array.isArray(coin?.options)) continue;
        const row = document.createElement("dl");
        for (const option of coin.options) {
            const item = document.createElement("div");
            const label = document.createElement("dt");
            const text = document.createElement("dd");
            label.textContent = numberedLabels[option.value] || option.label || option.value;
            text.textContent = option.definition || "Not defined";
            item.append(label, text);
            row.append(item);
        }
        list.append(row);
    }
    if (!list.querySelector("dt")) {
        list.textContent = "This set contains no definitions.";
        copy.disabled = true;
    } else if (!coins.some(coin => coin.id === "stateDefinitions")) {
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
    modal.addEventListener("close", () => modal.remove(), {once: true});
    modal.addEventListener("click", event => {
        if (event.target !== modal) return;
        const rect = modal.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
    });
    document.body.append(modal);
    modal.showModal();
}
