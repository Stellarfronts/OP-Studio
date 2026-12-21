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

test("White is the initial background and the former default remains selectable as Cream", () => {
    const store = new Map();
    const {controls, theme, choose} = page(store);
    assert.equal(controls.themePack.value, "original");
    assert.equal(theme.backdrop("page", false), "original");
    choose("default");
    assert.equal(page(store).theme.backdrop("page", false), "theme");
});

test("unrecognized packs fall back without rewriting saved choices or workspace data", () => {
    const store = new Map([["opsThemePack","unknown"],["opsTypingTemplatesGuest","private"]]);
    const before = new Map(store);
    const {root,result,theme} = page(store);
    assert.equal(root.dataset.pack,undefined);
    assert.equal(theme.get("font"),"default");
    assert.equal(result.format,"standard");
    assert.deepEqual(store,before);
});

test("settings save immediately without confirmation controls", () => {
    const store = new Map();
    const {choose,theme,result,controls} = page(store);
    choose("ink");
    theme.set("font","hand");
    result.configure("axes",false);
    const reload = page(store);
    assert.equal(reload.controls.themePack.value,"ink");
    assert.equal(reload.theme.get("font"),"hand");
    assert.equal(reload.result.format,"axes");
    for (const id of ["packActions","packApply","packCancel","royalDecor"]) assert.equal(controls[id],undefined);
});

test("explicit defaults override pack preferences independently across reload and reset", () => {
    const store = new Map([["opsFont","default"],["opsResultColors","false"],
        ["opsDecorativeLighting","off"],["opsDarkMode","true"]]);
    const first = page(store);
    first.choose("ink");
    const {theme,result,controls,choose} = page(store);
    assert.equal(theme.get("font"),"default");
    assert.equal(theme.get("lighting"),"off");
    assert.equal(result.format,"standard");
    assert.equal(result.colors,false);
    result.configure("functions",false);
    choose("cards");
    result.configure("axes",true);
    assert.equal(result.colors,true);
    assert.equal(page(store).result.colors,true);
    choose("default");
    assert.equal(page(store).result.format,"axes");
    assert.equal(store.get("opsThemePack"),"default");
    assert.equal(page(store).theme.get("lighting"),"off");
});

test("Glass and Heritage apply to both highlight surfaces and persist", () => {
    const store = new Map();
    const {controls,root,choose} = page(store);
    assert.equal(root.dataset.highlights,"glass");
    assert.equal(controls.glassHighlights.checked,true);
    for (const style of ["heritage","glass"]) {
        const button=controls[style+"Highlights"];
        button.checked=true;
        button.onchange();
        const reload=page(store);
        assert.equal(reload.root.dataset.highlights,style);
        assert.equal(reload.controls[style+"Highlights"].checked,true);
    }
    choose("ink");
    controls.heritageHighlights.checked=true;
    controls.heritageHighlights.onchange();
    assert.equal(page(store).root.dataset.highlights,"heritage");
});

test("only matching legacy Heritage choices carry over", () => {
    const store=new Map([["opsCoinColor","true"],["opsCoinPalette","forest"],["opsNotePalette","heritage"]]);
    assert.equal(page(store).root.dataset.highlights,"glass");
    store.set("opsCoinPalette","heritage");
    const {root,controls}=page(store);
    assert.equal(root.dataset.highlights,"heritage");
    controls.glassHighlights.checked=true;
    controls.glassHighlights.onchange();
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
    choose("cards");
    assert.equal(root.dataset.progress,"brass");
});

test("coordinated packs save immediately without erasing user overrides", () => {
    const store = new Map();
    const {theme,choose,controls,root}=page(store);
    theme.set("emblem","ancient");
    for (const [name,background,nav] of [
        ["cards","ivory","royal"],["ink","ink","theme"],["original","original","theme"]
    ]) {
        choose(name);
        assert.equal(root.dataset.finish,name==="original" ? undefined : name);
        assert.equal(theme.backdrop("page",false),background);
        assert.equal(theme.backdrop("nav",false),nav);
        assert.equal(theme.get("emblem"),"ancient");
        assert.equal(page(store).controls.themePack.value,name);
    }
    choose("ink");
    const reload=page(store);
    assert.equal(reload.root.dataset.finish,"ink");
    assert.equal(reload.theme.backdrop("page",true),"ink");
    store.set("opsSurfaceFinish","royal");
    assert.equal(page(store).root.dataset.finish,"ink");
    assert.equal(reload.theme.backdrop("nav",false),"theme");
});

test("photo icons persist across themes and old royal decoration settings stay off", () => {
    const store = new Map([["opsRoyalDecor","true"]]);
    const {controls, choose, root} = page(store);
    assert.equal(root.dataset.headerIcons, "glass");
    assert.equal(controls.headerIcons.value, "glass");
    controls.headerIcons.value = "photos";
    controls.headerIcons.onchange();
    for (const name of ["cards", "ink", "original", "default"]) {
        choose(name);
        const reload = page(store);
        assert.equal(reload.root.dataset.background, name);
        assert.equal(reload.root.dataset.headerIcons, "photos");
        assert.notEqual(reload.root.dataset.royalDecor, "true");
    }
    for (const style of ["mono", "glass", "classic"]) {
        controls.headerIcons.value = style;
        controls.headerIcons.onchange();
        assert.equal(page(store).root.dataset.headerIcons, style);
    }
});

test("retired Scarlet Conservatory falls back to White", () => {
    const {controls, theme} = page(new Map([["opsThemePack", "scarlet"]]));
    assert.equal(controls.themePack.value, "original");
    assert.equal(theme.backdrop("page", false), "original");
});

test("backgrounds and packs save immediately and ignore retired uploads", () => {
    const store = new Map([["ops.backgrounds.v1.light.page", JSON.stringify({name:"pine"})]]);
    const {choose,controls,theme,root} = page(store);
    assert.equal(controls.themePack.value,"pine");
    choose("ink");
    assert.equal(page(store).theme.backdrop("page",false),"ink");
    choose("stars");
    assert.equal(root.dataset.finish,undefined);
    assert.equal(root.dataset.pack,undefined);
    assert.equal(theme.backdrop("page",true),"stars");
    assert.equal(page(store).theme.backdrop("page",true),"stars");
    choose("custom");
    assert.equal(page(store).theme.backdrop("page",false),"stars");
    choose("default");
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
