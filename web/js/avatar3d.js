import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

function createOutfitTexture(primary, secondary, pattern) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === "stripes") {
    ctx.fillStyle = secondary;
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 256, 12);
    }
  } else if (pattern === "dots") {
    ctx.fillStyle = secondary;
    for (let y = 20; y < 256; y += 40) {
      for (let x = 20; x < 256; x += 40) {
        ctx.beginPath();
        ctx.arc(x + ((y / 40) % 2 ? 12 : 0), y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createAvatar3D(container) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    36,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    100
  );
  camera.position.set(0, 1.55, 4.1);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(2.5, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x818cf8, 0.65);
  rim.position.set(-3, 2.5, -2.5);
  scene.add(rim);

  // Cute glowing floor platform
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.25, 0.08, 40),
    new THREE.MeshStandardMaterial({ color: 0x252b47, roughness: 0.5, metalness: 0.2 })
  );
  floor.position.y = -0.04;
  scene.add(floor);

  // Character Root
  const character = new THREE.Group();
  scene.add(character);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c29f, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x23202a, roughness: 0.55 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xe0e7ff, roughness: 0.5 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x2d334f, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf3f4f8, roughness: 0.4 });

  // Legs & shoes
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 8, 12), pantMat);
  leftLeg.position.set(-0.18, 0.38, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.18;
  character.add(leftLeg, rightLeg);

  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.3), shoeMat);
  leftShoe.position.set(-0.18, 0.07, 0.05);
  const rightShoe = leftShoe.clone();
  rightShoe.position.x = 0.18;
  character.add(leftShoe, rightShoe);

  // Upper body group (for breathing)
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.66;
  character.add(upperBody);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.32, 0.72, 24), outfitMat);
  torso.position.y = 0.36;
  upperBody.add(torso);

  // Dress skirt (visible when style === "dress")
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.55, 28), outfitMat);
  skirt.position.y = 0.02;
  skirt.visible = false;
  upperBody.add(skirt);

  // Hoodie hood / collar (visible when style === "hoodie")
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 12, 24), accentMat);
  hood.rotation.x = Math.PI / 2;
  hood.position.set(0, 0.72, -0.02);
  upperBody.add(hood);

  // Shirt collar buttons (visible when style === "shirt")
  const collarStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.05), accentMat);
  collarStrip.position.set(0, 0.38, 0.28);
  collarStrip.visible = false;
  upperBody.add(collarStrip);

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 0.66, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 8, 12), outfitMat);
  leftSleeve.position.y = -0.22;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), skinMat);
  leftHand.position.y = -0.45;
  leftArmPivot.add(leftSleeve, leftHand);
  upperBody.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 0.66, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 8, 12), outfitMat);
  rightSleeve.position.y = -0.22;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), skinMat);
  rightHand.position.y = -0.45;
  rightArmPivot.add(rightSleeve, rightHand);
  upperBody.add(rightArmPivot);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.12, 0);
  upperBody.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 32), skinMat);
  head.add(face);

  // Stylized Hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 28, 28, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.03;
  head.add(hairCap);

  // Eyes (for blinking)
  const eyeGeo = new THREE.SphereGeometry(0.045, 16, 16);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x11131f });
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.12, 0.04, 0.33);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.12;
  head.add(leftEye, rightEye);

  // Cute rosy cheeks
  const cheekGeo = new THREE.CircleGeometry(0.05, 16);
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.45 });
  const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
  leftCheek.position.set(-0.2, -0.05, 0.31);
  leftCheek.rotation.y = -0.45;
  const rightCheek = leftCheek.clone();
  rightCheek.position.x = 0.2;
  rightCheek.rotation.y = 0.45;
  head.add(leftCheek, rightCheek);

  // Animated Mouth (lip-sync)
  const mouth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.028, 0.06, 6, 10),
    new THREE.MeshBasicMaterial({ color: 0xb91c1c })
  );
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.11, 0.335);
  head.add(mouth);

  // Drag to rotate
  let isDragging = false;
  let lastX = 0;
  let targetRotY = 0;

  const dom = renderer.domElement;
  dom.addEventListener("pointerdown", (e) => {
    isDragging = true;
    lastX = e.clientX;
  });
  window.addEventListener("pointerup", () => {
    isDragging = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    targetRotY += (e.clientX - lastX) * 0.012;
    lastX = e.clientX;
  });

  // State flags
  let speaking = false;
  let waveTimer = 0;
  let nextBlink = 2.5;
  let blinkElapsed = 0;

  function applyOutfit({ style, primaryColor, secondaryColor, pattern }) {
    if (outfitMat.map) outfitMat.map.dispose();
    outfitMat.map = createOutfitTexture(primaryColor, secondaryColor, pattern);
    outfitMat.color.set(0xffffff);
    outfitMat.needsUpdate = true;
    accentMat.color.set(secondaryColor);

    hood.visible = style === "hoodie";
    collarStrip.visible = style === "shirt";
    skirt.visible = style === "dress";
    leftLeg.visible = style !== "dress";
    rightLeg.visible = style !== "dress";
  }

  function setSpeaking(val) {
    speaking = Boolean(val);
  }

  function wave() {
    waveTimer = 1.8;
  }

  // Resize observer
  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const t = clock.elapsedTime;

    // Gentle idle breathing
    upperBody.position.y = 0.66 + Math.sin(t * 2.2) * 0.018;
    head.rotation.y = Math.sin(t * 0.8) * 0.08;
    character.rotation.y += (targetRotY - character.rotation.y) * 0.1;

    // Blinking
    blinkElapsed += dt;
    if (blinkElapsed > nextBlink) {
      const b = blinkElapsed - nextBlink;
      const scaleY = b < 0.08 ? 0.1 : 1;
      leftEye.scale.y = scaleY;
      rightEye.scale.y = scaleY;
      if (b >= 0.12) {
        blinkElapsed = 0;
        nextBlink = 2.2 + Math.random() * 2.8;
      }
    }

    // Speaking lip-sync
    if (speaking) {
      const open = 0.7 + Math.abs(Math.sin(t * 18)) * 1.4;
      mouth.scale.x = open;
    } else {
      mouth.scale.x += (0.55 - mouth.scale.x) * 0.2;
    }

    // Wave animation
    if (waveTimer > 0) {
      waveTimer -= dt;
      rightArmPivot.rotation.z = -2.3 + Math.sin(t * 14) * 0.28;
    } else {
      rightArmPivot.rotation.z += (-0.12 - rightArmPivot.rotation.z) * 0.1;
    }
    leftArmPivot.rotation.z = 0.12 + Math.sin(t * 1.8) * 0.03;

    renderer.render(scene, camera);
  }
  animate();

  const gltfLoader = new GLTFLoader();
  let customAvatar = null;

  function loadGlbAvatar(url) {
    return new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => {
          if (customAvatar) character.remove(customAvatar);
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const scale = 2.0 / Math.max(size.y, 0.01);
          model.scale.setScalar(scale);
          model.position.x = -center.x * scale;
          model.position.z = -center.z * scale;
          model.position.y = -box.min.y * scale;

          upperBody.visible = false;
          leftLeg.visible = false;
          rightLeg.visible = false;
          leftShoe.visible = false;
          rightShoe.visible = false;

          customAvatar = model;
          character.add(model);
          resolve(model);
        },
        undefined,
        reject
      );
    });
  }

  return { applyOutfit, setSpeaking, wave, loadGlbAvatar };
}
