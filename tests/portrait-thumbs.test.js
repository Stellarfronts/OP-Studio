const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("js/portrait-thumbs.js", "utf8");
const thumbs = vm.runInNewContext(source + "\nportraitThumbs");

test("photo credits allow new Flickr links and existing Commons links", () => {
    assert.equal(thumbs.isPhotoSource("https://www.flickr.com/photos/example/123"), true);
    assert.equal(thumbs.isPhotoSource("https://commons.wikimedia.org/wiki/File:Example.jpg"), true);
    assert.equal(thumbs.isPhotoSource("https://www.flickr.com.example.org/photos/example/123"), false);
});

test("portrait choice survives swaps, serialization, clearing and deletion", () => {
    const a = {src:"a"}, b = {src:"b"}, c = {src:"c"};
    const images = [a,b];
    assert.equal(thumbs.choose([]), undefined);
    assert.equal(thumbs.choose(images), a);
    thumbs.rememberOrder(images);
    images.reverse();
    images.push(c);
    thumbs.rememberOrder(images);
    images.reverse();
    assert.equal(thumbs.choose(images), a);
    thumbs.toggle(images, b);
    thumbs.toggle(images, c);
    assert.equal(b.primary, undefined);
    assert.equal(thumbs.choose(JSON.parse(JSON.stringify(images))).src, "c");
    thumbs.toggle(images, c);
    assert.equal(thumbs.choose(images), a);
    thumbs.toggle(images, c);
    images.splice(images.indexOf(c), 1);
    assert.equal(thumbs.choose(images), a);
    images.splice(images.indexOf(a), 1);
    assert.equal(thumbs.choose(images), b);
});

test("publication shares only explicitly approved photos, including on updates", async () => {
    const script = fs.readFileSync("js/script.js", "utf8");
    const template = {images:[{src:"private"}, {src:"chosen",primary:true}],publicTypingId:"id"};
    let buttons;
    const context = {
        portraitThumbs: {...thumbs, thumb:()=>null},
        viewMode:false, readOnlyMode:false, getActiveTemplate:()=>template,
        document:{getElementById:()=>({append(){}})},
        showPopup:(_,message,options)=>{buttons=options;},
        publishTyping:(visibility,typing,photos)=>photos.map(photo=>photo.src).join(",")
    };
    const choose = vm.runInNewContext(script.slice(script.indexOf("function choosePublishedPhotos"),script.indexOf("async function publishTyping")) + "choosePublishedPhotos",context);
    for (const visibility of ["public","unlisted"]) {
        choose(template, visibility);
        const [cancel, none, portrait, all] = buttons;
        assert.equal(cancel.action, undefined);
        assert.equal(none.action(), "");
        assert.equal(portrait.action(), "chosen");
        assert.equal(all.action(), "private,chosen");
    }
});
