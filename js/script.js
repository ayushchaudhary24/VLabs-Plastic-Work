"use strict";

// ============================================================================
// 1. EXPERIMENTAL DATA (ALL 7 SPECIMENS, WORK IN PICOJOULES - pJ)
// ============================================================================
const EXPERIMENT_DATA = {
    "UHMWPE": {
        label: "UHMWPE",
        category: "Polymer",
        color: 0xb0b5bc,
        graphCandidates: ["img/UHMWPE.png", "img/uhmwpe.png"],
        peakLoad: 16.4,          // uN
        peakDisplacement: 68.0,  // nm (end of loading / start of hold)
        holdEndLoad: 15.2,       // uN (end of hold)
        maxDisplacement: 74.5,   // nm (h_max)
        finalDisplacement: 46.5, // nm (h_f)
        elasticWork: 0.1674,     // pJ
        plasticWork: 0.4794,     // pJ
        totalWork: 0.6468,       // pJ
        plasticityIndex: 0.741
    },
    "UHMWPE-2Al2O3": {
        label: "UHMWPE-2Al2O3",
        category: "Polymer Composite",
        color: 0x6c9be8,
        graphCandidates: ["img/UHMWPE-2Al2O3.png", "img/uhmwpe-2al2o3.png"],
        peakLoad: 16.7,
        peakDisplacement: 71.5,
        holdEndLoad: 15.5,
        maxDisplacement: 79.0,
        finalDisplacement: 58.0,
        elasticWork: 0.1113,     // pJ
        plasticWork: 0.5566,     // pJ
        totalWork: 0.6679,       // pJ
        plasticityIndex: 0.833
    },
    "UHMWPE-5Al2O3": {
        label: "UHMWPE-5Al2O3",
        category: "Polymer Composite",
        color: 0xf09d4d,
        graphCandidates: ["img/UHMWPE-5Al2O3.png", "img/uhmwpe-5al2o3.png"],
        peakLoad: 15.0,
        peakDisplacement: 73.5,
        holdEndLoad: 13.7,
        maxDisplacement: 79.5,
        finalDisplacement: 38.5,
        elasticWork: 0.1335,     // pJ
        plasticWork: 0.5241,     // pJ
        totalWork: 0.6576,       // pJ
        plasticityIndex: 0.797
    },
    "HA": {
        label: "HA",
        category: "Bioceramic",
        color: 0x2952cc,
        graphCandidates: ["img/HA.png", "img/Ha.png", "img/ha.png"],
        peakLoad: 6000,
        peakDisplacement: 292,
        holdEndLoad: 6000,
        maxDisplacement: 304,
        finalDisplacement: 115,
        elasticWork: 343.3,      // pJ
        plasticWork: 385,        // pJ
        totalWork: 728.3,        // pJ
        plasticityIndex: 0.529
    },
    "CT": {
        label: "CT",
        category: "Bioceramic",
        color: 0xd936c6,
        graphCandidates: ["img/CT.png", "img/Ct.png", "img/ct.png"],
        peakLoad: 6000,
        peakDisplacement: 148,
        holdEndLoad: 6000,
        maxDisplacement: 153,
        finalDisplacement: 100,
        elasticWork: 128.3,      // pJ
        plasticWork: 178,        // pJ
        totalWork: 306.3,        // pJ
        plasticityIndex: 0.581
    },
    "HA40CT": {
        label: "HA40CT",
        category: "Bioceramic Composite",
        color: 0xd92626,
        graphCandidates: ["img/HA40CT.png", "img/Ha40ct.png", "img/ha40ct.png"],
        peakLoad: 6000,
        peakDisplacement: 254,
        holdEndLoad: 6000,
        maxDisplacement: 263,
        finalDisplacement: 160,
        elasticWork: 137.5,      // pJ
        plasticWork: 410.5,      // pJ
        totalWork: 548,          // pJ
        plasticityIndex: 0.749
    },
    "HA80CT": {
        label: "HA80CT",
        category: "Bioceramic Composite",
        color: 0x383d45,
        graphCandidates: ["img/HA80CT.png", "img/Ha80ct.png", "img/ha80ct.png"],
        peakLoad: 6000,
        peakDisplacement: 226,
        holdEndLoad: 6000,
        maxDisplacement: 237,
        finalDisplacement: 155,
        elasticWork: 137.8,      // pJ
        plasticWork: 305.25,     // pJ
        totalWork: 443.05,       // pJ
        plasticityIndex: 0.689
    }
};

function fmtNumber(val, maxDecimals = 1) {
    if (!Number.isFinite(val)) return "--";
    const rounded = Number(val.toFixed(maxDecimals));
    return rounded.toLocaleString("en-US", { maximumFractionDigits: maxDecimals });
}

function fmtPicojoules(val, withUnit = false) {
    if (!Number.isFinite(val)) return "--";
    const formatted = fmtNumber(val, 4);
    return withUnit ? `${formatted} pJ` : formatted;
}

function fmtIndex(val) {
    return Number.isFinite(val) ? val.toFixed(3) : "--";
}

// ============================================================================
// 2. STATE, DOM & HISTORY
// ============================================================================
let state = 0; // 0:OFF, 1:ON, 2:SELECTED, 3:MOUNTED, 4:HOLD DONE, 5:PARTIAL DONE, 6:FINAL DONE, 7:RESULTS
let selectedMaterial = null;
let currentLoad = 0;
let currentDepth = 0;
let residualCraterDepth = 0;
let stepInProgress = false;
let activeAnimRaf = null;
let activeTimeoutId = null;

let undoStack = [];
let historyIndex = -1;
let isApplyingHistory = false;

const sampleRadius = 0.38;
const sampleHeight = 0.12;
const sampleTopLocalY = sampleHeight / 2;
const sampleWorldY = -0.80;
const sampleTopWorldY = sampleWorldY + sampleTopLocalY;
const maxVisualIndentDepth = 0.042;
const dom = {};

function cacheDom() {
    [
        "instruction-text", "btn-audio", "language-select",
        "btn-power", "btn-start", "btn-partial", "btn-final", "btn-graph",
        "btn-undo", "btn-redo", "btn-reset",
        "btn-error-ok", "error-msg", "error-modal",
        "instruction-modal", "instruction-dialog-msg", "btn-instruction-ok",
        "out-status", "out-mat", "out-category", "out-max-force", "out-load", "out-depth",
        "out-plastic-work", "out-elastic-work", "out-total-work", "out-plasticity-index",
        "graph-placeholder", "result-graph-image"
    ].forEach((id) => {
        dom[id] = document.getElementById(id);
    });
}

function clearActiveAnimations() {
    if (activeAnimRaf !== null) {
        cancelAnimationFrame(activeAnimRaf);
        activeAnimRaf = null;
    }
    if (activeTimeoutId !== null) {
        clearTimeout(activeTimeoutId);
        activeTimeoutId = null;
    }
}

// ============================================================================
// 3. AUDIO & BILINGUAL INSTRUCTIONS
// ============================================================================
let audioEnabled = true;
let availableVoices = [];
let currentLanguage = "hi";
let currentInstructionKey = "initial";
let currentManualAudio = null;

