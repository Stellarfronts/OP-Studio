const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const read = file => fs.readFileSync(require.resolve("../js/" + file), "utf8");
const source = read("script.js");
const {library, emblems, coins} = vm.runInNewContext([
    read("personality.js"), read("emblems.js"),
    source.slice(source.indexOf("const DEFAULT_COIN_DEFS"),source.indexOf("let viewMode")),
    source.slice(source.indexOf("function filterTypesBySelections("),source.indexOf("function renderPersonality(")),
    "({library:generateTypeLibrary(),emblems:personalityEmblems,coins:DEFAULT_COIN_DEFS})"
].join("\n"),{localStorage:{getItem:()=>null}});

for (const style of emblems.styles) {
    test(style + " draws every engine type uniquely and deterministically", () => {
        const drawings = new Set();
        for (const {selections} of library) {
            const svg = emblems.svg(Object.freeze(selections),style);
            assert.equal(svg,emblems.svg(Object.fromEntries(Object.entries(selections).reverse()),style));
            drawings.add(svg);
        }
        assert.equal(library.length,2048);
        assert.equal(drawings.size,library.length);
    });
    test(style + " has a distinct visible layer for each side and blank", () => {
        const blank = emblems.svg({},style);
        for (const {id,options} of coins) {
            const variants = new Set([blank]);
            for (const {value} of options) variants.add(emblems.svg({[id]:value},style));
            assert.equal(variants.size,options.length+1,id);
        }
        assert.equal(emblems.svg({od:"__mid_left__"},style),emblems.svg({od:"O"},style));
        assert.equal(emblems.svg({od:"__mid_center__"},style),blank);
    });
}
