import { STICKERS, WEBSITES } from '../game/words'

const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, turn, air, night, ring, hole, bump;
uniform vec3 tint;
uniform sampler2D page, stickers;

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

vec3 blackHole(vec2 uv){
  vec3 at = vec3(0., 1.5, -9.4);
  vec3 way = normalize(vec3(uv * .98, 1.55));
  float tilt = -.158, c = cos(tilt), s = sin(tilt);
  way.yz = mat2(c, -s, s, c) * way.yz;
  float lean = .22; way.xy = mat2(cos(lean), -sin(lean), sin(lean), cos(lean)) * way.xy;
  at.xy = mat2(cos(lean), -sin(lean), sin(lean), cos(lean)) * at.xy;
  float spin = dot(cross(at, way), cross(at, way));
  vec3 light = vec3(0.);
  float through = 1.;
  for (int i = 0; i < 90; i++) {
    float r2 = dot(at, at);
    if (r2 < 1.) { through = 0.; break; }
    if (r2 > 160.) break;
    float hop = .06 + .09 * sqrt(r2) * .55;
    vec3 before = at;
    way += -1.5 * spin * at / pow(r2, 2.5) * hop;
    at += way * hop;
    if (before.y * at.y < 0.) {
      vec3 hit = mix(before, at, before.y / (before.y - at.y));
      float r = length(hit.xz);
      if (r > 2.3 && r < 6.6) {
        float angle = atan(hit.z, hit.x);
        float swirl = angle + time * 2.6 / pow(r, 1.5) * 2.;
        float bands = noise(vec2(r * 5., swirl * 2.)) * .6 + noise(vec2(r * 17., swirl * 5.)) * .4;
        // What went in is still going round. Bits of page, in rows.
        float text = step(.52, hash(vec2(floor(r * 9.), floor(swirl * 26. / 6.283 * 5.))));
        float edge = smoothstep(2.3, 2.9, r) * smoothstep(6.6, 4., r);
        float heading = 1. + .75 * dot(normalize(vec3(-hit.z, 0., hit.x)), normalize(way)) * -1.;
        vec3 hot = mix(mix(tint, vec3(1., .42, .16), .82), vec3(1., .95, .85), smoothstep(4.6, 2.4, r));
        float solid = edge * (.25 + bands * .8) * (.72 + .5 * text);
        light += through * hot * solid * heading * heading * 1.5;
        through *= 1. - solid * .55;
      }
    }
  }
  return light + through * stars(normalize(way));
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y);
  if (hole >= 1.) { gl_FragColor = vec4(pow(blackHole(uv), vec3(.85)), 1.); return; }
  vec3 colour = stars(normalize(vec3(uv, 1.6)));
  float R = .5 * (1. + bump * .03);
  // On the way in, everything leans towards the middle.
  float d = length(uv);
  float squeeze = 1. + hole * 5.;
  vec2 q = uv * squeeze;
  float a = hole * 6. * (1. - smoothstep(0., .8, d));
  q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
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
      vec4 sticker = texture2D(stickers, vec2(fract(along * 1.5 + row * .37), fract(across * rows)));
      ringColour = sticker.rgb * (.5 + .5 * smoothstep(-.6, .5, dot(normalize(e), sun.xy)));
      ringSolid = sticker.a * ring * smoothstep(1.32, 1.34, rr) * smoothstep(1.72, 1.7, rr);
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
    float soft = smoothstep(R, R - .006 * squeeze, r);
    colour = mix(colour, ground, soft);
  } else {
    float glow = exp(-(r - R) * 13.) * air;
    colour += tint * glow * .75 * smoothstep(-.9, .7, dot(normalize(q), sun.xy));
  }
  if (front) colour = mix(colour, ringColour, ringSolid);
  colour *= 1. - smoothstep(.75, 1., hole) * .0;
  gl_FragColor = vec4(colour, 1.);
}`

/** The colours the site was in when it went round: the ground, its darkest colour, and its boxes. */
export type Paints = { ground: string; dark: string; boxes: string[] }

/** The site, wrapped round a ball. Where people live is cut out, so the light can come through. */
const drawPage = (cities: number, { ground, dark: night, boxes }: Paints) => {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const pen = canvas.getContext('2d')!
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  pen.fillStyle = ground
  pen.fillRect(0, 0, 2048, 1024)
  pen.fillStyle = 'rgba(0,0,0,.06)'
  for (let y = 40; y < 1000; y += 13) pen.fillRect(0, y, 2048, 2)

  const papers = [...boxes, '#ffffff', ...boxes, night]
  const accents = [ground, ...boxes]
  const spots: [number, number][] = []
  const sheet = (x: number, y: number, w: number, h: number) => {
    const paper = papers[Math.floor(random() * papers.length)]
    const dark = paper === night
    pen.fillStyle = 'rgba(0,0,0,.28)'
    pen.fillRect(x + 5, y + 6, w, h)
    pen.fillStyle = paper
    pen.fillRect(x, y, w, h)
    pen.fillStyle = dark ? ground : night
    pen.fillRect(x, y, w, 12)
    let line = y + 24
    if (random() < 0.6) {
      const wide = w * 0.4
      const tall = Math.min(h * 0.4, 60)
      pen.fillStyle = dark ? '#3a3b48' : 'rgba(0,0,0,.16)'
      pen.fillRect(x + 8, line, wide, tall)
      pen.strokeStyle = dark ? '#5b5d6e' : 'rgba(0,0,0,.3)'
      pen.lineWidth = 2
      pen.beginPath()
      pen.moveTo(x + 8, line)
      pen.lineTo(x + 8 + wide, line + tall)
      pen.moveTo(x + 8 + wide, line)
      pen.lineTo(x + 8, line + tall)
      pen.stroke()
      line += tall + 9
    }
    pen.fillStyle = dark ? '#9a9490' : 'rgba(0,0,0,.62)'
    while (line < y + h - 22) {
      pen.fillRect(x + 8, line, (w - 16) * (0.55 + random() * 0.45), 3)
      line += 8
    }
    if (random() < 0.5) {
      pen.fillStyle = accents[Math.floor(random() * accents.length)]
      pen.fillRect(x + 8, y + h - 17, w * 0.32, 10)
    }
    spots.push([x + w * random(), y + h * random()], [x + w * random(), y + h * random()])
  }
  // Pages pile up into continents.
  for (let land = 0; land < 11; land++) {
    const cx = random() * 2048
    const cy = 190 + random() * 640
    const many = 5 + Math.floor(random() * 9)
    for (let one = 0; one < many; one++) {
      const w = 60 + random() * 120
      const h = 60 + random() * 130
      const x = cx + (random() - 0.5) * 330
      const y = Math.max(110, Math.min(1024 - h - 110, cy + (random() - 0.5) * 250))
      for (const over of [0, -2048, 2048])
        if (x + over < 2048 && x + over + w > 0) sheet(x + over, y, w, h)
    }
  }
  pen.font = '600 44px Archivo, sans-serif'
  pen.fillStyle = 'rgba(255,255,255,.5)'
  for (const [index, name] of WEBSITES[0].slice(0, 5).entries())
    pen.fillText(name, 80 + index * 400, 90 + ((index * 577) % 850))

  // The lamps, as gaps.
  pen.globalCompositeOperation = 'destination-out'
  const lamps = Math.min(40 + cities * 14, 900)
  for (let lamp = 0; lamp < lamps; lamp++) {
    const [x, y] = spots[Math.floor(random() * spots.length)]
    pen.globalAlpha = 0.35 + random() * 0.5
    pen.beginPath()
    pen.arc(x + (random() - 0.5) * 90, y + (random() - 0.5) * 60, 1 + random() * 2.6, 0, 7)
    pen.fill()
  }
  return canvas
}

const drawStickers = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 64
  const pen = canvas.getContext('2d')!
  const paints = [
    '#1f4fe0',
    '#e23b2e',
    '#12a05c',
    '#ffcf26',
    '#ff8ab4',
    '#17171d',
    '#0a7f8f',
    '#e85d04',
  ]
  pen.textAlign = 'center'
  pen.font = '700 19px Arial, sans-serif'
  for (let at = 0; at < 8; at++) {
    const [top, bottom] = STICKERS[at % STICKERS.length].split('|')
    pen.fillStyle = paints[at]
    pen.beginPath()
    pen.roundRect(at * 128 + 5, 6, 118, 52, at % 2 ? 26 : 9)
    pen.fill()
    pen.fillStyle = at === 3 ? '#111' : '#fff'
    pen.fillText(top, at * 128 + 64, 29, 108)
    pen.fillText(bottom, at * 128 + 64, 50, 108)
  }
  return canvas
}

export type PlanetLook = {
  air: number
  night: number
  ring: number
  hole: number
  bump: number
  tint: [number, number, number]
}

/** Draws the planet, and what is left after it. Null where there is no WebGL to do it with. */
export const makePlanet = (canvas: HTMLCanvasElement, paints: Paints) => {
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
      'hole',
      'bump',
      'tint',
      'page',
      'stickers',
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
  picture(0, drawPage(0, paints), gl.REPEAT)
  picture(1, drawStickers(), gl.REPEAT)
  gl.uniform1i(spots.page, 0)
  gl.uniform1i(spots.stickers, 1)

  let quality = 1
  let slow = 0
  let then = 0
  return {
    /** More cities, more lamps. */
    settle(cities: number) {
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawPage(cities, paints))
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
      const most = look.hole >= 1 ? 900 : 1500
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
      gl.uniform1f(spots.turn, (now / 90000) % 1)
      gl.uniform1f(spots.air, look.air)
      gl.uniform1f(spots.night, look.night)
      gl.uniform1f(spots.ring, look.ring)
      gl.uniform1f(spots.hole, look.hole)
      gl.uniform1f(spots.bump, look.bump)
      gl.uniform3f(spots.tint, ...look.tint)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
