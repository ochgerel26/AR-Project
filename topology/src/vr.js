import * as THREE from 'three';
import { VRButton } from 'three/examples/jsm/Addons.js';
import { HDRLoader } from 'three/examples/jsm/Addons.js';
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js';
import {
    initCore, camera, scene, renderer,
    deviceMeshes, modelLoader,
    setupOrbitControls, showPanel, applyHighlight, getRootModel,
} from './main.js';
import { DEVICE_INFO } from './data.js';

// ── VR locals ─────────────────────────────────────────────────
let orbitCtrl;
let ctrl1, ctrl2, grip1, grip2;
let ray1, ray2;                        // laser lines
let vrBrowserPanel = null;
let vrSelected     = null;             // currently selected model in VR

const _raycaster = new THREE.Raycaster();

// VR Headset Control Configuration
const VR_CONTROLS = {
    triggerSensitivity: 0.8,
    gripSensitivity: 0.7,
    thumbstickDeadzone: 0.2,
    hapticFeedback: true,
    controllerVisualization: true,
};

// Sites list for VR browser
const SITES = [
    { label: 'Google',    url: 'https://www.google.com'  },
    { label: 'Wikipedia', url: 'https://wikipedia.org'   },
    { label: 'YouTube',   url: 'https://www.youtube.com' },
    { label: 'GitHub',    url: 'https://github.com'      },
];

// ═════════════════════════════════════════════════════════════
//  INIT
// ═════════════════════════════════════════════════════════════
export async function initVR() {
    await initCore('VR');

    camera.position.set(-7.5, 2.5, 0);
    renderer.toneMapping         = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.35;

    orbitCtrl = setupOrbitControls();

    new HDRLoader().load('/resources/envmap.hdr', texture => {
        texture.mapping   = THREE.EquirectangularReflectionMapping;
        scene.background  = texture;
        scene.environment = texture;
        [...deviceMeshes, modelLoader.m_table].forEach(m => m.visible = true);
    });

    // ── VR Button ────────────────────────────────────────────
    document.body.appendChild(VRButton.createButton(renderer));

    // ── Build UI Elements ─────────────────────────────────────
    buildExitButton();
    buildBackButton();
    buildDesktopBrowserButton();
    buildVRControlsPanel();

    // ── Controllers ──────────────────────────────────────────
    const factory = new XRControllerModelFactory();

    ctrl1 = renderer.xr.getController(0);
    ctrl1.addEventListener('selectstart', () => onTrigger(ctrl1));
    ctrl1.addEventListener('squeezestart', () => onGrip(ctrl1, 'start'));
    ctrl1.addEventListener('squeezeend', () => onGrip(ctrl1, 'end'));
    scene.add(ctrl1);

    grip1 = renderer.xr.getControllerGrip(0);
    grip1.add(factory.createControllerModel(grip1));
    scene.add(grip1);

    ctrl2 = renderer.xr.getController(1);
    ctrl2.addEventListener('selectstart', () => onTrigger(ctrl2));
    ctrl2.addEventListener('squeezestart', () => onGrip(ctrl2, 'start'));
    ctrl2.addEventListener('squeezeend', () => onGrip(ctrl2, 'end'));
    scene.add(ctrl2);

    grip2 = renderer.xr.getControllerGrip(1);
    grip2.add(factory.createControllerModel(grip2));
    scene.add(grip2);

    ray1 = buildRay(); ctrl1.add(ray1);
    ray2 = buildRay(); ctrl2.add(ray2);

    // ── Browser panel ─────────────────────────────────────────
    buildBrowserPanel();

    // ── XR session events ────────────────────────────────────
    renderer.xr.addEventListener('sessionstart', () => {
        if (orbitCtrl) orbitCtrl.enabled = false;
        
        // Show UI buttons via classes/ID defined in CSS
        const elements = ['vr-exit-btn', 'vr-back-btn', 'vr-controls-panel'];
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.style.display = 'block';
                el.style.visibility = 'visible';
                el.style.opacity = '1';
            }
        });

        logVRSessionStart();
    });

    renderer.xr.addEventListener('sessionend', () => {
        if (orbitCtrl) orbitCtrl.enabled = true;
        if (vrBrowserPanel) vrBrowserPanel.visible = false;
        
        // Hide UI
        const popup = document.getElementById('popup');
        if (popup) popup.style.display = 'none';
        
        const elements = ['vr-exit-btn', 'vr-back-btn', 'vr-controls-panel'];
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.style.display = 'none';
                el.style.visibility = 'hidden';
            }
        });

        logVRSessionEnd();
    });

    renderer.setAnimationLoop(renderVR);
}

