import * as THREE from 'three';
import {
  CHUNK_LENGTH,
  COLORS,
  HIGH_BARRIER_BOTTOM,
  HIGH_BARRIER_TOP,
  LANES,
  LANE_WIDTH,
  LOW_BARRIER_HEIGHT,
  RAMP_LENGTH,
  ROLL_DURATION,
  TALL_BARRIER_HEIGHT,
  TRAIN_HEIGHT,
  TRAIN_LENGTH,
  TRAIN_WIDTH,
} from './constants.js';
import { applyWorldBend } from './worldBend.js';
import {
  createBuildingTexture,
  createGraffitiWallTexture,
  createGravelTexture,
  createHazardStripeTexture,
  createRampChevronTexture,
  createTrainFrontTexture,
  createTrainSideTexture,
  createWoodTieTexture,
} from './textures.js';

function bentMat(MatClass, params) {
  const mat = new MatClass(params);
  return applyWorldBend(mat);
}

export function prepBent(root, { castShadow = false, receiveShadow = false } = {}) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.frustumCulled = false;
      obj.castShadow = castShadow;
      obj.receiveShadow = receiveShadow;
    }
  });
  return root;
}

export function createModelLibrary() {
  const gravelTex = createGravelTexture();
  const woodTex = createWoodTieTexture();
  const hazardTex = createHazardStripeTexture();
  const rampTex = createRampChevronTexture();
  const wallTexs = [0, 1, 2, 3].map((v) => createGraffitiWallTexture(v));
  const buildingTexs = [0, 1, 2, 3, 4].map((v) => createBuildingTexture(v));

  const trainMats = {};
  for (const livery of COLORS.trainLiveries) {
    const sideTex = createTrainSideTexture(livery);
    const frontTex = createTrainFrontTexture(livery);
    const sideMat = bentMat(THREE.MeshStandardMaterial, { map: sideTex, roughness: 0.45, metalness: 0.15 });
    const frontMat = bentMat(THREE.MeshStandardMaterial, { map: frontTex, roughness: 0.45, metalness: 0.18 });
    const roofMat = bentMat(THREE.MeshStandardMaterial, { color: 0xcfd8dc, roughness: 0.55, metalness: 0.2 });
    const bottomMat = bentMat(THREE.MeshStandardMaterial, { color: 0x263238, roughness: 0.8 });
    // Box face order: +x, -x, +y, -y, +z, -z
    trainMats[livery] = [sideMat, sideMat, roofMat, bottomMat, frontMat, frontMat];
  }

  const shared = {
    gravelMat: bentMat(THREE.MeshStandardMaterial, { map: gravelTex, roughness: 0.95 }),
    woodMat: bentMat(THREE.MeshStandardMaterial, { map: woodTex, roughness: 0.85 }),
    railMat: bentMat(THREE.MeshStandardMaterial, { color: 0xd8e2e8, roughness: 0.3, metalness: 0.75 }),
    steelMat: bentMat(THREE.MeshStandardMaterial, { color: 0x607d8b, roughness: 0.5, metalness: 0.6 }),
    darkSteelMat: bentMat(THREE.MeshStandardMaterial, { color: 0x37474f, roughness: 0.6, metalness: 0.45 }),
    yellowSteelMat: bentMat(THREE.MeshStandardMaterial, { color: 0xffb300, roughness: 0.45, metalness: 0.25 }),
    hazardMat: bentMat(THREE.MeshStandardMaterial, { map: hazardTex, roughness: 0.5 }),
    rampMat: bentMat(THREE.MeshStandardMaterial, { map: rampTex, roughness: 0.5 }),
    headlightMat: bentMat(THREE.MeshBasicMaterial, { color: 0xfff59d }),
    movingHeadlightMat: bentMat(THREE.MeshBasicMaterial, { color: 0xffffff }),
    taillightMat: bentMat(THREE.MeshBasicMaterial, { color: 0xff3d00 }),
    wallMats: wallTexs.map((t) => bentMat(THREE.MeshStandardMaterial, { map: t, roughness: 0.8 })),
    buildingMats: buildingTexs.map((t) => bentMat(THREE.MeshStandardMaterial, { map: t, roughness: 0.85 })),
    concreteMat: bentMat(THREE.MeshStandardMaterial, { color: 0x90a4ae, roughness: 0.85 }),
    awningRedMat: bentMat(THREE.MeshStandardMaterial, { color: 0xe53935, roughness: 0.6 }),
    awningWhiteMat: bentMat(THREE.MeshStandardMaterial, { color: 0xffffff, roughness: 0.6 }),
    foliageMat: bentMat(THREE.MeshStandardMaterial, { color: 0x4caf50, roughness: 0.75 }),
    trunkMat: bentMat(THREE.MeshStandardMaterial, { color: 0x6d4c41, roughness: 0.9 }),
    coinGoldMat: bentMat(THREE.MeshStandardMaterial, {
      color: 0xffd52e,
      emissive: 0x8a5a00,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.75,
    }),
    coinInnerMat: bentMat(THREE.MeshStandardMaterial, {
      color: 0xffea75,
      emissive: 0xaa7000,
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.7,
    }),
    trainMats,
  };

  // Pre-build reusable geometries
  const geos = {
    trainBody: new THREE.BoxGeometry(TRAIN_WIDTH, TRAIN_HEIGHT - 0.35, TRAIN_LENGTH),
    trainRoofCap: new THREE.BoxGeometry(TRAIN_WIDTH - 0.35, 0.22, TRAIN_LENGTH - 0.5),
    acUnit: new THREE.BoxGeometry(1.15, 0.24, 1.5),
    wheel: new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12),
    headlight: new THREE.SphereGeometry(0.18, 10, 10),
    coinOuter: new THREE.CylinderGeometry(0.45, 0.45, 0.11, 20),
    coinInner: new THREE.CylinderGeometry(0.28, 0.28, 0.13, 12),
  };

  function createTrainMesh(livery = 'red', hasRamp = false, moving = false) {
    const group = new THREE.Group();

    // Main car body sitting above bogie wheels
    const body = new THREE.Mesh(geos.trainBody, shared.trainMats[livery] || shared.trainMats.red);
    body.position.y = (TRAIN_HEIGHT - 0.35) * 0.5 + 0.35;
    group.add(body);

    // Beveled roof deck & twin AC boxes
    const roofCap = new THREE.Mesh(geos.trainRoofCap, shared.concreteMat);
    roofCap.position.y = TRAIN_HEIGHT + 0.04;
    group.add(roofCap);

    for (const zOff of [-3.6, 3.6]) {
      const ac = new THREE.Mesh(geos.acUnit, shared.steelMat);
      ac.position.set(0, TRAIN_HEIGHT + 0.16, zOff);
      group.add(ac);
    }

    // Bogie wheels
    for (const zOff of [-4.8, -3.4, 3.4, 4.8]) {
      for (const xOff of [-0.95, 0.95]) {
        const w = new THREE.Mesh(geos.wheel, shared.darkSteelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(xOff, 0.32, zOff);
        group.add(w);
      }
    }

    // Front headlights (+Z face)
    const hlMat = moving ? shared.movingHeadlightMat : shared.headlightMat;
    for (const xOff of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(geos.headlight, hlMat);
      hl.position.set(xOff, 0.95, TRAIN_LENGTH * 0.5 + 0.02);
      group.add(hl);
    }
    if (moving) {
      // Glowing headlight cone/beam hint on front of oncoming train
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 3.8, 12, 1, true),
        bentMat(THREE.MeshBasicMaterial, {
          color: 0xfff9c4,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(0, 0.95, TRAIN_LENGTH * 0.5 + 1.9);
      group.add(beam);
    }

    // Optional front climbable ramp sloping from frontZ (+TRAIN_LENGTH/2) down to frontZ + RAMP_LENGTH
    if (hasRamp) {
      const rampLen = Math.hypot(RAMP_LENGTH, TRAIN_HEIGHT);
      const angle = Math.atan2(TRAIN_HEIGHT, RAMP_LENGTH);
      const rampGroup = new THREE.Group();

      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(TRAIN_WIDTH - 0.15, 0.2, rampLen),
        shared.rampMat
      );
      plank.rotation.x = angle;
      plank.position.set(0, TRAIN_HEIGHT * 0.5 - 0.06, TRAIN_LENGTH * 0.5 + RAMP_LENGTH * 0.5);
      rampGroup.add(plank);

      // Side support struts
      for (const xOff of [-TRAIN_WIDTH * 0.44, TRAIN_WIDTH * 0.44]) {
        const strut = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, TRAIN_HEIGHT * 0.55, 0.22),
          shared.yellowSteelMat
        );
        strut.position.set(xOff, TRAIN_HEIGHT * 0.275, TRAIN_LENGTH * 0.5 + RAMP_LENGTH * 0.35);
        rampGroup.add(strut);
      }

      group.add(rampGroup);
    }

    return prepBent(group, { castShadow: true, receiveShadow: true });
  }

  function createBarrierMesh(type) {
    const group = new THREE.Group();
    const width = 2.35;

    if (type === 'low_barrier') {
      const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.46, 0.22), shared.hazardMat);
      board.position.y = LOW_BARRIER_HEIGHT - 0.23;
      group.add(board);

      for (const xOff of [-0.95, 0.95]) {
        const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, LOW_BARRIER_HEIGHT, 0.12), shared.yellowSteelMat);
        leg1.position.set(xOff, LOW_BARRIER_HEIGHT * 0.5 - 0.02, -0.14);
        leg1.rotation.x = -0.22;
        group.add(leg1);

        const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, LOW_BARRIER_HEIGHT, 0.12), shared.yellowSteelMat);
        leg2.position.set(xOff, LOW_BARRIER_HEIGHT * 0.5 - 0.02, 0.14);
        leg2.rotation.x = 0.22;
        group.add(leg2);
      }
    } else if (type === 'high_barrier') {
      const panelH = HIGH_BARRIER_TOP - HIGH_BARRIER_BOTTOM;
      const board = new THREE.Mesh(new THREE.BoxGeometry(width, panelH, 0.24), shared.hazardMat);
      board.position.y = HIGH_BARRIER_BOTTOM + panelH * 0.5;
      group.add(board);

      for (const xOff of [-1.05, 1.05]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, HIGH_BARRIER_TOP + 0.1, 0.16), shared.yellowSteelMat);
        post.position.set(xOff, (HIGH_BARRIER_TOP + 0.1) * 0.5, 0);
        group.add(post);
      }
    } else {
      // tall_barrier
      const topBoard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.72, 0.26), shared.hazardMat);
      topBoard.position.y = TALL_BARRIER_HEIGHT - 0.42;
      group.add(topBoard);

      const midBoard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.68, 0.26), shared.hazardMat);
      midBoard.position.y = 0.78;
      group.add(midBoard);

      for (const xOff of [-1.05, 1.05]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, TALL_BARRIER_HEIGHT, 0.18), shared.yellowSteelMat);
        post.position.set(xOff, TALL_BARRIER_HEIGHT * 0.5, 0);
        group.add(post);

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), shared.taillightMat);
        beacon.position.set(xOff, TALL_BARRIER_HEIGHT + 0.1, 0);
        group.add(beacon);
      }
    }

    return prepBent(group, { castShadow: true, receiveShadow: true });
  }

  function createCoinMesh() {
    const group = new THREE.Group();
    const outer = new THREE.Mesh(geos.coinOuter, shared.coinGoldMat);
    outer.rotation.x = Math.PI / 2;
    group.add(outer);

    const inner = new THREE.Mesh(geos.coinInner, shared.coinInnerMat);
    inner.rotation.x = Math.PI / 2;
    group.add(inner);

    return prepBent(group, { castShadow: false, receiveShadow: false });
  }

  function createPowerupMesh(kind) {
    const group = new THREE.Group();

    // Glowing floating base aura ring
    const auraColor =
      kind === 'magnet'
        ? 0xff3b7f
        : kind === 'jetpack'
          ? 0x00e5ff
          : kind === 'sneakers'
            ? 0x76ff03
            : 0xffd52e;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.07, 8, 24),
      bentMat(THREE.MeshBasicMaterial, { color: auraColor })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.35;
    group.add(ring);

    if (kind === 'magnet') {
      const redMat = bentMat(THREE.MeshStandardMaterial, { color: 0xe53935, roughness: 0.35 });
      const tipMat = bentMat(THREE.MeshStandardMaterial, { color: 0xeceff1, roughness: 0.25, metalness: 0.7 });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.14, 10, 18, Math.PI), redMat);
      arc.rotation.z = Math.PI;
      arc.position.y = 0.05;
      group.add(arc);
      for (const xOff of [-0.38, 0.38]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10), tipMat);
        leg.position.set(xOff, 0.22, 0);
        group.add(leg);
      }
    } else if (kind === 'jetpack') {
      const tankMat = bentMat(THREE.MeshStandardMaterial, { color: 0xff6d00, roughness: 0.35 });
      const capMat = bentMat(THREE.MeshStandardMaterial, { color: 0x00e5ff, roughness: 0.3 });
      for (const xOff of [-0.22, 0.22]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.68, 12), tankMat);
        tank.position.set(xOff, 0.08, 0);
        group.add(tank);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.2, 12), capMat);
        cap.position.set(xOff, 0.5, 0);
        group.add(cap);
      }
    } else if (kind === 'sneakers') {
      const shoeMat = bentMat(THREE.MeshStandardMaterial, { color: 0x64dd17, roughness: 0.4 });
      const soleMat = bentMat(THREE.MeshStandardMaterial, { color: 0xffffff, roughness: 0.4 });
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.75), shoeMat);
      upper.position.y = 0.1;
      group.add(upper);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.8), soleMat);
      sole.position.y = -0.12;
      group.add(sole);
    } else {
      // multiplier 2x star badge
      const starMat = bentMat(THREE.MeshStandardMaterial, {
        color: 0xffd52e,
        emissive: 0xff8f00,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.5,
      });
      const star1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), starMat);
      star1.scale.set(1, 1, 0.45);
      group.add(star1);
    }

    return prepBent(group, { castShadow: false, receiveShadow: false });
  }

  function createTrackChunk(variant = 0) {
    const group = new THREE.Group();

    // Main sandy gravel track bed
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(13.8, CHUNK_LENGTH), shared.gravelMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    // Side concrete walkways
    for (const side of [-1, 1]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, CHUNK_LENGTH), shared.concreteMat);
      walk.position.set(side * 8.1, 0.12, 0);
      walk.receiveShadow = true;
      group.add(walk);
    }

    // 3 tracks: wooden sleepers + gleaming steel rails
    const tieGeo = new THREE.BoxGeometry(1.9, 0.08, 0.32);
    const railGeo = new THREE.BoxGeometry(0.11, 0.11, CHUNK_LENGTH);
    for (const lane of LANES) {
      const lx = lane * LANE_WIDTH;
      for (let z = -CHUNK_LENGTH * 0.5 + 0.75; z < CHUNK_LENGTH * 0.5; z += 1.5) {
        const tie = new THREE.Mesh(tieGeo, shared.woodMat);
        tie.position.set(lx, 0.04, z);
        tie.receiveShadow = true;
        group.add(tie);
      }
      for (const rOff of [-0.68, 0.68]) {
        const rail = new THREE.Mesh(railGeo, shared.railMat);
        rail.position.set(lx + rOff, 0.11, 0);
        group.add(rail);
      }
    }

    // Left & Right graffiti walls
    const wallGeo = new THREE.BoxGeometry(0.7, 3.7, CHUNK_LENGTH);
    const leftWall = new THREE.Mesh(wallGeo, shared.wallMats[variant % shared.wallMats.length]);
    leftWall.position.set(-6.9, 1.85, 0);
    group.add(leftWall);

    const rightWall = new THREE.Mesh(wallGeo, shared.wallMats[(variant + 2) % shared.wallMats.length]);
    rightWall.position.set(6.9, 1.85, 0);
    group.add(rightWall);

    // Overhead steel signal gantry arch on every other chunk
    if (variant % 2 === 0) {
      for (const xOff of [-6.3, 6.3]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.8, 0.32), shared.steelMat);
        pillar.position.set(xOff, 3.4, 0);
        group.add(pillar);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.42, 0.42), shared.steelMat);
      beam.position.set(0, 6.75, 0);
      group.add(beam);

      // Signal light boxes on gantry
      for (const lx of [-3.0, 0, 3.0]) {
        const sig = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.25), shared.darkSteelMat);
        sig.position.set(lx, 6.45, 0.22);
        group.add(sig);
        const lamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 8),
          bentMat(THREE.MeshBasicMaterial, { color: variant % 4 === 0 ? 0x00e676 : 0xffca28 })
        );
        lamp.position.set(lx, 6.45, 0.36);
        group.add(lamp);
      }
    }

    // Occasional station awning + cartoon trees + colorful city skyline behind walls
    if (variant % 3 === 1) {
      for (const side of [-1, 1]) {
        for (let s = 0; s < 4; s++) {
          const aw = new THREE.Mesh(
            new THREE.BoxGeometry(2.4, 0.16, 2.5),
            s % 2 === 0 ? shared.awningRedMat : shared.awningWhiteMat
          );
          aw.position.set(side * 5.6, 3.85, -3.75 + s * 2.5);
          aw.rotation.z = side * 0.22;
          group.add(aw);
        }
      }
    }

    // Cartoon trees & colorful buildings along both flanks
    for (const side of [-1, 1]) {
      const bIdx = (variant * 2 + (side > 0 ? 1 : 0)) % shared.buildingMats.length;
      const bH = 12 + ((variant * 5 + (side > 0 ? 3 : 0)) % 9);
      const bW = 7.5;
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(bW, bH, CHUNK_LENGTH * 0.84),
        shared.buildingMats[bIdx]
      );
      building.position.set(side * 14.5, bH * 0.5, 0);
      group.add(building);

      // Stylized round cartoon tree near walkway
      const treeZ = side > 0 ? -7.0 : 7.0;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 8), shared.trunkMat);
      trunk.position.set(side * 8.4, 1.3, treeZ);
      group.add(trunk);

      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), shared.foliageMat);
      crown.position.set(side * 8.4, 3.1, treeZ);
      group.add(crown);
    }

    return prepBent(group, { castShadow: false, receiveShadow: true });
  }

  return {
    createTrainMesh,
    createBarrierMesh,
    createCoinMesh,
    createPowerupMesh,
    createTrackChunk,
  };
}

