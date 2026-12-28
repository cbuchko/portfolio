/** What the graphics card's told to do. It's all worked out in light, and turned into colours last. */

/** Bends the flat world round into a ball. `curl` is one over how far it is to the middle of it. */
const BEND = `
uniform float curl;
uniform float spread;
const float EDGE = 188.496;
float reach(float d) {
  float far = smoothstep(55.0, EDGE, d);
  return d + spread * far * sqrt(far);
}
struct Spot { vec3 at; vec2 way; float s; float c; };
Spot bend(vec2 flatly, float high) {
  float d = length(flatly);
  vec2 way = d > 0.0001 ? flatly / d : vec2(0.0, 1.0);
  float turn = reach(d) * curl;
  float s = sin(turn), c = cos(turn);
  Spot spot;
  float r = 1.0 / curl;
  spot.at = vec3(way * s * (r + high), 0.0).xzy;
  // The same as (r + high) * c - r, without losing the small numbers in the big ones.
  float half_ = sin(turn * 0.5);
  spot.at.y = high * c - 2.0 * r * half_ * half_;
  spot.way = way; spot.s = s; spot.c = c;
  return spot;
}
vec3 swing(Spot spot, vec3 v) {
  float along = dot(v.xz, spot.way);
  vec2 side = v.xz - spot.way * along;
  vec3 result = vec3(side.x, 0.0, side.y);
  result += along * vec3(spot.way.x * spot.c, -spot.s, spot.way.y * spot.c);
  return result + v.y * vec3(spot.way.x * spot.s, spot.c, spot.way.y * spot.s);
}
`
const HEAD = `#version 300 es
precision highp float;
precision highp int;
`

/** The light, the shade, and the air in between. The same for everything. */
const LIT = `
uniform vec3 eye;
uniform vec3 sun;
uniform float smog;
uniform float space;
uniform float haze;
uniform mat4 shade;
uniform highp sampler2DShadow shadows;
uniform float shaded;
uniform vec3 middle;

float shadow(vec3 at, vec3 n) {
  if (shaded < 0.5) return 1.0;
  vec4 p = shade * vec4(at + n * shaded * 0.0022, 1.0);
  vec3 q = p.xyz * 0.5 + 0.5;
  if (q.x < 0.01 || q.y < 0.01 || q.x > 0.99 || q.y > 0.99 || q.z > 1.0) return 1.0;
#ifdef SOFT
  float t = 0.8 / float(textureSize(shadows, 0).x);
  return (texture(shadows, q + vec3(-t, -t, -0.0008)) + texture(shadows, q + vec3(t, -t, -0.0008))
    + texture(shadows, q + vec3(-t, t, -0.0008)) + texture(shadows, q + vec3(t, t, -0.0008))) * 0.25;
#else
  return texture(shadows, q - vec3(0.0, 0.0, 0.0008));
#endif
}
vec3 horizon(vec3 dir) {
  vec3 clean = mix(vec3(0.72, 0.31, 0.2), vec3(0.25, 0.17, 0.3), smoothstep(-0.8, 0.9, dir.x));
  return mix(clean, vec3(0.27, 0.13, 0.065), smog);
}
vec3 light(vec3 albedo, vec3 n, vec3 at, float shine) {
  // Which way's up depends on where you're standing.
  vec3 up = normalize(at - middle);
  float key = max(dot(n, sun), 0.0) * shadow(at, n);
  float day = smoothstep(-0.25, 0.2, dot(up, sun));
  float overhead = 0.5 + 0.5 * dot(n, up);
  vec3 warm = mix(vec3(2.9, 1.85, 1.05), vec3(1.8, 0.95, 0.5), smog);
  vec3 cool = mix(mix(vec3(0.17, 0.13, 0.15), vec3(0.22, 0.29, 0.52), overhead), vec3(0.32, 0.2, 0.14), smog * 0.8);
  vec3 lit = albedo * (warm * key * mix(1.0, day, space) + cool * mix(1.0, 0.25 + 0.75 * day, space));
  if (shine > 0.0) {
    vec3 look = normalize(at - eye);
    vec3 bounce = reflect(look, n);
    float sky = 0.5 + 0.5 * dot(bounce, up);
    vec3 around = mix(horizon(bounce) * 0.8, vec3(0.16, 0.22, 0.42), smoothstep(0.45, 0.95, sky));
    around = mix(albedo * 0.15, around, smoothstep(0.32, 0.5, sky));
    lit = mix(lit, lit * 0.45 + around * (albedo * 1.5 + 0.06), shine);
    lit += warm * pow(max(dot(bounce, sun), 0.0), 34.0) * shine * key * 1.6 * (albedo + 0.15);
  }
  return lit;
}
vec3 air(vec3 colour, vec3 at) {
  vec3 look = at - eye;
  float far = length(look);
  float thick = 1.0 - exp(-pow(far * haze, 1.35));
  return mix(colour, horizon(look / far), thick);
}
vec4 finish(vec3 colour) {
  colour *= 0.92;
  colour = (colour * (2.51 * colour + 0.03)) / (colour * (2.43 * colour + 0.59) + 0.14);
  return vec4(pow(clamp(colour, 0.0, 1.0), vec3(0.4545)), 1.0);
}
`

