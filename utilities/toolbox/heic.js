let framePromise;
let nextId = 1;
const pending = new Map();

function decoderFrame() {
  if (!framePromise) {
    framePromise = new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = 'HEIC decoder';
      frame.src = new URL('./heic-decoder.html', import.meta.url).href;
      frame.onload = () => resolve(frame);
      frame.onerror = () => reject(Error('The HEIC decoder could not start.'));
      document.body.append(frame);
    });
    window.addEventListener('message', event => {
      const message = event.data;
      if (!message || message.type !== 'heic-done') return;
      const waiter = pending.get(message.id);
      if (!waiter) return;
      pending.delete(message.id);
      if (message.error) waiter.reject(Error(message.error));
      else waiter.resolve(message);
    });
  }
  return framePromise;
}

export async function decodeHeic(file) {
  try {
    const frame = await decoderFrame();
    const buffer = await file.arrayBuffer();
    const id = nextId++;
    const result = await new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      frame.contentWindow.postMessage({ type: 'heic', id, buffer }, '*', [buffer]);
    });
    const bitmap = await createImageBitmap(new Blob([result.buffer], { type: 'image/png' }));
    return bitmap;
  } catch (error) {
    throw Error('This HEIC photo could not be opened. ' + (error.message || 'Try a JPEG export from the phone.'));
  }
}