export function createRunnerModel() {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Materials (not world-bent because runner sits at z=0 foreground)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c197, roughness: 0.58 });
  const hoodieWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, roughness: 0.62 });
  const hoodieShadeMat = new THREE.MeshStandardMaterial({ color: 0xdce3ec, roughness: 0.68 });
  const vestDenimMat = new THREE.MeshStandardMaterial({ color: 0x2f6fb3, roughness: 0.68 });
  const vestDarkDenimMat = new THREE.MeshStandardMaterial({ color: 0x21528a, roughness: 0.72 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x255899, roughness: 0.72 });
  const jeansCuffMat = new THREE.MeshStandardMaterial({ color: 0x5c8ec9, roughness: 0.7 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x2c221e, roughness: 0.7 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.3, metalness: 0.65 });
  const shoeRedMat = new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.42 });
  const shoeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const shoeSoleDarkMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.8 });
  const sneakerPowerMat = new THREE.MeshStandardMaterial({
    color: 0x76ff03,
    emissive: 0x33691e,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const capRedMat = new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.48 });
  const capWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x4e3222, roughness: 0.75 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeIrisMat = new THREE.MeshBasicMaterial({ color: 0x1e60b8 });
  const eyePupilMat = new THREE.MeshBasicMaterial({ color: 0x11151c });

  // Pelvis / Hips (blue jeans)
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), jeansMat);
  hips.scale.set(1.06, 0.72, 0.82);
  hips.position.y = 0.88;
  bodyRoot.add(hips);

  // Back pockets on +Z
  for (const xOff of [-0.1, 0.1]) {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.03), vestDarkDenimMat);
    pocket.position.set(xOff, 0.86, 0.18);
    bodyRoot.add(pocket);
  }

  // Torso (White Hoodie + Blue Denim Vest + Draped Back Hood)
  const torso = new THREE.Group();
  torso.position.y = 0.94;
  bodyRoot.add(torso);

  // Rounded white hoodie core
  const hoodieBody = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.54, 18), hoodieWhiteMat);
  hoodieBody.scale.set(1.08, 1, 0.78);
  hoodieBody.position.y = 0.27;
  torso.add(hoodieBody);

  // Rounded shoulders
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hoodieWhiteMat);
  shoulders.scale.set(1.16, 0.52, 0.78);
  shoulders.position.y = 0.49;
  torso.add(shoulders);

  // Blue sleeveless denim vest layered over white hoodie
  const vestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.45, 18), vestDenimMat);
  vestCore.scale.set(1.05, 1, 0.82);
  vestCore.position.y = 0.26;
  torso.add(vestCore);

  // Vest collar & lapels
  const vestCollar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.042, 8, 16), vestDarkDenimMat);
  vestCollar.rotation.x = Math.PI / 2 - 0.15;
  vestCollar.position.set(0, 0.49, 0.01);
  torso.add(vestCollar);

  // Front vest opening showing white hoodie strip + drawstrings (-Z)
  const hoodieFrontStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.04), hoodieWhiteMat);
  hoodieFrontStrip.position.set(0, 0.26, -0.175);
  torso.add(hoodieFrontStrip);

  for (const xOff of [-0.025, 0.025]) {
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 6), hoodieShadeMat);
    string.position.set(xOff, 0.36, -0.195);
    torso.add(string);
  }

  // Vest chest pockets + brass buttons (-Z) & back yoke seam (+Z)
  for (const xOff of [-0.11, 0.11]) {
    const chestPocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.03), vestDarkDenimMat);
    chestPocket.position.set(xOff, 0.34, -0.175);
    torso.add(chestPocket);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 8), brassMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(xOff, 0.37, -0.192);
    torso.add(btn);
  }
  const backYoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.03), vestDarkDenimMat);
  backYoke.position.set(0, 0.36, 0.178);
  torso.add(backYoke);

  // Signature draped white hood resting on upper back (+Z)
  const backHoodBase = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), hoodieWhiteMat);
  backHoodBase.scale.set(1.25, 0.72, 0.95);
  backHoodBase.position.set(0, 0.47, 0.16);
  backHoodBase.rotation.x = -0.35;
  torso.add(backHoodBase);

  const hoodFold = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 10, 16, Math.PI * 1.35), hoodieShadeMat);
  hoodFold.position.set(0, 0.51, 0.14);
  hoodFold.rotation.set(Math.PI * 0.42, 0, -Math.PI * 0.18);
  torso.add(hoodFold);

  // Waist belt & silver buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.06, 16), beltMat);
  belt.scale.set(1.06, 1, 0.84);
  belt.position.y = 0.03;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.03), hoodieShadeMat);
  buckle.position.set(0, 0.03, -0.185);
  torso.add(buckle);

  // Neck & Head + Forward Red/White Baseball Cap + Spiky Brown Hair
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 12), skinMat);
  neck.position.y = 0.55;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.6;
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), skinMat);
  skull.scale.set(0.96, 1.06, 0.96);
  skull.position.y = 0.2;
  head.add(skull);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
    ear.scale.set(0.55, 1, 0.8);
    ear.position.set(side * 0.21, 0.19, 0.01);
    head.add(ear);
  }

  // Cheerful cartoon face (-Z)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), skinMat);
  nose.position.set(0, 0.175, -0.215);
  head.add(nose);

  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.012, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x8d3b2e })
  );
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 0.115, -0.195);
  head.add(mouth);

  for (const side of [-1, 1]) {
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), eyeWhiteMat);
    eyeWhite.scale.set(0.9, 1.15, 0.45);
    eyeWhite.position.set(side * 0.076, 0.225, -0.188);
    head.add(eyeWhite);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeIrisMat);
    iris.scale.set(0.95, 1.1, 0.5);
    iris.position.set(side * 0.074, 0.224, -0.203);
    head.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyePupilMat);
    pupil.scale.set(1, 1, 0.5);
    pupil.position.set(side * 0.074, 0.224, -0.21);
    head.add(pupil);

    const spec = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), eyeWhiteMat);
    spec.position.set(side * 0.083, 0.236, -0.214);
    head.add(spec);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), hairMat);
    brow.position.set(side * 0.078, 0.285, -0.195);
    brow.rotation.z = side * -0.12;
    head.add(brow);
  }

  // Spiky brown hair tufts peeking under cap (front bangs, sides, and back nape)
  const spikeGeo = new THREE.ConeGeometry(0.048, 0.13, 8);
  const hairPlacements = [
    [-0.08, 0.31, -0.19, -0.55, 0.25],
    [0.0, 0.32, -0.2, -0.65, 0.0],
    [0.08, 0.31, -0.19, -0.55, -0.25],
    [-0.18, 0.27, -0.05, -0.2, 0.75],
    [0.18, 0.27, -0.05, -0.2, -0.75],
    [-0.1, 0.21, 0.19, 0.9, 0.25],
    [0.0, 0.2, 0.2, 0.95, 0.0],
    [0.1, 0.21, 0.19, 0.9, -0.25],
  ];
  for (const [hx, hy, hz, rx, rz] of hairPlacements) {
    const spike = new THREE.Mesh(spikeGeo, hairMat);
    spike.position.set(hx, hy, hz);
    spike.rotation.set(rx, 0, rz);
    head.add(spike);
  }

  // Iconic Red & White Baseball Cap (worn forward!)
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.27, 0.01);
  capGroup.rotation.x = 0.08;
  head.add(capGroup);

  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capRedMat
  );
  capDome.scale.set(1.0, 0.92, 1.04);
  capGroup.add(capDome);

  // White front crown panel (-Z)
  const capFrontPanel = new THREE.Mesh(
    new THREE.SphereGeometry(0.238, 16, 12, Math.PI * 1.25, Math.PI * 0.5, 0.15, Math.PI * 0.42),
    capWhiteMat
  );
  capFrontPanel.scale.set(1.0, 0.92, 1.05);
  capGroup.add(capFrontPanel);

  // Small gold emblem star on front white panel
  const capEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), brassMat);
  capEmblem.scale.set(1, 1, 0.4);
  capEmblem.position.set(0, 0.11, -0.228);
  capGroup.add(capEmblem);

  // Top cap button
  const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), capWhiteMat);
  capBtn.position.y = 0.215;
  capGroup.add(capBtn);

  // Forward curved visor (-Z)
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.028, 18, 1, false, Math.PI * 0.65, Math.PI * 0.7), capRedMat);
  visor.scale.set(1.0, 1, 1.25);
  visor.position.set(0, 0.025, -0.14);
  visor.rotation.x = 0.12;
  capGroup.add(visor);

  // Snapback strap on back (+Z)
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 6, 12, Math.PI * 0.6), capWhiteMat);
  strap.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.2);
  strap.position.set(0, 0.02, 0.11);
  capGroup.add(strap);

  // 2-Joint Articulated Arms (Shoulder -> Elbow -> Hand)
  let sprayCan = null;
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.28, 0.47, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), hoodieWhiteMat);
    shoulder.add(shoulderCap);

    const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.17, 6, 12), hoodieWhiteMat);
    upperSleeve.position.y = -0.13;
    shoulder.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const forearmSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.12, 6, 12), hoodieWhiteMat);
    forearmSleeve.position.y = -0.09;
    elbow.add(forearmSleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 6, 12), hoodieShadeMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.16;
    elbow.add(cuff);

    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.07, 10), skinMat);
    wrist.position.y = -0.19;
    elbow.add(wrist);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), skinMat);
    hand.scale.set(0.95, 1.1, 0.85);
    hand.position.y = -0.24;
    elbow.add(hand);

    if (side === 1) {
      sprayCan = new THREE.Group();
      sprayCan.position.set(-0.02, -0.25, -0.06);
      sprayCan.rotation.x = Math.PI * 0.42;
      const canBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0x00e5ff, roughness: 0.3, metalness: 0.4 })
      );
      sprayCan.add(canBody);
      const canTop = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.042, 0.04, 12), capWhiteMat);
      canTop.position.y = 0.095;
      sprayCan.add(canTop);
      const canNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8), capRedMat);
      canNozzle.position.y = 0.12;
      sprayCan.add(canNozzle);
      elbow.add(sprayCan);
    }

    return { shoulder, elbow };
  }

  const leftArmObj = makeArm(-1);
  const rightArmObj = makeArm(1);
  torso.add(leftArmObj.shoulder, rightArmObj.shoulder);

  // 2-Joint Articulated Legs (Hip -> Knee -> Oversized Skate Sneaker)
  const shoeMeshes = [];
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 12), jeansMat);
    thigh.position.y = -0.18;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.35;
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.21, 6, 12), jeansMat);
    calf.position.y = -0.17;
    knee.add(calf);

    // Rolled denim cuff above ankle
    const jeanCuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.024, 8, 14), jeansCuffMat);
    jeanCuff.rotation.x = Math.PI / 2;
    jeanCuff.position.y = -0.29;
    knee.add(jeanCuff);

    // Oversized chunky red & white skate sneaker
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.38, -0.055);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.17, 8, 12), shoeRedMat);
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(1.06, 1.0, 0.92);
    upper.position.set(0, 0.03, -0.02);
    shoeGroup.add(upper);

    // Thick white midsole
    const midsole = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.19, 8, 12), shoeWhiteMat);
    midsole.rotation.x = Math.PI / 2;
    midsole.scale.set(1.1, 1.0, 0.45);
    midsole.position.set(0, -0.045, -0.02);
    shoeGroup.add(midsole);

    // Dark rubber outsole
    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.36), shoeSoleDarkMat);
    outsole.position.set(0, -0.09, -0.02);
    shoeGroup.add(outsole);

    // White toe cap (-Z)
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), shoeWhiteMat);
    toeCap.scale.set(1.04, 0.72, 0.9);
    toeCap.position.set(0, -0.005, -0.14);
    shoeGroup.add(toeCap);

    // White tongue & laces
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.08), shoeWhiteMat);
    tongue.position.set(0, 0.095, 0.02);
    tongue.rotation.x = -0.35;
    shoeGroup.add(tongue);

    for (const lz of [-0.03, -0.075]) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.025), shoeWhiteMat);
      lace.position.set(0, 0.11, lz);
      shoeGroup.add(lace);
    }

    shoeMeshes.push({ group: shoeGroup, upper });
    knee.add(shoeGroup);

    return { hip, knee };
  }

  const leftLegObj = makeLeg(-1);
  const rightLegObj = makeLeg(1);
  bodyRoot.add(leftLegObj.hip, rightLegObj.hip);

  // Attached Jetpack (twin paint canisters)
  const jetpackGroup = new THREE.Group();
  jetpackGroup.position.set(0, 0.28, 0.25);
  jetpackGroup.visible = false;
  const jetTankMat = new THREE.MeshStandardMaterial({ color: 0xff6d00, roughness: 0.35 });
  const jetNozzleMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
  for (const xOff of [-0.13, 0.13]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.46, 12), jetTankMat);
    tank.position.x = xOff;
    jetpackGroup.add(tank);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), capWhiteMat);
    cap.position.set(xOff, 0.23, 0);
    jetpackGroup.add(cap);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 10), jetNozzleMat);
    flame.rotation.x = Math.PI;
    flame.position.set(xOff, -0.38, 0);
    jetpackGroup.add(flame);
  }
  torso.add(jetpackGroup);

  // Attached Sculpted Neon Hoverboard
  const hoverboardGroup = new THREE.Group();
  hoverboardGroup.position.set(0, 0.09, 0);
  hoverboardGroup.visible = false;
  const boardDeckMat = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x0091ea,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const boardDeck = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 1.15, 8, 14),
    boardDeckMat
  );
  boardDeck.rotation.x = Math.PI / 2;
  boardDeck.scale.set(1.05, 1.0, 0.18);
  hoverboardGroup.add(boardDeck);
  const boardStripeMat = new THREE.MeshBasicMaterial({ color: 0xff3b7f });
  const boardStripe = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 1.05, 6, 10),
    boardStripeMat
  );
  boardStripe.rotation.x = Math.PI / 2;
  boardStripe.scale.set(1.0, 1.0, 0.22);
  boardStripe.position.y = 0.015;
  hoverboardGroup.add(boardStripe);
  root.add(hoverboardGroup);

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = false;
    }
  });

  return {
    root,
    bodyRoot,
    torso,
    head,
    leftArm: leftArmObj.shoulder,
    leftElbow: leftArmObj.elbow,
    rightArm: rightArmObj.shoulder,
    rightElbow: rightArmObj.elbow,
    leftLeg: leftLegObj.hip,
    leftKnee: leftLegObj.knee,
    rightLeg: rightLegObj.hip,
    rightKnee: rightLegObj.knee,
    sprayCan,
    shoeMeshes,
    shoeRedMat,
    sneakerPowerMat,
    jetpackGroup,
    hoverboardGroup,
    cosmeticMats: {
      capRedMat,
      capWhiteMat,
      hoodieWhiteMat,
      hoodieShadeMat,
      vestDenimMat,
      vestDarkDenimMat,
      jeansMat,
      jeansCuffMat,
      shoeRedMat,
      boardDeckMat,
      boardStripeMat,
    },
  };
}

