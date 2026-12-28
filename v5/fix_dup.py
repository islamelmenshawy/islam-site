p='app.js'
s=open(p,encoding='utf-8').read()
dup='''["#lang-toggle", "#lang-toggle-m"].forEach((s) =>
  $(s)?.addEventListener("click", () => applyLang(currentLang === "ar" ? "en" : "ar", true))
);
["#theme-toggle", "#theme-toggle-m"].forEach((s) =>
  $(s)?.addEventListener("click", () => applyTheme(currentTheme === "dark" ? "light" : "dark"))
);

// ---------- Quick-Jump 3D Flight Rail ----------'''
kept='''// ---------- Quick-Jump 3D Flight Rail ----------'''
assert dup in s, 'dup not found'
s=s.replace(dup,kept,1)
s=s.replace('  coreLight.position.set(0, 0, coreZ + 32);\n  coreLight.position.set(0, 0, coreZ + 32);\n','  coreLight.position.set(0, 0, coreZ + 32);\n',1)
open(p,'w',encoding='utf-8').write(s)
print('done')
