import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * KartunStudio 3D Skeletal-Rigged Character Engine (Three.js WebGL)
 * - True articulated 3D bone hierarchy (pelvis, torso, neck, head, ears, eyelids, jaw, arms, legs, multi-bone tail)
 * - Soft 3D Pixar-style lighting, shadows, cinema camera tracking active speaker
 * - Supports custom rigged .glb models with AnimationMixer
 * - Captures directly to MP4/WebM via MediaRecorder (100% Free, Zero Server)
 */

const PALETTES = {
  mochi: { fur: 0xF5C26B, belly: 0xFFF3D6, shirt: 0x10B981, accent: 0xFBBF24, innerEar: 0xFDA4AF, type: 'cat' },
  kiki:  { fur: 0xFFF5F7, belly: 0xFFFFFF, shirt: 0x38BDF8, accent: 0xFB7185, innerEar: 0xFDA4AF, type: 'bunny' },
  bobo:  { fur: 0xA16207, belly: 0xFDE68A, shirt: 0xDC2626, accent: 0xEF4444, innerEar: 0xFDE68A, type: 'bear' },
  dino:  { fur: 0x22C55E, belly: 0xFEF08A, shirt: 0x16A34A, accent: 0xFACC15, innerEar: 0x86EFAC, type: 'dino' },
  fox:   { fur: 0xEA580C, belly: 0xFFF7ED, shirt: 0x0EA5E9, accent: 0xFDE047, innerEar: 0xFEF3C7, type: 'cat' },
  panda: { fur: 0xF8FAFC, belly: 0xFFFFFF, shirt: 0x1E293B, accent: 0x10B981, innerEar: 0x1E293B, type: 'bear' },
  robot: { fur: 0x7DD3FC, belly: 0xE0F2FE, shirt: 0x0284C7, accent: 0xF43F5E, innerEar: 0x38BDF8, type: 'robot' }
};

function pickPalette(key) {
  const k = String(key || '').toLowerCase();
  if (k.includes('dino')) return PALETTES.dino;
  if (k.includes('kiki')) return PALETTES.kiki;
  if (k.includes('bobo')) return PALETTES.bobo;
  if (k.includes('fox') || k.includes('rubi')) return PALETTES.fox;
  if (k.includes('panda') || k.includes('lulu')) return PALETTES.panda;
  if (k.includes('robot') || k.includes('robo')) return PALETTES.robot;
  return PALETTES.mochi;
}