const INSTANCE = `
layout(location = 0) in vec3 point;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec3 paint;
layout(location = 3) in vec2 picture;
layout(location = 7) in float made;
layout(location = 4) in vec4 spotted;
layout(location = 5) in vec4 sized;
layout(location = 6) in vec4 timed;
uniform mat4 view;
uniform float now;
mat3 turned() {
  float cy = cos(spotted.w), sy = sin(spotted.w), cr = cos(timed.x), sr = sin(timed.x);
  return mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy) * mat3(cr, sr, 0, -sr, cr, 0, 0, 0, 1);
}
/** Things spring up when they arrive, and sink when they go. */
float grown() {
  float age = now - timed.y;
  float up = age > 1.6 ? 1.0 : age < 0.0 ? 0.0 : 1.0 - exp(-age * 4.2) * cos(age * 9.0);
  float down = timed.z > 0.0 ? clamp(1.0 - (now - timed.z) * 1.8, 0.0, 1.0) : 1.0;
  // Anything that's been prodded gives a wobble.
  float ago = now - timed.w;
  float wobble = ago > 0.0 && ago < 1.2 ? 1.0 + 0.17 * exp(-ago * 4.6) * sin(ago * 21.0) : 1.0;
  return up * down * down * wobble;
}
`

export const THINGS = {
  vertex: `${HEAD}${BEND}${INSTANCE}
out vec3 at;
out vec3 facing;
uniform vec3 coat;
out vec3 colour;
out vec3 local;
flat out vec3 plain;
out vec2 uv;
flat out vec2 kind;
void main() {
  float up = grown();
  vec3 size = vec3(sized.x, sized.y * up, sized.x) * mix(0.55, 1.0, min(up, 1.0));
  mat3 turn = turned();
  Spot spot = bend(spotted.xz, spotted.y);
  vec3 p = turn * (point * size);
  at = spot.at + swing(spot, p);
  facing = swing(spot, turn * (normal / vec3(sized.x, sized.y, sized.x)));
  colour = paint;
  local = point * sized.xyx;
  plain = normal;
  uv = picture;
  kind = vec2(made, sized.z);
  // Once somewhere's his, it gets painted.
  if (made > 1.5 && made < 3.5 && sized.w > 1.0) {
    colour = mix(coat, coat * 1.5 + 0.05, fract(sized.w * 7.0));
    kind.y += floor(fract(sized.w) * 50.0) * 64.0;
  }
  // No two buildings are quite the same colour, or it'd look like somebody'd only built one.
  else if (made > 1.5 && made < 3.5) {
    float own = sized.w;
    colour *= own < 0.3 ? vec3(1.12, 0.86, 0.72) : own < 0.55 ? vec3(0.8, 0.95, 1.12) : own < 0.75 ? vec3(1.08, 1.02, 0.86) : vec3(0.74, 0.76, 0.84);
    kind.y += floor(own * 50.0) * 64.0;
  }
  gl_Position = view * vec4(at, 1.0);
}`,
  fragment: (soft: boolean) => `${HEAD}${soft ? '#define SOFT\n' : ''}${LIT}
in vec3 at;
in vec3 facing;
in vec3 colour;
in vec3 local;
flat in vec3 plain;
in vec2 uv;
flat in vec2 kind;
uniform sampler2D prints;
uniform float dusk;
out vec4 result;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 n = normalize(facing);
  int made = int(kind.x + 0.5);
  vec3 albedo = colour;
  vec3 glow = vec3(0.0);
  float shine = 0.0;
  if (made == 1) glow = colour * 1.7;
  else if (made == 2 || made == 3) {
    float along = abs(plain.x) > abs(plain.z) ? local.z : local.x;
    vec2 grid = vec2(along, local.y) / vec2(0.5, 0.62) + vec2(0.5, 0.15);
    vec2 cell = floor(grid), inside = fract(grid);
    // From a long way off there's nothing to see but the light they give out.
    float blur = clamp(max(fwidth(grid.x), fwidth(grid.y)) * 1.1, 0.0, 1.0);
    vec2 pane = made == 2 ? vec2(0.27, 0.3) : vec2(0.44, 0.4);
    vec2 edge = smoothstep(pane + 0.05, pane - 0.05, abs(inside - 0.5));
    float window = mix(edge.x * edge.y, pane.x * pane.y * 2.2, blur) * step(0.0, local.y);
    float on = step(hash(cell + kind.y * 7.3), dusk);
    on = mix(on, dusk, blur);
    albedo = mix(albedo, vec3(0.035, 0.05, 0.075), window * (made == 2 ? 0.9 : 0.35));
    glow = vec3(1.0, 0.56, 0.2) * window * on * (made == 2 ? 1.25 : 0.75);
    shine = made == 3 ? 0.75 : window * 0.4;
  } else if (made == 4) shine = 0.8;
  else if (made >= 5) {
    vec2 square = vec2(mod(kind.y, 8.0), floor(kind.y / 8.0));
    vec3 print = pow(texture(prints, (square + clamp(uv, 0.01, 0.99)) / 8.0).rgb, vec3(2.2));
    albedo = print * (made == 6 ? 0.4 : 1.0);
    if (made == 6) glow = print * 1.05;
  }
  result = finish(air(light(albedo, n, at, shine) + glow, at));
}`,
  /** Only how far away it is, for working out what's in the shade. */
  shade: `${HEAD}${BEND}${INSTANCE}
void main() {
  float up = grown();
  vec3 size = vec3(sized.x, sized.y * up, sized.x) * mix(0.55, 1.0, min(up, 1.0));
  Spot spot = bend(spotted.xz, spotted.y);
  gl_Position = view * vec4(spot.at + swing(spot, turned() * (point * size)), 1.0);
}`,
}
export const NOTHING = `${HEAD}out vec4 result;
void main() { result = vec4(1.0); }`