// ═════════════════════════════════════════════════════════════
//  LASER RAY
// ═════════════════════════════════════════════════════════════
function buildRay() {
    const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -1),
    ]);
    const mat = new THREE.LineBasicMaterial({
        color: 0x00f5ff,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geo, mat);
    line.scale.z = 8;
    return line;
}

// ═════════════════════════════════════════════════════════════
//  VR HEADSET CONTROLS - TRIGGER
// ═════════════════════════════════════════════════════════════
function onTrigger(controller) {
    if (VR_CONTROLS.hapticFeedback && controller.hapticActuators?.length > 0) {
        controller.hapticActuators[0].pulse(VR_CONTROLS.triggerSensitivity, 100);
    }

    const origin    = new THREE.Vector3();
    const direction = new THREE.Vector3(0, 0, -1);
    const rot       = new THREE.Matrix4().extractRotation(controller.matrixWorld);
    origin.setFromMatrixPosition(controller.matrixWorld);
    direction.applyMatrix4(rot).normalize();
    _raycaster.set(origin, direction);

    if (vrBrowserPanel?.visible) {
        const panelHits = _raycaster.intersectObject(vrBrowserPanel);
        if (panelHits.length > 0) {
            handlePanelHit(panelHits[0].uv);
            return;
        }
    }

    const meshHits = _raycaster.intersectObjects(deviceMeshes, true);
    if (meshHits.length > 0) {
        selectModelVR(meshHits[0].object);
    } else {
        deselectVR();
    }
}

// ═════════════════════════════════════════════════════════════
//  VR HEADSET CONTROLS - GRIP
// ═════════════════════════════════════════════════════════════
function onGrip(controller, eventType) {
    if (eventType === 'start') {
        if (VR_CONTROLS.hapticFeedback && controller.hapticActuators?.length > 0) {
            controller.hapticActuators[0].pulse(VR_CONTROLS.gripSensitivity, 150);
        }

        if (vrBrowserPanel && renderer.xr.isPresenting) {
            vrBrowserPanel.visible = !vrBrowserPanel.visible;
            if (vrBrowserPanel.visible) {
                const popup = document.getElementById('popup');
                if (popup) popup.style.display = 'none';
            }
        }
    }
}

// ═════════════════════════════════════════════════════════════
//  VR HEADSET CONTROLS - THUMBSTICK
// ═════════════════════════════════════════════════════════════
function updateThumbstickInput(controller) {
    const inputSource = controller.inputSource;
    if (!inputSource?.gamepad) return;

    const gamepad = inputSource.gamepad;
    const axes = gamepad.axes;

    if (axes.length >= 4) {
        const x = Math.abs(axes[2]) > VR_CONTROLS.thumbstickDeadzone ? axes[2] : 0;
        const y = Math.abs(axes[3]) > VR_CONTROLS.thumbstickDeadzone ? axes[3] : 0;

        if (x !== 0 || y !== 0) {
            handleThumbstickInput(controller, x, y);
        }
    }
}

function handleThumbstickInput(controller, x, y) {
    if (vrSelected) {
        vrSelected.rotation.y += x * 0.05;
        vrSelected.rotation.x += y * 0.05;
    }
}

// ── Model selection ─────────────────────────────────────────────
function selectModelVR(mesh) {
    const root = getRootModel(mesh);
    if (vrSelected && vrSelected !== root) applyHighlight(vrSelected, false);
    vrSelected = root;
    applyHighlight(root, true);

    const info = DEVICE_INFO[root.userData.key];
    if (!info) return;

    showPanel(info, root);
    positionPopupCenter();
}

function deselectVR() {
    if (vrSelected) { applyHighlight(vrSelected, false); vrSelected = null; }
    const popup = document.getElementById('popup');
    if (popup) popup.style.display = 'none';
}

function positionPopupCenter() {
    const popup = document.getElementById('popup');
    if (!popup) return;
    requestAnimationFrame(() => {
        const pw = popup.offsetWidth  || 240;
        const ph = popup.offsetHeight || 300;
        popup.style.left = ((innerWidth  - pw) / 2) + 'px';
        popup.style.top  = ((innerHeight - ph) / 2) + 'px';
        const arrow = document.getElementById('popup-arrow');
        if (arrow) arrow.style.display = 'none';
    });
}

