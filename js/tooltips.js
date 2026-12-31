// One shared label for static controls and controls added after page load.
(() => {
    const tip = document.createElement("div");
    tip.id = "studioTooltip";
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    if (tip.showPopover) tip.popover = "manual";
    document.body.append(tip);

    let owner, timer;
    const selector = "[title]:not(iframe):not([title='']), [data-studio-tip]";
    function hide() {
        clearTimeout(timer);
        if (tip.hidePopover && tip.matches(":popover-open")) tip.hidePopover();
        tip.hidden = true;
    }
    function release() {
        hide();
        if (!owner) return;
        observer.disconnect();
        if (owner.getAttribute("aria-describedby") === tip.id) owner.removeAttribute("aria-describedby");
        if (!owner.hasAttribute("title")) owner.setAttribute("title", owner.dataset.studioTip);
        delete owner.dataset.studioTip;
        owner = null;
    }
    function show() {
        if (!owner?.isConnected || !owner.getClientRects().length) return release();
        tip.textContent = owner.dataset.studioTip;
        tip.hidden = false;
        if (tip.showPopover && !tip.matches(":popover-open")) tip.showPopover();
        const rect = owner.getBoundingClientRect();
        const width = tip.offsetWidth, height = tip.offsetHeight;
        const x = rect.left + (rect.width - width) / 2;
        const y = rect.bottom + height + 16 <= innerHeight ? rect.bottom + 8 : rect.top - height - 8;
        tip.style.left = Math.max(8, Math.min(x, innerWidth - width - 8)) + "px";
        tip.style.top = Math.max(8, y) + "px";
    }
    const observer = new MutationObserver(() => {
        if (!owner?.isConnected) return release();
        if (!owner.hasAttribute("title")) return;
        owner.dataset.studioTip = owner.getAttribute("title");
        tip.textContent = owner.dataset.studioTip;
        if (!owner.hasAttribute("aria-describedby") && owner.getAttribute("aria-label") !== tip.textContent) {
            owner.setAttribute("aria-describedby",tip.id);
        }
        owner.removeAttribute("title");
        if (!owner.dataset.studioTip) hide();
        else if (!tip.hidden) show();
    });
    function enter(event) {
        if (event.pointerType === "touch" || event.buttons) return;
        if (event.type === "focusin" && !event.target.matches(":focus-visible")) return;
        const target = event.target.closest(selector);
        if (!target || owner === target) return;
        release();
        owner = target;
        owner.dataset.studioTip = owner.getAttribute("title");
        owner.removeAttribute("title");
        observer.observe(owner, {attributes:true, attributeFilter:["title"]});
        observer.observe(document.body, {childList:true, subtree:true});
        timer = setTimeout(show, event.type === "focusin" ? 100 : 360);
    }
    document.addEventListener("pointerover", enter, true);
    document.addEventListener("focusin", enter, true);
    document.addEventListener("pointerout", event => {
        if (owner?.contains(event.target) && !owner.contains(event.relatedTarget)) release();
    }, true);
    document.addEventListener("focusout", event => {
        if (owner === event.target && !owner.matches(":hover")) release();
    }, true);
    document.addEventListener("pointerdown", hide, true);
    document.addEventListener("keydown", event => { if (event.key === "Escape") hide(); });
    document.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    window.addEventListener("blur", release);
})();
