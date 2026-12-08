"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { TrackballControls } from "three/examples/jsm/controls/TrackballControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { buildMasterpieceChocolateStrawberryCake } from "@/components/showcase-3d/realistic-cake-builder";

export type Product3DKind = "sneaker" | "cake" | "phone" | "headphones";

export type CameraPreset = "front" | "back" | "top" | "bottom" | "angle";

export type SneakerColorway = "street" | "midnight" | "beach";

const gltfCache = new Map<string, Promise<GLTF>>();
const sharedLoader = new GLTFLoader();

function loadCachedGLTF(url: string): Promise<GLTF> {
  let cached = gltfCache.get(url);
  if (!cached) {
    cached = new Promise<GLTF>((resolve, reject) => {
      sharedLoader.load(url, resolve, undefined, (err) => {
        gltfCache.delete(url);
        reject(err);
      });
    });
    gltfCache.set(url, cached);
  }
  return cached;
}

function enhanceTexturesAnisotropy(root: THREE.Object3D, maxAnisotropy: number, addAoFromArm = false) {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((m) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        const texList = [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap];
        texList.forEach((t) => {
          if (t) {
            t.anisotropy = maxAnisotropy;
            t.needsUpdate = true;
          }
        });
        if (addAoFromArm && m.roughnessMap && !m.aoMap) {
          m.aoMap = m.roughnessMap;
          m.aoMapIntensity = 0.8;
        }
        m.envMapIntensity = 1.15;
        m.needsUpdate = true;
      }
    });
  });
}

async function applySneakerVariant(
  gltf: GLTF,
  clonedRoot: THREE.Object3D,
  variantName: SneakerColorway,
  maxAnisotropy: number
) {
  const variantIdxMap: Record<SneakerColorway, number> = {
    midnight: 0,
    beach: 1,
    street: 2,
  };
  const matIndex = variantIdxMap[variantName] ?? 2;
  try {
    const baseMat = (await gltf.parser.getDependency(
      "material",
      matIndex
    )) as THREE.MeshStandardMaterial;
    if (!baseMat) return;
    const mat = baseMat.clone();
    [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap].forEach((t) => {
      if (t) t.anisotropy = maxAnisotropy;
    });
    mat.envMapIntensity = 1.15;
    clonedRoot.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = mat;
      }
    });
  } catch {
    // Fallback to default embedded material
  }
}

/**
 * Strictly centers any 3D object's bounding box at (0, 0, 0) and scales its
 * bounding sphere to `targetRadius` so every product starts dead-center in frame.
 */
function normalizeAndCenterObject(
  rawObj: THREE.Object3D,
  targetRadius: number,
  initialRotY = 0
): THREE.Group {
  rawObj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawObj);
  const center = new THREE.Vector3();
  box.getCenter(center);

  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = (targetRadius * 2) / maxDim;

  const holder = new THREE.Group();
  holder.scale.setScalar(scale);
  holder.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  holder.add(rawObj);

  const pivot = new THREE.Group();
  pivot.rotation.y = initialRotY;
  pivot.add(holder);
  return pivot;
}

function createRoundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x, y + radius);
  shape.lineTo(x, y + height - radius);
  shape.quadraticCurveTo(x, y + height, x + radius, y + height);
  shape.lineTo(x + width - radius, y + height);
  shape.quadraticCurveTo(x + width, y + height, x + width, y + height - radius);
  shape.lineTo(x + width, y + radius);
  shape.quadraticCurveTo(x + width, y, x + width - radius, y);
  shape.lineTo(x + radius, y);
  shape.quadraticCurveTo(x, y, x, y + radius);
  return shape;
}

function buildBrushedMetalBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 118 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 8);
  return tex;
}

function buildPhoneScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1536;
  const ctx = canvas.getContext("2d")!;

  // Rich Titanium Pro OLED Aurora Wallpaper
  const grad = ctx.createLinearGradient(0, 0, 768, 1536);
  grad.addColorStop(0, "#021318");
  grad.addColorStop(0.32, "#0d4f4b");
  grad.addColorStop(0.62, "#172554");
  grad.addColorStop(1, "#05070d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 1536);

  const glow1 = ctx.createRadialGradient(540, 390, 20, 540, 390, 420);
  glow1.addColorStop(0, "rgba(45, 212, 191, 0.55)");
  glow1.addColorStop(1, "rgba(45, 212, 191, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 768, 1536);

  const glow2 = ctx.createRadialGradient(180, 920, 20, 180, 920, 400);
  glow2.addColorStop(0, "rgba(245, 158, 11, 0.42)");
  glow2.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 768, 1536);

  // Status bar
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "600 26px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("5G", 68, 86);
  ctx.textAlign = "right";
  ctx.fillText("100%", 700, 86);

  // Dynamic Island + subtle lens glint
  ctx.fillStyle = "#030407";
  ctx.beginPath();
  ctx.roundRect(264, 48, 240, 54, 27);
  ctx.fill();
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.arc(466, 75, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(463, 72, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Lockscreen Time
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.font = "600 32px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Lunes, 14 de diciembre", 384, 220);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 164px system-ui, sans-serif";
  ctx.fillText("09:41", 384, 375);

  // Glassmorphism TUNA Notification Widget
  ctx.fillStyle = "rgba(15, 23, 42, 0.56)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(58, 490, 652, 240, 42);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#2dd4bf";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("TUNA STORE · PEDIDO #0429", 104, 558);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 54px system-ui, sans-serif";
  ctx.fillText("$899.00 USD", 104, 628);

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "500 30px system-ui, sans-serif";
  ctx.fillText("Confirmado por WhatsApp · Envío Hoy ✓", 104, 682);

  // Bottom dock glass bar
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.roundRect(58, 1290, 652, 160, 48);
  ctx.fill();

  const colors = ["#14b8a6", "#f59e0b", "#38bdf8", "#10b981"];
  colors.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(96 + idx * 152, 1318, 104, 104, 28);
    ctx.fill();
  });

  // Home indicator bar
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.roundRect(264, 1492, 240, 10, 5);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPhoneModel(): THREE.Group {
  const group = new THREE.Group();

  const width = 1.44;
  const height = 2.98;
  const depth = 0.15;
  const bumpTex = buildBrushedMetalBumpTexture();

  // Brushed Grade-5 Titanium Frame
  const bodyShape = createRoundedRectShape(width, height, 0.24);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.026,
    bevelSegments: 8,
  });
  bodyGeo.center();

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0x8b95a5,
    metalness: 0.94,
    roughness: 0.26,
    bumpMap: bumpTex,
    bumpScale: 0.003,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });
  group.add(new THREE.Mesh(bodyGeo, titaniumMat));

  // Front Black Ceramic Shield Bezel
  const bezelShape = createRoundedRectShape(width - 0.02, height - 0.02, 0.225);
  const bezelGeo = new THREE.ShapeGeometry(bezelShape, 24);
  const bezelMat = new THREE.MeshPhysicalMaterial({
    color: 0x030712,
    roughness: 0.05,
    metalness: 0.05,
    clearcoat: 1.0,
  });
  const frontBezel = new THREE.Mesh(bezelGeo, bezelMat);
  frontBezel.position.z = depth / 2 + 0.0285;
  group.add(frontBezel);

  // Active Rounded OLED Display
  const screenTex = buildPhoneScreenTexture();
  const screenW = width - 0.09;
  const screenH = height - 0.09;
  const screenShape = createRoundedRectShape(screenW, screenH, 0.195);
  const screenGeo = new THREE.ShapeGeometry(screenShape, 24);
  // Normalize UVs of ShapeGeometry to [0..1]
  const pos = screenGeo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + screenW / 2) / screenW;
    uvs[i * 2 + 1] = (pos.getY(i) + screenH / 2) / screenH;
  }
  screenGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

  const screenMat = new THREE.MeshPhysicalMaterial({
    map: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: screenTex,
    emissiveIntensity: 0.45,
    roughness: 0.06,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.z = depth / 2 + 0.03;
  group.add(screen);

  // Back Satin Frosted Titanium-Gray Glass
  const backShape = createRoundedRectShape(width - 0.03, height - 0.03, 0.22);
  const backGeo = new THREE.ShapeGeometry(backShape, 24);
  const backMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    metalness: 0.38,
    roughness: 0.46,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  });
  const backPlate = new THREE.Mesh(backGeo, backMat);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -(depth / 2 + 0.029);
  group.add(backPlate);

  // Glossy Raised Glass Camera Island Plateau
  const islandShape = createRoundedRectShape(0.68, 0.72, 0.16);
  const islandGeo = new THREE.ExtrudeGeometry(islandShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 5,
  });
  islandGeo.center();
  const islandMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.3,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const island = new THREE.Mesh(islandGeo, islandMat);
  island.position.set(0.3, 1.02, -(depth / 2 + 0.045));
  group.add(island);

  // 3 Multi-Element Sapphire Camera Lenses with Iridescent AR Coating
  const lensOffsets = [
    [-0.155, 0.17],
    [-0.155, -0.17],
    [0.155, 0.0],
  ];
  const innerBarrelMat = new THREE.MeshStandardMaterial({
    color: 0x020617,
    roughness: 0.85,
    metalness: 0.1,
  });
  const opticalElementMat = new THREE.MeshPhysicalMaterial({
    color: 0x050b1a,
    metalness: 0.15,
    roughness: 0.04,
    clearcoat: 1.0,
    iridescence: 1.0,
    iridescenceIOR: 1.45,
    ior: 1.76,
  });
  const sapphireCoverMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.02,
    metalness: 0.0,
    clearcoat: 1.0,
    iridescence: 0.65,
    ior: 1.77,
  });

  lensOffsets.forEach(([lx, ly]) => {
    const cx = 0.3 + lx;
    const cy = 1.02 + ly;

    // Titanium outer bevel ring
    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.136, 0.052, 40),
      titaniumMat
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.set(cx, cy, -(depth / 2 + 0.072));
    group.add(outerRing);

    // Dark recessed camera housing
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112, 0.112, 0.056, 36),
      innerBarrelMat
    );
    housing.rotation.x = Math.PI / 2;
    housing.position.set(cx, cy, -(depth / 2 + 0.074));
    group.add(housing);

    // Internal curved glass optical lens
    const optic = new THREE.Mesh(new THREE.SphereGeometry(0.078, 28, 20), opticalElementMat);
    optic.scale.z = 0.38;
    optic.position.set(cx, cy, -(depth / 2 + 0.092));
    group.add(optic);

    // Sapphire flat protective crystal
    const cover = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.006, 36),
      sapphireCoverMat
    );
    cover.rotation.x = Math.PI / 2;
    cover.position.set(cx, cy, -(depth / 2 + 0.102));
    group.add(cover);
  });

  // TrueTone Dual-LED Flash & LiDAR Scanner
  const flash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.02, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      clearcoat: 1.0,
    })
  );
  flash.rotation.x = Math.PI / 2;
  flash.position.set(0.455, 1.22, -(depth / 2 + 0.068));
  group.add(flash);

  const lidar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.02, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.6,
      roughness: 0.2,
      clearcoat: 1.0,
    })
  );
  lidar.rotation.x = Math.PI / 2;
  lidar.position.set(0.455, 0.82, -(depth / 2 + 0.068));
  group.add(lidar);

  // Tactile Side Buttons
  const powerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.32, 0.055), titaniumMat);
  powerBtn.position.set(width / 2 + 0.025, 0.45, 0);
  group.add(powerBtn);

  const actionBtn = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.13, 0.055), titaniumMat);
  actionBtn.position.set(-(width / 2 + 0.025), 0.85, 0);
  group.add(actionBtn);

  const volUp = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.22, 0.055), titaniumMat);
  volUp.position.set(-(width / 2 + 0.025), 0.56, 0);
  group.add(volUp);

  const volDown = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.22, 0.055), titaniumMat);
  volDown.position.set(-(width / 2 + 0.025), 0.28, 0);
  group.add(volDown);

  // Precision Bottom USB-C Port + Speaker Grille Holes
  const darkHoleMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.9 });
  const usbOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.22, 24), titaniumMat);
  usbOuter.rotation.z = Math.PI / 2;
  usbOuter.position.set(0, -(height / 2 + 0.022), 0);
  group.add(usbOuter);

  const usbCavity = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.025, 0.062), darkHoleMat);
  usbCavity.position.set(0, -(height / 2 + 0.026), 0);
  group.add(usbCavity);

  [-1, 1].forEach((side) => {
    for (let h = 1; h <= 4; h++) {
      const hole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12),
        darkHoleMat
      );
      hole.position.set(side * (0.18 + h * 0.065), -(height / 2 + 0.022), 0);
      group.add(hole);
    }
  });

  return group;
}

