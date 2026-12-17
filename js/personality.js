// Presentation only. Never write inferred values back to the typing.
const personalityResult = (() => {
    const formats = ["standard", "functions", "letters", "axes"];
    let format = localStorage.getItem("opsResultFormat");
    if (!formats.includes(format)) format = "standard";
    let colors = localStorage.getItem("opsResultColors") === "true";
    if (typeof studioThemes !== "undefined") {
        studioThemes.subscribe(() => {
            format = studioThemes.get("format");
            colors = studioThemes.get("colors") === "true";
        });
    }

    function configure(next, colored) {
        if (typeof studioThemes !== "undefined") {
            if (next !== format) studioThemes.set("format", next);
            if (colored !== colors) studioThemes.set("colors", String(colored));
            return;
        }
        format = formats.includes(next) ? next : "standard";
        colors = colored;
        localStorage.setItem("opsResultFormat", format);
        localStorage.setItem("opsResultColors", String(colors));
    }

    function social(s) {
        // Stored values are coin sides, not the final social number.
        const drive = s.numOneFour, focus = s.numTwoThree;
        if (drive !== "#1" && drive !== "#4") return "";
        if (focus !== "#2" && focus !== "#3") return "";
        return "#" + (1 + Number(drive === "#4") + 2 * Number(focus === "#3"));
    }

    const leads = {OeDi: "C", OeDe: "P", OiDe: "B", OiDi: "S"};
    const firstAnimal = (observer, decider) => leads[observer + decider];
    const info = a => a === "C" || a === "B";
    const opposite = {C:"B", B:"C", S:"P", P:"S"};

    // The first two animals always belong to opposite axes. An incomplete
    // typing can still fix a position if every compatible stack agrees.
    const stacks = [];
    for (const [directions, first] of Object.entries(leads)) {
        for (const second of info(first) ? ["S","P"] : ["C","B"]) {
            for (const third of [opposite[first], opposite[second]]) {
                const last = third === opposite[first] ? opposite[second] : opposite[first];
                stacks.push({
                    oiOe: directions.slice(0,2), diDe: directions.slice(2),
                    cb: info(first) ? first : second, sp: info(first) ? second : first,
                    special: "(" + last + ")", order: [first,second,third,last]
                });
            }
        }
    }
    function animals(s) {
        const matches = stacks.filter(t => (!s.oiOe || s.oiOe === t.oiOe) &&
            (!s.diDe || s.diDe === t.diDe) && (!s.cb || s.cb === t.cb) &&
            (!s.sp || s.sp === t.sp) && (!s.special || s.special === t.special));
        if (!matches.length) return [firstAnimal(s.oiOe, s.diDe) || "X", "X", "X", "X"];
        return matches[0].order.map((a,i) => matches.every(t => t.order[i] === a) ? a : "X");
    }

    const flip = value => value === "m" ? "f" : value === "f" ? "m" : "x";
    // Older precise-mode saves used intermediate markers. Mirror the filter
    // for non-social axes, but require actual selections for both social coins.
    const legacySides = {
        od:["O","D"], oiOe:["Oi","Oe"], diDe:["Di","De"], ns:["N","S"],
        ft:["F","T"], cb:["C","B"], sp:["S","P"], fSmS:["fS","mS"], fDeMDe:["fDe","mDe"]
    };
    function resolved(s = {}) {
        if (Object.values(s).some(value => String(value).startsWith("__mid_"))) {
            s = {...s};
            for (const [key, [left, right]] of Object.entries(legacySides)) {
                if (s[key] === "__mid_left__") s[key] = left;
                if (s[key] === "__mid_right__") s[key] = right;
                if (s[key] === "__mid_center__") delete s[key];
            }
        }
        return s;
    }
    function parts(s = {}, mode = format) {
        s = resolved(s);
        const tokens = [];
        function add(text, coin, topic = coin) {
            tokens.push({text, topic, coin: text === "X" || text === "x" ? null : coin});
        }
        const sensory = s.fSmS === "fS" ? "f" : s.fSmS === "mS" ? "m" : "x";
        const de = s.fDeMDe === "fDe" ? "f" : s.fDeMDe === "mDe" ? "m" : "x";
        const order = ["O","D"].includes(s.od) ? s.od : "X";
        if (mode === "axes") {
            add(order, "od");
            add(" ");
        }
        if (mode === "standard" || mode === "axes") {
            add(sensory.toUpperCase(), "fSmS");
            add(de.toUpperCase(), "fDeMDe");
            add(" ");
        }

        function fn(observer) {
            const letter = observer ? s.ns : s.ft;
            const known = (observer ? ["S","N"] : ["F","T"]).includes(letter);
            const axis = observer ? s.oiOe : s.diDe;
            const directed = (observer ? ["Oi","Oe"] : ["Di","De"]).includes(axis);
            const long = mode === "standard" || mode === "functions";
            if (mode === "functions" || mode === "letters") {
                // Sensory and De carry the selected modalities. N and Di carry their opposites.
                const prefix = observer
                    ? (letter === "S" ? sensory : letter === "N" ? flip(sensory) : "x")
                    : (axis === "De" ? de : axis === "Di" ? flip(de) : "x");
                add(prefix, observer ? "fSmS" : "fDeMDe", observer ? "observerMode" : "deciderMode");
            }
            const directionCoin = observer ? "oiOe" : "diDe";
            if (known) add(letter, observer ? "ns" : "ft");
            else add(long && directed ? axis[0] : "X", directionCoin, observer ? "ns" : "ft");
            if (long) add(directed ? axis[1] : "x", directionCoin);
        }
        fn(order !== "D");
        if (mode !== "axes") add(order === "X" ? "↔" : "/", null, "od");
        fn(order === "D");
        add(" ");

        const [first, second, third, last] = animals(s);
        const animal = (a, index) => add(a, info(a) ? "cb" : "sp", "animal" + index);
        if (mode !== "functions") animal(first, 0);
        animal(second, 1);
        add("/");
        animal(third, 2);
        if (mode !== "functions") {
            add("(");
            animal(last, 3);
            add(")");
        }
        const number = social(s);
        add(" ");
        add(number || "#x", number ? "numOneFour" : null, "social");
        return tokens;
    }

    const text = (selections, mode) => parts(selections, mode).map(t => t.text).join("");
    function published(typing) {
        const selections = typing.data?.selections;
        if (selections && Object.keys(selections).length) return text(selections);
        // Legacy publications may have only a text label and no explicit social coins.
        const label = (typing.revealed_type || typing.data?.revealed_type || "").trim()
            .replace(/\s*#.*$/, "");
        return label ? label + " #x" : "";
    }

    return {firstAnimal, animals, resolved, social, parts, text, published, configure,
        get format() { return format; }, get colors() { return colors; }};
})();