// ═════════════════════════════════════════════════════════════
//  VR BROWSER PANEL (Canvas Drawing)
// ═════════════════════════════════════════════════════════════
function buildBrowserPanel() {
    const W = 1024, H = 600;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    drawPanel(canvas, null);

    const texture = new THREE.CanvasTexture(canvas);
    const geo     = new THREE.PlaneGeometry(2.4, 1.4);
    const mat     = new THREE.MeshBasicMaterial({
        map: texture, transparent: true, side: THREE.DoubleSide,
    });

    vrBrowserPanel = new THREE.Mesh(geo, mat);
    vrBrowserPanel.visible = false;
    vrBrowserPanel.userData = { canvas, texture, W, H };
    scene.add(vrBrowserPanel);
}

function drawPanel(canvas, activeLabel) {
    const W = canvas.width, H = canvas.height;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(4,12,26,0.97)';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,245,255,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    ctx.fillStyle = '#00f5ff';
    ctx.font = 'bold 38px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⬡  VR  BROWSER', W / 2, 56);

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.font = '19px monospace';
    ctx.fillText('Controller trigger to select site', W / 2, 88);

    const bW = 430, bH = 95, gX = 40, gY = 18;
    const startX = (W - 2 * bW - gX) / 2;
    const startY = 112;

    SITES.forEach((site, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const x   = startX + col * (bW + gX);
        const y   = startY + row * (bH + gY);
        const hot = site.label === activeLabel;

        ctx.fillStyle   = hot ? 'rgba(0,255,136,0.2)' : 'rgba(0,245,255,0.08)';
        ctx.strokeStyle = hot ? '#00ff88' : 'rgba(0,245,255,0.35)';
        ctx.lineWidth   = 2;
        rrect(ctx, x, y, bW, bH, 8); ctx.fill(); ctx.stroke();

        ctx.fillStyle = hot ? '#00ff88' : '#00f5ff';
        ctx.font = 'bold 30px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(site.label, x + bW / 2, y + bH / 2 + 4);

        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = '16px monospace';
        ctx.fillText(site.url, x + bW / 2, y + bH / 2 + 26);

        site._hit = { x, y, w: bW, h: bH };
    });

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, H - 48, W, 48);
    ctx.textAlign = 'center';
    if (activeLabel) {
        ctx.fillStyle = '#00ff88';
        ctx.font = '20px monospace';
        ctx.fillText('✓  ' + activeLabel + '  opened in new tab', W / 2, H - 16);
    } else {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.font = '17px monospace';
        ctx.fillText('Selected site opens in your browser', W / 2, H - 16);
    }
}

function handlePanelHit(uv) {
    if (!uv) return;
    const { W, H, canvas, texture } = vrBrowserPanel.userData;
    const px = uv.x * W;
    const py = (1 - uv.y) * H;

    SITES.forEach(site => {
        const b = site._hit;
        if (!b) return;
        if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
            window.open(site.url, '_blank', 'noopener');
            drawPanel(canvas, site.label);
            texture.needsUpdate = true;
        }
    });
}

function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y,     x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r,   y + h); ctx.quadraticCurveTo(x,     y + h, x,     y + h - r);
    ctx.lineTo(x,       y + r); ctx.quadraticCurveTo(x,     y,     x + r, y);
    ctx.closePath();
}

// ═════════════════════════════════════════════════════════════
//  UI ELEMENT BUILDERS (Cleaned of inline styles)
// ═════════════════════════════════════════════════════════════

function buildExitButton() {
    const btn = document.createElement('button');
    btn.id = 'vr-exit-btn';
    btn.textContent = '✕  EXIT VR';
    btn.setAttribute('aria-label', 'Exit VR mode');
    btn.setAttribute('role', 'button');
    
    btn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const session = renderer.xr.getSession();
        if (session) {
            try { await session.end(); } catch (error) { console.error(error); }
        }
    };
    
    document.body.appendChild(btn);
}

function buildBackButton() {
    const btn = document.createElement('button');
    btn.id = 'vr-back-btn';
    btn.textContent = '⬅ BACK';
    btn.setAttribute('aria-label', 'Go back');
    btn.setAttribute('role', 'button');
    
    btn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const session = renderer.xr.getSession();
        if (session) {
            try { await session.end(); } catch (error) { console.error(error); }
        }
        window.history.back();
    };
    
    document.body.appendChild(btn);
}