export const GROUND = {
  vertex: `${HEAD}${BEND}
layout(location = 0) in vec3 point;
layout(location = 1) in vec3 slope;
uniform mat4 view;
out vec3 at;
out vec3 facing;
out vec3 round;
out vec3 up;
out vec2 flatly;
out float high;
void main() {
  Spot spot = bend(point.xz, point.y);
  at = spot.at;
  vec3 n = vec3(slope.x, sqrt(max(0.0, 1.0 - slope.x * slope.x - slope.z * slope.z)), slope.z);
  facing = swing(spot, n);
  up = swing(spot, vec3(0.0, 1.0, 0.0));
  float d = length(point.xz) / 60.0;
  // Where it'll be once it's round, so that the patterns don't move while it's bending.
  round = vec3(spot.way.x * sin(d), cos(d), spot.way.y * sin(d)) * 60.0;
  flatly = point.xz;
  high = slope.y;
  gl_Position = view * vec4(at, 1.0);
}`,
  fragment: (soft: boolean) => `${HEAD}${soft ? '#define SOFT\n' : ''}${LIT}
in vec3 at;
in vec3 facing;
in vec3 round;
in vec3 up;
in vec2 flatly;
in float high;
uniform float now;
uniform float town;
uniform float taken;
uniform float bare;
uniform float oil;
uniform vec3 pond;
uniform sampler2D rough;
out vec4 result;
/** Three goes at the same picture, from three sides, so there are no seams in it anywhere. */
float grain(vec3 p) {
  vec3 w = abs(normalize(round));
  w = w * w * w;
  w /= w.x + w.y + w.z;
  return texture(rough, p.yz).r * w.x + texture(rough, p.xz).r * w.y + texture(rough, p.xy).r * w.z;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float d = length(flatly);
  float big = grain(round * 0.0065);
  float small = grain(round * 0.045);
  vec3 n = normalize(facing);
  vec3 grass = mix(vec3(0.09, 0.17, 0.05), vec3(0.24, 0.28, 0.085), smoothstep(0.3, 0.7, big * 0.65 + small * 0.35));
  // Fields, each a slightly different crop, with hedges round them.
  mat2 lean = mat2(0.93, 0.36, -0.36, 0.93);
  vec2 field = lean * flatly / vec2(7.4, 5.2);
  vec2 plot = floor(field), inside = abs(fract(field) - 0.5);
  float kept = smoothstep(29.0, 33.0, d) * smoothstep(98.0, 80.0, d) * smoothstep(3.2, 1.8, high);
  float crop = hash(plot);
  vec3 sown = crop < 0.3 ? vec3(0.42, 0.31, 0.09) : crop < 0.55 ? vec3(0.2, 0.3, 0.07) : crop < 0.72 ? vec3(0.27, 0.16, 0.08) : grass;
  float close = clamp(1.0 - fwidth(field.x) * 5.0, 0.0, 1.0);
  sown *= 1.0 - 0.16 * close * step(0.5, fract(field.y * 7.0)) * step(0.3, crop);
  sown = mix(sown, vec3(0.05, 0.11, 0.035), smoothstep(0.455, 0.475, max(inside.x, inside.y)));
  vec3 colour = mix(grass, sown, kept * (1.0 - bare * 0.55));
  colour = mix(colour, vec3(0.24, 0.19, 0.15) * (0.6 + small), smoothstep(4.0, 8.0, high + small * 3.0) * 0.8);
  colour = mix(colour, vec3(0.75, 0.78, 0.86), smoothstep(8.5, 10.5, high + small * 2.0));
  colour = mix(colour, vec3(0.55, 0.42, 0.24), smoothstep(-0.7, -1.3, high + small * 0.3));
  // It's mud, wherever he's had the trees out.
  colour = mix(colour, vec3(0.19, 0.13, 0.085) * (0.6 + small * 0.8), bare * smoothstep(0.4, 0.66, big + small * 0.25) * smoothstep(8.0, 14.0, d) * 0.7);
  // The town gets as far as it's got, and then it's all paved.
  float paved = smoothstep(town + 5.0, town - 4.0, d + (small - 0.5) * 16.0) * step(5.0, d);
  colour = mix(colour, vec3(0.2, 0.185, 0.18) * (0.75 + small * 0.5), paved * smoothstep(-1.2, -0.6, high) * 0.92);
  float cities = smoothstep(0.6, 0.72, big + small * 0.2) * smoothstep(62.0, 80.0, d) * taken;
  colour = mix(colour, vec3(0.17, 0.15, 0.15), cities * 0.75);

  float ring = min(min(abs(d - 14.0), abs(d - 25.0)), min(abs(d - 37.0), abs(d - 50.0)));
  float turn = atan(flatly.x, flatly.y) / 6.28319 * 10.0;
  float spoke = abs(fract(turn + 0.5) - 0.5) / 10.0 * 6.28319 * d;
  if (d < 14.0 || d > 52.0 + taken * 60.0) spoke = 9.0;
  float road = min(ring, spoke);
  float soften = max(fwidth(d), 0.02);
  float tar = smoothstep(0.95 + soften, 0.95 - soften, road) * smoothstep(-1.3, -1.0, high);
  colour = mix(colour, vec3(0.055, 0.055, 0.065), tar);
  float dash = ring < spoke ? fract(turn * d * 0.36) : fract(d * 0.6);
  colour = mix(colour, vec3(0.6, 0.56, 0.44), smoothstep(0.07 + soften, 0.05, road) * step(0.5, dash) * tar * step(soften, 0.12));

  float shine = 0.0;
  float puddle = smoothstep(pond.z, pond.z - 0.25, length(flatly - pond.xy) + (small - 0.5) * 0.8);
  float wet = max(smoothstep(-1.52, -1.6, high), puddle);
  if (wet > 0.0) {
    float deep = smoothstep(-1.6, -5.0, high);
    vec3 water = mix(vec3(0.05, 0.2, 0.24), vec3(0.018, 0.06, 0.15), deep);
    float black = max(puddle, smoothstep(0.25, 0.7, oil) * smoothstep(80.0, 40.0, d + small * 30.0)) * step(0.01, oil) * min(1.0, oil * 2.0);
    water = mix(water, vec3(0.012, 0.01, 0.014), black);
    float ripple = grain(round * 0.09 + vec3(now * 0.006, now * 0.004, 0.0)) - grain(round * 0.07 - vec3(now * 0.005));
    n = normalize(mix(n, normalize(normalize(up) + ripple * 0.22 * vec3(1.0, 0.0, 1.0)), wet));
    colour = mix(colour, water, wet);
    // A bit of white round the edges.
    colour += vec3(0.4) * smoothstep(-1.9, -1.62, high) * wet * (1.0 - puddle) * step(0.52, small + ripple * 0.5);
    shine = wet * 0.55;
  }
  vec3 lit = light(colour, n, at, shine);
  // Somebody's always got a light on, wherever there's anybody.
  float dark = 1.0 - smoothstep(-0.15, 0.25, dot(normalize(up), sun));
  float lamps = smoothstep(0.57, 0.68, grain(round * 0.21)) * smoothstep(0.5, 0.6, small) * (paved + cities) * (1.0 - wet);
  lit += vec3(1.0, 0.46, 0.13) * lamps * dark * space * 0.6;
  result = finish(air(lit, at));
}`,
}

