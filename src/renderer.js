import * as THREE from 'three';
import { CHUNK_LENGTH, COLORS, INTRO_DURATION, LANE_WIDTH } from './constants.js';
import {
  ParticlePool,
  animateGuard,
  animateRunner,
  applyRunnerCosmetics,
  createGuardAndDogModel,
  createModelLibrary,
  createRunnerModel,
} from './models.js';
import { createSkyTexture } from './textures.js';
import { updateWorldBend } from './worldBend.js';

export class SubwayRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.fog);
    this.scene.fog = new THREE.Fog(COLORS.fog, 72, 185);

    this.camera = new THREE.PerspectiveCamera(60, 1, 0.2, 320);

    this.setupLightingAndSky();
    this.libs = createModelLibrary();
    this.setupTrackChunks();

    this.runner = createRunnerModel();
    this.scene.add(this.runner.root);

    this.guardModel = createGuardAndDogModel();
    this.scene.add(this.guardModel.root);

    this.menuTrain = this.libs.createTrainMesh('red', false, false);
    this.menuTrain.position.set(-LANE_WIDTH, 0, -5.5);
    this.scene.add(this.menuTrain);

    this.particles = new ParticlePool(this.scene, 84);

    this.obstacleMeshes = new Map();
    this.coinMeshes = new Map();
    this.itemMeshes = new Map();

    this.camPos = new THREE.Vector3(2.8, 2.4, 4.5);
    this.camLook = new THREE.Vector3(-0.8, 1.4, -2.5);
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.lastDistance = 0;
    this.elapsed = 0;

    this.resize();
  }

  setupLightingAndSky() {
    const hemi = new THREE.HemisphereLight(0xc2ecff, 0xb89f7d, 1.2);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5dc, 1.85);
    sun.position.set(16, 28, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 75;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -18;
    sun.shadow.bias = -0.0008;
    sun.target.position.set(0, 0, -8);
    this.scene.add(sun);
    this.scene.add(sun.target);

    // Sky Dome
    const skyGeo = new THREE.SphereGeometry(250, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      map: createSkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Fluffy cartoon 3D clouds
    this.clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const puffGeo = new THREE.SphereGeometry(1, 10, 10);
    for (let i = 0; i < 12; i++) {
      const cGroup = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        const s = 2.4 + (p === 1 ? 1.1 : 0);
        m.scale.set(s * 1.4, s * 0.85, s);
        m.position.set((p - 1) * 2.5, (p % 2) * 0.7, 0);
        cGroup.add(m);
      }
      cGroup.position.set(
        ((i % 2 === 0 ? -1 : 1) * (18 + (i * 9) % 45)),
        24 + (i * 5) % 22,
        -40 - i * 13
      );
      this.scene.add(cGroup);
      this.clouds.push({ group: cGroup, speed: 0.4 + (i % 4) * 0.25 });
    }
  }

  setupTrackChunks() {
    this.chunks = [];
    const count = 7;
    for (let i = 0; i < count; i++) {
      const mesh = this.libs.createTrackChunk(i);
      mesh.position.z = 15 - i * CHUNK_LENGTH;
      this.scene.add(mesh);
      this.chunks.push(mesh);
    }
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  triggerShake(intensity = 0.35, duration = 0.28) {
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  applyCosmetics(skin, board) {
    applyRunnerCosmetics(this.runner, skin, board);
  }

  handleEvents(events, sim) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'coin') {
        this.particles.burst(ev.x, ev.y, ev.z, 0xffd52e, 5, 3.6);
      } else if (ev.type === 'powerup') {
        this.particles.burst(sim.player.x, sim.player.y + 1.0, 0, 0x00e5ff, 12, 5.2);
      } else if (ev.type === 'headstart') {
        this.particles.burst(sim.player.x, sim.player.y + 0.9, 0, 0xff3b7f, 18, 6.4);
      } else if (ev.type === 'booster') {
        this.particles.burst(sim.player.x, sim.player.y + 1.3, 0, 0xffd52e, 16, 5.8);
      } else if (ev.type === 'hoverboard_on') {
        this.particles.burst(sim.player.x, sim.player.y + 0.3, 0, 0x00e5ff, 10, 4.6);
      } else if (ev.type === 'hoverboard_break') {
        this.particles.burst(sim.player.x, sim.player.y + 0.9, 0, 0xff3b7f, 18, 6.8);
        this.triggerShake(0.45, 0.35);
      } else if (ev.type === 'stumble') {
        this.particles.burst(sim.player.x, sim.player.y + 0.8, 0, 0xffffff, 8, 4.0);
        this.triggerShake(0.32, 0.25);
      } else if (ev.type === 'crash') {
        this.particles.burst(sim.player.x, sim.player.y + 1.0, 0, 0xff5252, 16, 6.2);
        this.triggerShake(0.55, 0.4);
      } else if (ev.type === 'revive') {
        this.particles.burst(sim.player.x, sim.player.y + 1.1, 0, 0x42d42a, 22, 6.6);
        this.particles.burst(sim.player.x, sim.player.y + 1.1, 0, 0xffd52e, 14, 5.2);
      } else if (ev.type === 'land') {
        this.particles.burst(sim.player.x, sim.player.y + 0.1, 0, 0xd7ccc8, 5, 2.5);
      }
    }
  }

  syncEntities(sim) {
    // Sync obstacles
    const activeObsIds = new Set();
    for (let i = 0; i < sim.obstacles.length; i++) {
      const obs = sim.obstacles[i];
      activeObsIds.add(obs.id);
      let mesh = this.obstacleMeshes.get(obs.id);
      if (!mesh) {
        mesh =
          obs.type === 'train'
            ? this.libs.createTrainMesh(obs.livery, obs.hasRamp, obs.moving)
            : this.libs.createBarrierMesh(obs.type);
        this.scene.add(mesh);
        this.obstacleMeshes.set(obs.id, mesh);
      }
      mesh.position.set(obs.lane * LANE_WIDTH, 0, obs.z);
    }
    for (const [id, mesh] of this.obstacleMeshes.entries()) {
      if (!activeObsIds.has(id)) {
        this.scene.remove(mesh);
        this.obstacleMeshes.delete(id);
      }
    }

    // Sync coins
    const activeCoinIds = new Set();
    for (let i = 0; i < sim.coinsList.length; i++) {
      const coin = sim.coinsList[i];
      if (coin.collected) continue;
      activeCoinIds.add(coin.id);
      let mesh = this.coinMeshes.get(coin.id);
      if (!mesh) {
        mesh = this.libs.createCoinMesh();
        this.scene.add(mesh);
        this.coinMeshes.set(coin.id, mesh);
      }
      mesh.position.set(coin.x, coin.y + Math.sin(coin.spin * 0.7) * 0.08, coin.z);
      mesh.rotation.y = coin.spin;
    }
    for (const [id, mesh] of this.coinMeshes.entries()) {
      if (!activeCoinIds.has(id)) {
        this.scene.remove(mesh);
        this.coinMeshes.delete(id);
      }
    }

    // Sync powerup items
    const activeItemIds = new Set();
    for (let i = 0; i < sim.itemsList.length; i++) {
      const item = sim.itemsList[i];
      if (item.collected) continue;
      activeItemIds.add(item.id);
      let mesh = this.itemMeshes.get(item.id);
      if (!mesh) {
        mesh = this.libs.createPowerupMesh(item.kind);
        this.scene.add(mesh);
        this.itemMeshes.set(item.id, mesh);
      }
      mesh.position.set(item.lane * LANE_WIDTH, item.y + Math.sin(item.spin * 1.4) * 0.16, item.z);
      mesh.rotation.y = item.spin;
    }
    for (const [id, mesh] of this.itemMeshes.entries()) {
      if (!activeItemIds.has(id)) {
        this.scene.remove(mesh);
        this.itemMeshes.delete(id);
      }
    }
  }

  render(sim, dt) {
    this.elapsed += dt;
    updateWorldBend(this.elapsed);

    // Scroll track chunks smoothly with simulation distance
    const distDelta = Math.max(0, sim.distance - this.lastDistance);
    this.lastDistance = sim.distance;

    const totalLen = this.chunks.length * CHUNK_LENGTH;
    for (let i = 0; i < this.chunks.length; i++) {
      const ch = this.chunks[i];
      ch.position.z += distDelta;
      if (ch.position.z > 15 + CHUNK_LENGTH * 0.5) {
        ch.position.z -= totalLen;
      }
    }

    // Drift fluffy clouds gently
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.group.position.x += c.speed * dt * (i % 2 === 0 ? 1 : -1);
      if (c.group.position.x > 65) c.group.position.x = -65;
      if (c.group.position.x < -65) c.group.position.x = 65;
    }

    // Menu parked train visibility
    this.menuTrain.visible = sim.status === 'menu' || sim.status === 'intro';
    if (sim.status === 'intro') {
      const introProgress = 1 - sim.introTimer / INTRO_DURATION;
      this.menuTrain.position.set(-LANE_WIDTH - 0.1, 0, -5.0 + introProgress * 18);
    } else if (sim.status === 'menu') {
      this.menuTrain.position.set(-LANE_WIDTH - 0.1, 0, -5.0);
      if (Math.random() < 0.25) {
        const sprayColor = Math.random() > 0.5 ? 0x00e5ff : 0xff3b7f;
        this.particles.burst(-1.95, 1.42, -1.15, sprayColor, 1, 1.6);
      }
    }

    // Jetpack rainbow/paint exhaust stream
    if (sim.status === 'playing' && sim.powerups.jetpack > 0 && Math.random() < 0.75) {
      const color = Math.random() > 0.5 ? 0x00e5ff : 0xff3b7f;
      this.particles.burst(sim.player.x, sim.player.y + 0.65, 0.35, color, 2, 2.2);
    }

    // Position & animate runner
    if (sim.status === 'menu') {
      this.runner.root.position.set(-1.65, 0, -1.1);
    } else {
      this.runner.root.position.set(sim.player.x, sim.player.y, 0);
    }
    animateRunner(this.runner, sim, this.elapsed);

    // Position & animate Guard & Dog
    if (sim.status === 'menu') {
      this.guardModel.root.visible = true;
      this.guardModel.root.position.set(0.25, 0, 1.1);
      this.guardModel.root.rotation.y = 0.72;
      animateGuard(this.guardModel, sim, this.elapsed);
    } else {
      const hideGuard = sim.powerups.jetpack > 0;
      this.guardModel.root.visible = !hideGuard;
      this.guardModel.root.rotation.y = 0;
      const targetGX = sim.player.x * 0.85;
      this.guardModel.root.position.x += (targetGX - this.guardModel.root.position.x) * Math.min(1, dt * 8);
      this.guardModel.root.position.y = sim.player.y * 0.25;
      this.guardModel.root.position.z = sim.guard.z;
      animateGuard(this.guardModel, sim, this.elapsed);
    }

    this.syncEntities(sim);
    this.particles.update(dt);

    // Camera framing
    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();

    if (sim.status === 'menu') {
      targetPos.set(1.6 + Math.sin(this.elapsed * 0.55) * 0.28, 2.05, 3.9);
      targetLook.set(-0.85, 1.2, -1.6);
    } else {
      const chasePos = new THREE.Vector3(
        sim.player.x * 0.55,
        4.55 + sim.player.y * 0.65,
        7.0
      );
      const chaseLook = new THREE.Vector3(
        sim.player.x * 0.35,
        1.7 + sim.player.y * 0.55,
        -18.0
      );

      if (sim.status === 'intro') {
        const t = THREE.MathUtils.smoothstep(1 - sim.introTimer / INTRO_DURATION, 0, 1);
        targetPos.lerpVectors(new THREE.Vector3(1.6, 2.05, 3.9), chasePos, t);
        targetLook.lerpVectors(new THREE.Vector3(-0.85, 1.2, -1.6), chaseLook, t);
      } else {
        targetPos.copy(chasePos);
        targetLook.copy(chaseLook);
      }
    }

    const camLerp = Math.min(1, dt * 10);
    this.camPos.lerp(targetPos, camLerp);
    this.camLook.lerp(targetLook, camLerp);

    // Dynamic FOV boost during Jetpack
    const targetFov = sim.powerups.jetpack > 0 ? 67 : 60;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPos);
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const mag = this.shakeIntensity * (this.shakeTime / 0.35);
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
    }
    this.camera.lookAt(this.camLook);

    this.skyDome.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
  }
}