function mat(color, roughness = 0.55, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

/**
 * Builds an articulated 3D skeletal rig with named joints for natural animation.
 */
function buildArticulatedCharacter(charKey) {
  const p = pickPalette(charKey);
  const root = new THREE.Group();

  const furMat = mat(p.fur, 0.62, 0.02);
  const bellyMat = mat(p.belly, 0.7, 0.0);
  const shirtMat = mat(p.shirt, 0.55, 0.05);
  const accentMat = mat(p.accent, 0.35, 0.25);
  const darkMat = mat(0x111827, 0.15, 0.1);
  const whiteMat = mat(0xFFFFFF, 0.15, 0.05);
  const innerEarMat = mat(p.innerEar, 0.6, 0.0);
  const cheekMat = mat(0xFB7185, 0.65, 0.0);

  // Pelvis (root motion bone)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.72, 0);
  root.add(pelvis);

  // Legs (articulated hip + foot)
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.22, 0.0, 0);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 8, 16), furMat);
    legMesh.position.set(0, -0.24, 0);
    legMesh.castShadow = true;
    hip.add(legMesh);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), furMat);
    foot.scale.set(1.0, 0.65, 1.35);
    foot.position.set(0, -0.45, 0.05);
    foot.castShadow = true;
    hip.add(foot);
    pelvis.add(hip);
    return hip;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Torso (chibi rounded Pixar proportions)
  const torso = new THREE.Group();
  torso.position.set(0, 0.04, 0);
  pelvis.add(torso);

  const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 20), shirtMat);
  bodyMesh.scale.set(0.96, 1.18, 0.88);
  bodyMesh.position.set(0, 0.28, 0);
  bodyMesh.castShadow = true;
  torso.add(bodyMesh);

  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), bellyMat);
  bellyMesh.scale.set(0.92, 1.0, 0.55);
  bellyMesh.position.set(0, 0.24, 0.20);
  torso.add(bellyMesh);

  // Cute hoodie collar + gold bell pendant
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.055, 12, 24), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.56, 0);
  torso.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), mat(0xFACC15, 0.2, 0.65));
  bell.position.set(0, 0.50, 0.25);
  torso.add(bell);

  // Multi-bone wagging tail
  const tail1 = new THREE.Group();
  tail1.position.set(0, 0.14, -0.28);
  const tMesh1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 8, 12), furMat);
  tMesh1.rotation.x = -Math.PI / 3;
  tMesh1.position.set(0, 0.06, -0.14);
  tMesh1.castShadow = true;
  tail1.add(tMesh1);

  const tail2 = new THREE.Group();
  tail2.position.set(0, 0.12, -0.26);
  const tMesh2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.20, 8, 12), furMat);
  tMesh2.rotation.x = -Math.PI / 5;
  tMesh2.position.set(0, 0.12, -0.08);
  tail2.add(tMesh2);
  tail1.add(tail2);
  torso.add(tail1);

  // Articulated Arms (snugly tucked Pixar shoulders)
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 0.44, 0.02);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 8, 14), shirtMat);
    upper.position.set(side * 0.05, -0.10, 0);
    upper.rotation.z = side * 0.22;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.10, -0.21, 0);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 8, 14), furMat);
    lower.position.set(side * 0.03, -0.09, 0.03);
    lower.castShadow = true;
    elbow.add(lower);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), furMat);
    hand.position.set(side * 0.05, -0.19, 0.05);
    hand.castShadow = true;
    elbow.add(hand);

    shoulder.add(elbow);
    torso.add(shoulder);
    return { shoulder, elbow };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Neck + Head bone (snug chibi head attachment)
  const neck = new THREE.Group();
  neck.position.set(0, 0.54, 0);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.34, 0);
  neck.add(head);

  const headGeo = p.type === 'robot'
    ? new THREE.BoxGeometry(0.76, 0.68, 0.66)
    : new THREE.SphereGeometry(0.45, 28, 24);
  const headMesh = new THREE.Mesh(headGeo, furMat);
  if (p.type !== 'robot') headMesh.scale.set(1.06, 0.96, 0.98);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Muzzle & Cheeks
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), bellyMat);
  muzzle.scale.set(1.18, 0.78, 0.75);
  muzzle.position.set(0, -0.10, 0.36);
  head.add(muzzle);

  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), cheekMat);
    cheek.scale.set(1.2, 0.75, 0.45);
    cheek.position.set(s * 0.25, -0.08, 0.36);
    head.add(cheek);
  }

  // Glossy 3D Eyes + Blinking Upper Eyelids
  const eyelids = [];
  const pupils = [];
  for (const s of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(s * 0.16, 0.06, 0.38);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.10, 18, 16), whiteMat);
    sclera.scale.set(1.0, 1.1, 0.6);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), darkMat);
    pupil.position.set(0, 0, 0.045);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat);
    glint.position.set(0.022, 0.024, 0.05);
    pupil.add(glint);
    eyeGroup.add(pupil);
    pupils.push(pupil);

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.108, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), furMat);
    lid.scale.set(1.02, 1.12, 0.68);
    lid.rotation.x = -0.95; // open
    eyeGroup.add(lid);
    eyelids.push(lid);

    head.add(eyeGroup);
  }

  // Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), p.type === 'bear' ? darkMat : cheekMat);
  nose.scale.set(1.2, 0.85, 0.85);
  nose.position.set(0, -0.04, 0.48);
  head.add(nose);

  // Articulated 3D Jaw / Mouth
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.15, 0.41);
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), mat(0x991B1B, 0.4, 0));
  mouthCavity.scale.set(1.1, 0.35, 0.55);
  jaw.add(mouthCavity);
  head.add(jaw);

  // Articulated Ears (type-specific)
  const ears = [];
  for (const s of [-1, 1]) {
    const earPivot = new THREE.Group();
    if (p.type === 'bunny') {
      earPivot.position.set(s * 0.18, 0.38, 0);
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 8, 14), furMat);
      ear.position.set(0, 0.24, 0);
      ear.castShadow = true;
      earPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.30, 8, 10), innerEarMat);
      inner.position.set(0, 0.24, 0.055);
      earPivot.add(inner);
      earPivot.rotation.z = -s * 0.16;
    } else if (p.type === 'bear') {
      earPivot.position.set(s * 0.34, 0.34, 0);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), furMat);
      ear.castShadow = true;
      earPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), innerEarMat);
      inner.position.set(0, 0, 0.08);
      earPivot.add(inner);
    } else if (p.type === 'dino') {
      earPivot.position.set(0, 0.44 - Math.abs(s) * 0.05, -0.08 + s * 0.16);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 12), accentMat);
      earPivot.add(spike);
    } else {
      // Cat / Fox pointed ears
      earPivot.position.set(s * 0.28, 0.34, 0);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 14), furMat);
      ear.position.set(0, 0.14, 0);
      ear.castShadow = true;
      earPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 12), innerEarMat);
      inner.position.set(0, 0.12, 0.055);
      earPivot.add(inner);
      earPivot.rotation.z = -s * 0.26;
    }
    head.add(earPivot);
    ears.push({ pivot: earPivot, baseZ: earPivot.rotation.z, side: s });
  }

  return {
    root,
    bones: { pelvis, torso, neck, head, jaw, mouthCavity, leftArm, rightArm, leftLeg, rightLeg, tail1, tail2, eyelids, pupils, ears }
  };
}

