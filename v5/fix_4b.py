p='app.js'
s=open(p,encoding='utf-8').read()
# 1) applyTheme signature + persist guard
s=s.replace('function applyTheme(theme) {\n  currentTheme = theme === "light" ? "light" : "dark";\n  document.documentElement.dataset.theme = currentTheme;\n  try { localStorage.setItem("islam_theme", currentTheme); } catch {}',
            'function applyTheme(theme, persist = false) {\n  currentTheme = theme === "light" ? "light" : "dark";\n  document.documentElement.dataset.theme = currentTheme;\n  if (persist) { try { localStorage.setItem("islam_theme", currentTheme); } catch {} }', 1)
# 2) atlas rebuild guard
s=s.replace('  // Live-rebuild floating 3D icon atlas so light mode immediately shows white-backed cards\n  if (cloudMat && Object.keys(savedLogos).length) {\n',
            '  // Live-rebuild floating 3D icon atlas so light mode immediately shows white-backed cards\n  if (cloudMat && Object.keys(savedLogos).length && lastAtlasTheme !== currentTheme) {\n    lastAtlasTheme = currentTheme;\n', 1)
# 3) applyLang signature + persist guard
s=s.replace('function applyLang(lang, redrawCards = true) {\n  currentLang = lang === "en" ? "en" : "ar";\n  try { localStorage.setItem("islam_lang", currentLang); } catch {}',
            'function applyLang(lang, redrawCards = true, persist = false) {\n  currentLang = lang === "en" ? "en" : "ar";\n  if (persist) { try { localStorage.setItem("islam_lang", currentLang); } catch {} }', 1)
# 4) replace final applyTheme(currentTheme); with title update
old_tail = '  // Refresh open project drawer if open\n  if (viewState === "project" && activeWorkId) {\n    const raw = WORKS.find((w) => w.id === activeWorkId);\n    if (raw) openWork(raw, false);\n  }\n  applyTheme(currentTheme);\n}'
new_tail = '  // Refresh open project drawer if open\n  if (viewState === "project" && activeWorkId) {\n    const raw = WORKS.find((w) => w.id === activeWorkId);\n    if (raw) openWork(raw, false);\n  }\n  const _title = currentTheme === "light" ? UI[currentLang].themeDarkTitle : UI[currentLang].themeLightTitle;\n  ["#theme-toggle", "#theme-toggle-m"].forEach((s) => { const b = $(s); if (b) b.title = _title; });\n}'
assert old_tail in s
s=s.replace(old_tail,new_tail,1)
open(p,'w',encoding='utf-8').write(s)
print('done')
