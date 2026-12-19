// Device-local appearance only. No image bytes enter the typing or account stores.
(() => {
    const byId = id => document.getElementById(id);
    const options = byId("backgroundOptions");
    const storageKey = "ops.backgrounds.v1.";
    const asset = name => 'url("' + new URL("assets/"+name,document.baseURI).href + '")';
    const haze = (at,color) => "radial-gradient(ellipse at "+at+","+color+",transparent 63%)";
    const art = (...layers) => layers.join(",");
    const satin = "linear-gradient(125deg,#070f21 5%,#253854 21%,#0a142e 32%,#060d23 52%,#314360 71%,#101d37 78%,#050c1b)";
    // Seeded lights stay in the same place across redraws and reloads.
    function lights(stars) {
        let seed = 1959;
        const rand = () => (seed = seed*16807%2147483647)/2147483647;
        return Array.from({length:stars?108:42},(_,i)=>{
            const size = stars ? 1+rand()*1.7 : 12+rand()*34;
            const color = stars ? "#edfcff" : ["#ff405dcc","#42dfffee","#ffe984ee","#ae84ffee","#45ffbcdd"][i%5];
            const point=rand()*100+"% "+rand()*100+"%";
            if (stars && i%6===0) {
                return "radial-gradient(circle 14px at "+point+",white 9%,#c6f5ff 14%,#80cdff66 25%,transparent 100%)";
            }
            return "radial-gradient(circle "+size+"px at "+point+","+color+" 0%, "+color+" 50%,transparent 100%)";
        }).join(",");
    }
    const presets = {
        theme:["Theme default"],
        ink:["Ink landscape","#f6efdc",asset("ink-landscape.svg")],
        ivory:["Warm ivory","#f7efdd",art(haze("20% 5%","#fffef7"),"linear-gradient(135deg,#fff7e7,#eadbc0)")],
        prism:["Ivory prism","#fff7e9",art(haze("13% 12%","#adeaddaa"),haze("88% 14%","#e0caffad"),haze("70% 92%","#ffbb9e99"),"linear-gradient(128deg,#fff5dc,#fffdf3 60%,#f2e9cb)")],
        forest:["Deep forest green","#0b362a",art(haze("18% 8%","#296549"),"linear-gradient(115deg,#123d30,#06231f)"),true],
        pine:["Evergreen & colored lights","#0c392c",art(lights(false),asset("evergreen.jpg")),true],
        leaves:["Botanical greenery","#214936",asset("botanical.svg"),true],
        pearl:["Pearlescent glare","#e9f2f1",art(haze("85% 0%","#d7fff5"),haze("25% 92%","#ffdfef"),"linear-gradient(145deg,#aac8e4,#fff5fc 35%,#c7bbeb 53%,#fbffff 65%,#96e2de)")],
        satin:["Midnight satin","#0a142b",art(haze("26% 88%","#32496b88"),satin),true],
        stars:["Celestial starlight","#0c101b","none",true],
        charcoal:["Charcoal","#343538","none",true],
        royal:["Royal burgundy","#400f22",art(haze("80% 5%","#8e3042"),"linear-gradient(140deg,#601b31,#310c22 74%,#541429)"),true],
        water:["Aquatic illumination","#06383f",art(haze("26% 0%","#45e3ceaa"),haze("85% 90%","#147aa4"),"linear-gradient(118deg,#0e716f,#052039 70%)"),true],
        original:["White","#fffefc","none"],
        custom:["Uploaded image","#15342e","none",true]
    };
    // Packs and previously saved scenes can still use the other bundled materials.
    const daylight = {
        stars:["Celestial starlight","#f4f2ed","none"]
    };
    const night = {
        ink:["Ink landscape","#202f32",asset("ink-landscape.svg"),true],
        pearl:["Pearlescent glare","#263341",art(haze("85% 0%","#287271"),haze("25% 92%","#864769"),"linear-gradient(145deg,#214973,#28293c 35%,#564883 53%,#293a50 65%,#216563)"),true],
        original:["White","#202124","none",true]
    };
    // A single seeded, transparent deep field shared by both color modes.
    function drawSky(canvas) {
        canvas.width=1920;
        canvas.height=1200;
        const ctx=canvas.getContext("2d");
        let seed=7741;
        const random=()=> (seed=seed*16807%2147483647)/2147483647;
        function glow(radius,color,alpha) {
            const g=ctx.createRadialGradient(0,0,0,0,0,radius);
            g.addColorStop(0,color);
            g.addColorStop(.24,color+"66");
            g.addColorStop(1,color+"00");
            ctx.globalAlpha=alpha;
            ctx.fillStyle=g;
            ctx.fillRect(-radius,-radius,2*radius,2*radius);
        }
        ctx.globalCompositeOperation="lighter";
        for(let i=0;i<5000;i++){
            ctx.save();
            ctx.translate(random()*1920,random()*1200);
            ctx.rotate(random()*Math.PI);
            ctx.scale(1,.24+random()*.76);
            const color=["#ffb779","#a1c9ff","#ffede0","#f48963"][i%4];
            glow(i<550 ? 3+random()*12 : 1+random()*2.6,color,.28+random()*.55);
            ctx.restore();
        }
        for(const [x,y,r,angle] of [[180,830,210,-.6],[1530,285,136,.4],[870,690,235,-.45],[450,210,78,.9],[1750,975,112,2]]){
            ctx.save();
            ctx.translate(x,y);
            ctx.rotate(angle);
            ctx.scale(1,.55);
            glow(r*1.4,"#6857a6",.21);
            for(let i=0;i<1600;i++){
                const t=random(),a=t*5.4+(i%2)*Math.PI+random()*.62;
                ctx.save();
                ctx.translate(r*t*Math.cos(a),r*t*Math.sin(a));
                glow(1+random()*r*.11,i%3?"#8dafff":"#ffa570",.04*(1-t)+.012);
                ctx.restore();
            }
            glow(r*.48,"#ffc382",.52);
            glow(r*.12,"#fff6d7",.84);
            ctx.restore();
        }
        for(let i=0;i<85;i++){
            ctx.save();
            ctx.translate(random()*1920,random()*1200);
            const r=i<12 ? 25+random()*43 : 6+random()*11;
            glow(r*.84,"#83adff",.52);
            glow(r*.23,"#fff8dd",.95);
            for(let n=0;n<6;n++){
                ctx.rotate(Math.PI/3);
                ctx.globalAlpha=.9;
                ctx.fillStyle="#fffbeb";
                ctx.beginPath();
                ctx.moveTo(-r*.026,0);
                ctx.lineTo(0,r);
                ctx.lineTo(r*.026,0);
                ctx.fill();
            }
            ctx.restore();
        }
    }
    const sky = document.createElement("canvas");
    sky.className="deep-field";
    const images = new Map(), layers = new Map();
    let mode;
    const sharedKey=(() => {
        try {
            const slot=localStorage.getItem(storageKey+"sharedSlot");
            if (slot==="dark.page" || slot==="light.page") return slot;
            const key=localStorage.getItem("opsDarkMode")==="true" ? "dark.page" : "light.page";
            localStorage.setItem(storageKey+"sharedSlot",key);
            return key;
        } catch { return "light.page"; }
    })();
    function status(message) { if (options) byId("bgStatus").textContent=message; }
    function layer(host) {
        if (!layers.has(host)) {
            const el=document.createElement("div");
            el.className="ops-scene";
            el.setAttribute("aria-hidden","true");
            el.append(document.createElement("i"));
            host.append(el);
            layers.set(host,el);
        }
        return layers.get(host);
    }
    function paint(host,name) {
        if (!host) return;
        if (name==="theme") {
            layers.get(host)?.remove();
            layers.delete(host);
            host.style.removeProperty("--surface-opacity");
            delete host.dataset.scene;
            host.style.removeProperty("--reading-surface");
            return;
        }
        const darkSurface=mode==="dark" || ["gothic","royal"].includes(document.documentElement.dataset.finish);
        const [,fill,artwork,isDark=false]=(darkSurface ? night[name] : daylight[name]) || presets[name];
        const el=layer(host);
        host.dataset.scene=darkSurface?"dark":"light";
        el.classList.toggle("evergreen",name==="pine");
        el.classList.toggle("ink-landscape",name==="ink");
        if (name==="stars" && !sky.isConnected) {
            if (sky.width!==1920) drawSky(sky);
            el.append(sky);
        }
        if (name!=="stars") sky.remove();
        const image=images.get(sharedKey);
        el.style.setProperty("--ground",fill);
        el.style.setProperty("--art",name==="custom" ? (image?'url("'+image+'")':"none") : artwork);
        const paper=darkSurface?"#343538":"#fffaf0";
        const density=name==="ink" ? (darkSurface?52:36) : name==="custom" ? 72 : name==="pine" ? (darkSurface?39:63)
            : darkSurface!==isDark ? 71 : ["stars","original","charcoal"].includes(name) ? 0 : 20;
        host.style.setProperty("--reading-surface","color-mix(in srgb,"+paper+" "+density+"%, transparent)");
        host.style.setProperty("--surface-opacity",density+"%");
    }
    // Dim the right corner only when the editor reaches the cards.
    const notes=byId("notesArea");
    let cornerFrame;
    function updateCourt() {
        if (!notes || document.documentElement.dataset.pack!=="cards" || cornerFrame) return;
        cornerFrame=requestAnimationFrame(()=>{
            cornerFrame=0;
            const edge=notes.lastElementChild?.getBoundingClientRect().bottom || 0;
            const scene=layers.get(document.body);
            if (!scene) return;
            const height=Math.min(innerWidth*.19,innerHeight*.3,290)*245/300;
            scene.classList.toggle("court-under-notes",edge>scene.clientHeight-height);
        });
    }
    notes?.addEventListener("input",updateCourt);
    notes?.addEventListener("scroll",updateCourt);
    if (notes) new ResizeObserver(updateCourt).observe(notes);
    function render() {
        const name=studioThemes.backdrop("page",mode==="dark");
        paint(document.body,name);
        updateCourt();
        if (!options) return;
        const available=images.has(sharedKey);
        const custom=byId("themePack").querySelector('[value="custom"]');
        if (custom) custom.hidden=!available && name!=="custom";
        byId("bgDelete").hidden=!available;
    }
    // Both modes use the same uploaded image.
    let db;
    function database() {
        if (!db) db=new Promise((resolve,reject)=>{
            const req=indexedDB.open("op-studio-backdrops",1);
            req.onupgradeneeded=()=>req.result.createObjectStore("images");
            req.onsuccess=()=>resolve(req.result);
            req.onerror=()=>reject(req.error);
        });
        return db;
    }
    async function fileStore(key,value) {
        const conn=await database();
        return new Promise((resolve,reject)=>{
            const tx=conn.transaction("images",value===undefined?"readonly":"readwrite");
            const files=tx.objectStore("images");
            const req=value===undefined?files.get(key):value===null?files.delete(key):files.put(value,key);
            tx.oncomplete=()=>resolve(req.result);
            tx.onabort=()=>reject(tx.error);
        });
    }
    function replaceImage(key,blob) {
        if (images.has(key)) URL.revokeObjectURL(images.get(key));
        images.delete(key);
        if (blob) images.set(key,URL.createObjectURL(blob));
    }
    const revision=new Map();
    async function restoreImage(key) {
        const token=Symbol();
        revision.set(key,token);
        try {
            const blob=await fileStore(key);
            if (revision.get(key)!==token) return;
            replaceImage(key,blob);
            if (studioThemes.backdrop("page",false)==="custom" && !blob) status("Saved image unavailable. Upload another image or select Original OP Studio.");
            render();
        } catch { status("Local image storage is unavailable. Presets still work."); }
    }
    async function prepare(file) {
        if (!["image/png","image/jpeg","image/webp","image/avif"].includes(file.type)) throw Error();
        const img=await createImageBitmap(file);
        try {
            const factor=Math.min(1,2560/Math.max(img.width,img.height));
            const canvas=document.createElement("canvas");
            canvas.width=Math.max(1,Math.round(img.width*factor));
            canvas.height=Math.max(1,Math.round(img.height*factor));
            canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
            const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",.92));
            if (!blob) throw Error();
            return blob;
        } finally { img.close(); }
    }
    if (options) {
        const file=byId("bgFile"), upload=byId("bgUpload"), remove=byId("bgDelete");
        upload.onclick=()=>file.click();
        async function updateImage(source) {
            const key=sharedKey;
            upload.disabled=remove.disabled=true;
            const before=byId("themePack").value;
            status("");
            try {
                const blob=source?await prepare(source):null;
                await fileStore(key,blob);
                revision.delete(key);
                replaceImage(key,blob);
                if (!blob) studioThemes.removeUpload();
                else if (byId("themePack").value===before) studioThemes.preview("custom");
                localStorage.setItem(storageKey+"image",JSON.stringify({key,time:Date.now()}));
                render();
            } catch { status("Could not save the image. Check browser storage or try a PNG, JPEG, WebP or AVIF file."); }
            finally { upload.disabled=remove.disabled=false; }
        }
        file.onchange=()=>{if (file.files[0]) updateImage(file.files[0]);file.value="";};
        remove.onclick=()=>updateImage(null);
    }
    function sync() {
        const next=document.body.classList.contains("dark")?"dark":"light";
        if (next===mode) return;
        mode=next;
        render();
    }
    new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});
    window.addEventListener("storage",e=>{
        if (e.key===storageKey+"image") {
            restoreImage(sharedKey);
        }
    });
    sync();
    studioThemes.subscribe(render);
    restoreImage(sharedKey);
})();
