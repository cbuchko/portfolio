import { drawPhoto } from './photos'

/** How far round it's gone, from 0 to 1. */
export const spin = (now: number) => (now / 90000) % 1

/** By now they've all been lit from underneath. */
const LATE = { level: 4, sly: 0.75 }

const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, turn, air, night, ring, bump, near, smoke;
uniform vec3 tint;
uniform sampler2D page, photos;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 stars(vec3 d){
  vec2 uv = vec2(atan(d.z, d.x) * 2.4, d.y * 4.);
  vec3 sum = vec3(0);
  for (int layer = 0; layer < 2; layer++) {
    vec2 g = uv * (16. + float(layer) * 22.);
    vec2 cell = floor(g);
    float odds = hash(cell + float(layer) * 7.);
    if (odds > .86) {
      vec2 at = vec2(hash(cell + 3.1), hash(cell + 8.7)) * .8 + .1;
      float bright = smoothstep(.11, .0, length(fract(g) - at));
      sum += bright * (.35 + .65 * sin(time * (1. + odds * 2.) + odds * 90.) * .5 + .3) * mix(vec3(.75, .85, 1.), vec3(1., .88, .7), hash(cell + 1.7));
    }
  }
  return sum;
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y);
  vec3 colour = stars(normalize(vec3(uv, 1.6)));
  float R = .56 * (1. + bump * .02);
  // Coming up off the ground: at first all there is to see is the edge of it.
  vec2 q = (uv + vec2(0., near * .5)) / (1. + near * 5.) + vec2(0., near * .47);
  float r = length(q);
  vec3 sun = normalize(vec3(-.62, .5, .62));

  // The ring goes behind, then in front.
  vec3 ringColour = vec3(0.); float ringSolid = 0.; bool front = false;
  if (ring > 0.) {
    float slope = .3, roll = -.28;
    vec2 e = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * q;
    vec2 flatOn = vec2(e.x, e.y / slope);
    float rr = length(flatOn) / R;
    if (rr > 1.32 && rr < 1.72) {
      float along = atan(flatOn.y, flatOn.x) / 6.2832 + turn * .35;
      float across = (rr - 1.32) / .4;
      float rows = 3.;
      float row = floor(across * rows);
      vec4 shot = texture2D(photos, vec2(fract(along * 1.5 + row * .37), fract(across * rows)));
      ringColour = shot.rgb * (.5 + .5 * smoothstep(-.6, .5, dot(normalize(e), sun.xy)));
      ringSolid = shot.a * ring * smoothstep(1.32, 1.34, rr) * smoothstep(1.72, 1.7, rr);
      front = e.y < 0.;
    }
  }
  if (!front) colour = mix(colour, ringColour, ringSolid);

  if (r < R) {
    vec3 n = vec3(q / R, sqrt(max(0., 1. - r * r / (R * R))));
    float tip = .32;
    vec3 m = n; m.yz = mat2(cos(tip), sin(tip), -sin(tip), cos(tip)) * n.yz;
    vec2 at = vec2(fract(atan(m.x, m.z) / 6.2832 + turn), acos(clamp(m.y, -1., 1.)) / 3.14159);
    vec4 texel = texture2D(page, at);
    float day = dot(n, sun);
    float lit = smoothstep(-.12, .5, day);
    vec3 ground = texel.rgb * (.05 + 1.05 * lit);
    // The lamps are kept where the picture's clear parts would be.
    float lamp = (1. - texel.a) * night * smoothstep(.12, -.12, day);
    ground += vec3(1., .82, .45) * lamp * 2.6;
    float rim = pow(1. - n.z, 2.6);
    ground += tint * rim * air * (.25 + lit) * 1.1;
    float wisps = noise(at * vec2(9., 14.) + time * .03) * noise(at * vec2(26., 30.) - time * .02);
    ground = mix(ground, vec3(1.) * lit, smoothstep(.3, .62, wisps) * air * .5);
    // What he's been burning, going round and round.
    float murk = noise(at * vec2(7., 9.) + vec2(time * .02, 0.)) * .6 + noise(at * vec2(19., 22.) - time * .03) * .4;
    ground = mix(ground, vec3(.3, .17, .1) * (.12 + lit), smoothstep(.36, .72, murk) * smoke * .85);
    // And what's still on fire.
    float embers = smoothstep(.79, .9, noise(at * vec2(70., 44.))) * smoothstep(.45, .7, noise(at * vec2(8., 6.) + 4.));
    ground += vec3(1., .33, .08) * embers * smoke * (1.2 - lit) * (.7 + .3 * sin(time * 4. + at.x * 90.));
    float soft = smoothstep(R, R - .006, r);
    colour = mix(colour, ground, soft);
  } else {
    float glow = exp(-(r - R) * 13.) * air;
    colour += tint * glow * .75 * smoothstep(-.9, .7, dot(normalize(q), sun.xy));
  }
  if (front) colour = mix(colour, ringColour, ringSolid);
  gl_FragColor = vec4(colour, 1.);
}`

/** What's on the ground. All of these go from 1 to 0 as it's put right. */
export type Ground = {
  /** How much of it is covered in his pages. */
  pages: number
  /** How many of the lights are on. */
  lamps: number
  oil: number
  /** What it's called now, right round the middle. */
  name: string
  /** The colours the site was in when it went round. */
  paints: [ground: string, ink: string, pop: string]
}

const noise = (() => {
  const hash = (x: number, y: number) => {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
    return value - Math.floor(value)
  }
  // It has to meet itself round the back, so it repeats every `wide`.
  const at = (x: number, y: number, wide: number) => {
    const [ix, iy] = [Math.floor(x), Math.floor(y)]
    const [fx, fy] = [x - ix, y - iy]
    const ease = (part: number) => part * part * (3 - 2 * part)
    const top = hash(ix % wide, iy) + (hash((ix + 1) % wide, iy) - hash(ix % wide, iy)) * ease(fx)
    const low =
      hash(ix % wide, iy + 1) + (hash((ix + 1) % wide, iy + 1) - hash(ix % wide, iy + 1)) * ease(fx)
    return top + (low - top) * ease(fy)
  }
  return (u: number, v: number) => {
    let sum = 0
    let part = 0.5
    let wide = 8
    for (let more = 0; more < 5; more++) {
      sum += at(u * wide, v * wide * 0.5 + more * 9, wide) * part
      part /= 2
      wide *= 2
    }
    return sum
  }
})()

let bare: HTMLCanvasElement | null = null
/** The earth, before he got to it. */
const drawEarth = () => {
  if (bare) return bare
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const pen = canvas.getContext('2d')!
  const image = pen.createImageData(1024, 512)
  const mix = (a: number[], b: number[], part: number) =>
    a.map((one, at) => one + (b[at] - one) * Math.max(0, Math.min(1, part)))
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 1024; x++) {
      const v = y / 512
      const high = noise(x / 1024, v)
      const cold = Math.abs(v - 0.5) * 2
      const land = high - 0.485
      let colour =
        land < 0
          ? mix([26, 74, 122], [9, 30, 66], -land * 9)
          : mix([88, 128, 66], [168, 142, 92], land * 7 + noise(x / 1024 + 0.31, v) - 0.45)
      if (land > 0.11) colour = mix(colour, [226, 224, 218], (land - 0.11) * 14)
      if (cold > 0.8) colour = mix(colour, [238, 243, 247], (cold - 0.8) * 9)
      image.data.set([colour[0], colour[1], colour[2], 255], (y * 1024 + x) * 4)
    }
  pen.putImageData(image, 0, 0)
  bare = canvas
  return canvas
}

/** The earth with his website all over it. Where the lamps are is cut out, so light gets through. */
const drawGround = ({ pages, lamps, oil, name, paints: [ground, ink, pop] }: Ground) => {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const pen = canvas.getContext('2d')!
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(drawEarth(), 0, 0, 2048, 1024)

  const papers = [ground, '#f4efe6', ink, '#ffffff', pop]
  const spots: [number, number][] = []
  const sheet = (x: number, y: number, w: number, h: number) => {
    const paper = papers[Math.floor(random() * papers.length)]
    const dark = paper === ground
    pen.fillStyle = 'rgba(0,0,0,.35)'
    pen.fillRect(x + 4, y + 5, w, h)
    pen.fillStyle = paper
    pen.fillRect(x, y, w, h)
    let line = y + 7
    if (random() < 0.72) {
      const tall = Math.min(h * 0.62, w * 1.1)
      // It's the raccoon's website, so it's the raccoon.
      pen.save()
      pen.beginPath()
      pen.rect(x + 5, line, w - 10, tall)
      pen.clip()
      pen.translate(x + 5, line)
      pen.scale((w - 10) / 100, (w - 10) / 100)
      drawPhoto(pen, `shot/${Math.floor(random() * 16)}`, LATE)
      pen.restore()
      line += tall + 7
    }
    pen.fillStyle = dark ? '#f4efe6' : ground
    pen.fillRect(x + 5, line, (w - 10) * 0.8, 6)
    pen.globalAlpha = 0.6
    line += 12
    while (line < y + h - 5) {
      pen.fillRect(x + 5, line, (w - 10) * (0.55 + random() * 0.45), 2)
      line += 6
    }
    pen.globalAlpha = 1
  }
  // The same pages every time, so that it's the last ones up that come down first.
  const most = 620
  for (let one = 0; one < most; one++) {
    const w = 44 + random() * 82
    const h = w * (0.9 + random() * 0.7)
    const x = random() * 2048
    const y = 60 + random() * (900 - h)
    const kept = seed
    if (one < most * pages)
      for (const over of [0, -2048])
        if (over === 0 || x + w > 2048) {
          seed = kept
          sheet(x + over, y, w, h)
        }
    seed = (kept * 48271) % 2147483647
    spots.push([x + w * random(), y + h * random()])
  }
  if (oil > 0) {
    pen.strokeStyle = `rgba(8,6,8,${0.85 * oil})`
    pen.lineCap = 'round'
    for (let river = 0; river < 26; river++) {
      let x = random() * 2048
      let y = 200 + random() * 620
      pen.lineWidth = 5 + random() * 12
      pen.beginPath()
      pen.moveTo(x, y)
      for (let bend = 0; bend < 7; bend++) {
        x += (random() - 0.5) * 90
        y += (random() - 0.4) * 60
        pen.lineTo(x, y)
      }
      pen.stroke()
    }
  }
  if (name) {
    pen.font = '900 104px Archivo, sans-serif'
    pen.textAlign = 'center'
    pen.lineWidth = 12
    pen.lineJoin = 'round'
    pen.strokeStyle = '#15110f'
    pen.fillStyle = '#fff6e4'
    for (const x of [512, 1536]) {
      pen.strokeText(name, x, 560)
      pen.fillText(name, x, 560)
    }
  }
  pen.globalCompositeOperation = 'destination-out'
  for (let lamp = 0; lamp < lamps * 1300; lamp++) {
    const [x, y] = spots[Math.floor(random() * spots.length)]
    pen.globalAlpha = 0.35 + random() * 0.5
    pen.beginPath()
    pen.arc(x + (random() - 0.5) * 70, y + (random() - 0.5) * 50, 0.8 + random() * 2.2, 0, 7)
    pen.fill()
  }
  return canvas
}

/** Every photo of the raccoon, side by side. */
const drawPhotos = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 64
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, 1024, 64)
  for (let at = 0; at < 16; at++) {
    pen.save()
    pen.beginPath()
    pen.rect(at * 64 + 4, 4, 56, 56)
    pen.clip()
    pen.translate(at * 64 + 4, 0)
    pen.scale(0.56, 0.56)
    drawPhoto(pen, `shot/${at}`, LATE)
    pen.restore()
  }
  return canvas
}

export type PlanetLook = {
  air: number
  night: number
  ring: number
  smoke: number
  bump: number
  /** 1 is standing on it, 0 is well away. */
  near: number
  tint: [number, number, number]
}

/** Draws the planet. Null where there is no WebGL to do it with. */
export const makePlanet = (canvas: HTMLCanvasElement, first: Ground) => {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
  }
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const place = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(place)
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0)
  const spots = Object.fromEntries(
    [
      'size',
      'time',
      'turn',
      'air',
      'night',
      'ring',
      'smoke',
      'bump',
      'near',
      'tint',
      'page',
      'photos',
    ].map((name) => [name, gl.getUniformLocation(program, name)])
  )
  const picture = (unit: number, source: HTMLCanvasElement, across: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, across)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    // No mip levels, or there would be a line where the far side meets itself.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  picture(0, drawGround(first), gl.REPEAT)
  picture(1, drawPhotos(), gl.REPEAT)
  gl.uniform1i(spots.page, 0)
  gl.uniform1i(spots.photos, 1)

  let quality = 1
  let slow = 0
  let then = 0
  return {
    settle(ground: Ground) {
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawGround(ground))
    },
    draw(now: number, look: PlanetLook) {
      // Anything that can't keep up gets fewer pixels, not fewer frames.
      const took = now - then
      then = now
      if (took > 30 && took < 120) slow += 1
      else slow = Math.max(0, slow - 0.5)
      if (slow > 45 && quality > 0.5) {
        quality *= 0.75
        slow = 0
      }
      const box = canvas.getBoundingClientRect()
      const most = 1500
      const ratio =
        Math.min(window.devicePixelRatio || 1, 2, most / Math.max(box.width, box.height, 1)) *
        quality
      const width = Math.max(1, Math.round(box.width * ratio))
      const height = Math.max(1, Math.round(box.height * ratio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      gl.uniform2f(spots.size, width, height)
      gl.uniform1f(spots.time, (now / 1000) % 1000)
      gl.uniform1f(spots.turn, spin(now))
      gl.uniform1f(spots.air, look.air)
      gl.uniform1f(spots.night, look.night)
      gl.uniform1f(spots.ring, look.ring)
      gl.uniform1f(spots.smoke, look.smoke)
      gl.uniform1f(spots.near, look.near)
      gl.uniform1f(spots.bump, look.bump)
      gl.uniform3f(spots.tint, ...look.tint)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