export function applyRunnerCosmetics(model, skin, board) {
  const mats = model?.cosmeticMats;
  if (!mats) return;

  if (skin?.colors) {
    const c = skin.colors;
    mats.capRedMat.color.set(c.capMain);
    mats.capWhiteMat.color.set(c.capPanel);
    mats.hoodieWhiteMat.color.set(c.hoodie);
    mats.hoodieShadeMat.color.set(c.hoodieShade);
    mats.vestDenimMat.color.set(c.vest);
    mats.vestDarkDenimMat.color.set(c.vestDark);
    mats.jeansMat.color.set(c.jeans);
    mats.jeansCuffMat.color.set(c.jeansCuff);
    mats.shoeRedMat.color.set(c.shoes);

    const metal = skin.metallic ? 0.55 : 0.0;
    const rough = skin.metallic ? 0.35 : 0.65;
    mats.vestDenimMat.metalness = metal;
    mats.vestDenimMat.roughness = rough;
    mats.capRedMat.metalness = metal * 0.8;
    mats.shoeRedMat.metalness = metal * 0.7;
  }

  if (board?.colors) {
    mats.boardDeckMat.color.set(board.colors.deck);
    mats.boardDeckMat.emissive.set(board.colors.deck);
    mats.boardDeckMat.emissiveIntensity = 0.38;
    mats.boardStripeMat.color.set(board.colors.stripe);
  }
}

