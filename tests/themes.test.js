const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const read = file => fs.readFileSync(require.resolve("../js/" + file), "utf8");

function page(store) {
    const controls = {};
    const events = {};
    const root = {dataset: {}};
    const context = {
        localStorage: {
            getItem: k => store.get(k) ?? null,
            setItem: (k,v) => store.set(k,v),
            removeItem: k => store.delete(k)
        },
        document: {
            documentElement: root,
            addEventListener: (k,f) => { events[k] = f; },
            getElementById: id => controls[id] ??= {add() {}, classList: {contains:()=>false}}
        },
        window: {addEventListener:(k,f) => { events[k] = f; }},
        Option: class {},
        MutationObserver: class { constructor(fn) { events.close = fn; } observe() {} }
    };
    const api = vm.runInNewContext(read("themes.js") + "\n" + read("personality.js") +
        "\n({theme: studioThemes, result: personalityResult})",context);
    events.DOMContentLoaded();
    const choose = value => {
        controls.themePack.value = value;
        controls.themePack.onchange();
    };
    return {...api, controls, choose, events, root};
}

test("unrecognized packs fall back without rewriting saved choices or workspace data", () => {
    const store = new Map([["opsThemePack","unknown"],["opsTypingTemplatesGuest","private"]]);
    const before = new Map(store);
    const {root,result,theme} = page(store);
    assert.equal(root.dataset.pack,undefined);
    assert.equal(theme.get("font"),"default");
    assert.equal(result.format,"standard");
    assert.deepEqual(store,before);
});

test("preview is transient including edited defaults and cancels on close", () => {
    const store = new Map();
    const {choose,theme,events,result,controls} = page(store);
    choose("sample");
    assert.equal(result.format,"letters");
    theme.set("font","hand");
    result.configure("axes",false);
    assert.equal(store.size,0);
    events.close();
    assert.equal(theme.get("font"),"default");
    assert.equal(result.format,"standard");
    assert.equal(controls.packActions.hidden,true);
    assert.equal(store.size,0);
});

test("explicit defaults override pack preferences independently across reload and reset", () => {
    const store = new Map([["opsFont","default"],["opsResultColors","false"],
        ["opsDecorativeLighting","off"],["opsDarkMode","true"]]);
    const first = page(store);
    first.choose("sample");
    first.controls.packApply.onclick();
    const {theme,result,controls} = page(store);
    assert.equal(theme.get("font"),"default");
    assert.equal(theme.get("lighting"),"off");
    assert.equal(result.format,"letters");
    assert.equal(result.colors,false);
    result.configure("functions",false);
    controls.packDefaults.onclick();
    assert.equal(result.colors,true);
    controls.packCancel.onclick();
    assert.equal(result.colors,false);
    controls.packReset.onclick();
    controls.packApply.onclick();
    assert.equal(page(store).result.format,"functions");
    assert.equal(store.get("opsThemePack"),"default");
    controls.packDefaults.onclick();
    controls.packApply.onclick();
    assert.deepEqual([...store],[["opsDarkMode","true"],["opsThemePack","default"]]);
});
