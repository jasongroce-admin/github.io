# Voices

Everything the chiefs, dispatch, the crew and the residents say out loud. One small mp3 per sentence, in a folder per voice, named by `mark()` in `js/words.js`. `js/voice.js` picks the voice from the person's model (a woman's body always gets a woman's voice) and plays them.

Made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT). No real person is speaking.

## When a line changes

The old recording no longer matches, so the computer's own voice reads it (or nobody does) until it is recorded again:

1. In `voices/make`: `npm i acorn acorn-walk` once, then `node lines.mjs > lines.json`. `--loose` shows lines nobody was matched to.
2. `node -e "import('./cast.mjs').then(c=>console.log(JSON.stringify(c.VOICES)))" > cast.json`
3. `pip install kokoro-onnx soundfile`, get `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases, then `python3 say.py kokoro-v1.0.onnx voices-v1.0.bin lines.json cast.json ../`. Only new lines are recorded.
4. `node index.mjs lines.json --tidy` rewrites `index.json` and removes recordings no line uses.

Carolyn’s lines come from `make/carolyn.mjs`, which reads `js/wisdom.js` and `js/carolyn.js`.

New people go in `make/cast.mjs`. Words that fill gaps (streets, plates, numbers) are in `make/gaps.mjs`.