export function animateRunner(model, sim, time) {
  const {
    bodyRoot,
    torso,
    head,
    leftArm,
    leftElbow,
    rightArm,
    rightElbow,
    leftLeg,
    leftKnee,
    rightLeg,
    rightKnee,
    sprayCan,
    shoeMeshes,
    shoeRedMat,
    sneakerPowerMat,
    jetpackGroup,
    hoverboardGroup,
  } = model;

  const hasSneakers = sim.powerups.sneakers > 0;
  const hasJetpack = sim.powerups.jetpack > 0;
  const hasBoard = sim.powerups.hoverboard > 0 && !hasJetpack;

  jetpackGroup.visible = hasJetpack;
  hoverboardGroup.visible = hasBoard;
  if (sprayCan) {
    sprayCan.visible = sim.status === 'menu';
  }

  for (const s of shoeMeshes) {
    s.upper.material = hasSneakers ? sneakerPowerMat : shoeRedMat;
    const sc = hasSneakers ? 1.32 : 1.0;
    s.group.scale.set(sc, sc, sc);
  }

  // Graceful blink during invulnerability grace period
  if (sim.player.graceTimer > 0 && sim.status === 'playing') {
    bodyRoot.visible = Math.floor(time * 16) % 2 === 0;
  } else {
    bodyRoot.visible = true;
  }

  // Reset joint transforms
  bodyRoot.position.set(0, 0, 0);
  bodyRoot.rotation.set(0, 0, 0);
  torso.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  leftArm.rotation.set(0, 0, 0);
  leftElbow.rotation.set(0, 0, 0);
  rightArm.rotation.set(0, 0, 0);
  rightElbow.rotation.set(0, 0, 0);
  leftLeg.rotation.set(0, 0, 0);
  leftKnee.rotation.set(0, 0, 0);
  rightLeg.rotation.set(0, 0, 0);
  rightKnee.rotation.set(0, 0, 0);

  if (sim.status === 'menu') {
    // Facing the parked subway car on the left (-X), painting graffiti smoothly
    bodyRoot.rotation.y = Math.PI * 0.42;
    bodyRoot.position.y = Math.sin(time * 2.8) * 0.025;
    torso.rotation.x = 0.08;
    torso.rotation.y = Math.sin(time * 2.2) * 0.08;
    head.rotation.y = -0.18 + Math.sin(time * 1.9) * 0.06;
    leftLeg.rotation.set(0.12, 0, -0.05);
    leftKnee.rotation.x = -0.18;
    rightLeg.rotation.set(-0.14, 0, 0.05);
    rightKnee.rotation.x = -0.12;
    leftArm.rotation.set(-0.15, 0, 0.14);
    leftElbow.rotation.x = 0.45;
    rightArm.rotation.set(1.25 + Math.sin(time * 5.2) * 0.25, 0, -0.22 + Math.cos(time * 4.3) * 0.22);
    rightElbow.rotation.x = 0.55 + Math.sin(time * 6.5) * 0.18;
    return;
  }

  const targetX = sim.player.lane * LANE_WIDTH;
  const bankTilt = THREE.MathUtils.clamp((targetX - sim.player.x) * -0.11, -0.32, 0.32);

  if (hasJetpack) {
    bodyRoot.position.y = Math.sin(time * 5) * 0.12;
    bodyRoot.rotation.x = -0.46;
    bodyRoot.rotation.z = bankTilt;
    leftArm.rotation.set(0.75, 0, 0.32);
    rightArm.rotation.set(0.75, 0, -0.32);
    leftElbow.rotation.x = 0.4;
    rightElbow.rotation.x = 0.4;
    leftLeg.rotation.x = -0.22;
    leftKnee.rotation.x = -0.55;
    rightLeg.rotation.x = -0.45;
    rightKnee.rotation.x = -0.65;
    return;
  }

  if (sim.player.isRolling) {
    const rollProgress = 1 - sim.player.rollTimer / ROLL_DURATION;
    bodyRoot.position.y = 0.48;
    bodyRoot.rotation.x = -rollProgress * Math.PI * 2;
    torso.rotation.x = 0.55;
    leftLeg.rotation.x = 1.15;
    leftKnee.rotation.x = -1.65;
    rightLeg.rotation.x = 1.15;
    rightKnee.rotation.x = -1.65;
    leftArm.rotation.x = 1.1;
    leftElbow.rotation.x = 1.25;
    rightArm.rotation.x = 1.1;
    rightElbow.rotation.x = 1.25;
    return;
  }

  if (hasBoard) {
    bodyRoot.position.y = 0.16 + Math.sin(time * 8) * 0.04;
    bodyRoot.rotation.y = 0.65;
    bodyRoot.rotation.z = bankTilt;
    hoverboardGroup.rotation.z = bankTilt * 0.8;
    hoverboardGroup.position.y = 0.1 + Math.sin(time * 8) * 0.04;
    torso.rotation.x = 0.12;
    head.rotation.y = -0.55;
    leftLeg.rotation.set(0.28, 0, -0.12);
    leftKnee.rotation.x = -0.42;
    rightLeg.rotation.set(-0.24, 0, 0.12);
    rightKnee.rotation.x = -0.38;
    leftArm.rotation.set(0.15, 0, 0.72);
    leftElbow.rotation.x = 0.35;
    rightArm.rotation.set(-0.15, 0, -0.72);
    rightElbow.rotation.x = 0.35;
    return;
  }

  if (!sim.player.grounded) {
    // Dynamic Subway Surfers airborne jump pose
    bodyRoot.rotation.z = bankTilt;
    torso.rotation.x = 0.18;
    leftLeg.rotation.x = 0.85;
    leftKnee.rotation.x = -1.25;
    rightLeg.rotation.x = -0.55;
    rightKnee.rotation.x = -0.75;
    leftArm.rotation.set(1.2, 0, 0.35);
    leftElbow.rotation.x = 0.7;
    rightArm.rotation.set(-0.6, 0, -0.35);
    rightElbow.rotation.x = 0.9;
    return;
  }

  // Energetic 2-joint running cycle
  const c = sim.player.runCycle;
  const swing = Math.sin(c);
  bodyRoot.position.y = Math.abs(Math.cos(c)) * 0.1;
  bodyRoot.rotation.z = bankTilt;
  torso.rotation.x = 0.2;
  torso.rotation.y = -swing * 0.14;
  head.rotation.x = -0.12;
  head.rotation.y = swing * 0.08;

  // Hip swings: positive rotation.x = forward (-Z), negative = backward (+Z)
  leftLeg.rotation.x = swing * 0.88;
  rightLeg.rotation.x = -swing * 0.88;

  // Knees only bend backward (negative rotation.x), deepest during push-off / recovery
  leftKnee.rotation.x = -0.25 - Math.max(0, -swing) * 1.05 - Math.max(0, swing) * 0.25;
  rightKnee.rotation.x = -0.25 - Math.max(0, swing) * 1.05 - Math.max(0, -swing) * 0.25;

  // Arms pump opposite to legs with bent elbows
  leftArm.rotation.set(-swing * 0.85, 0, 0.16);
  rightArm.rotation.set(swing * 0.85, 0, -0.16);
  leftElbow.rotation.x = 1.2 + Math.max(0, -swing) * 0.35;
  rightElbow.rotation.x = 1.2 + Math.max(0, swing) * 0.35;

  if (sim.player.stumbleTimer > 0) {
    torso.rotation.z = Math.sin(time * 32) * 0.26;
    leftArm.rotation.z = 0.65;
    rightArm.rotation.z = -0.65;
  }
}

