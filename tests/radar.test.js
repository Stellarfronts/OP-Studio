const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../js/script.js"), "utf8");

test("radar tracks narrowing and widening without moving surviving types", () => {
    const dots = {replaceChildren(...nodes) { this.nodes = nodes; }};
    const radar = {querySelector: () => dots};
    const document = {
        getElementById: () => radar,
        createElementNS: () => ({setAttribute(key, value) { this[key] = value; }})
    };
    const render = vm.runInNewContext(source.slice(source.indexOf("const radarSlots"), source.indexOf("function render() {")) + "renderTypeRadar", {document});
    const types = Array.from({length:32}, (_,id) => ({id}));
    render(types.slice(0,16));
    const {cx,cy} = dots.nodes[7];
    render([types[7]]);
    assert.equal(dots.nodes[0].cx, cx);
    assert.equal(dots.nodes[0].cy, cy);
    for (const count of [0,1,2,4,8,12,16,17,32,8,1,0]) {
        render(types.slice(0,count));
        assert.equal(radar.hidden, count === 0 || count > 16);
        assert.equal(dots.nodes.length, count > 16 ? 0 : count);
        assert.equal(new Set(dots.nodes.map(n => [n.cx,n.cy].join())).size, dots.nodes.length);
    }
});
