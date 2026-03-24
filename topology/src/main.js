import { DEVICE_INFO } from './data.js';
import * as THREE from 'three';
import { ModelLoader } from './modelLoader.js';
import { OrbitControls } from 'three/examples/jsm/Addons.js';

// ── Shared globals (ar.js / vr.js import хийнэ) ──────────────
export let camera, scene, renderer, orbitControls;
export let selected = null;
export let hovered  = null;
export let raycaster;
export const mouse        = new THREE.Vector2();
export const deviceMeshes = [];
export let modelLoader;

// ── Setter functions (export let-г шууд дахин assign хийхгүй) ─
export function setSelected(v) { selected = v; }
export function setHovered(v)  { hovered  = v; }

// ═════════════════════════════════════════════════════════════
//  CORE INIT  — ar.js / vr.js дуудна
// ═════════════════════════════════════════════════════════════
export async function initCore(mode) {
    scene  = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 20);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(devicePixelRatio);
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type    = THREE.PCFShadowMap;
    renderer.outputColorSpace  = THREE.SRGBColorSpace;

    if (mode === 'AR' || mode === 'VR') renderer.xr.enabled = true;

    raycaster = new THREE.Raycaster();
    renderer.domElement.addEventListener('click',     onCanvasClick);
    renderer.domElement.addEventListener('touchend',  onTouch, { passive: false });
    renderer.domElement.addEventListener('mousemove', onMouseMove);

    document.querySelector('#scene-container').appendChild(renderer.domElement);

    // ── Load models ──────────────────────────────────────────
    modelLoader = new ModelLoader();
    await modelLoader.loadModels(scene);

    // Key тэмдэглэл — DEVICE_INFO lookup-д ашиглана
    modelLoader.m_router.userData.key   = 'm_router';
    modelLoader.m_switch.userData.key   = 'm_switch';
    modelLoader.m_server.userData.key   = 'm_server';
    modelLoader.m_pc.userData.key       = 'm_pc';
    modelLoader.m_mouse.userData.key    = 'm_mouse';
    modelLoader.m_table.userData.key    = 'm_table';
    modelLoader.m_firewall.userData.key = 'm_firewall';

    deviceMeshes.push(
        modelLoader.m_router,
        modelLoader.m_switch,
        modelLoader.m_server,
        modelLoader.m_pc,
        modelLoader.m_mouse,
        modelLoader.m_firewall,
    );

    applyTransforms();
    setupLights();
    window.addEventListener('resize', onWindowResize);
}

// ── Model transforms ──────────────────────────────────────────
export function applyTransforms() {
    modelLoader.m_router.rotation.y = -Math.PI / 8;
    modelLoader.m_router.position.set(1, 0, 2);

    modelLoader.m_pc.scale.set(5, 5, 5);
    modelLoader.m_pc.rotation.y = -Math.PI / 2;
    modelLoader.m_pc.position.set(1, 0, -0.25);

    modelLoader.m_switch.scale.set(0.1, 0.1, 0.1);
    modelLoader.m_switch.rotation.y = Math.PI / 2;
    modelLoader.m_switch.rotation.x = 0.005;
    modelLoader.m_switch.position.set(2, -0.5, 0);

    modelLoader.m_table.scale.set(8.5, 8.5, 8.5);
    modelLoader.m_table.rotation.y = -Math.PI / 2;
    modelLoader.m_table.position.set(0, -5.5, 0);

    modelLoader.m_mouse.scale.set(0.075, 0.075, 0.075);
    modelLoader.m_mouse.rotation.y = -Math.PI / 2;
    modelLoader.m_mouse.position.set(-1, 0, 3);

    modelLoader.m_server.scale.set(5, 5, 5);
    modelLoader.m_server.rotation.y = -Math.PI / 2;
    modelLoader.m_server.position.set(0, -5.5, 7.5);

    modelLoader.m_firewall.scale.set(10, 10, 10);
    modelLoader.m_firewall.rotation.y = Math.PI / 2;
    modelLoader.m_firewall.rotation.x = 0.005;
    modelLoader.m_firewall.position.set(-0.3, 0.8, -1);
}

