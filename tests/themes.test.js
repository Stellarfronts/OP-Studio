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
    choose("scarlet");
    assert.equal(result.format,"standard");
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
    first.choose("scarlet");
    first.controls.packApply.onclick();
    const {theme,result,controls,choose} = page(store);
    assert.equal(theme.get("font"),"default");
    assert.equal(theme.get("lighting"),"off");
    assert.equal(result.format,"standard");
    assert.equal(result.colors,false);
    result.configure("functions",false);
    choose("cards");
    result.configure("axes",true);
    assert.equal(result.colors,true);
    controls.packCancel.onclick();
    assert.equal(result.colors,false);
    choose("default");
    controls.packApply.onclick();
    assert.equal(page(store).result.format,"functions");
    assert.equal(store.get("opsThemePack"),"default");
    assert.equal(page(store).theme.get("lighting"),"off");
});

test("Glass and Heritage apply to both highlight surfaces and persist", () => {
    const store = new Map();
    const {controls,root,choose} = page(store);
    assert.equal(root.dataset.highlights,"glass");
    assert.equal(controls.glassHighlights.checked,true);
    controls.royalDecor.checked=false;
    controls.royalDecor.onchange();
    for (const style of ["heritage","glass"]) {
        const button=controls[style+"Highlights"];
        button.checked=true;
        button.onchange();
        const reload=page(store);
        assert.equal(reload.root.dataset.highlights,style);
        assert.equal(reload.controls[style+"Highlights"].checked,true);
        assert.equal(reload.controls.royalDecor.checked,false);
    }
    choose("ink");
    controls.heritageHighlights.checked=true;
    controls.heritageHighlights.onchange();
    controls.packCancel.onclick();
    assert.equal(root.dataset.highlights,"glass");
});

test("only matching legacy Heritage choices carry over", () => {
    const store=new Map([["opsCoinColor","true"],["opsCoinPalette","forest"],["opsNotePalette","heritage"]]);
    assert.equal(page(store).root.dataset.highlights,"glass");
    store.set("opsCoinPalette","heritage");
    const {root,controls}=page(store);
    assert.equal(root.dataset.highlights,"heritage");
    controls.glassHighlights.checked=true;
    controls.glassHighlights.onchange();
    controls.packApply.onclick();
    assert.equal(page(store).root.dataset.highlights,"glass");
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
    for (const retired of ["sample","pearl","gothic","royal","institute","equestrian"]) {
        assert.equal(page(new Map([["opsThemePack",retired]])).root.dataset.pack,undefined);
    }
    choose("scarlet");
    assert.equal(root.dataset.progress,"brass");
});

test("coordinated packs preview and apply without erasing user overrides", () => {
    const store = new Map();
    const {theme,choose,controls,root}=page(store);
    theme.set("emblem","ancient");
    const before = new Map(store);
    for (const [name,background,nav] of [
        ["scarlet","ivory","velvet"],["cards","ivory","royal"],["ink","ink","theme"],["original","original","theme"]
    ]) {
        choose(name);
        assert.equal(root.dataset.finish,name==="original" ? undefined : name);
        assert.equal(theme.backdrop("page",false),background);
        assert.equal(theme.backdrop("nav",false),nav);
        assert.equal(theme.get("emblem"),"ancient");
        assert.deepEqual(store,before);
        controls.packCancel.onclick();
        assert.equal(root.dataset.finish,undefined);
    }
    choose("ink");
    controls.packApply.onclick();
    const reload=page(store);
    assert.equal(reload.root.dataset.finish,"ink");
    assert.equal(reload.theme.backdrop("page",true),"ink");
    store.set("opsSurfaceFinish","royal");
    assert.equal(page(store).root.dataset.finish,"ink");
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

test("backgrounds and packs share preview, apply, cancel and reset", () => {
    const store = new Map([["ops.backgrounds.v1.light.page", JSON.stringify({name:"pine"})]]);
    const {choose,controls,theme,root} = page(store);
    assert.equal(controls.themePack.value,"pine");
    choose("ink");
    controls.packApply.onclick();
    assert.equal(page(store).theme.backdrop("page",false),"ink");
    choose("stars");
    assert.equal(root.dataset.finish,undefined);
    assert.equal(root.dataset.pack,undefined);
    assert.equal(theme.backdrop("page",true),"stars");
    controls.packCancel.onclick();
    assert.equal(root.dataset.finish,"ink");
    choose("custom");
    controls.packApply.onclick();
    assert.equal(page(store).theme.backdrop("page",false),"custom");
    choose("default");
    controls.packApply.onclick();
    assert.equal(page(store).theme.backdrop("page",false),"theme");
});

test("Playing Cards uses charcoal at night and White keeps its own background", () => {
    const {choose,theme,controls}=page(new Map());
    choose("cards");
    assert.equal(theme.backdrop("page",true),"charcoal");
    choose("original");
    assert.equal(theme.backdrop("page",true),"original");
    assert.equal(controls.packDefaults,undefined);
});
