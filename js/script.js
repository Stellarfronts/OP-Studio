console.log("OP Studio loaded!");
console.log(
    "PAGE SCRIPT START:",
    new Date().toISOString(),
    "navigation type:",
    performance.getEntriesByType("navigation")[0]?.type
);

// Diagnose unexpected page reloads/navigation
window.addEventListener("pagehide", (event) => {
    console.warn("PAGEHIDE:", {
        time: new Date().toISOString(),
        persisted: event.persisted,
        href: location.href
    });
});

document.addEventListener("submit", (event) => {
    console.warn("FORM SUBMIT DETECTED:", {
        form: event.target,
        submitter: event.submitter,
        time: new Date().toISOString()
    });
});

document.addEventListener("click", (event) => {
    const link = event.target.closest("a");

    if (link) {
        console.warn("LINK CLICK DETECTED:", {
            href: link.href,
            target: link.target,
            element: link,
            time: new Date().toISOString()
        });
    }
});

const YOUTUBE_API_KEY =
    "AIzaSyDAE6ZQM1bi3OXNaMNJCb7nU08Mwj6rXeY";

const YOUTUBE_CLIENT_ID =
    "383277074386-90dvsvguvuukdg1ug72fmmm202kfg63b.apps.googleusercontent.com";

const DEFAULT_COIN_DEFS = [
    {
        id: "od",
        label: "O / D",
        options: [
            {
                value: "O",
                label: "O",
                definition: "Preoccupied with resource availability, management, and the potential costs of encountering or missing out on possibilities. Struggles to balance restricting and allowing new information while relatively balancing judgments of self and others."
            },
            {
                value: "D",
                label: "D",
                definition: "Preoccupied with judgments of self and others, particularly who is right, wrong, good, or bad when personally implicated. Struggles to balance personal and external judgments while relatively balancing established and new information."
            }
        ]
    },
    {
        id: "diDe",
        label: "Di / De",
        options: [
            {
                value: "Di",
                label: "Di",
                definition: "Tracks internal standards, personal opinions, and identity, referencing personal judgments when evaluating things."
            },
            {
                value: "De",
                label: "De",
                definition: "Tracks external standards, opinions, and perspectives, referencing and accounting for external judgments when evaluating things."
            }
        ]
    },
    {
        id: "oiOe",
        label: "Oi / Oe",
        options: [
            {
                value: "Oi",
                label: "Oi",
                definition: "Refines existing information and structures, establishing central informational points and pathways to stick with. Manages exposure to new information and possibilities."
            },
            {
                value: "Oe",
                label: "Oe",
                definition: "Explores undiscovered information and possibilities, continually incorporating new input and exploring alternative pathways rather than restricting information to established points."
            }
        ]
    },
    {
        id: "ns",
        label: "N / S",
        options: [
            {
                value: "N",
                label: "N",
                definition: "Focuses on abstract patterns, overviews, characterizations, and deeper parallels, prioritizing overarching takeaways over specific details and context."
            },
            {
                value: "S",
                label: "S",
                definition: "Focuses on concrete information, specific details, and context, prioritizing what is directly observed or experienced over overarching interpretations."
            }
        ]
    },
    {
        id: "ft",
        label: "F / T",
        options: [
            {
                value: "F",
                label: "F",
                definition: "Evaluates things through subjective significance, providing reasons based on what is valued, desired, prioritized, and attached to."
            },
            {
                value: "T",
                label: "T",
                definition: "Evaluates things through objective functionality, providing reasons based on impersonal mechanics, how things work, and why they work."
            }
        ]
    },
    {
        id: "cb",
        label: "C / B",
        options: [
            {
                value: "C",
                label: "C",
                definition: "Acquires new information through personal exploration and discovery to develop personal understanding. Prioritizes further preparation over communication and execution."
            },
            {
                value: "B",
                label: "B",
                definition: "Organizes and communicates established information to inform and direct others. Prioritizes communication and execution with available information over further preparation."
            }
        ]
    },
    {
        id: "sp",
        label: "S / P",
        options: [
            {
                value: "S",
                label: "S",
                definition: "Processes personal experiences, judgments, and established information internally. Regulates energy for the self downward, selectively determining what is worth expending energy on."
            },
            {
                value: "P",
                label: "P",
                definition: "Processes information, questions, and judgments through external engagement. Expends energy through action and interaction, responding to unfolding circumstances."
            }
        ]
    },
    {
        id: "fDeMDe",
        label: "fDe / mDe",
        options: [
            {
                value: "fDe",
                label: "fDe",
                definition: "Relatively certain and immovable in personal judgments while remaining uncertain and movable in judgments of others, particularly under pressure."
            },
            {
                value: "mDe",
                label: "mDe",
                definition: "Relatively certain and immovable in judgments of others while remaining uncertain and movable in personal judgments, particularly under pressure."
            }
        ]
    },
    {
        id: "fSmS",
        label: "fS / mS",
        options: [
            {
                value: "fS",
                label: "fS",
                definition: "Relatively movable on specific factual details and immovable on overarching patterns and interpretations, readily revising supporting information while maintaining the central point."
            },
            {
                value: "mS",
                label: "mS",
                definition: "Relatively immovable on specific factual details and movable on overarching patterns and interpretations, readily revising interpretations while maintaining specific factual information."
            }
        ]
    },
    {
        id: "numOneFour",
        label: "Int / Ext",
        options: [
            {
                value: "#1",
                label: "Int",
                definition: "Responsible for personal advancement. Draws motivation and direction from personal long-term goals, working toward achievement, recognition, or becoming an inspiration."
            },
            {
                value: "#4",
                label: "Ext",
                definition: "Responsible for interpersonal connection. Draws motivation and direction from the environment, working to align with others and strengthen connections."
            }
        ]
    },
    {
        id: "numTwoThree",
        label: "Gen / Spec",
        options: [
            {
                value: "#2",
                label: "Gen",
                definition: "Responsible for distributing investments across multiple departments, treating them as relatively equally important and maintaining lower attachment to individual investments."
            },
            {
                value: "#3",
                label: "Spec",
                definition: "Responsible for concentrating investments in selected departments, treating them as disproportionately important and developing higher attachment to individual investments over time."
            }
        ]
    },
    {
        id: "special",
        label: "(C) / (S) / (P) / (B)",
        options: [
            { value: "(C)", label: "(C)", definition: "" },
            { value: "(S)", label: "(S)", definition: "" },
            { value: "(P)", label: "(P)", definition: "" },
            { value: "(B)", label: "(B)", definition: "" }
        ]
    }
];

const DEFAULT_STATE_DEFS = {
    saviorState: "A naturally prioritized, repeated, and unprompted state of activation that can be sustained with relatively little resistance.",
    demonState: "A relatively deprioritized, intermittent, and context-dependent state of activation that is difficult to sustain naturally and often involves going through the motions."
};

// A new typing inherits custom text, so recognize the previous defaults by coin and option.
const PREVIOUS_DEFINITIONS = {
    "od": {
        "O": "Preoccupied with resource availability, management, and potential costs of encountering or missing possibilities; long term tidal waves from imbalance here. Investing in variety or consistency to be free. Can be blind to self's deficits.",
        "D": "Preoccupied with social inclusion/exclusion, investing in themself or their treatment of others to be seen; long term tidal waves over who is right/wrong or unfairly demonized. (can still be prone to skeptical theories and may avoid disagreement.)"
    },
    "diDe": {
        "Di": "Self-implicating narrative using self as reference point, looking inward to go outward, prioritizing personal judgments as primary authority. Tracks internal standards/identity; crashes from social alienation or uncertainty about others' perspectives.",
        "De": "Story independent of effect on self, using external reference points and recognizing external judgments as an authority. Tracks external standards/opinions, outsources ideas for credibility; crashes from neglecting personal needs/individuality."
    },
    "oiOe": {
        "Oi": "Loops back to very old stories and a central point, speaking in long chapters. Avoids new/surprise info, refines existing structures, manages exposure, and views random options as stress, crashing from insufficient updates or unforeseen changes.",
        "Oe": "Ends with more new info than it started, endlessly exploring across many chapters without compression or endpoint. Avoids nonexistent constraints, rides chaos, incorporates others' input with original thoughts, and sees shiny new possibilities."
    },
    "ns": {
        "N": "Overview with optional context; draws parallels and jumps to the takeaway without all steps.",
        "S": "Proving and recounting with all steps, giving the full picture and clear context."
    },
    "ft": {
        "F": "Subjective aspects, values, desires, and priorities; talks directly about emotion processing, though bothered giving reasons.",
        "T": "Objective aspects, impersonal reasons, and mechanics without needing prompts; uncomfortable with bad emotions, not necessarily practical."
    },
    "cb": {
        "C": "Intensive, inward-looking; ends in a new exploratory story across many chapters. Perfection over completion, procrastinates, never feels ready (B: communication neglect).",
        "B": "Extensive, in spurts; ends in an ages-old story in long chapters. Directs others with actions and repeated lessons; completion over perfection (C: \"Idk\" neglect)."
    },
    "sp": {
        "S": "Intensive, inward-looking; dives into ages-old stories to teach Di. Focuses on internal processing, routines, and energy preservation, regulating energy down, less interactive.",
        "P": "Extensive; ends in a new exploratory story across many chapters (CP is \"skib\"). Processes through action/external engagement; plays until exhausted, regulates group energy up (S: burnout/self-neglect)."
    },
    "fDeMDe": {
        "fDe": "Relatively immovable on self-judgments (own worst critic), uncertain/revisable on others'. Sees others as fragile, backtracks, avoids/villainizes disagreement.",
        "mDe": "Relatively uncertain on self (seeks validation), immovable on others'. Blunt when pushed, sees others as threatening, believes what's said about them, drops guilt."
    },
    "fSmS": {
        "fS": "Moveable on exact details, emphasizing universal patterns and analogies. Faster at connections, may struggle to recall specifics.",
        "mS": "Emphasizes exact details, moveable on universal patterns. Faster with specifics (confident or omitted), thinks anything can be true."
    },
    "numOneFour": {
        "#1": "Directed toward being the best long-term (savior: inspiration/recognition). Strict boundaries, cuts off unaligned friends, expects others to rise to their level.",
        "#4": "Reactively directed by outside energy toward connection (savior: aligning with others). Supporting role, neglects own projects, needs a push, accepts lower treatment."
    },
    "numTwoThree": {
        "#2": "Juggles 50 life departments equally with low attachment, spreading thin, prioritizing broader impact, and distributing investments (savior: shortcuts to escape control).",
        "#3": "One department before the next (or one 50 layers deep), concentrating investments with high attachment. Protects alone time, resists chaos, expects accommodation, sensitive to power dynamics."
    },
    "saviorState": "Endless, prolonged flow state, unprompted when energy is boosted.",
    "demonState": "Limited and sporadic, going through the motions in specific contexts."
};

let viewMode = false; 
let readOnlyMode = false;
let viewedTemplate = null;
let templates = [];
let activeTemplateId = null;
let typeLibrary = [];


const GUEST_WORKSPACE_KEY =
    "opsTypingTemplatesGuest";

let activeWorkspaceKey =
    GUEST_WORKSPACE_KEY;

let activeWorkspaceUserId = null;

// Account cloud saves stay locked until
// that account's workspace has been
// deliberately loaded or created.
let accountWorkspaceReady = false;
let workspaceLoading = true;

function setWorkspaceForUser(user) {
    if (accountSync?.timer) clearTimeout(accountSync.timer);
    accountSync = {};
    if (typeof document !== "undefined") syncNotice("");
    workspaceLoading = true;
    // Switching users/workspaces immediately
    // locks cloud writes until the new
    // workspace has been safely resolved.
    accountWorkspaceReady = false;

    if (user?.id) {

        activeWorkspaceUserId =
            user.id;

        activeWorkspaceKey =
            `opsTypingTemplatesAccount:${user.id}`;
    } else {
        activeWorkspaceUserId =
            null;

        activeWorkspaceKey =
            GUEST_WORKSPACE_KEY;
    }
}

let accountSync = {};

function resetWorkspaceMemory() {
    templates = [];
    folders = [];
    trash = [];

    activeTemplateId = null;

    editingLocked = false;
    showTrash = false;
    showProjectsMenu = false;
}

let editingLocked = false;

let darkMode =
    localStorage.getItem("opsDarkMode") === "true";


let showProjectsMenu = false;
let showTrash = false;
let showNotificationsMenu = false;
let folders = [];
let trash = [];

let youtubeAccessToken =
    sessionStorage.getItem(
        "opsYouTubeAccessToken"
    ) || null;
let youtubeTokenClient = null;
let youtubePlayer = null;
let youtubeProgressTimer = null;

function saveYouTubeProgress() {
    const activeTemplate =
        getActiveTemplate();

    if (
        !activeTemplate ||
        !activeTemplate.youtube ||
        !youtubePlayer ||
        typeof youtubePlayer.getCurrentTime !==
            "function"
    ) {
        return;
    }

    try {
        const currentTime =
            youtubePlayer.getCurrentTime();

        if (Number.isFinite(currentTime)) {
            activeTemplate.youtube.currentTime =
                Math.floor(currentTime);

            saveTemplates();
        }
    } catch (error) {
        console.warn(
            "Unable to save YouTube position:",
            error
        );
    }
}

function loadYouTubeForActiveTemplate() {
    const activeTemplate =
        getActiveTemplate();

    const youtubeIframe =
        document.getElementById(
            "youtubeIframe"
        );

    const youtubeToggleBtn =
        document.getElementById(
            "youtubeToggleBtn"
        );

    if (
        !activeTemplate ||
        !youtubeIframe
    ) {
        return;
    }

    const youtube =
        activeTemplate.youtube || {
            videoId: "",
            currentTime: 0,
            enabled: true
        };

    if (!youtube.videoId) {
        if (
            youtubePlayer &&
            typeof youtubePlayer.stopVideo ===
                "function"
        ) {
            try {
                youtubePlayer.stopVideo();
            } catch (error) {
                console.warn(
                    "Unable to stop YouTube player:",
                    error
                );
            }
        }

        youtubeIframe.src = "";

        document.body.classList.add(
            "youtube-disabled"
        );

        if (youtubeToggleBtn) {
            youtubeToggleBtn.classList.add(
                "off"
            );

            youtubeToggleBtn.title =
                "Turn YouTube on";

            youtubeToggleBtn.setAttribute(
                "aria-label",
                "Turn YouTube on"
            );
        }

        return;
    }

    const enabled =
        youtube.enabled !== false;

    document.body.classList.toggle(
        "youtube-disabled",
        !enabled
    );

    if (youtubeToggleBtn) {
        youtubeToggleBtn.classList.toggle(
            "off",
            !enabled
        );

        youtubeToggleBtn.title =
            enabled
                ? "Turn YouTube off"
                : "Turn YouTube on";

        youtubeToggleBtn.setAttribute(
            "aria-label",
            enabled
                ? "Turn YouTube off"
                : "Turn YouTube on"
        );
    }

    if (
        youtubePlayer &&
        typeof youtubePlayer.cueVideoById ===
            "function"
    ) {
        try {
            youtubePlayer.cueVideoById({
                videoId:
                    youtube.videoId,
                startSeconds:
                    Math.floor(
                        youtube.currentTime || 0
                    )
            });

            return;
        } catch (error) {
            console.warn(
                "Unable to cue saved YouTube video:",
                error
            );
        }
    }

    youtubeIframe.src =
        `https://www.youtube.com/embed/${encodeURIComponent(
            youtube.videoId
        )}?enablejsapi=1&start=${Math.floor(
            youtube.currentTime || 0
        )}`;
}

const notificationsPageBtn =
    document.getElementById("notificationsPageBtn");

