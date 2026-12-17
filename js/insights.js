// Interpret only resolved sides. Nothing in this module writes to the workspace.
const typingInsights = (() => {
    const animals = {
        C: ["Consume", "Oe", "Di", "Gather new information for an individual judgment."],
        B: ["Blast", "Oi", "De", "Organize known information to explain it to others."],
        S: ["Sleep", "Oi", "Di", "Process familiar information internally and conserve energy."],
        P: ["Play", "Oe", "De", "Explore new input through interaction and spend energy with others."]
    };
    const sides = {
        od: {O:["Observer", "Track how information and changing circumstances are managed first."],
            D:["Decider", "Track how personal and shared judgments are balanced first."]},
        oiOe: {Oi:["Organize", "Narrow information into a familiar structure."],
            Oe:["Gather", "Take in new information and keep options open."]},
        diDe: {Di:["Personal judgment", "Check a decision against an internal standard."],
            De:["Shared judgment", "Check a decision against external feedback and group standards."]},
        ns: {S:["Sensing", "Track concrete observations and specific details."],
            N:["Intuition", "Track connections, implications and underlying patterns."]},
        ft: {F:["Feeling", "Weigh what is valued and how much it matters."],
            T:["Thinking", "Weigh reasons, consistency and what works."]},
        cb: {C:["Consume", animals.C[3]], B:["Blast", animals.B[3]]},
        sp: {S:["Sleep", animals.S[3]], P:["Play", animals.P[3]]},
        fSmS: {fS:["Feminine sensory", "Sensory details are treated as movable. The intuitive side is firmer."],
            mS:["Masculine sensory", "Sensory details are held firmly. The intuitive side is more movable."]},
        fDeMDe: {fDe:["Feminine De", "The external standard is more movable. The internal standard is firmer."],
            mDe:["Masculine De", "The external standard is firmer. The internal standard is more movable."]},
        numOneFour: {"#1":["Internal drive", "Personal achievement and individual goals receive priority."],
            "#4":["External drive", "Connection and shared goals receive priority."]},
        numTwoThree: {"#2":["Generalize", "Cover responsibilities across several areas."],
            "#3":["Specialize", "Develop depth in a narrower area of responsibility."]},
        special: Object.fromEntries(Object.keys(animals).map(a =>
            ["(" + a + ")", [animals[a][0] + " last", "The last animal is the lowest priority in this stack."]]))
    };
    const keys = Object.keys(sides);
    const names = {od:"Observer or Decider", oiOe:"Organize or gather", diDe:"Personal or shared judgment",
        ns:"Sensing or Intuition", ft:"Feeling or Thinking", cb:"Consume or Blast", sp:"Sleep or Play",
        fSmS:"Sensory modality", fDeMDe:"De modality", numOneFour:"Drive", numTwoThree:"Scope", special:"Last animal"};
    const motivations = {
        "#1":"Personal ambition leads, supported by broad responsibility.",
        "#2":"Broad responsibility leads, supported by connection.",
        "#3":"Specialization leads, supported by personal ambition.",
        "#4":"Connection leads, supported by specialization."
    };
    // Each rule declares its prerequisites. More specific combinations can be added independently.
    const rules = [
        [{od:"O"}, "Recurring pressure", "Look for repeated difficulty switching between gathering and organizing. Check whether the person can weigh both sides of a people problem more easily."],
        [{od:"D"}, "Recurring pressure", "Look for repeated difficulty balancing personal and shared standards. Check whether switching between gathering and organizing comes more easily."],
        [{oiOe:"Oe"}, "Gathering", "Does collecting another example repeatedly delay narrowing the options into a plan?"],
        [{oiOe:"Oi"}, "Organizing", "Does reliance on a familiar plan repeatedly delay taking in a new observation?"],
        [{diDe:"Di"}, "Decision-making", "When the same disagreement returns, check whether personal criteria were settled before others were consulted."],
        [{diDe:"De"}, "Decision-making", "When the same disagreement returns, check whether outside feedback crowded out an independent judgment."],
        [{cb:"C"}, "Communication", "Check whether taking in more material postpones explaining what is already understood."],
        [{cb:"B"}, "Communication", "Check whether explaining a familiar model starts before new information has been heard."],
        [{sp:"P"}, "Energy", "Look for repeated engagement with others at the expense of a pause to process privately."],
        [{sp:"S"}, "Energy", "Look for repeated private processing at the expense of trying something with others."],
        [{oiOe:"Oe", ns:"S"}, "Se", "Gathering focuses on what can be observed now. Check when separate observations become one interpretation."],
        [{oiOe:"Oe", ns:"N"}, "Ne", "Gathering focuses on possible connections. Check which specific details anchor those possibilities."],
        [{oiOe:"Oi", ns:"S"}, "Si", "Organizing focuses on known details. Check when a new possibility warrants revising the familiar sequence."],
        [{oiOe:"Oi", ns:"N"}, "Ni", "Organizing narrows patterns into an interpretation. Check whether fresh observations can change it."],
        [{diDe:"Di", ft:"F"}, "Fi", "Personal values guide the decision. Check how practical objections from others are weighed."],
        [{diDe:"Di", ft:"T"}, "Ti", "Internal reasoning guides the decision. Check how the group’s priorities enter the reasoning."],
        [{diDe:"De", ft:"F"}, "Fe", "Shared values guide the decision. Check how an independent assessment is made."],
        [{diDe:"De", ft:"T"}, "Te", "External measures of what works guide the decision. Check how personal priorities are weighed."]
    ];
    function selections(raw) {
        const resolved = personalityResult.resolved(raw || {});
        return Object.fromEntries(keys.filter(k => Object.hasOwn(sides[k], resolved[k])).map(k => [k, resolved[k]]));
    }
    const opposite = {Oi:"Oe", Oe:"Oi", Di:"De", De:"Di", S:"N", N:"S", F:"T", T:"F"};
    const responsibilities = {
        Oe:"Gather fresh input.", Oi:"Organize known information.",
        De:"Check shared standards.", Di:"Check personal standards.",
        Se:"Collect concrete evidence.", Si:"Organize details into a reliable sequence.",
        Ne:"Explore fresh connections.", Ni:"Narrow patterns to a working interpretation.",
        Fe:"Check what others value.", Fi:"Name what matters personally.",
        Te:"Check results against shared measures.", Ti:"Check the internal logic of a decision."
    };
    function describe(template, library) {
        const s = selections(template.selections);
        const matches = filterTypesBySelections(library, s);
        const valid = matches.length > 0;
        const complete = valid && keys.every(k => s[k]);
        const stack = valid ? personalityResult.animals(s) : ["X","X","X","X"];
        const social = personalityResult.social(s);
        const definitions = {};
        for (const [key,value] of Object.entries(s)) {
            const coin = template.coins?.find(c => c.id === key);
            const custom = coin?.options?.find(o => o.value === value)?.definition?.trim();
            const [name, meaning] = sides[key][value];
            definitions[key] = {name, meaning, custom};
        }
        const functions = {};
        for (const [axis,letter] of [[s.oiOe,s.ns],[s.diDe,s.ft]]) {
            if (!axis) continue;
            functions[axis] = letter ? letter + axis[1] : axis;
            functions[opposite[axis]] = letter ? opposite[letter] + opposite[axis][1] : opposite[axis];
        }
        const fn = axis => functions[axis] || axis;
        const roles = [];
        for (const axis of [s.oiOe, s.diDe]) {
            if (axis) roles.push([fn(axis), fn(opposite[axis])]);
        }
        if (s.od === "D") roles.reverse();
        // Function positions alternate introversion/extraversion, including jumpers.
        let slots = [];
        if (s.od && s.oiOe && s.diDe) {
            const lead = s.od === "O" ? s.oiOe : s.diDe;
            const other = s.od === "O" ? s.diDe : s.oiOe;
            const second = lead[1] === other[1] ? opposite[other] : other;
            slots = [lead,second,opposite[second],opposite[lead]].map(fn);
        }
        const pairing = letter => animals[letter].slice(1,3).map(fn).join(" + ");
        const top = stack.slice(0,3);
        let activation;
        if (!stack.includes("X")) {
            const repeated = top.flatMap(a => animals[a].slice(1,3));
            const twice = [...new Set(repeated.filter((axis,i) => repeated.indexOf(axis) !== i))];
            const doubled = top.find(a => twice.every(axis => animals[a].includes(axis)));
            activation = {
                functions: twice.map(fn), animal: animals[doubled][0],
                dominant: "CB".includes(stack[3]) ? "Energy" : "Information"
            };
        }
        const patterns = rules.filter(([requires]) => Object.entries(requires).every(([k,v]) => s[k] === v))
            .map(([,title,body]) => [title,body]);
        if (valid && animals[stack[0]]) patterns.push(["First animal", pairing(stack[0]) + " combine in " + animals[stack[0]][0] + ". " + animals[stack[0]][3]]);
        if (valid && animals[stack[3]]) patterns.push(["Recurring neglect", "Look for times when this responsibility comes last. " + animals[stack[3]][3]]);
        if (social) patterns.push(["Social motivation " + social, motivations[social]]);
        else for (const key of ["numOneFour","numTwoThree"]) {
            if (s[key]) patterns.push([definitions[key].name, definitions[key].meaning]);
        }
        return {s, valid, complete, count:matches.length, definitions, stack, functions, roles,
            slots, activation, patterns, social, pairing};
    }
    function hint(model, topic) {
        const {s, definitions, stack, social, pairing} = model;
        const lines = [];
        let title = names[topic];
        function include(key) {
            const d = definitions[key];
            if (d) lines.push(d.name + " · " + (d.custom || d.meaning));
        }
        if (topic === "social") {
            title = social ? "Social type " + social : "Social type";
            include("numOneFour");
            include("numTwoThree");
            lines.push(motivations[social] || "Both drive and scope are needed for a social number.");
        } else if (topic.startsWith("animal")) {
            const index = Number(topic.at(-1));
            const a = stack[index];
            title = ["First savior","Second savior","Third animal","Last animal"][index];
            if (animals[a]) {
                title += " · " + animals[a][0];
                lines.push(pairing(a) + ". " + animals[a][3]);
                if (index === 3) include("special");
                const axis = "CB".includes(a) ? "cb" : "sp";
                if (s[axis] === a && definitions[axis]?.custom) include(axis);
            } else lines.push(model.valid ? "This position is still open." : "No animal stack matches these selections.");
        } else {
            const observer = ["ns","oiOe","observerMode"].includes(topic);
            const key = topic === "observerMode" ? "fSmS" : topic === "deciderMode" ? "fDeMDe" : topic;
            title = names[key];
            if (s[key]) include(key);
            else lines.push("This coin is unresolved.");
            if (["ns","ft","oiOe","diDe"].includes(key)) {
                const axis = observer ? s.oiOe : s.diDe;
                const related = model.patterns.find(([name]) => name === model.functions[axis]);
                if (related) lines.push(related.join(" · "));
                if (axis) lines.push("Savior " + model.functions[axis] + " · Demon " + model.functions[opposite[axis]]);
            }
            if (topic === "observerMode" && s.ns === "N") lines.push("Intuition takes the opposite sensory modality.");
            if (topic === "deciderMode" && s.diDe === "Di") lines.push("Di takes the opposite De modality.");
        }
        return {title, lines};
    }

    function comparisons(model, library) {
        if (!model.complete) return [];
        const ranked = library.map(type => {
            const diff = keys.filter(k => model.s[k] !== type.selections[k]);
            return {label:type.label, distance:diff.length, changes:diff.map(k => sides[k][type.selections[k]][0])};
        }).filter(item => item.distance).sort((a,b) => a.distance - b.distance);
        const nearest = ranked.filter(t => t.distance === ranked[0].distance);
        const farthest = ranked.filter(t => t.distance === ranked.at(-1).distance);
        return [nearest, farthest];
    }

    const signature = s => keys.map(k => s[k]).join("|");
    // Count wording, never infer sentiment or expose excerpts, identities or private notes.
    const phrases = ["gathering information", "organizing information", "processing alone", "time alone",
        "group feedback", "personal values", "making decisions", "explaining ideas", "saving energy",
        "taking action", "new ideas", "recurring patterns", "getting started", "asking for help"];
    function statistics(model, rows, library) {
        const valid = new Set(library.map(t => signature(t.selections)));
        const seen = new Set(), mentions = new Map();
        let total = 0, matched = 0, notes = 0;
        for (const row of rows) {
            if (row.visibility !== "public" || row.id == null || seen.has(row.id)) continue;
            const s = selections(row.selections);
            if (!valid.has(signature(s))) continue;
            seen.add(row.id);
            total++;
            if (!Object.keys(model.s).every(k => s[k] === model.s[k])) continue;
            matched++;
            if (!row.user_id || typeof row.notes !== "string" || !row.notes.trim()) continue;
            notes++;
            const words = " " + row.notes.toLowerCase().replace(/[^a-z]+/g," ") + " ";
            for (const phrase of phrases) {
                if (!words.includes(" " + phrase + " ")) continue;
                if (!mentions.has(phrase)) mentions.set(phrase, new Set());
                mentions.get(phrase).add(row.user_id);
            }
        }
        const repeated = [...mentions].map(([phrase, authors]) => [phrase, authors.size])
            .filter(([,count]) => count >= 2).sort((a,b) => b[1] - a[1]);
        return {total, matched, notes, repeated};
    }
    return {describe, hint, comparisons, statistics, animals, responsibilities};
})();
