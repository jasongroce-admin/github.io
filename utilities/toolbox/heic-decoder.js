let ready;

async function decoder() {
  if (!ready) {
    const wasmBinary = await fetch('./vendor/libheif/libheif.wasm').then(response => response.arrayBuffer());
    ready = Promise.resolve(window.libheif({ wasmBinary }));
  }
  return ready;
}

window.addEventListener('message', async event => {
  if (event.source !== window.parent || !event.data || event.data.type !== 'heic') return;
  try {
    const libheif = await decoder();
    const images = new libheif.HeifDecoder().decode(new Uint8Array(event.data.buffer));
    if (!images?.length) throw Error('No image in this HEIC file.');
    const image = images[0];
    const width = image.get_width();
    const height = image.get_height();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(width, height);
    await new Promise((resolve, reject) => {
      image.display(pixels, data => data ? resolve() : reject(Error('HEIC display failed.')));
    });
    ctx.putImageData(pixels, 0, 0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const buffer = await blob.arrayBuffer();
    event.source.postMessage({ type: 'heic-done', id: event.data.id, width, height, buffer }, '*', [buffer]);
  } catch (error) {
    event.source.postMessage({ type: 'heic-done', id: event.data.id, error: error.message || 'HEIC decode failed.' }, '*');
  }
});