const hindiAudioFiles = {
    initial: "audio/Sound 01.wav",
    powerOn: "audio/Sound 01-2.wav",
    selectMount: "audio/Sound 01-2.wav",
    mounted: "audio/Sound 01-3.wav",
    holdComplete: "audio/Sound 01-4.wav",
    partialComplete: "audio/Sound 01-5.wav",
    complete: "audio/Sound 01-6.wav",
    results: "audio/Sound 01-7.wav",
    restart: "audio/Sound 01-8.wav"
};

const instructionText = {
    initial: {
        en: "Switch on the nanoindenter by clicking POWER ON.",
        hi: "मशीन चालू करने के लिए POWER ON बटन पर क्लिक करें..."
    },
    powerOn: {
        en: "Machine is ON and doors are opening. Drag a specimen onto the stage (or select it and click the stage).",
        hi: "मशीन शुरू हो गई है... दरवाज़े खुल रहे हैं... List से sample को drag करके stage पर रखें..."
    },
    selectMount: {
        en: "Specimen selected. Drag it onto the stage or click the stage to mount it.",
        hi: "Sample चुना गया है... इसे drag करके या stage पर क्लिक करके mount करें..."
    },
    mounted: {
        en: "Specimen mounted. Click START INDENTATION to begin loading and holding.",
        hi: "Sample सफलतापूर्वक लग गया है... अब START INDENTATION पर क्लिक करें..."
    },
    loading: {
        en: "Applying load up to peak force while monitoring displacement with the differential transformer...",
        hi: "Indentation load बढ़ रहा है और differential transformer से displacement मापा जा रहा है..."
    },
    holding: {
        en: "Holding segment in progress to allow material relaxation before unloading...",
        hi: "Hold phase चल रहा है ताकि material को unloading से पहले relax होने का समय मिले..."
    },
    holdComplete: {
        en: "Loading and hold phase complete. Click PARTIAL UNLOAD.",
        hi: "Hold phase पूरा हो गया है... अब PARTIAL UNLOAD पर क्लिक करें..."
    },
    partial: {
        en: "Performing partial unloading to monitor initial elastic recovery...",
        hi: "Partial unloading चल रही है..."
    },
    partialComplete: {
        en: "Partial unloading complete. Click FINAL UNLOAD to measure residual depth hf.",
        hi: "Partial unloading पूरी हो गई है... अब FINAL UNLOAD पर क्लिक करें..."
    },
    final: {
        en: "Completing final unload down to zero load; permanent plastic impression remains at depth hf...",
        hi: "Final unloading चल रही है और permanent plastic depth hf प्राप्त हो रही है..."
    },
    complete: {
        en: "Indentation cycle complete. Click SHOW RESULTS to inspect the plastic work graph and table.",
        hi: "Indentation cycle पूरा हो गया है... अब SHOW RESULTS पर क्लिक करें..."
    },
    results: {
        en: "Review the load-displacement curve, plastic work (Wp), elastic work (We), total work (Wt) in pJ, and plasticity index.",
        hi: "Load-displacement graph, plastic work (Wp), elastic work (We), total work (Wt, pJ में) और plasticity index देखें..."
    },
    restart: {
        en: "Experiment finished. Click RESET EXPERIMENT to test another specimen.",
        hi: "प्रयोग पूरा हुआ... दोबारा शुरू करने के लिए RESET EXPERIMENT पर क्लिक करें..."
    }
};

const errorText = {
    waitForStep: {
        en: "Please wait until the current indentation step finishes.",
        hi: "कृपया वर्तमान प्रयोग चरण पूरा होने तक प्रतीक्षा करें।"
    },
    machineOff: {
        en: "Machine is OFF. Click POWER ON first.",
        hi: "मशीन बंद है। पहले POWER ON करें।"
    },
    loadSpecimen: {
        en: "Mount a specimen on the stage before starting.",
        hi: "शुरू करने से पहले stage पर specimen लगाएँ।"
    },
    alreadyStarted: {
        en: "Indentation has already started.",
        hi: "इंडेंटेशन पहले ही शुरू हो चुका है।"
    },
    partialUnavailable: {
        en: "Complete loading and holding before partial unload.",
        hi: "पहले loading और holding चरण पूरा करें।"
    },
    finalUnavailable: {
        en: "Perform partial unload before final unload.",
        hi: "पहले PARTIAL UNLOAD करें।"
    },
    wrongStep: {
        en: "Wrong step selected. Follow the highlighted instruction and tooltip.",
        hi: "आपने गलत बटन चुना है। कृपया highlighted निर्देश का पालन करें।"
    },
    powerAlreadyOn: {
        en: "Machine is already ON. Continue with the next highlighted step.",
        hi: "मशीन पहले से चालू है। कृपया अगले highlighted चरण पर जाएँ।"
    },
    chooseSampleFirst: {
        en: "Please select and drag a specimen from the list first.",
        hi: "कृपया पहले list से specimen चुनकर drag करें।"
    }
};

function loadVoices() {
    if ("speechSynthesis" in window) {
        availableVoices = window.speechSynthesis.getVoices();
    }
}

function stopAudioPlayback() {
    if (currentManualAudio) {
        currentManualAudio.pause();
        currentManualAudio.currentTime = 0;
        currentManualAudio = null;
    }
    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }
}

function handleResultsAudioChain() {
    if (state === 7) {
        updateInstruction("restart", { fromAudioChain: true });
        showInstructionDialog("Click RESET EXPERIMENT to test another specimen.");
    }
}

function playHindiAudioForKey(key) {
    const path = hindiAudioFiles[key];
    if (!path) return false;

    const audio = new Audio(path);
    audio.preload = "auto";
    currentManualAudio = audio;

    audio.addEventListener("ended", () => {
        if (currentManualAudio === audio && key === "results" && state === 7 && audioEnabled && currentLanguage === "hi") {
            handleResultsAudioChain();
        }
    }, { once: true });

    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
    return true;
}

function speakEnglishText(text, onEnd) {
    if (!audioEnabled || !("speechSynthesis" in window)) {
        if (onEnd) onEnd();
        return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const enVoices = availableVoices.filter((v) => /^en/i.test(v.lang));
    const voice = enVoices.find((v) => v.lang.toLowerCase() === "en-in") || enVoices[0] || null;
    if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
    } else {
        u.lang = "en-US";
    }
    u.rate = 0.94;
    if (onEnd) u.addEventListener("end", onEnd, { once: true });
    window.speechSynthesis.speak(u);
}

function speakInstruction(text, key) {
    if (!audioEnabled) return;
    stopAudioPlayback();
    if (currentLanguage === "hi") {
        playHindiAudioForKey(key);
        return;
    }
    speakEnglishText(text, key === "results" ? handleResultsAudioChain : null);
}

function localizedInstruction(key) {
    return instructionText[key]?.[currentLanguage] || instructionText[key]?.en || key;
}

function localizedError(key) {
    return errorText[key]?.[currentLanguage] || errorText[key]?.en || key;
}

function instructionLabel() {
    return currentLanguage === "hi" ? "वर्तमान चरण:" : "Current Step:";
}

function updateInstruction(key, options = {}) {
    if (instructionText[key]) currentInstructionKey = key;
    const text = localizedInstruction(currentInstructionKey);
    dom["instruction-text"].innerHTML = `<strong>${instructionLabel()}</strong><br>${text}`;
    if (options.silent) {
        if (options.stopAudio !== false) stopAudioPlayback();
        return;
    }
    if (options.fromAudioChain && currentLanguage === "hi") {
        if (audioEnabled) playHindiAudioForKey(currentInstructionKey);
        return;
    }
    speakInstruction(text, currentInstructionKey);
}

