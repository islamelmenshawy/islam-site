import re
p='app.js'
s=open(p,encoding='utf-8').read()
s=s.replace('const GRID = 6;\nconst TILE_PX = isMobile ? 160 : 224;', 'const GRID = 6;\nconst TILE_PX = 256;', 1)
old = '  const isLight = theme === "light";\n  const cv = document.createElement("canvas");\n  cv.width = GRID * TILE_PX;\n  cv.height = GRID * TILE_PX;\n  const ctx = cv.getContext("2d");'
new = '  const isLight = theme === "light";\n  const atlasScale = isMobile ? 0.625 : 0.875;\n  const cv = document.createElement("canvas");\n  cv.width = Math.round(GRID * TILE_PX * atlasScale);\n  cv.height = Math.round(GRID * TILE_PX * atlasScale);\n  const ctx = cv.getContext("2d");\n  ctx.scale(atlasScale, atlasScale);'
assert old in s, 'old not found'
s=s.replace(old,new,1)
open(p,'w',encoding='utf-8').write(s)
print('done')
