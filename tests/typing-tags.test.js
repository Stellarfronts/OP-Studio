const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require.resolve("../js/typing-tags.js"), "utf8");
const tags = vm.runInNewContext(source + "\ntypingTags");

test("typing tags keep custom labels and remove empty or repeated suggestions", () => {
    assert.deepEqual(Array.from(tags.clean([" Singer ", "singer", "#Artist", "Weekly  Typing Class", null, "", "Film editor"])),
        ["Singer", "Artist", "Weekly Typing Class", "Film editor"]);
});

test("tag search accepts partial words, case changes and older untagged publications", () => {
    const typing = {data:{tags:["Weekly Typing Class", "Singer"]}};
    assert.equal(tags.matches(typing, "typing class"), true);
    assert.equal(tags.matches(typing, "#SINGER"), true);
    assert.equal(tags.matches(typing, "political"), false);
    assert.equal(tags.matches({}, "singer"), false);
});
