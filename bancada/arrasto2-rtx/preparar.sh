#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?}"
bancada/arrasto-proximo/preparar.sh
python3 - "$F42_TEMP/f50/medir.mjs" <<'PY'
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_text()
a = "'--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'"
b = "'--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface'"
assert s.count(a) == 1
s = s.replace(a, b)
a = "    assert.equal(canvas, 'disabled_software');\n    assert.equal(raster, 'disabled_software');"
b = "    assert.equal(canvas, 'enabled');\n    assert.equal(raster, 'enabled');\n    assert.match(renderer, /vulkan.*(?:nvidia|rtx)/i);\n    assert.doesNotMatch(renderer, /swiftshader|llvmpipe/i);"
assert s.count(a) == 1
p.write_text(s.replace(a, b))
PY
