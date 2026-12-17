const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../js/script.js"), "utf8");

// Exercise the actual editor model without loading the browser or live accounts.
function section(from, to) {
    const start = source.indexOf(from);
    const end = source.indexOf(to, start);
    assert.ok(start >= 0 && end > start);
    return source.slice(start, end);
}

function library() {
    const local = new Map();
    const app = vm.createContext({
        folders: [], templates: [], trash: [], activeTemplateId: null,
        readOnlyMode: false, viewMode: false, workspaceLoading: false,
        darkMode: false, editingLocked: false, showTrash: false,
        activeWorkspaceKey: "test", localStorage: {
            getItem: key => local.get(key), setItem: (key, value) => local.set(key, value)
        },
        scheduleCloudSave() {}, render() {}, saveYouTubeProgress() {}, loadYouTubeForActiveTemplate() {}
    });
    vm.runInContext([
        section("const DEFAULT_COIN_DEFS", "let viewMode"),
        section("function normalizeFolderId(", "async function saveTemplatesToCloud("),
        section("function saveTypingEdit(", "async function flushCloudSave("),
        section("function loadTemplates()", "async function readAccountData("),
        section("function moveTemplateToTrash(", "function filterTypesBySelections(")
    ].join("\n"), app);
    app.ensureFolders();
    app.templates = ["a", "b", "c"].map(id => app.normalizeTemplate({
        id, folderId: "personal", title: id, notes: "Keep",
        images: [{src: "first"}], selections: {od: "D"}, demonState: "Keep"
    }));
    app.activeTemplateId = "a";
    return app;
}

test("manual order, folder colors and content survive a save and reload", () => {
    const app = library();
    const group = app.createFolder("Research");
    group.color = "Sage";
    app.reorderLibraryItem(app.folders, group.id, "personal", false);
    app.moveTemplateToFolder("a", "personal", "c", true);
    assert.equal(app.templates.map(t => t.id).join(), "b,c,a");
    app.moveTemplateToFolder("c", group.id);
    app.moveTemplateToFolder("a", group.id, "c", false);
    app.renameFolder(group.id, "Personal");
    app.saveAll();
    app.loadTemplates();
    assert.equal(app.folders[0].color, "Sage");
    assert.equal(app.templates.filter(t => t.folderId === group.id).map(t => t.id).join(), "a,c");
    assert.equal(app.getActiveTemplate().images[0].src, "first");
    assert.equal(app.getActiveTemplate().notes, "Keep");
    assert.equal(app.getActiveTemplate().selections.od, "D");
    assert.equal(app.getActiveTemplate().demonState, "Keep");
});

test("default folders are protected and deleted folders leave restorable typings", () => {
    const app = library();
    app.folders[0].removable = true;
    app.removeFolder("personal");
    app.renameFolder("unfiled", "Other");
    assert.equal(app.folders.map(f => f.title).join(), "Personal,Unfiled");
    const folder = app.createFolder("Drafts");
    app.moveTemplateToFolder("a", folder.id);
    app.moveTemplateToFolder("b", folder.id);
    app.moveTemplateToTrash("a");
    app.removeFolder(folder.id);
    app.restoreTemplateFromTrash("a");
    assert.equal(app.templates.filter(t => t.folderId === "unfiled").length, 2);
    assert.equal(app.getActiveTemplate().id, "a");
});

test("empty legacy libraries retain trash and folders, expiring only old entries", () => {
    const app = library();
    app.createFolder("Archive");
    app.trash = app.templates.map(template => ({id: template.id, template, removedAt: Date.now()}));
    app.trash[0].removedAt -= 31 * 86400000;
    app.templates = [];
    app.saveAll();
    app.loadTemplates();
    assert.equal(app.folders.length, 3);
    assert.equal(app.trash.length, 2);
    app.moveTemplateToTrash(app.activeTemplateId);
    assert.equal(app.templates.length, 1);
    assert.equal(app.trash.length, 3);
    app.restoreTemplateFromTrash("b");
    assert.equal(app.getActiveTemplate().notes, "Keep");
});

test("organizing legacy typings does not mark them as edited", () => {
    const app = library();
    app.moveTemplateToFolder("a", "unfiled");
    assert.equal(app.getActiveTemplate().editedAt, undefined);
    app.saveTypingEdit(app.getActiveTemplate());
    app.loadTemplates();
    assert.ok(app.getActiveTemplate().editedAt > 0);
});
