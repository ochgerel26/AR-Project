import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/Addons.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import { HDRLoader } from 'three/examples/jsm/Addons.js';

// Global variables
let camera, scene, renderer;
let controller;
let router;
let pc;
let sw;
let gamingTable, m_mouse;

//Controls variables
let orbitControls;

init();

async function init() {
    //Basic scene setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.01, 20);
    camera.position.set(-7.5, 2.5, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; 
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.35;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setAnimationLoop(render);
    const container = document.querySelector("#scene-container");
    container.appendChild(renderer.domElement);

    //Controls setup
    orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.target.set(0, 1, 0);
    orbitControls.update();

    // lighting setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 5);
    scene.add(ambientLight);
    
    const directional = new THREE.DirectionalLight(0xffffff, 5);
    directional.position.set(5, 15, 5);
    directional.castShadow = true;
    directional.shadow.mapSize.width = 2048;
    directional.shadow.mapSize.height = 2048;
    scene.add(directional);

    const hdrloader = new HDRLoader();
    hdrloader.load('/resources/envmap_2.hdr', (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        scene.background = texture;
        scene.enviroment = texture;
    });

    const gltfLoader = new GLTFLoader();
    gltfLoader.load('/resources/routermodel.glb', (gltf) => {

        router = gltf.scene;
        router.rotation.y = -Math.PI / 8;
        router.position.set(1, 0, 2);
        router.traverse((obj) => {
            
            obj.receiveShadow = true;
            obj.castShadow = true;

        });

        scene.add(router);
        console.log('Router model loaded');
        
    });

    gltfLoader.load('/resources/pcmodel.glb', (gltf) => {

        pc = gltf.scene;
        pc.scale.set(5, 5, 5);
        pc.rotation.y = -Math.PI / 2;
        pc.position.set(1, 0, -0.25);

        pc.traverse((obj) => {
            
            pc.receiveShadow = true;
            pc.castShadow = true;

        });

        scene.add(pc);
    });

    gltfLoader.load('/resources/switchmodel.glb', (gltf) => {

        sw = gltf.scene;
        sw.scale.set(0.1, 0.1, 0.1);
        sw.rotation.y = Math.PI / 2;
        sw.rotation.x = 0.005;
        sw.position.set(2, -0.5, 0);

        sw.traverse((obj) => {
            
            sw.receiveShadow = true;
            sw.castShadow = true;

        });

        scene.add(sw);
    });

    gltfLoader.load('/resources/tableModel.glb', (gltf) => {

        gamingTable = gltf.scene;
        gamingTable.scale.set(8.5, 8.5, 8.5);
        gamingTable.rotation.y = -Math.PI / 2;
        gamingTable.position.set(0, -5.5, 0);

        gamingTable.traverse((obj) => {
            
            obj.receiveShadow = true;
            obj.castShadow = true;

        });

        scene.add(gamingTable);
    });

    gltfLoader.load('/resources/mouseModel.glb', (gltf) => {

        m_mouse = gltf.scene;
        m_mouse.scale.set(0.075, 0.075, 0.075);
        m_mouse.rotation.y = -Math.PI / 2;
        m_mouse.position.set(-1, 0, 3);

        m_mouse.traverse((obj) => {
            
            obj.receiveShadow = true;
            obj.castShadow = true;

        });

        scene.add(m_mouse);
    });

    gltfLoader.load('/resources/serverModel.glb', (gltf) => {

        serverModel = gltf.scene;
        serverModel.scale.set(2, 2, 2);
        serverModel.rotation.y = -Math.PI / 2;
        serverModel.position.set(0, -5.5, 0);

        serverModel.traverse((obj) => {
            
            obj.receiveShadow = true;
            obj.castShadow = true;

        });

        scene.add(serverModel);
    });

    gltfLoader.load('/resources/firewallModel.glb', (gltf) => {

        firewall = gltf.scene;
        firewall.scale.set(5, 5, 5);
        firewall.rotation.y = Math.PI / 2;
        firewall.rotation.x = 0.005;
        firewall.position.set(2, -0.5, 0);

        firewall.traverse((obj) => {
            
            firewall.receiveShadow = true;
            firewall.castShadow = true;

        });

        scene.add(firewall);
    });

    window.addEventListener('resize', onWindowResize, false);
}

function render(timestamp, frame) {

    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

