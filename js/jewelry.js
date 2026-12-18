// All coordinates are decorative. Layout and hit testing belong to the original controls.
(() => {
    function start() {
        const root = document.documentElement;
        const header = document.querySelector(".app-header");
        const studio = document.body.classList.contains("studio");
        const wide = matchMedia("(min-width: 1201px)");
        const get = studioThemes.get;
        const metal = "url(#op-alloy)";
        const pieces = [];
        const svg = (host, box, art, style, phase = 0) => {
            const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            el.setAttribute("viewBox", box);
            el.setAttribute("class", "op-jewel");
            el.setAttribute("aria-hidden", "true");
            el.setAttribute("focusable", "false");
            Object.assign(el.style, style);
            el.style.setProperty("--phase", phase + "s");
            el.innerHTML = art;
            host.append(el);
            pieces.push(el);
            return el;
        };
        const library = `<defs>
            <linearGradient id="op-alloy" x2=".85" y2=".55">
                <stop stop-color="var(--patina)"/><stop offset=".18" stop-color="var(--glint)"/>
                <stop offset=".35" stop-color="var(--alloy)"/><stop offset=".55" stop-color="var(--patina)"/>
                <stop offset=".73" stop-color="white"/><stop offset="1" stop-color="var(--alloy)"/>
            </linearGradient>
            <linearGradient id="op-stone" x2=".34" y2="1">
                <stop stop-color="var(--flash)"/><stop offset=".32" stop-color="var(--cut)"/>
                <stop offset=".67" stop-color="var(--depth)"/><stop offset="1" stop-color="var(--cut)"/>
            </linearGradient>
            <g id="op-gem">
                <path d="M0 -12 8 0 0 12 -8 0Z" fill="url(#op-stone)" stroke="${metal}" stroke-width="2.5"/>
                <path d="M-7 0 0-10 -3 0 0 10Z" fill="var(--flash)" opacity=".72"/>
                <path d="M0-10 7 0 3 0ZM0 10 3 0-3 0Z" fill="var(--depth)" opacity=".76"/>
                <path d="M0 10 7 0 3 0Z" fill="var(--cut)"/>
                <path d="M-6-1-1-8-3-2Z" fill="white"/>
                <path d="M1 8 5 2" stroke="var(--flash)" stroke-width=".85"/>
            </g>
            <path id="op-star" d="M0-17 3-4 12 0 3 4 0 17-3 4-12 0-3-4Z" fill="${metal}" stroke="var(--glint)" stroke-width=".65"/>
        </defs>`;
        const radial = (count, path) => Array.from({length:count}, (_,i) =>
            `<path transform="rotate(${i * 360 / count})" d="${path}"/>`).join("");
        const ribbon = `<g transform="translate(88 14)">
            <path d="M-1 2L-19 30-10 26-7 32 1 5 9 30 12 25 21 28 3 1" fill="#381613" stroke="#9d6346"/>
            <path d="M0 1Q-36-22-30 4Q-31 16 0 5Q30 16 30 4Q36-22 0 1Z" fill="#301516" stroke="#bd825d"/>
            <path d="M-27-4Q-19-6-4 3L-26 0M27-4Q19-6 4 3L26 0" fill="#996052"/>
            <rect x="-5" y="-3" width="10" height="11" rx="3" fill="#49201c" stroke="${metal}"/>
        </g>`;
        const designs = {
            key: `<g transform="rotate(12 0 -17)" stroke="${metal}" fill="none" stroke-width="2.6" stroke-linejoin="round">
                <path d="M0-1C-13-2-13-14-5-12C-6-20 6-20 5-12C13-14 13-2 0-1Z"/>
                <path d="M0-1V18M-3 2H3M-3 5H3M0 12H7V17H4" stroke-width="3.2"/>
                <use href="#op-gem" transform="translate(0 -9) scale(.42)" stroke="none"/>
                <path stroke="var(--glint)" stroke-width=".75" d="M-.7 5V17"/>
            </g>`,
            pendant: `<path d="M0-17 11 0 0 17-11 0Z" fill="none" stroke="${metal}" stroke-width="1.7"/><use href="#op-gem"/>`,
            cross: `<path fill="${metal}" stroke="var(--patina)" stroke-width=".7" d="M0-17 5-13 3-6 9-8 13-3 9 2 3 0 5 12 0 19-5 12-3 0-9 2-13-3-9-8-3-6-5-13Z"/>
                <path d="M0-14V15M-10-3H10" stroke="var(--glint)" stroke-width="1.5"/>
                <use href="#op-gem" transform="translate(0 -3) scale(.53)"/>`,
            star: '<use href="#op-star"/><use href="#op-gem" transform="scale(.42)"/>',
            filigree: `<g fill="none" stroke="${metal}" stroke-width="1.6">
                ${radial(4,"M0 0C-16-5-5-13 0-17C5-13 16-5 0 0M0-6Q-6-9 0-13Q6-9 0-6")}</g>
                <use href="#op-gem" transform="scale(.67)"/>`,
            web: `<g fill="none" stroke="${metal}" stroke-width="1.15">
                ${radial(8,"M0 0V-17Q4-12 12-12M0-11Q3-8 7.78-7.78M0-6Q2-4 4.24-4.24")}</g>
                <use href="#op-gem" transform="scale(.42)"/>`
        };
        // Alternate face-on and edge-on links, oriented to the local chain tangent.
        function chain(points) {
            return points.map(([x,y,angle],i) =>
                `<ellipse transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})" rx="2.85" ry="${i % 2 ? .8 : 1.65}" fill="none" stroke="${metal}" stroke-width="1.25"/>`).join("");
        }
        function drop(x,y,length,design,scale) {
            const links = Array.from({length},(_,i)=>[0,i*4,90]);
            return `<g transform="translate(${x} ${y})"><g class="jewel-swing">${chain(links)}
                <g transform="translate(0 ${length*4}) scale(${scale})">
                    <circle r="2.6" fill="none" stroke="${metal}" stroke-width="1.5"/>
                    <g transform="translate(0 19)">${designs[design]}</g>
                </g></g></g>`;
        }
        function swag(sag) {
            return chain(Array.from({length:45},(_,i)=>{
                const t = (i-22)/22;
                return [88+t*88, sag*(Math.cosh(1)-Math.cosh(t))/(Math.cosh(1)-1),
                    Math.atan(-sag*Math.sinh(t)/(88*(Math.cosh(1)-1)))*180/Math.PI];
            }));
        }
        let last = "";
        function draw() {
            const level = get("jewelLevel");
            const n = ["off","delicate","standard","ornate"].indexOf(level);
            const active = n > 0 && wide.matches;
            if (!active && !pieces.length) return;
            const enabled = field => get(field) === "true";
            const design = get("jewelDesign");
            const box = selector => document.querySelector(selector)?.getBoundingClientRect();
            const brand = box(".app-brand");
            const label = box("#viewModeLabel");
            const title = label?.width ? label : box("#templateTitle") || box(".page-title") || box(".header-main");
            const panel = box("#typingPanel"), media = box("#mediaPanel"), notes = box("#notesPanel");
            const key = [active,n,design,...["jewelNav","jewelSides","jewelPanels"].map(enabled),
                header?.offsetHeight,brand?.right,title?.left,panel?.left,panel?.right,panel?.top,media?.right,notes?.left,innerWidth].join("/");
            if (key === last) return;
            last = key;
            pieces.splice(0).forEach(el=>el.remove());
            if (!active) { last = ""; return; }
            svg(document.body,"0 0 1 1",library,{}).classList.add("jewel-library");
            if (enabled("jewelNav") && header && brand && title && header.offsetHeight >= 54) {
                const start = brand.right + 56;
                const width = Math.min(title.left-start-14,[0,102,142,176][n]);
                if (width >= 84) {
                    const art = swag(18) + (n>1 ? swag(10) : "") + (design==="key" ? ribbon : "") + drop(88,18,1,design,.91)
                        + (n>2 ? drop(44,14,1,"star",.43)+drop(132,14,1,"star",.43) : "");
                    svg(header,"0 0 176 60",art,{left:start+(title.left-start-width)/2+"px",top:"0",width:width+"px"});
                }
            }
            if (!studio || !panel || !media || !notes) return;
            function strand(x,y,width,length,phase) {
                if (width < 6) return;
                svg(document.body,"-19 0 38 "+(length*4+42),drop(0,0,length,design,1),
                    {left:x-width/2+"px",top:y+"px",width:width+"px"},phase);
            }
            if (enabled("jewelSides")) {
                const width = Math.min(6+n*3,media.left-2,innerWidth-notes.right-2);
                strand(media.left/2,0,width,68,-3);
                strand((innerWidth+notes.right)/2,0,width,57,-8);
            }
            if (enabled("jewelPanels")) {
                for (const [a,b] of [[media.right,panel.left],[panel.right,notes.left]]) {
                    strand((a+b)/2,panel.top,Math.min(6+n*2,b-a+3),42,-5);
                }
            }
        }
        studioThemes.subscribe(()=>{
            for (const key of ["jewelLevel","jewelMetal","jewelStone","jewelMotion"]) root.dataset[key]=get(key);
            root.style.setProperty("--corner-charm",get("jewelLevel") !== "off" && get("jewelPortraits")==="true" ? '""' : "none");
            root.style.setProperty("--charm-size",({delicate:4,standard:6,ornate:8}[get("jewelLevel")] || 0)+"px");
            draw();
        });
        const observer = new ResizeObserver(draw);
        document.querySelectorAll(".app-header,.app-brand,.header-main,#viewModeLabel,#templateTitle,.page-title,#typingPanel,#notesPanel,#mediaPanel").forEach(el=>observer.observe(el));
        window.addEventListener("resize",draw);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start);
    else start();
})();