/** The sky. There's less and less of it the higher up you go, and then there isn't any. */
export const SKY = {
  vertex: `${HEAD}
out vec2 spot;
void main() {
  spot = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  gl_Position = vec4(spot, 1.0, 1.0);
}`,
  fragment: `${HEAD}
in vec2 spot;
uniform mat3 lens;
uniform vec3 eye;
uniform vec3 middle;
uniform float size;
uniform float smog;
uniform float space;
uniform float now;
out vec4 result;
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec3 dir = normalize(lens * vec3(spot, 1.0));
  vec3 out_ = eye - middle;
  float far = length(out_);
  vec3 up = out_ / far;
  // How far above the edge of the world it's pointing.
  float over = asin(clamp(dot(dir, up), -1.0, 1.0)) + acos(clamp(size / far, 0.0, 1.0));
  float a = max(over, 0.0);
  vec3 low = mix(mix(vec3(1.0, 0.52, 0.26), vec3(0.42, 0.27, 0.36), smoothstep(-0.8, 0.9, dir.x)), vec3(0.42, 0.17, 0.06), smog);
  vec3 mid = mix(vec3(0.42, 0.17, 0.24), vec3(0.17, 0.085, 0.055), smog);
  vec3 top = mix(vec3(0.055, 0.075, 0.2), vec3(0.03, 0.022, 0.026), smog);
  vec3 sky = mix(low, mid, smoothstep(0.0, 0.17, a));
  sky = mix(sky, top, smoothstep(0.09, 0.42, a));
  vec3 setting = normalize(vec3(-0.62, 0.075, -0.78));
  float sunny = max(dot(dir, setting), 0.0);
  sky += mix(vec3(1.0, 0.6, 0.3), vec3(0.8, 0.22, 0.05), smog) * (pow(sunny, 900.0) * 4.0 + pow(sunny, 9.0) * 0.32) * (1.0 - space);
  // From outside, it's only a line round the edge.
  vec3 rim = mix(vec3(0.22, 0.5, 1.0), vec3(1.0, 0.34, 0.08), smoothstep(0.1, 0.8, smog));
  float side = 0.35 + 0.65 * smoothstep(-0.7, 0.7, dot(normalize(dir - up * dot(dir, up)), normalize(vec3(-0.6, 0.5, 0.3))));
  vec3 dark = vec3(0.004, 0.005, 0.012) + rim * (exp(-a * 42.0) * 0.9 + exp(-a * 11.0) * 0.12) * side;
  sky = mix(sky, dark, space);
  if (space > 0.05) {
    vec3 grid = dir * 90.0;
    vec3 cell = floor(grid);
    float luck = hash(cell);
    if (luck > 0.985) {
      float near = length(fract(grid) - 0.5);
      float twinkle = 0.65 + 0.35 * sin(now * (1.0 + luck * 3.0) + luck * 900.0);
      sky += vec3(0.9, 0.93, 1.0) * smoothstep(0.34, 0.0, near) * twinkle * space * smoothstep(0.02, 0.25, a) * (luck - 0.98) * 60.0;
    }
  }
  sky *= 0.92;
  sky = (sky * (2.51 * sky + 0.03)) / (sky * (2.43 * sky + 0.59) + 0.14);
  // A bit of noise, so it isn't in stripes.
  result = vec4(pow(clamp(sky, 0.0, 1.0), vec3(0.4545)) + (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 200.0, 1.0);
}`,
}

