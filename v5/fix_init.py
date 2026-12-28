p='app.js'
s=open(p,encoding='utf-8').read()
# reduce waitFonts timeout 2000 -> 800
s=s.replace('    new Promise((r) => setTimeout(r, 2000)),', '    new Promise((r) => setTimeout(r, 800)),', 1)
# find initScene start
start=s.index('async function initScene() {')
end=s.index('// ---------- 5. Liquid-ink Signature Animation ----------')
new_init='''async function initScene() {
  setLoad(0.05);
  // ---- Phase 0: start ALL fetches in parallel immediately ----
  const portraitPromise = loadImage("assets/portrait-cutout.webp");
  const haloPromise = loadGLB("assets/models/portrait_halo.glb");
  const chipPromise = isMobile ? Promise.resolve(null) : loadGLB("assets/models/icon_chip.glb");
  const cardPromise = loadGLB("assets/models/card_frame.glb");
  const corePromise = loadGLB("assets/models/ai_core.glb");
  const gatePromise = loadGLB("assets/models/tunnel_gate.glb");
  const loadedLogos = {};
  const logosPromise = Promise.allSettled(BRAND_TILES.map(async (b) => {
    try { loadedLogos[b.logo] = await loadImage(b.logo); } catch {}
  }));
  const fontsPromise = waitFonts();

  // ---- Phase 1: Hero Ready (dismiss loader ASAP) ----
  const portraitImg = await portraitPromise;
  setLoad(0.35);

  const halfH = Math.tan(THREE.MathUtils.degToRad(FOV * 0.5)) * CAM_Z;
  const pAspect = portraitImg.naturalWidth / portraitImg.naturalHeight || 0.8;
  const maxPW = halfH * (innerWidth / innerHeight) * 2 * 0.92;
  let pViewH = halfH * 1.92;
  let pViewW = pViewH * pAspect;
  if (pViewW > maxPW) { pViewW = maxPW; pViewH = pViewW / pAspect; }
  const pTex = new THREE.Texture(portraitImg);
  pTex.minFilter = THREE.LinearFilter;
  pTex.magFilter = THREE.LinearFilter;
  pTex.needsUpdate = true;
  portraitMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { uTex: { value: pTex }, uMix: { value: 0 }, uSoft: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uMix; uniform float uSoft; varying vec2 vUv; void main() { vec4 tex = texture2D(uTex, vUv); float bottomFade = smoothstep(0.0, 0.14, vUv.y); float scrollFade = 1.0 - smoothstep(0.0, 0.42, uMix); float a = tex.a * bottomFade * scrollFade; if (a < 0.01) discard; vec3 col = pow(tex.rgb, vec3(0.96)) * 1.05; col *= mix(1.0, 0.65, uSoft); gl_FragColor = vec4(col, a); }`,
  });
  const coreAccent = currentTheme === "light" ? 0x087f94 : 0x2fd4e4;
  portraitRimMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { uTex: { value: pTex }, uMix: { value: 0 }, uColor: { value: new THREE.Color(coreAccent) } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uMix; uniform vec3 uColor; varying vec2 vUv; void main() { float a = texture2D(uTex, vUv).a; float bottomFade = smoothstep(0.0, 0.16, vUv.y); float scrollFade = 1.0 - smoothstep(0.0, 0.36, uMix); float outA = a * bottomFade * scrollFade * 0.28; if (outA < 0.01) discard; gl_FragColor = vec4(uColor, outA); }`,
  });
  portraitRim = new THREE.Mesh(new THREE.PlaneGeometry(pViewW * 1.03, pViewH * 1.03), portraitRimMat);
  portraitRim.position.set(0, -0.02 * pViewH, -16);
  portraitRim.renderOrder = 9;
  fieldGroup.add(portraitRim);

  portraitPlane = new THREE.Mesh(new THREE.PlaneGeometry(pViewW, pViewH), portraitMat);
  portraitPlane.position.set(0, -0.02 * pViewH, 0);
  portraitPlane.renderOrder = 10;
  fieldGroup.add(portraitPlane);

  // Sculpted halo (non-blocking)
  haloPromise.then((haloGltf) => {
    if (!haloGltf) return;
    const haloScale = Math.min(pViewW, pViewH) / 118;
    portraitHalo = haloGltf.scene.clone(true);
    portraitHalo.scale.setScalar(haloScale);
    portraitHalo.position.set(0, -0.02 * pViewH, -24);
    portraitHaloMats = [];
    portraitHalo.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const cloned = obj.material.clone();
        cloned.transparent = true;
        cloned.depthWrite = false;
        const isAccent = (obj.material.name || "").includes("Accent");
        if (isAccent) { cloned.color.setHex(coreAccent); if (cloned.emissive) cloned.emissive.setHex(coreAccent); }
        obj.material = cloned;
        obj.renderOrder = 8;
        portraitHaloMats.push({ mat: cloned, maxOp: isAccent ? 0.85 : 0.72, isAccent });
      }
    });
    fieldGroup.add(portraitHalo);
  });

  buildFlightRail();
  setLoad(1);
  requestAnimationFrame(() => {
    loaderEl.classList.add("done");
    animateSignature();
    applyInitialQuery();
  });

  // ---- Phase 2: Background Corridor Build ----
  await Promise.all([logosPromise, chipPromise, cardPromise, corePromise, gatePromise, fontsPromise]);
  savedLogos = loadedLogos;
  lastAtlasTheme = currentTheme;

  // atlas
  const atlasTex = buildAtlas(loadedLogos, currentTheme);
  // dust / env already done at startup; just ensure env
  // cloud mesh
  const portraitCells = samplePortrait(portraitImg);
  const tunnelCells = buildTunnelCells(isMobile ? 260 : 440);
  const allCells = portraitCells.concat(tunnelCells);

  let planeGeo = null;
  const chipGltf = isMobile ? null : await chipPromise;
  if (!isMobile && chipGltf) {
    chipGltf.scene.traverse((obj) => {
      if (!planeGeo && obj.isMesh && obj.geometry) {
        planeGeo = obj.geometry.clone();
        planeGeo.center();
        const uvAttr = planeGeo.getAttribute("uv");
        if (uvAttr) {
          for (let i = 0; i < uvAttr.count; i++) uvAttr.setY(i, 1 - uvAttr.getY(i));
          uvAttr.needsUpdate = true;
        }
      }
    });
  }
  if (!planeGeo) planeGeo = new THREE.BoxGeometry(1, 1, 0.14);
  const count = allCells.length;
  const aTile = new Float32Array(count);
  const aTint = new Float32Array(count * 3);
  const aLum = new Float32Array(count);
  const aTunnel = new Float32Array(count);
  const dummy = new THREE.Object3D();
  cloudMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uAtlas: { value: atlasTex }, uGrid: { value: GRID }, uMix: { value: 0 }, uSoft: { value: 0 }, uProgress: { value: 0 } },
    vertexShader: `attribute float aTile; attribute vec3 aTint; attribute float aLum; attribute float aTunnel; uniform float uGrid; uniform float uMix; uniform float uProgress; varying vec2 vUv; varying vec2 vLocal; varying vec3 vTint; varying float vLum; varying float vFade; varying float vTunnel; varying float vIsSide; varying float vShade; varying float vNearBlur; varying float vBias; void main() { vec4 wp = instanceMatrix * vec4(position, 1.0); float expand = 1.0 + uProgress * uProgress * 1.55 * aTunnel; wp.xy *= expand; vec4 mv = viewMatrix * modelMatrix * wp; float d = -mv.z; float s = length(instanceMatrix[1].xyz); vFade = smoothstep(s * 0.9, s * 2.8, d) * (1.0 - smoothstep(420.0, 980.0, d)); vFade *= mix(1.0, smoothstep(0.08, 0.48, uMix), aTunnel); vNearBlur = 1.0 - smoothstep(16.0, 110.0, d); vBias = vNearBlur * 4.8; float gx = mod(aTile, uGrid); float gy = floor(aTile / uGrid); vec2 pad = vec2(0.02 + vNearBlur * 0.04); vec2 inset = mix(pad, 1.0 - pad, uv); vUv = vec2((gx + inset.x) / uGrid, 1.0 - (gy + 1.0 - inset.y) / uGrid); vLocal = uv; vTint = aTint; vLum = aLum; vTunnel = aTunnel; vIsSide = abs(normal.z) < 0.5 ? 1.0 : 0.0; vec3 nrm = normalize(mat3(modelMatrix * instanceMatrix) * normal); vShade = 0.65 + 0.35 * max(dot(nrm, normalize(vec3(0.4, 0.7, 1.0))), 0.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uAtlas; uniform float uMix; uniform float uSoft; varying vec2 vUv; varying vec2 vLocal; varying vec3 vTint; varying float vLum; varying float vFade; varying float vTunnel; varying float vIsSide; varying float vShade; varying float vNearBlur; varying float vBias; void main() { vec2 q = abs(vLocal - 0.5) - vec2(0.5 - 0.14); float dist = length(max(q, 0.0)) - 0.14; float feather = 0.02 + vNearBlur * 0.18; float roundMask = mix(1.0 - smoothstep(-feather, feather, dist), 1.0, vIsSide); float alpha = roundMask * vFade * (1.0 - vNearBlur * 0.35); alpha *= mix(smoothstep(0.04, 0.36, uMix), 1.0, vTunnel); if (alpha < 0.02) discard; vec3 tex = texture2D(uAtlas, vUv, vBias).rgb; vec3 texMod = mix(vec3(1.0), tex * 1.35, 0.38); vec3 portraitCol = vTint * texMod * (0.55 + 0.65 * vLum); vec3 faceCol = mix(portraitCol, tex * 0.96, clamp(uMix * 1.45 + vTunnel, 0.0, 1.0)); vec3 sideCol = mix(faceCol * 0.55, vec3(0.18, 0.83, 0.89), 0.32) * vShade; vec3 col = mix(faceCol * (0.82 + 0.18 * vShade), sideCol, vIsSide); col *= mix(1.0, 0.42, uSoft); gl_FragColor = vec4(col, alpha); }`,
  });
  for (let i = 0; i < count; i++) {
    const c = allCells[i];
    dummy.position.set(c.x, c.y, c.z);
    if (c.isTunnel) {
      dummy.rotation.set((rand() - 0.5) * 0.46, (rand() - 0.5) * 0.58, (rand() - 0.5) * 0.24);
      dummy.scale.set(c.s * 1.06, c.s * 0.96, c.s * 1.0);
    } else {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(c.s * 1.06, c.s * 0.96, c.s * 0.6);
    }
    dummy.updateMatrix();
    cloudMesh.setMatrixAt(i, dummy.matrix);
    aTile[i] = c.tile;
    aTint[i * 3] = c.r;
    aTint[i * 3 + 1] = c.g;
    aTint[i * 3 + 2] = c.b;
    aLum[i] = c.lum;
    aTunnel[i] = c.isTunnel;
  }
  cloudMesh.instanceMatrix.needsUpdate = true;
  planeGeo.setAttribute("aTile", new THREE.InstancedBufferAttribute(aTile, 1));
  planeGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(aTint, 3));
  planeGeo.setAttribute("aLum", new THREE.InstancedBufferAttribute(aLum, 1));
  planeGeo.setAttribute("aTunnel", new THREE.InstancedBufferAttribute(aTunnel, 1));
  cloudMesh.visible = false;
  fieldGroup.add(cloudMesh);

  // network lines
  const builtLinks = buildTunnelLinks(tunnelCells);
  networkLines = builtLinks.lines;
  networkMat = builtLinks.mat;
  fieldGroup.add(networkLines);

  // core group
  const coreGltf = await corePromise;
  coreLight.position.set(0, 0, CORE_Z + 32);
  coreGroup = new THREE.Group();
  coreGroup.position.set(0, 0, CORE_Z);
  coreGroup.visible = false;
  coreMats = [];
  coreSats = [];
  if (coreGltf) {
    const coreScene = coreGltf.scene.clone(true);
    coreScene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mat = obj.material.clone();
        mat.transparent = true;
        mat.depthWrite = false;
        const mname = mat.name || "";
        const isAccent = mname.includes("Crystal") || mname.includes("Ring") || mname.includes("Sat");
        if (isAccent) { mat.color.setHex(coreAccent); if (mat.emissive) mat.emissive.setHex(coreAccent); }
        obj.material = mat;
        const maxOp = mname.includes("Crystal") ? 0.92 : mname.includes("Sat") ? 0.95 : mname.includes("Ring") ? 0.78 : 0.85;
        coreMats.push({ mat, maxOp, isAccent });
      }
      if (obj.name === "CoreCrystal") coreInner = obj;
      else if (obj.name === "CoreCage") coreShell = obj;
      else if (obj.name === "CoreRing1") coreRing1 = obj;
      else if (obj.name === "CoreRing2") coreRing2 = obj;
      else if (obj.name === "CoreRing3") coreRing3 = obj;
      else if (obj.name && obj.name.startsWith("CoreSat")) coreSats.push(obj);
    });
    coreGroup.add(coreScene);
  }
  fieldGroup.add(coreGroup);

  // tunnel gates
  const gateGltf = await gatePromise;
  tunnelGates = [];
  if (gateGltf) {
    const gateCount = 7;
    const gStartZ = LANE_START_Z + 45;
    const gEndZ = CORE_Z + 65;
    for (let i = 0; i < gateCount; i++) {
      const t = gateCount > 1 ? i / (gateCount - 1) : 0;
      const gz = THREE.MathUtils.lerp(gStartZ, gEndZ, t);
      const gate = gateGltf.scene.clone(true);
      gate.position.set(0, 0, gz);
      gate.rotation.z = (i % 2 === 0 ? 1 : -1) * (i * 0.24);
      const mats = [];
      gate.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mat = obj.material.clone();
          mat.transparent = true;
          mat.depthWrite = false;
          const isAccent = (mat.name || "").includes("Accent");
          if (isAccent) { mat.color.setHex(coreAccent); if (mat.emissive) mat.emissive.setHex(coreAccent); }
          obj.material = mat;
          mats.push({ mat, maxOp: isAccent ? 0.72 : 0.42, isAccent });
        }
      });
      gate.visible = false;
      fieldGroup.add(gate);
      tunnelGates.push({ group: gate, mats, baseZ: gz, baseRotZ: gate.rotation.z, speed: (i % 2 === 0 ? 1 : -1) * (0.00009 + i * 0.000012) });
    }
  }

  // dust
  const builtDust = buildDepthDust(isMobile ? 260 : 520, CORE_Z - 60, 60);
  dustPoints = builtDust.pts;
  dustMat = builtDust.mat;
  dustBounds = { zMin: builtDust.zMin, zMax: builtDust.zMax };
  fieldGroup.add(dustPoints);

  // cards
  const cardGltf = await cardPromise;
  const screenGeo = new THREE.PlaneGeometry(45.4, 33.9);
  const fallbackCardGeo = new THREE.BoxGeometry(46, 34.5, 2.2);
  for (let i = 0; i < WORKS.length; i++) {
    const rawWork = WORKS[i];
    const work = localizeWork(rawWork, currentLang);
    const tex = drawWorkCardTexture(work, loadedLogos);
    const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, toneMapped: false });
    const z = LANE_START_Z - i * LANE_STEP;
    const x = i === 0 ? 0 : Math.sin(i * 1.45) * 18;
    const y = i === 0 ? 1.5 : Math.cos(i * 1.15) * 8;
    const meta = { work, index: i, baseX: x, baseY: y, baseZ: z, baseScale: 1, hoverBoost: 0, faceMat, frameMats: [] };
    let cardObj;
    if (cardGltf) {
      cardObj = new THREE.Group();
      const frame = cardGltf.scene.clone(true);
      const trimColor = new THREE.Color(work.accent.glow);
      frame.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mat = obj.material.clone();
          mat.transparent = true;
          const mname = mat.name || "";
          if (mname.includes("Accent")) { mat.color.copy(trimColor); if (mat.emissive) mat.emissive.copy(trimColor); meta.frameMats.push({ mat, maxOp: 0.95, isAccent: true }); }
          else { meta.frameMats.push({ mat, maxOp: 0.96, isAccent: false }); }
          obj.material = mat;
          obj.userData = meta;
        }
      });
      cardObj.add(frame);
      const frontScreen = new THREE.Mesh(screenGeo, faceMat);
      frontScreen.position.z = 1.02;
      frontScreen.userData = meta;
      const backScreen = new THREE.Mesh(screenGeo, faceMat);
      backScreen.position.z = -1.02;
      backScreen.rotation.y = Math.PI;
      backScreen.userData = meta;
      cardObj.add(frontScreen, backScreen);
    } else {
      const edgeColor = new THREE.Color(work.accent.glow).multiplyScalar(0.55);
      const edgeMat = new THREE.MeshBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.9 });
      meta.frameMats.push({ mat: edgeMat, maxOp: 0.92, isAccent: true });
      cardObj = new THREE.Mesh(fallbackCardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]);
    }
    cardObj.position.set(x, y, z);
    cardObj.userData = meta;
    fieldGroup.add(cardObj);
    laneMeshes.push(cardObj);
    laneMeta.push({ work, mesh: cardObj, z });
    if (i % 3 === 2) await new Promise((r) => requestAnimationFrame(r));
  }
  updateLaneLayout();

  // re-run deep link if needed
  applyInitialQuery();
}

'''
s=s[:start]+new_init+s[end:]
open(p,'w',encoding='utf-8').write(s)
print('done')