function buildVRControlsPanel() {
    const panel = document.createElement('div');
    panel.id = 'vr-controls-panel';
    panel.setAttribute('aria-label', 'VR Controls');
    
    const title = document.createElement('div');
    title.className = 'vr-controls-title';
    title.textContent = '⚙ VR CONTROLS';
    panel.appendChild(title);

    const controls = [
        { label: 'Trigger', action: 'Select / Interact' },
        { label: 'Grip', action: 'Toggle Browser Panel' },
        { label: 'Thumbstick', action: 'Rotate Model' },
        { label: 'Exit Button', action: 'Leave VR' },
        { label: 'Back Button', action: 'Go Back' },
    ];

    controls.forEach(control => {
        const item = document.createElement('div');
        item.className = 'vr-controls-item';
        item.innerHTML = `
            <div class="vr-controls-label">${control.label}</div>
            <div class="vr-controls-action">${control.action}</div>
        `;
        panel.appendChild(item);
    });

    document.body.appendChild(panel);
}

function buildDesktopBrowserButton() {
    const dropdown = document.createElement('div');
    dropdown.id = 'vr-browser-dropdown';
    
    const dtitle = document.createElement('div');
    dtitle.className = 'vr-dropdown-title';
    dtitle.textContent = 'SELECT SITE';
    dropdown.appendChild(dtitle);

    SITES.forEach(site => {
        const btn = document.createElement('button');
        btn.className = 'vr-dropdown-btn';
        btn.textContent = site.label;
        btn.onclick = () => {
            window.open(site.url, '_blank', 'noopener');
            dropdown.style.display = 'none';
        };
        dropdown.appendChild(btn);
    });

    const mainBtn = document.createElement('button');
    mainBtn.id = 'vr-browser-btn';
    mainBtn.textContent = '🌐 VR Browser';
    mainBtn.onclick = () => {
        if (renderer.xr.isPresenting) {
            if (vrBrowserPanel) {
                vrBrowserPanel.visible = !vrBrowserPanel.visible;
                const popup = document.getElementById('popup');
                if (popup && vrBrowserPanel.visible) popup.style.display = 'none';
            }
        } else {
            dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
        }
    };

    document.addEventListener('click', e => {
        if (!mainBtn.contains(e.target) && !dropdown.contains(e.target))
            dropdown.style.display = 'none';
    });

    document.body.appendChild(dropdown);
    document.body.appendChild(mainBtn);
}

// ═════════════════════════════════════════════════════════════
//  LOGGING & RENDER LOOP
// ═════════════════════════════════════════════════════════════
function logVRSessionStart() {
    console.log('%c[VR Session Started]', 'color: #00ff88; font-weight: bold;');
}

function logVRSessionEnd() {
    console.log('%c[VR Session Ended]', 'color: #ff3860; font-weight: bold;');
}

function renderVR() {
    const inVR = renderer.xr.isPresenting;
    if (orbitCtrl && !inVR) orbitCtrl.update();

    if (inVR) {
        updateThumbstickInput(ctrl1);
        updateThumbstickInput(ctrl2);

        if (vrBrowserPanel?.visible) {
            const xrCam = renderer.xr.getCamera();
            
            // 1. Толгойн байрлал болон чиглэлийг авах
            const headPos = new THREE.Vector3();
            const headQuat = new THREE.Quaternion();
            xrCam.getWorldPosition(headPos);
            xrCam.getWorldQuaternion(headQuat);

            // 2. Хэрэглэгчийн харж байгаа чиглэлийг (Forward vector) тооцоолох
            const forward = new THREE.Vector3(0, 0, -1);
            forward.applyQuaternion(headQuat);
            forward.y = 0; // Панелыг дээшээ доошоо хазайхаас сэргийлнэ
            forward.normalize();

            // 3. TARGET POSITION: Хэрэглэгчийн өмнө 2 метрийн зайд байх цэг
            const targetPos = headPos.clone().addScaledVector(forward, 2.0);
            targetPos.y = headPos.y; // Толгойн өндөртэй ижил түвшинд байлгах

            // 4. LERP (Smoothing): Байрлалыг зөөлөн шилжүүлэх (0.05 - хурд, бага байх тусам зөөлөн)
            vrBrowserPanel.position.lerp(targetPos, 0.05);

            // 5. LOOK AT: Панелыг үргэлж хэрэглэгч рүү харуулна
            // Гэхдээ quaternion-ийг шууд хуулахгүй, хэрэглэгчийн байрлал руу "lookAt" хийнэ
            const lookTarget = new THREE.Vector3(headPos.x, vrBrowserPanel.position.y, headPos.z);
            vrBrowserPanel.lookAt(lookTarget);
        }
    }
    renderer.render(scene, camera);
}


