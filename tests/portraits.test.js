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
    return {title:"File:"+title+".jpg",imageinfo:[{
        mime:"image/jpeg",width:800,height:1000,
        thumburl:"https://upload.wikimedia.org/example.jpg",
        extmetadata:{DateTimeOriginal:{value:date},ImageDescription:{value:description},
            Artist:{value:"<a>Example photographer</a>"},LicenseShortName:{value:"CC BY 4.0"}}
    }]};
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
    invalid.imageinfo[0].thumburl = "https://upload.wikimedia.org.example.com/image.jpg";
    assert.equal(api.candidate(invalid,name,person,"neutral"),null);
    const suggestion = match(name,"2015");
    assert.equal(suggestion.author,"Example photographer");
    assert.equal(suggestion.license,"CC BY 4.0");
    assert.ok(suggestion.source.startsWith("https://commons.wikimedia.org/wiki/File:"));
});

test("each preset promotes corresponding descriptions", () => {
    for (const [mode,word] of Object.entries({neutral:"neutral front facing",profile:"side profile",
        three:"three-quarter",smile:"smiling",interview:"interview"})) {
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
        return {ok:true,json:async()=>({query:{pages:[file(name,"2010")]}})};
    });
    const result = await provider.search(name,"neutral",new AbortController().signal);
    assert.equal(requests,2);
    assert.equal(result.items.length,1);
    assert.equal(result.person.birth,undefined);
    const limited = model(async()=>({ok:false,status:429}));
    await assert.rejects(limited.search(name,"neutral",new AbortController().signal),/429/);
});
