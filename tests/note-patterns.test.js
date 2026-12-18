const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const source = fs.readFileSync(require.resolve("../js/note-patterns.js"), "utf8");
const patterns = vm.runInNewContext(source + "\nnotePatterns");

test("published pattern input excludes type labels, category headings, and duplicate observations", () => {
    const notes = "O vs D\nFF Se/Fi CP/S(B) #4\n- Revisits the plan.\n- Revisits the plan!\nAsks for details.\nENFP\nfS/mF CP/S(B) #4";
    assert.deepEqual([...patterns.observations(notes)], ["Revisits the plan.", "Asks for details."]);
    assert.equal(patterns.observations(null).length,0);
});

test("excerpts keep the author's words and favor shared observations", () => {
    const lines = ["Wears jeans.", "Reviews the agenda before work.", "Reviews the agenda before meetings.", "Reviews the agenda before travel."];
    assert.deepEqual([...patterns.excerpts(lines)], lines.slice(1));
});

test("the browser model receives only the filtered note lines and releases its session", async () => {
    let input, destroyed = false;
    const model = {create:async () => ({
        prompt:async value => {input = JSON.parse(value); return "The notes describe repeated planning.";},
        destroy:()=>{ destroyed = true; }
    })};
    const notes = patterns.observations("Plans trips. Plans meetings. FF Se/Fi CP/S(B) #4");
    assert.equal(await patterns.summarize(model, notes, new AbortController().signal), "The notes describe repeated planning.");
    assert.deepEqual(input, ["Plans trips.", "Plans meetings."]);
    assert.ok(destroyed);
});

test("a generated type guess is discarded", async () => {
    const model = {create:async () => ({prompt:async () => "They are ENFP.",destroy(){}})};
    assert.equal(await patterns.summarize(model, ["Plans trips.", "Plans meetings."],new AbortController().signal),"");
});