function normalizeFolderId(title) {
    return (title || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "folder";
}

function createFolder(title, removable = true) {
    const folder = {
        id: `folder-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title: title || "Untitled folder",
        removable,
        open: true
    };
    folders.push(folder);
    return folder;
}

function ensureFolders() {
    if (!Array.isArray(folders)) folders = [];
    for (const folder of folders) {
        folder.open = folder.open !== false;
        if (folder.id === "unfiled") folder.removable = true;
    }
    if (!folders.some(folder => folder.id === "personal")) {
        folders.unshift({ id: "personal", title: "Personal", removable: false, open: true });
    }
}

function getFolderById(folderId) {
    ensureFolders();
    return folders.find(folder => folder.id === folderId);
}

function getFolderTitle(folderId) {
    const folder = getFolderById(folderId);
    return folder ? folder.title : "Personal";
}

// Public definition sets store an array. The preview renders this extra
// pair, while normalizeCoins keeps it out of selectable typing coins.
function publishedDefinitions(template) {
    return [
        ...structuredClone(template.coins),
        {
            id: "stateDefinitions",
            options: [
                { value: "saviorState", label: "Savior state", definition: template.saviorState || "" },
                { value: "demonState", label: "Demon state", definition: template.demonState || "" }
            ]
        }
    ];
}

function applyDefinitions(template, definitions) {
    template.coins = normalizeCoins(definitions);
    const states = definitions.find(item => item.id === "stateDefinitions");
    if (!Array.isArray(states?.options)) return;
    for (const key of ["saviorState", "demonState"]) {
        const text = states.options.find(option => option?.value === key)?.definition;
        if (typeof text === "string") template[key] = text;
    }
}

function normalizeCoins(coins = DEFAULT_COIN_DEFS) {
    return DEFAULT_COIN_DEFS.map(defaultCoin => {
        const existingCoin = (coins || []).find(coin => coin.id === defaultCoin.id);
        const numbered = defaultCoin.id === "numOneFour" || defaultCoin.id === "numTwoThree";
        const options = (defaultCoin.options || []).map(defaultOption => {
            const existingOption = (existingCoin?.options || []).find(option => option.value === defaultOption.value);
            return {
                ...defaultOption,
                ...(existingOption || {}),
                label: numbered ? defaultOption.label : existingOption?.label || defaultOption.label,
                definition:
                    existingOption?.definition && existingOption.definition.trim()
                        ? existingOption.definition
                        : (defaultOption.definition || "")
            };
        });

        return {
            ...defaultCoin,
            ...(existingCoin || {}),
            label: numbered ? defaultCoin.label : existingCoin?.label || defaultCoin.label,
            options
        };
    });
}

function getSelectionValueFromSlider(coin, sliderValue) {
    const value = Number(sliderValue);

    // Far-left + middle-left both mean
    // the left coin is selected.
    if (value <= 1) {
        return coin.options[0].value;
    }

    // Center means neither side is selected.
    if (value === 2) {
        return undefined;
    }

    // Middle-right + far-right both mean
    // the right coin is selected.
    if (value >= 3) {
        return coin.options[1].value;
    }

    return undefined;
}

function getSliderValueFromSelection(coin, selectedValue) {
    if (selectedValue === coin.options[0].value) {
        return 0;
    }
    if (selectedValue === "__mid_left__") {
        return 1;
    }
    if (selectedValue === "__mid_center__") {
        return 2;
    }
    if (selectedValue === "__mid_right__") {
        return 3;
    }
    if (selectedValue === coin.options[1].value) {
        return 4;
    }
    return 2;
}

function remainingAnimals(cb, sp) {
    if (!["C", "B"].includes(cb) || !["S", "P"].includes(sp)) return [];
    return [cb === "C" ? "B" : "C", sp === "S" ? "P" : "S"];
}

function clearAnimalOrder(template) {
    delete template.selections.special;
    delete template.sliderStates?.special;
    delete template.sliderStates?.animalOrderConfirmed;
    delete template.specialStates;
}

function setTemplateSelection(activeTemplate, coin, selectedValue) {

    if (readOnlyMode) {
        return;
    }

    if (!activeTemplate) {
        return;
    }

    if ((coin.id === "cb" || coin.id === "sp") &&
        activeTemplate.selections[coin.id] !== selectedValue) {
        clearAnimalOrder(activeTemplate);
    }
    if (selectedValue === undefined) {
        delete activeTemplate.selections[coin.id];
    } else {
        activeTemplate.selections[coin.id] = selectedValue;
    }

    activeTemplate.sliderStates = activeTemplate.sliderStates || {};
    activeTemplate.sliderStates[coin.id] = getSliderValueFromSelection(coin, selectedValue);

}

function normalizeTemplate(template) {
    ensureFolders();

    const coins = normalizeCoins(template?.coins);
    const selections = {};

    coins.forEach(coin => {
        const selectedValue = template?.selections?.[coin.id];
        const sliderState = template?.sliderStates?.[coin.id];
        const isValidSelection = coin.options.some(option => option.value === selectedValue) ||
            (coin.options.length === 2 && ["__mid_left__", "__mid_center__", "__mid_right__"].includes(selectedValue));

        if (selectedValue && isValidSelection) {
            selections[coin.id] = selectedValue;
        } else if (coin.options.length === 2 && Number.isFinite(sliderState)) {
            // A centered slider records a cleared coin, not a filter criterion.
            const restored = getSelectionValueFromSlider(coin, sliderState);
            if (restored !== undefined) selections[coin.id] = restored;
        }
    });

    const legacyFolderName = template?.folder || "Personal";
    const legacyFolderId = template?.folderId || normalizeFolderId(legacyFolderName);
    const matchingFolder = folders.find(folder => folder.id === legacyFolderId) ||
        folders.find(folder => folder.title === legacyFolderName);
    const folderId = matchingFolder ? matchingFolder.id : (legacyFolderName === "Personal" ? "personal" : createFolder(legacyFolderName).id);

    return {
        ...template,
        folderId,
        folder: getFolderTitle(folderId),
        coins,
        selections,
        saviorState: template?.saviorState?.trim() ? template.saviorState : DEFAULT_STATE_DEFS.saviorState,
        demonState: template?.demonState?.trim() ? template.demonState : DEFAULT_STATE_DEFS.demonState,

youtube: {
    videoId: template?.youtube?.videoId || "",
    currentTime: Number(template?.youtube?.currentTime) || 0,
    enabled: template?.youtube?.enabled !== false
},

images: Array.isArray(template?.images)
            ? template.images.map(image => ({
                src: image?.src || "",
                ...(image?.portrait ? {portrait: image.portrait} : {}),
                ...(image?.primary === true ? {primary: true} : {}),
                ...(image?.crop ? {crop: image.crop} : {}),
                ...(Number.isSafeInteger(image?.uploadOrder) ? {uploadOrder: image.uploadOrder} : {}),
                size: Number.isFinite(Number(image?.size)) ? Number(image.size) : 120,
                height: Number.isFinite(Number(image?.height)) ? Number(image.height) : 180,
                aspectRatio: Number.isFinite(Number(image?.aspectRatio)) && Number(image?.aspectRatio) > 0
                    ? Number(image.aspectRatio)
                    : ((Number.isFinite(Number(image?.height)) ? Number(image.height) : 180) /
                        Math.max(1, (Number.isFinite(Number(image?.size)) ? Number(image.size) : 120)))
            })).filter(image => image.src)
            : []
    };
}

function newTypingDefinitions(sourceTemplate) {
    const coins = normalizeCoins(sourceTemplate?.coins);
    for (const coin of coins) {
        const previous = PREVIOUS_DEFINITIONS[coin.id];
        if (!previous) continue;
        const defaults = DEFAULT_COIN_DEFS.find(item => item.id === coin.id);
        for (const option of coin.options) {
            if (option.definition === previous[option.value]) {
                option.definition = defaults.options.find(item => item.value === option.value).definition;
            }
        }
    }
    function state(key) {
        const text = sourceTemplate?.[key];
        return text && text !== PREVIOUS_DEFINITIONS[key] ? text : DEFAULT_STATE_DEFS[key];
    }
    return {coins, saviorState: state("saviorState"), demonState: state("demonState")};
}

function makeTemplate(sourceTemplate) {
    ensureFolders();
    const folderId = sourceTemplate?.folderId || "personal";
    const template = {
        id: Date.now().toString(36),
        editedAt: Date.now(),
        title: "",
        folderId,
        folder: getFolderTitle(folderId),
        notes: "",
        selections: {},
        sliderStates: {},

        youtube: {
            videoId: "",
            currentTime: 0,
            enabled: true
        },

        images: [],
        ...newTypingDefinitions(sourceTemplate)
    };

    return template;
}

function createTemplate() {
    const template = makeTemplate(getActiveTemplate());
    templates.push(template);
    activeTemplateId = template.id;
    saveAll();
    render();
    return template;
}

function getActiveTemplate() {

    if (viewMode && viewedTemplate) {
        return viewedTemplate;
    }

    return templates.find(template => template.id === activeTemplateId) || templates[0];

}

function pruneTrash() {
    const cutoff = Date.now() - (30 * 24 * 60 * 60 * 1000);
    trash = trash.filter(entry => (entry.removedAt || 0) > cutoff);
}

function saveTemplates() {
    if (workspaceLoading || readOnlyMode || viewMode) return;
    const state = typeof accountSync !== "undefined" && activeWorkspaceUserId ? accountSync : null;
    // Playback checkpoints and unload events must never replace another tab's account cache.
    if (state && !state.pending) return;
    const snapshot = {
        templates, folders, trash, editingLocked, darkMode, activeTemplateId, showTrash,
        savedAt: Date.now()
    };
    if (state) snapshot.sync = { base: state.base, pending: state.pending, sent: state.sent, index: state.index, needsMerge: state.needsMerge };
    if (state) writeAccountCache(state, snapshot);
    else localStorage.setItem(activeWorkspaceKey, JSON.stringify(snapshot));
}

// A workspace with embedded images can exceed localStorage's per-origin limit.
// Keep transactions in edit order and wait for commit before reporting success.
let workspaceDatabase;
async function largeWorkspaceCache(key, serialized) {
    if (!workspaceDatabase) {
        workspaceDatabase = new Promise((resolve, reject) => {
            const request = indexedDB.open("ops-account-workspaces", 1);
            request.onupgradeneeded = () => request.result.createObjectStore("workspaces");
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(error => {
            workspaceDatabase = null;
            throw error;
        });
    }
    const db = await workspaceDatabase;
    return new Promise((resolve, reject) => {
        const reading = serialized === undefined;
        const tx = db.transaction("workspaces", reading ? "readonly" : "readwrite");
        const store = tx.objectStore("workspaces");
        const request = reading ? store.get(key) : store.put(serialized, key);
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
    });
}

function writeAccountCache(state, snapshot) {
    const key = activeWorkspaceKey;
    const serialized = JSON.stringify(snapshot);
    if (!state.largeCache) {
        try {
            localStorage.setItem(key, serialized);
            return;
        } catch {
            state.largeCache = true;
        }
    }
    const pending = snapshot.sync.pending;
    largeWorkspaceCache(key, serialized).catch(error => {
        console.warn("Account cache unavailable", error);
        if (state !== accountSync) return;
        state.largeCache = false;
        if (pending && pending === state.pending && !state.retry) {
            syncNotice("Couldn’t save on this device. Keep this tab open until cloud saving succeeds.");
        }
    });
}

function syncNotice(message, action) {
    const button = document.getElementById("syncNotice");
    if (!button) return;
    button.hidden = !message;
    button.textContent = message || "";
    button.onclick = action || refreshAccount;
}

function canSync(state) {
    return state === accountSync && activeWorkspaceUserId && accountWorkspaceReady &&
        !workspaceLoading && !viewMode && !readOnlyMode;
}

function syncId() {
    return crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
}

function markAccountEdit() {
    if (typeof accountSync !== "undefined" && activeWorkspaceUserId && !workspaceLoading &&
        !readOnlyMode && !viewMode) accountSync.pending = syncId();
}

async function saveTemplatesToCloud() {
    const state = accountSync;
    if (!canSync(state)) return false;
    if (state.running) return state.running;
    if (!state.pending && state.base !== undefined) return true;
    if (!state.pending) {
        markAccountEdit();
        saveTemplates();
    }
    clearTimeout(state.timer);
    state.running = uploadChanges(state).finally(() => { state.running = null; });
    return state.running;
}

async function uploadChanges(state) {
    const userId = activeWorkspaceUserId;
    try {
        let retries = 0;
        while (state.pending && canSync(state)) {
            const { data, error } = await supabaseClient.auth.getUser();
            if (error || data?.user?.id !== userId) throw error || new Error("Account changed");
            if (!canSync(state)) return false;
            const table = () => supabaseClient.from("user_data");
            if (state.needsMerge) {
                if (++retries > 3) throw new Error("Account still changing");
                const latest = await fetchWorkspace(userId);
                if (!canSync(state)) return false;
                if (!latest) throw new Error("Account workspace unavailable");
                mergeWorkspace(state, latest);
            }
            // A lost response can mean the server already committed this upload.
            if (state.sent) {
                const row = await readAccountData(() => table().select("updated_at,data->>syncId")
                    .eq("user_id", userId).maybeSingle());
                if (!canSync(state)) return false;
                if (row?.syncId === state.sent) {
                    state.base = row.updated_at;
                    state.index = state.sentIndex;
                    if (state.pending === state.sent) state.pending = null;
                }
                state.sent = null;
                if (!state.pending) break;
            }
            state.sent = state.pending;
            saveTemplates();
            const snapshot = structuredClone({
                templates, folders, trash, editingLocked, darkMode, activeTemplateId, showTrash,
                savedAt: Date.now(), syncId: state.sent
            });
            state.sentIndex = workspaceIndex(snapshot);
            // Compare the precise server version, never the two devices' clocks.
            const values = { data: snapshot, updated_at: new Date(Math.max(Date.now(),
                (Date.parse(state.base) || 0) + 1)).toISOString() };
            let query;
            if (state.base === undefined) {
                query = table().insert({ user_id: userId, ...values });
            } else {
                query = table().update(values).eq("user_id", userId);
                query = state.base === null ? query.is("updated_at", null) : query.eq("updated_at", state.base);
            }
            const result = await query.select("updated_at").maybeSingle();
            if (!canSync(state)) return false;
            if (result.error && result.error.code !== "23505") throw result.error;
            if (!result.data) {
                state.needsMerge = true;
                saveTemplates();
                continue;
            }
            state.index = state.sentIndex;
            state.base = result.data.updated_at;
            if (state.pending === state.sent) state.pending = null;
            state.sent = null;
        }
        if (!canSync(state)) return false;
        state.retry = 0;
        syncNotice("");
        cacheAccount();
        return true;
    } catch (error) {
        console.warn("Cloud save delayed", error);
        if (canSync(state)) {
            syncNotice("Changes not synced. Keep this tab open. Tap to retry.");
            state.retry = Math.min(60000, (state.retry || 1500) * 2);
            scheduleCloudSave(state.retry);
        }
        return false;
    }
}

function scheduleCloudSave(delay = 350) {
    const state = accountSync;
    if (!canSync(state)) return;
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
        if (canSync(state)) saveTemplatesToCloud();
    }, delay);
}

function saveTypingEdit(template) {
    if (template && !viewMode && !readOnlyMode) template.editedAt = Date.now();
    saveAll();
}

function saveAll() {
    markAccountEdit();
    saveTemplates();

    // Supabase receives the newest state
    // after editing pauses briefly.
    scheduleCloudSave();
}

async function flushCloudSave() {
    return saveTemplatesToCloud();
}

function loadTemplates() {
    workspaceLoading = false;
    const saved = (typeof accountSync !== "undefined" && accountSync.recoveredCache)
        || localStorage.getItem(activeWorkspaceKey);
    if (typeof accountSync !== "undefined") delete accountSync.recoveredCache;

    if (!saved) {
        createTemplate();
        return;
    }

    let parsed;

    try {
        parsed =
            JSON.parse(saved);
    } catch (error) {
        console.warn(
            "Could not load workspace:",
            error
        );

        createTemplate();
        return;
    }

    ensureFolders();

    if (Array.isArray(parsed.templates)) {
        folders =
            Array.isArray(
                parsed.folders
            ) &&
            parsed.folders.length
                ? parsed.folders
                : folders;

        ensureFolders();

        trash =
            Array.isArray(
                parsed.trash
            )
                ? parsed.trash
                : [];

        pruneTrash();

        templates =
            parsed.templates.map(
                normalizeTemplate
            );

        editingLocked =
            Boolean(
                parsed.editingLocked
            );

        // An older workspace can have every typing in Trash.
        if (!templates.length) templates.push(makeTemplate());
        activeTemplateId = templates.some(t => t.id === parsed.activeTemplateId)
            ? parsed.activeTemplateId : templates[0].id;

        showTrash =
            Boolean(
                parsed.showTrash
            );
    } else {
        createTemplate();
    }
}

// Retry reads only. Never interpret an unsuccessful read as an empty account.
async function readAccountData(request) {
    for (let attempt = 0; ; attempt++) {
        try {
            const { data, error } = await request();
            if (error) throw error;
            return data;
        } catch (error) {
            if (attempt >= 2 || (error?.status >= 400 && error.status < 500)) throw error;
            await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)));
        }
    }
}

function retryWorkspaceLoad() {
    showPopup("Couldn’t restore your workspace",
        "Check your connection and try again. Saving is paused until your workspace loads.",
        [{ text: "Retry", action: () => window.location.reload() }]);
}

async function readAccountUser() {
    const { session } = await readAccountData(() => supabaseClient.auth.getSession());
    if (!session) return null;
    const { user } = await readAccountData(() => supabaseClient.auth.getUser());
    if (!user || user.id !== session.user.id) throw new Error("Session changed during account check");
    return user;
}

function cacheAccount() {
    writeAccountCache(accountSync, {
        templates, folders, trash, editingLocked, darkMode, activeTemplateId, showTrash,
        savedAt: Date.now(), sync: { base: accountSync.base, index: accountSync.index }
    });
}

// Keep a compact record of the last shared version. Never duplicate images in
// browser storage. Sort object keys because JSONB can return them reordered.
function fingerprint(value) {
    const text = JSON.stringify(value, (_, item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return item;
        return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
    });
    let a = 2166136261, b = 5381;
    for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);
        a = Math.imul(a ^ code, 16777619);
        b = Math.imul(b, 33) ^ code;
    }
    return [text.length, a, b].join(".");
}

// Keep fields that describe the same edit together.
function typingParts(item) {
    const { id, editedAt, notes, noteEntries, selections, sliderStates, folder, folderId,
        youtube, publicTypingId, publicVisibility, ...other } = item;
    return [
        {notes, noteEntries}, {selections, sliderStates}, {folderId},
        {youtube: youtube && {...youtube, currentTime: 0}},
        {publicTypingId, publicVisibility},
        ...["title", "images", "coins", "saviorState", "demonState"].map(key => {
            const part = {[key]: other[key]};
            delete other[key];
            return part;
        }), other
    ];
}

function workspaceIndex(workspace) {
    return {
        folders: workspace.folders.map(folder => [folder.id, fingerprint(folder)]),
        templates: workspace.templates.map(t => [t.id, typingParts(t).map(fingerprint)]),
        trash: workspace.trash.map(entry => [entry.id, fingerprint(entry)]),
        editingLocked: workspace.editingLocked
    };
}

function mergeWorkspace(state, row) {
    const remote = row.data;
    const base = state.index;
    const byId = list => new Map(list.map(item => [item.id, item]));
    // Retain remote order unless this device actually rearranged the list.
    function ordered(local, cloud, previous) {
        const localIds = new Set(local.map(t => t.id));
        const existing = (previous || []).map(([id]) => id).filter(id => localIds.has(id));
        const changed = previous && local.some((item, i) => item.id !== existing[i]);
        const first = changed ? local : cloud;
        const second = changed ? cloud : local;
        return [...new Set([...first, ...second].map(item => item.id))];
    }
    const previousFolders = new Map(base?.folders);
    const here = byId(folders), there = byId(remote.folders || []);
    const mergedFolders = [];
    for (const id of ordered(folders, remote.folders || [], base?.folders)) {
        const local = here.get(id), cloud = there.get(id), before = previousFolders.get(id);
        if (!local || !cloud) {
            const remaining = local || cloud;
            if (fingerprint(remaining) !== before) mergedFolders.push(remaining);
        } else {
            mergedFolders.push(before && fingerprint(local) !== before ? local : cloud);
        }
    }
    folders = mergedFolders;
    ensureFolders();

    const previous = new Map(base?.templates);
    const previousTrash = new Map(base?.trash);
    const localItems = byId(templates), cloudItems = byId(remote.templates);
    const localTrash = byId(trash), cloudTrash = byId(remote.trash || []);
    const merged = [], copies = [];
    const oldActive = activeTemplateId;
    const oldVideo = localItems.get(oldActive)?.youtube?.videoId;
    function keepCopy(item) {
        const copy = {...item, id: syncId(), publicTypingId: null, publicVisibility: null};
        copies.push(copy);
        if (oldActive === item.id && localItems.has(item.id)) activeTemplateId = copy.id;
    }

    for (const id of ordered(templates, remote.templates, base?.templates)) {
        const local = localItems.get(id), cloud = cloudItems.get(id);
        const before = previous.get(id);
        if (!local || !cloud) {
            const item = local || cloud;
            const removed = (local ? cloudTrash : localTrash).get(id);
            if (before) {
                // Deletion wins over an unchanged item. Preserve concurrent edits separately.
                if (typingParts(item).some((part, i) => fingerprint(part) !== before[i])) keepCopy(item);
            } else if (removed && !previousTrash.has(id)) {
                if (fingerprint(item) !== fingerprint(removed.template)) keepCopy(item);
            } else {
                merged.push(item);
            }
            continue;
        }
        const parts = typingParts(local);
        const result = {...cloud};
        let conflict = false;
        typingParts(cloud).forEach((part, i) => {
            const left = fingerprint(parts[i]), right = fingerprint(part);
            if (left === right || left === before?.[i]) return;
            if (right !== before?.[i]) conflict = true;
            else {
                if (i === 3) result.youtube = local.youtube;
                else Object.assign(result, parts[i]);
            }
        });
        if (conflict) {
            merged.push(cloud);
            keepCopy(local);
        } else {
            result.editedAt = Math.max(local.editedAt || 0, cloud.editedAt || 0);
            merged.push(result);
        }
    }

    const live = new Set(merged.map(t => t.id));
    trash = [];
    for (const id of new Set([...cloudTrash.keys(), ...localTrash.keys()])) {
        if (live.has(id)) continue;
        const local = localTrash.get(id), cloud = cloudTrash.get(id);
        if ((!local || !cloud) && previousTrash.get(id) === fingerprint(local || cloud)) continue;
        trash.push(cloud || local);
        if (local && cloud && fingerprint(local.template) !== fingerprint(cloud.template)) {
            const copyId = syncId();
            trash.push({...local, id: copyId, template: {...local.template, id: copyId,
                publicTypingId: null, publicVisibility: null}});
        }
    }
    pruneTrash();
    if (copies.length) {
        const folder = folders.find(f => f.title === "Recovered typings") || createFolder("Recovered typings");
        for (const copy of copies) {
            copy.folderId = folder.id;
            copy.folder = folder.title;
            merged.push(copy);
        }
    }
    templates = merged.map(normalizeTemplate);
    if (!templates.length) templates.push(makeTemplate());
    if (!templates.some(t => t.id === activeTemplateId)) activeTemplateId = templates[0].id;
    if (!base || editingLocked === base.editingLocked) editingLocked = Boolean(remote.editingLocked);
    state.index = workspaceIndex({templates: remote.templates, folders: remote.folders || [],
        trash: remote.trash || [], editingLocked: Boolean(remote.editingLocked)});
    state.base = row.updated_at ?? null;
    state.sent = null;
    state.needsMerge = false;
    state.pending = syncId();
    saveTemplates();
    // Rendering recreates the note and definition textareas. Restore the caret
    // when the field being edited is still present with the same content.
    const field = document.activeElement;
    const selector = "#templateTitle, #notesArea textarea, #coinContainer textarea";
    const position = field?.matches(selector) ? [...document.querySelectorAll(selector)].indexOf(field) : -1;
    const selection = position < 0 ? null : [field.selectionStart, field.selectionEnd];
    render();
    if (selection) {
        const replacement = document.querySelectorAll(selector)[position];
        if (replacement && replacement.value === field.value) {
            replacement.focus({preventScroll: true});
            replacement.setSelectionRange(...selection);
        }
    }
    if (oldVideo !== templates.find(t => t.id === activeTemplateId)?.youtube?.videoId) {
        loadYouTubeForActiveTemplate();
    }
}

async function fetchWorkspace(userId) {
    const row = await readAccountData(() => supabaseClient.from("user_data")
        .select("data,updated_at").eq("user_id", userId).maybeSingle());
    if (row !== null && !Array.isArray(row?.data?.templates)) throw new Error("Invalid workspace");
    return row;
}

async function refreshAccount(background = false) {
    const state = accountSync;
    if (!canSync(state) || state.refreshing) return;
    if (state.pending) return flushCloudSave();
    const base = state.base;
    state.refreshing = true;
    try {
        const userId = activeWorkspaceUserId;
        const head = await readAccountData(() => supabaseClient.from("user_data")
            .select("updated_at").eq("user_id", userId).maybeSingle());
        if (!canSync(state) || state.pending || state.base !== base) return;
        if (!head) throw new Error("Account workspace unavailable");
        if (head.updated_at !== base) {
            const row = await fetchWorkspace(userId);
            if (!canSync(state) || state.pending || state.base !== base) return;
            if (!row) throw new Error("Account workspace unavailable");
            if (background === true && !idleForSync()) return;
            const current = templates.find(t => t.id === activeTemplateId);
            const oldVideo = current?.youtube?.videoId;
            if (current && row.data.templates.some(t => t.id === current.id)) {
                row.data.activeTemplateId = current.id;
            }
            applyAccount(row);
            render();
            if (oldVideo !== templates.find(t => t.id === activeTemplateId)?.youtube?.videoId) {
                loadYouTubeForActiveTemplate();
            }
        }
        syncNotice("");
    } catch (error) {
        console.warn("Workspace refresh failed", error);
        if (canSync(state) && !state.pending) syncNotice("Couldn’t check for changes. Tap to retry.");
    } finally {
        state.refreshing = false;
    }
}

async function loadTemplatesFromCloud() {
    const state = accountSync;
    let row;
    try {
        if (!activeWorkspaceUserId) throw new Error("No active account");
        row = await fetchWorkspace(activeWorkspaceUserId);
    } catch (error) {
        if (state !== accountSync) return "unavailable";
        console.error("Cloud load failed:", error.message);
        retryWorkspaceLoad();
        return "unavailable";
    }
    if (state !== accountSync) return "unavailable";
    let local;
    try {
        local = JSON.parse(localStorage.getItem(activeWorkspaceKey));
    } catch (error) {
        console.warn("Unable to read account cache", error);
    }
    if (typeof indexedDB !== "undefined") {
        try {
            const saved = await largeWorkspaceCache(activeWorkspaceKey);
            if (state !== accountSync) return "unavailable";
            const large = saved && JSON.parse(saved);
            if (large && large.savedAt >= (local?.savedAt || 0)) {
                state.largeCache = true;
                local = large;
            }
        } catch (error) {
            console.warn("Unable to read large account cache", error);
        }
    }
    if (state !== accountSync) return "unavailable";
    if (row === null) {
        if (state.largeCache) state.recoveredCache = JSON.stringify(local);
        return false;
    }
    if (Array.isArray(local?.templates)) {
        const sync = local.sync;
        // Older builds refreshed savedAt on unload, even when nothing changed.
        // A newer edit deserves review, never an automatic whole-account overwrite.
        const legacyEdit = !sync && local.templates.some(item => {
            const remote = row.data.templates.find(t => t.id === item.id);
            return Number(item.editedAt) > Number(remote ? remote.editedAt || 0 : row.data.savedAt || 0);
        });
        if (legacyEdit || (sync?.pending && sync.pending !== row.data.syncId)) {
            state.recoveredCache = JSON.stringify(local);
            loadTemplates();
            accountWorkspaceReady = true;
            state.base = row.updated_at ?? null;
            state.pending = sync?.pending;
            if (legacyEdit) markAccountEdit();
            state.index = sync?.index;
            if (legacyEdit || sync.conflict || sync.needsMerge ||
                (sync.base !== state.base && !(sync.sent && sync.sent === row.data.syncId))) {
                mergeWorkspace(state, row);
            }
            scheduleCloudSave(0);
            return true;
        }
    }
    applyAccount(row);
    return true;
}

function applyAccount(row) {
    const cloudData = row.data;
    if (Array.isArray(cloudData.folders)) {
        folders = cloudData.folders;
    }

    if (Array.isArray(cloudData.trash)) {
        trash = cloudData.trash;
    }

    if (Array.isArray(cloudData.templates)) {
        templates = cloudData.templates.map(normalizeTemplate);
        if (!templates.length) templates.push(makeTemplate());
    }

    editingLocked = Boolean(cloudData.editingLocked);
    showTrash = Boolean(cloudData.showTrash);

    if (cloudData.activeTemplateId &&
        templates.some(template => template.id === cloudData.activeTemplateId)) {
        activeTemplateId = cloudData.activeTemplateId;
    } else if (templates.length) {
        activeTemplateId = templates[0].id;
    }

    ensureFolders();
    pruneTrash();
    accountSync = { base: row.updated_at ?? null,
        index: workspaceIndex({ templates, folders, trash, editingLocked }) };
    accountWorkspaceReady = true;
    workspaceLoading = false;
    cacheAccount();
    if (typeof document !== "undefined") syncNotice("");
}

function moveTemplateToTrash(templateId) {
    const index =
        templates.findIndex(
            template =>
                template.id === templateId
        );

    if (index < 0) return;

    if (activeTemplateId === templateId) {
        saveYouTubeProgress();
    }

    const [template] =
        templates.splice(index, 1);

    trash.push({
        id: template.id,
        template,
        removedAt: Date.now()
    });

    if (activeTemplateId === templateId) {
        activeTemplateId =
            templates[0]?.id || null;
    }

    if (!templates.length) {
        createTemplate();
    } else {
        saveAll();
        render();
    }

    if (activeTemplateId) {
        loadYouTubeForActiveTemplate();
    }
}

function restoreTemplateFromTrash(trashId) {
    saveYouTubeProgress();

    const entry = trash.find(
        item => item.id === trashId
    );

    if (!entry) return;

    const restored = {
        ...entry.template,
        coins: normalizeCoins(entry.template.coins)
    };

    const folder = getFolderById(restored.folderId) ||
        (!restored.folderId && folders.find(f => f.title === restored.folder)) ||
        getFolderById("personal");
    restored.folderId = folder.id;
    restored.folder = folder.title;
    folder.open = true;
    templates.push(restored);

    trash = trash.filter(
        item => item.id !== trashId
    );

    activeTemplateId =
        restored.id;

    saveAll();
    render();

    loadYouTubeForActiveTemplate();
}

function canRemoveFolder(folder) {
    return folder?.removable && folder.id !== "personal";
}

function renameFolder(folderId, title) {
    const folder = getFolderById(folderId);
    if (!canRemoveFolder(folder)) return;
    folder.title = title;
    for (const template of templates) {
        if (template.folderId === folderId) template.folder = title;
    }
}

function removeFolder(folderId) {
    if (!canRemoveFolder(getFolderById(folderId))) return;
    const fallback = getFolderById("personal");
    for (const template of templates) {
        if (template.folderId === folderId) {
            template.folderId = fallback.id;
            template.folder = fallback.title;
            fallback.open = true;
        }
    }
    folders = folders.filter(item => item.id !== folderId);
}

// Array order is the persisted manual order, even when the UI is sorted.
function reorderLibraryItem(items, id, targetId, after) {
    const source = items.findIndex(item => item.id === id);
    if (source < 0 || id === targetId || !items.some(item => item.id === targetId)) return;
    const [item] = items.splice(source, 1);
    const target = items.findIndex(item => item.id === targetId);
    items.splice(target + (after ? 1 : 0), 0, item);
}

function moveTemplateToFolder(templateId, folderId, targetId = null, after = false) {
    const template = templates.find(item => item.id === templateId);
    const folder = getFolderById(folderId);
    if (!template || !folder || templateId === targetId) return;
    const changed = template.folderId !== folderId;
    template.folderId = folder.id;
    template.folder = folder.title;
    folder.open = true;
    if (targetId) {
        reorderLibraryItem(templates, templateId, targetId, after);
    } else if (changed) {
        templates.splice(templates.indexOf(template), 1);
        templates.push(template);
    }
}

function filterTypesBySelections(
    types,
    activeSelections = {}
) {
    return types.filter(type => {

        return Object.entries(
            activeSelections
        ).every(([id, rawValue]) => {

            const coin =
                DEFAULT_COIN_DEFS.find(
                    item =>
                        item.id === id
                );

            let value = rawValue;

            /*
                Compatibility with older
                saved typings that used
                the temporary midpoint
                strings.
            */

            if (
                value == null || value === "__mid_center__"
            ) {
                return true;
            }

            if (
                value === "__mid_left__" &&
                coin
            ) {
                value =
                    coin.options[0].value;
            }

            if (
                value === "__mid_right__" &&
                coin
            ) {
                value =
                    coin.options[1].value;
            }

            return (
                type.selections[id] ===
                value
            );
        });
    });
}

function eliminationPercent(total, remaining) {
    if (!total) return 0;
    const rounded = Math.round(100 * (total - remaining) / total);
    return Math.max(0, Math.min(remaining > 1 ? 99 : 100, rounded));
}

function generateTypeLibrary() {
    const library = [];

    const binaryChoices = {
        od: ["O", "D"],
        diDe: ["Di", "De"],
        oiOe: ["Oi", "Oe"],
        ns: ["N", "S"],
        ft: ["F", "T"],
        fDeMDe: ["fDe", "mDe"],
        fSmS: ["fS", "mS"],
        numOneFour: ["#1", "#4"],
        numTwoThree: ["#2", "#3"]
    };

    const keys =
        Object.keys(binaryChoices);

    function recurse(
        index,
        selections
    ) {
        if (index < keys.length) {
            const key = keys[index];

            binaryChoices[key].forEach(
                value => {
                    recurse(
                        index + 1,
                        {
                            ...selections,
                            [key]: value
                        }
                    );
                }
            );

            return;
        }

        const firstAnimal =
            personalityResult.firstAnimal(
                selections.oiOe,
                selections.diDe
            );

        if (!firstAnimal) {
            return;
        }

        /*
            First animal determines
            which axis the second animal
            must come from.
        */

        const secondChoices =
            firstAnimal === "C" ||
            firstAnimal === "B"
                ? ["S", "P"]
                : ["C", "B"];

        secondChoices.forEach(
            secondAnimal => {

                const remainingAnimals =
                    [
                        "C",
                        "S",
                        "P",
                        "B"
                    ].filter(
                        animal =>
                            animal !==
                                firstAnimal &&
                            animal !==
                                secondAnimal
                    );

                /*
                    Either one of the two
                    remaining animals can
                    occupy the final
                    parenthesized position.

                    The other is then
                    automatically third.
                */

                remainingAnimals.forEach(
                    lastAnimal => {

                        let cb;
                        let sp;

                        if (
                            firstAnimal === "C" ||
                            firstAnimal === "B"
                        ) {
                            cb =
                                firstAnimal;

                            sp =
                                secondAnimal;
                        } else {
                            sp =
                                firstAnimal;

                            cb =
                                secondAnimal;
                        }

                        const fullSelections = {
                            ...selections,
                            cb,
                            sp,
                            special:
                                `(${lastAnimal})`
                        };

                        library.push({
                            id:
                                library.length +
                                1,

                            label:
                                buildTypeLabel(
                                    fullSelections
                                ),

                            selections:
                                fullSelections
                        });
                    }
                );
            }
        );
    }

    recurse(0, {});

    console.log(
        "Complete type library:",
        library.length
    );

    return library;
}

// Published labels stay canonical regardless of the viewer's preferences.
function buildTypeLabel(selections) {
    return personalityResult.text(selections, "standard");
}

function renderPersonality(selections) {
    resultInfo.hide();
    const dialog = document.getElementById("typingInsights");
    if (dialog.open) dialog.close();
    const style = studioThemes.get("emblem");
    const button = document.getElementById("openInsights");
    button.querySelector("img")?.remove();
    if (style !== "off") {
        const icon = personalityEmblems.image(selections, style);
        icon.alt = "";
        button.append(icon);
    }
    const output = document.getElementById("typingPreview");
    const parts = personalityResult.parts(selections);
    output.replaceChildren(...parts.map(({text, topic}) => {
        if (!topic) return text;
        const span = document.createElement("span");
        span.dataset.topic = topic;
        if (/^#?x$/i.test(text)) span.className = "result-placeholder";
        span.textContent = text;
        return span;
    }));
}

function wireResultSettings() {
    const format = document.getElementById("resultFormat");
    const emblem = document.getElementById("emblemStyle");
    emblem.onchange = () => studioThemes.set("emblem", emblem.value);
    let previous;
    studioThemes.subscribe(() => {
        format.value = personalityResult.format;
        emblem.value = studioThemes.get("emblem");
        const current = format.value + emblem.value;
        if (previous && previous !== current) {
            renderPersonality(getActiveTemplate()?.selections);
            if (showProjectsMenu) renderProjectsMenu();
        }
        previous = current;
    });
    format.onchange = () => studioThemes.set("format", format.value);
}

function applyTheme() {
    document.body.classList.toggle("dark", darkMode);
    document.documentElement.style.colorScheme = darkMode ? "dark" : "light";
}

function getTemplatePreview(template) {
    return personalityResult.text(template?.selections);
}


function renderProjectsMenu() {
    savedLibrary.render();
}

async function renderNotificationsMenu() {
    const menu =
        document.getElementById(
            "notificationsMenu"
        );

    if (!menu) {
        return;
    }

    menu.innerHTML = "";

    if (!showNotificationsMenu) {
        menu.classList.remove("open");
        return;
    }

    menu.classList.add("open");

    menu.innerHTML = `
        <div class="projects-menu-header">
            <strong>Notifications</strong>
        </div>

        <div class="notification-menu-loading">
            Loading notifications...
        </div>
    `;

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        menu.innerHTML = `
            <div class="projects-menu-header">
                <strong>Notifications</strong>
            </div>

            <div class="notification-empty">
                Log in to see notifications.
            </div>
        `;

        return;
    }

    const {
        data: notifications,
        error
    } = await supabaseClient
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order(
            "created_at",
            { ascending: false }
        );

    if (error) {
        console.error(
            "Notification load failed:",
            error
        );

        menu.innerHTML = `
            <div class="projects-menu-header">
                <strong>Notifications</strong>
            </div>

            <div class="notification-empty">
                Unable to load notifications.
            </div>
        `;

        return;
    }

    const notificationRows =
        notifications || [];

    if (notificationRows.length === 0) {
        menu.innerHTML = `
            <div class="projects-menu-header">
                <strong>Notifications</strong>
            </div>

            <div class="notification-empty">
                No notifications yet.
            </div>
        `;

        return;
    }

    const actorIds = [
        ...new Set(
            notificationRows
                .map(
                    notification =>
                        notification.actor_id
                )
                .filter(Boolean)
        )
    ];

    let profileMap = {};

    if (actorIds.length > 0) {
        const {
            data: profiles,
            error: profileError
        } = await supabaseClient
            .from("profiles")
            .select("id, username")
            .in("id", actorIds);

        if (profileError) {
            console.error(
                "Notification profile lookup failed:",
                profileError
            );
        }

        (profiles || []).forEach(
            profile => {
                profileMap[profile.id] =
                    profile.username ||
                    "Unknown User";
            }
        );
    }

    menu.innerHTML = `
        <div class="projects-menu-header">
            <strong>Notifications</strong>
        </div>
    `;

    notificationRows.forEach(
        notification => {
            const item =
                document.createElement(
                    "button"
                );

            item.type = "button";
            item.className =
                "notification-item";

            if (!notification.read) {
                item.classList.add(
                    "unread"
                );
            }

            const username =
                profileMap[
                    notification.actor_id
                ] ||
                "Unknown User";

            let message =
                "You have a new notification.";

            if (
                notification.type ===
                "follow"
            ) {
                message =
                    `${username} followed you`;
            }

            if (
                notification.type ===
                "message"
            ) {
                message =
                    `${username} sent you a message`;
            }

            if (
                notification.type ===
                "typing_published"
            ) {
                message =
                    `${username} published a new typing`;
            }

            const date =
                notification.created_at
                    ? new Date(
                        notification.created_at
                    ).toLocaleString()
                    : "";

            item.innerHTML = `
                <div class="notification-message">
                    ${escapeHtml(message)}
                </div>

                ${
                    date
                        ? `
                            <div class="notification-date">
                                ${escapeHtml(date)}
                            </div>
                        `
                        : ""
                }
            `;

            item.addEventListener(
                "click",
                async () => {
                    await supabaseClient
                        .from("notifications")
                        .update({
                            read: true
                        })
                        .eq(
                            "id",
                            notification.id
                        )
                        .eq(
                            "user_id",
                            user.id
                        );

                    if (
                        notification.type ===
                            "follow" &&
                        notification.actor_id
                    ) {
                        window.location.href =
                            `profile.html?user=${encodeURIComponent(
                                notification.actor_id
                            )}`;

                        return;
                    }

                    if (
                        notification.type ===
                            "message" &&
                        notification.conversation_id
                    ) {
                        window.location.href =
                            `messages.html?conversation=${encodeURIComponent(
                                notification.conversation_id
                            )}`;

                        return;
                    }

                    if (
                        notification.type ===
                            "typing_published" &&
                        notification.typing_id
                    ) {
                        window.location.href =
                            `index.html?view=${encodeURIComponent(
                                notification.typing_id
                            )}`;
                    }
                }
            );

            menu.appendChild(item);
        }
    );
}

// Keep the fade and scrollbar alive across coin and gallery renders.
function setupNotesScrollIndicator() {
    const notesArea = document.getElementById("notesArea");
    if (!notesArea || notesArea.parentElement.querySelector(".notes-scroll-indicator")) return;

    const notesScrollIndicator =
        document.createElement("div");

    notesScrollIndicator.className =
        "notes-scroll-indicator";

    notesArea.parentElement.appendChild(
        notesScrollIndicator
    );

    function updateNotesScrollIndicator() {
        const scrollable =
            notesArea.scrollHeight > notesArea.clientHeight;

        const parentRect =
            notesArea.parentElement.getBoundingClientRect();

        const areaRect =
            notesArea.getBoundingClientRect();

        // Measure from the actual field so headings and wrapped notes share a clean cutoff.
        let partial = 0;
        if (scrollable && areaRect.height) {
            for (const field of notesArea.querySelectorAll(".note-title, textarea")) {
                const rect = field.getBoundingClientRect();
                if (rect.top >= areaRect.bottom) break;
                if (rect.bottom <= areaRect.bottom) continue;
                const line = parseFloat(getComputedStyle(field).lineHeight);
                const visible = areaRect.bottom - rect.top;
                if (line > 0) partial = Math.max(0, visible - Math.floor((visible + 0.5) / line) * line);
                break;
            }
        }
        notesArea.style.setProperty("--partial-note-line", partial + "px");

        const notesTop =
            areaRect.top - parentRect.top;

        const atTop =
            notesArea.scrollTop <= 1;

        notesArea.classList.toggle(
            "fade-top",
            scrollable && !atTop
        );

        if (!scrollable) {
            notesScrollIndicator.style.display = "none";
            return;
        }

        notesScrollIndicator.style.display = "block";

        const visibleRatio =
            notesArea.clientHeight /
            notesArea.scrollHeight;

        const indicatorHeight =
            Math.max(
                20,
                notesArea.clientHeight * visibleRatio
            );

        const maxIndicatorTravel =
            notesArea.clientHeight -
            indicatorHeight;

        const maxScroll =
            notesArea.scrollHeight -
            notesArea.clientHeight;

        const scrollRatio =
            maxScroll > 0
                ? notesArea.scrollTop / maxScroll
                : 0;

        notesScrollIndicator.style.height =
            `${indicatorHeight}px`;

        notesScrollIndicator.style.top =
            `${notesTop +
            (maxIndicatorTravel * scrollRatio)}px`;
    }

    new ResizeObserver(updateNotesScrollIndicator).observe(notesArea);
    notesArea.addEventListener("input", updateNotesScrollIndicator);

    notesArea.addEventListener(
        "scroll",
        updateNotesScrollIndicator
    );

    let notesScrollbarDragging = false;
    let notesScrollbarStartY = 0;
    let notesScrollbarStartScroll = 0;

    notesScrollIndicator.addEventListener(
        "mousedown",
        (event) => {
            notesScrollbarDragging = true;
            notesScrollbarStartY = event.clientY;
            notesScrollbarStartScroll =
                notesArea.scrollTop;

            event.preventDefault();
        }
    );

    document.addEventListener(
        "mousemove",
        (event) => {
            if (!notesScrollbarDragging) return;

            const indicatorHeight =
                notesScrollIndicator.offsetHeight;

            const availableTravel =
                notesArea.clientHeight -
                indicatorHeight;

            const availableScroll =
                notesArea.scrollHeight -
                notesArea.clientHeight;

            if (availableTravel <= 0) return;

            const movement =
                event.clientY -
                notesScrollbarStartY;

            notesArea.scrollTop =
                notesScrollbarStartScroll +
                movement *
                (availableScroll /
                availableTravel);
        }
    );

    document.addEventListener(
        "mouseup",
        () => {
            notesScrollbarDragging = false;
        }
    );
}

function renderImageGallery(activeTemplate) {
    const imageUploadArea = document.getElementById("imageUploadArea");
    const imagePlaceholder = document.getElementById("imagePlaceholder");
    const imagePreviewContainer = document.getElementById("imagePreviewContainer");

    const notesPanel = document.querySelector(".notes-panel");
    const notesArea = document.getElementById("notesArea");

    if (!imageUploadArea || !imagePlaceholder || !imagePreviewContainer) {
        return;
    }

    imagePreviewContainer.innerHTML = "";
    const images = Array.isArray(activeTemplate?.images) ? activeTemplate.images : [];

    if (!images.length) {
        imagePlaceholder.style.display = "none";
        imageUploadArea.classList.remove("has-images");
        imageUploadArea.classList.add("no-images");
        notesPanel?.classList.add("no-images");

        return;
    }

    imagePlaceholder.style.display = "none";
    imageUploadArea.classList.add("has-images");
    imageUploadArea.classList.remove("no-images");
    notesPanel?.classList.remove("no-images");


    images.forEach((image, index) => {
        const card = document.createElement("div");
        card.className = "image-preview-card";
        card.dataset.imageIndex = String(index);

const notesMaxWidth =
    Math.max(
        140,
        notesArea?.clientWidth || 140
    );

const previewMaxWidth =
    Math.max(
        140,
        imagePreviewContainer?.clientWidth || 140
    );

const maxCardWidth =
    previewMaxWidth;

    const shouldStartAtMax =
    image.startAtMax === true;

const maxCardHeight = Math.max(
    160,
    (imageUploadArea.clientHeight || 0) - 24
);

        const img = document.createElement("img");
        img.className = "image-preview";
        if (image.crop) {
            photoCrop.pixels(image).then(src => { img.src = src; })
                .catch(() => { img.alt = "Crop unavailable. Use Crop photo to reset."; });
        } else img.src = image.src;
        img.alt = `Image ${index + 1}`;
        const savedWidth = Number(image.size) || 220;
        const savedHeight = Number(image.height) || 180;
        let baseRatio = Number(image.aspectRatio) || (savedHeight / Math.max(1, savedWidth));
        if (!Number.isFinite(baseRatio) || baseRatio <= 0) {
            baseRatio = 180 / 220;
        }

let baseWidth = shouldStartAtMax
    ? maxCardWidth
    : Math.max(
        140,
        Math.min(maxCardWidth, savedWidth)
    );

let baseHeight = baseWidth * baseRatio;
        if (baseHeight > maxCardHeight) {
            baseHeight = maxCardHeight;
            baseWidth = Math.max(140, Math.min(maxCardWidth, baseHeight / baseRatio));
        }
        card.style.width = `${baseWidth}px`;
        img.style.width = "100%";
        img.style.height = `${baseHeight}px`;

        const resizeHandle = document.createElement("div");
        resizeHandle.className = "image-resize-handle";
        resizeHandle.textContent = "↘";
        img.draggable = false;
        const grip = document.createElement("button");
        grip.className = "photo-touch photo-grip";
        grip.type = "button";
        grip.textContent = "⠿";
        grip.setAttribute("aria-label", "Drag to reorder image");
        const remove = document.createElement("button");
        remove.className = "photo-touch photo-delete";
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Delete image");
        remove.onclick = () => card.dispatchEvent(new MouseEvent("contextmenu", {cancelable: true}));
        if (!viewMode && !readOnlyMode) {
            const star = document.createElement("button");
            star.className = "primary-photo";
            star.type = "button";
            star.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.7"><path d="M12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9Z"/></svg>';
            star.title = image.primary ? "Clear primary photo" : "Set as primary photo";
            star.setAttribute("aria-label", star.title);
            star.setAttribute("aria-pressed", String(!!image.primary));
            star.onclick = () => {
                if (readOnlyMode || viewMode || getActiveTemplate() !== activeTemplate || activeTemplate.images !== images) return;
                portraitThumbs.toggle(images, image);
                saveTypingEdit(activeTemplate);
                renderImageGallery(activeTemplate);
                renderProjectsMenu();
            };
            const crop = document.createElement("button");
            crop.type = "button";
            crop.className = "crop-photo";
            crop.title = "Crop photo";
            crop.setAttribute("aria-label", crop.title);
            crop.setAttribute("aria-haspopup", "dialog");
            crop.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg>';
            crop.onclick = () => photoCrop.open(activeTemplate, image);
            card.append(grip, remove, star, crop);
        }

        let gesture;
        card.onpointerdown = event => {
            if (event.target.closest(".primary-photo, .crop-photo")) return;
            if (viewMode || readOnlyMode || event.button !== 0 || gesture || event.target === remove) return;
            const resize = event.target === resizeHandle;
            if (event.pointerType !== "mouse" && !resize && event.target !== grip) return;
            event.preventDefault();
            if (resize) suppressYouTubeExpandUntil = Date.now() + 500;
            gesture = {
                id: event.pointerId, resize, x: event.clientX, y: event.clientY,
                startWidth: card.offsetWidth, heightLimit: Math.max(160, imageUploadArea.clientHeight - 24)
            };
            card.setPointerCapture(event.pointerId);
        };
        card.onpointermove = event => {
            if (gesture?.id !== event.pointerId) return;
            const dx = event.clientX - gesture.x;
            const dy = event.clientY - gesture.y;
            if (!gesture.moved && Math.hypot(dx, dy) < 5) return;
            gesture.moved = true;
            if (gesture.resize) {
                const max = Math.max(140, imagePreviewContainer.clientWidth);
                const width = Math.min(max, Math.max(140, gesture.startWidth + dx));
                gesture.width = Math.min(width, Math.max(140, gesture.heightLimit / baseRatio));
                card.style.width = gesture.width + "px";
                img.style.height = gesture.width * baseRatio + "px";
            } else {
                card.style.zIndex = "10";
                card.style.translate = dx + "px " + dy + "px";
                const scroller = matchMedia("(max-width: 1200px)").matches
                    ? document.getElementById("mediaPanel") : imageUploadArea;
                const bounds = scroller.getBoundingClientRect();
                if (event.clientY > bounds.bottom - 32) scroller.scrollTop += 12;
                if (event.clientY < bounds.top + 32) scroller.scrollTop -= 12;
            }
        };
        card.onlostpointercapture = card.onpointercancel = card.onpointerup = event => {
            if (gesture?.id !== event.pointerId) return;
            const {moved, resize, width} = gesture;
            gesture = null;
            card.style.translate = "";
            card.style.zIndex = "";
            if (!moved) return;
            if (event.type !== "pointerup") {
                card.style.width = baseWidth + "px";
                img.style.height = baseHeight + "px";
                return;
            }
            if (resize) {
                baseWidth = width;
                baseHeight = width * baseRatio;
                Object.assign(image, {size: width, height: width * baseRatio, aspectRatio: baseRatio});
            } else {
                const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".image-preview-card");
                if (!target || target === card || !imagePreviewContainer.contains(target)) return;
                const dest = Number(target.dataset.imageIndex);
                const photos = activeTemplate.images;
                portraitThumbs.rememberOrder(photos);
                [photos[index], photos[dest]] = [photos[dest], photos[index]];
            }
            saveTypingEdit(activeTemplate);
            if (!resize) render();
        };

        card.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            if (readOnlyMode || viewMode) return;
            showPopup("Delete this image?", "This removes the image from this typing.", [
                { text: "Cancel" },
                {
                    text: "Delete image",
                    action: () => {
                        if (readOnlyMode || viewMode || getActiveTemplate() !== activeTemplate) return;
                        const currentIndex = activeTemplate.images.indexOf(image);
                        if (currentIndex < 0) return;
                        activeTemplate.images.splice(currentIndex, 1);
                        saveTypingEdit(activeTemplate);
                        render();
                    }
                }
            ]);
        });

        card.appendChild(img);
        const credit = portraitGallery.credit(image);
        if (credit) img.title = credit.title;
        card.appendChild(resizeHandle);
        imagePreviewContainer.appendChild(card);
    });
}

let animalLinkObserver;
// Keep disclosure state local to the typing, outside the saved workspace.
const expandedDefinitions = new WeakMap();
const definitionUpdates = new WeakMap();
let definitionObserver;

function collapsedDefinitionHeight(style) {
    const lines = Number(style.getPropertyValue("--definition-lines")) || 4;
    return lines * parseFloat(style.lineHeight);
}

function definitionExceedsLimit(field) {
    if (!field.value || !field.clientWidth) return false;
    const style = getComputedStyle(field);
    const height = field.scrollHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    return height > collapsedDefinitionHeight(style) + 1;
}

function wireDefinitionGesture(row, template, key, label) {
    if (!expandedDefinitions.has(template)) expandedDefinitions.set(template, new Set());
    const expanded = expandedDefinitions.get(template);
    row.classList.toggle("definitions-open", expanded.has(key));
    const fields = row.querySelectorAll("textarea");

    const edge = document.createElement("div");
    edge.className = "definition-edge";
    edge.setAttribute("aria-hidden", "true");
    row.append(edge);
    let drag;
    edge.hidden = true;

    function update() {
        if (drag || !row.clientWidth) return;
        if (row.classList.contains("definitions-open")) fields.forEach(fitExpandedDefinition);
        const expandable = Array.from(fields).some(definitionExceedsLimit);
        edge.hidden = !expandable;
        if (!expandable) expanded.delete(key);
        const open = expanded.has(key);
        row.classList.toggle("definitions-open", open);
        const action = open ? "Drag up to collapse" : "Drag down to expand";
        for (const field of fields) {
            if (expandable) field.setAttribute("aria-description", action + " " + label + " definitions (Alt+Enter)");
            else field.removeAttribute("aria-description");
            if (expandable) field.setAttribute("aria-keyshortcuts", "Alt+Enter");
            else field.removeAttribute("aria-keyshortcuts");
            if (open) fitExpandedDefinition(field);
            else if (field.matches(".option-definition")) fitCoinDefinition(field);
        }
    }
    function setOpen(open) {
        if (open) expanded.add(key);
        else expanded.delete(key);
        update();
    }
    edge.onpointerdown = event => {
        if (event.button !== 0 || drag || edge.hidden) return;
        event.preventDefault();
        edge.setPointerCapture(event.pointerId);
        const height = Math.max(...Array.from(fields, field => field.clientHeight));
        // Match the collapsed textarea limits, even when dragged past the row.
        const minimum = Math.ceil(collapsedDefinitionHeight(getComputedStyle(fields[0])));
        drag = {id: event.pointerId, y: event.clientY, height, minimum, open: expanded.has(key)};
    };
    edge.onpointermove = event => {
        if (drag?.id !== event.pointerId) return;
        const dy = event.clientY - drag.y;
        const atMinimum = dy <= -4 && (!drag.open || drag.height + dy <= drag.minimum);
        if (Math.abs(dy) < 4 || atMinimum) {
            row.style.removeProperty("--definition-limit");
            row.classList.toggle("definitions-open", drag.open && !atMinimum);
            return;
        }
        row.style.setProperty("--definition-limit", Math.max(drag.minimum, drag.height + dy) + "px");
        if (!row.classList.contains("definitions-open")) {
            row.classList.add("definitions-open");
            fields.forEach(fitExpandedDefinition);
        }
    };
    edge.onpointerup = event => {
        if (drag?.id !== event.pointerId) return;
        const dy = event.clientY - drag.y;
        const open = Math.abs(dy) < 4 ? drag.open : dy > 0;
        drag = null;
        row.style.removeProperty("--definition-limit");
        setOpen(open);
    };
    edge.onlostpointercapture = () => {
        if (!drag) return;
        drag = null;
        row.style.removeProperty("--definition-limit");
        update();
    };
    for (const field of fields) {
        field.readOnly = editingLocked || readOnlyMode || viewMode;
        field.addEventListener("input", update);
        field.addEventListener("keydown", event => {
            if (!edge.hidden && event.altKey && event.key === "Enter") {
                event.preventDefault();
                setOpen(!expanded.has(key));
            }
        });
    }
    definitionUpdates.set(row, update);
    definitionObserver.observe(row);
}

function fitExpandedDefinition(field) {
    if (!field.closest(".definitions-open") || CSS.supports("field-sizing", "content")) return;
    field.style.removeProperty("--expanded-height");
    field.style.setProperty("--expanded-height", field.scrollHeight + "px");
}

// Keep the tapped coin in place through the rebuild and deferred textarea sizing.
function renderCoinSelection(target) {
    const row = target.closest(".coin-row");
    const container = row.parentElement;
    const top = row.getBoundingClientRect().top;
    const id = row.dataset.coin;
    render();
    const replacement = Array.from(container.children).find(child => child.dataset.coin === id);
    if (!replacement) return;
    function restorePosition() {
        if (replacement.isConnected) container.scrollTop += replacement.getBoundingClientRect().top - top;
    }
    restorePosition();
    requestAnimationFrame(restorePosition);
}

function connectAnimals(container, template) {
    animalLinkObserver?.disconnect();
    const {cb, sp, special} = template.selections;
    const remaining = remainingAnimals(cb, sp);
    if (!remaining.length) return;

    const buttons = remaining.map(letter => container.querySelector(`[data-animal="${letter}"]`));
    if (buttons.some(button => !button)) return;
    const last = remaining.find(letter => special === `(${letter})`);
    buttons.forEach((button, i) => {
        const letter = remaining[i];
        const other = remaining[1 - i];
        const third = !!last && letter !== last;
        const confirmed = third && template.sliderStates?.animalOrderConfirmed === true;
        button.classList.add("animal-choice");
        button.classList.toggle("animal-last", letter === last);
        button.classList.toggle("animal-confirmed", confirmed);
        button.setAttribute("aria-pressed", String(third));
        button.title = confirmed ? letter + " third, " + other + " last. Confirmed. Click to clear." :
            third ? letter + " third, " + other + " last. Click again to confirm." :
            "Choose " + letter + " third and " + other + " last";
        button.setAttribute("aria-label", button.title);
        button.onclick = event => {
            event.stopPropagation();
            if (viewMode || readOnlyMode) return;
            if (third && !confirmed) {
                // Confidence is display state, separate from the last-animal filter.
                template.sliderStates ??= {};
                template.sliderStates.animalOrderConfirmed = true;
            } else {
                clearAnimalOrder(template);
                if (!third) template.selections.special = `(${other})`;
            }
            saveTypingEdit(template);
            renderCoinSelection(button);
        };
    });

    const row = buttons[0].closest(".coin-option-row");
    const link = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const line = document.createElementNS(link.namespaceURI, "polyline");
    line.setAttribute("fill", "none");
    line.setAttribute("stroke-linejoin", "round");
    link.setAttribute("class", "animal-link");
    link.setAttribute("aria-hidden", "true");
    line.setAttribute("stroke", "currentColor");
    line.setAttribute("stroke-width", "1.4");
    line.setAttribute("stroke-linecap", "round");
    link.append(line);
    const star = coinNotes.addButton(row, "pair" + remaining.join(""));
    star.classList.add("animal-note");
    function positionLink() {
        const origin = row.getBoundingClientRect();
        const [a, b] = buttons.map(button => {
            const r = button.getBoundingClientRect();
            return {x: r.left + r.width / 2 - origin.left - origin.width / 2,
                    y: r.top + r.height / 2 - origin.top};
        });
        const sameSide = a.x * b.x > 0;
        const center = (a.x + b.x) / 2;
        const x1 = sameSide ? center : a.x * .57;
        const x2 = sameSide ? center : b.x * .57;
        const y1 = a.y + 13, y2 = b.y - 13;
        star.style.left = `calc(50% + ${(x1 + x2) / 2}px)`;
        star.style.top = (y1 + y2) / 2 + "px";
        const halfWidth = Math.ceil(Math.max(40, Math.abs(x1), Math.abs(x2)) + 2);
        const height = Math.ceil(b.y);
        link.style.width = 2 * halfWidth + "px";
        link.style.height = height + "px";
        link.setAttribute("viewBox", `${-halfWidth} 0 ${2 * halfWidth} ${height}`);
        line.setAttribute("points", `${x1},${y1} ${x2},${y2}`);
    }
    animalLinkObserver = new ResizeObserver(positionLink);
    buttons.forEach(button => animalLinkObserver.observe(button.closest(".coin-option-row")));
    positionLink();
    row.append(link);
}

// Each surviving library entry retains its position as filters change.
const radarSlots = new Map();
function renderTypeRadar(types) {
    const radar = document.getElementById("typeRadar");
    const dots = radar.querySelector(".radar-dots");
    const limit = 16;
    radar.hidden = types.length === 0 || types.length > limit;
    if (radar.hidden) {
        radarSlots.clear();
        dots.replaceChildren();
        return;
    }
    for (const type of radarSlots.keys()) {
        if (!types.includes(type)) radarSlots.delete(type);
    }
    const used = new Set(radarSlots.values());
    for (const type of types) {
        if (radarSlots.has(type)) continue;
        let slot = 0;
        while (used.has(slot)) slot++;
        used.add(slot);
        radarSlots.set(type, slot);
    }
    dots.replaceChildren(...types.map(type => {
        const slot = radarSlots.get(type);
        const angle = slot * Math.PI * (3 - Math.sqrt(5));
        const radius = 14 * Math.sqrt((slot + 1) / limit);
        const dot = document.createElementNS(dots.namespaceURI, "circle");
        dot.setAttribute("cx", 18 + radius * Math.cos(angle));
        dot.setAttribute("cy", 18 + radius * Math.sin(angle));
        dot.setAttribute("r", 1.35);
        return dot;
    }));
}

function render() {
    const container = document.getElementById("coinContainer");
    definitionObserver ??= new ResizeObserver(entries => {
        for (const {target} of entries) definitionUpdates.get(target)?.();
    });
    definitionObserver.disconnect();
    const notesArea = document.getElementById("notesArea");
    const resultsList = document.getElementById("resultsList");
    const matchingCount = document.getElementById("matchingCount");
    const progressFill = document.getElementById("progressFill");
    const templateTitleInput = document.getElementById("templateTitle");
    const projectsBtn = document.getElementById("projectsBtn");
    const lockBtn = document.getElementById("lockBtn");
    const themeBtn = document.getElementById("themeBtn");
const viewModeControls = document.getElementById("viewModeControls");

if (!container || !notesArea || !resultsList || !matchingCount || !progressFill || !templateTitleInput || !projectsBtn || !lockBtn || !themeBtn) {
    return;
}

const activeTemplate = getActiveTemplate();
if (!activeTemplate) return;

if (viewMode && viewedTemplate) {
    templateTitleInput.value = viewedTemplate.title || "Untitled Typing";
    templateTitleInput.placeholder = "Viewing Published Typing";
} else {
    templateTitleInput.value = activeTemplate.title;
    templateTitleInput.placeholder = "Title";
}

templateTitleInput.disabled = viewMode;
    document.getElementById("findPortraits").hidden = viewMode || readOnlyMode;

templateTitleInput.disabled = readOnlyMode;

videoPins.render(activeTemplate);
coinNotes.mount(notesArea, activeTemplate, readOnlyMode || viewMode, () => saveTypingEdit(activeTemplate));

if (viewModeControls) {
    viewModeControls.style.display = viewMode ? "flex" : "none";
}

    lockBtn.title = editingLocked ? "Unlock definitions" : "Lock definitions";
    lockBtn.setAttribute("aria-label", lockBtn.title);
    lockBtn.setAttribute("aria-pressed", String(editingLocked));
    themeBtn.textContent = darkMode ? "Light" : "Dark";

    renderProjectsMenu();

    const notificationsMenu =
    document.getElementById(
        "notificationsMenu"
    );

if (notificationsMenu) {
    notificationsMenu.classList.toggle(
        "open",
        showNotificationsMenu
    );
}

    const coinScroll = container.scrollTop;
    container.innerHTML = "";
    activeTemplate.coins.forEach(coin => {
        // Keep the legacy four definitions in saved data without a separate row.
        if (coin.id === "special") return;
        const row = document.createElement("div");
        row.className = "coin-row";
        row.dataset.coin = coin.id;

        const optionGrid = document.createElement("div");
        optionGrid.className = "coin-option-grid";
        const animalAxis = coin.id === "cb" || coin.id === "sp";
        if (coin.options.length === 2) {
            const selectedValue = activeTemplate.selections[coin.id];
            // Map old fractional selections for display only, leaving saved values intact.
            const marker = activeTemplate.sliderStates?.[coin.id] ?? getSliderValueFromSelection(coin, selectedValue);
            const position = Number.isInteger(marker) ? marker : marker <= 1 ? 1 : marker >= 3 ? 3 : 2;
            const pair = document.createElement("div");
            pair.className = "coin-option-pair";

            const pairRow = document.createElement("div");
            pairRow.className = "coin-option-row";


coin.options.forEach((option, index) => {
    const card = document.createElement("div");

    const sliderState = position;

    const isLeftCard = index === 0;
    const isRightCard = index === 1;

    const isHalfSelected =
        typeof sliderState === "number" &&
        (
            (isLeftCard && sliderState === 1) ||
            (isRightCard && sliderState === 3)
        );

    const isFullSelected =
        typeof sliderState === "number" &&
        (
            (isLeftCard && sliderState === 0) ||
            (isRightCard && sliderState >= 4)
        );

const halfDirectionClass =
    isRightCard &&
    (isHalfSelected || isFullSelected)
        ? " reverse"
        : "";

    const isSelected =
        selectedValue === option.value &&
        !isHalfSelected;

    card.className =
        "option-card" +
        (isSelected ? " selected" : "") +
        (isHalfSelected
            ? " slider-half-selected"
            : "") +
        (isFullSelected
            ? " slider-full-selected"
            : "") +
        halfDirectionClass;



const cycleSimpleSelection = () => {
    const currentState = position ?? 2;

    const uncertainState =
        index === 0 ? 1 : 3;

    const isThisSideSelected =
        index === 0
            ? currentState === 0 ||
              currentState === 1
            : currentState === 3 ||
              currentState === 4;

    const nextState =
        isThisSideSelected
            ? 2
            : uncertainState;

    const nextValue =
        getSelectionValueFromSlider(
            coin,
            nextState
        );

    setTemplateSelection(
        activeTemplate,
        coin,
        nextValue
    );

    activeTemplate.sliderStates[coin.id] =
        nextState;

    saveTypingEdit(activeTemplate);
    renderCoinSelection(row);
};

const button = document.createElement("button");
button.className = "option-button";
button.textContent = option.label;
if (animalAxis) button.dataset.animal = option.value;

button.onclick = (event) => {
    event.stopPropagation();

    if (viewMode) {
        return;
    }

    cycleSimpleSelection();
};

const input = document.createElement("textarea");

input.rows = 1;
input.wrap = "soft";

                const leftSideValues = [
    "O",
    "Di",
    "Oi",
    "N",
    "F",
    "fDe",
    "fS",
    "#1",
    "#2",
    "C",
    "S"
];

if (index === 0) {
    input.className =
        "option-definition left-definition";

    if (
        leftSideValues.includes(
            option.value
        )
    ) {
        // Keep the field visually aligned
        // toward the coin without reversing
        // normal typing/caret behavior.
        input.style.textAlign = "right";
    }

} else {
    input.className =
        "option-definition right-definition";
}

// English typing should always progress
// normally from left to right.
input.style.direction = "ltr";

input.addEventListener("click", event => {
    event.stopPropagation();
    if (viewMode || readOnlyMode || !editingLocked) return;
    const nextValue = activeTemplate.selections[coin.id] === option.value ? undefined : option.value;
    setTemplateSelection(activeTemplate, coin, nextValue);
    saveTypingEdit(activeTemplate);
    renderCoinSelection(row);
});

                input.placeholder = `Define ${option.label}`;
                input.value = option.definition || "";
const resizeDefinition = () => fitCoinDefinition(input);

requestAnimationFrame(() => {
    resizeDefinition();
});

input.addEventListener("input", () => {
    option.definition = input.value;

    resizeDefinition();

    saveTypingEdit(activeTemplate);
});


                if (index === 0) {
                    card.appendChild(input);
                    card.appendChild(button);
                } else {
                    card.appendChild(button);
                    card.appendChild(input);
                }

                pairRow.appendChild(card);
            });

            const certaintyBtn =
    document.createElement("button");

certaintyBtn.type = "button";
certaintyBtn.className = "coin-certainty-btn";

const currentCertaintyState = position ?? 2;

const hasSelection =
    currentCertaintyState !== 2;

const isCertain =
    currentCertaintyState === 0 ||
    currentCertaintyState === 4;

    certaintyBtn.textContent =
        isCertain ? "✓" : "?";

    certaintyBtn.title =
        isCertain
            ? "Certain"
            : "Uncertain";

certaintyBtn.style.display =
    hasSelection ? "" : "none";

    certaintyBtn.addEventListener(
    "pointerdown",
    (event) => {
        event.stopPropagation();
    }
);

certaintyBtn.onclick = (event) => {
    event.stopPropagation();

    if (
        readOnlyMode ||
        viewMode
    ) {
        return;
    }


    const state = currentCertaintyState;

    let nextState = state;

    if (state === 1) {
        nextState = 0;
    } else if (state === 0) {
        nextState = 1;
    } else if (state === 3) {
        nextState = 4;
    } else if (state === 4) {
        nextState = 3;
    } else {
        return;
    }

    activeTemplate.sliderStates[coin.id] =
        nextState;

    const nextValue =
        getSelectionValueFromSlider(
            coin,
            nextState
        );

    setTemplateSelection(
        activeTemplate,
        coin,
        nextValue
    );

    activeTemplate.sliderStates[coin.id] =
        nextState;

    saveTypingEdit(activeTemplate);
    renderCoinSelection(row);
};

pairRow.appendChild(certaintyBtn);

            pair.appendChild(pairRow);
            optionGrid.appendChild(pair);


        }

        coinNotes.addButton(row, coin.id, true);
        row.appendChild(optionGrid);
        wireDefinitionGesture(row, activeTemplate, coin.id, coin.options.map(option => option.label).join(" and "));
        coinNotes.addButton(row, coin.id);
        container.appendChild(row);
    });
    connectAnimals(container, activeTemplate);

    const stateDefinitions = document.createElement("div");
    stateDefinitions.className = "state-definition-row";

    const saviorCard = document.createElement("div");
    saviorCard.className = "state-definition-card";
    const saviorLabel = document.createElement("div");
    saviorLabel.className = "state-definition-label";
    saviorLabel.textContent = "Savior state";
    const saviorInput = document.createElement("textarea");
    saviorInput.className = "state-definition-input";
    saviorInput.placeholder = "Define savior state";
    saviorInput.value = activeTemplate.saviorState || "";

    saviorInput.addEventListener("input", () => {
     activeTemplate.saviorState = saviorInput.value;
saveTypingEdit(activeTemplate);
    });
  saviorInput.addEventListener(
    "pointerdown",
    (event) => {
        event.stopPropagation();
    }
);

saviorInput.addEventListener(
    "click",
    (event) => {
        event.stopPropagation();
    }
);
    saviorCard.appendChild(saviorLabel);
    saviorCard.appendChild(saviorInput);

    const demonCard = document.createElement("div");
    demonCard.className = "state-definition-card";
    const demonLabel = document.createElement("div");
    demonLabel.className = "state-definition-label";
    demonLabel.textContent = "Demon state";
    const demonInput = document.createElement("textarea");
    demonInput.className = "state-definition-input";
    demonInput.placeholder = "Define demon state";
    demonInput.value = activeTemplate.demonState || "";

    demonInput.addEventListener("input", () => {
        activeTemplate.demonState = demonInput.value;
saveTypingEdit(activeTemplate);
    });
demonInput.addEventListener(
    "pointerdown",
    (event) => {
        event.stopPropagation();
    }
);

demonInput.addEventListener(
    "click",
    (event) => {
        event.stopPropagation();
    }
);
    demonCard.appendChild(demonLabel);
    demonCard.appendChild(demonInput);

    stateDefinitions.appendChild(saviorCard);
    stateDefinitions.appendChild(demonCard);
    wireDefinitionGesture(stateDefinitions, activeTemplate, "states", "Savior and Demon");
    container.appendChild(stateDefinitions);
    container.scrollTop = coinScroll;

    renderImageGallery(activeTemplate);

    const filtered = filterTypesBySelections(typeLibrary, activeTemplate.selections);
    const eliminated = eliminationPercent(typeLibrary.length, filtered.length);
    renderTypeRadar(filtered);
document.getElementById("typesRemaining").textContent =
    `${filtered.length} ${filtered.length === 1 ? "Type" : "Types"}`;

    document.getElementById("typesEliminated").textContent = `${eliminated}% Eliminated`;
    const track = progressFill.ownerSVGElement;
    track.style.setProperty("--eliminated", eliminated + "%");
    if (typeLibrary.length && progressFill.hasAttribute("visibility")) {
        // Restore the first real value before enabling transitions for later edits.
        progressFill.removeAttribute("visibility");
        requestAnimationFrame(() => requestAnimationFrame(() => track.classList.add("ready")));
    }
    progressFill.classList.toggle("hud-complete", filtered.length === 1);
    const stats = progressFill.closest(".center-top-stats");
    if (filtered.length === 1) stats.dataset.completeType = filtered[0].label;
    else delete stats.dataset.completeType;
    renderPersonality(activeTemplate.selections);
    const showSocial = Boolean(personalityResult.social(activeTemplate.selections));
    resultsList.innerHTML = "";

    filtered.forEach(type => {
        const chip = document.createElement("div");
        chip.className = "result-chip";
        chip.textContent = showSocial ? type.label : type.label.replace(/#[1-4]$/, "#x");
        if (chip.textContent) {
            resultsList.appendChild(chip);
        }
    });

applyTheme();
}

function fitCoinDefinition(input) {
    if (input.closest(".definitions-open")) return fitExpandedDefinition(input);
    const style = getComputedStyle(input);
    const line = parseFloat(style.lineHeight) || 14;
    input.style.height = line + "px";
    input.style.height = Math.min(collapsedDefinitionHeight(style), Math.max(line, input.scrollHeight)) + "px";
}

document.addEventListener("studiofontchange", () => {
    document.querySelectorAll("#coinContainer .option-definition").forEach(fitCoinDefinition);
    document.querySelectorAll("#coinContainer .coin-row, #coinContainer .state-definition-row")
        .forEach(row => definitionUpdates.get(row)?.());
});

function wireEvents() {
    wireResultSettings();
    const templateTitleInput = document.getElementById("templateTitle");
    templateTitleInput.addEventListener(
    "keydown",
    (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            templateTitleInput.blur();
        }
    }
);
    const notesArea = document.getElementById("notesArea");
    const bulletBtn = document.getElementById("bulletBtn");
    bulletBtn.addEventListener("mousedown", event => event.preventDefault());
    const newTemplateBtn = document.getElementById("newTemplateBtn");
    const clearBtn = document.getElementById("clearBtn");
const projectsBtn = document.getElementById("projectsBtn");
const lockBtn = document.getElementById("lockBtn");
const themeBtn = document.getElementById("themeBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsMenu = document.getElementById("settingsMenu");

const viewModeLabel =
    document.getElementById("viewModeLabel");

const backToDatabaseBtn =
    document.getElementById("backToDatabaseBtn");

const backToPublisherProfileBtn =
    document.getElementById(
        "backToPublisherProfileBtn"
    );

const duplicateTypingBtn =
    document.getElementById("duplicateTypingBtn");

const databaseBtn = document.getElementById("databaseBtn");
const accountBtn = document.getElementById("accountBtn");
const publishBtn = document.getElementById("publishBtn");

const createAccountBtn = document.getElementById("createAccountBtn");
const loginAccountBtn = document.getElementById("loginAccountBtn");
const logoutAccountBtn = document.getElementById("logoutAccountBtn");

const accountEmailInput = document.getElementById("accountEmailInput");
const accountPasswordInput = document.getElementById("accountPasswordInput");
const accountStatus = document.getElementById("accountStatus");


if (duplicateTypingBtn) {

    duplicateTypingBtn.addEventListener(
    "click",
    async () => {

        if (!viewMode || !viewedTemplate) {
            return;
        }

const copiedTemplate = {
    ...structuredClone(viewedTemplate),

    id:
        Date.now().toString(36),

    title:
        (viewedTemplate.title ||
            "Untitled Typing") +
        " (Copy)",

    publicTypingId: null,
    publicVisibility: null,

    youtube: {
        videoId: "",
        currentTime: 0,
        enabled: true
    },

    folderId: "personal",
    folder: "Personal"
};

        sessionStorage.setItem(
            "opsPendingCopiedTyping",
            JSON.stringify(
                copiedTemplate
            )
        );

        window.location.href =
            "index.html?copied=1";
    }
);

}

if (viewMode) {

    clearBtn.style.display = "none";
    lockBtn.style.display = "none";
    databaseBtn.style.display = "none";
    publishBtn.style.display = "none";
    newTemplateBtn.style.display = "none";
    accountBtn.style.display = "none";

    projectsBtn.style.display = "";
    themeBtn.style.display = "";

    if (viewModeLabel) {
        viewModeLabel.style.display = "";
    }

if (backToDatabaseBtn) {
    backToDatabaseBtn.style.display = "";
}

if (backToPublisherProfileBtn) {
    backToPublisherProfileBtn.style.display = "";
}

if (duplicateTypingBtn) {
    duplicateTypingBtn.style.display = "";
}

    const viewYouTubeToggle =
        document.getElementById(
            "youtubeToggleBtn"
        );

    const viewYouTubePlayer =
        document.getElementById(
            "youtubePlayer"
        );

    if (viewYouTubeToggle) {
        viewYouTubeToggle.style.display =
            "none";
    }

    if (viewYouTubePlayer) {
        viewYouTubePlayer.style.display =
            "none";
    }

    document.body.classList.add(
        "youtube-disabled"
    );

} else {

    clearBtn.style.display = "";
    lockBtn.style.display = "";
    databaseBtn.style.display = "";
    publishBtn.style.display = "";
    newTemplateBtn.style.display = "";
    projectsBtn.style.display = "";
    accountBtn.style.display = "";
    themeBtn.style.display = "";

    if (viewModeLabel) {
        viewModeLabel.style.display = "none";
    }

    if (backToDatabaseBtn) {
        backToDatabaseBtn.style.display =
            "none";
    }

    if (duplicateTypingBtn) {
        duplicateTypingBtn.style.display =
            "none";
    }

    const normalYouTubeToggle =
        document.getElementById(
            "youtubeToggleBtn"
        );

    const normalYouTubePlayer =
        document.getElementById(
            "youtubePlayer"
        );

    if (normalYouTubeToggle) {
        normalYouTubeToggle.style.display =
            "";
    }

    if (normalYouTubePlayer) {
        normalYouTubePlayer.style.display =
            "";
    }
}

templateTitleInput.addEventListener("input", () => {
    const activeTemplate = getActiveTemplate();

    if (activeTemplate) {
        activeTemplate.title =
            templateTitleInput.value;

        saveTypingEdit(activeTemplate);
        render();
    }
});

if (backToDatabaseBtn) {
    backToDatabaseBtn.addEventListener(
        "click",
        () => {
            viewMode = false;
            readOnlyMode = false;
            viewedTemplate = null;

            window.location.href =
                "database.html";
        }
    );
}

if (backToPublisherProfileBtn) {

    backToPublisherProfileBtn.addEventListener(
        "click",
        () => {

            if (
                !viewMode ||
                !viewedTemplate?.publisherUserId
            ) {
                return;
            }

            window.location.href =
                `profile.html?user=${encodeURIComponent(
                    viewedTemplate.publisherUserId
                )}`;
        }
    );
}

accountBtn.addEventListener("click", async (event) => {
    event.stopPropagation();

    const accountMenu =
        document.getElementById("accountMenu");

    const openAuthBtn =
        document.getElementById("openAuthBtn");

    const changeAccountBtn =
        document.getElementById("changeAccountBtn");

    const logoutAccountBtn =
        document.getElementById("logoutAccountBtn");

    if (!accountMenu) {
        return;
    }

    let user;
    try {
        user = await readAccountUser();
    } catch {
        showError("Couldn’t check your account", "Check your connection and try again.");
        return;
    }

    /*
        Logged in:
        username + logout.

        Logged out:
        sign up / login.
    */
    if (openAuthBtn) {
        openAuthBtn.style.display =
            user ? "none" : "block";
    }

    if (changeAccountBtn) {
        changeAccountBtn.style.display =
            user ? "block" : "none";
    }

    if (logoutAccountBtn) {
        logoutAccountBtn.style.display =
            user ? "block" : "none";
    }

const willOpen =
    !accountMenu.classList.contains("open");

showProjectsMenu = false;
showNotificationsMenu = false;

settingsMenu?.classList.remove("open");

accountMenu.classList.toggle(
    "open",
    willOpen
);

render();
});


const viewProfileBtn =
    document.getElementById("viewProfileBtn");

if (viewProfileBtn) {
    viewProfileBtn.addEventListener(
        "click",
        async () => {
            const {
                data: { user }
            } =
                await supabaseClient.auth.getUser();

            if (!user) {
                showError(
                    "Not Logged In",
                    "Please log in to view your profile."
                );

                return;
            }

            window.location.href =
                `profile.html?user=${encodeURIComponent(
                    user.id
                )}`;
        }
    );
}


const openAuthBtn =
    document.getElementById("openAuthBtn");

const authMenu =
    document.getElementById("authMenu");

if (openAuthBtn && authMenu) {
    openAuthBtn.addEventListener(
        "click",
        event => {
            event.stopPropagation();

            const accountMenu =
                document.getElementById(
                    "accountMenu"
                );

            accountMenu?.classList.remove(
                "open"
            );

            authMenu.classList.add(
                "open"
            );
        }
    );
}

const usernameMenu =
    document.getElementById("usernameMenu");

const changeAccountBtn =
    document.getElementById(
        "changeAccountBtn"
    );

if (
    changeAccountBtn &&
    usernameMenu
) {
    changeAccountBtn.addEventListener(
        "click",
        event => {
            event.stopPropagation();

            const accountMenu =
                document.getElementById(
                    "accountMenu"
                );

            accountMenu?.classList.remove(
                "open"
            );

            usernameMenu.classList.add(
                "open"
            );
        }
    );
}

if (notificationsPageBtn) {
    notificationsPageBtn.addEventListener(
        "click",
        async (event) => {
            event.stopPropagation();

            showNotificationsMenu =
                !showNotificationsMenu;

                showProjectsMenu = false;

document
    .getElementById("accountMenu")
    ?.classList.remove("open");

settingsMenu?.classList.remove("open");

            showProjectsMenu = false;

            await renderNotificationsMenu();
            render();
        }
    );
}



    bulletBtn.addEventListener("click", () => coinNotes.bullet());

newTemplateBtn.addEventListener("click", () => {
    saveYouTubeProgress();

    createTemplate();

    loadYouTubeForActiveTemplate();
});

    clearBtn.addEventListener("click", () => {
        const activeTemplate = getActiveTemplate();
        if (activeTemplate) {
activeTemplate.selections = {};
activeTemplate.sliderStates = {};
saveTypingEdit(activeTemplate);
render();
        }
    });

projectsBtn.addEventListener(
    "click",
    (event) => {
        event.stopPropagation();

        if (viewMode) {
            window.location.href = "index.html?library=1";
            return;
        }

        const willOpen =
            !showProjectsMenu;

        showProjectsMenu = willOpen;
        showNotificationsMenu = false;

        document
            .getElementById("accountMenu")
            ?.classList.remove("open");

        settingsMenu?.classList.remove("open");

        render();
    }
);

    databaseBtn.addEventListener("click", (event) => {
        event.stopPropagation();
window.location.href = "database.html";
    });

    document.addEventListener("click", (event) => {
        const menu = document.getElementById("projectsMenu");
        const accountMenu = document.getElementById("accountMenu");
        const button = document.getElementById("projectsBtn");
        const accountButton = document.getElementById("accountBtn");
        if (!menu || !button) return;
        const clickedInsideMenu = (menu.contains(event.target) || (accountMenu && accountMenu.contains(event.target)));
        const clickedButton = (button.contains(event.target) || (accountButton && accountButton.contains(event.target)));
        if (!clickedInsideMenu && !clickedButton) {
            if (showProjectsMenu) {
                showProjectsMenu = false;
                renderProjectsMenu();
            }
            if (accountMenu) {
                accountMenu.classList.remove("open");
            }
        }
    });

    lockBtn.addEventListener("click", () => {
editingLocked = !editingLocked;
saveAll();
render();
    });

    themeBtn.addEventListener("click", () => {
darkMode = !darkMode;
localStorage.setItem(
    "opsDarkMode",
    String(darkMode)
);
saveAll();
render();
    });

settingsBtn?.addEventListener("click", (event) => {
    event.stopPropagation();

    const willOpen =
        !settingsMenu?.classList.contains("open");

    showProjectsMenu = false;
    showNotificationsMenu = false;

    document
        .getElementById("accountMenu")
        ?.classList.remove("open");

    settingsMenu?.classList.toggle(
        "open",
        willOpen
    );

    render();
});

document.addEventListener("click", (event) => {
    if (
        settingsMenu?.classList.contains("open") &&
        !settingsMenu.contains(event.target) &&
        !settingsBtn?.contains(event.target)
    ) {
        settingsMenu.classList.remove("open");
    }
});

function choosePublishedPhotos(template, visibility, tags = []) {
    if (readOnlyMode || viewMode || getActiveTemplate() !== template) return;
    const photos = [...(template.images || [])];
    const portrait = portraitThumbs.choose(photos);
    const publish = images => publishTyping(visibility, template, images, tags);
    if (!portrait && !template.publicTypingId) return publish([]);

    const buttons = [{text: "Cancel"}, {text: "No photos", action: () => publish([])}];
    if (portrait) buttons.push({text: "Share portrait", action: () => publish([portrait])});
    if (photos.length > 1) buttons.push({text: "Share all " + photos.length, action: () => publish(photos)});
    showPopup("Photos for " + visibility + " typing",
        "Only share photos you have permission to distribute. Cropped photos share only the visible area." +
        (template.publicTypingId ? " This replaces previously shared photos. No photos removes them from the publication." : ""),
        buttons);
    if (portrait) document.getElementById("popupMessage").append(portraitThumbs.thumb([portrait], true));
}

async function publishTyping(publishVisibility, activeTemplate, approvedPhotos = [], tags = []) {
    const stillEditing = () => activeTemplate && !readOnlyMode && !viewMode && getActiveTemplate() === activeTemplate;
    if (!stillEditing() || approvedPhotos.some(photo => !activeTemplate.images.includes(photo))) return;
    const sharedPhotos = [];
    try {
        for (const photo of approvedPhotos) sharedPhotos.push(await photoCrop.sharedCopy(photo));
    } catch {
        showError("Publish failed", "Could not prepare a cropped photo. Review the crop and try again.");
        return;
    }
    if (!stillEditing() || approvedPhotos.some(photo => !activeTemplate.images.includes(photo))) return;

    const title = (
        document.getElementById("templateTitle")?.value ||
        activeTemplate.title ||
        "Untitled Typing"
    ).trim();

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        showError(
            "Login Required",
            "Please log in before publishing."
        );
        return;
    }

    const {
        data: profile,
        error: profileError
    } = await supabaseClient
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .single();

    if (profileError || !profile) {
        console.error(
            "Profile load failed:",
            profileError
        );

        showError(
            "Publish Failed",
            "Unable to load your profile."
        );

        return;
    }

    if (!stillEditing() || user.id !== activeWorkspaceUserId) return;
const typingData = structuredClone({
    notes: activeTemplate.notes || "",
    noteEntries: activeTemplate.noteEntries || [],
    selections: activeTemplate.selections || {},
    sliderStates: activeTemplate.sliderStates || {},
    saviorState: activeTemplate.saviorState || "",
    demonState: activeTemplate.demonState || "",
    images: sharedPhotos,
    pinnedVideos: videoPins.list(activeTemplate),
    tags,
    coins: activeTemplate.coins || []
});

    const revealedType =
        buildTypeLabel(
            activeTemplate.selections || {}
        );

    let publishedId =
        activeTemplate.publicTypingId || null;

    if (publishedId) {
        const {
            data: existingPublication,
            error: lookupError
        } = await supabaseClient
            .from("public_typings")
            .select("id, user_id")
            .eq("id", publishedId)
            .maybeSingle();

        if (lookupError) {
            console.error(
                "Publication lookup failed:",
                lookupError
            );

            showError(
                "Publish Failed",
                lookupError.message
            );

            return;
        }

        if (
            !existingPublication ||
            existingPublication.user_id !== user.id
        ) {
            console.log(
                "Old publication no longer exists. Creating new one."
            );

            publishedId = null;
        }
    }

    if (!stillEditing() || user.id !== activeWorkspaceUserId) return;
    let createdNewPublication = false;

    if (publishedId) {
        const { error } = await supabaseClient
            .from("public_typings")
            .update({
                username: profile.username,
                title: title,
                data: typingData,
                revealed_type:
                    revealedType || null,
                visibility:
                    publishVisibility,
                updated_at:
                    new Date().toISOString()
            })
            .eq("id", publishedId)
            .eq("user_id", user.id);

        if (error) {
            console.error(
                "Publish update failed:",
                error
            );

            showError(
                "Publish Failed",
                error.message
            );

            return;
        }

        console.log(
            "Publication updated:",
            publishedId
        );

    } else {
        const {
            data: publishedData,
            error
        } = await supabaseClient
            .from("public_typings")
            .insert([{
                user_id: user.id,
                username: profile.username,
                title: title,
                possibilities: null,
                revealed_type:
                    revealedType || null,
                visibility:
                    publishVisibility,
                data: typingData
            }])
            .select("id")
            .single();

        if (error || !publishedData) {
            console.error(
                "Publish insert failed:",
                error
            );

            showError(
                "Publish Failed",
                error?.message ||
                    "No publication ID returned."
            );

            return;
        }

        publishedId =
            publishedData.id;

        createdNewPublication = true;

        console.log(
            "New publication created:",
            publishedId
        );
    }

    // Only notify subscribers for a genuinely new publication.
    if (createdNewPublication) {
        const {
            data: subscribers,
            error: subscribersError
        } = await supabaseClient
            .from(
                "typing_notification_subscriptions"
            )
            .select("subscriber_id")
            .eq("creator_id", user.id);

        if (subscribersError) {
            console.error(
                "Typing notification subscriber lookup failed:",
                subscribersError
            );

        } else if (subscribers?.length) {

            for (
                const subscription
                of subscribers
            ) {
                const subscriberId =
                    subscription.subscriber_id;

                const {
                    data: usersBlocked,
                    error: blockCheckError
                } = await supabaseClient.rpc(
                    "users_are_blocked",
                    {
                        user_a: user.id,
                        user_b: subscriberId
                    }
                );

                if (blockCheckError) {
                    console.error(
                        "Publish notification block check failed:",
                        blockCheckError
                    );

                    continue;
                }

                if (usersBlocked) {
                    continue;
                }

                const {
                    data: isMuted,
                    error: muteCheckError
                } = await supabaseClient.rpc(
                    "has_muted",
                    {
                        recipient_id:
                            subscriberId,
                        actor_id:
                            user.id
                    }
                );

                if (muteCheckError) {
                    console.error(
                        "Publish notification mute check failed:",
                        muteCheckError
                    );

                    continue;
                }

                if (isMuted) {
                    continue;
                }

                const {
                    error: notificationError
                } = await supabaseClient
                    .from("notifications")
                    .insert({
                        user_id:
                            subscriberId,
                        actor_id:
                            user.id,
                        type:
                            "typing_published",
                        typing_id:
                            publishedId,
                        read: false
                    });

                if (notificationError) {
                    console.error(
                        "Publish notification creation failed:",
                        notificationError
                    );
                }
            }
        }
    }

    activeTemplate.publicationTags = typingData.tags;
    activeTemplate.publicTypingId =
        publishedId;

        activeTemplate.publicVisibility =
    publishVisibility;

    saveAll();
    await flushCloudSave();

    console.log(
        "Publish successful:",
        publishedId
    );

    const wasUpdate =
    !createdNewPublication;

   showSuccess(
    wasUpdate
        ? (
            publishVisibility === "unlisted"
                ? "Typing Updated Unlisted"
                : "Typing Updated"
        )
        : (
            publishVisibility === "unlisted"
                ? "Typing Published Unlisted"
                : "Typing Published"
        )
);

}

const publishDialog = document.getElementById("publishDialog");
const choices = document.getElementById("publishChoices");
const heading = document.getElementById("publishHeading");
const definitionForm = document.getElementById("definitionPublishForm");
const description = document.getElementById("definitionDescription");
const submit = definitionForm.querySelector('[type="submit"]');
let publication;

function showPublishChoices() {
    const count = videoPins.list(publication.template).length;
    const notice = document.getElementById("pinNotice");
    notice.hidden = !count;
    notice.textContent = "Public and unlisted typings include " + count + " pinned video" + (count === 1 ? "." : "s.");
    const update = Boolean(publication.template.publicTypingId);
    heading.textContent = update ? "Update typing" : "Publish";
    choices.querySelector('[data-visibility="public"] strong').textContent =
        update ? "Update publicly" : "Publish publicly";
    choices.querySelector('[data-visibility="unlisted"] strong').textContent =
        update ? "Update unlisted" : "Publish unlisted";
    definitionForm.hidden = true;
    choices.hidden = false;
}

publishBtn.onclick = async () => {
    const template = getActiveTemplate();
    if (!template || readOnlyMode || viewMode || submit.disabled) return;
    const {data:{user}} = await supabaseClient.auth.getUser();
    if (!user) return showError("Login Required", "Please log in before publishing.");
    if (template !== getActiveTemplate() || user.id !== activeWorkspaceUserId) return;
    publication = {template,user,readTags:typingTags.edit(template.publicationTags, template.title)};
    definitionForm.reset();
    showPublishChoices();
    publishDialog.showModal();
};
document.getElementById("cancelPublish").onclick = () => publishDialog.close();
for (const button of choices.querySelectorAll("[data-visibility]")) {
    button.onclick = () => {
        publishDialog.close();
        choosePublishedPhotos(publication.template,button.dataset.visibility,publication.readTags());
    };
}
document.getElementById("publishDefinitions").onclick = () => {
    heading.textContent = "Publish definitions";
    choices.hidden = true;
    definitionForm.hidden = false;
    description.focus();
};
document.getElementById("publishBack").onclick = () => {
    showPublishChoices();
    document.getElementById("publishDefinitions").focus();
};
definitionForm.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const {template,user} = publication;
    const current = () => template === getActiveTemplate() && user.id === activeWorkspaceUserId &&
        !viewMode && !readOnlyMode && publishDialog.open;
    if (!current()) return publishDialog.close();
    submit.disabled = true;
    try {
        const {data:profile,error} = await supabaseClient.from("profiles")
            .select("username").eq("id",user.id).single();
        if (!current()) return;
        if (error || !profile) throw Error("Could not load your profile.");
        const result = await supabaseClient.from("public_definitions").insert([{
            user_id:user.id, username:profile.username,
            title:description.value.trim(), coins:publishedDefinitions(template)
        }]);
        if (result.error) throw result.error;
        publishDialog.close();
        showSuccess("Definitions Published");
    } catch (error) {
        publishDialog.close();
        showError("Publish Failed",error.message);
    } finally {
        submit.disabled = false;
    }
};

} // closes wireEvents()

async function openTypingAccessManager() {
    const activeTemplate = getActiveTemplate();

    if (!activeTemplate?.publicTypingId) {
        showError(
            "No Published Typing",
            "Publish this typing as Unlisted first."
        );
        return;
    }

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        showError(
            "Login Required",
            "Please log in first."
        );
        return;
    }

    const typingId =
        activeTemplate.publicTypingId;

    const {
        data: profiles,
        error: profilesError
    } = await supabaseClient
        .from("profiles")
        .select("id, username")
        .neq("id", user.id)
        .order("username", {
            ascending: true
        });

    if (profilesError) {
        console.error(
            "Profile lookup failed:",
            profilesError
        );

        showError(
            "Unable to Load Users",
            profilesError.message
        );

        return;
    }

    const {
        data: accessRows,
        error: accessError
    } = await supabaseClient
        .from("public_typing_access")
        .select("viewer_id")
        .eq("typing_id", typingId);

    if (accessError) {
        console.error(
            "Access lookup failed:",
            accessError
        );

        showError(
            "Unable to Load Access",
            accessError.message
        );

        return;
    }

    const selectedIds =
        new Set(
            (accessRows || []).map(
                row => row.viewer_id
            )
        );

    const overlay =
        document.createElement("div");

    overlay.className =
        "typing-access-overlay";

    overlay.innerHTML = `
        <div class="typing-access-modal">

            <div class="typing-access-header">
                <h2>Manage Access</h2>

                <button
                    type="button"
                    id="closeTypingAccessBtn">
                    ✕
                </button>
            </div>

            <input
                id="typingAccessSearch"
                type="text"
                placeholder="Search users...">

            <div
                id="typingAccessUsers"
                class="typing-access-users">
            </div>

            <div class="typing-access-actions">
                <button
                    type="button"
                    id="saveTypingAccessBtn">
                    Save Access
                </button>
            </div>

        </div>
    `;

    document.body.appendChild(overlay);

    const usersContainer =
        overlay.querySelector(
            "#typingAccessUsers"
        );

    const searchInput =
        overlay.querySelector(
            "#typingAccessSearch"
        );

    const closeBtn =
        overlay.querySelector(
            "#closeTypingAccessBtn"
        );

    const saveBtn =
        overlay.querySelector(
            "#saveTypingAccessBtn"
        );

    function renderUsers(search = "") {
        usersContainer.innerHTML = "";

        const normalizedSearch =
            search.trim().toLowerCase();

        const filteredProfiles =
            (profiles || []).filter(profile => {
                const username =
                    (
                        profile.username ||
                        "Unknown User"
                    ).toLowerCase();

                return username.includes(
                    normalizedSearch
                );
            });

        if (filteredProfiles.length === 0) {
            usersContainer.innerHTML = `
                <div>
                    No users found.
                </div>
            `;

            return;
        }

        filteredProfiles.forEach(profile => {
            const row =
                document.createElement("label");

            row.className =
                "typing-access-user";

            const username =
                profile.username ||
                "Unknown User";

            row.innerHTML = `
                <input
                    type="checkbox"
                    value="${escapeHtml(
                        profile.id
                    )}"
                    ${
                        selectedIds.has(profile.id)
                            ? "checked"
                            : ""
                    }>

                <span>
                    ${escapeHtml(username)}
                </span>
            `;

            usersContainer.appendChild(row);
        });
    }

    renderUsers();

    searchInput.addEventListener(
        "input",
        () => {
            renderUsers(
                searchInput.value
            );
        }
    );

    closeBtn.addEventListener(
        "click",
        () => {
            overlay.remove();
        }
    );

    overlay.addEventListener(
        "click",
        event => {
            if (event.target === overlay) {
                overlay.remove();
            }
        }
    );

    saveBtn.addEventListener(
        "click",
        async () => {

            saveBtn.disabled = true;

            const checkedIds =
                Array.from(
                    usersContainer.querySelectorAll(
                        'input[type="checkbox"]:checked'
                    )
                ).map(
                    checkbox =>
                        checkbox.value
                );

            const {
                error: deleteError
            } = await supabaseClient
                .from("public_typing_access")
                .delete()
                .eq(
                    "typing_id",
                    typingId
                );

            if (deleteError) {
                console.error(
                    "Access reset failed:",
                    deleteError
                );

                saveBtn.disabled = false;
                return;
            }

            if (checkedIds.length > 0) {

                const rows =
                    checkedIds.map(
                        viewerId => ({
                            typing_id: typingId,
                            viewer_id: viewerId
                        })
                    );

                const {
                    error: insertError
                } = await supabaseClient
                    .from("public_typing_access")
                    .insert(rows);

                if (insertError) {
                    console.error(
                        "Access save failed:",
                        insertError
                    );

                    saveBtn.disabled = false;
                    return;
                }
            }

            overlay.remove();

            showSuccess(
                "Unlisted access updated"
            );
        }
    );
}

async function handlePendingGuestImport(user) {

    if (!user?.id) {
        return false;
    }

    const pendingKey =
        `opsPendingGuestImport:${user.id}`;

    /*
        GOOGLE OAUTH CASE

        Before redirecting to Google we could
        save the guest workspace, but we did
        not yet know which user would return.

        Now we do.
    */
    const pendingGoogleRaw =
        localStorage.getItem(
            "opsPendingGoogleGuestImport"
        );

    if (
        !localStorage.getItem(
            pendingKey
        ) &&
        pendingGoogleRaw
    ) {
        try {
            const pendingGoogle =
                JSON.parse(
                    pendingGoogleRaw
                );

            const createdAt =
                new Date(
                    user.created_at
                ).getTime();

            const startedAt =
                Number(
                    pendingGoogle.startedAt
                );

            /*
                A newly-created Google account's
                Supabase user creation time should
                be essentially the same time as
                this OAuth attempt.

                Existing accounts have an older
                created_at and MUST NOT receive
                guest data.
            */
            const isBrandNewGoogleUser =
                Number.isFinite(
                    createdAt
                ) &&
                Number.isFinite(
                    startedAt
                ) &&
                Math.abs(
                    createdAt -
                    startedAt
                ) <
                    5 * 60 * 1000;

            if (
                isBrandNewGoogleUser &&
                pendingGoogle.workspace
            ) {
                localStorage.setItem(
                    pendingKey,
                    pendingGoogle.workspace
                );
            }

        } catch (error) {
            console.error(
                "Google guest-import marker could not be read:",
                error
            );
        }

        /*
            Whether this was a new or existing
            Google account, this OAuth attempt
            has now been resolved.
        */
        localStorage.removeItem(
            "opsPendingGoogleGuestImport"
        );
    }

    const pendingGuestRaw =
        localStorage.getItem(
            pendingKey
        );

    /*
        No pending signup import for
        this account.
    */
    if (!pendingGuestRaw) {
        return false;
    }

    /*
        Wait here until the user chooses.
        This prevents startup/cloud sync
        from running before the decision.
    */
    await new Promise(resolve => {

        showPopup(
            "Save Current Workspace?",
            "Would you like to copy the guest workspace you had when you created this account into your new account?",
            [
               {
    text: "Start Fresh",
    action: async () => {

        /*
            Clear only this account's local
            cache first.

            Never touch the actual guest
            workspace.
        */
        localStorage.removeItem(
            activeWorkspaceKey
        );

        resetWorkspaceMemory();

        /*
            Safety check:

            If this user somehow already has
            cloud data, preserve and load it
            instead of overwriting it with a
            new blank workspace.
        */
        const cloudResult =
            await loadTemplatesFromCloud();

if (cloudResult === "unavailable") return;
if (cloudResult === false) {

    /*
        Truly new account:
        create its fresh blank workspace
        and save that to Supabase.
    */
    loadTemplates();

    // Supabase confirmed there is no existing
    // cloud workspace, and the user explicitly
    // chose to start this account fresh.
    accountWorkspaceReady = true;

    await saveTemplatesToCloud();
}
        
        else {

            console.log(
                "Existing cloud workspace found. Preserving it instead of creating a blank workspace."
            );
        }

        /*
            The signup decision has now been
            handled for this account.
        */
        localStorage.removeItem(
            pendingKey
        );

        resolve();
    }
},
                {
                    text: "Keep & Save",
                    action: async () => {

                        try {
                            const guestData =
                                JSON.parse(
                                    pendingGuestRaw
                                );

                            guestData.savedAt =
                                Date.now();

                            /*
                                Copy the captured guest
                                snapshot into this account's
                                own local workspace.
                            */
                            localStorage.setItem(
                                activeWorkspaceKey,
                                JSON.stringify(
                                    guestData
                                )
                            );

                            localStorage.removeItem(
                                pendingKey
                            );

                            resetWorkspaceMemory();
loadTemplates();

// The user explicitly chose to make this
// captured guest workspace the account's
// initial workspace.
accountWorkspaceReady = true;

await saveTemplatesToCloud();

resolve();

                        } catch (error) {

                            console.error(
                                "Pending guest import failed:",
                                error
                            );

                            showError(
                                "Import Failed",
                                "Your guest workspace was left unchanged."
                            );
                        }
                    }
                }
            ]
        );
    });

    return true;
}


async function init() {
    typeLibrary = generateTypeLibrary();

    const copiedFromDatabase = new URLSearchParams(window.location.search).get("copied");

    const definitionsCopied =
    new URLSearchParams(
        window.location.search
    ).get("definitionsCopied");
    
if (copiedFromDatabase === "1" || new URLSearchParams(window.location.search).get("library") === "1") {
    showProjectsMenu = true;
}

let initialUser;
try {
    initialUser = await readAccountUser();
} catch {
    retryWorkspaceLoad();
    return;
}

setWorkspaceForUser(
    initialUser
);

let handledPendingGuestImport =
    false;

if (initialUser) {
    handledPendingGuestImport =
        await handlePendingGuestImport(
            initialUser
        );
}

/*
    Normal startup only loads the workspace
    here when there was no pending
    new-account guest decision.

    The pending-import handler already
    loads the correct account workspace
    after the user chooses.
*/
if (
    !handledPendingGuestImport &&
    !initialUser
) {
    loadTemplates();
}

await checkViewMode();

/*
    Before the page becomes editable,
    resolve the logged-in cloud state.
*/
if (!viewMode && !handledPendingGuestImport) {
    if (initialUser) {
        console.log(
            "Logged-in user detected. Loading cloud data before editing..."
        );

        const cloudResult =
    await loadTemplatesFromCloud();

if (cloudResult === "unavailable") return;
if (cloudResult === false) {
    console.log(
        "No cloud workspace exists. Creating the account's first workspace..."
    );

    loadTemplates();

    // Supabase explicitly confirmed that this
    // account has no existing cloud workspace.
    // It is now safe to create its first one.
    accountWorkspaceReady = true;

    await flushCloudSave();
}

    }
}

/*
    If a public typing was copied, the real
    account workspace has now been loaded.

    Add the copied typing to that workspace
    instead of replacing the workspace.
*/
const pendingCopiedTyping =
    sessionStorage.getItem(
        "opsPendingCopiedTyping"
    );

if (
    copiedFromDatabase === "1" &&
    pendingCopiedTyping &&
    !viewMode
) {
    try {
        const copiedTemplate =
            normalizeTemplate(
                JSON.parse(
                    pendingCopiedTyping
                )
            );

        /*
            Give it a fresh ID so it can never
            collide with an existing saved typing.
        */
        copiedTemplate.id =
            `copy-${Date.now().toString(36)}-${Math.random()
                .toString(36)
                .slice(2, 7)}`;

        copiedTemplate.editedAt = Date.now();
        templates.push(
            copiedTemplate
        );

        activeTemplateId =
            copiedTemplate.id;

        sessionStorage.removeItem(
            "opsPendingCopiedTyping"
        );

        saveAll();

        showProjectsMenu = true;

        showSuccess(
            "Typing copied successfully!"
        );
    } catch (error) {
        console.error(
            "Unable to import copied typing:",
            error
        );

        showError(
            "Copy Failed",
            "The copied typing could not be added."
        );
    }
}

/*
    If a published definition set was copied,
    the real account workspace has now loaded.

    Apply its coin and state definitions to the
    currently active typing.
*/
const pendingCopiedDefinitions =
    sessionStorage.getItem(
        "opsPendingCopiedDefinitions"
    );

if (
    definitionsCopied === "1" &&
    pendingCopiedDefinitions &&
    !viewMode
) {
    try {
        const copiedCoins =
            JSON.parse(
                pendingCopiedDefinitions
            );

        const activeTemplate =
            getActiveTemplate();

        if (
            activeTemplate &&
            Array.isArray(copiedCoins)
        ) {
            applyDefinitions(activeTemplate, copiedCoins);

            sessionStorage.removeItem(
                "opsPendingCopiedDefinitions"
            );

            saveTypingEdit(activeTemplate);

            showSuccess(
                "Definitions copied successfully!"
            );
        }
    } catch (error) {
        console.error(
            "Unable to import copied definitions:",
            error
        );

        showError(
            "Copy Failed",
            "The copied definitions could not be added."
        );
    }
}

wireEvents();

render();
if (initialUser) {
    createProfileIfMissing(initialUser).then(() => {
        if (activeWorkspaceUserId === initialUser.id) loadAccountInfo(initialUser);
    });
} else {
    loadAccountInfo(null);
}
 
    const imageUploadArea = document.getElementById("imageUploadArea");
    const imageFileInput = document.getElementById("imageFileInput");
    const addImageBtn = document.getElementById("addImageBtn");
const youtubeBrowseBtn =
    document.getElementById("youtubeBrowseBtn");

const youtubeBrowsePanel =
    document.getElementById("youtubeBrowsePanel");

const youtubeBrowseCloseBtn =
    document.getElementById("youtubeBrowseCloseBtn");

    const youtubeIframe =
    document.getElementById("youtubeIframe");

    const youtubeToggleBtn =
    document.getElementById("youtubeToggleBtn");

    const youtubeExpandBtn =
    document.getElementById("youtubeExpandBtn");

const centerPanel =
    document.querySelector(".center-panel");

const centerTopStats =
    document.querySelector(".center-top-stats");

const coinContainer =
    document.getElementById("coinContainer");

const resultsPanel =
    document.querySelector(".results-panel");

const youtubePlayerElement =
    document.getElementById("youtubePlayer");

function setYouTubeEnabled(enabled, persist = true) {
    document.body.classList.toggle(
        "youtube-disabled",
        !enabled
    );

    if (youtubeToggleBtn) {
        youtubeToggleBtn.classList.toggle(
            "off",
            !enabled
        );

        youtubeToggleBtn.title =
            enabled
                ? "Turn YouTube off"
                : "Turn YouTube on";

        youtubeToggleBtn.setAttribute(
            "aria-label",
            enabled
                ? "Turn YouTube off"
                : "Turn YouTube on"
        );
    }

    if (persist) {
        const activeTemplate =
            getActiveTemplate();

        if (activeTemplate?.youtube) {
            activeTemplate.youtube.enabled =
                enabled;

            saveTypingEdit(activeTemplate);
        }
    }
}

// Position the existing iframe without reparenting it or restarting playback.
function setupFloatingVideo(player, expand, toggle) {
    const grip = document.getElementById("moveVideo");
    const sizeGrip = document.getElementById("videoResize");
    const slot = document.getElementById("videoSlot");
    if (!grip || !player || !slot) return;
    const viewport = window.visualViewport;
    let position = null, largePosition = null, drag = null;
    let expanded = false;
    let customWidth = null, sizing = null;
    let minWidth, maxWidth;

    function layout() {
        if (document.body.classList.contains("youtube-disabled")) {
            player.style.visibility = "hidden";
            return;
        }
        const anchor = slot.getBoundingClientRect();
        const w = viewport?.width || innerWidth, h = viewport?.height || innerHeight;
        const left = (viewport?.offsetLeft || 0) + 6, top = (viewport?.offsetTop || 0) + 6;
        const bar = grip.parentElement.offsetHeight;
        const normal = Math.min(460, Math.max(240, anchor.width));
        const room = Math.max(1, h - bar - sizeGrip.offsetHeight - 12);
        maxWidth = Math.max(1, Math.floor(Math.min(955, w - 12, Math.max(240, room * 16 / 9))));
        minWidth = Math.min(240, maxWidth);
        const width = Math.min(maxWidth, expanded ? 955 : (customWidth ?? normal));
        const height = Math.min(width * 9 / 16, room);
        sizeGrip.setAttribute("aria-valuemin", minWidth);
        sizeGrip.setAttribute("aria-valuemax", maxWidth);
        sizeGrip.setAttribute("aria-valuenow", Math.round(width));
        sizeGrip.setAttribute("aria-valuetext", Math.round(width) + " pixels wide");
        const pos = expanded ? largePosition : position;
        const x = pos?.x ?? (expanded ? left + (w - 12 - width) / 2 : anchor.left);
        const y = pos?.y ?? (expanded ? top + (h - 12 - height - bar) / 2 : anchor.top);
        const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
        player.style.width = width + "px";
        player.style.height = height + "px";
        player.style.left = clamp(x, left, left + w - width - 12) + "px";
        player.style.top = clamp(y, top, top + room - height) + bar + "px";
        const space = top + h - player.getBoundingClientRect().top - 12;
        const above = h - space - bar - 12;
        const flip = space < 160 && above > space;
        player.classList.toggle("results-above", flip);
        player.style.setProperty("--video-results-height", Math.max(0, flip ? above : space) + "px");
        // The initial CSS box fills the viewport until its dock has been measured.
        player.style.removeProperty("visibility");
    }
    function move(pos) {
        if (expanded) largePosition = pos;
        else position = pos;
        layout();
    }
    grip.onpointerdown = event => {
        if (event.button !== 0 || drag) return;
        const rect = grip.parentElement.getBoundingClientRect();
        drag = {id:event.pointerId, x:event.clientX - rect.left, y:event.clientY - rect.top};
        grip.setPointerCapture(event.pointerId);
    };
    grip.onpointermove = event => {
        if (drag?.id === event.pointerId) move({x:event.clientX - drag.x, y:event.clientY - drag.y});
    };
    grip.onlostpointercapture = () => { drag = null; };
    grip.ondblclick = () => move(null);
    grip.onkeydown = event => {
        if (event.key === "Home") { event.preventDefault(); move(null); return; }
        const delta = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]}[event.key];
        if (!delta) return;
        event.preventDefault();
        const r = grip.parentElement.getBoundingClientRect();
        move({x:r.left + delta[0]*20, y:r.top + delta[1]*20});
    };
    function resizeVideo(large) {
        expanded = large;
        player.classList.toggle("large-video", large);
        expand.title = large ? "Collapse YouTube" : "Expand YouTube";
        expand.setAttribute("aria-label", expand.title);
        layout();
    }
    expand.onclick = () => resizeVideo(!expanded);
    function scaleTo(width) {
        customWidth = Math.round(Math.min(maxWidth, Math.max(minWidth, width)));
        if (expanded) {
            const rect = grip.parentElement.getBoundingClientRect();
            position = {x:rect.left, y:rect.top};
            resizeVideo(false);
        } else layout();
    }
    sizeGrip.onpointerdown = event => {
        if (event.button !== 0 || sizing) return;
        sizing = {id:event.pointerId, x:event.clientX, y:event.clientY, width:player.offsetWidth};
        sizeGrip.setPointerCapture(event.pointerId);
    };
    sizeGrip.onpointermove = event => {
        if (sizing?.id !== event.pointerId) return;
        const dx = event.clientX - sizing.x, dy = event.clientY - sizing.y;
        scaleTo(sizing.width + (Math.abs(dx) >= Math.abs(dy) ? dx : dy * 16 / 9));
    };
    sizeGrip.onlostpointercapture = () => { sizing = null; };
    sizeGrip.ondblclick = () => { customWidth = null; resizeVideo(false); };
    sizeGrip.onkeydown = event => {
        const width = player.offsetWidth;
        const sizes = {ArrowLeft:width-32, ArrowDown:width-32, ArrowRight:width+32,
            ArrowUp:width+32, Home:minWidth, End:maxWidth};
        if (!Object.hasOwn(sizes, event.key)) return;
        event.preventDefault();
        scaleTo(sizes[event.key]);
    };
    document.getElementById("closeVideo").onclick = () => toggle.click();
    window.addEventListener("resize", layout);
    window.addEventListener("pageshow", layout);
    viewport?.addEventListener("resize", layout);
    viewport?.addEventListener("scroll", layout);
    new ResizeObserver(layout).observe(slot);
    new MutationObserver(() => {
        if (document.body.classList.contains("youtube-disabled")) resizeVideo(false);
        else layout();
    }).observe(document.body, {attributes:true, attributeFilter:["class"]});
    layout();
}

setupFloatingVideo(youtubePlayerElement, youtubeExpandBtn, youtubeToggleBtn);
videoPins.setup();

loadYouTubeForActiveTemplate();

if (youtubeToggleBtn) {
    youtubeToggleBtn.addEventListener(
        "click",
        () => {
            if (viewMode) {
                videoPins.closePreview();
                return;
            }
            const currentlyDisabled =
                document.body.classList.contains(
                    "youtube-disabled"
                );

            setYouTubeEnabled(currentlyDisabled);
            videoPins.render(getActiveTemplate());
            if (currentlyDisabled) suggestInterview(true);
            else hideInterview();
        }
    );
}

function attachYouTubePlayerTracking() {
    if (
        !youtubeIframe ||
        typeof YT === "undefined" ||
        !YT.Player
    ) {
        return;
    }

    if (youtubePlayer) {
        return;
    }

    youtubePlayer =
        new YT.Player(
            youtubeIframe,
            {
                events: {
                    onReady: () => {
                        startYouTubeProgressTracking();
                    },

                    onStateChange: event => {
                        if (
                            event.data ===
                            YT.PlayerState.PLAYING
                        ) {
                            startYouTubeProgressTracking();
                        }

                        if (
                            event.data ===
                                YT.PlayerState.PAUSED ||
                            event.data ===
                                YT.PlayerState.ENDED
                        ) {
                            saveYouTubeProgress();
                        }

if (
    event.data ===
    YT.PlayerState.ENDED
) {
    const activeTemplate =
        getActiveTemplate();

    if (activeTemplate?.youtube) {
        activeTemplate.youtube.currentTime = 0;
        saveAll();
    }
}                    }
                }
            }
        );
}

function startYouTubeProgressTracking() {
    if (youtubeProgressTimer) {
        return;
    }

    youtubeProgressTimer =
        setInterval(
            () => {
                saveYouTubeProgress();
            },
            3000
        );
}

// ALSO PASTE THIS PART HERE:
if (
    typeof YT !== "undefined" &&
    YT.Player
) {
    attachYouTubePlayerTracking();
} else {
    window.onYouTubeIframeAPIReady =
        () => {
            attachYouTubePlayerTracking();
        };
}

const youtubeSearchInput =
    document.getElementById("youtubeSearchInput");

    const youtubeAccountBtn =
    document.getElementById(
        "youtubeAccountBtn"
    );
if (
    youtubeAccessToken &&
    youtubeAccountBtn
) {
    youtubeAccountBtn.textContent =
    "✓";

youtubeAccountBtn.classList.add(
    "connected"
);
    youtubeAccountBtn.title =
        "YouTube connected";
}

    if (
    typeof google !== "undefined" &&
    google.accounts?.oauth2
) {
    youtubeTokenClient =
        google.accounts.oauth2.initTokenClient({
            client_id:
                YOUTUBE_CLIENT_ID,

            scope:
                "https://www.googleapis.com/auth/youtube.readonly",

            callback: async response => {

                if (
                    !response ||
                    !response.access_token
                ) {
                    console.error(
                        "YouTube authorization failed:",
                        response
                    );

                    return;
                }

                youtubeAccessToken =
    response.access_token;

                sessionStorage.setItem(
    "opsYouTubeAccessToken",
    youtubeAccessToken
);

                console.log(
                    "YouTube account connected."
                );

                if (youtubeAccountBtn) {
                    youtubeAccountBtn.textContent =
    "✓";

youtubeAccountBtn.classList.add(
    "connected"
);
                    youtubeAccountBtn.title =
                        "YouTube connected";
                }

                await loadYouTubeAccount();
            }
        });
}

if (
    youtubeAccountBtn &&
    youtubeTokenClient
) {
    youtubeAccountBtn.addEventListener(
        "click",
        () => {
            youtubeTokenClient
                .requestAccessToken();
        }
    );
}

    if (
    youtubeBrowseBtn &&
    youtubeBrowsePanel
) {
    youtubeBrowseBtn.addEventListener(
        "click",
        () => {
            youtubeBrowsePanel.classList.add(
                "open"
            );
        }
    );
}

if (
    youtubeBrowseCloseBtn &&
    youtubeBrowsePanel
) {
    youtubeBrowseCloseBtn.addEventListener(
        "click",
        () => {
            youtubeBrowsePanel.classList.remove(
                "open"
            );
        }
    );
}

const youtubeResultItems =
    document.querySelectorAll(
        ".youtube-result-item"
    );

youtubeResultItems.forEach(
    item => {
        item.addEventListener(
            "click",
            () => {
                const videoId =
                    item.dataset.videoId;

                if (
                    !videoId ||
                    !youtubeIframe
                ) {
                    return;
                }

const activeTemplate =
    getActiveTemplate();

if (activeTemplate?.youtube) {
    activeTemplate.youtube.videoId =
        videoId;

    activeTemplate.youtube.currentTime =
        0;

    saveTypingEdit(activeTemplate);
    videoPins.render(activeTemplate);
}

youtubeIframe.src =
                    `https://www.youtube.com/embed/${encodeURIComponent(
                        videoId
                    )}?enablejsapi=1&autoplay=1`;

                if (youtubeBrowsePanel) {
                    youtubeBrowsePanel.classList.remove(
                        "open"
                    );
                }
            }
        );
    }
);

let youtubeSearchTimer = null;

function getYouTubeVideoId(value) {
    const text =
        String(value || "").trim();

    if (!text) {
        return null;
    }

    try {
        const url = new URL(text);

        // youtu.be/VIDEO_ID
        if (
            url.hostname === "youtu.be" ||
            url.hostname === "www.youtu.be"
        ) {
            return url.pathname
                .split("/")
                .filter(Boolean)[0] || null;
        }

        if (
            url.hostname === "youtube.com" ||
            url.hostname === "www.youtube.com" ||
            url.hostname === "m.youtube.com"
        ) {
            // youtube.com/watch?v=VIDEO_ID
            if (url.pathname === "/watch") {
                return url.searchParams.get("v");
            }

            // youtube.com/shorts/VIDEO_ID
            if (
                url.pathname.startsWith(
                    "/shorts/"
                )
            ) {
                return url.pathname
                    .split("/")[2] || null;
            }

            // youtube.com/embed/VIDEO_ID
            if (
                url.pathname.startsWith(
                    "/embed/"
                )
            ) {
                return url.pathname
                    .split("/")[2] || null;
            }

            // youtube.com/live/VIDEO_ID
            if (
                url.pathname.startsWith(
                    "/live/"
                )
            ) {
                return url.pathname
                    .split("/")[2] || null;
            }
        }
    } catch (error) {
        // It isn't a URL, so normal
        // YouTube search can handle it.
    }

    return null;
}

async function loadYouTubeAccount() {

    if (!youtubeAccessToken) {
        return;
    }

    const resultsContainer =
        document.querySelector(
            ".youtube-browse-results"
        );

    if (!resultsContainer) {
        return;
    }

    resultsContainer.innerHTML =
        `<div class="youtube-search-status">
            Loading your YouTube...
        </div>`;

    try {

        const response =
            await fetch(
                "https://www.googleapis.com/youtube/v3/subscriptions" +
                "?part=snippet" +
                "&mine=true" +
                "&maxResults=20",
                {
                    headers: {
                        Authorization:
                            `Bearer ${youtubeAccessToken}`
                    }
                }
            );

        const data =
            await response.json();

        if (!response.ok) {
            console.error(
                "YouTube account load failed:",
                data
            );

            resultsContainer.innerHTML =
                `<div class="youtube-search-status">
                    Unable to load YouTube account.
                </div>`;

            return;
        }

        resultsContainer.innerHTML = "";

        (data.items || []).forEach(
            subscription => {

                const snippet =
                    subscription.snippet || {};

                const channelId =
                    snippet.resourceId?.channelId;

                const item =
                    document.createElement(
                        "button"
                    );

                item.type = "button";
                item.className =
                    "youtube-result-item";

                const thumbnail =
                    snippet.thumbnails
                        ?.medium?.url ||
                    snippet.thumbnails
                        ?.default?.url ||
                    "";

                item.innerHTML = `
                    <img
                        class="youtube-result-thumb"
                        src="${thumbnail}"
                        alt=""
                    >

                    <div class="youtube-result-text">
                        <strong></strong>
                        <span>Subscription</span>
                    </div>
                `;

                item.querySelector(
    "strong"
).textContent =
    snippet.title ||
    "YouTube channel";

item.dataset.channelId =
    channelId || "";

item.onclick = async () => {
    console.log(
        "YouTube subscription clicked:",
        snippet.title,
        channelId
    );

    if (!channelId) {
        console.error(
            "Subscription has no channel ID:",
            subscription
        );
        return;
    }

    // Give immediate visual feedback so we
    // know the click actually registered.
    resultsContainer.innerHTML = `
        <div class="youtube-search-status">
            Opening ${snippet.title || "channel"}...
        </div>
    `;

    await loadYouTubeChannelVideos(
        channelId,
        snippet.title ||
            "YouTube channel"
    );
};

resultsContainer.appendChild(
    item
);
            }
        );

    } catch (error) {

        console.error(
            "YouTube account request failed:",
            error
        );
    }
}

async function loadYouTubeChannelVideos(
    channelId,
    channelTitle
) {
    const resultsContainer =
        document.querySelector(
            ".youtube-browse-results"
        );

    if (!resultsContainer) {
        return;
    }

    resultsContainer.innerHTML = `
        <div class="youtube-channel-header">
            <button
                type="button"
                class="youtube-channel-back"
            >
                ← Back
            </button>

            <strong></strong>
        </div>

        <div class="youtube-search-status">
            Loading videos...
        </div>
    `;

    resultsContainer
        .querySelector(
            ".youtube-channel-header strong"
        )
        .textContent = channelTitle;

    resultsContainer
        .querySelector(
            ".youtube-channel-back"
        )
        .addEventListener(
            "click",
            () => {
                loadYouTubeAccount();
            }
        );

    try {
        const url =
            "https://www.googleapis.com/youtube/v3/search" +
            "?part=snippet" +
            "&type=video" +
            "&order=date" +
            "&videoEmbeddable=true" +
            "&videoSyndicated=true" +
            "&maxResults=20" +
            `&channelId=${encodeURIComponent(
                channelId
            )}` +
            `&key=${encodeURIComponent(
                YOUTUBE_API_KEY
            )}`;

        const response =
            await fetch(url);

        const data =
            await response.json();

        if (!response.ok) {
            console.error(
                "Channel video load failed:",
                data
            );

            resultsContainer.innerHTML = `
                <button
                    type="button"
                    class="youtube-channel-back"
                >
                    ← Back
                </button>

                <div class="youtube-search-status">
                    Unable to load channel videos.
                </div>
            `;

            resultsContainer
                .querySelector(
                    ".youtube-channel-back"
                )
                .addEventListener(
                    "click",
                    () => {
                        loadYouTubeAccount();
                    }
                );

            return;
        }

        const items =
            data.items || [];

        resultsContainer.innerHTML = `
            <div class="youtube-channel-header">
                <button
                    type="button"
                    class="youtube-channel-back"
                >
                    ← Back
                </button>

                <strong></strong>
            </div>
        `;

        resultsContainer
            .querySelector(
                ".youtube-channel-header strong"
            )
            .textContent = channelTitle;

        resultsContainer
            .querySelector(
                ".youtube-channel-back"
            )
            .addEventListener(
                "click",
                () => {
                    loadYouTubeAccount();
                }
            );

        items.forEach(result => {
            const videoId =
                result.id?.videoId;

            if (!videoId) {
                return;
            }

            const snippet =
                result.snippet || {};

            const item =
                document.createElement(
                    "button"
                );

            item.type = "button";
            item.className =
                "youtube-result-item";

            const thumbnail =
                snippet.thumbnails
                    ?.medium?.url ||
                snippet.thumbnails
                    ?.default?.url ||
                "";

            item.innerHTML = `
                <img
                    class="youtube-result-thumb"
                    src="${thumbnail}"
                    alt=""
                >

                <div class="youtube-result-text">
                    <strong></strong>
                    <span></span>
                </div>
            `;

            item.querySelector(
                "strong"
            ).textContent =
                snippet.title ||
                "Untitled video";

            item.querySelector(
                "span"
            ).textContent =
                snippet.channelTitle ||
                channelTitle;

item.addEventListener(
    "click",
    () => {
        if (!youtubeIframe) {
            return;
        }

        const activeTemplate =
            getActiveTemplate();

        if (activeTemplate?.youtube) {
            videoPins.remember(videoId, snippet.title);
            activeTemplate.youtube.videoId =
                videoId;

            activeTemplate.youtube.currentTime =
                0;

            activeTemplate.youtube.enabled =
                true;

            saveTypingEdit(activeTemplate);
        }

        videoPins.render(activeTemplate);
        setYouTubeEnabled(
            true,
            false
        );

        youtubeIframe.src =
            `https://www.youtube.com/embed/${encodeURIComponent(
                videoId
            )}?enablejsapi=1&autoplay=1`;

        youtubeBrowsePanel
            ?.classList
            .remove("open");
    }
);

            resultsContainer.appendChild(
                item
            );
        });

    } catch (error) {
        console.error(
            "Channel video request failed:",
            error
        );
    }
}

let youtubeSearchRequest;

function showYouTubeFallback(container, query, message) {
    const status = document.createElement("div");
    status.className = "youtube-search-status";
    status.setAttribute("role", "status");
    const link = document.createElement("a");
    link.href = "https://www.youtube.com/results?search_query=" + encodeURIComponent(query);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Search on YouTube";
    status.append(message + " ", link, " and paste a video link here.");
    container.replaceChildren(status);
}

async function searchYouTube(query) {
    const request = new AbortController();
    youtubeSearchRequest = request;
    const resultsContainer =
        document.querySelector(
            ".youtube-browse-results"
        );

    if (!resultsContainer) {
        return;
    }

    if (!query) {
        resultsContainer.innerHTML = "";
        return;
    }

    resultsContainer.innerHTML =
        `<div class="youtube-search-status">
            Searching...
        </div>`;

    try {
        const url =
            "https://www.googleapis.com/youtube/v3/search" +
            "?part=snippet" +
            "&type=video" +
"&videoEmbeddable=true" +
"&videoSyndicated=true" +
"&maxResults=10" +
            `&q=${encodeURIComponent(query)}` +
            `&key=${encodeURIComponent(YOUTUBE_API_KEY)}`;

        const response = await fetch(url, {
            signal: request.signal,
            referrerPolicy: "origin"
        });
        const data = await response.json();
        if (request.signal.aborted) return;

        if (!response.ok) {
            const reason = data.error?.errors?.[0]?.reason;
            console.warn("YouTube search failed", response.status, reason);
            const message = reason === "quotaExceeded" || response.status === 429
                ? "YouTube search limit reached."
                : response.status === 403 ? "YouTube denied this search." : "YouTube search is unavailable.";
            showYouTubeFallback(resultsContainer, query, message);
            return;
        }

        resultsContainer.innerHTML = "";

        (data.items || []).forEach(
            result => {
                const videoId =
                    result.id?.videoId;

                if (!videoId) {
                    return;
                }

                const snippet =
                    result.snippet || {};

                const item =
                    document.createElement(
                        "button"
                    );

                item.type = "button";
                item.className =
                    "youtube-result-item";

                item.dataset.videoId =
                    videoId;

                const thumbnail =
                    snippet.thumbnails
                        ?.medium
                        ?.url ||
                    snippet.thumbnails
                        ?.default
                        ?.url ||
                    "";

                item.innerHTML = `
                    <img
                        class="youtube-result-thumb"
                        src="${thumbnail}"
                        alt=""
                    >

                    <div class="youtube-result-text">
                        <strong></strong>
                        <span></span>
                    </div>
                `;

                item.querySelector(
                    "strong"
                ).textContent =
                    snippet.title ||
                    "Untitled video";

                item.querySelector(
                    "span"
                ).textContent =
                    snippet.channelTitle ||
                    "";

item.addEventListener(
    "click",
    () => {
        if (!youtubeIframe) {
            return;
        }

        const activeTemplate =
            getActiveTemplate();

        if (activeTemplate?.youtube) {
            videoPins.remember(videoId, snippet.title);
            activeTemplate.youtube.videoId =
                videoId;

            activeTemplate.youtube.currentTime =
                0;

            activeTemplate.youtube.enabled =
                true;

            saveTypingEdit(activeTemplate);
        }

        videoPins.render(activeTemplate);
        setYouTubeEnabled(
            true,
            false
        );

        youtubeIframe.src =
            `https://www.youtube.com/embed/${encodeURIComponent(
                videoId
            )}?enablejsapi=1&autoplay=1`;

        youtubeBrowsePanel
            ?.classList
            .remove("open");
    }
);

                resultsContainer.appendChild(
                    item
                );
            }
        );
        if (!resultsContainer.childElementCount) {
            showYouTubeFallback(resultsContainer, query, "No playable results found.");
        }
    } catch (error) {
        if (!request.signal.aborted) {
            showYouTubeFallback(resultsContainer, query, "Couldn’t reach YouTube.");
        }
    }
}

function hideInterview() {
    const suggestion = youtubeBrowsePanel?.querySelector(".interview-suggestion");
    if (!suggestion) return;
    suggestion.remove();
    youtubeBrowsePanel.classList.remove("open");
}

function suggestInterview(powerOn = false) {
    hideInterview();
    const title = document.getElementById("templateTitle")?.value.trim();
    const results = youtubeBrowsePanel?.querySelector(".youtube-browse-results");
    if (!title || !results || !youtubeSearchInput || (!powerOn && youtubeSearchInput.value.trim()) ||
        document.body.classList.contains("youtube-disabled")) return;

    clearTimeout(youtubeSearchTimer);
    youtubeSearchRequest?.abort();
    const query = title + " interview";
    const suggestion = document.createElement("button");
    suggestion.type = "button";
    suggestion.className = "youtube-search-status interview-suggestion";
    suggestion.textContent = query;
    suggestion.title = "Search YouTube for " + query;
    suggestion.onclick = () => {
        hideInterview();
        youtubeSearchInput.value = query;
        clearTimeout(youtubeSearchTimer);
        youtubeSearchRequest?.abort();
        youtubeBrowsePanel.classList.add("open");
        searchYouTube(query);
    };
    results.replaceChildren(suggestion);
    youtubeBrowsePanel.classList.add("open");
}

if (youtubeSearchInput) {
    function reopenVideoSearch() {
        if (!youtubeBrowsePanel || youtubeBrowsePanel.classList.contains("open")) return;
        if (!youtubeSearchInput.value.trim()) {
            suggestInterview();
            return;
        }
        // Picking a video hides the list but leaves its results and scroll position intact.
        youtubeBrowsePanel.classList.add("open");
    }
    youtubeSearchInput.addEventListener("focus", reopenVideoSearch);
    youtubeSearchInput.addEventListener("click", reopenVideoSearch);
    document.addEventListener("pointerdown", event => {
        if (event.target === youtubeSearchInput || event.target.closest(".interview-suggestion")) return;
        hideInterview();
    }, true);
    // Embedded players receive pointer events in their own document.
    window.addEventListener("blur", () => {
        setTimeout(() => {
            if (document.activeElement?.tagName === "IFRAME") hideInterview();
        }, 0);
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            hideInterview();
            youtubeBrowsePanel?.classList.remove("open");
        }
    });
    youtubeSearchInput.addEventListener(
        "input",
        () => {
            youtubeSearchRequest?.abort();
            document.querySelector(".youtube-browse-results")?.replaceChildren();
            const query =
                youtubeSearchInput
                    .value
                    .trim();

            if (youtubeBrowsePanel) {
                youtubeBrowsePanel.classList.toggle(
                    "open",
                    Boolean(query)
                );
            }

            const pastedVideoId =
                getYouTubeVideoId(query);

            if (
                pastedVideoId &&
                youtubeIframe
            ) {
                if (youtubeSearchTimer) {
                    clearTimeout(
                        youtubeSearchTimer
                    );
                }

const activeTemplate =
    getActiveTemplate();

if (activeTemplate?.youtube) {
    activeTemplate.youtube.videoId =
        pastedVideoId;

    activeTemplate.youtube.currentTime =
        0;

    saveTypingEdit(activeTemplate);
    videoPins.render(activeTemplate);
}

youtubeIframe.src =
    `https://www.youtube.com/embed/${encodeURIComponent(
        pastedVideoId
    )}?enablejsapi=1&autoplay=1`;

                if (youtubeBrowsePanel) {
                    youtubeBrowsePanel.classList.remove(
                        "open"
                    );
                }

                youtubeSearchInput.value = "";

                return;
            }

            // the existing normal YouTube
            // search timer code continues here

            if (youtubeSearchTimer) {
                clearTimeout(
                    youtubeSearchTimer
                );
            }

            youtubeSearchTimer =
                setTimeout(
                    () => {
                        searchYouTube(query);
                    },
                    350
                );
        }
    );
}

if (readOnlyMode) {

    addImageBtn.style.display = "none";

} else {

    addImageBtn.style.display = "";

}

if (imageUploadArea && imageFileInput && addImageBtn) {
        addImageBtn.addEventListener("click", event => {
            event.stopPropagation();
            if (viewMode || readOnlyMode) {
                return;
            }

            imageFileInput.click();
        });

        imageUploadArea.addEventListener("click", (event) => {
            if (readOnlyMode || viewMode) {
                return;
            }

            if (event.target !== imageFileInput && !event.target.closest(".image-preview-card, #findPortraits")) {
                imageFileInput.click();
            }
        });

        wireImageImport(imageUploadArea, imageFileInput);
    }
}

async function checkViewMode() {

    const params = new URLSearchParams(window.location.search);

    const typingId = params.get("view");

    if (!typingId) {
        return;
    }

    viewMode = true;
    document.body.classList.add("viewing-typing");

    const {
    data,
    error
} = await supabaseClient
    .rpc(
        "get_visible_typing",
        {
            requested_id: typingId
        }
    )
    .maybeSingle();

    if (error || !data) {
        showError("Unable to Load", "This typing could not be found.");
        return;
    }

typingTags.display(document.getElementById("viewTags"), data.data.tags);
notePatterns.mount(data.data.notes || data.data.noteEntries?.map(entry => entry.text).join("\n"));
viewedTemplate = {

    id: data.id,
    publicTypingId: data.id ?? typingId,

    publisherUserId:
        data.user_id,

    title: data.title,

    notes: data.data.notes || "",
    noteEntries: data.data.noteEntries || [],
    pinnedVideos: videoPins.list(data.data),
    publicationTags: typingTags.clean(data.data.tags),

        selections: data.data.selections || {},

        sliderStates: data.data.sliderStates || {},

        saviorState: data.data.saviorState || "",

        demonState: data.data.demonState || "",

        images: data.data.images || [],

        coins: normalizeCoins(data.data.coins)

    };

}

if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", () => {
        if (CSS.supports("field-sizing", "content")) return;
        const container = document.getElementById("coinContainer");
        if (!container) return;
        const fit = () => container.querySelectorAll(".definitions-open textarea").forEach(fitExpandedDefinition);
        new ResizeObserver(fit).observe(container);
        new MutationObserver(fit).observe(container, {childList:true});
        container.addEventListener("input", event => {
            if (event.target.matches(".state-definition-input")) fitExpandedDefinition(event.target);
        });
        document.addEventListener("studiofontchange", fit);
    });
    document.addEventListener("DOMContentLoaded", setupNotesScrollIndicator);
    document.addEventListener("DOMContentLoaded", init);
}

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        if (accountSync.pending) flushCloudSave();
        else if (!activeWorkspaceUserId) saveTemplates();
    } else refreshAccount();
});
function idleForSync() {
    return !document.hidden && navigator.onLine !== false &&
        !document.activeElement?.matches("input,textarea,[contenteditable=true]") &&
        !document.querySelector(".popup-overlay.open, .projects-menu.open");
}

setInterval(() => {
    if (canSync(accountSync) && !accountSync.pending && idleForSync()) refreshAccount(true);
}, 30000);

window.addEventListener("online", refreshAccount);
window.addEventListener("focus", refreshAccount);
window.addEventListener("pageshow", event => {
    if (event.persisted) refreshAccount();
});
window.addEventListener("beforeunload", () => {
    saveYouTubeProgress();
    if (!activeWorkspaceUserId) saveTemplates();
});

if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        filterTypesBySelections,
        generateTypeLibrary,
        buildTypeLabel
    };
}

// =========================
// OP Studio Popup System
// =========================

function showPopup(title, message = "", buttons = []) {

    const overlay = document.getElementById("popupOverlay");
    const popupTitle = document.getElementById("popupTitle");
    const popupMessage = document.getElementById("popupMessage");
    const popupButtons = document.getElementById("popupButtons");

    if (!overlay) return;

    popupTitle.textContent = title;

    if (message) {
        popupMessage.textContent = message;
        popupMessage.style.display = "block";
    } else {
        popupMessage.textContent = "";
        popupMessage.style.display = "none";
    }

    popupButtons.innerHTML = "";

    buttons.forEach(button => {

        const btn = document.createElement("button");

        btn.textContent = button.text;

        btn.onclick = async () => {
    console.log("POPUP BUTTON CLICKED:", button.text);

    overlay.classList.remove("open");

    if (button.action) {
        console.log("POPUP ACTION EXISTS");
        await button.action();
        console.log("POPUP ACTION FINISHED");
    } else {
        console.log("NO POPUP ACTION");
    }
};

        popupButtons.appendChild(btn);

    });

    overlay.classList.add("open");
}


function showInfo(title) {

    showPopup(title, "", [
        {
            text: "OK"
        }
    ]);

}


function showSuccess(title, actions = []) {

    showPopup(title, "", actions);

    if (actions.length === 0) {
        setTimeout(() => {
            const overlay = document.getElementById("popupOverlay");

            if (overlay) {
                overlay.classList.remove("open");
            }
        }, 2000);
    }

}


function showError(title, message) {

    showPopup(title, message, [
        {
            text: "OK"
        }
    ]);

}


function showConfirm(title, confirmAction) {

    showPopup(title, "", [
        {
            text: "Cancel"
        },
        {
           text: "Confirm",
            action: confirmAction
        }
    ]);

}

const emailInput = document.getElementById("accountEmailInput");
const usernameInput = document.getElementById("accountUsernameInput");
const passwordInput = document.getElementById("accountPasswordInput");
const statusBox = document.getElementById("accountStatus");

document.getElementById(
    "createAccountBtn"
).onclick = async () => {

    const email =
        emailInput.value;

    const username =
        usernameInput.value;

    const password =
        passwordInput.value;

    /*
        Capture the guest workspace BEFORE
        creating or switching to the account.
    */
    const guestWorkspaceRaw =
        localStorage.getItem(
            GUEST_WORKSPACE_KEY
        );

    const { data, error } =
        await supabaseClient.auth.signUp({
            email,
            password
        });

    if (error) {
        statusBox.textContent =
            error.message;

        console.error(error);

        showError(
            "Account Failed",
            error.message
        );

        return;
    }

    if (!data?.user) {
        showError(
            "Account Failed",
            "The account was created without a usable user record."
        );

        return;
    }

/*
    If email confirmation is required,
    the new user exists but is not yet
    authenticated.

    Save everything needed for first login
    and do NOT write to protected tables yet.
*/
if (!data.session) {

    if (guestWorkspaceRaw) {
        localStorage.setItem(
            `opsPendingGuestImport:${data.user.id}`,
            guestWorkspaceRaw
        );
    }

    localStorage.setItem(
        `opsPendingUsername:${data.user.id}`,
        username
    );

    statusBox.textContent =
        "Account created. Check your email to finish signing in.";

    showPopup(
        "Account Created",
        "Your guest workspace is safe. After you confirm your account and sign in, OP Studio will ask whether you want to save it to your new account.",
        [
            {
                text: "OK"
            }
        ]
    );

    return;
}


/*
    Immediate-session signup:
    now it is safe to create the profile.
*/
const { error: profileError } =
    await supabaseClient
        .from("profiles")
        .insert([
            {
                id: data.user.id,
                username
            }
        ]);

if (profileError) {
    console.error(
        profileError
    );

    showError(
        "Profile Failed",
        profileError.message
    );

    return;
}

    const finishNewAccount =
        async keepGuestWorkspace => {

            setWorkspaceForUser(
                data.user
            );

            resetWorkspaceMemory();

            if (
                keepGuestWorkspace &&
                guestWorkspaceRaw
            ) {
                try {
                    const guestData =
                        JSON.parse(
                            guestWorkspaceRaw
                        );

                    /*
                        Give the imported account
                        copy a fresh timestamp.
                    */
                    guestData.savedAt =
                        Date.now();

                    localStorage.setItem(
                        activeWorkspaceKey,
                        JSON.stringify(
                            guestData
                        )
                    );

                    loadTemplates();

                } catch (error) {
                    console.error(
                        "Guest workspace import failed:",
                        error
                    );

                    showError(
                        "Import Failed",
                        "Your guest workspace was left unchanged."
                    );

                    return;
                }

            } else {

                /*
                    Brand-new account:
                    start with a completely separate
                    blank account workspace.
                */
                localStorage.removeItem(
                    activeWorkspaceKey
                );

                loadTemplates();
            }

            accountWorkspaceReady = true;
            await saveTemplatesToCloud();

            await loadAccountInfo();

            render();

            loadYouTubeForActiveTemplate();

            statusBox.textContent =
                "Account created!";

            showSuccess(
                keepGuestWorkspace
                    ? "Workspace Saved"
                    : "Fresh Account Created"
            );
        };

    showPopup(
        "Save Current Workspace?",
        "Would you like to copy your current guest workspace into your new account?",
        [
            {
                text: "Start Fresh",
                action: async () => {
                    await finishNewAccount(
                        false
                    );
                }
            },
            {
                text: "Keep & Save",
                action: async () => {
                    await finishNewAccount(
                        true
                    );
                }
            }
        ]
    );
};

document.getElementById("loginAccountBtn").onclick = async () => {
    console.log("LOGIN BUTTON CLICKED");

    const email = emailInput.value;
    const password = passwordInput.value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        statusBox.textContent = error.message;
        showError("Login Failed", error.message);
        return;
    }

    statusBox.textContent = "Logged in!";
    showSuccess("Logged In");

console.log(
    "Starting account workspace after login..."
);

// Stop using the guest workspace.
// From this point forward local saves belong
// only to this signed-in account.
setWorkspaceForUser(
    data.user
);

resetWorkspaceMemory();

// Check Supabase before creating or loading
// any browser-local account workspace.
const cloudResult =
    await loadTemplatesFromCloud();

if (cloudResult === "unavailable") return;
if (cloudResult === false) {
    console.log(
        "No cloud workspace exists. Creating the account's first workspace..."
    );

    loadTemplates();

    accountWorkspaceReady = true;
    await flushCloudSave();
}

await createProfileIfMissing(data.user);
await loadAccountInfo(data.user);

render();

loadYouTubeForActiveTemplate();
};

document.getElementById(
    "logoutAccountBtn"
).onclick = async () => {
    showConfirm(
        "Log out?",
        async () => {

// Finish saving the signed-in
// account before leaving it.
const saveSucceeded =
    await flushCloudSave();

if (!saveSucceeded) {
    console.error(
        "Logout cancelled because the final cloud save did not succeed."
    );

    showError(
        "Could not safely save your account. Please try logging out again."
    );

    return;
}

const { error } =
    await supabaseClient
        .auth
        .signOut();

            if (error) {
                console.error(
                    "Logout failed:",
                    error
                );
                return;
            }

            // Switch away from the account
            // and into the separate guest workspace.
            setWorkspaceForUser(
                null
            );

            resetWorkspaceMemory();

            loadTemplates();

            accountEmailInput.value =
                "";

            usernameInput.value =
                "";

            passwordInput.value =
                "";

            accountEmailInput.disabled =
                false;

            usernameInput.disabled =
                false;

            accountStatus.textContent =
                "Not logged in.";

            render();

            loadYouTubeForActiveTemplate();

            showSuccess(
                "Logged Out"
            );

            await loadAccountInfo();
        }
    );
};

async function loadAccountInfo(user) {
    try {
        if (user === undefined) user = await readAccountUser();
    } catch {
        statusBox.textContent = "Couldn’t check account status. Please retry.";
        return;
    }

    if (!user) {
        accountEmailInput.value = "";
        usernameInput.value = "";

        accountEmailInput.disabled = false;
        usernameInput.disabled = false;

        accountStatus.textContent = "Not logged in.";
        return;
    }

const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

    if (error) {
        console.error(error);
    }

    accountEmailInput.value = user.email;

    if (profile) {
        usernameInput.value = profile.username;
    } else {
        usernameInput.value = "";
        accountStatus.textContent = "Profile missing.";
    }

    accountEmailInput.disabled = true;
    usernameInput.disabled = true;

    passwordInput.value = "";
    passwordInput.placeholder = "Password hidden";

    if (profile) {
        accountStatus.textContent = "Logged in.";
    }
}

document.getElementById("changeAccountBtn").onclick = () => {
    usernameInput.disabled = false;
    usernameInput.focus();
};

document.getElementById("saveUsernameBtn").onclick = async () => {
    const newUsername = usernameInput.value.trim();

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        showError("Not Logged In", "Please log in first.");
        return;
    }

const { error } = await supabaseClient
    .from("profiles")
    .update({
        username: newUsername
    })
    .eq("id", user.id);

if (error) {
    console.error(error);
    showError("Username Failed", error.message);
    return;
}

/* Update username on all older published typings */
const { error: typingsUsernameError } =
    await supabaseClient
        .from("public_typings")
        .update({
            username: newUsername
        })
        .eq("user_id", user.id);

        /* Update username on all older published definitions */
const { error: definitionsUsernameError } =
    await supabaseClient
        .from("public_definitions")
        .update({
            username: newUsername
        })
        .eq("user_id", user.id);

if (definitionsUsernameError) {
    console.error(
        "Published definition username update failed:",
        definitionsUsernameError
    );

    showError(
        "Username Partially Updated",
        "Your username changed, but older published definitions could not be updated."
    );

    return;
}

if (typingsUsernameError) {
    console.error(
        "Published typing username update failed:",
        typingsUsernameError
    );

    showError(
        "Username Partially Updated",
        "Your profile username changed, but older published typings could not be updated."
    );

    return;
}

    usernameInput.disabled = true;

    const usernameMenu =
        document.getElementById(
            "usernameMenu"
        );

    usernameMenu?.classList.remove(
        "open"
    );

    showSuccess("Username Saved");
};

const showPasswordBtn = document.getElementById("showPasswordBtn");

if (showPasswordBtn) {
    showPasswordBtn.addEventListener("click", () => {
        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            showPasswordBtn.textContent = "🙈";
        } else {
            passwordInput.type = "password";
            showPasswordBtn.textContent = "👁";
        }
    });
}

const googleLoginBtn =
    document.getElementById(
        "googleLoginBtn"
    );

if (googleLoginBtn) {

    googleLoginBtn.onclick =
        async () => {

            /*
                Capture the current guest workspace
                before Google redirects away.

                We do NOT know the returned user ID
                yet, so this is temporarily generic.
            */
            const guestWorkspaceRaw =
                localStorage.getItem(
                    GUEST_WORKSPACE_KEY
                );

            if (guestWorkspaceRaw) {
                localStorage.setItem(
                    "opsPendingGoogleGuestImport",
                    JSON.stringify({
                        workspace:
                            guestWorkspaceRaw,
                        startedAt:
                            Date.now()
                    })
                );
            } else {
                localStorage.removeItem(
                    "opsPendingGoogleGuestImport"
                );
            }

            const { data, error } =
                await supabaseClient
                    .auth
                    .signInWithOAuth({
                        provider: "google",
                        options: {
                            redirectTo:
                                window.location.origin +
                                window.location.pathname,

                            queryParams: {
                                prompt:
                                    "select_account"
                            }
                        }
                    });

            if (error) {

                /*
                    OAuth never started successfully,
                    so discard the temporary marker.
                */
                localStorage.removeItem(
                    "opsPendingGoogleGuestImport"
                );

                console.error(error);

                showAccountPopup(
                    "Google login failed: " +
                    error.message
                );
            }
        };
}

async function createProfileIfMissing(user) {
    if (!user) return;

    const {
        data: profile,
        error: profileLookupError
    } =
        await supabaseClient
            .from("profiles")
            .select("id")
            .eq("id", user.id)
            .maybeSingle();

    if (profileLookupError) {
        console.error(
            "Profile lookup failed:",
            profileLookupError
        );

        return;
    }

    /*
        Profile already exists.

        If an old pending username marker
        survived for some reason, it is no
        longer needed.
    */
    if (profile) {
        localStorage.removeItem(
            `opsPendingUsername:${user.id}`
        );

        return;
    }

    /*
        Email-confirmation signup stores the
        username before the user has a session.

        On the user's first authenticated login,
        recover that username here.
    */
    const pendingUsernameKey =
        `opsPendingUsername:${user.id}`;

    const pendingUsername =
        (
            localStorage.getItem(
                pendingUsernameKey
            ) || ""
        ).trim();

    const fallbackUsername =
        user.email
            ? user.email.split("@")[0]
            : `user-${user.id.slice(0, 8)}`;

    const username =
        pendingUsername ||
        fallbackUsername;

    const { error: insertError } =
        await supabaseClient
            .from("profiles")
            .insert([
                {
                    id: user.id,
                    username
                }
            ]);

    if (insertError) {
        console.error(
            "Profile creation failed:",
            insertError
        );

        /*
            Keep the pending username marker.
            That lets a later login try again
            instead of losing the chosen name.
        */
        return;
    }

    /*
        Only remove this after the profile
        was successfully created.
    */
    localStorage.removeItem(
        pendingUsernameKey
    );

    console.log(
        "Missing profile created successfully."
    );
}

