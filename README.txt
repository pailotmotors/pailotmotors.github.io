PAILOT MOTORS — YOUR ACTUAL 112F MODEL

Start the full website with automatic model loading:
  python3 preview.py
This opens a local server and browser. Stop it with Ctrl+C.

Open dist/index.html directly or run python3 preview.py. The 112F GLB loads automatically and rotates by default. No file uploads, file picker or manual model selection are needed.

HTTP/HTTPS uses the bundled GLB asset. Direct file:// opening uses a bundled compressed model script and browser-native gzip decompression (supported by current Chrome, Edge, Firefox and Safari). The complete website folder must stay together.

Drag to rotate, use +/− to zoom and Reset view to restore framing. Pause rotation stops automatic movement; Resume rotation restarts it. Keyboard: arrows rotate, +/− zoom, Home resets. Automatic rotation pauses with reduced-motion preferences, when offscreen or in a background tab, and with the page's motion control.

The 3D web copy uses the website's teal palette with silver shafts. The original CAD file and product photographs are unchanged. Both real motor assemblies remain present, with all geometry preserved. Photo tabs remain available alongside the model.


Model preparation
- Original source: /home/artisan30/Downloads/112F.glb (94,265,516 bytes), unchanged.
- Website model: dist/assets/models/112F-web.glb (39,930,920 bytes).
- 1,398,129 triangles retained. No mesh decimation or approximated geometry.
- Exact duplicate positions/normals merged, face primitives batched by material.
- Draw groups reduced from 7,948 to 21, preserving the original 16 mesh parts. Nine web materials are recoloured for the site.
- scripts/prepare-model.py reproduces the preparation; model-preparation.json records it.

Validation
- Source/web triangle-coordinate and normal hashes matched before recolouring. The subsequent material update preserved the complete binary geometry chunk byte-for-byte.
- Actual model rendered with website shaders using EGL/OpenGL ES without graphics errors.
- 112F-model-preview.png shows that real geometry render, not a browser screenshot.
- Actual web GLB parsing, buffer uploads, rendering calls, controls and model/photo switching checked using DOM/WebGL mocks.
- Existing product filters, details, enquiries, navigation, asset and anchor checks passed.
- Full browser verification remains blocked by the environment's browser launch restriction.

Enquiries open a draft in the visitor's email app; they are not sent automatically.

Publication
The website has not been deployed. The Sites source host remains inaccessible in this environment. The existing project ID is retained in .openai/hosting.json. Your public pailotmotors.com website has not been changed.

Latest checks: automatic model loading and rotation without clicking, file:// bundled model loading, exact payload decompression, no file input, unchanged binary geometry and themed shader rendering all passed. Full browser testing remains unverified in this environment.