/** Smoke, flames and fireworks. Each one goes round and round for ever, and knows where it's up to. */
export const PUFFS = {
  vertex: `${HEAD}${BEND}
layout(location = 0) in vec4 spotted;
layout(location = 1) in vec3 sort;
uniform mat4 view;
uniform vec3 across;
uniform vec3 above;
uniform float now;
out vec2 spot;
out vec4 tint;
out float kind;
float hash(float n) { return fract(sin(n * 127.1 + 11.3) * 43758.5453); }
void main() {
  spot = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  float seed = sort.z;
  kind = sort.x;
  vec3 drift;
  float size;
  if (kind < 0.5) {
    float life = fract(now * 0.13 + hash(seed));
    drift = vec3(life * 3.2 + (hash(seed * 3.0) - 0.5) * life * 1.6, life * 6.5, (hash(seed * 5.0) - 0.5) * life * 1.5);
    size = 0.35 + life * 1.7;
    tint = vec4(mix(vec3(0.1, 0.075, 0.07), vec3(0.26, 0.19, 0.17), life), smoothstep(0.0, 0.12, life) * (1.0 - life) * 0.62);
  } else if (kind < 1.5) {
    float life = fract(now * 0.9 + hash(seed));
    drift = vec3((hash(seed * 3.0) - 0.5) * 0.9 * (1.0 - life), life * 2.1, (hash(seed * 5.0) - 0.5) * 0.9);
    size = 0.75 * (1.0 - life * 0.75);
    tint = vec4(mix(vec3(1.0, 0.62, 0.16), vec3(1.0, 0.16, 0.03), life), (1.0 - life) * 0.9);
  } else {
    float group = floor(seed / 26.0);
    float life = fract(now * 0.21 + hash(group));
    float turn = floor(now * 0.21 + hash(group));
    float open = max(0.0, life - 0.25) / 0.75;
    float a = hash(seed) * 6.2832, b = acos(2.0 * hash(seed * 1.7) - 1.0);
    drift = vec3(sin(b) * cos(a), cos(b), sin(b) * sin(a)) * 4.4 * (1.0 - exp(-open * 4.0)) - vec3(0.0, open * open * 2.2, 0.0);
    drift.y -= (1.0 - smoothstep(0.0, 0.25, life)) * 11.0;
    size = 0.2 * (1.0 - open * 0.5);
    float hue = hash(group * 7.0 + turn);
    vec3 colour = hue < 0.33 ? vec3(1.0, 0.55, 0.14) : hue < 0.66 ? vec3(0.35, 0.65, 1.0) : vec3(1.0, 0.25, 0.5);
    tint = vec4(colour * 1.5, (1.0 - open) * step(0.02, life));
  }
  Spot place = bend(spotted.xz, spotted.y);
  vec3 at = place.at + swing(place, drift * sort.y);
  gl_Position = view * vec4(at + (across * spot.x + above * spot.y) * size * sort.y, 1.0);
}`,
  fragment: `${HEAD}
in vec2 spot;
in vec4 tint;
in float kind;
out vec4 result;
void main() {
  float near = 1.0 - dot(spot, spot);
  if (near <= 0.0) discard;
  float soft = kind < 0.5 ? near * near : near;
  float strength = tint.a * soft;
  // Fire adds to what's behind it. Smoke gets in the way of it.
  result = vec4(pow(tint.rgb, vec3(0.4545)) * strength, kind < 0.5 ? strength : strength * 0.12);
}`,
}