export function createGuardAndDogModel() {
  const root = new THREE.Group();

  // Smooth cartoon Subway Inspector Guard
  const guard = new THREE.Group();
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x1b3c73, roughness: 0.6 });
  const darkNavyMat = new THREE.MeshStandardMaterial({ color: 0x12264a, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4bfa0, roughness: 0.6 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd52e, roughness: 0.28, metalness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.65 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.25, metalness: 0.3 });
  const stashMat = new THREE.MeshStandardMaterial({ color: 0x4e3022, roughness: 0.78 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, roughness: 0.3, metalness: 0.75 });

  // Plump rounded belly & uniform jacket
  const gTorsoGroup = new THREE.Group();
  gTorsoGroup.position.y = 0.88;
  guard.add(gTorsoGroup);

  const gBelly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), navyMat);
  gBelly.scale.set(1.06, 1.18, 0.92);
  gBelly.position.y = 0.36;
  gTorsoGroup.add(gBelly);

  const gBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.075, 18), bootMat);
  gBelt.scale.set(1.04, 1, 0.9);
  gBelt.position.y = 0.14;
  gTorsoGroup.add(gBelt);

  const gBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.04), goldMat);
  gBuckle.position.set(0, 0.14, -0.33);
  gTorsoGroup.add(gBuckle);

  const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
  badge.scale.set(1, 1, 0.35);
  badge.position.set(-0.16, 0.48, -0.3);
  gTorsoGroup.add(badge);

  // Rounded Inspector Head + Handlebar Mustache + Officer Cap
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), skinMat);
  gHead.scale.set(1.0, 1.05, 0.98);
  gHead.position.y = 0.94;
  gTorsoGroup.add(gHead);

  const gNose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
  gNose.position.set(0, 0.92, -0.24);
  gTorsoGroup.add(gNose);

  for (const side of [-1, 1]) {
    const stash = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.08, 4, 8), stashMat);
    stash.rotation.z = side * 1.15;
    stash.position.set(side * 0.065, 0.87, -0.22);
    gTorsoGroup.add(stash);
  }

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.23, 0.14, 18), navyMat);
  hatCrown.position.y = 1.16;
  gTorsoGroup.add(hatCrown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.045, 18), goldMat);
  hatBand.position.y = 1.09;
  gTorsoGroup.add(hatBand);

  const hatVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 16, 1, false, Math.PI * 0.68, Math.PI * 0.64), visorMat);
  hatVisor.position.set(0, 1.06, -0.14);
  hatVisor.rotation.x = 0.15;
  gTorsoGroup.add(hatVisor);

  function makeGuardLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.17, 0.86, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.22, 6, 12), darkNavyMat);
    thigh.position.y = -0.18;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.36;
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.2, 6, 12), darkNavyMat);
    calf.position.y = -0.16;
    knee.add(calf);

    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.14, 6, 10), bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.37, -0.05);
    knee.add(boot);

    return { hip, knee };
  }

  const gLeftLegObj = makeGuardLeg(-1);
  const gRightLegObj = makeGuardLeg(1);
  guard.add(gLeftLegObj.hip, gRightLegObj.hip);

  function makeGuardArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.36, 0.56, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 10), navyMat);
    upper.position.y = -0.14;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.15, 6, 10), navyMat);
    fore.position.y = -0.11;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), skinMat);
    hand.position.y = -0.24;
    elbow.add(hand);

    if (side === 1) {
      const flashlight = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.22, 10), metalMat);
      flashlight.rotation.x = Math.PI / 2;
      flashlight.position.set(0, -0.25, -0.1);
      elbow.add(flashlight);
    }

    return { shoulder, elbow };
  }

  const gLeftArmObj = makeGuardArm(-1);
  const gRightArmObj = makeGuardArm(1);
  gTorsoGroup.add(gLeftArmObj.shoulder, gRightArmObj.shoulder);
  root.add(guard);

  // Smooth cartoon Guard Dog alongside Inspector
  const dog = new THREE.Group();
  dog.position.set(0.8, 0, -0.35);
  const furMat = new THREE.MeshStandardMaterial({ color: 0xb67b42, roughness: 0.72 });
  const earFurMat = new THREE.MeshStandardMaterial({ color: 0x6d4222, roughness: 0.75 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.45 });

  const dBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 8, 12), furMat);
  dBody.rotation.x = Math.PI / 2;
  dBody.position.y = 0.42;
  dog.add(dBody);

  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), furMat);
  dHead.position.set(0, 0.58, -0.28);
  dog.add(dHead);

  const dSnout = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.08, 6, 10), furMat);
  dSnout.rotation.x = Math.PI / 2;
  dSnout.position.set(0, 0.54, -0.41);
  dog.add(dSnout);

  const dNose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), bootMat);
  dNose.position.set(0, 0.56, -0.49);
  dog.add(dNose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.1, 4, 8), earFurMat);
    ear.position.set(side * 0.13, 0.58, -0.26);
    ear.rotation.z = side * 0.35;
    dog.add(ear);
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), collarMat);
  collar.rotation.x = Math.PI / 2 - 0.35;
  collar.position.set(0, 0.5, -0.18);
  dog.add(collar);

  const dTag = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), goldMat);
  dTag.position.set(0, 0.42, -0.3);
  dog.add(dTag);

  const dTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 4, 8), furMat);
  dTail.position.set(0, 0.52, 0.28);
  dTail.rotation.x = -0.7;
  dog.add(dTail);

  const dLegs = [];
  for (const [lx, lz] of [
    [-0.1, -0.16],
    [0.1, -0.16],
    [-0.1, 0.16],
    [0.1, 0.16],
  ]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 6, 8), furMat);
    leg.position.set(lx, 0.16, lz);
    dog.add(leg);
    dLegs.push(leg);
  }
  root.add(dog);

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = false;
    }
  });

  return {
    root,
    guard,
    gTorsoGroup,
    dog,
    dTail,
    gLeftLeg: gLeftLegObj.hip,
    gLeftKnee: gLeftLegObj.knee,
    gRightLeg: gRightLegObj.hip,
    gRightKnee: gRightLegObj.knee,
    gLeftArm: gLeftArmObj.shoulder,
    gLeftElbow: gLeftArmObj.elbow,
    gRightArm: gRightArmObj.shoulder,
    gRightElbow: gRightArmObj.elbow,
    dLegs,
  };
}

