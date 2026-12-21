const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = name => fs.readFileSync(require.resolve("../js/" + name + ".js"), "utf8");
const script = read("script");
const {previewRows, definitionCoinCount, defaults} = vm.runInNewContext([
    read("definition-preview"),
    script.slice(script.indexOf("const DEFAULT_COIN_DEFS"), script.indexOf("let viewMode")),
    "({previewRows, definitionCoinCount, defaults:DEFAULT_COIN_DEFS})"
].join("\n"));

test("published definitions follow checklist order without altering the original copy data", () => {
    const states = {id:"stateDefinitions", options:[{value:"saviorState"}, {value:"demonState"}]};
    const coins = [states, ...defaults].reverse();
    const original = JSON.stringify(coins);
    const expected = [...defaults].filter(c => c.id !== "special");
    assert.deepEqual([...previewRows(coins)], [...expected, states]);
    assert.equal(definitionCoinCount(coins), expected.length + " coins");
    assert.equal(JSON.stringify(coins), original);
});

test("legacy publications can have a single pair without state definitions", () => {
    assert.equal(definitionCoinCount([null, defaults[0], {options:[]}]), "1 coin");
});