// ============================================================================
// 4. UI, TOOLTIPS & OUTPUTS
// ============================================================================
function showError(key) {
    const msg = errorText[key] ? localizedError(key) : key;
    dom["error-msg"].innerText = msg;
    dom["error-modal"].style.display = "block";
    if (audioEnabled && currentLanguage === "en") {
        stopAudioPlayback();
        speakEnglishText(`Error. ${msg}`);
    }
}

function showInstructionDialog(msg) {
    dom["instruction-dialog-msg"].innerText = msg;
    dom["instruction-modal"].style.display = "block";
}

function hideInstructionDialog() {
    dom["instruction-modal"].style.display = "none";
}

function hideAllTooltips() {
    document.querySelectorAll(".tooltip").forEach((el) => {
        el.style.display = "none";
    });
}

function showTooltip(id) {
    hideAllTooltips();
    const el = document.getElementById(id);
    if (el) el.style.display = "block";
}

function expectedTooltipForState(s = state) {
    return ({
        0: "tt-power",
        1: "tt-material",
        2: "tt-drop",
        3: "tt-start",
        4: "tt-partial",
        5: "tt-final",
        6: "tt-graph"
    })[s] || null;
}

function refreshStepButtons() {
    const expected = {
        0: "btn-power",
        3: "btn-start",
        4: "btn-partial",
        5: "btn-final",
        6: "btn-graph"
    }[state];

    ["btn-power", "btn-start", "btn-partial", "btn-final", "btn-graph"].forEach((id) => {
        const btn = dom[id];
        if (!btn) return;
        btn.disabled = false;
        const active = !stepInProgress && expected === id;
        btn.classList.toggle("active-step", active);
        btn.classList.toggle("inactive-step", !active);
    });
}

function refreshTooltipForCurrentState() {
    const tt = expectedTooltipForState(state);
    if (tt && !stepInProgress) showTooltip(tt);
    else hideAllTooltips();
}

function showWrongStepError(key = "wrongStep") {
    showError(key);
    if (key === "waitForStep") hideAllTooltips();
    else refreshTooltipForCurrentState();
}

function clearWorkOutputs() {
    dom["out-plastic-work"].innerText = "--";
    dom["out-elastic-work"].innerText = "--";
    dom["out-total-work"].innerText = "--";
    dom["out-plasticity-index"].innerText = "--";
}

function updateWorkOutputs(materialName) {
    const d = EXPERIMENT_DATA[materialName];
    dom["out-plastic-work"].innerText = fmtPicojoules(d.plasticWork, true);
    dom["out-elastic-work"].innerText = fmtPicojoules(d.elasticWork, true);
    dom["out-total-work"].innerText = fmtPicojoules(d.totalWork, true);
    dom["out-plasticity-index"].innerText = fmtIndex(d.plasticityIndex);
}

function setLiveOutput(load, depth, craterDepth = null) {
    currentLoad = load;
    currentDepth = depth;
    residualCraterDepth = craterDepth !== null ? craterDepth : Math.max(residualCraterDepth, depth);
    dom["out-load"].innerText = fmtNumber(load, load >= 100 ? 0 : 2);
    dom["out-depth"].innerText = fmtNumber(depth, 1);
    updateIndentVisuals(residualCraterDepth);
    updateMountedIndicator(depth, load);
}

function clearLiveOutput() {
    currentLoad = 0;
    currentDepth = 0;
    residualCraterDepth = 0;
    dom["out-load"].innerText = "--";
    dom["out-depth"].innerText = "--";
    resetSampleSurface();
    if (indentationMark) indentationMark.visible = false;
    updateMountedIndicator(0, 0);
}

// ============================================================================
// 5. THREE.JS 3D NANOINDENTER SCENE
// ============================================================================
let scene, camera, renderer, controls, machineGroup;
let leftDoorPivot, rightDoorPivot, indenterMovingGroup;
let sampleMesh, sampleBaseMesh, sampleSurfaceMesh, sampleSurfaceGeometry, sampleSurfaceBasePositions;
let sampleLabelCanvas, sampleLabelTexture, sampleLabelPlane, indentationMark;
let indicatorNeedle, indicatorPlunger, indicatorReadoutCanvas, indicatorReadoutTexture;
let cameraTween = null;
let doorOpenTarget = 0;
let doorOpenProgress = 0;
let indenterEngaged = false;

const indenterIdleY = 1.25;
const tipApexLocalY = -1.365;

function init3D() {
    const container = document.getElementById("three-container");
    if (typeof THREE === "undefined") {
        container.innerHTML = "<div style='color:#fff;padding:20px;'>Three.js failed to load. Check internet connection or use local js/vendor/.</div>";
        return;
    }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07101b);

    camera = new THREE.PerspectiveCamera(43, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(5.8, 3.25, 8.4);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.05, 0);
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.update();

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x99ccff, 0.65, 12);
    fillLight.position.set(-3, 2, 3);
    scene.add(fillLight);

    buildNanoindenter();
    window.addEventListener("resize", resize3D);
    animate3D();
}

function resize3D() {
    if (!renderer || !camera) return;
    const c = document.getElementById("three-container");
    if (!c.clientWidth || !c.clientHeight) return;
    camera.aspect = c.clientWidth / c.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(c.clientWidth, c.clientHeight);
}

function createBox(w, h, d, color, pos, opts = {}) {
    const mat = opts.material || new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.36,
        metalness: opts.metalness ?? 0.25,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(pos.x, pos.y, pos.z);
    m.castShadow = opts.castShadow ?? true;
    m.receiveShadow = opts.receiveShadow ?? true;
    return m;
}

function buildNanoindenter() {
    machineGroup = new THREE.Group();
    scene.add(machineGroup);

    machineGroup.add(
        createBox(5.8, 0.24, 3.7, 0x10151d, { x: 0, y: -1.66, z: 0 }, { roughness: 0.28 }),
        createBox(5.6, 3.65, 0.14, 0x8d9298, { x: 0, y: 0.05, z: -1.85 }, { metalness: 0.45 }),
        createBox(0.14, 3.5, 3.6, 0xc8cdd2, { x: -2.86, y: 0, z: 0 }, { metalness: 0.5 }),
        createBox(0.14, 3.5, 3.6, 0xc8cdd2, { x: 2.86, y: 0, z: 0 }, { metalness: 0.5 }),
        createBox(5.85, 0.36, 3.75, 0xb8bec5, { x: 0, y: 1.95, z: 0 }, { metalness: 0.62 }),
        createBox(5.95, 0.28, 3.85, 0x0c1018, { x: 0, y: -1.42, z: 0 }, { metalness: 0.35 }),
        createBox(5.15, 2.85, 0.08, 0x20242b, { x: 0, y: 0.05, z: -1.73 }, { metalness: 0.1 })
    );

    const dotMat = new THREE.MeshBasicMaterial({ color: 0x6b7179 });
    const dotGeo = new THREE.CircleGeometry(0.018, 10);
    for (let r = 0; r < 15; r++) {
        for (let c = 0; c < 28; c++) {
            const dot = new THREE.Mesh(dotGeo, dotMat);
            dot.position.set(-2.15 + c * 0.16, -1.0 + r * 0.16, -1.675);
            machineGroup.add(dot);
        }
    }

    buildDoors();
    buildGantryAndIndenter();
    buildStageAndSample();
}

