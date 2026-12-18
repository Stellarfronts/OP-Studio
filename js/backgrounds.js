// Device-local appearance only. No image bytes enter the typing or account stores.
(() => {
    const byId = id => document.getElementById(id);
    const options = byId("backgroundOptions");
    const preset = byId("bgPreset");
    const sample = options?.querySelector(".scene-sample");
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
        ivory:["Warm ivory","#f7efdd",art(haze("20% 5%","#fffef7"),"linear-gradient(135deg,#fff7e7,#eadbc0)")],
        prism:["Ivory prism","#fff7e9",art(haze("13% 12%","#adeaddaa"),haze("88% 14%","#e0caffad"),haze("70% 92%","#ffbb9e99"),"linear-gradient(128deg,#fff5dc,#fffdf3 60%,#f2e9cb)")],
        forest:["Deep forest green","#0b362a",art(haze("18% 8%","#296549"),"linear-gradient(115deg,#123d30,#06231f)"),true],
        pine:["Evergreen & colored lights","#0c392c",art(lights(false),asset("evergreen.jpg")),true],
        leaves:["Botanical greenery","#214936",asset("botanical.svg"),true],
        pearl:["Pearlescent glare","#e9f2f1",art(haze("85% 0%","#d7fff5"),haze("25% 92%","#ffdfef"),"linear-gradient(145deg,#aac8e4,#fff5fc 35%,#c7bbeb 53%,#fbffff 65%,#96e2de)")],
        satin:["Midnight satin","#0a142b",art(haze("26% 88%","#32496b88"),satin),true],
        stars:["Celestial starlight","#08182d",art(lights(true),haze("30% 55%","#235077"),haze("85% 85%","#42386a")),true],
        royal:["Royal burgundy","#400f22",art(haze("80% 5%","#8e3042"),"linear-gradient(140deg,#601b31,#310c22 74%,#541429)"),true],
        water:["Aquatic illumination","#06383f",art(haze("26% 0%","#45e3ceaa"),haze("85% 90%","#147aa4"),"linear-gradient(118deg,#0e716f,#052039 70%)"),true],
        original:["White","#ffffff","none"],
        custom:["Uploaded image","#15342e","none",true]
    };
    // Packs and previously saved scenes can still use the other bundled materials.
    const choices = ["theme","pine","stars","original","custom"];
    const daylight = {
        stars:["Celestial starlight","#b2cce8",art(lights(true),haze("30% 55%","#d3e7f8"),haze("85% 85%","#abace0"))]
    };
    const night = {
        pearl:["Pearlescent glare","#263341",art(haze("85% 0%","#287271"),haze("25% 92%","#864769"),"linear-gradient(145deg,#214973,#28293c 35%,#564883 53%,#293a50 65%,#216563)"),true],
        original:["White","#343538","none",true]
    };
    const defaults = name => ({name});
    const saved = new Map(), images = new Map(), layers = new Map();
    let mode;
    const slot = () => mode+".page";
    function read(key) {
        let data;
        try { data = JSON.parse(localStorage.getItem(storageKey+key)); } catch {}
        return defaults(choices.includes(data?.name) ? data.name : "theme");
    }
    function status(message) { if (options) byId("bgStatus").textContent=message; }
    function save(key,state) {
        saved.set(key,state);
        try { localStorage.setItem(storageKey+key,JSON.stringify(state)); }
        catch { status("Browser storage unavailable. This preview is temporary."); }
    }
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
        if (host===sample) host.hidden=name==="theme";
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
        const image=images.get(slot());
        el.style.setProperty("--ground",fill);
        el.style.setProperty("--art",name==="custom" ? (image?'url("'+image+'")':"none") : artwork);
        const paper=darkSurface?"#343538":"#fffaf0";
        const density=name==="custom" ? 72 : name==="pine" ? (darkSurface?39:63)
            : darkSurface!==isDark ? 71 : name==="original" ? 0 : 20;
        host.style.setProperty("--reading-surface","color-mix(in srgb,"+paper+" "+density+"%, transparent)");
        host.style.setProperty("--surface-opacity",density+"%");
    }
    function render() {
        const key=slot(), state=saved.get(key);
        const name=state.name==="theme" ? studioThemes.backdrop("page",mode==="dark") : state.name;
        paint(document.body,name);
        if (!options) return;
        byId("bgMode").textContent=mode;
        preset.querySelector('[value="custom"]').textContent=images.has(key) ? "Uploaded image" : "Upload image...";
        preset.value=choices.includes(saved.get(key).name) ? saved.get(key).name : "theme";
        byId("bgDelete").hidden=!images.has(key);
        paint(sample,name);
    }
    // Fixed slots keep at most one uploaded image per mode.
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
            if (saved.get(key)?.name==="custom" && !blob) status("Saved image unavailable. Upload another image or reset the background.");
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
        for (const value of choices) preset.add(new Option(presets[value][0],value));
        const change = state => {
            save(slot(),state);
            render();
        };
        preset.onchange=()=>{
            if (preset.value==="custom" && !images.has(slot())) {
                render();
                byId("bgFile").click();
                return;
            }
            change(defaults(preset.value));
        };
        byId("bgReset").onclick=()=>change(defaults("theme"));
        const file=byId("bgFile"), upload=byId("bgUpload"), remove=byId("bgDelete");
        upload.onclick=()=>file.click();
        async function updateImage(source) {
            const key=slot();
            upload.disabled=remove.disabled=true;
            const before=saved.get(key);
            status("");
            try {
                const blob=source?await prepare(source):null;
                await fileStore(key,blob);
                revision.delete(key);
                replaceImage(key,blob);
                if (blob ? saved.get(key)===before : saved.get(key).name==="custom") save(key,defaults(blob?"custom":"theme"));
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
        status("");
        const key=slot();
        saved.set(key,read(key));
        if (options || saved.get(key).name==="custom") restoreImage(key);
        render();
    }
    new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});
    window.addEventListener("storage",e=>{
        if (e.key===storageKey+"image") {
            try { const {key}=JSON.parse(e.newValue); if (saved.has(key)) restoreImage(key); } catch {}
        } else if (e.key?.startsWith(storageKey)) {
            const key=e.key.slice(storageKey.length);
            if (saved.has(key)) { saved.set(key,read(key)); render(); }
        }
    });
    sync();
    studioThemes.subscribe(render);
})();
