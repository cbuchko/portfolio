/**
 * The hole everything goes down. It's drawn on glass, so whatever's left of the page shows round it.
 * The light really is bent: each ray is followed past it one step at a time.
 */

const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, open;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y);
  float out_ = length(uv);
  if (out_ > 1.) { gl_FragColor = vec4(0.); return; }
  vec3 at = vec3(0., 1.5, -9.4);
  vec3 way = normalize(vec3(uv * 1.12, 1.55));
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
        float swirl = angle + time * 5.2 / pow(r, 1.5);
        float bands = noise(vec2(r * 5., swirl * 2.)) * .6 + noise(vec2(r * 17., swirl * 5.)) * .4;
        // What went in is still going round. Bits of page, in rows.
        float text = step(.52, hash(vec2(floor(r * 9.), floor(swirl * 20.7))));
        float edge = smoothstep(2.3, 2.9, r) * smoothstep(6.6, 4., r);
        float heading = 1. - .75 * dot(normalize(vec3(-hit.z, 0., hit.x)), normalize(way));
        vec3 hot = mix(vec3(1., .46, .18), vec3(1., .95, .85), smoothstep(4.6, 2.4, r));
        float solid = edge * (.25 + bands * .8) * (.72 + .5 * text);
        light += through * hot * solid * heading * heading * 1.5;
        through *= 1. - solid * .55;
      }
    }
  }
  // The dark round it, thinning out into whatever's behind.
  float shade = max(1. - through, .72 * smoothstep(1., .25, out_));
  float fade = smoothstep(1., .8, out_) * open;
  vec3 colour = pow(light, vec3(.85));
  gl_FragColor = vec4(colour, clamp(max(shade, max(colour.r, colour.g)), 0., 1.)) * fade;
}`

export const makeHole = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const place = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(place)
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0)
  const spots = {
    size: gl.getUniformLocation(program, 'size'),
    time: gl.getUniformLocation(program, 'time'),
    open: gl.getUniformLocation(program, 'open'),
  }
  gl.clearColor(0, 0, 0, 0)
  return (now: number, open: number) => {
    const wide = Math.min(
      900,
      Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5))
    )
    if (wide && canvas.width !== wide) {
      canvas.width = canvas.height = wide
      gl.viewport(0, 0, wide, wide)
    }
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(spots.size, canvas.width, canvas.height)
    gl.uniform1f(spots.time, (now / 1000) % 1000)
    gl.uniform1f(spots.open, open)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