function buildDoors() {
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xcfe8ff,
        metalness: 0,
        roughness: 0.05,
        transparent: true,
        opacity: 0.34,
        clearcoat: 0.8
    });

    leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-2.75, 0.03, 1.94);
    rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(2.75, 0.03, 1.94);
    machineGroup.add(leftDoorPivot, rightDoorPivot);

    const leftDoor = new THREE.Group();
    leftDoor.add(
        createBox(2.58, 3.25, 0.08, 0xd6d9dc, { x: 1.29, y: 0, z: 0 }, { metalness: 0.55 }),
        createBox(2.12, 2.65, 0.1, 0xcfe8ff, { x: 1.29, y: -0.02, z: 0.012 }, { material: glassMat }),
        createBox(0.08, 2.72, 0.12, 0x1b2028, { x: 2.38, y: -0.02, z: 0.055 }, { metalness: 0.35 })
    );

    const rightDoor = new THREE.Group();
    rightDoor.add(
        createBox(2.58, 3.25, 0.08, 0xd6d9dc, { x: -1.29, y: 0, z: 0 }, { metalness: 0.55 }),
        createBox(2.12, 2.65, 0.1, 0xcfe8ff, { x: -1.29, y: -0.02, z: 0.012 }, { material: glassMat }),
        createBox(0.08, 2.72, 0.12, 0x1b2028, { x: -2.38, y: -0.02, z: 0.055 }, { metalness: 0.35 })
    );

    leftDoorPivot.add(leftDoor);
    rightDoorPivot.add(rightDoor);
}

function buildGantryAndIndenter() {
    machineGroup.add(
        createBox(0.38, 2.35, 0.42, 0x151a22, { x: -1.5, y: -0.1, z: -0.42 }, { metalness: 0.4 }),
        createBox(0.38, 2.35, 0.42, 0x151a22, { x: 1.5, y: -0.1, z: -0.42 }, { metalness: 0.4 }),
        createBox(3.34, 0.42, 0.48, 0x151a22, { x: 0, y: 1.15, z: -0.42 }, { metalness: 0.4 }),
        createBox(0.72, 1.12, 0.62, 0xeef3f6, { x: 0, y: 0.78, z: -0.18 }, { metalness: 0.55, roughness: 0.22 })
    );

    const railMat = new THREE.MeshStandardMaterial({ color: 0x303844, metalness: 0.45, roughness: 0.24 });
    [-1, 1].forEach((dir) => {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.05, 16), railMat);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0, 0.85, -0.12 + dir * 0.12);
        machineGroup.add(rail);
    });

    const actuator = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.96, 32),
        new THREE.MeshStandardMaterial({ color: 0x10141c, metalness: 0.48, roughness: 0.3 })
    );
    actuator.rotation.x = Math.PI / 2;
    actuator.position.set(0, 0.78, 0.24);
    machineGroup.add(actuator);

    const microscope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.26, 0.62, 32),
        new THREE.MeshStandardMaterial({ color: 0x30343d, metalness: 0.35, roughness: 0.28 })
    );
    microscope.position.set(0.48, 0.22, 0.16);
    const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.06, 32),
        new THREE.MeshStandardMaterial({ color: 0x85c7ff, metalness: 0.1, roughness: 0.12 })
    );
    lens.position.set(0.48, -0.12, 0.16);
    machineGroup.add(microscope, lens);

    indenterMovingGroup = new THREE.Group();
    indenterMovingGroup.position.set(0, indenterIdleY, 0.18);
    machineGroup.add(indenterMovingGroup);

    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.038, 1.18, 24),
        new THREE.MeshStandardMaterial({ color: 0xd7dde2, metalness: 0.72, roughness: 0.16 })
    );
    shaft.position.y = -0.53;

    const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.045, 32),
        new THREE.MeshStandardMaterial({ color: 0xf2f4f4, metalness: 0.28, roughness: 0.22 })
    );
    collar.position.y = -1.135;

    const holder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.075, 0.09, 32),
        new THREE.MeshStandardMaterial({ color: 0xc8ced3, metalness: 0.62, roughness: 0.18 })
    );
    holder.position.y = -1.19;

    const fineTip = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.07, 0),
        new THREE.MeshStandardMaterial({
            color: 0xdff8ff,
            metalness: 0.12,
            roughness: 0.08,
            transparent: true,
            opacity: 0.92,
            flatShading: true
        })
    );
    fineTip.position.y = tipApexLocalY + 0.07;
    fineTip.rotation.y = Math.PI / 4;
    fineTip.scale.set(0.62, 1, 0.62);

    indenterMovingGroup.add(shaft, collar, holder, fineTip);
    buildLVDTIndicator();
}

function buildLVDTIndicator() {
    const bracketMat = new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.45, roughness: 0.22 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, metalness: 0.55, roughness: 0.2 });

    machineGroup.add(
        createBox(0.72, 0.08, 0.08, 0x2a3038, { x: 1.82, y: 0.86, z: 0.18 }, { material: bracketMat }),
        createBox(0.08, 0.68, 0.08, 0x2a3038, { x: 2.14, y: 0.54, z: 0.18 }, { material: bracketMat }),
        createBox(0.42, 0.08, 0.1, 0x2a3038, { x: 0.26, y: 0.62, z: 0.47 }, { material: bracketMat })
    );

    const dialRim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.055, 48), rimMat);
    dialRim.rotation.x = Math.PI / 2;
    dialRim.position.set(2.14, 0.86, 0.45);

    const dialFace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.235, 0.235, 0.06, 48),
        new THREE.MeshStandardMaterial({ color: 0xf1f4f5, roughness: 0.18 })
    );
    dialFace.rotation.x = Math.PI / 2;
    dialFace.position.set(2.14, 0.86, 0.485);
    machineGroup.add(dialRim, dialFace);

    for (let i = 0; i < 11; i++) {
        const angle = -Math.PI * 0.78 + i * (Math.PI * 1.56 / 10);
        const tick = createBox(0.012, i % 5 === 0 ? 0.075 : 0.045, 0.008, 0x101010, {
            x: 2.14 + Math.sin(angle) * 0.18,
            y: 0.86 + Math.cos(angle) * 0.18,
            z: 0.522
        }, { metalness: 0 });
        tick.rotation.z = -angle;
        machineGroup.add(tick);
    }

    indicatorNeedle = new THREE.Group();
    indicatorNeedle.position.set(2.14, 0.86, 0.532);
    indicatorNeedle.add(createBox(0.018, 0.18, 0.01, 0xc40000, { x: 0, y: 0.08, z: 0 }, { metalness: 0 }));
    machineGroup.add(indicatorNeedle);

    indicatorPlunger = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.7, 16),
        new THREE.MeshStandardMaterial({ color: 0xdce4e8, metalness: 0.65, roughness: 0.16 })
    );
    indicatorPlunger.position.set(0.26, 0.26, 0.47);
    machineGroup.add(indicatorPlunger);

    indicatorReadoutCanvas = document.createElement("canvas");
    indicatorReadoutCanvas.width = 256;
    indicatorReadoutCanvas.height = 104;
    indicatorReadoutTexture = new THREE.CanvasTexture(indicatorReadoutCanvas);
    const readout = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.25),
        new THREE.MeshBasicMaterial({ map: indicatorReadoutTexture })
    );
    readout.position.set(2.14, 0.46, 0.515);
    machineGroup.add(readout);
    updateMountedIndicator(0, 0);
}

