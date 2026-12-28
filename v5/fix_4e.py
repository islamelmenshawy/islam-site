p='app.js'
s=open(p,encoding='utf-8').read()
# 1) updateClock guard
s=s.replace('function updateClock() {\n  const fmt =', 'function updateClock() {\n  if (document.hidden) return;\n  const fmt =', 1)
# 2) pointerDirty + rafId vars after reduced line
s=s.replace('const isMobile = matchMedia("(max-width: 860px)").matches || navigator.maxTouchPoints > 1;',
            'const isMobile = matchMedia("(max-width: 860px)").matches || navigator.maxTouchPoints > 1;\nlet rafId = 0;\nlet pointerDirty = false;\nlet lastRaycastT = 0;', 1)
# 3) pointermove: mark dirty + update hud immediately
old_pm='''window.addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  pointer.sx = e.clientX;
  pointer.sy = e.clientY;
  mouseNDC.x = pointer.x;
  mouseNDC.y = pointer.y;'''
new_pm='''window.addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  pointer.sx = e.clientX;
  pointer.sy = e.clientY;
  mouseNDC.x = pointer.x;
  mouseNDC.y = pointer.y;
  pointerDirty = true;
  if (!hudEl.hidden) {
    hudEl.style.left = `${e.clientX}px`;
    hudEl.style.top = `${e.clientY}px`;
  }'''
assert old_pm in s
s=s.replace(old_pm,new_pm,1)
# 4) cloudMesh visible at rest in tick: after cloudMat uniforms updated
old_cm='''  if (cloudMat) {
    cloudMat.uniforms.uMix.value = scrollMix;
    cloudMat.uniforms.uProgress.value = progress;
    cloudMat.uniforms.uSoft.value +=
      ((viewState !== "closed" ? 1 : 0) - cloudMat.uniforms.uSoft.value) * (1 - Math.exp(-dt * 6));
  }'''
new_cm='''  if (cloudMat) {
    cloudMat.uniforms.uMix.value = scrollMix;
    cloudMat.uniforms.uProgress.value = progress;
    cloudMat.uniforms.uSoft.value +=
      ((viewState !== "closed" ? 1 : 0) - cloudMat.uniforms.uSoft.value) * (1 - Math.exp(-dt * 6));
  }
  if (cloudMesh) cloudMesh.visible = scrollMix > 0.01;'''
assert old_cm in s
s=s.replace(old_cm,new_cm,1)
# 5) throttle raycast block: wrap the if block
old_rc='''  if (currentScroll > 65 && viewState === "closed" && innerWidth > 640) {'''
new_rc='''  if (currentScroll > 65 && viewState === "closed" && innerWidth > 640 && (pointerDirty || Math.abs(scrollVel) > 0.2) && (now - lastRaycastT > 50)) {
    pointerDirty = false;
    lastRaycastT = now;'''
assert old_rc in s
s=s.replace(old_rc,new_rc,1)
# 6) tick rafId handling: replace final requestAnimationFrame(tick);
s=s.replace('  renderer.render(scene, camera);\n  requestAnimationFrame(tick);\n}',
            '  renderer.render(scene, camera);\n  if (!document.hidden) rafId = requestAnimationFrame(tick); else rafId = 0;\n}', 1)
# 7) start loop with rafId
s=s.replace('requestAnimationFrame(tick);', 'rafId = requestAnimationFrame(tick);', 1)
# 8) visibilitychange listener before initScene call
s=s.replace('initScene().catch((err) => {', 'document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; } else if (!rafId) { lastT = performance.now(); rafId = requestAnimationFrame(tick); } });\n\ninitScene().catch((err) => {', 1)
open(p,'w',encoding='utf-8').write(s)
print('done')
