const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../js/portraits.js"),"utf8");
function model(fetch) {
    return vm.runInNewContext(source + "\nportraits", {URL,URLSearchParams,fetch,setTimeout});
}
const api = model();
const name = "Test Person";
const person = {birth:api.dateParts("+1990-06-15T00:00:00Z")};
function file(title, date, description = "") {
    return {title:title + (date ? " " + date : ""),description,source:"flickr",width:800,height:1000,
        url:"https://live.staticflickr.com/1/example.jpg",foreign_landing_url:"https://www.flickr.com/photos/example/1",
        creator:"<a>Example photographer</a>",license:"by",license_version:"4.0"};
}
const match = (title,date,desc,mode="neutral") => api.candidate(file(title,date,desc), name, person,mode);

test("screen dated photos against the birthday, including old photos uploaded later", () => {
    assert.equal(match(name,"2008-06-14"),null);
    assert.ok(match(name,"2008-06-15"));
    assert.equal(match(name+" 2005","2021-01-01"),null);
    assert.equal(match(name+" 20050121","2021-01-01"),null);
    assert.equal(match(name,"2019-01-01","Photographed in 2007"),null);
    assert.equal(match(name+" aged 16"),null);
    assert.equal(match(name,undefined,"17-year-old"),null);
    assert.equal(api.adultWindow(null,{year:2020}),"unknown");
    assert.equal(api.adultWindow(person.birth,null),"unknown");
    assert.ok(match(name,"2015").score > match(name,"2030").score);
    assert.ok(match(name,"2015").score > match(name).score);
});

test("name, source, media type, creator and license handling", () => {
    assert.equal(match("Another Person"),null);
    assert.equal(match(name+" portrait practice"),null);
    const invalid = file(name,"2015");
    invalid.url = "https://live.staticflickr.com.example.com/image.jpg";
    assert.equal(api.candidate(invalid,name,person,"neutral"),null);
    const suggestion = match(name,"2015");
    assert.equal(suggestion.author,"Example photographer");
    assert.equal(suggestion.license,"CC BY 4.0");
    assert.ok(suggestion.source.startsWith("https://www.flickr.com/photos/"));
});

test("each preset promotes corresponding descriptions", () => {
    for (const [mode,word] of Object.entries({neutral:"neutral front facing",profile:"side profile",
        smile:"smiling"})) {
        assert.ok(match(name,"2015",word,mode).score > match(name,"2015","",mode).score);
    }
    assert.ok(match(name,"2015").score > match(name,"2015","sunglasses").score);
});

test("matching underage biography stops before Commons image retrieval", async () => {
    const requests = [];
    const provider = model(async (url,opts) => {
        requests.push(new URL(url).hostname);
        assert.equal(opts.credentials,"omit");
        return {ok:true,json:async()=>requests.length===1 ?
            {query:{pages:[{title:name,pageprops:{wikibase_item:"Q123"}}]}} :
            {claims:{P569:[{mainsnak:{datavalue:{value:{precision:11,time:"+2020-01-01T00:00:00Z"}}}}]}}};
    });
    const result = await provider.search(name,"neutral",new AbortController().signal);
    assert.deepEqual(requests,["en.wikipedia.org","www.wikidata.org"]);
    assert.equal(result.blocked,true);
    assert.equal(result.items.length,0);
});

test("unavailable birth lookup leaves age unknown and rate limiting stops requests", async () => {
    let requests = 0;
    const provider = model(async url => {
        requests++;
        if (url.includes("wikipedia.org")) throw new Error("offline");
        assert.equal(new URL(url).searchParams.get("q"), requests === 2 ? name+" young" : name);
        return {ok:true,json:async()=>({results:[file(name,"2010")]})};
    });
    const result = await provider.search(name,"young",new AbortController().signal);
    assert.equal(requests,3); // Biography, young query and name-only fallback.
    assert.equal(result.items.length,1);
    assert.equal(result.person.birth,undefined);
    const limited = model(async()=>({ok:false,status:429}));
    await assert.rejects(limited.search(name,"neutral",new AbortController().signal),/429/);
});

test("Flickr results prefer detail and exclude sensitive or no-derivatives photos", () => {
    const photo = file(name + " portrait", "2017");
    const candidate = overrides => api.candidate({...photo,...overrides},name,person,"neutral");
    assert.ok(candidate({width:1800,height:2100}).score > candidate({width:300,height:350}).score);
    for (const overrides of [{license:"by-nd"},{sensitive:true},{mature:true},{source:"wikimedia"}]) {
        assert.equal(candidate(overrides),null);
    }
});

test("portrait presets add only the selected words", () => {
    assert.deepEqual(Object.keys(api.presets),["neutral","young","profile","smile","hair"]);
    assert.equal(api.queryFor(" Test   Person "), "Test Person");
    assert.equal(api.queryFor(name,"neutral"), "Test Person expressionless");
    assert.equal(api.queryFor(name,"young"), "Test Person young");
    assert.equal(api.queryFor(name,"profile"), "Test Person side profile");
    assert.equal(api.queryFor(name,"smile"), "Test Person smiling");
    assert.equal(api.queryFor(name,"hair"), "Test Person long hair");
});
