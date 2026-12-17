const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const js = name => fs.readFileSync(require.resolve("../js/" + name + ".js"),"utf8");
const source = js("script");
const {insights, result, library} = vm.runInNewContext([
    js("personality"), js("insights"),
    source.slice(source.indexOf("const DEFAULT_COIN_DEFS"), source.indexOf("let viewMode")),
    source.slice(source.indexOf("function filterTypesBySelections("),source.indexOf("function renderPersonality(")),
    "({insights:typingInsights, result:personalityResult, library:generateTypeLibrary()})"
].join("\n"), {localStorage:{getItem:()=>null}});

const example = {od:"O", oiOe:"Oe", diDe:"Di", ns:"S", ft:"F", cb:"C", sp:"P",
    special:"(B)", fSmS:"fS", fDeMDe:"fDe", numOneFour:"#4", numTwoThree:"#3"};
const describe = selections => insights.describe({selections},library);

test("complete stacks, responsibilities and activation across the engine", () => {
    const pair = {C:["Oe","Di"],B:["Oi","De"],P:["Oe","De"],S:["Oi","Di"]};
    for (const {selections} of library) {
        const m = describe(selections);
        assert.equal(m.count,1);
        assert.ok(m.complete);
        assert.equal(new Set(m.slots).size,4);
        assert.equal(m.slots[0],m.roles[0][0]);
        assert.equal(m.slots[3],m.roles[0][1]);
        assert.ok(m.slots.every((fn,i) => !i || fn[1] !== m.slots[i-1][1]));
        const once = pair[m.stack[3]];
        const twice = ["Oi","Oe","Di","De"].filter(k => !once.includes(k));
        assert.equal(m.activation.functions.length,2);
        for (const key of twice) assert.ok(m.activation.functions.includes(m.functions[key]));
        assert.equal(m.activation.animal, {C:"Blast",B:"Consume",S:"Play",P:"Sleep"}[m.stack[3]]);
        assert.equal(m.activation.dominant, "CB".includes(m.stack[3]) ? "Energy" : "Information");
    }
});

test("partial and incompatible results avoid unsupported conclusions", () => {
    const m = describe({ns:"S", numOneFour:"#4", numTwoThree:"__mid_center__"});
    assert.equal(m.social,"");
    assert.equal(m.roles.length,0);
    assert.equal(m.slots.length,0);
    assert.equal(m.activation,undefined);
    assert.equal(m.patterns.length,1);
    assert.equal(insights.comparisons(m,library).length,0);
    assert.equal(m.stack.join(""),"XXXX");
    assert.equal(describe({oiOe:"Oe",diDe:"Di"}).stack.join(""),"CXXX");
    const invalid = describe({...example,cb:"B"});
    assert.equal(invalid.valid,false);
    assert.equal(invalid.activation,undefined);
    assert.equal(invalid.complete,false);
});

test("custom definitions and contextual hints work without mutating selections", () => {
    const template = {selections:Object.freeze({...example}), coins:[
        {id:"ns",options:[{value:"S",definition:"My exact definition"}]}
    ]};
    const m = insights.describe(template,library);
    assert.ok(insights.hint(m,"ns").lines[0].includes("My exact definition"));
    assert.equal(m.slots.join(" "), "Se Fi Te Ni");
    assert.equal(m.stack.join(""),"CPSB");
    for (const mode of ["standard","functions","letters","axes"]) {
        for (const part of result.parts(example,mode).filter(p=>p.topic)) {
            const hint = insights.hint(m,part.topic);
            assert.ok(hint.title && hint.lines.length);
        }
    }
    const [near,far] = insights.comparisons(m,library);
    assert.ok(near.every(n => n.distance === 1));
    assert.ok(far.every(n => n.distance === 12));
});

test("only unique, complete, visible public records count and wording requires independent publishers", () => {
    const row = {id:1,visibility:"public",user_id:"a",selections:example,notes:"Processing alone."};
    const rows = [row,row,{...row,id:2},{...row,id:3,visibility:"unlisted",user_id:"b"},
        {...row,id:4,visibility:undefined},{...row,id:5,selections:{od:"O"}},
        {...row,id:6,selections:{...example,cb:"B"}},
        {...row,id:7,selections:{...example,od:"D"},user_id:"c"}];
    const m = describe(example);
    const data = insights.statistics(m,rows,library);
    assert.equal(data.total,3);
    assert.equal(data.matched,2);
    assert.equal(data.repeated.length,0);
    const partial = insights.statistics(describe({ns:"S"}),rows,library);
    assert.equal(partial.matched,3);
    assert.equal(partial.repeated[0][0],"processing alone");
    assert.equal(partial.repeated[0][1],2);
    assert.equal(insights.statistics(m,[],library).total,0);
});