function animateRig(rig, t, isActive, phase, lookTargetX) {
  const b = rig.bones;
  const speed = isActive ? 4.4 : 2.1;
  const p = t * speed + phase;

  // Natural breathing + gentle weight shift + stepped bounce
  const weightShift = Math.sin(t * 2.0 + phase) * (isActive ? 0.08 : 0.03);
  const hop = isActive ? Math.pow(Math.abs(Math.sin(p)), 1.5) * 0.16 : Math.abs(Math.sin(p)) * 0.025;
  b.pelvis.position.y = 0.72 + hop;
  b.pelvis.position.x = weightShift;
  b.pelvis.rotation.z = -weightShift * 0.5;

  // Torso lean & breathing
  b.torso.rotation.x = isActive ? 0.06 + Math.sin(p * 2) * 0.05 : Math.sin(t * 1.8 + phase) * 0.02;
  b.torso.rotation.y = Math.sin(t * 1.6 + phase) * (isActive ? 0.14 : 0.05);

  // Legs natural stepping / anticipation
  b.leftLeg.rotation.x = isActive ? Math.sin(p) * 0.32 : Math.sin(t * 1.5 + phase) * 0.05;
  b.rightLeg.rotation.x = isActive ? -Math.sin(p) * 0.32 : -Math.sin(t * 1.5 + phase) * 0.05;

  // Expressive Arm Gestures (talking hands + elbow bend)
  const gesture = isActive ? Math.sin(t * 6.2 + phase) : Math.sin(t * 1.8 + phase) * 0.18;
  b.leftArm.shoulder.rotation.z = 0.18 + (isActive ? 0.45 + gesture * 0.38 : gesture * 0.15);
  b.leftArm.shoulder.rotation.x = isActive ? -0.55 + Math.cos(t * 5.0 + phase) * 0.28 : 0.08;
  b.leftArm.elbow.rotation.x = isActive ? -0.75 + Math.sin(t * 7.0 + phase) * 0.25 : -0.22;

  b.rightArm.shoulder.rotation.z = -0.18 - (isActive ? 0.42 - gesture * 0.35 : -gesture * 0.15);
  b.rightArm.shoulder.rotation.x = isActive ? -0.50 + Math.sin(t * 5.4 + phase) * 0.28 : 0.08;
  b.rightArm.elbow.rotation.x = isActive ? -0.70 + Math.cos(t * 6.6 + phase) * 0.25 : -0.22;

  // Head turning naturally toward companion & nodding while talking
  b.head.rotation.y = lookTargetX * 0.28 + Math.sin(t * 2.4 + phase) * (isActive ? 0.16 : 0.06);
  b.head.rotation.x = isActive ? Math.sin(t * 6.8 + phase) * 0.10 : Math.sin(t * 1.5 + phase) * 0.03;
  b.head.rotation.z = Math.cos(t * 2.2 + phase) * (isActive ? 0.09 : 0.03);

  // Ear wiggle
  for (const e of b.ears) {
    e.pivot.rotation.z = e.baseZ + Math.sin(t * 5.5 + phase) * (isActive ? 0.12 : 0.03) * e.side;
  }

  // Multi-bone tail wagging
  b.tail1.rotation.y = Math.sin(t * 6.5 + phase) * (isActive ? 0.48 : 0.20);
  b.tail2.rotation.y = Math.sin(t * 6.5 + phase - 0.8) * (isActive ? 0.55 : 0.22);

  // Realistic blinking eyelids
  const blinkCycle = (t * 0.45 + phase * 0.3) % 1;
  const blinkClose = blinkCycle > 0.94 ? Math.sin(((blinkCycle - 0.94) / 0.06) * Math.PI) : 0;
  for (const lid of b.eyelids) {
    lid.rotation.x = -0.95 + blinkClose * 1.15;
  }

  // Eye gaze subtle darting
  const gazeX = Math.sin(t * 1.3 + phase) * 0.018 + lookTargetX * 0.014;
  for (const pu of b.pupils) {
    pu.position.x = gazeX;
  }

  // Lip-sync jaw opening when speaking
  const talkAmp = isActive ? (0.35 + 0.65 * Math.abs(Math.sin(t * 14.5) * Math.cos(t * 5.3))) : 0.18;
  b.mouthCavity.scale.y = talkAmp;
  b.jaw.position.y = -0.15 - talkAmp * 0.025;
}