export function animateGuard(model, sim, time) {
  const {
    guard,
    gTorsoGroup,
    gLeftLeg,
    gLeftKnee,
    gRightLeg,
    gRightKnee,
    gLeftArm,
    gLeftElbow,
    gRightArm,
    gRightElbow,
    dog,
    dTail,
    dLegs,
  } = model;

  if (sim.status === 'menu') {
    guard.position.y = 0;
    gTorsoGroup.rotation.x = 0.05;
    gLeftLeg.rotation.x = 0.05;
    gRightLeg.rotation.x = -0.05;
    gLeftKnee.rotation.x = -0.08;
    gRightKnee.rotation.x = -0.08;
    gLeftArm.rotation.set(0.15, 0, 0.2);
    gRightArm.rotation.set(0.65, 0, -0.15);
    gLeftElbow.rotation.x = 0.4;
    gRightElbow.rotation.x = 0.85;
    dog.position.y = 0;
    dTail.rotation.z = Math.sin(time * 8) * 0.35;
    for (let i = 0; i < dLegs.length; i++) dLegs[i].rotation.x = 0;
    return;
  }

  const c = sim.player.runCycle * 1.05;
  const swing = Math.sin(c);

  guard.position.y = Math.abs(Math.cos(c)) * 0.08;
  gTorsoGroup.rotation.x = 0.16;
  gTorsoGroup.rotation.z = Math.cos(c) * 0.06;

  gLeftLeg.rotation.x = swing * 0.72;
  gRightLeg.rotation.x = -swing * 0.72;
  gLeftKnee.rotation.x = -0.2 - Math.max(0, -swing) * 0.7;
  gRightKnee.rotation.x = -0.2 - Math.max(0, swing) * 0.7;

  gLeftArm.rotation.set(-swing * 0.72, 0, 0.2);
  gRightArm.rotation.set(swing * 0.72 + 0.35, 0, -0.2);
  gLeftElbow.rotation.x = 0.95;
  gRightElbow.rotation.x = 1.05;

  dog.position.y = Math.abs(Math.sin(time * 12)) * 0.14;
  dTail.rotation.z = Math.sin(time * 16) * 0.45;
  for (let i = 0; i < dLegs.length; i++) {
    dLegs[i].rotation.x = (i < 2 ? 1 : -1) * Math.sin(time * 14) * 0.65;
  }
}

export class ParticlePool {
  constructor(scene, count = 80) {
    this.particles = [];
    const geo = new THREE.SphereGeometry(0.14, 6, 6);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd52e, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.particles.push({ mesh, life: 0, maxLife: 0.4, vx: 0, vy: 0, vz: 0 });
    }
    this.cursor = 0;
  }

  burst(x, y, z, color = 0xffd52e, count = 6, speed = 4.0) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.particles.length;
      p.mesh.visible = true;
      p.mesh.material.color.setHex(color);
      p.mesh.material.opacity = 1;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      p.vx = Math.cos(a) * speed * (0.4 + Math.random() * 0.6);
      p.vy = (0.5 + Math.random() * 0.9) * speed;
      p.vz = Math.sin(a) * speed * 0.4;
      p.life = 0.42;
      p.maxLife = 0.42;
    }
  }

  update(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 12 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const t = p.life / p.maxLife;
      p.mesh.material.opacity = t;
      p.mesh.scale.setScalar(0.4 + t * 0.8);
    }
  }
}