/** A flat picture, standing up in the sky. It's him, or a paw. */
export const CARD = {
  vertex: `${HEAD}
uniform vec4 box;
uniform vec4 lean;
uniform float depth;
out vec2 spot;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 p = (corner - 0.5) * box.zw;
  // How far round it's turned, how wide the screen is, and which way he's facing.
  p = vec2(p.x * lean.x - p.y * lean.y, p.x * lean.y + p.y * lean.x);
  spot = vec2(lean.w > 0.5 ? 1.0 - corner.x : corner.x, 1.0 - corner.y);
  gl_Position = vec4((box.x + p.x) / lean.z, box.y + p.y, depth, 1.0);
}`,
  fragment: `${HEAD}
in vec2 spot;
uniform sampler2D card;
uniform float dim;
uniform float behind;
out vec4 result;
void main() {
  vec4 ink = texture(card, spot);
  if (ink.a < 0.004) discard;
  // The planet lights him from underneath, and the top of him's further off into the dark.
  vec3 air = mix(vec3(0.62, 0.63, 0.86), vec3(1.16, 0.98, 0.82), smoothstep(0.05, 0.7, spot.y));
  vec3 lit = ink.rgb * mix(vec3(1.0), air, behind);
  float seen = mix(1.0, dim, behind) * (behind > 0.5 ? 1.0 : dim);
  result = vec4(lit * seen, ink.a * (behind > 0.5 ? 1.0 : dim));
}`,
}

/** Somebody who's really there: a drawing of them, stood up in the world and turned to face us. */
export const BODY = {
  vertex: `${HEAD}
uniform mat4 view;
uniform vec3 foot;
uniform vec3 across;
uniform vec3 above;
uniform float flip;
out vec2 spot;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  spot = vec2(flip > 0.5 ? 1.0 - corner.x : corner.x, 1.0 - corner.y);
  gl_Position = view * vec4(foot + across * (corner.x - 0.5) + above * corner.y, 1.0);
}`,
  fragment: `${HEAD}
in vec2 spot;
uniform sampler2D card;
uniform vec4 tint;
out vec4 result;
void main() {
  vec4 ink = texture(card, spot);
  if (ink.a < 0.01) discard;
  result = vec4(ink.rgb * tint.rgb, ink.a) * tint.a;
}`,
}

/** Where the page is. It isn't any colour, it's only in the way. */
export const HOLE = `${HEAD}
uniform vec4 corners[4];
void main() { gl_Position = corners[gl_VertexID]; }`
