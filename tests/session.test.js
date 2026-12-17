const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../js/script.js"), "utf8");

// Exercise startup through workspace resolution without starting the browser UI.
function section(from, to) {
    const begin = source.indexOf(from);
    const end = source.indexOf(to, begin);
    assert.ok(begin >= 0 && end > begin);
    return source.slice(begin, end);
}

function startup() {
    const user = { id: "test-account" };
    const query = {
        select() { return this; },
        eq() { return this; },
        maybeSingle: () => ({ data: { data: { templates: [{ id: "saved" }] } } })
    };
    const auth = {
        getSession: () => ({ data: { session: { user } } }),
        getUser: () => ({ data: { user } })
    };
    const events = [];
    const context = vm.createContext({
        auth, query, events, URLSearchParams, window: { location: { search: "" } },
        supabaseClient: { auth, from: () => query },
        setTimeout: callback => callback(),
        GUEST_WORKSPACE_KEY: "guest", workspaceLoading: true, readOnlyMode: false,
        viewMode: false, templates: [], trash: [], folders: [], darkMode: false,
        generateTypeLibrary: () => [], normalizeTemplate: value => value,
        ensureFolders() {}, pruneTrash() {}, checkViewMode() {},
        handlePendingGuestImport: () => false,
        loadTemplates: () => events.push("local"),
        flushCloudSave: () => events.push("upload"),
        showPopup: () => events.push("retry"),
        localStorage: { getItem: () => null, setItem: key => events.push(key) }
    });
    vm.runInContext([
        section("function setWorkspaceForUser(", "function resetWorkspaceMemory("),
        section("function saveTemplates()", "async function saveTemplatesToCloud()"),
        section("async function readAccountData(", "function moveTemplateToTrash("),
        section("async function init()", "const pendingCopiedTyping ="), "}"
    ].join("\n"), context);
    return context;
}

test("a temporary verification failure restores the saved account", async () => {
    const app = startup();
    const success = app.auth.getUser;
    let attempts = 0;
    app.auth.getUser = () => ++attempts === 1 ? { error: new Error("offline") } : success();
    await app.init();
    assert.equal(attempts, 2);
    assert.equal(app.templates[0].id, "saved");
    assert.equal(app.accountWorkspaceReady, true);
});

for (const method of ["getSession", "getUser", "maybeSingle"]) {
    test(method + " failure blocks guest fallback and unload writes", async () => {
        const app = startup();
        const target = method === "maybeSingle" ? app.query : app.auth;
        target[method] = () => ({ error: new Error("offline") });
        await app.init();
        app.saveTemplates();
        assert.deepEqual(app.events, ["retry"]);
    });
}

test("a confirmed guest opens local data", async () => {
    const app = startup();
    app.auth.getSession = () => ({ data: { session: null } });
    await app.init();
    assert.deepEqual(app.events, ["local"]);
});

test("a confirmed missing cloud row allows initialization", async () => {
    const app = startup();
    app.query.maybeSingle = () => ({ data: null });
    await app.init();
    assert.deepEqual(app.events, ["local", "upload"]);
});