function buildStageAndSample() {
    const stageMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.08, 0.28, 48),
        new THREE.MeshStandardMaterial({ color: 0x555d66, metalness: 0.55, roughness: 0.24 })
    );
    stageMesh.position.set(0, -1.16, 0.18);
    stageMesh.receiveShadow = true;
    machineGroup.add(stageMesh);
    machineGroup.add(createBox(1.75, 0.14, 1.18, 0xdfe5ea, { x: 0, y: -0.93, z: 0.18 }, { metalness: 0.52, roughness: 0.2 }));

    sampleMesh = new THREE.Group();
    sampleMesh.position.set(0, sampleWorldY, 0.18);
    sampleMesh.visible = false;

    sampleBaseMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(sampleRadius, sampleRadius, sampleHeight, 64),
        new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.42, metalness: 0.06 })
    );
    sampleBaseMesh.castShadow = true;
    sampleBaseMesh.receiveShadow = true;
    sampleMesh.add(sampleBaseMesh);

    sampleSurfaceGeometry = createSampleSurfaceGeometry(20, 64);
    sampleSurfaceBasePositions = sampleSurfaceGeometry.attributes.position.array.slice();
    sampleSurfaceMesh = new THREE.Mesh(
        sampleSurfaceGeometry,
        new THREE.MeshStandardMaterial({ color: 0xa8a8a8, roughness: 0.48, metalness: 0.04, side: THREE.DoubleSide })
    );
    sampleMesh.add(sampleSurfaceMesh);

    sampleLabelCanvas = document.createElement("canvas");
    sampleLabelCanvas.width = 512;
    sampleLabelCanvas.height = 128;
    sampleLabelTexture = new THREE.CanvasTexture(sampleLabelCanvas);
    sampleLabelPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.16),
        new THREE.MeshBasicMaterial({ map: sampleLabelTexture, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    );
    sampleLabelPlane.position.set(0, sampleTopLocalY + 0.018, 0.15);
    sampleLabelPlane.rotation.x = -Math.PI / 2;
    sampleLabelPlane.visible = false;
    sampleMesh.add(sampleLabelPlane);

    indentationMark = new THREE.Mesh(
        new THREE.CircleGeometry(0.048, 3),
        new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    indentationMark.position.set(0, sampleTopLocalY + 0.012, 0);
    indentationMark.rotation.set(-Math.PI / 2, 0, Math.PI / 6);
    indentationMark.visible = false;
    sampleMesh.add(indentationMark);
    machineGroup.add(sampleMesh);
}

function createSampleSurfaceGeometry(radialSegs, angularSegs) {
    const pos = [0, sampleTopLocalY + 0.006, 0];
    const idx = [];
    for (let r = 1; r <= radialSegs; r++) {
        const rad = sampleRadius * (r / radialSegs);
        for (let a = 0; a < angularSegs; a++) {
            const ang = (a / angularSegs) * Math.PI * 2;
            pos.push(Math.cos(ang) * rad, sampleTopLocalY + 0.006, Math.sin(ang) * rad);
        }
    }
    const ringStart = (r) => 1 + (r - 1) * angularSegs;
    for (let a = 0; a < angularSegs; a++) {
        idx.push(0, ringStart(1) + a, ringStart(1) + ((a + 1) % angularSegs));
    }
    for (let r = 1; r < radialSegs; r++) {
        const iS = ringStart(r);
        const oS = ringStart(r + 1);
        for (let a = 0; a < angularSegs; a++) {
            const nA = (a + 1) % angularSegs;
            idx.push(iS + a, oS + a, iS + nA, iS + nA, oS + a, oS + nA);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}

function updateSampleMaterial(materialName) {
    const d = EXPERIMENT_DATA[materialName];
    const ctx = sampleLabelCanvas.getContext("2d");
    ctx.clearRect(0, 0, sampleLabelCanvas.width, sampleLabelCanvas.height);
    ctx.fillStyle = d.color === 0x383d45 || d.color === 0x2952cc ? "#ffffff" : "#111111";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = materialName.length > 10 ? "bold 36px Arial" : "bold 46px Arial";
    ctx.fillText(materialName, 256, 64);
    sampleLabelTexture.needsUpdate = true;
    sampleLabelPlane.visible = true;

    if (sampleBaseMesh.material) sampleBaseMesh.material.dispose();
    if (sampleSurfaceMesh.material) sampleSurfaceMesh.material.dispose();
    sampleBaseMesh.material = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.42, metalness: 0.06 });
    sampleSurfaceMesh.material = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.5, metalness: 0.04, side: THREE.DoubleSide });
}

function depthToWorldDepth(depthNm) {
    if (!selectedMaterial) return 0;
    const ratio = Math.min(Math.max(depthNm / EXPERIMENT_DATA[selectedMaterial].maxDisplacement, 0), 1);
    return ratio * maxVisualIndentDepth;
}

function updateIndentVisuals(surfaceDepthNm) {
    if (!indentationMark || !selectedMaterial) return;
    const ratio = Math.min(Math.max(surfaceDepthNm / EXPERIMENT_DATA[selectedMaterial].maxDisplacement, 0), 1);
    const vDepth = depthToWorldDepth(surfaceDepthNm);
    const pos = sampleSurfaceGeometry.attributes.position.array;
    const cRad = 0.012 + ratio * 0.036;
    const sigma = Math.max(cRad * 0.38, 0.007);
    const rimW = Math.max(cRad * 0.11, 0.005);

    for (let i = 0; i < pos.length; i += 3) {
        const x = sampleSurfaceBasePositions[i];
        const y = sampleSurfaceBasePositions[i + 1];
        const z = sampleSurfaceBasePositions[i + 2];
        const r = Math.hypot(x, z);
        const facet = 1 + 0.17 * Math.cos(3 * (Math.atan2(z, x) - Math.PI / 2));
        const sink = vDepth * facet * Math.exp(-(r * r) / (2 * sigma * sigma));
        const rim = vDepth * 0.10 * Math.exp(-Math.pow(r - cRad, 2) / (2 * rimW * rimW));
        pos[i + 1] = y - sink + rim;
    }
    sampleSurfaceGeometry.attributes.position.needsUpdate = true;
    sampleSurfaceGeometry.computeVertexNormals();

    indentationMark.visible = sampleMesh.visible && ratio > 0.08;
    indentationMark.position.y = sampleTopLocalY - vDepth * 0.88 + 0.01;
    const sc = 0.34 + ratio * 0.72;
    indentationMark.scale.set(sc, sc, 1);
    indentationMark.material.opacity = 0.12 + ratio * 0.30;
}

function resetSampleSurface() {
    if (!sampleSurfaceGeometry || !sampleSurfaceBasePositions) return;
    sampleSurfaceGeometry.attributes.position.array.set(sampleSurfaceBasePositions);
    sampleSurfaceGeometry.attributes.position.needsUpdate = true;
    sampleSurfaceGeometry.computeVertexNormals();
}

