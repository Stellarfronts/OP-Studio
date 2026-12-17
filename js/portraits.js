// Public, credential-free Wikimedia Action API. No typing data other than the
// explicit search term leaves the editor. Treat every tag and date as a hint.
const portraits = (() => {
    const presets = {
        neutral: ["Neutral", "neutral front facing portrait", /neutral|passport|headshot|mugshot|eyes? (?:at|to) camera/i],
        profile: ["Side profile", "side profile portrait", /side (?:view|profile)|in profile|profil[e]?\b/i],
        three: ["Three-quarter", "three-quarter portrait", /three.quarter|3\/4|three.fourths/i],
        smile: ["Smiling", "smiling portrait", /smil|laugh|grin/i],
        interview: ["Interview", "interview portrait", /interview|press conference|conversation/i]
    };
    const commons = "https://commons.wikimedia.org";
    const fold = text => text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu,"")
        .replace(/[^\p{L}\p{N}]+/gu," ").trim();
    const plain = text => String(text || "").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&")
        .replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g," ").trim();

    async function api(host, params, signal) {
        const query = new URLSearchParams({origin:"*",format:"json",formatversion:2,...params});
        const r = await fetch(host + "/w/api.php?" + query, {
            signal, credentials:"omit", referrerPolicy:"no-referrer",
            headers:{"Api-User-Agent":"OPStudio/1.0 (https://opstudio.net/)"}
        });
        if (!r.ok) throw new Error(String(r.status));
        const data = await r.json();
        if (data.error) throw new Error(data.error.code);
        return data;
    }

    function dateParts(text) {
        const match = String(text).match(/^\+?(\d{4})(?:-(\d\d)(?:-(\d\d))?)?/);
        if (!match || !Number(match[1])) return null;
        return {year:+match[1], month:+match[2] || 0, day:+match[3] || 0};
    }

    // Use the earliest plausible photo date and latest plausible birthday
    // when precision is limited. Do not use the file's upload timestamp.
    function adultWindow(birth, photo) {
        if (!birth || !photo) return "unknown";
        const earlier = (photo.month || 1) * 100 + (photo.day || 1) <
            (birth.month || 12) * 100 + (birth.day || 31);
        const minimum = photo.year - birth.year - Number(earlier);
        if (minimum < 18) return "exclude";
        return minimum <= 35 ? "priority" : "adult";
    }

    async function identity(name, signal) {
        const page = await api("https://en.wikipedia.org", {
            action:"query", generator:"search", gsrsearch:name, gsrlimit:5, prop:"pageprops|pageimages",
            ppprop:"wikibase_item|disambiguation", piprop:"name", pilicense:"free"
        },signal);
        const matches = (page.query?.pages || []).filter(p => p.pageprops?.wikibase_item &&
            p.pageprops.disambiguation === undefined && fold(p.title) === fold(name));
        if (matches.length !== 1) return {};
        const person = matches[0];
        const claims = await api("https://www.wikidata.org", {action:"wbgetclaims",
            entity:person.pageprops.wikibase_item, property:"P569"},signal);
        const dates = (claims.claims?.P569 || []).filter(c => c.rank !== "deprecated")
            .map(c => c.mainsnak?.datavalue?.value).filter(v => v?.precision >= 9)
            .map(v => dateParts(v.time)).filter(Boolean);
        // A later possible birth date is the conservative choice for age screening.
        const birth = dates.sort((a,b) => b.year-a.year || b.month-a.month || b.day-a.day)[0];
        return {birth, lead:person.pageimage?.replaceAll("_"," "), id:person.pageprops.wikibase_item};
    }

    function candidate(page, name, person, preset) {
        const file = page.imageinfo?.[0];
        if (!file || !["image/jpeg","image/png","image/webp"].includes(file.mime) ||
            Math.min(file.width,file.height) < 250 || !file.thumburl) return null;
        const url = new URL(file.thumburl);
        if (url.protocol !== "https:" || !["upload.wikimedia.org","thumb.wikimedia.org"].includes(url.hostname)) return null;
        const title = page.title.replace(/^File:/,"").replaceAll("_"," ");
        const meta = key => plain(file.extmetadata?.[key]?.value);
        const desc = meta("ImageDescription");
        const context = title + " " + desc;
        const fullName = fold(name);
        const mentions = text => (" " + fold(text) + " ").includes(" " + fullName + " ");
        const lead = person.lead === title;
        if (!fullName || (!lead && !mentions(title) && !mentions(desc))) return null;
        if (/\b(childhood|as a child|as a teen|schoolboy|schoolgirl|high school|yearbook|underage|infant|baby|teenager|minor child|aged? (?:[0-9]|1[0-7])|(?:[0-9]|1[0-7])[ -]years?[ -]old)\b/i.test(context)) return null;
        if (/\b(illustration|statue|drawing|painting|sketch|portrait practice|signature|caricature|wax figure|collage|lookalike|cosplay|sculpture|logo|fan art)\b/i.test(context)) return null;

        const date = dateParts(meta("DateTimeOriginal"));
        const years = [...title.matchAll(/(?:^|\D)((?:18|19|20)\d{2})(?:[01]\d[0-3]\d)?(?!\d)/g)].map(m => +m[1]);
        for (const match of desc.matchAll(/\b(?:taken|photographed|captured|pictured|portrait of|photo of|filmed)\b[^\n.]{0,65}?\b((?:18|19|20)\d{2})\b/gi)) {
            years.push(+match[1]);
        }
        // Filenames can identify an older photo even if the file was rescanned later.
        const year = years.length ? Math.min(...years) : null;
        const taken = year && (!date || year < date.year) ? {year} : date;
        const age = adultWindow(person.birth, taken);
        if (age === "exclude") return null;

        const ratio = file.height/file.width;
        let score = (lead ? 22 : 0) + (mentions(title) ? 38 : 0) - (page.index || 0)/4;
        score += age === "priority" ? 22 : age === "adult" ? 7 : 0;
        score += Math.min(12, Math.min(file.width,file.height)/120);
        score += ratio >= 1 && ratio < 1.75 ? 14 : ratio < .85 ? -12 : 0;
        if (/\b(portrait|headshot|close.up|cropped|head and shoulders)\b/i.test(context)) score += 14;
        if (/front.facing|frontal|straight.on|facing (?:the )?camera|direct gaze|looking (?:at|into) (?:the )?camera/i.test(context)) score += preset === "profile" ? -10 : 16;
        if (/even (?:light|lighting)|well.lit|unobstructed|level head|expressionless/i.test(context)) score += 10;
        if (preset === "neutral" && /looking (?:away|down|up)|eyes closed|three.quarter|sideways|angled/i.test(context)) score -= 18;
        if (/sunglasses|mask(ed)?\b|obscured|silhouette|blurry|low.light|backlit|head tilt|tilted|full.length|group photo/i.test(context)) score -= 30;
        if (/ and | with | & | et al\b/i.test(title)) score -= 24;
        if (presets[preset][2].test(context)) score += 40;
        if (preset === "neutral" && /laugh|smiling|profile|side view|singing|shouting|microphone/i.test(context)) score -= 26;
        return {title, score, url:url.href, year:taken?.year, width:file.width, height:file.height,
            source:commons + "/wiki/" + encodeURIComponent(page.title.replaceAll(" ","_")).replace("File%3A","File:"),
            author:meta("Artist") || meta("Credit") || "See file page",
            license:meta("LicenseShortName") || "Check license on file page", licenseUrl:meta("LicenseUrl")};
    }

    async function search(name, preset, signal) {
        const term = name.replace(/["|[\]{}:<>]/g," ").replace(/\s+/g," ").trim().slice(0,100);
        if (!fold(term)) throw new Error("name");
        let person = {};
        try { person = await identity(term,signal); }
        catch (error) {
            if (signal.aborted || error.message === "429") throw error;
        }
        const now = new Date();
        if (adultWindow(person.birth,{year:now.getFullYear(),month:now.getMonth()+1,day:now.getDate()}) === "exclude") {
            return {items:[], person, blocked:true};
        }
        async function files(extra,limit) {
            const data = await api(commons, {
                action:"query",generator:"search",gsrnamespace:6,gsrlimit:limit,
                gsrsearch:'"' + term + '" filetype:bitmap ' + extra,prop:"imageinfo",
                iiprop:"url|mime|size|extmetadata", iiurlwidth:960,
                iiextmetadatafilter:"Artist|Credit|LicenseShortName|LicenseUrl|DateTimeOriginal|ImageDescription"
            },signal);
            return (data.query?.pages || []).map(page => candidate(page,term,person,preset)).filter(Boolean);
        }
        let items;
        try { items = await files("",32); }
        catch (error) {
            if (error.message !== "cirrussearch-too-busy-error") throw error;
            await new Promise(resolve => setTimeout(resolve, 1500));
            items = await files("",12);
        }
        if (preset !== "neutral") {
            const extra = {profile:"profile",three:"three-quarter",smile:"smiling",interview:"interview"}[preset];
            try { items.push(...await files(extra,12)); }
            catch (error) { if (signal.aborted || !items.length) throw error; }
        }
        const unique = [...new Map(items.map(item => [item.source,item])).values()];
        return {person,items:unique.sort((a,b) => b.score-a.score).slice(0,18)};
    }
    return {search, presets, candidate, adultWindow, dateParts};
})();
