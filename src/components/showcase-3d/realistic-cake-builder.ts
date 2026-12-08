import * as THREE from "three";

/**
 * Deterministic pseudo-random helper so every render produces the exact same gourmet sculpture.
 */
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Procedural 512x512 aerated whipped buttercream bump/roughness map
 * with subtle horizontal palette-knife streaks and micro air pores.
 */
function createButtercreamBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRandom(4021);

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  // Horizontal palette-knife spatula bands
  for (let y = 0; y < size; y++) {
    const wave =
      Math.sin((y / size) * Math.PI * 18) * 14 +
      Math.sin((y / size) * Math.PI * 47) * 6 +
      (rand() - 0.5) * 10;
    const v = Math.max(0, Math.min(255, Math.round(128 + wave)));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }

  // Fine aerated buttercream micro-pores
  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.6;
    const dark = rand() > 0.35;
    ctx.fillStyle = dark ? "rgba(55,55,55,0.28)" : "rgba(215,215,215,0.22)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Procedural brushed metallic silver foil board texture.
 */
function createSilverFoilBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRandom(8812);

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const v = Math.round(110 + rand() * 36);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.28)`;
    ctx.lineWidth = 0.8 + rand() * 1.5;
    ctx.beginPath();
    ctx.moveTo(rand() * size, rand() * size);
    ctx.lineTo(rand() * size, rand() * size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Procedural 1024x1024 photorealistic outer strawberry skin texture (Albedo + Bump)
 * featuring a staggered diamond lattice of golden-yellow achenes (seeds) inside dimples.
 */
function createStrawberrySkinTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  // Rich ripe crimson-to-scarlet vertical gradient (slightly brighter near crown neck)
  const grad = cCtx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#f43f5e");
  grad.addColorStop(0.18, "#dc2626");
  grad.addColorStop(0.65, "#b91c1c");
  grad.addColorStop(1, "#7f1d1d");
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, w, h);

  // Neutral high surface on bump map
  bCtx.fillStyle = "#c8c8c8";
  bCtx.fillRect(0, 0, w, h);

  // Staggered seed dimples + golden achenes
  const rows = 13;
  const cols = 18;
  for (let r = 1; r < rows; r++) {
    const v = r / rows;
    const y = v * h;
    const offset = (r % 2) * 0.5;
    for (let c = 0; c < cols; c++) {
      const u = (c + offset) / cols;
      const x = u * w;

      // Soft recessed pit in bump map
      const pitGrad = bCtx.createRadialGradient(x, y, 1, x, y, 11);
      pitGrad.addColorStop(0, "#262626");
      pitGrad.addColorStop(0.55, "#525252");
      pitGrad.addColorStop(1, "rgba(200,200,200,0)");
      bCtx.fillStyle = pitGrad;
      bCtx.beginPath();
      bCtx.ellipse(x, y, 8.5, 11, 0, 0, Math.PI * 2);
      bCtx.fill();

      // Raised seed ridge inside center of pit
      bCtx.fillStyle = "#f0f0f0";
      bCtx.beginPath();
      bCtx.ellipse(x, y, 2.3, 3.8, 0, 0, Math.PI * 2);
      bCtx.fill();

      // Subtle darker red shadow around dimple in color map
      const shadowGrad = cCtx.createRadialGradient(x, y, 1, x, y, 9);
      shadowGrad.addColorStop(0, "rgba(69, 10, 10, 0.55)");
      shadowGrad.addColorStop(1, "rgba(69, 10, 10, 0)");
      cCtx.fillStyle = shadowGrad;
      cCtx.beginPath();
      cCtx.ellipse(x, y, 7.5, 9.5, 0, 0, Math.PI * 2);
      cCtx.fill();

      // Golden-yellow strawberry achene seed
      cCtx.fillStyle = "#facc15";
      cCtx.beginPath();
      cCtx.ellipse(x, y, 2.2, 3.8, 0, 0, Math.PI * 2);
      cCtx.fill();

      cCtx.fillStyle = "#fef08a";
      cCtx.beginPath();
      cCtx.ellipse(x - 0.5, y - 0.8, 0.9, 1.8, 0, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Procedural sliced interior texture for halved strawberries:
 * crimson outer rim, juicy coral flesh, pale vascular ring, and white core fibers.
 */
function createSlicedStrawberryFaceTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#991b1b";
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Radial flesh gradient from white pith core to ruby outer rim
  const fleshGrad = ctx.createRadialGradient(cx, cy + 15, 8, cx, cy, size * 0.48);
  fleshGrad.addColorStop(0, "#fff1f2");
  fleshGrad.addColorStop(0.22, "#ffe4e6");
  fleshGrad.addColorStop(0.42, "#fda4af");
  fleshGrad.addColorStop(0.68, "#e11d48");
  fleshGrad.addColorStop(0.9, "#be123c");
  fleshGrad.addColorStop(1, "#881337");
  ctx.fillStyle = fleshGrad;
  ctx.fillRect(0, 0, size, size);

  // Delicate white radiating vascular rays
  ctx.strokeStyle = "rgba(255, 241, 242, 0.42)";
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 28, cy + 10 + Math.sin(ang) * 34);
    ctx.quadraticCurveTo(
      cx + Math.cos(ang + 0.08) * 95,
      cy + Math.sin(ang + 0.08) * 110,
      cx + Math.cos(ang) * 175,
      cy + Math.sin(ang) * 190
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sculpted Mocha Buttercream Cylinder with organic palette-knife horizontal ridges.
 */
function buildMochaCakeCylinderGeometry(
  radius: number,
  height: number,
  radialSegs = 144,
  heightSegs = 56
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius * 1.01, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.z);
    if (r > radius * 0.85 && Math.abs(v.y) < height * 0.495) {
      const theta = Math.atan2(v.z, v.x);
      const yNorm = (v.y + height / 2) / height;
      // Gentle irregular hand-spatulated buttercream bands (not uniform stripes)
      const spatulaBand =
        Math.sin(yNorm * Math.PI * 6.5 + Math.sin(theta * 2) * 1.1) * 0.0065 +
        Math.sin(yNorm * Math.PI * 15 + Math.cos(theta * 3) * 0.8) * 0.003 +
        Math.sin(theta * 4 + yNorm * 3) * 0.004;
      // Softly round the top shoulder
      const topShoulder =
        yNorm > 0.88 ? -Math.pow((yNorm - 0.88) / 0.12, 2) * 0.032 : 0;
      const newR = r + spatulaBand + topShoulder;
      v.x = Math.cos(theta) * newR;
      v.z = Math.sin(theta) * newR;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Seamless High-Poly Glossy Dark Chocolate Ganache Pour + Organic Teardrop Drips!
 * Built as one continuous closed-top surface (260 angular x 64 profile steps)
 * so specular reflections wrap smoothly over the cake shoulder and down every drip bead.
 */
function buildSeamlessGanacheDripGeometry(
  cakeRadius: number,
  cakeHeight: number
): THREE.BufferGeometry {
  const angularSegs = 264;
  const topRings = 18;
  const sideSteps = 44;

  // Define 20 organic U-shaped parallel-sided liquid ganache drips around 360°
  const rand = seededRandom(7731);
  const drips: Array<{ angle: number; length: number; width: number }> = [];
  const dripCount = 20;
  for (let k = 0; k < dripCount; k++) {
    const baseAngle = (k / dripCount) * Math.PI * 2;
    const jitter = (rand() - 0.5) * 0.11;
    // Mix long dramatic drips (reaching ~82% down), medium drips, and short collar drips
    const pattern =
      k % 3 === 0
        ? 0.68 + rand() * 0.16
        : k % 3 === 1
          ? 0.38 + rand() * 0.18
          : 0.15 + rand() * 0.11;
    drips.push({
      angle: baseAngle + jitter,
      length: pattern * cakeHeight,
      width: 0.042 + rand() * 0.018,
    });
  }

  function dripDropAtAngle(theta: number): { drop: number; lobePeak: number } {
    // Organic undulating top ganache collar skirt
    const baseSkirt =
      0.078 +
      0.024 * Math.sin(theta * 5 + 0.5) +
      0.016 * Math.cos(theta * 9 - 0.8);
    let extraDrop = 0;
    let lobePeak = 0;

    for (const d of drips) {
      let diff = theta - d.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const norm = Math.abs(diff) / d.width;
      if (norm < 1.0) {
        // Super-ellipse U-shaped liquid stream profile: parallel vertical sides + round droplet bottom!
        const g = Math.pow(1 - Math.pow(norm, 3.4), 0.42);
        if (d.length * g > extraDrop) {
          extraDrop = d.length * g;
          lobePeak = g;
        }
      }
    }
    return { drop: baseSkirt + extraDrop, lobePeak };
  }

  const totalRings = topRings + sideSteps;
  const positions: number[] = [];
  const indices: number[] = [];

  // Center vertex on top of ganache glaze (index 0)
  const topY = cakeHeight / 2 + 0.024;
  positions.push(0, topY, 0);

  for (let rIdx = 1; rIdx <= totalRings; rIdx++) {
    for (let aIdx = 0; aIdx <= angularSegs; aIdx++) {
      const theta = (aIdx / angularSegs) * Math.PI * 2;

      if (rIdx <= topRings) {
        // Top glossy poured chocolate disc out to rounded rim
        const u = rIdx / topRings; // 0 -> 1
        const rad = u * (cakeRadius - 0.012);
        // Slight concentric ganache leveling ripple + smooth bevel near u=1
        const ripple = Math.sin(u * Math.PI * 5 + Math.sin(theta * 3) * 0.5) * 0.003;
        const rimDrop = u > 0.88 ? Math.pow((u - 0.88) / 0.12, 2) * 0.026 : 0;
        const y = topY + ripple - rimDrop;
        positions.push(Math.cos(theta) * rad, y, Math.sin(theta) * rad);
      } else {
        // Side collar + organic vertical drips with teardrop bulbous tips!
        const t = (rIdx - topRings) / sideSteps; // 0 (top shoulder) -> 1 (bottom tip of skirt/drip)
        const { drop, lobePeak } = dripDropAtAngle(theta);

        const yStart = topY - 0.026;
        const y = yStart - t * drop;

        // Outward thickness profile:
        // Thick glossy layer at shoulder, slight necking mid-drip, plump teardrop bead at t ~ 0.86, smooth seal to cake wall at t = 1!
        const shoulderCurve = Math.sin(Math.min(1, t * 4.5) * (Math.PI / 2));
        const neckPinch = 1 - 0.22 * lobePeak * Math.sin(t * Math.PI);
        const teardropBead = lobePeak * 0.026 * Math.exp(-Math.pow((t - 0.86) / 0.11, 2));
        const tipClosure = t > 0.9 ? Math.cos(((t - 0.9) / 0.1) * (Math.PI / 2)) : 1.0;

        const thickness = (0.026 * shoulderCurve * neckPinch + teardropBead) * tipClosure;
        // Follow cake cylinder radius slightly below shoulder so ganache hugs the frosting cleanly
        const wallR = cakeRadius + 0.003;
        const rad = wallR + thickness;

        positions.push(Math.cos(theta) * rad, y, Math.sin(theta) * rad);
      }
    }
  }

  const stride = angularSegs + 1;

  // Fan triangles from center vertex (0) to ring 1
  for (let a = 0; a < angularSegs; a++) {
    const firstRingStart = 1;
    indices.push(0, firstRingStart + a + 1, firstRingStart + a);
  }

  // Quad strips between consecutive rings
  for (let r = 1; r < totalRings; r++) {
    const rowA = 1 + (r - 1) * stride;
    const rowB = 1 + r * stride;
    for (let a = 0; a < angularSegs; a++) {
      const a0 = rowA + a;
      const a1 = rowA + a + 1;
      const b0 = rowB + a;
      const b1 = rowB + a + 1;
      indices.push(a0, a1, b0);
      indices.push(a1, b1, b0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 7-Point Fluted Star-Nozzle Piped Buttercream Rosette Swirl (Wilton 1M Pastry Tip)!
 * Sweeps a sharp star-fluted cross-section along a rising 2.3-turn conical helix
 * ending in a delicate curled whipped peak.
 */
function buildStarPipedRosetteGeometry(): THREE.BufferGeometry {
  const pathSteps = 128;
  const crossSegs = 42;
  const starFlutes = 7;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const centerPts: THREE.Vector3[] = [];
  for (let i = 0; i <= pathSteps; i++) {
    const s = i / pathSteps; // 0 (base coil) -> 1 (whipped peak)
    const turns = 2.35;
    const angle = s * turns * Math.PI * 2;
    // Spiral radius shrinks smoothly toward center peak
    const spiralR = 0.135 * Math.pow(1 - s, 0.82) * (1 + 0.08 * Math.sin(s * Math.PI));
    // Height rises in layered pastry coils then lifts into a central swirl tip
    const y = 0.032 + Math.pow(s, 1.08) * 0.215;
    centerPts.push(
      new THREE.Vector3(Math.cos(angle) * spiralR, y, Math.sin(angle) * spiralR)
    );
  }

  const upVec = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();

  for (let i = 0; i <= pathSteps; i++) {
    const s = i / pathSteps;
    const p = centerPts[i];
    if (i < pathSteps) {
      tangent.subVectors(centerPts[i + 1], p).normalize();
    } else {
      tangent.subVectors(p, centerPts[i - 1]).normalize();
    }

    // Stable Frenet-like frame around Y
    binormal.crossVectors(tangent, upVec);
    if (binormal.lengthSq() < 1e-5) {
      binormal.set(1, 0, 0);
    } else {
      binormal.normalize();
    }
    normal.crossVectors(binormal, tangent).normalize();

    // Tube radius: plump piped ribbon that tapers cleanly to 0 at tip (s = 1)
    const baseTaper = s < 0.06 ? 0.55 + (s / 0.06) * 0.45 : 1.0;
    const tipTaper = Math.pow(1 - s, 0.62);
    const tubeR = 0.056 * baseTaper * tipTaper;

    for (let j = 0; j <= crossSegs; j++) {
      const phi = (j / crossSegs) * Math.PI * 2;
      // Sharp fluted star ridges (abs-sharpened cosine gives crisp pastry nozzle fins!)
      const twist = s * 5.2;
      const starWave = Math.cos(starFlutes * (phi + twist));
      const sharpRidge = Math.sign(starWave) * Math.pow(Math.abs(starWave), 0.65);
      const r = tubeR * (1 + 0.34 * sharpRidge);

      const vx = p.x + (normal.x * Math.cos(phi) + binormal.x * Math.sin(phi)) * r;
      const vy = p.y + (normal.y * Math.cos(phi) + binormal.y * Math.sin(phi)) * r;
      const vz = p.z + (normal.z * Math.cos(phi) + binormal.z * Math.sin(phi)) * r;

      positions.push(vx, vy, vz);
      uvs.push(s * 4, j / crossSegs);
    }
  }

  const ringStride = crossSegs + 1;
  for (let i = 0; i < pathSteps; i++) {
    const rA = i * ringStride;
    const rB = (i + 1) * ringStride;
    for (let j = 0; j < crossSegs; j++) {
      indices.push(rA + j, rB + j, rA + j + 1);
      indices.push(rA + j + 1, rB + j, rB + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Heart-shaped whole Strawberry geometry (high-res lathe with natural slight organic fullness).
 */
function buildWholeStrawberryGeometry(): THREE.BufferGeometry {
  const latSegs = 40;
  const lonSegs = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= latSegs; i++) {
    const v = i / latSegs; // 0 (top stem dimple) -> 1 (bottom berry tip)
    // Authentic strawberry silhouette: inward dimple at v=0, broad plump shoulder at v=0.26, rounded taper to v=1
    let r: number;
    let y: number;
    if (v < 0.08) {
      const t = v / 0.08;
      r = 0.015 + t * 0.075;
      y = 0.105 + Math.sin(t * Math.PI * 0.5) * 0.015;
    } else {
      const t = (v - 0.08) / 0.92; // 0 -> 1 down the berry body
      // Heart-berry curve
      r = 0.128 * Math.sin(Math.pow(t, 0.56) * Math.PI) + 0.09 * Math.exp(-t * 6.5);
      y = 0.12 - t * 0.255;
    }

    for (let j = 0; j <= lonSegs; j++) {
      const u = j / lonSegs;
      const theta = u * Math.PI * 2;
      // Subtle 3-lobed natural berry fullness so it isn't machine-perfectly round
      const organic = 1 + 0.035 * Math.cos(theta * 3 + 0.4) + 0.02 * Math.sin(theta * 2);
      const rad = r * organic;
      positions.push(Math.cos(theta) * rad, y, Math.sin(theta) * rad);
      uvs.push(u, v);
    }
  }

  const stride = lonSegs + 1;
  for (let i = 0; i < latSegs; i++) {
    const rA = i * stride;
    const rB = (i + 1) * stride;
    for (let j = 0; j < lonSegs; j++) {
      indices.push(rA + j, rA + j + 1, rB + j);
      indices.push(rA + j + 1, rB + j + 1, rB + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curled green strawberry calyx (7 individual curved green sepal leaves + tiny stem).
 */
function buildStrawberryCalyxGroup(leafMat: THREE.Material): THREE.Group {
  const calyx = new THREE.Group();

  // Single curved sepal leaf geometry
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.026, 0.035, 0.016, 0.085);
  leafShape.quadraticCurveTo(0, 0.115, 0, 0.122);
  leafShape.quadraticCurveTo(0, 0.115, -0.016, 0.085);
  leafShape.quadraticCurveTo(-0.026, 0.035, 0, 0);

  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);
  // Arch and curl the leaf tip upward slightly
  const pos = leafGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ly = pos.getY(i);
    const t = ly / 0.122;
    const archZ = Math.sin(t * Math.PI) * 0.012 - Math.pow(t, 2.6) * 0.024;
    pos.setZ(i, archZ);
  }
  leafGeo.computeVertexNormals();

  const leafCount = 7;
  for (let k = 0; k < leafCount; k++) {
    const ang = (k / leafCount) * Math.PI * 2;
    const leafPivot = new THREE.Group();
    leafPivot.rotation.y = ang;

    const leafMesh = new THREE.Mesh(leafGeo, leafMat);
    leafMesh.rotation.x = Math.PI * 0.44 + (k % 2) * 0.08;
    leafMesh.scale.setScalar(0.88 + (k % 3) * 0.1);
    leafPivot.add(leafMesh);
    calyx.add(leafPivot);
  }

  // Tiny fresh green stem in center
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.012, 0.048, 10),
    leafMat
  );
  stem.position.y = 0.022;
  stem.rotation.z = 0.18;
  calyx.add(stem);

  return calyx;
}

/**
 * Halved Strawberry (flat glossy sliced interior face + rounded seeded back).
 */
function buildHalvedStrawberryGroup(
  skinMat: THREE.Material,
  fleshMat: THREE.Material,
  leafMat: THREE.Material
): THREE.Group {
  const halfGroup = new THREE.Group();

  // Half-lathe outer skin (0..PI)
  const latSegs = 32;
  const lonSegs = 26;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const rimPoints: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= latSegs; i++) {
    const v = i / latSegs;
    const t = v;
    const r = 0.124 * Math.sin(Math.pow(t, 0.54) * Math.PI) + 0.075 * Math.exp(-t * 6.5);
    const y = 0.115 - t * 0.245;
    rimPoints.push({ x: r, y });

    for (let j = 0; j <= lonSegs; j++) {
      const u = j / lonSegs;
      const theta = u * Math.PI; // Back dome z >= 0
      positions.push(Math.cos(theta) * r, y, -Math.sin(theta) * r * 0.92);
      uvs.push(u * 0.5, v);
    }
  }

  const stride = lonSegs + 1;
  for (let i = 0; i < latSegs; i++) {
    const rA = i * stride;
    const rB = (i + 1) * stride;
    for (let j = 0; j < lonSegs; j++) {
      indices.push(rA + j, rB + j, rA + j + 1);
      indices.push(rA + j + 1, rB + j, rB + j + 1);
    }
  }

  const backGeo = new THREE.BufferGeometry();
  backGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  backGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  backGeo.setIndex(indices);
  backGeo.computeVertexNormals();
  halfGroup.add(new THREE.Mesh(backGeo, skinMat));

  // Flat glossy cut face at z = 0
  const cutShape = new THREE.Shape();
  cutShape.moveTo(0, rimPoints[0].y);
  for (let i = 0; i < rimPoints.length; i++) {
    cutShape.lineTo(rimPoints[i].x, rimPoints[i].y);
  }
  for (let i = rimPoints.length - 1; i >= 0; i--) {
    cutShape.lineTo(-rimPoints[i].x, rimPoints[i].y);
  }
  cutShape.closePath();

  const cutGeo = new THREE.ShapeGeometry(cutShape, 24);
  const cPos = cutGeo.attributes.position;
  const cUvs = new Float32Array(cPos.count * 2);
  for (let i = 0; i < cPos.count; i++) {
    cUvs[i * 2] = (cPos.getX(i) + 0.14) / 0.28;
    cUvs[i * 2 + 1] = (cPos.getY(i) + 0.14) / 0.28;
  }
  cutGeo.setAttribute("uv", new THREE.BufferAttribute(cUvs, 2));
  halfGroup.add(new THREE.Mesh(cutGeo, fleshMat));

  // Half green leafy crown at top
  const crown = buildStrawberryCalyxGroup(leafMat);
  crown.position.set(0, 0.115, -0.015);
  crown.scale.setScalar(0.85);
  halfGroup.add(crown);

  return halfGroup;
}

/**
 * Irregular fractured gourmet dark chocolate chunk geometry.
 */
function buildChocolateChunkGeometry(seed: number, scale = 1): THREE.BufferGeometry {
  const rand = seededRandom(seed);
  const pts: THREE.Vector2[] = [];
  const corners = 5 + Math.floor(rand() * 2);
  for (let i = 0; i < corners; i++) {
    const ang = (i / corners) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const rad = (0.075 + rand() * 0.055) * scale;
    pts.push(new THREE.Vector2(Math.cos(ang) * rad, Math.sin(ang) * rad));
  }
  const shape = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: (0.024 + rand() * 0.016) * scale,
    bevelEnabled: true,
    bevelThickness: 0.004 * scale,
    bevelSize: 0.004 * scale,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Builds the complete Ultra-Realistic Mocha Buttercream + Dark Chocolate Ganache Drip
 * + Star-Piped Rosettes + Chocolate Chunks/Sticks + Fresh Strawberries 3D Cake!
 */
export function buildMasterpieceChocolateStrawberryCake(): THREE.Group {
  const cakeGroup = new THREE.Group();
  const rand = seededRandom(202612);

  const cakeRadius = 1.06;
  const cakeHeight = 0.94;

  const buttercreamBump = createButtercreamBumpTexture();
  const foilBump = createSilverFoilBumpTexture();
  const berrySkinTex = createStrawberrySkinTextures();
  const slicedFleshTex = createSlicedStrawberryFaceTexture();

  // 1. Metallic Brushed Silver Pastry Foil Cake Board (matching the reference photo!)
  const silverBoardMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe2ea,
    metalness: 0.92,
    roughness: 0.24,
    bumpMap: foilBump,
    bumpScale: 0.0025,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  });
  const silverBoard = new THREE.Mesh(
    new THREE.CylinderGeometry(1.31, 1.29, 0.036, 96),
    silverBoardMat
  );
  silverBoard.position.y = -cakeHeight / 2 - 0.018;
  cakeGroup.add(silverBoard);

  // Subtle crimped silver rim ring around board
  const boardRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.018, 16, 96),
    silverBoardMat
  );
  boardRim.rotation.x = Math.PI / 2;
  boardRim.position.y = -cakeHeight / 2 - 0.016;
  cakeGroup.add(boardRim);

  // 2. Whipped Mocha / Milk-Chocolate Buttercream Frosted Cake Body
  const mochaButtercreamMat = new THREE.MeshPhysicalMaterial({
    color: 0x845236,
    roughness: 0.64,
    metalness: 0.01,
    bumpMap: buttercreamBump,
    bumpScale: 0.007,
    sheen: 0.22,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0xc6926e),
    envMapIntensity: 0.55,
  });
  const cakeBodyMesh = new THREE.Mesh(
    buildMochaCakeCylinderGeometry(cakeRadius, cakeHeight),
    mochaButtercreamMat
  );
  cakeGroup.add(cakeBodyMesh);

  // 3. Seamless Ultra-Glossy Dark Chocolate Ganache Pour + Teardrop Drips!
  const glossyGanacheMat = new THREE.MeshPhysicalMaterial({
    color: 0x150602,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    ior: 1.52,
    envMapIntensity: 0.72,
  });
  const ganacheMesh = new THREE.Mesh(
    buildSeamlessGanacheDripGeometry(cakeRadius, cakeHeight),
    glossyGanacheMat
  );
  cakeGroup.add(ganacheMesh);

  // 4. Rich Ring of Chopped Dark Chocolate Shavings & Curls around the Silver Board Base
  const temperedDarkChocoMat = new THREE.MeshPhysicalMaterial({
    color: 0x241008,
    roughness: 0.32,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });

  const baseShavingGeos = [
    buildChocolateChunkGeometry(101, 0.42),
    buildChocolateChunkGeometry(202, 0.34),
    new THREE.CylinderGeometry(0.022, 0.022, 0.095, 10, 1, true, 0, Math.PI * 1.45),
  ];
  baseShavingGeos[2].computeVertexNormals();

  // Double-sided material for hollow chocolate curls
  const curlChocoMat = temperedDarkChocoMat.clone();
  curlChocoMat.side = THREE.DoubleSide;

  const baseCrumbCount = 175;
  for (let i = 0; i < baseCrumbCount; i++) {
    const ang = (i / baseCrumbCount) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    const r = cakeRadius + 0.025 + rand() * 0.175;
    const isCurl = i % 3 === 0;
    const piece = new THREE.Mesh(
      isCurl ? baseShavingGeos[2] : baseShavingGeos[i % 2],
      isCurl ? curlChocoMat : temperedDarkChocoMat
    );
    piece.position.set(
      Math.cos(ang) * r,
      -cakeHeight / 2 + 0.014 + rand() * 0.03,
      Math.sin(ang) * r
    );
    piece.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    piece.scale.setScalar(0.75 + rand() * 0.55);
    cakeGroup.add(piece);
  }

  // 5. Ring of 10 Fluted Star-Tip Piped Mocha Buttercream Rosettes on Top!
  const rosetteButtercreamMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f5939,
    roughness: 0.54,
    metalness: 0.01,
    bumpMap: buttercreamBump,
    bumpScale: 0.0045,
    sheen: 0.25,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xd4a380),
    envMapIntensity: 0.6,
  });
  const sharedRosetteGeo = buildStarPipedRosetteGeometry();
  const rosetteCount = 10;
  const rosetteRingRadius = 0.74;
  const topSurfaceY = cakeHeight / 2 + 0.015;

  for (let i = 0; i < rosetteCount; i++) {
    const ang = (i / rosetteCount) * Math.PI * 2;
    const rx = Math.cos(ang) * rosetteRingRadius;
    const rz = Math.sin(ang) * rosetteRingRadius;

    const rosette = new THREE.Mesh(sharedRosetteGeo, rosetteButtercreamMat);
    rosette.position.set(rx, topSurfaceY, rz);
    rosette.rotation.y = -ang + i * 0.6;
    const sc = 1.06 + (i % 2) * 0.06;
    rosette.scale.set(sc, sc * 1.05, sc);
    cakeGroup.add(rosette);

    // Sprinkle 5 tiny dark chocolate flakes directly onto each piped rosette's ridges (just like the photo!)
    for (let f = 0; f < 5; f++) {
      const fAng = rand() * Math.PI * 2;
      const fRad = 0.04 + rand() * 0.09;
      const flake = new THREE.Mesh(baseShavingGeos[1], temperedDarkChocoMat);
      flake.position.set(
        rx + Math.cos(fAng) * fRad,
        topSurfaceY + 0.06 + rand() * 0.13,
        rz + Math.sin(fAng) * fRad
      );
      flake.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      flake.scale.setScalar(0.45 + rand() * 0.35);
      cakeGroup.add(flake);
    }
  }

  // 6. Photorealistic Whole & Halved Fresh Strawberries ("pero con fresas")!
  const strawberrySkinMat = new THREE.MeshPhysicalMaterial({
    map: berrySkinTex.map,
    bumpMap: berrySkinTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.22,
    metalness: 0.01,
    clearcoat: 0.88,
    clearcoatRoughness: 0.13,
    sheen: 0.18,
    sheenColor: new THREE.Color(0xffcbd1),
  });

  const strawberryFleshMat = new THREE.MeshPhysicalMaterial({
    map: slicedFleshTex,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });

  const freshLeafMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });

  const sharedBerryGeo = buildWholeStrawberryGeometry();

  function createWholeStrawberry(): THREE.Group {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(sharedBerryGeo, strawberrySkinMat));
    const calyx = buildStrawberryCalyxGroup(freshLeafMat);
    calyx.position.y = 0.115;
    g.add(calyx);
    return g;
  }

  // Place 6 plump whole strawberries crowning the center and nestled prominently among the rosettes
  const wholeStrawberrySpots: Array<{
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rz: number;
    scale: number;
  }> = [
    { x: 0.0, y: topSurfaceY + 0.19, z: 0.04, rx: 0.25, ry: 0.3, rz: -0.18, scale: 1.28 },
    { x: 0.36, y: topSurfaceY + 0.165, z: 0.28, rx: 0.42, ry: -0.5, rz: 0.28, scale: 1.15 },
    { x: -0.36, y: topSurfaceY + 0.165, z: 0.28, rx: 0.4, ry: 0.9, rz: -0.32, scale: 1.15 },
    { x: 0.38, y: topSurfaceY + 0.16, z: -0.24, rx: -0.38, ry: 2.1, rz: 0.25, scale: 1.12 },
    { x: -0.38, y: topSurfaceY + 0.16, z: -0.24, rx: -0.36, ry: -2.0, rz: -0.26, scale: 1.12 },
    { x: 0.0, y: topSurfaceY + 0.165, z: -0.4, rx: -0.45, ry: 3.1, rz: 0.12, scale: 1.14 },
  ];

  for (const sp of wholeStrawberrySpots) {
    const berry = createWholeStrawberry();
    berry.position.set(sp.x, sp.y, sp.z);
    berry.rotation.set(sp.rx, sp.ry, sp.rz);
    berry.scale.setScalar(sp.scale);
    cakeGroup.add(berry);
  }

  // Place 5 glossy freshly-halved strawberries showing their juicy ruby-white interior!
  for (let h = 0; h < 5; h++) {
    const ang = (h / 5) * Math.PI * 2 + 0.35;
    const rad = 0.5;
    const halfBerry = buildHalvedStrawberryGroup(
      strawberrySkinMat,
      strawberryFleshMat,
      freshLeafMat
    );
    halfBerry.position.set(
      Math.cos(ang) * rad,
      topSurfaceY + 0.135,
      Math.sin(ang) * rad
    );
    // Tilt each halved strawberry outward at an appetizing angle so its glossy sliced face gleams
    halfBerry.rotation.y = -ang + Math.PI / 2;
    halfBerry.rotation.x = -0.48;
    halfBerry.rotation.z = (h % 2 === 0 ? 1 : -1) * 0.16;
    halfBerry.scale.setScalar(1.08);
    cakeGroup.add(halfBerry);
  }

  // 7. Gourmet Broken Dark Chocolate Chunks & 2 Rolled Dark Chocolate Wafer Sticks (just like the reference photo!)
  for (let c = 0; c < 14; c++) {
    const chunkGeo = buildChocolateChunkGeometry(500 + c * 17, 1.05);
    const chunk = new THREE.Mesh(chunkGeo, temperedDarkChocoMat);
    const ang = (c / 14) * Math.PI * 2 + rand() * 0.35;
    const rad = 0.14 + rand() * 0.36;
    chunk.position.set(
      Math.cos(ang) * rad,
      topSurfaceY + 0.045 + rand() * 0.075,
      Math.sin(ang) * rad
    );
    chunk.rotation.set(
      0.35 + rand() * 0.8,
      rand() * Math.PI * 2,
      (rand() - 0.5) * 0.7
    );
    cakeGroup.add(chunk);
  }

  // Two twin-rolled dark chocolate wafer sticks / batons rising artistically on opposite sides (exact nod to reference image!)
  const stickPositions = [
    { x: -0.56, z: 0.16, tiltX: -0.14, tiltZ: 0.19 },
    { x: 0.56, z: -0.15, tiltX: 0.12, tiltZ: -0.21 },
  ];
  for (const st of stickPositions) {
    const batonGroup = new THREE.Group();
    [-0.022, 0.022].forEach((offset) => {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.42, 20),
        temperedDarkChocoMat
      );
      tube.position.x = offset;
      batonGroup.add(tube);
    });
    batonGroup.position.set(st.x, topSurfaceY + 0.19, st.z);
    batonGroup.rotation.set(st.tiltX, 0.35, st.tiltZ);
    cakeGroup.add(batonGroup);
  }

  return cakeGroup;
}