function buildHeadphonesModel(): THREE.Group {
  const group = new THREE.Group();
  const bumpTex = buildBrushedMetalBumpTexture();

  const anodizedTeal = new THREE.MeshPhysicalMaterial({
    color: 0x0f766e,
    metalness: 0.86,
    roughness: 0.24,
    bumpMap: bumpTex,
    bumpScale: 0.0025,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  });
  const suppleLeather = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.48,
    metalness: 0.04,
    sheen: 0.35,
    sheenColor: new THREE.Color(0x334155),
  });
  const brushedSteel = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.18,
  });
  const goldAccent = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.6,
  });
  const innerDriverMesh = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.88,
    metalness: 0.12,
  });

  // Ergonomic Padded Headband Arch
  const outerBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.085, 24, 64, Math.PI),
    suppleLeather
  );
  outerBand.scale.set(1, 1.08, 1.15);
  outerBand.position.y = 0.12;
  group.add(outerBand);

  // Inner Headband Comfort Cushion
  const innerPad = new THREE.Mesh(
    new THREE.TorusGeometry(0.91, 0.055, 20, 48, Math.PI * 0.72),
    suppleLeather
  );
  innerPad.rotation.z = Math.PI * 0.14;
  innerPad.position.y = 0.12;
  group.add(innerPad);

  // Left & Right Anodized Studio Earcups
  [-1, 1].forEach((side) => {
    // Telescopic stainless steel slider rod
    const slider = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.48, 24),
      brushedSteel
    );
    slider.position.set(side * 0.98, -0.1, 0);
    group.add(slider);

    // Gold hinge pivot cap
    const hingeCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.062, 0.09, 24),
      goldAccent
    );
    hingeCap.position.set(side * 0.98, 0.11, 0);
    group.add(hingeCap);

    const cupGroup = new THREE.Group();
    cupGroup.position.set(side * 0.94, -0.5, 0);
    cupGroup.rotation.z = side * 0.15;

    // Outer Anodized Aluminum Capsule Shell (oval stadium profile)
    const outerShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.41, 0.25, 48),
      anodizedTeal
    );
    outerShell.rotation.z = Math.PI / 2;
    outerShell.scale.set(1.16, 1, 0.92);
    cupGroup.add(outerShell);

    // Outer brushed gold trim ring
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.415, 0.022, 20, 48),
      goldAccent
    );
    trimRing.rotation.y = Math.PI / 2;
    trimRing.scale.set(0.92, 1.16, 1);
    trimRing.position.x = side * 0.126;
    cupGroup.add(trimRing);

    // Memory-foam plush ear cushion
    const cushion = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.125, 28, 48),
      suppleLeather
    );
    cushion.rotation.y = Math.PI / 2;
    cushion.scale.set(0.9, 1.16, 1);
    cushion.position.x = -side * 0.145;
    cupGroup.add(cushion);

    // Acoustic baffle driver grille inside earcup
    const baffle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.33, 0.02, 36),
      innerDriverMesh
    );
    baffle.rotation.z = Math.PI / 2;
    baffle.scale.set(1.14, 1, 0.88);
    baffle.position.x = -side * 0.08;
    cupGroup.add(baffle);

    // ANC microphone mesh port on outer shell
    const micPort = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.02, 16),
      brushedSteel
    );
    micPort.rotation.z = Math.PI / 2;
    micPort.position.set(side * 0.13, 0.22, 0.18);
    cupGroup.add(micPort);

    group.add(cupGroup);
  });

  return group;
}

