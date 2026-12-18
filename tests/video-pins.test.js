const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require.resolve("../js/video-pins.js"), "utf8");
const script = fs.readFileSync(require.resolve("../js/script.js"), "utf8");
const videoPins = vm.runInNewContext(source + "\nvideoPins");
const id = "abc123_-XYZ";

test("old typings and malformed references have no playable pins", () => {
    for (const t of [{}, {pinnedVideos:null}, {pinnedVideos:[null, {videoId:"../private"}]}])
        assert.equal(videoPins.list(t).length, 0);
});

test("public typing contains unique pins and excludes private playback and pin metadata", () => {
    const activeTemplate = {
        youtube:{videoId:"def456_-XYZ",currentTime:23},
        pinnedVideos:[{videoId:id,title:"Interview",privateData:true},{videoId:id}]
    };
    const start = script.indexOf("const typingData = structuredClone(");
    const end = script.indexOf("const revealedType", start);
    assert.ok(start >= 0 && end > start);
    const data = vm.runInNewContext(script.slice(start,end) + "typingData", {
        activeTemplate, sharedPhotos:[], tags:[], structuredClone, videoPins
    });
    assert.deepEqual(data.pinnedVideos,[{videoId:id,title:"Interview"}]);
    assert.equal("youtube" in data,false);
    activeTemplate.pinnedVideos.length = 0;
    assert.equal(data.pinnedVideos.length,1);
});

test("pinning is per typing and disabled in published views", () => {
    const pin = {setAttribute(){}, querySelector:()=>({})};
    const element = () => ({append(){},replaceChildren(){},setAttribute(){}});
    const first = {id:"one",youtube:{videoId:id}}, second = {id:"two",youtube:{videoId:id}};
    let current = first, saves = 0;
    const ctx = {
        viewMode:false, readOnlyMode:false, workspaceLoading:false, youtubePlayer:null,
        getActiveTemplate:()=>current, saveTypingEdit:()=>saves++, Image:class {},
        document:{getElementById:key=>key==="pinVideo"?pin:element(),createElement:element,createTextNode:String}
    };
    vm.runInNewContext(source + "\nvideoPins.setup()",ctx);
    pin.onclick();
    assert.equal(first.pinnedVideos[0].videoId,id);
    current = second;
    ctx.viewMode = true;
    pin.onclick();
    assert.equal(second.pinnedVideos,undefined);
    ctx.viewMode = false;
    current = first;
    pin.onclick();
    assert.equal(first.pinnedVideos.length,0);
    assert.equal(saves,2);
});
