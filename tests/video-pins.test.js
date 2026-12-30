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

test("pasted links resolve to YouTube titles without editing published pins", async () => {
    for (const published of [false,true]) {
        const url = "https://youtu.be/" + id + "?t=45";
        const template = {id:"one",youtube:{videoId:id},pinnedVideos:published?[{videoId:id,title:url}]:[]};
        const element = () => ({append(){},replaceChildren(){},setAttribute(){},querySelector:()=>({})});
        const pin = element();
        let saves = 0, requests = 0;
        const ctx = {
            viewMode:published, readOnlyMode:published, workspaceLoading:false,
            youtubePlayer:{getVideoData:()=>({video_id:id,title:url})},
            getActiveTemplate:()=>template, saveTypingEdit:()=>saves++, Image:class {},
            fetch:async () => { requests++; return {ok:true,json:async()=>({title:"Interview highlights"})}; },
            document:{getElementById:key=>key==="pinVideo"?pin:element(),createElement:element,createTextNode:String}
        };
        const api = vm.runInNewContext(source + "\nvideoPins",ctx);
        api.setup();
        if (published) api.render(template);
        else pin.onclick();
        await new Promise(resolve=>setImmediate(resolve));
        assert.equal(api.list(template)[0].title,"Interview highlights");
        assert.equal(requests,1);
        assert.equal(template.pinnedVideos[0].title,published ? url : "Interview highlights");
        if (published) assert.equal(saves,0);
    }
});
