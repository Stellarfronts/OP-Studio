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

test("new typings refresh inherited defaults without changing saved or custom text", () => {
    const app = library();
    const original = app.getActiveTemplate();
    const coin = (typing, id) => typing.coins.find(c => c.id === id).options;
    coin(original, "ns")[1].definition = "Proving and recounting with all steps, giving the full picture and clear context.";
    coin(original, "sp")[0].definition = "My own sleep definition";
    original.saviorState = "Endless, prolonged flow state, unprompted when energy is boosted.";
    original.demonState = "My own demon definition";
    const before = JSON.stringify(original);
    const next = app.makeTemplate(original);
    assert.match(coin(next, "ns")[1].definition, /^Focuses on concrete information/);
    assert.equal(coin(next, "sp")[0].definition, "My own sleep definition");
    assert.match(next.saviorState, /^A naturally prioritized/);
    assert.equal(next.demonState, original.demonState);
    assert.equal(JSON.stringify(original), before);
});

test("clearing a coin preserves the remaining types across repeated reloads", () => {
    const app = library();
    vm.runInContext(section("function filterTypesBySelections(", "function generateTypeLibrary("), app);
    const template = app.getActiveTemplate();
    const coin = template.coins.find(c => c.id === "ft");
    app.setTemplateSelection(template, coin, "F");
    app.setTemplateSelection(template, coin, undefined);
    const types = ["O", "D"].flatMap(od => ["F", "T"].map(ft => ({selections:{od,ft}})));
    for (let n = 0; n < 5; n++) {
        app.saveAll();
        app.loadTemplates();
        const {selections, sliderStates} = app.getActiveTemplate();
        assert.equal(sliderStates.ft, 2);
        assert.equal(Object.hasOwn(selections, "ft"), false);
        const remaining = app.filterTypesBySelections(types, selections).length;
        assert.equal(remaining, 2);
        assert.equal(app.eliminationPercent(types.length, remaining), 50);
    }
});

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

test("only Personal is required and deleted folders leave restorable typings", () => {
    const app = library();
    app.folders[0].removable = true;
    app.removeFolder("personal");
    assert.equal(app.folders.map(f => f.title).join(), "Personal");
    const folder = app.createFolder("Drafts");
    app.moveTemplateToFolder("a", folder.id);
    app.moveTemplateToFolder("b", folder.id);
    app.moveTemplateToTrash("a");
    app.removeFolder(folder.id);
    app.restoreTemplateFromTrash("a");
    assert.equal(app.templates.filter(t => t.folderId === "personal").length, 3);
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
    assert.equal(app.folders.length, 2);
    assert.equal(app.trash.length, 2);
    app.moveTemplateToTrash(app.activeTemplateId);
    assert.equal(app.templates.length, 1);
    assert.equal(app.trash.length, 3);
    app.restoreTemplateFromTrash("b");
    assert.equal(app.getActiveTemplate().notes, "Keep");
});

test("organizing legacy typings does not mark them as edited", () => {
    const app = library();
    app.moveTemplateToFolder("a", app.createFolder("Drafts").id);
    assert.equal(app.getActiveTemplate().editedAt, undefined);
    app.saveTypingEdit(app.getActiveTemplate());
    app.loadTemplates();
    assert.ok(app.getActiveTemplate().editedAt > 0);
});

test("legacy Unfiled can be renamed and removed without losing its typings", () => {
    const app = library();
    app.folders.push({id: "unfiled", title: "Unfiled", removable: false});
    app.templates[0].folderId = "unfiled";
    app.templates[0].folder = "Unfiled";
    app.saveAll();
    app.loadTemplates();
    app.renameFolder("unfiled", "Archive");
    assert.equal(app.getActiveTemplate().folder, "Archive");
    app.removeFolder("unfiled");
    app.saveAll();
    app.loadTemplates();
    assert.equal(app.getFolderById("unfiled"), undefined);
    assert.equal(app.getActiveTemplate().folderId, "personal");
    assert.equal(app.getActiveTemplate().notes, "Keep");
});
