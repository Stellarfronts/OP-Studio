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

const stats = vm.runInNewContext([
    source,fs.readFileSync(require.resolve("../js/personality.js"),"utf8"),
    fs.readFileSync(require.resolve("../js/tag-stats.js"),"utf8"),"tagStats"
].join("\n"),{localStorage:{getItem:()=>null}});

test("typing titles can be suggested without creating multiple tags", () => {
    assert.equal(tags.titleTag("  Lee,   Jordan "), "Lee Jordan");
    assert.equal(tags.titleTag(""), "");
});

test("comparison excludes the current publication and groups exact tags once per public typing", () => {
    const row = (id,tags,visibility="public") => ({id, tags, visibility});
    const sample = stats.sample([
        row(1,["Singer"]), row(2,["Singer","singer","Actor"]), row(2,["Singer"]),
        row(3,["Singer-songwriter"]), row(4,["Singer"],"private"), row(5,["Singer"],"unlisted"),
        row(6,undefined), row(7,["#Singer"])
    ], "1");
    assert.deepEqual(Array.from(sample(), r => r.id), [2,3,6,7]);
    assert.deepEqual(Array.from(sample("SINGER"), r => r.id), [2,7]);
    assert.equal(sample("actor").length,1);
    assert.equal(sample("no matches").length,0);
});
test("statistics group exact public tags once per typing and exclude unlisted entries",()=>{
    const row = (id,tags,visibility="public")=>({id,visibility,data:{tags}});
    const groups=stats.categories([
        row(1,["Singer"," #singer ", "Actor"]),row(1,["Singer"]),row(2,["SINGER"]),
        row(3,["Singer-songwriter"]),row(4,["Singer","Secret"],"unlisted"),
        row(5,["Singer"],"private"),row(6,undefined),{data:{tags:["Singer"]}}
    ]);
    assert.equal(groups.size,3);
    assert.equal(groups.get("singer").entries.length,2);
    assert.equal(groups.get("actor").entries.length,1);
    assert.equal(groups.has("secret"),false);
});
test("coin percentages use only valid choices per coin, including legacy and social selections",()=>{
    const rows=[{od:"O",special:"(S)",numOneFour:"#4"},{od:"__mid_left__",numTwoThree:"#2"},{od:"D"},{od:"__mid_center__"},{od:"?"}];
    const entries=stats.categories(rows.map(selections=>({visibility:"public",data:{selections,tags:["Actor"]}}))).get("actor").entries;
    const coins=stats.breakdown(entries);
    assert.equal(coins.length,12);
    const coin=id=>coins.find(c=>c.id===id);
    assert.equal(coin("od").total,3);
    assert.equal(coin("od").missing,2);
    assert.equal(coin("od").choices[0].percent,66.7);
    assert.equal(coin("sp").choices[0].percent,null);
    assert.equal(coin("special").choices.find(c=>c.label==="(S)").count,1);
    assert.equal(coin("numOneFour").choices.find(c=>c.label==="External").percent,100);
    assert.equal(coin("numTwoThree").choices.find(c=>c.label==="Generalize").count,1);
});