let active3dStop = null;

function stop3dStage() {
  if (active3dStop) {
    active3dStop();
    active3dStop = null;
  }
}

function buildOverlayText(canvas, episode, activeSeg, showSrt) {
  let overlay = canvas.parentElement?.querySelector('.stage3d-hud');
  if (!overlay && canvas.parentElement) {
    overlay = document.createElement('div');
    overlay.className = 'stage3d-hud';
    overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;padding:12px;';
    canvas.parentElement.appendChild(overlay);
  }
  if (!overlay) return;
  const spk = activeSeg?.speaker || 'Mochi';
  const txt = activeSeg?.text || episode.title;
  const accent = episode.channelId === 'ch_en' ? '#6366F1' : '#10B981';
  overlay.innerHTML = `
    <div style="align-self:flex-start;background:rgba(15,17,21,0.74);color:#FDE68A;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:800;">
      ${episode.id} • 3D Rig Aktif
    </div>
    ${showSrt ? `
      <div style="background:rgba(15,17,21,0.82);color:#fff;padding:10px 12px 9px;border-radius:12px;text-align:center;position:relative;margin-top:auto;">
        <span style="position:absolute;top:-11px;left:12px;background:${accent};color:#fff;padding:2px 10px;border-radius:999px;font-size:10.5px;font-weight:800;">${spk}</span>
        <div style="font-size:12px;font-weight:700;line-height:1.35;">${txt}</div>
      </div>
    ` : ''}
  `;
}