// ── Lights ────────────────────────────────────────────────────
function setupLights() {
    scene.add(new THREE.AmbientLight(0xffffff, 5));
    const dir = new THREE.DirectionalLight(0xffffff, 5);
    dir.position.set(5, 15, 5);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    scene.add(dir);
}

// ── OrbitControls тохируулах (vr.js дуудна) ──────────────────
export function setupOrbitControls() {
    orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.target.set(0, 1, 0);
    orbitControls.update();
    return orbitControls;
}

// ── NDC helper ────────────────────────────────────────────────
function getNDC(cx, cy) {
    const r = renderer.domElement.getBoundingClientRect();
    return {
        x:  ((cx - r.left) / r.width)  * 2 - 1,
        y: -((cy - r.top)  / r.height) * 2 + 1,
    };
}

// ── Root model ────────────────────────────────────────────────
export function getRootModel(mesh) {
    let r = mesh;
    while (r.parent && r.parent !== scene) r = r.parent;
    return r;
}

// ── Highlight ─────────────────────────────────────────────────
export function applyHighlight(root, on) {
    root.traverse(obj => {
        if (!obj.isMesh || !obj.material) return;
        if (!obj.userData.origEmissive) {
            obj.userData.origEmissive =
                obj.material.emissive?.clone() ?? new THREE.Color(0);
            obj.userData.origEmissiveIntensity =
                obj.material.emissiveIntensity ?? 0;
        }
        obj.material.emissive = on
            ? new THREE.Color(0x446688)
            : obj.userData.origEmissive.clone();
        obj.material.emissiveIntensity = on
            ? 0.6
            : obj.userData.origEmissiveIntensity;
        obj.material.needsUpdate = true;
    });
}

// ═════════════════════════════════════════════════════════════
//  CLICK / TOUCH / HOVER
// ═════════════════════════════════════════════════════════════
function onCanvasClick(e) {
    const { x, y } = getNDC(e.clientX, e.clientY);
    mouse.set(x, y);
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(deviceMeshes, true);
    if (hits.length > 0) selectDevice(hits[0].object, e.clientX, e.clientY);
    else closePanel();
}

function onTouch(e) {
    e.preventDefault();
    const t = e.changedTouches[0];
    const { x, y } = getNDC(t.clientX, t.clientY);
    mouse.set(x, y);
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(deviceMeshes, true);
    if (hits.length > 0) selectDevice(hits[0].object, t.clientX, t.clientY);
    else closePanel();
}

function onMouseMove(e) {
    const { x, y } = getNDC(e.clientX, e.clientY);
    mouse.set(x, y);
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(deviceMeshes, true);
    const tip  = document.getElementById('tip');

    if (hits.length > 0) {
        const root = getRootModel(hits[0].object);
        renderer.domElement.style.cursor = 'pointer';
        if (hovered && hovered !== root) unhover(hovered);
        hovered = root;
        applyHighlight(root, false);
        if (tip) {
            const info = DEVICE_INFO[root.userData.key];
            tip.style.display = 'block';
            tip.style.left    = (e.clientX + 14) + 'px';
            tip.style.top     = (e.clientY - 10) + 'px';
            tip.textContent   = (info?.name ?? root.userData.key ?? 'Object') + ' — дарж харах';
        }
    } else {
        renderer.domElement.style.cursor = 'grab';
        if (hovered) { unhover(hovered); hovered = null; }
        if (tip) tip.style.display = 'none';
    }
}

function unhover(root) {
    if (root === selected) return;
    applyHighlight(root, false);
}

