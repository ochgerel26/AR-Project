import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class ModelLoader {

    constructor() {
        this.m_mouse = null;
        this.m_pc = null;
        this.m_switch = null;
        this.m_router = null;
        this.m_table = null;
        this.m_server = null;
        this.m_firewall = null;
    }

    async loadModels(scene) {

        const gltfLoader = new GLTFLoader();

        const loadGLB = (path) => new Promise((resolve, reject) => {

            gltfLoader.load(path, (gltf) => {

                gltf.scene.traverse((obj) => {

                    obj.castShadow = true;
                    obj.receiveShadow = true;

                });

                gltf.scene.matrixAutoUpdate = true;
                gltf.scene.visible = true;
                scene.add(gltf.scene);
                console.log('Model loaded');

                resolve(gltf.scene);
            }, undefined, reject);
        });

        const [mouse, router, switchModel, table, pc, server, firewall] = await Promise.all([

            loadGLB('/resources/mouseModel.glb'),
            loadGLB('/resources/routermodel.glb'),
            loadGLB('/resources/switchmodel.glb'),
            loadGLB('/resources/tableModel.glb'),
            loadGLB('/resources/pcmodel.glb'),
            loadGLB('/resources/serverModel.glb'),
            loadGLB('/resources/firewallModel.glb'),

        ]);

        this.m_mouse   = mouse;
        this.m_router  = router;
        this.m_switch  = switchModel;
        this.m_table   = table;
        this.m_pc      = pc;
        this.m_server  = server;
        this.m_firewall = firewall;
        
        return this;
    }
}