// Aggregate only public selections already returned by get_visible_typings.
const tagStats = (() => {
    const coins = [
        ["od","Observer / Decider",["O","D"]],
        ["diDe","Decider direction",["Di","De"]],
        ["oiOe","Observer direction",["Oi","Oe"]],
        ["ns","Intuition / Sensing",["N","S"]],
        ["ft","Feeling / Thinking",["F","T"]],
        ["cb","Consume / Blast",["C","B"]],
        ["sp","Sleep / Play",["S","P"]],
        ["special","Last animal",["(C)","(B)","(S)","(P)"]],
        ["fDeMDe","De modality",["fDe","mDe"]],
        ["fSmS","Sensory modality",["fS","mS"]],
        ["numOneFour","Drive",["#1","#4"],["Internal","External"]],
        ["numTwoThree","Focus",["#2","#3"],["Generalize","Specialize"]]
    ];

    function categories(rows) {
        const groups = new Map();
        const seen = new Set();
        for (const row of rows) {
            if (row.visibility !== "public" || (row.id != null && seen.has(row.id))) continue;
            if (row.id != null) seen.add(row.id);
            const selections = personalityResult.resolved(row.data?.selections || {});
            for (const tag of typingTags.clean(row.data?.tags)) {
                const id = tag.toLowerCase();
                if (!groups.has(id)) groups.set(id,{tag, entries:[]});
                groups.get(id).entries.push(selections);
            }
        }
        return groups;
    }

    function breakdown(entries) {
        return coins.map(([id,name,values,labels = values]) => {
            const counts = values.map(() => 0);
            for (const selection of entries) {
                const i = values.indexOf(selection[id]);
                if (i >= 0) counts[i]++;
            }
            const total = counts.reduce((a,b) => a+b,0);
            return {id,name,total,missing:entries.length-total,choices:labels.map((label,i) => ({
                value:values[i],label,count:counts[i],percent:total ? Math.round(counts[i]*1000/total)/10 : null
            }))};
        });
    }

    // Fetch once per dialog. Switching tags only filters this public sample.
    function sample(rows, currentId) {
        const seen = new Set();
        const all = [], byTag = new Map();
        for (const row of rows) {
            if (row.visibility !== "public" || row.id == null) continue;
            const id = String(row.id);
            if (seen.has(id) || (currentId != null && id === String(currentId))) continue;
            seen.add(id);
            all.push(row);
            for (const label of typingTags.clean(row.tags)) {
                const key = label.toLowerCase();
                if (!byTag.has(key)) byTag.set(key, []);
                byTag.get(key).push(row);
            }
        }
        return tag => tag ? byTag.get(tag.toLowerCase()) || [] : all;
    }

    function open(rows, tag) {
        const groups = categories(rows);
        const dialog = document.getElementById("tagStats");
        const picker = document.getElementById("statsCategory");
        const count = document.getElementById("statsCount");
        const list = document.getElementById("statsCoins");
        const sorted = [...groups].sort((a,b)=>a[1].tag.localeCompare(b[1].tag));
        picker.replaceChildren(...sorted.map(([id,group])=>new Option(group.tag,id)));
        picker.disabled = !sorted.length;
        if (tag && groups.has(tag.toLowerCase())) picker.value=tag.toLowerCase();
        const node = (name,text) => {
            const el = document.createElement(name);
            el.textContent=text;
            return el;
        };
        function draw() {
            list.replaceChildren();
            const group = groups.get(picker.value);
            if (!group) {
                count.textContent="No tagged public typings yet.";
                return;
            }
            const n = group.entries.length;
            count.textContent=group.tag+" · "+n+" public typing"+(n===1?"":"s");
            for (const coin of breakdown(group.entries)) {
                const section=document.createElement("section");
                const heading=node("h3",coin.name);
                heading.append(node("small",coin.missing+" unresolved"));
                section.append(heading);
                for (const {label,count,percent} of coin.choices) {
                    const row=document.createElement("div");
                    const track=document.createElement("i");
                    track.setAttribute("aria-hidden","true");
                    track.style.setProperty("--share",(percent ?? 0)+"%");
                    row.append(node("span",label),track,node("span",count+" · "+(percent===null?"—":percent+"%")));
                    section.append(row);
                }
                list.append(section);
            }
        }
        picker.onchange=draw;
        draw();
        dialog.showModal();
        dialog.scrollTop=0;
    }
    return {categories,breakdown,sample,open};
})();