async function mount3dRigStage(canvas, episode, { customAssets = {}, playing = true, speed = 1, camMode = 'wide', showSrt = true } = {}) {
  stop3dStage();
  if (!canvas) return false;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  } catch (_) {
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const isNight = (customAssets.bgPreset || episode.bgAssetId) === 'pr_3' || (customAssets.bgPreset === 'night_park');
  scene.background = new THREE.Color(isNight ? 0x1E1B4B : 0x7DD3FC);
  scene.fog = new THREE.FogExp2(isNight ? 0x1E1B4B : 0xBAE6FD, 0.045);

  // Load 3D Pixar backdrop texture if available
  const texLoader = new THREE.TextureLoader();
  const bgUrl = (customAssets.bgPreset || episode.bgAssetId) === 'pr_2' ? 'assets/bg_kitchen.jpg' : 'assets/bg_park.jpg';
  texLoader.load(bgUrl, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.MeshBasicMaterial({ map: tex, color: isNight ? 0x7C7FA8 : 0xFFFFFF })
    );
    plane.position.set(0, 3.2, -5.5);
    scene.add(plane);
  });

  // Cinema 3-Point Lighting
  scene.add(new THREE.HemisphereLight(isNight ? 0x818CF8 : 0xE0F2FE, 0x15803D, 1.05));
  const sun = new THREE.DirectionalLight(0xFFF7ED, 1.6);
  sun.position.set(3.5, 6.5, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xFDE047, 0.55);
  rim.position.set(-4, 3, -3);
  scene.add(rim);

  // Transparent Shadow-Catcher Ground Plane so characters stand directly on the 3D Pixar park grass!
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.ShadowMaterial({ opacity: 0.34 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  // Floating 3D golden firefly/bokeh particles
  const sparkles = [];
  const spMat = new THREE.MeshBasicMaterial({ color: 0xFEF08A });
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), spMat);
    sp.position.set((Math.random() - 0.5) * 4.5, 0.8 + Math.random() * 2.2, (Math.random() - 0.5) * 2.5);
    scene.add(sp);
    sparkles.push({ mesh: sp, baseY: sp.position.y, phase: Math.random() * 6.28 });
  }

  // Build 2 Articulated 3D Characters (or load custom GLB if provided)
  const mainKey = customAssets.charPreset || episode.charAssetId || 'mochi';
  const compKey = episode.channelId === 'ch_en' ? 'bobo' : 'kiki';
  const mainRig = buildArticulatedCharacter(mainKey);
  mainRig.root.position.set(-0.78, 0, 0.15);
  mainRig.root.rotation.y = 0.34;
  scene.add(mainRig.root);

  const compRig = buildArticulatedCharacter(compKey);
  compRig.root.position.set(0.78, 0, 0.15);
  compRig.root.rotation.y = -0.34;
  scene.add(compRig.root);

  // Optional custom .glb rigged model loader
  let glbMixer = null;
  if (customAssets.glbUrl) {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(customAssets.glbUrl);
      scene.remove(mainRig.root);
      gltf.scene.position.set(-0.75, 0, 0.15);
      gltf.scene.scale.setScalar(1.0);
      scene.add(gltf.scene);
      if (gltf.animations && gltf.animations.length) {
        glbMixer = new THREE.AnimationMixer(gltf.scene);
        glbMixer.clipAction(gltf.animations[0]).play();
      }
    } catch (_) {}
  }

  // Camera (generous headroom so tall bunny ears & feet frame cleanly)
  const camera = new THREE.PerspectiveCamera(42, canvas.width / canvas.height, 0.1, 40);
  camera.position.set(0, 1.38, canvas.height > canvas.width ? 5.6 : 4.35);
  camera.lookAt(0, 1.02, 0);

  // Dialogue timeline
  const rawLines = (Array.isArray(episode.lines) && episode.lines.length)
    ? episode.lines
    : [{ speaker: 'Mochi', text: episode.title || 'Halo teman-teman!' }];
  const segments = [];
  let cursor = 0;
  for (const ln of rawLines) {
    const words = String(ln.text || '').split(/\s+/).filter(Boolean).length;
    const dur = Math.max(2.4, Math.min(4.8, words * 0.4 + 1.0));
    segments.push({ speaker: ln.speaker || 'Mochi', text: ln.text || '', startSec: cursor, endSec: cursor + dur });
    cursor += dur;
  }
  const loopDur = Math.max(3.5, cursor);

  let rafId = null;
  let stopped = false;
  let lastHudIdx = -1;
  let prevNow = performance.now();
  const t0 = prevNow;

  function renderLoop(now) {
    if (stopped || !document.body.contains(canvas)) {
      stop3dStage();
      return;
    }
    const dt = Math.min(0.05, (now - prevNow) / 1000) * speed;
    prevNow = now;
    const elapsedSec = playing ? (((now - t0) / 1000) * speed) % loopDur : 0.6;

    const segIdx = segments.findIndex(s => elapsedSec >= s.startSec && elapsedSec < s.endSec);
    const activeSeg = segments[segIdx >= 0 ? segIdx : segments.length - 1];
    if (segIdx !== lastHudIdx) {
      lastHudIdx = segIdx;
      buildOverlayText(canvas, episode, activeSeg, showSrt);
    }

    const spk = activeSeg?.speaker || 'Mochi';
    const mainActive = spk === 'Mochi' || spk === 'Visual';
    const compActive = !mainActive;

    animateRig(mainRig, elapsedSec, mainActive, 0, mainActive ? 0.5 : 0.85);
    animateRig(compRig, elapsedSec, compActive, 1.6, compActive ? -0.5 : -0.85);
    if (glbMixer) glbMixer.update(dt);

    for (const s of sparkles) {
      s.mesh.position.y = s.baseY + Math.sin(elapsedSec * 1.8 + s.phase) * 0.25;
    }

    // Smooth cinematic camera tracking active speaker
    const baseZ = canvas.height > canvas.width ? 5.65 : 4.35;
    const targetZ = camMode === 'closeup' ? baseZ * 0.76 : camMode === 'medium' ? baseZ * 0.88 : baseZ;
    const targetX = (camMode === 'wide' ? 0 : (mainActive ? -0.42 : 0.42)) + Math.sin(elapsedSec * 0.6) * 0.16;
    const targetY = 1.38 + Math.sin(elapsedSec * 0.9) * 0.05;

    camera.position.x += (targetX - camera.position.x) * 0.05;
    camera.position.y += (targetY - camera.position.y) * 0.05;
    camera.position.z += (targetZ - camera.position.z) * 0.05;
    camera.lookAt(mainActive ? -0.15 : 0.15, 1.02, 0);

    renderer.render(scene, camera);
    if (playing) rafId = requestAnimationFrame(renderLoop);
  }

  buildOverlayText(canvas, episode, segments[0], showSrt);
  rafId = requestAnimationFrame(renderLoop);

  active3dStop = () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    try { renderer.dispose(); } catch (_) {}
  };
  return true;
}