function updateMountedIndicator(depthNm, loadUn) {
    if (!indicatorNeedle) return;
    const d = selectedMaterial ? EXPERIMENT_DATA[selectedMaterial] : null;
    const ratio = d ? Math.min(Math.max(depthNm / d.maxDisplacement, 0), 1) : 0;
    indicatorNeedle.rotation.z = Math.PI * 0.78 - ratio * Math.PI * 1.56;
    if (indicatorPlunger) {
        indicatorPlunger.position.y = 0.26 - depthToWorldDepth(depthNm) * 0.45;
    }
    if (indicatorReadoutCanvas && indicatorReadoutTexture) {
        const ctx = indicatorReadoutCanvas.getContext("2d");
        ctx.fillStyle = "#07110c";
        ctx.fillRect(0, 0, 256, 104);
        ctx.fillStyle = "#4fa36b";
        ctx.font = "bold 14px Courier New";
        ctx.fillText("LVDT SENSOR", 16, 22);
        ctx.fillStyle = "#69ff90";
        ctx.font = "bold 26px Courier New";
        ctx.fillText(`${depthNm.toFixed(1)} nm`, 16, 54);
        ctx.fillStyle = "#9dffb7";
        ctx.font = "bold 18px Courier New";
        ctx.fillText(`${loadUn >= 100 ? loadUn.toFixed(0) : loadUn.toFixed(2)} \u00B5N`, 16, 84);
        indicatorReadoutTexture.needsUpdate = true;
    }
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animateCameraTo(position, target, duration = 1400, cb) {
    if (!camera || !controls) return;
    cameraTween = {
        startTime: performance.now(),
        duration,
        fromPos: camera.position.clone(),
        toPos: new THREE.Vector3(position.x, position.y, position.z),
        fromTgt: controls.target.clone(),
        toTgt: new THREE.Vector3(target.x, target.y, target.z),
        cb
    };
    controls.enabled = false;
}

function animate3D(now = performance.now()) {
    doorOpenProgress += (doorOpenTarget - doorOpenProgress) * 0.08;
    const eased = easeInOutCubic(doorOpenProgress);
    if (leftDoorPivot && rightDoorPivot) {
        leftDoorPivot.rotation.y = -eased * 1.72;
        rightDoorPivot.rotation.y = eased * 1.72;
    }
    if (indenterMovingGroup) {
        const vDepth = selectedMaterial ? depthToWorldDepth(currentDepth) : 0;
        const targetY = indenterEngaged ? sampleTopWorldY - vDepth - tipApexLocalY : indenterIdleY;
        indenterMovingGroup.position.y += (targetY - indenterMovingGroup.position.y) * 0.28;
    }
    if (cameraTween) {
        const raw = Math.min((now - cameraTween.startTime) / cameraTween.duration, 1);
        const p = easeInOutCubic(raw);
        camera.position.lerpVectors(cameraTween.fromPos, cameraTween.toPos, p);
        controls.target.lerpVectors(cameraTween.fromTgt, cameraTween.toTgt, p);
        camera.lookAt(controls.target);
        if (raw >= 1) {
            const done = cameraTween.cb;
            cameraTween = null;
            controls.enabled = true;
            if (done) done();
        }
    }
    if (controls) controls.update();
    if (renderer && scene && camera) renderer.render(scene, camera);
    requestAnimationFrame(animate3D);
}

// ============================================================================
// 6. SMOOTH PHASE ANIMATOR
// ============================================================================
function runCurveAnimation(durationMs, onProgress, onComplete) {
    clearActiveAnimations();
    const start = performance.now();
    function tick(now) {
        const t = Math.min((now - start) / durationMs, 1);
        onProgress(t);
        if (t < 1) {
            activeAnimRaf = requestAnimationFrame(tick);
        } else {
            activeAnimRaf = null;
            if (onComplete) onComplete();
        }
    }
    activeAnimRaf = requestAnimationFrame(tick);
}

// ============================================================================
// 7. DRAG & DROP + STAGE CLICK MOUNTING
// ============================================================================
function setupDragAndDrop() {
    document.querySelectorAll(".material-card").forEach((card) => {
        card.addEventListener("dragstart", (e) => {
            if (!selectMaterial(card)) {
                e.preventDefault();
                return;
            }
            e.dataTransfer.setData("text/plain", card.getAttribute("data-mat"));
            e.dataTransfer.effectAllowed = "copy";
        });
        card.addEventListener("click", () => selectMaterial(card));
    });

    const stage = document.getElementById("three-container");
    let pointerDownPos = null;
    stage.addEventListener("pointerdown", (e) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    stage.addEventListener("pointerup", (e) => {
        if (!pointerDownPos) return;
        const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        pointerDownPos = null;
        if (moved < 6 && state === 2 && selectedMaterial) {
            mountMaterial(selectedMaterial);
        }
    });
    stage.addEventListener("dragover", (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
    });
    stage.addEventListener("drop", (e) => {
        e.preventDefault();
        if (state < 2) {
            showWrongStepError("chooseSampleFirst");
            return;
        }
        if (state >= 3) {
            showWrongStepError("wrongStep");
            return;
        }
        const mat = e.dataTransfer.getData("text/plain") || selectedMaterial;
        if (!mat || !EXPERIMENT_DATA[mat]) {
            showWrongStepError("chooseSampleFirst");
            return;
        }
        mountMaterial(mat);
    });
}

function selectMaterial(card) {
    if (state < 1) {
        showWrongStepError("machineOff");
        return false;
    }
    if (state >= 3) {
        showWrongStepError("wrongStep");
        return false;
    }
    const mat = card.getAttribute("data-mat");
    document.querySelectorAll(".material-card").forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");
    selectedMaterial = mat;
    state = 2;
    dom["out-status"].innerText = "MATERIAL SELECTED";
    dom["out-category"].innerText = EXPERIMENT_DATA[mat].category;
    updateInstruction("selectMount", { silent: true });
    refreshStepButtons();
    showTooltip("tt-drop");
    commitHistory();
    return true;
}

function mountMaterial(mat) {
    if (!mat || !EXPERIMENT_DATA[mat] || state !== 2) {
        showWrongStepError(state < 2 ? "chooseSampleFirst" : "wrongStep");
        return;
    }
    const d = EXPERIMENT_DATA[mat];
    selectedMaterial = mat;
    sampleMesh.visible = true;
    updateSampleMaterial(mat);
    resetSampleSurface();
    indentationMark.visible = false;
    clearWorkOutputs();

    dom["out-mat"].innerText = mat;
    dom["out-category"].innerText = d.category;
    dom["out-max-force"].innerText = `${fmtNumber(d.peakLoad, 1)} \u00B5N`;
    state = 3;
    dom["out-status"].innerText = "SPECIMEN MOUNTED";
    clearLiveOutput();
    refreshStepButtons();
    updateInstruction("mounted");
    showTooltip("tt-start");
    animateCameraTo({ x: 2.7, y: 1.24, z: 4.05 }, { x: 0, y: -0.28, z: 0.16 }, 1250);
    commitHistory();
}

// ============================================================================
// 8. EXPERIMENT WORKFLOW
// ============================================================================
function stepPowerOn() {
    if (state > 0) {
        showWrongStepError("powerAlreadyOn");
        return;
    }
    selectedMaterial = null;
    document.querySelectorAll(".material-card").forEach((c) => c.classList.remove("selected"));
    sampleMesh.visible = false;
    if (sampleLabelPlane) sampleLabelPlane.visible = false;
    dom["out-mat"].innerText = "None";
    dom["out-category"].innerText = "--";
    dom["out-max-force"].innerText = "--";
    clearWorkOutputs();
    clearLiveOutput();

    state = 1;
    doorOpenTarget = 1;
    dom["out-status"].innerText = "INITIALIZED - IDLE";
    refreshStepButtons();
    updateInstruction("powerOn");
    showTooltip("tt-material");
    animateCameraTo({ x: 0.55, y: 0.78, z: 3.08 }, { x: 0, y: -0.78, z: 0.18 }, 1650);
    commitHistory();
}

function stepStartIndent() {
    if (stepInProgress) {
        showWrongStepError("waitForStep");
        return;
    }
    if (state !== 3) {
        showWrongStepError(state < 1 ? "machineOff" : state < 3 ? "loadSpecimen" : "alreadyStarted");
        return;
    }

    stopAudioPlayback();
    stepInProgress = true;
    indenterEngaged = true;
    refreshStepButtons();
    hideAllTooltips();

    const d = EXPERIMENT_DATA[selectedMaterial];
    dom["out-status"].innerText = "LOADING...";
    updateInstruction("loading", { silent: true });
    animateCameraTo({ x: 2.25, y: 0.62, z: 3.35 }, { x: 0, y: -0.42, z: 0.17 }, 650);

    // Phase 1: Loading (0 -> peakLoad, 0 -> peakDisplacement)
    runCurveAnimation(1400, (t) => {
        const load = d.peakLoad * Math.pow(t, 1.45);
        const depth = d.peakDisplacement * t;
        setLiveOutput(load, depth);
    }, () => {
        // Phase 2: Hold / Relaxation (peak -> maxDisplacement)
        dom["out-status"].innerText = "HOLDING STAGE...";
        updateInstruction("holding", { silent: true });
        runCurveAnimation(900, (t) => {
            const load = d.peakLoad + (d.holdEndLoad - d.peakLoad) * t;
            const depth = d.peakDisplacement + (d.maxDisplacement - d.peakDisplacement) * t;
            setLiveOutput(load, depth);
        }, () => {
            state = 4;
            stepInProgress = false;
            dom["out-status"].innerText = "HOLD COMPLETE";
            updateInstruction("holdComplete");
            refreshStepButtons();
            showTooltip("tt-partial");
            commitHistory();
        });
    });
}

function stepPartialUnload() {
    if (stepInProgress) {
        showWrongStepError("waitForStep");
        return;
    }
    if (state !== 4) {
        showWrongStepError("partialUnavailable");
        return;
    }

    stopAudioPlayback();
    stepInProgress = true;
    refreshStepButtons();
    hideAllTooltips();

    const d = EXPERIMENT_DATA[selectedMaterial];
    const midDepth = d.maxDisplacement - 0.45 * (d.maxDisplacement - d.finalDisplacement);

    dom["out-status"].innerText = "PARTIAL UNLOADING...";
    updateInstruction("partial", { silent: true });

    runCurveAnimation(1100, (t) => {
        const depth = d.maxDisplacement + (midDepth - d.maxDisplacement) * t;
        const frac = Math.max((depth - d.finalDisplacement) / (d.maxDisplacement - d.finalDisplacement), 0);
        const load = d.holdEndLoad * Math.pow(frac, 1.6);
        setLiveOutput(load, depth, depth);
    }, () => {
        state = 5;
        stepInProgress = false;
        dom["out-status"].innerText = "PARTIAL UNLOAD COMPLETE";
        updateInstruction("partialComplete");
        refreshStepButtons();
        showTooltip("tt-final");
        commitHistory();
    });
}

function stepFinalUnload() {
    if (stepInProgress) {
        showWrongStepError("waitForStep");
        return;
    }
    if (state !== 5) {
        showWrongStepError("finalUnavailable");
        return;
    }

    stopAudioPlayback();
    stepInProgress = true;
    refreshStepButtons();
    hideAllTooltips();

    const d = EXPERIMENT_DATA[selectedMaterial];
    const startDepth = currentDepth;

    dom["out-status"].innerText = "FINAL UNLOADING...";
    updateInstruction("final", { silent: true });

    runCurveAnimation(1000, (t) => {
        const depth = startDepth + (d.finalDisplacement - startDepth) * t;
        const frac = Math.max((depth - d.finalDisplacement) / (d.maxDisplacement - d.finalDisplacement), 0);
        const load = d.holdEndLoad * Math.pow(frac, 1.6);
        setLiveOutput(load, depth, depth);
    }, () => {
        setLiveOutput(0, d.finalDisplacement, d.finalDisplacement);
        state = 6;
        stepInProgress = false;
        indenterEngaged = false;
        updateWorkOutputs(selectedMaterial);
        dom["out-status"].innerText = "EXPERIMENT COMPLETE";
        updateInstruction("complete");
        refreshStepButtons();
        showTooltip("tt-graph");
        commitHistory();
    });
}

function stepShowGraph() {
    if (stepInProgress) {
        showWrongStepError("waitForStep");
        return;
    }
    if (state !== 6) {
        showWrongStepError("wrongStep");
        return;
    }

    stopAudioPlayback();
    state = 7;
    hideAllTooltips();
    refreshStepButtons();
    dom["out-status"].innerText = "RESULTS DISPLAYED";

    fillObservationTable(selectedMaterial);
    showResultGraph(selectedMaterial);
    updateInstruction("results");
    if (!audioEnabled) {
        showInstructionDialog("Click RESET EXPERIMENT to test another specimen.");
    }
    commitHistory();
}

function fillObservationTable(mat) {
    const d = EXPERIMENT_DATA[mat];
    document.querySelector("#obs-table tbody").innerHTML = `<tr>
        <td><strong>${mat}</strong></td>
        <td>${fmtNumber(d.peakLoad, 1)}</td>
        <td>${fmtNumber(d.maxDisplacement, 1)}</td>
        <td>${fmtNumber(d.finalDisplacement, 1)}</td>
        <td><strong>${fmtPicojoules(d.plasticWork)}</strong></td>
        <td>${fmtPicojoules(d.elasticWork)}</td>
        <td>${fmtPicojoules(d.totalWork)}</td>
        <td>${fmtIndex(d.plasticityIndex)}</td>
    </tr>`;
}

function showResultGraph(mat) {
    const candidates = EXPERIMENT_DATA[mat]?.graphCandidates || [];
    const imgEl = dom["result-graph-image"];
    const placeholder = dom["graph-placeholder"];

    if (!candidates.length) {
        placeholder.textContent = "Graph image not configured.";
        placeholder.style.display = "block";
        imgEl.style.display = "none";
        return;
    }

    let attempt = 0;
    imgEl.onerror = () => {
        attempt += 1;
        if (attempt < candidates.length) {
            imgEl.src = candidates[attempt];
        } else {
            imgEl.onerror = null;
            imgEl.style.display = "none";
            placeholder.textContent = `Graph image not found in img/ folder (expected ${candidates[0]}).`;
            placeholder.style.display = "block";
        }
    };
    imgEl.onload = () => {
        placeholder.style.display = "none";
        imgEl.style.display = "block";
    };

    placeholder.style.display = "none";
    imgEl.alt = `${mat} load-displacement plastic work graph`;
    imgEl.src = candidates[0];
}

function clearResultDisplay() {
    const imgEl = dom["result-graph-image"];
    imgEl.onerror = null;
    imgEl.onload = null;
    document.querySelector("#obs-table tbody").innerHTML = "";
    dom["graph-placeholder"].textContent = "Load-displacement plastic work graph will be shown here after final unload.";
    dom["graph-placeholder"].style.display = "block";
    imgEl.style.display = "none";
    imgEl.removeAttribute("src");
}

function resetExperiment() {
    clearActiveAnimations();
    stepInProgress = false;
    stopAudioPlayback();
    hideInstructionDialog();

    state = 0;
    selectedMaterial = null;
    doorOpenTarget = 0;
    indenterEngaged = false;

    document.querySelectorAll(".material-card").forEach((c) => c.classList.remove("selected"));
    sampleMesh.visible = false;
    if (sampleLabelPlane) sampleLabelPlane.visible = false;
    indentationMark.visible = false;
    resetSampleSurface();
    if (indenterMovingGroup) indenterMovingGroup.position.y = indenterIdleY;

    refreshStepButtons();
    dom["out-status"].innerText = "OFF";
    dom["out-mat"].innerText = "None";
    dom["out-category"].innerText = "--";
    dom["out-max-force"].innerText = "--";
    clearWorkOutputs();
    clearLiveOutput();
    clearResultDisplay();

    updateInstruction("initial");
    showTooltip("tt-power");
    animateCameraTo({ x: 5.8, y: 3.25, z: 8.4 }, { x: 0, y: 0.05, z: 0 }, 1200);
    commitHistory();
}

// ============================================================================
// 9. UNDO / REDO SNAPSHOTS
// ============================================================================
function snapshotState() {
    return {
        state,
        selectedMaterial,
        currentLoad,
        currentDepth,
        residualCraterDepth,
        instructionKey: currentInstructionKey,
        doorOpenTarget,
        indenterEngaged,
        resultVisible: state === 7,
        status: dom["out-status"].innerText
    };
}

function commitHistory() {
    if (isApplyingHistory) return;
    const snap = snapshotState();
    const prev = undoStack[historyIndex];
    if (prev && prev.state === snap.state && prev.selectedMaterial === snap.selectedMaterial && prev.resultVisible === snap.resultVisible) {
        updateHistoryButtons();
        return;
    }
    undoStack = undoStack.slice(0, historyIndex + 1);
    undoStack.push(snap);
    historyIndex = undoStack.length - 1;
    updateHistoryButtons();
}

function updateHistoryButtons() {
    dom["btn-undo"].disabled = historyIndex <= 0;
    dom["btn-redo"].disabled = historyIndex >= undoStack.length - 1;
}

function applySnapshot(snap) {
    if (!snap) return;
    isApplyingHistory = true;
    clearActiveAnimations();
    stepInProgress = false;
    stopAudioPlayback();

    state = snap.state;
    selectedMaterial = snap.selectedMaterial;
    currentLoad = snap.currentLoad || 0;
    currentDepth = snap.currentDepth || 0;
    residualCraterDepth = snap.residualCraterDepth || 0;
    doorOpenTarget = snap.state > 0 ? 1 : 0;
    doorOpenProgress = doorOpenTarget;
    indenterEngaged = Boolean(snap.indenterEngaged);
    currentInstructionKey = snap.instructionKey || "initial";

    document.querySelectorAll(".material-card").forEach((c) => {
        c.classList.toggle("selected", c.getAttribute("data-mat") === selectedMaterial && state >= 2);
    });

    const mounted = Boolean(selectedMaterial && state >= 3);
    sampleMesh.visible = mounted;
    if (selectedMaterial && EXPERIMENT_DATA[selectedMaterial]) {
        const d = EXPERIMENT_DATA[selectedMaterial];
        updateSampleMaterial(selectedMaterial);
        sampleLabelPlane.visible = mounted;
        dom["out-mat"].innerText = mounted ? selectedMaterial : "None";
        dom["out-category"].innerText = d.category;
        dom["out-max-force"].innerText = mounted ? `${fmtNumber(d.peakLoad, 1)} \u00B5N` : "--";
    } else {
        dom["out-mat"].innerText = "None";
        dom["out-category"].innerText = "--";
        dom["out-max-force"].innerText = "--";
        if (sampleLabelPlane) sampleLabelPlane.visible = false;
    }

    resetSampleSurface();
    if (state >= 4) setLiveOutput(currentLoad, currentDepth, residualCraterDepth);
    else clearLiveOutput();

    if (state >= 6 && selectedMaterial) updateWorkOutputs(selectedMaterial);
    else clearWorkOutputs();

    dom["out-status"].innerText = snap.status || "READY";
    refreshStepButtons();

    if (snap.resultVisible && selectedMaterial) {
        fillObservationTable(selectedMaterial);
        showResultGraph(selectedMaterial);
    } else {
        clearResultDisplay();
        hideInstructionDialog();
    }

    updateInstruction(currentInstructionKey);
    refreshTooltipForCurrentState();
    updateHistoryButtons();
    isApplyingHistory = false;
}

// ============================================================================
// 10. BOOTSTRAP
// ============================================================================
window.addEventListener("load", () => {
    cacheDom();

    dom["btn-audio"].addEventListener("click", () => {
        audioEnabled = !audioEnabled;
        dom["btn-audio"].textContent = audioEnabled ? "Audio On" : "Audio Off";
        dom["btn-audio"].setAttribute("aria-pressed", String(audioEnabled));
        if (!audioEnabled) stopAudioPlayback();
        else speakInstruction(localizedInstruction(currentInstructionKey), currentInstructionKey);
    });

    dom["language-select"].addEventListener("change", (e) => {
        currentLanguage = e.target.value === "hi" ? "hi" : "en";
        updateInstruction(currentInstructionKey);
    });

    dom["btn-power"].addEventListener("click", stepPowerOn);
    dom["btn-start"].addEventListener("click", stepStartIndent);
    dom["btn-partial"].addEventListener("click", stepPartialUnload);
    dom["btn-final"].addEventListener("click", stepFinalUnload);
    dom["btn-graph"].addEventListener("click", stepShowGraph);
    dom["btn-reset"].addEventListener("click", resetExperiment);
    dom["btn-undo"].addEventListener("click", () => {
        if (historyIndex > 0) {
            historyIndex -= 1;
            applySnapshot(undoStack[historyIndex]);
        }
    });
    dom["btn-redo"].addEventListener("click", () => {
        if (historyIndex < undoStack.length - 1) {
            historyIndex += 1;
            applySnapshot(undoStack[historyIndex]);
        }
    });
    dom["btn-error-ok"].addEventListener("click", () => {
        dom["error-modal"].style.display = "none";
    });
    dom["btn-instruction-ok"].addEventListener("click", hideInstructionDialog);

    setupDragAndDrop();
    init3D();
    loadVoices();
    if ("speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    dom["instruction-text"].innerHTML = `<strong>${instructionLabel()}</strong><br>${localizedInstruction("initial")}`;
    refreshStepButtons();
    showTooltip("tt-power");
    commitHistory();

    setTimeout(() => {
        if (state === 0 && audioEnabled) {
            speakInstruction(localizedInstruction("initial"), "initial");
        }
    }, 350);
});
