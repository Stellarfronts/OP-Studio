const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = file => fs.readFileSync(require.resolve("../js/" + file), "utf8");
const source = read("script.js");
const store = new Map();
function engine() {
    return vm.runInNewContext([
        read("personality.js"),
        source.slice(source.indexOf("const DEFAULT_COIN_DEFS"), source.indexOf("let viewMode")),
        source.slice(source.indexOf("function filterTypesBySelections("), source.indexOf("function renderPersonality(")),
        "({result:personalityResult, generateTypeLibrary, buildTypeLabel, filterTypesBySelections})"
    ].join("\n"), {localStorage:{getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v)}});
}
const {result,generateTypeLibrary,buildTypeLabel,filterTypesBySelections} = engine();
const types = generateTypeLibrary();
const modes = ["standard","functions","letters","axes"];
const example = {od:"O", oiOe:"Oe", diDe:"Di", ns:"S", ft:"F", cb:"C", sp:"P",
    special:"(B)", fSmS:"fS", fDeMDe:"fDe", numOneFour:"#4", numTwoThree:"#3"};

test("the four examples, selectable text tokens and persistent display-only preferences", () => {
    const expected = ["FF Se/Fi CP/S(B) #4","fSe/mFi P/S #4","fS/mF CP/S(B) #4","O FF SF CP/S(B) #4"];
    const input = Object.freeze({...example});
    for (const [i, mode] of modes.entries()) {
        result.configure(mode, true);
        const fresh = engine().result;
        assert.equal(fresh.text(input), expected[i]);
        assert.equal(fresh.colors,true);
        assert.equal(fresh.parts(input).map(t=>t.text).join(""),expected[i]);
        assert.equal(buildTypeLabel(input),expected[0]);
        assert.equal(filterTypesBySelections(types,input).length,1);
    }
    result.configure("standard", false);
});

test("every generated type has correct modality, function order, animal stack and social number", () => {
    assert.equal(types.length,2048);
    assert.equal(new Set(types.map(t=>t.label)).size,2048);
    const firsts = {OiDi:"S", OiDe:"B", OeDi:"C", OeDe:"P"};
    const prefixes = {fSN:"m",fSS:"f",mSN:"f",mSS:"m",fDeDi:"m",fDeDe:"f",mDeDi:"f",mDeDe:"m"};
    for (const {selections:s,label} of types) {
        const first = firsts[s.oiOe + s.diDe];
        const second = first === s.cb ? s.sp : s.cb;
        const last = s.special[1];
        const third = [..."CBSP"].find(a=>![first,second,last].includes(a));
        assert.equal(new Set([first,second,third,last]).size,4);
        const stack = first + second + "/" + third + s.special;
        const pair = (s.fSmS[0] + s.fDeMDe[0]).toUpperCase();
        const functions = [
            [prefixes[s.fSmS+s.ns],s.ns,s.oiOe[1]],
            [prefixes[s.fDeMDe+s.diDe],s.ft,s.diDe[1]]
        ];
        if (s.od === "D") functions.reverse();
        const social = {"#1#2":"#1","#4#2":"#2","#1#3":"#3","#4#3":"#4"}[s.numOneFour+s.numTwoThree];
        const expected = [
            pair+" "+functions.map(([,l,d])=>l+d).join("/")+" "+stack,
            functions.map(f=>f.join("")).join("/")+" "+second+"/"+third,
            functions.map(([m,l])=>m+l).join("/")+" "+stack,
            s.od+" "+pair+" "+functions.map(([,l])=>l).join("")+" "+stack
        ];
        for (const [i,mode] of modes.entries()) assert.equal(result.text(s,mode),expected[i]+" "+social);
        assert.equal(label,expected[0]+" "+social);
    }
});

test("social type shows #x until both coins are resolved", () => {
    for (const mode of modes) {
        for (const drive of [undefined,"__mid_center__","#1","#4"]) {
            for (const focus of [undefined,"__mid_center__","#2","#3"]) {
                const s = {numOneFour:drive,numTwoThree:focus};
                const expected = {"#1#2":"#1","#4#2":"#2","#1#3":"#3","#4#3":"#4"}[drive+focus];
                const value = result.text(s,mode);
                assert.equal(value.match(/#.*/)?.[0], expected || "#x");
            }
        }
        for (const key of Object.keys(example)) {
            const partial = {...example};
            delete partial[key];
            const value = result.text(partial,mode);
            assert.doesNotMatch(value,/undefined|null|NaN/);
            assert.ok(value.endsWith(key.startsWith("num") ? " #x" : " #4"));
        }
    }
    assert.equal(result.published({revealed_type:"XX Xx/Xx XX/X(X) #x"}),"XX Xx/Xx XX/X(X) #x");
    assert.equal(result.published({revealed_type:"FF Se/Fi CP/S(B) #1-#4"}),"FF Se/Fi CP/S(B) #x");
    for (const mode of modes) {
        const legacy = Object.freeze({...example, oiOe:"__mid_right__", diDe:"__mid_left__", numOneFour:"__mid_center__"});
        assert.equal(result.text(legacy,mode), result.text(example,mode).replace("#4","#x"));
    }
});

test("partial results keep known directions and unresolved order", () => {
    const s = {oiOe:"Oe",diDe:"Di",fDeMDe:"mDe",sp:"P"};
    assert.equal(result.text(s,"standard"),"XM Oe↔Di CP/X(X) #x");
    assert.equal(result.text(s,"functions"),"xOe↔fDi P/X #x");
    assert.equal(result.text(s,"letters"),"xX↔fX CP/X(X) #x");
    assert.equal(result.text(s,"axes"),"X XM XX CP/X(X) #x");
});
