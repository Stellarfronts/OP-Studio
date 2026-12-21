const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../js/script.js"), "utf8");

function section(start, end) {
    const a = source.indexOf(start);
    const b = source.indexOf(end, a);
    assert.ok(a >= 0 && b > a);
    return source.slice(a, b);
}

function cloud() {
    return {
        data: { templates: [{ id: "typing", title: "Original" }], folders: [], trash: [] },
        updated_at: "2025-01-01T00:00:00.000Z"
    };
}

async function device(server, cache = new Map(), indexedDB) {
    const user = { id: "account" };
    const app = vm.createContext({
        cache, indexedDB, structuredClone, crypto: require("node:crypto"), console: {warn() {}, error() {}},
        setTimeout: () => 1, clearTimeout() {}, viewMode: false, readOnlyMode: false,
        templates: [], folders: [], trash: [], darkMode: false, editingLocked: false,
        activeTemplateId: null, showTrash: false, document: {getElementById: () => null},
        normalizeTemplate: value => value, pruneTrash() {}, ensureFolders() {},
        createFolder(title) {
            const folder = { id: "recovered", title };
            app.folders.push(folder);
            return folder;
        },
        render() {}, loadYouTubeForActiveTemplate() {}, showPopup: title => app.popup = title,
        localStorage: {getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value)},
        supabaseClient: {
            auth: {getUser: () => ({data: {user}})},
            from: () => ({
                select() { return this; },
                eq(key, val) { this[key] = val; return this; },
                update(values) { this.values = values; return this; },
                async maybeSingle() {
                    if (!this.values) return { data: structuredClone({...server, syncId: server.data.syncId}) };
                    assert.equal(this.user_id, user.id);
                    if (app.offline) throw Error("offline");
                    if (app.beforeWrite) await app.beforeWrite();
                    if (this.updated_at !== server.updated_at) return { data: null };
                    Object.assign(server, this.values);
                    if (app.lostResponse) throw Error("lost response");
                    return { data: { updated_at: server.updated_at } };
                }
            })
        }
    });
    vm.runInContext([
        section("function setWorkspaceForUser(", "function resetWorkspaceMemory("),
        section("function saveTemplates()", "function moveTemplateToTrash(")
    ].join("\n"), app);
    app.setWorkspaceForUser(user);
    await app.loadTemplatesFromCloud();
    app.edit = title => {
        app.templates[0].title = title;
        app.saveTypingEdit(app.templates[0]);
    };
    return app;
}

test("full localStorage falls back to IndexedDB and restores the latest pending edit", async () => {
    const server = cloud(), cache = new Map(), records = new Map();
    const indexedDB = { open() {
        const request = { result: { transaction() {
            const tx = { objectStore: () => ({
                get: key => ({result: records.get(key)}),
                put(value, key) { records.set(key, value); return {result: key}; }
            }) };
            queueMicrotask(() => tx.oncomplete());
            return tx;
        } } };
        queueMicrotask(() => request.onsuccess());
        return request;
    } };
    const app = await device(server, cache, indexedDB);
    const notice = {};
    app.document.getElementById = () => notice;
    app.localStorage.setItem = () => { throw Error("QuotaExceededError"); };
    app.edit("First");
    app.edit("Latest");
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(!notice.textContent);
    const reopened = await device(server, cache, indexedDB);
    assert.equal(reopened.templates[0].title, "Latest");
    assert.ok(await reopened.flushCloudSave());
    assert.equal(server.data.templates[0].title, "Latest");
});

test("returning phone picks up desktop edits and clean logout cannot overwrite", async () => {
    const server = cloud(), desktop = await device(server), phone = await device(server);
    desktop.edit("Recent");
    assert.ok(await desktop.flushCloudSave());
    await phone.flushCloudSave();
    assert.equal(server.data.templates[0].title, "Recent");
    await phone.refreshAccount();
    assert.equal(phone.templates[0].title, "Recent");
});

test("concurrent edits sync both versions once without a prompt, even after reload", async () => {
    const server = cloud(), desktop = await device(server), phone = await device(server);
    desktop.edit("Desktop");
    phone.edit("Mobile");
    await desktop.flushCloudSave();
    assert.ok(await phone.flushCloudSave());
    const resumed = await device(server, phone.cache);
    assert.equal(resumed.templates.length, 2);
    assert.equal(resumed.templates[0].title, "Desktop");
    assert.equal(resumed.templates[1].title, "Mobile");
    assert.equal(resumed.popup, undefined);
    assert.ok(await resumed.flushCloudSave());
    assert.equal(server.data.templates.length, 2);
});

test("independent edits to one typing merge automatically after offline reload", async () => {
    const server = cloud(), desktop = await device(server), phone = await device(server);
    desktop.edit("Desktop");
    phone.templates[0].notes = "Mobile";
    phone.saveTypingEdit(phone.templates[0]);
    await desktop.flushCloudSave();
    const resumed = await device(server, phone.cache);
    assert.ok(await resumed.flushCloudSave());
    assert.equal(server.data.templates.length, 1);
    assert.equal(server.data.templates[0].notes, "Mobile");
    assert.equal(server.data.templates[0].title, "Desktop");
    assert.equal(resumed.popup, undefined);
});

