/* Load the bundled GLB in hosting-friendly parts; no visitor upload required. */
(() => {
  let pending;
  window.PailotHostedModel = (onProgress = () => {}) => {
    if (!pending) pending = (async () => {
      const response = await fetch('assets/models/112F-manifest.json');
      if (!response.ok) throw new Error('The motor could not be loaded. Please retry.');
      const manifest = await response.json();
      let loaded = 0;
      const parts = await Promise.all(manifest.parts.map(async part => {
        const result = await fetch(`assets/models/${part.file}`);
        if (!result.ok) throw new Error('The motor could not be loaded. Please retry.');
        const reader = result.body.getReader(); const chunks = []; let n = 0;
        for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); n += value.length; loaded += value.length; onProgress(Math.min(.97, loaded / manifest.bytes)); }
        const bytes = new Uint8Array(n); let o = 0; for (const c of chunks) { bytes.set(c, o); o += c.length; }
        if (bytes.length !== part.bytes) throw new Error('Incomplete motor download. Please retry.');
        return bytes;
      }));
      const model = new Uint8Array(manifest.bytes);
      let offset = 0;
      for (const part of parts) { model.set(part, offset); offset += part.length; }
      if (offset !== manifest.bytes) throw new Error('Incomplete motor download. Please retry.');
      return model.buffer;
    })().catch(error => { pending = undefined; throw error; });
    return pending;
  };
  document.addEventListener('click', async event => {
    const link = event.target.closest('a');
    if (!link || !link.getAttribute('href')?.endsWith('assets/models/112F-web.glb')) return;
    event.preventDefault();
    try {
      const buffer = await window.PailotHostedModel();
      const url = URL.createObjectURL(new Blob([buffer], { type: 'model/gltf-binary' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = 'Pailot-112F.glb';
      document.body.append(download);
      download.click();
      download.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      const status = document.querySelector('#model-status');
      if (status) { status.hidden = false; status.textContent = error.message; }
    }
  });
})();
