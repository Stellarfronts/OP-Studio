// Standalone SVG documents. Use image() for DOM placement to isolate local paint IDs.
const personalityEmblems = (() => {
    const styles = ["pennant", "insignia", "ancient"];
    const letters = {
        N:"M-12 17V-17H-10L12 17V-17",
        S:"M12-13L8-17H-8L-12-13V-5L-8-1H8L12 3V13L8 17H-8L-12 13",
        F:"M-11 17V-17H12V-13M-11-1H6",
        T:"M-13-12V-17H13V-12M0-17V17"
    };
    const runes = {
        N:"M-11 16V-6L0-17 11-6V16M0 9V-6",
        S:"M10-16H-5L-11-10V0H11V10L5 16H-10",
        F:"M-8 17V-8L1-17H12M-8 4L4-8H12",
        T:"M-12-16V-10L0 2 12-10V-16M0 2V17"
    };
    const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join("");
    const group = (t,art) => `<g transform="${t}">${art}</g>`;
    const at = (x,y,art) => group(`translate(${x} ${y})`,art);
    const path = (d,fill,stroke="none",width=1,extra="") =>
        `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
    const line = (d,c,w,extra) => path(d,"none",c,w,extra);
    const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    const star = "M0-9 2-3 9-3 4 1 6 8 0 4-6 8-4 1-9-3-2-3Z";
    const diamond = "M0-8 6 0 0 8-6 0Z";
    const shield = "M-77-73Q-38-68 0-84Q38-68 77-73V2Q77 63 0 91Q-77 63-77 2Z";
    const flag = "M-74-84 214 0-74 84Z";
    const core = "M-38-87H38L89-36V36L38 87H-38L-89 36V-36Z";
    function svg(selections, style) {
        if (!styles.includes(style)) throw new RangeError("Unknown emblem style");
        const s = personalityResult.resolved(selections || {});
        const tech = style === "ancient", pennant = style === "pennant";
        const field = tech ? core : pennant ? flag : shield;
        const ink = tech ? "#061b28" : "#16293b";
        const edge = tech ? "#5ae8e0" : "#dcaf61";
        const light = tech ? "#c2fff5" : "#fff1cf";
        const metal = "url(#rim)";
        const base = tech ? "#10364a" : pennant ? "#772437" : "#0c4637";
        const artwork = [];
        const put = art => artwork.push(art);
        const motif = tech ? diamond : star;
        const defs = `<defs>
          <linearGradient id="rim" x2=".24" y2="1"><stop stop-color="${light}"/><stop offset=".32" stop-color="${edge}"/><stop offset=".54" stop-color="${light}"/><stop offset="1" stop-color="${edge}"/></linearGradient>
          <pattern id="weave" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0L3 3M-1 2L1 4" stroke="#fff" opacity=".16" stroke-width=".7"/><path d="M0 3L3 0" stroke="#000" opacity=".16" stroke-width=".7"/></pattern>
          <clipPath id="field">${path(field,"black")}</clipPath>
          <filter id="light" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.3"/></filter>
        </defs>`;
        if (pennant) {
            put(path("M-73-75-99-80-94-69-99-61-73-58M-73 75-99 80-94 69-99 61-73 58",ink,edge,1.5));
        } else if (!tech) {
            const branch = line("M-15 88Q-124 77-99-41",edge,2) +
                repeat(10,i=>group(`rotate(${i*9-69} 0 -7) translate(-102 -7)`,
                    path("M0 0Q-16-3-18-20Q-4-15 0 0M2-2Q1-15 12-23Q13-9 2-2",metal)));
            put(group("translate(0 9) scale(1.04 .88)",branch+group("scale(-1 1)",branch)));
        } else {
            put(repeat(4,i=>group(`rotate(${i*90})`,line("M-96-24V24M-90-40-68-62M-90 40-68 62","#438692",2))));
        }
        put(path(field,base,ink,7));
        if (s.fSmS === "fS" || s.fSmS === "mS") {
            const bands = repeat(9,i=>line(`M${i*49-190} -110v220`,tech?"#246378":ink,tech?3:16));
            put(`<g clip-path="url(#field)">${group("rotate("+(s.fSmS==="fS"?32:-32)+")",bands)}</g>`);
        }
        if (!tech) put(path(field,"url(#weave)"));
        put(line(field,metal,2.5));
        if (s.fDeMDe === "fDe" || s.fDeMDe === "mDe") {
            put(group(pennant?"translate(-2 0) scale(.91)":"scale(.91)",
                line(field,light,s.fDeMDe==="fDe"?2:4,s.fDeMDe==="fDe"?'stroke-dasharray="4 3"':"")));
        }
        if (pennant) {
            put(path("M-73-82-59-78V78L-73 82Z",light));
            put(line("M-67-79V79",base,2,'stroke-dasharray="3 2"'));
            put(path("M96-27 110-23 140 21 126 25Z",edge));
            put(path("M120-20 124-19 148 18 144 18Z",light));
        }
        if (tech) {
            put(repeat(4,i=>group(`rotate(${i*90})`,
                line("M46 43L54 35V26L64 16M34 51H42L53 40M62 23V31L58 35","#52adba",1.4)+
                dot(46,43,2,light)+dot(62,23,1.8,edge))));
            put(repeat(2,i=>group(`scale(${i?-1:1} 1)`,line("M-145-15H-117L-102 0H-82M-137 15H-123L-108 0M-118-39L-95-16V-8M-118 39L-95 16V8",edge,1.6)+dot(-145,-15,3,light)+dot(-137,15,3,edge)+dot(-118,-39,2,edge)+dot(-118,39,2,edge))));
        }
        // Keep the inset and each peripheral mark in separate regions.
        const center = pennant ? 7 : 0;
        let inside = "";
        if (s.od === "O" || s.od === "D") {
            const outline = s.od==="O" ? "M-21-43H21L43-21V21L21 43H-21L-43 21V-21Z" :
                "M-42-43H17L43-17V17L17 43H-42Z";
            inside += path(outline,ink,metal,3)+group("scale(.9)",line(outline,edge,1));
        }
        for (const [value,x,y] of [[s.ns,-13,-5],[s.ft,13,5]]) {
            const d = (tech?runes:letters)[value];
            if (typeof d !== "string") continue;
            inside += at(x,y,line(d,ink,tech?9:13)+line(d,tech?edge:base,tech?5:10)+
                line(d,light,tech?1.7:6.5, 'stroke-linecap="square"')+
                (tech?dot(0,0,2,light):line(d,edge,.8,'stroke-dasharray="1 2"')));
        }
        put(at(center,0,inside));
        function chevron(value, inward, outward, side) {
            if (value!==inward && value!==outward) return;
            const x = pennant ? (side<0?-51:62) : side*(tech?67:59);
            put(at(x,0,group(`scale(${side*(value===inward?-1:1)} 1)`,
                line("M-3-12 4 0-3 12",light,3.6))));
        }
        chevron(s.oiOe,"Oi","Oe",-1);
        chevron(s.diDe,"Di","De",1);
        function rank(value,a,b,y) {
            if (value!==a && value!==b) return;
            const n=value===a?1:2;
            put(at(pennant?-21:0,y,repeat(n,i=>at(i*18-(n-1)*9,0,group("scale(.84)",path(motif,metal))))));
        }
        rank(s.cb,"C","B",pennant?-51:-55);
        rank(s.sp,"S","P",pennant?51:53);
        const last=["(C)","(S)","(P)","(B)"].indexOf(s.special);
        if (last>=0) {
            put(at(pennant?85:0,pennant?0:67,repeat(4,i=>at((i-1.5)*9,0,
                i===last?path("M0-5 4 0 0 5-4 0Z",light):dot(0,0,1.9,edge)))));
        }
        function seal(value,a,b,x,y) {
            if (value!==a && value!==b) return;
            put(at(x,y,value===a?dot(0,0,6,edge)+dot(0,0,3,ink):path(diamond,light)));
        }
        seal(s.numOneFour,"#1","#4",pennant?-46:-37,pennant?-59:-50);
        seal(s.numTwoThree,"#2","#3",pennant?-46:37,pennant?59:-50);
        const drawing=artwork.join("");
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 336 212" width="336" height="212">${defs}
            <g transform="translate(${pennant?110:168} 106)" stroke-linejoin="round">
            ${tech?'<g opacity=".58" filter="url(#light)">'+drawing+'</g>':""}${drawing}</g></svg>`;
    }
    function image(selections,style) {
        const img = new Image();
        img.alt = style + " emblem for " + personalityResult.text(selections,"standard");
        img.src = "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg(selections,style));
        return img;
    }
    return {styles,svg,image};
})();
