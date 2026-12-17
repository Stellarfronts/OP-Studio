// Flickr via Openverse. Biography data is used only for age screening.
const portraits = (() => {
    const presets = {
        neutral: ["Neutral", /neutral|passport|headshot|mugshot|eyes? (?:at|to) camera/i],
        young: ["Young", /\byoung\b/i],
        profile: ["Side profile", /side (?:view|profile)|in profile|profil[e]?\b/i],
        smile: ["Smiling", /smil|laugh|grin/i],
        hair: ["Long hair", /long[ -]hair/i],
    };
    const queryFor = (name, mode = "neutral") => {
        const term = name.trim().replace(/\s+/g," ");
        const suffix = mode === "neutral" ? "" : presets[mode]?.[0].toLowerCase();
        return suffix && term ? term + " " + suffix : term;
    };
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
            action:"query", generator:"search", gsrsearch:name, gsrlimit:5, prop:"pageprops",
            ppprop:"wikibase_item|disambiguation"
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
        return {birth, id:person.pageprops.wikibase_item};
    }

    function candidate(file, name, person, preset) {
        if (file.source !== "flickr" || file.mature || file.sensitive ||
            !["by","by-sa","by-nc","by-nc-sa","cc0","pdm"].includes(file.license) ||
            !/^https:\/\/(?:live|farm\d+)\.staticflickr\.com\//i.test(file.url) ||
            !/^https:\/\/(?:www\.)?flickr\.com\/photos\//i.test(file.foreign_landing_url)) return null;
        const title = plain(file.title);
        const tags = (file.tags || []).map(tag => plain(tag.name)).join(" ");
        const desc = plain(file.description);
        const context = [title,desc,tags].join(" ");
        const fullName = fold(name);
        const mentions = text => (" " + fold(text) + " ").includes(" " + fullName + " ");
        if (!fullName || (!mentions(context) && !tags.split(" ").some(tag =>
            fold(tag) === fullName.replaceAll(" ","")))) return null;
        if (/\b(childhood|as a child|as a teen|schoolboy|schoolgirl|high school|yearbook|underage|infant|baby|teenager|minor child|aged? (?:[0-9]|1[0-7])|(?:[0-9]|1[0-7])[ -]years?[ -]old)\b/i.test(context)) return null;
        if (/\b(illustration|statue|drawing|painting|sketch|portrait practice|signature|caricature|wax figure|collage|lookalike|cosplay|sculpture|logo|fan art)\b/i.test(context)) return null;

        // Openverse ingestion and upload dates are not capture dates.
        const dates = [];
        const collectDates = text => {
            for (const match of text.matchAll(/\b((?:18|19|20)\d{2})(?:-?(\d{2})-?(\d{2}))?\b/g)) {
                const month = +match[2], day = +match[3];
                const exact = month >= 1 && month <= 12 && day >= 1 && day <= 31;
                dates.push({year:+match[1], month:exact ? month : 0, day:exact ? day : 0});
            }
        };
        collectDates(title);
        for (const phrase of desc.matchAll(/\b(?:taken|photographed|captured|pictured|portrait of|photo of|filmed)\b[^\n.]{0,75}/gi)) {
            collectDates(phrase[0]);
        }
        const taken = dates.sort((a,b) => a.year-b.year || a.month-b.month || a.day-b.day)[0];
        const age = adultWindow(person.birth, taken);
        if (age === "exclude") return null;

        if (file.width && file.height && Math.min(file.width,file.height) < 250) return null;
        const ratio = file.height/file.width;
        let score = mentions(title) ? 38 : 0;
        score += age === "priority" ? 22 : age === "adult" ? 7 : 0;
        const shortSide = Math.min(file.width,file.height);
        if (shortSide) score += Math.min(22, shortSide / 65) - (shortSide < 600 ? 24 : 0);
        if (/\byoung adult\b/i.test(context)) score += 8;
        score += ratio >= 1 && ratio < 1.75 ? 14 : ratio < .85 ? -12 : 0;
        if (/\b(portrait|headshot|close.up|cropped|head and shoulders)\b/i.test(context)) score += 14;
        if (/front.facing|frontal|straight.on|facing (?:the )?camera|direct gaze|looking (?:at|into) (?:the )?camera/i.test(context)) score += preset === "profile" ? -10 : 16;
        if (/even (?:light|lighting)|well.lit|unobstructed|level head|expressionless/i.test(context)) score += 10;
        if (preset === "neutral" && /looking (?:away|down|up)|eyes closed|three.quarter|sideways|angled/i.test(context)) score -= 18;
        if (/sunglasses|mask(ed)?\b|obscured|silhouette|blurry|low.light|backlit|head tilt|tilted|full.length|group photo/i.test(context)) score -= 30;
        if (/ and | with | & | et al\b/i.test(title)) score -= 24;
        if (presets[preset][1].test(context)) score += 40;
        if (preset === "neutral" && /laugh|smiling|profile|side view|singing|shouting|microphone/i.test(context)) score -= 26;
        const license = ["cc0","pdm"].includes(file.license) ? file.license : "CC " + file.license;
        return {title:title || name, score, url:file.url, year:taken?.year,
            width:file.width, height:file.height, source:file.foreign_landing_url,
            author:plain(file.creator) || "See photo page",
            license:(license.toUpperCase() + " " + (file.license_version || "")).trim(),
            licenseUrl:file.license_url};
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
        async function files(q) {
            const params = new URLSearchParams({q, source:"flickr", page_size:"20", mature:"false"});
            const response = await fetch("https://api.openverse.org/v1/images/?" + params,
                {signal, credentials:"omit", referrerPolicy:"no-referrer"});
            if (!response.ok) throw new Error(String(response.status));
            const data = await response.json();
            return (data.results || []).map(file => candidate(file,term,person,preset)).filter(Boolean);
        }
        const query = queryFor(term,preset);
        let items = await files(query);
        const broadened = query !== term && items.length < 6;
        if (broadened) {
            try { items.push(...await files(term)); }
            catch (error) { if (signal.aborted || !items.length) throw error; }
        }
        const unique = [...new Map(items.map(item => [item.source,item])).values()];
        return {person,broadened,items:unique.sort((a,b) => b.score-a.score).slice(0,18)};
    }
    return {search, presets, candidate, adultWindow, dateParts, queryFor};
})();
