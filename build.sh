#!/bin/sh
# Compiles the Blood core to WebAssembly and inlines it into one page: docs/index.html
set -eu
cd "$(dirname "$0")"
mkdir -p docs
blood build bloodmath.web --target wasm32-unknown-unknown --emit cdylib -o web/bloodmath.wasm
cp web/bloodmath.wasm server/bloodmath.wasm
python3 -I - <<'P'
import base64, re
w = base64.b64encode(open('web/bloodmath.wasm', 'rb').read()).decode()
f = base64.b64encode(open('web/anton.woff2', 'rb').read()).decode()
# On the page a plain-text heading stands beside the logo, so the drawing itself is decoration.
logo = re.sub(r'role="img" aria-label="[^"]*"', 'aria-hidden="true"', open('web/logo.svg').read().strip(), count=1)
page = open('web/page.html').read().replace('__WASM__', w).replace('__ANTON__', f).replace('__LOGO__', logo).replace('__SMALL__', open('web/logo-small.svg').read().strip())
open('docs/index.html', 'w').write(page)
P
ls -l web/bloodmath.wasm docs/index.html
