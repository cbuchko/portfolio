export const WASM_ROOT = '/group-chat-replay/mediapipe/wasm'
export const FACE_MODEL = '/group-chat-replay/mediapipe/models/blaze_face_full_range.tflite'

let installed = false

// The library reports its usage to Google. Nothing leaves this device, so that is answered here.
export const installTelemetryGuard = () => {
  if (installed) return
  installed = true
  const originalFetch = globalThis.fetch.bind(globalThis)
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.includes('odml.pa.googleapis.com')) {
      return Promise.resolve(new Response(null, { status: 204 }))
    }
    return originalFetch(input, init)
  }
}