export function ThreeProductViewer({
  kind = "sneaker",
  modelSource,
  mode = "card",
  cameraPreset = "angle",
  sneakerColorway = "street",
  className = "",
}: {
  kind?: Product3DKind;
  modelSource?: string | null;
  mode?: "card" | "examiner";
  cameraPreset?: CameraPreset;
  sneakerColorway?: SneakerColorway;
  className?: string;
}) {
  const effectiveKind: Product3DKind =
    modelSource === "preset:cake"
      ? "cake"
      : modelSource === "preset:phone"
        ? "phone"
        : modelSource === "preset:headphones"
          ? "headphones"
          : modelSource === "preset:sneaker"
            ? "sneaker"
            : kind;
  const customGlbUrl =
    modelSource && !modelSource.startsWith("preset:") ? modelSource : null;
  const isAsyncAsset = Boolean(customGlbUrl) || effectiveKind === "sneaker";

  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<TrackballControls | null>(null);
  const loadedSneakerRef = useRef<{ gltf: GLTF; root: THREE.Object3D; maxAniso: number } | null>(
    null
  );
  const [loadingModel, setLoadingModel] = useState<boolean>(isAsyncAsset);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    setLoadingModel(isAsyncAsset);

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 220);

    const scene = new THREE.Scene();

    // Dead-center framing on entry: elevated 3/4 bakery showcase angle for cake!
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    const defaultAngleY = effectiveKind === "cake" && !customGlbUrl ? 1.55 : 0.58;
    const defaultAngleZ = effectiveKind === "cake" && !customGlbUrl ? 3.7 : 3.95;
    if (mode === "card") {
      camera.position.set(0, effectiveKind === "cake" && !customGlbUrl ? 1.35 : 0.52, 3.85);
    } else {
      camera.position.set(0, defaultAngleY, defaultAngleZ);
    }
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mode === "examiner" ? 1.18 : 1.12;

    // Remove previous canvas only (keep React overlay separate)
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // High-dynamic-range Studio Environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.035);
    scene.environment = envRT.texture;

    // Balanced Photorealistic Studio + Resident Evil Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, mode === "examiner" ? 0.75 : 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    keyLight.position.set(3.5, 5.5, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.95);
    fillLight.position.set(-4, 2.5, 3);
    scene.add(fillLight);

    const rimTeal = new THREE.PointLight(0x2dd4bf, mode === "examiner" ? 1.8 : 0.9, 18);
    rimTeal.position.set(-3.5, 2.2, -4);
    scene.add(rimTeal);

    const bottomFill = new THREE.PointLight(0xfef3c7, mode === "examiner" ? 1.5 : 0.8, 16);
    bottomFill.position.set(0, -4.2, 1.8);
    scene.add(bottomFill);

    // Root pivot strictly at (0, 0, 0)
    const stagePivot = new THREE.Group();
    scene.add(stagePivot);

    // Subtle floating dust particles in Examiner Mode (Resident Evil atmosphere)
    let dustPoints: THREE.Points | null = null;
    if (mode === "examiner") {
      const count = 80;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 8;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const dustMat = new THREE.PointsMaterial({
        color: 0x99f6e4,
        size: 0.032,
        transparent: true,
        opacity: 0.38,
      });
      dustPoints = new THREE.Points(dustGeo, dustMat);
      scene.add(dustPoints);
    }

    // Load or construct the centered 3D asset
    const targetRadius = mode === "examiner" ? 1.18 : 1.06;

    async function mountProduct() {
      try {
        if (customGlbUrl) {
          const gltf = await loadCachedGLTF(customGlbUrl);
          if (cancelled) return;
          const cloned = SkeletonUtils.clone(gltf.scene);
          enhanceTexturesAnisotropy(cloned, maxAnisotropy, false);
          const centered = normalizeAndCenterObject(cloned, targetRadius, 0.45);
          stagePivot.add(centered);
        } else if (effectiveKind === "sneaker") {
          const gltf = await loadCachedGLTF("/models/sneaker/MaterialsVariantsShoe.glb");
          if (cancelled) return;
          const cloned = SkeletonUtils.clone(gltf.scene);
          enhanceTexturesAnisotropy(cloned, maxAnisotropy, false);
          await applySneakerVariant(gltf, cloned, sneakerColorway, maxAnisotropy);
          if (cancelled) return;
          loadedSneakerRef.current = { gltf, root: cloned, maxAniso: maxAnisotropy };
          const centered = normalizeAndCenterObject(cloned, targetRadius, 0.55);
          stagePivot.add(centered);
        } else if (effectiveKind === "cake") {
          const gourmetCake = buildMasterpieceChocolateStrawberryCake();
          enhanceTexturesAnisotropy(gourmetCake, maxAnisotropy, false);
          const centered = normalizeAndCenterObject(gourmetCake, targetRadius * 0.98, 0.38);
          stagePivot.add(centered);
        } else if (effectiveKind === "phone") {
          const rawPhone = buildPhoneModel();
          const centered = normalizeAndCenterObject(rawPhone, targetRadius * 0.96, -0.28);
          stagePivot.add(centered);
        } else {
          const rawHeadphones = buildHeadphonesModel();
          const centered = normalizeAndCenterObject(rawHeadphones, targetRadius * 0.96, 0.32);
          stagePivot.add(centered);
        }
      } catch (err) {
        console.warn("[ThreeProductViewer] Error cargando modelo 3D, usando respaldo:", err);
        if (!cancelled) {
          const fallback = buildHeadphonesModel();
          const centered = normalizeAndCenterObject(fallback, targetRadius * 0.9, 0.3);
          stagePivot.add(centered);
        }
      } finally {
        if (!cancelled) {
          setLoadingModel(false);
        }
      }
    }

    void mountProduct();

    // TrackballControls -> Full 360° unrestricted rotation around (0, 0, 0)
    let controls: TrackballControls | null = null;
    let userInteracting = false;
    if (mode === "examiner") {
      controls = new TrackballControls(camera, renderer.domElement);
      controls.target.set(0, 0, 0);
      controls.rotateSpeed = 3.1;
      controls.zoomSpeed = 1.2;
      controls.noPan = true;
      controls.minDistance = 1.95;
      controls.maxDistance = 7.2;
      controls.dynamicDampingFactor = 0.14;
      controls.addEventListener("start", () => {
        userInteracting = true;
      });
      controls.update();
      controlsRef.current = controls;
    }

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (mode === "card") {
        stagePivot.rotation.y = t * 0.48;
        stagePivot.position.y = Math.sin(t * 1.6) * 0.035;
        camera.lookAt(0, 0, 0);
      } else {
        if (!userInteracting) {
          stagePivot.rotation.y = Math.sin(t * 0.35) * 0.22;
        }
        if (dustPoints) {
          dustPoints.rotation.y = t * 0.035;
        }
        controls?.update();
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 100);
      const h = Math.max(container.clientHeight, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (mode === "card") {
        camera.lookAt(0, 0, 0);
      }
      controls?.handleResize();
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelled = true;
      loadedSneakerRef.current = null;
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      controls?.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveKind, customGlbUrl, isAsyncAsset, mode]);

  // Live colorway switch on the photorealistic 3D scanned sneaker without reloading canvas
  useEffect(() => {
    if (effectiveKind !== "sneaker" || customGlbUrl || !loadedSneakerRef.current) return;
    const { gltf, root, maxAniso } = loadedSneakerRef.current;
    void applySneakerVariant(gltf, root, sneakerColorway, maxAniso);
  }, [effectiveKind, customGlbUrl, sneakerColorway]);

  // Smooth centered camera angle transitions in Examiner mode
  useEffect(() => {
    if (mode !== "examiner" || !cameraRef.current) return;
    const cam = cameraRef.current;

    const targets: Record<CameraPreset, { x: number; y: number; z: number; upY: number }> = {
      angle: {
        x: 0,
        y: effectiveKind === "cake" && !customGlbUrl ? 1.55 : 0.58,
        z: effectiveKind === "cake" && !customGlbUrl ? 3.7 : 3.95,
        upY: 1,
      },
      front: { x: 0, y: 0.15, z: 4.1, upY: 1 },
      back: { x: 0, y: 0.15, z: -4.1, upY: 1 },
      top: { x: 0, y: 4.1, z: 0.25, upY: 1 },
      bottom: { x: 0, y: -4.1, z: 0.25, upY: 1 },
    };

    const tgt = targets[cameraPreset];
    gsap.to(cam.position, {
      x: tgt.x,
      y: tgt.y,
      z: tgt.z,
      duration: 0.6,
      ease: "power3.out",
      onUpdate: () => {
        cam.up.set(0, tgt.upY, 0);
        cam.lookAt(0, 0, 0);
        if (controlsRef.current) {
          controlsRef.current.target.set(0, 0, 0);
          controlsRef.current.update();
        }
      },
    });
  }, [cameraPreset, effectiveKind, customGlbUrl, mode]);

  return (
    <div className={`relative h-full w-full select-none ${className}`}>
      <div
        ref={mountRef}
        className={`h-full w-full ${
          mode === "examiner" ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      />
      {loadingModel && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rounded-full border border-teal-400/30 bg-slate-950/75 px-3 py-1 text-[11px] font-bold text-teal-300 backdrop-blur">
            Cargando escaneo 3D HD...
          </span>
        </div>
      )}
    </div>
  );
}