/**
 * Record the live Three.js 3D Rig WebGL canvas + cheerful procedural audio directly to MP4/WebM + .srt!
 */
async function record3dRigVideo(canvas, episode, { onProgress = () => {} } = {}) {
  if (!canvas || typeof MediaRecorder === 'undefined') {
    throw new Error('Browser tidak mendukung perekaman 3D WebGL.');
  }
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' }
  ];
  const picked = candidates.find(c => MediaRecorder.isTypeSupported(c.mime)) || { mime: '', ext: 'webm' };

  const rawLines = (Array.isArray(episode.lines) && episode.lines.length)
    ? episode.lines
    : [{ speaker: 'Mochi', text: episode.title || 'Halo teman-teman!' }];
  let totalSec = 0;
  const segments = rawLines.map(ln => {
    const words = String(ln.text || '').split(/\s+/).filter(Boolean).length;
    const dur = Math.max(2.4, Math.min(4.8, words * 0.4 + 1.0));
    const seg = { speaker: ln.speaker || 'Mochi', text: ln.text || '', startSec: totalSec, endSec: totalSec + dur };
    totalSec += dur;
    return seg;
  });
  totalSec = Math.max(4.5, totalSec + 0.3);

  const fmtSrt = s => {
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(Math.floor(s % 60)).padStart(2, '0');
    const ms = String(Math.floor((s % 1) * 1000)).padStart(3, '0');
    return `${h}:${m}:${sec},${ms}`;
  };
  const srtText = segments.map((sg, i) => `${i + 1}\n${fmtSrt(sg.startSec)} --> ${fmtSrt(sg.endSec)}\n${sg.speaker}: ${sg.text}\n`).join('\n');
  const srtUrl = URL.createObjectURL(new Blob([srtText], { type: 'text/plain;charset=utf-8' }));

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  const dest = audioCtx.createMediaStreamDestination();
  const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66];
  const tStart = audioCtx.currentTime + 0.05;
  let step = 0;
  for (let t = 0; t < totalSec; t += 0.42) {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(notes[step % notes.length], tStart + t);
    g.gain.setValueAtTime(0.001, tStart + t);
    g.gain.exponentialRampToValueAtTime(0.14, tStart + t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, tStart + t + 0.36);
    osc.connect(g); g.connect(dest);
    osc.start(tStart + t); osc.stop(tStart + t + 0.38);
    step++;
  }

  const stream = new MediaStream([
    ...canvas.captureStream(30).getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);
  const recorder = picked.mime
    ? new MediaRecorder(stream, { mimeType: picked.mime, videoBitsPerSecond: 2600000 })
    : new MediaRecorder(stream);

  const chunks = [];
  recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  return new Promise((resolve, reject) => {
    recorder.onerror = e => reject(e.error || new Error('Recorder error'));
    recorder.onstop = () => {
      try { audioCtx.close(); } catch (_) {}
      const blob = new Blob(chunks, { type: picked.mime || 'video/webm' });
      resolve({
        videoUrl: URL.createObjectURL(blob),
        srtUrl,
        ext: picked.ext,
        probe: { width: canvas.width, height: canvas.height, codec: `3D-${picked.ext.toUpperCase()}`, duration: totalSec, sizeBytes: blob.size }
      });
    };

    recorder.start(200);
    const t0 = performance.now();
    const timer = setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - t0) / 1000 / totalSec) * 100));
      onProgress(pct);
      if (pct >= 100) {
        clearInterval(timer);
        if (recorder.state !== 'inactive') recorder.stop();
      }
    }, 150);
  });
}

window.Kartun3DStage = {
  mount3dRigStage,
  stop3dStage,
  record3dRigVideo
};