test("moving to trash and updating another typing sync together", async () => {
    const server = cloud();
    server.data.templates.push({id:"second", title:"Original"});
    const desktop = await device(server), phone = await device(server);
    desktop.edit("Desktop");
    phone.trash.push({id:"second", template:phone.templates.pop(), removedAt: Date.now()});
    phone.saveAll();
    await desktop.flushCloudSave();
    assert.ok(await phone.flushCloudSave());
    assert.equal(server.data.templates.length, 1);
    assert.equal(server.data.templates[0].title, "Desktop");
    assert.equal(server.data.trash[0].id, "second");
});

test("offline changes retry after reload and a lost acknowledgement is safe", async () => {
    const server = cloud(), phone = await device(server);
    phone.offline = true;
    phone.edit("Offline");
    assert.equal(await phone.flushCloudSave(), false);
    const resumed = await device(server, phone.cache);
    assert.equal(resumed.templates[0].title, "Offline");
    resumed.lostResponse = true;
    assert.equal(await resumed.flushCloudSave(), false);
    resumed.lostResponse = false;
    assert.ok(await resumed.flushCloudSave());
    assert.equal(server.data.templates[0].title, "Offline");
    assert.equal(resumed.popup, undefined);
});

test("editing during upload sends the latest version before flush resolves", async () => {
    const server = cloud(), desktop = await device(server);
    desktop.edit("First");
    desktop.beforeWrite = () => {
        desktop.beforeWrite = null;
        desktop.edit("Second");
    };
    assert.ok(await desktop.flushCloudSave());
    assert.equal(server.data.templates[0].title, "Second");
});

test("a legacy edit is preserved automatically without overwriting newer data", async () => {
    const server = cloud();
    const local = {templates: [{id: "typing", editedAt: 100, title: "Recovered"}]};
    const app = await device(server, new Map([["opsTypingTemplatesAccount:account", JSON.stringify(local)]]));
    assert.equal(app.popup, undefined);
    assert.ok(await app.flushCloudSave());
    assert.equal(server.data.templates[0].title, "Original");
    assert.equal(server.data.templates[1].title, "Recovered");
});

test("automatic recovery adds private copies without replacing the cloud typing", async () => {
    const server = cloud(), desktop = await device(server), phone = await device(server);
    desktop.edit("Desktop");
    phone.templates[0].publicTypingId = "published";
    phone.edit("Phone");
    await desktop.flushCloudSave();
    assert.ok(await phone.flushCloudSave());
    const [original, copy] = server.data.templates;
    assert.equal(original.title, "Desktop");
    assert.equal(copy.title, "Phone");
    assert.notEqual(copy.id, original.id);
    assert.equal(copy.publicTypingId, null);
    assert.equal(copy.folderId, "recovered");
});

test("previously paused workspaces resume without a prompt or repeated copies", async () => {
    const server = cloud();
    server.data.templates[0].notes = "Computer";
    const cache = new Map([["opsTypingTemplatesAccount:account", JSON.stringify({
        templates: [{id:"typing", title:"Original", notes:"Phone"}], folders: [], trash: [],
        sync: { conflict:true, pending:"old-pending", base:server.updated_at }
    })]]);
    const phone = await device(server, cache);
    assert.equal(phone.popup, undefined);
    assert.ok(await phone.flushCloudSave());
    assert.equal(server.data.templates[0].notes, "Computer");
    assert.equal(server.data.templates[1].notes, "Phone");
    const again = await device(server, cache);
    assert.ok(await again.flushCloudSave());
    assert.equal(server.data.templates.length, 2);
});

test("two devices can edit separate typings without any recovered copies", async () => {
    const server = cloud();
    server.data.templates.push({id:"other", title:"Second"});
    const desktop = await device(server), phone = await device(server);
    desktop.edit("Desktop");
    phone.templates[1].notes = "Phone";
    phone.saveTypingEdit(phone.templates[1]);
    await desktop.flushCloudSave();
    assert.ok(await phone.flushCloudSave());
    assert.equal(server.data.templates.length, 2);
    assert.equal(server.data.templates[0].title, "Desktop");
    assert.equal(server.data.templates[1].notes, "Phone");
});

test("a switched account cannot finish a queued upload to the previous account", async () => {
    const server = cloud(), app = await device(server);
    app.edit("Pending");
    const result = app.flushCloudSave();
    app.setWorkspaceForUser({id: "different"});
    assert.equal(await result, false);
    assert.equal(server.data.templates[0].title, "Original");
});

test("a phone edit while fetching a remote version is never replaced", async () => {
    const server = cloud(), app = await device(server);
    server.data.templates[0].title = "Remote";
    server.updated_at = "2030-01-01T10:00:00.000Z";
    const refresh = app.refreshAccount();
    app.edit("Phone");
    await refresh;
    assert.equal(app.templates[0].title, "Phone");
    assert.ok(await app.flushCloudSave());
    assert.equal(server.data.templates[1].title, "Phone");
});
