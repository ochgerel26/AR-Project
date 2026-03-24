import * as THREE from 'three';
import { ARButton } from 'three/examples/jsm/Addons.js';
import { onSelect, createIndicator, hitTest } from './hitTest.js';
import { ImageTrackingManager } from './imageTracker.js';
import {
    initCore, camera, scene, renderer,
    deviceMeshes, modelLoader,
} from './main.js';

// ── AR locals ─────────────────────────────────────────────────
let session        = null;
let hitTestSuccess = false;
let isImageTracked = false;
let imageTracker;
let indicator;

// ═════════════════════════════════════════════════════════════
//  AR INIT
// ═════════════════════════════════════════════════════════════
export async function initAR() {
    await initCore('AR');

    // ── XR session events ────────────────────────────────────
    renderer.xr.addEventListener('sessionstart', () => {
        session = renderer.xr.getSession();
        console.log('AR Session started.');
    });

    renderer.xr.addEventListener('sessionend', () => {
        session = null;
        imageTracker.reset();
        console.log('AR Session ended.');
    });

    // ── XR Controller ────────────────────────────────────────
    const controller = renderer.xr.getController(0);
    controller.addEventListener('select', () => {
        if (indicator.visible && !deviceMeshes[0].visible)
            hitTestSuccess = true;
    });
    scene.add(controller);

    // ── Indicator (reticle) ──────────────────────────────────
    indicator = createIndicator();
    scene.add(indicator);

    // ── Image tracker ────────────────────────────────────────
    imageTracker = new ImageTrackingManager();
    const markerImgBitmap = await imageTracker.loadMarkerImage('/resources/marker_img.png');

    // ── AR Button ────────────────────────────────────────────
    const button = ARButton.createButton(renderer, {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['image-tracking', 'dom-overlay'],
        trackedImages:    [{ image: markerImgBitmap, widthInMeters: 0.2 }],
        domOverlay:       { root: document.body },
    });
    document.body.appendChild(button);

    // Hide all models until placed
    [...deviceMeshes, modelLoader.m_table].forEach(m => m.visible = false);

    // ── Start render loop ────────────────────────────────────
    renderer.setAnimationLoop(renderAR);
}

// ═════════════════════════════════════════════════════════════
//  AR RENDER LOOP
// ═════════════════════════════════════════════════════════════
function renderAR(timestamp, frame) {
    if (frame) {
        const results = frame.getImageTrackingResults();
        isImageTracked = false;

        if (results?.length) {
            for (const r of results) {
                if (r.trackingState === 'tracked') { isImageTracked = true; break; }
            }
        }

        if (isImageTracked) {
            // ── Image tracking mode ───────────────────────────
            indicator.visible = false;
            for (const r of results) {
                const pose = frame.getPose(r.imageSpace, renderer.xr.getReferenceSpace());
                if (r.trackingState === 'tracked') {
                    deviceMeshes.forEach(mesh => {
                        imageTracker.updateModelPosition(mesh, pose);
                        if (!mesh.visible) mesh.visible = true;
                    });
                    if (!modelLoader.m_table.visible) modelLoader.m_table.visible = true;
                }
            }
        } else {
            // ── Hit-test mode ─────────────────────────────────
            if (session && !deviceMeshes[0].visible) {
                hitTest(session, frame, indicator, renderer);
            }
        }

        // ── Place on tap ──────────────────────────────────────
        if (hitTestSuccess) {
            deviceMeshes.forEach(mesh => onSelect(indicator, mesh));
            modelLoader.m_table.visible = true;
            hitTestSuccess = false;
        }
    }

    renderer.render(scene, camera);
}