// ═════════════════════════════════════════════════════════════
//  SELECT → POPUP
// ═════════════════════════════════════════════════════════════
function selectDevice(mesh, cx, cy) {
    const root = getRootModel(mesh);
    if (selected && selected !== root) applyHighlight(selected, false);
    selected = root;
    applyHighlight(root, true);
    const info = DEVICE_INFO[root.userData.key];
    if (info) showPanel(info, root, cx, cy);
    else console.log('No DEVICE_INFO for:', root.userData.key);
}

export function showPanel(d, root, cx, cy) {
    document.getElementById('popup-icon').textContent = d.icon;
    const pn = document.getElementById('popup-name');
    pn.textContent = d.name;
    pn.style.color  = d.color;
    document.getElementById('popup-type').textContent = d.type;

    const list = document.getElementById('popup-list');
    list.innerHTML = '';
    d.info.forEach(text => {
        const li = document.createElement('li');
        li.textContent = text;
        list.appendChild(li);
    });

    const med = document.getElementById('popup-media');
    med.innerHTML = '';
    if (d.mediaType === 'video' && d.mediaSrc) {
        med.innerHTML = `
            <div class="media-lbl">▶ ВИДЕО ТАЙЛБАР</div>
            <div class="vid-wrap">
                <iframe src="${d.mediaSrc}" frameborder="0" allowfullscreen></iframe>
            </div>`;
    } else if (d.mediaType === 'audio') {
        med.innerHTML = `
            <div class="media-lbl">🔊 АУДИО ТАЙЛБАР</div>
            <div class="aud-player">
                <button class="aud-btn" id="aud-btn" onclick="toggleAudio('${d.id}')">▶</button>
                <div class="aud-info">
                    <div class="aud-title">${d.name} тайлбар</div>
                    <div class="aud-status" id="aud-st">Дарж тоглуулна уу</div>
                    <div class="aud-bar"><div class="aud-fill" id="aud-fill"></div></div>
                </div>
            </div>`;
    }

    const popup = document.getElementById('popup');
    popup.style.display = 'block';

    // Popup байрлал тооцоолох
    requestAnimationFrame(() => {
        const pw = 240, ph = popup.offsetHeight || 260;
        let left = (cx ?? innerWidth / 2) + 20;
        let top  = (cy ?? innerHeight / 2) - 40;
        const arrow = document.getElementById('popup-arrow');

        if (left + pw > innerWidth - 10) {
            left = (cx ?? innerWidth / 2) - pw - 20;
            arrow.style.cssText = 'position:absolute;right:-6px;left:auto;top:20px;width:10px;height:10px;background:rgba(4,12,26,0.97);border-right:1px solid rgba(0,245,255,.3);border-top:1px solid rgba(0,245,255,.3);border-left:none;border-bottom:none;transform:rotate(45deg)';
        } else {
            arrow.style.cssText = 'position:absolute;left:-6px;right:auto;top:20px;width:10px;height:10px;background:rgba(4,12,26,0.97);border-left:1px solid rgba(0,245,255,.3);border-bottom:1px solid rgba(0,245,255,.3);border-right:none;border-top:none;transform:rotate(-45deg)';
        }
        if (top + ph > innerHeight - 10) top = innerHeight - ph - 10;
        if (top < 10) top = 10;
        popup.style.left = left + 'px';
        popup.style.top  = top  + 'px';
    });
}

window.closePanel = function () {
    document.getElementById('popup').style.display = 'none';
    if (selected) { applyHighlight(selected, false); selected = null; }
};

// ── Resize ────────────────────────────────────────────────────
function onWindowResize() {
    // Хэрэв VR/AR ажиллаж байвал хэмжээг өөрчлөхгүй алгасна
    if (renderer && renderer.xr.isPresenting) return; 

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// ── Entry points ──────────────────────────────────────────────
window.startAR = function () {
    document.getElementById('ar-start').style.display = 'none';
    import('./ar.js').then(m => m.initAR());
};

window.startVR = function () {
    document.getElementById('ar-start').style.display = 'none';
    // Шууд import биш, dynamic import ашиглана:
    import('./vr.js').then(m => {
        m.initVR();
    });
};
