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

test("coin palette and royal decoration preferences persist independently", () => {
    const store = new Map();
    const {controls,root} = page(store);
    assert.equal(root.dataset.coinPalette, "forest");
    controls.royalDecor.checked = false;
    controls.royalDecor.onchange();
    assert.equal(root.dataset.coinPalette, "forest");
    assert.equal(root.dataset.coinColor,"false");
    assert.equal(controls.coinPalette.value,"none");
    assert.equal(controls.notePalette.value,"heritage");
    for (const value of ["none","heritage"]) {
        controls.notePalette.value=value;
        controls.notePalette.onchange();
        const reload=page(store);
        assert.equal(reload.root.dataset.notePalette,value);
        assert.equal(reload.controls.coinPalette.value,"none");
    }
    controls.coinPalette.value = "none";
    controls.coinPalette.onchange();
    assert.equal(page(store).controls.coinPalette.value,"none");
    for (const palette of ["forest","heritage"]) {
        controls.coinPalette.value = palette;
        controls.coinPalette.onchange();
        const reload = page(store);
        assert.equal(reload.controls.coinPalette.value, palette);
        assert.equal(reload.controls.notePalette.value,"heritage");
        assert.equal(reload.root.dataset.coinColor, "true");
        assert.equal(reload.controls.royalDecor.checked, false);
    }
    store.set("opsNotePalette","forest");
    assert.equal(page(store).controls.notePalette.value,"heritage");
    for (const old of ["classic","alternating"]) {
        store.set("opsCoinPalette",old);
        assert.equal(page(store).controls.coinPalette.value,"none");
    }
});

test("legacy film preferences leave the standard divider intact", () => {
    const {root} = page(new Map([["opsFilmIntensity","decorative"]]));
    assert.equal(root.dataset.film, undefined);
});

test("retired jewelry and tint overrides leave pack styling intact", () => {
    const {theme,choose,root,controls} = page(new Map([["opsJewelLevel","ornate"],["opsProgressTint","ice"]]));
    assert.equal(theme.get("jewelLevel"),"off");
    assert.equal(root.dataset.progress,"star");
    assert.equal(controls.jewelLevel,undefined);
    assert.equal(controls.progressStyle,undefined);
    choose("gothic");
    assert.equal(theme.get("jewelDesign"),"cross");
    choose("scarlet");
    assert.equal(root.dataset.progress,"brass");
});

test("coordinated packs preview and apply without erasing user overrides", () => {
    const store = new Map();
    const {theme,choose,controls,root}=page(store);
    theme.set("emblem","ancient");
    const before = new Map(store);
    for (const [name,background,nav] of [
        ["scarlet","ivory","velvet"],["cards","forest","royal"],["institute","ivory","theme"],["royal","satin","royal"],
        ["equestrian","ivory","forest"],["gothic","satin","satin"],["pearl","pearl","water"]
    ]) {
        choose(name);
        assert.equal(root.dataset.finish,name);
        assert.equal(theme.backdrop("page",false),background);
        assert.equal(theme.backdrop("nav",false),nav);
        assert.equal(theme.get("emblem"),"ancient");
        assert.deepEqual(store,before);
        controls.packCancel.onclick();
        assert.equal(root.dataset.finish,undefined);
    }
    choose("institute");
    controls.packApply.onclick();
    const reload=page(store);
    assert.equal(reload.root.dataset.finish,"institute");
    assert.equal(reload.theme.backdrop("page",true),"forest");
    store.set("opsSurfaceFinish","royal");
    assert.equal(page(store).root.dataset.finish,"institute");
    assert.equal(reload.theme.backdrop("nav",false),"theme");
});

test("Scarlet Conservatory previews its key and light without changing saved preferences", () => {
    const store = new Map();
    const {choose,controls,theme} = page(store);
    choose("scarlet");
    assert.equal(theme.get("jewelDesign"), "key");
    assert.equal(theme.get("jewelMetal"), "gold");
    assert.equal(theme.get("lighting"), "medium");
    assert.equal(theme.backdrop("page",true), "royal");
    assert.equal(store.size,0);
    controls.packCancel.onclick();
    assert.equal(theme.get("jewelLevel"), "off");
    assert.equal(theme.get("lighting"), "off");
});
