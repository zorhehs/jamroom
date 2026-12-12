export const particleVertex = `
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec3 aStyle;
uniform mat4 uProjection;
uniform mat4 uView;
uniform float uTime;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uAlpha;
uniform vec3 uTint;
uniform float uTintAmount;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = aPosition;
  p.x += 0.06 * sin(uTime * 0.12 + p.y * 1.7 + p.z * 0.8);
  p.y += 0.04 * sin(uTime * 0.1 + p.x * 1.2 + p.z * 1.3);
  p.z += 0.05 * sin(uTime * 0.08 + p.x * 0.9 - p.y * 1.5);
  p += 0.006 * sin(uTime * 0.3 + aStyle.z * vec3(1.0, 1.6, 2.3));
  vec4 viewPosition = uView * vec4(p, 1.0);
  gl_Position = uProjection * viewPosition;
  float depth = -viewPosition.z;
  float size = aStyle.x * uPixelRatio * uPointScale / depth;
  float blur = min(max(3.6 - depth, 0.0) * 1.5, 2.0) * uPixelRatio;
  float alpha = aStyle.y * size * size / ((size + blur) * (size + blur));
  size += blur;
  alpha *= 1.0 - smoothstep(11.0, 16.0, depth);
  if (size < 1.5) {
    alpha *= size / 1.5;
    size = 1.5;
  }
  gl_PointSize = min(size, 14.0);
  float light = dot(aColor, vec3(0.3, 0.59, 0.11));
  vColor = mix(aColor, uTint * light * 2.3, uTintAmount);
  vAlpha = alpha * uAlpha;
}`

export const particleFragment = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 offset = gl_PointCoord * 2.0 - 1.0;
  float alpha = vAlpha * (1.0 - smoothstep(0.2, 1.0, dot(offset, offset)));
  if (alpha < 0.004) {
    discard;
  }
  gl_FragColor = vec4(vColor * alpha, alpha);
}`

export const ringVertex = `
attribute vec2 aBand;
uniform mat4 uProjection;
uniform mat4 uView;
uniform vec3 uCamera;
uniform float uSpin;
uniform float uHeight;
varying vec2 vUv;
varying float vFacing;

void main() {
  float angle = aBand.x * 6.2831853 + uSpin;
  vec3 normal = vec3(sin(angle), 0.0, cos(angle));
  vec3 p = vec3(normal.x, (aBand.y - 0.5) * uHeight, normal.z);
  gl_Position = uProjection * uView * vec4(p, 1.0);
  vUv = vec2(aBand.x, 1.0 - aBand.y);
  vFacing = dot(normal, normalize(uCamera - p));
}`

export const ringFragment = `
precision highp float;
uniform sampler2D uLetters;
uniform float uAlpha;
varying vec2 vUv;
varying float vFacing;

void main() {
  float coverage = texture2D(uLetters, vUv).a * uAlpha;
  if (coverage < 0.01) {
    discard;
  }
  vec3 front = vec3(0.97, 0.95, 1.0);
  vec3 side = vec3(0.56, 0.5, 0.7);
  vec3 back = vec3(0.27, 0.23, 0.38);
  vec3 color = vFacing > 0.0
    ? mix(side, front, smoothstep(0.0, 0.75, vFacing))
    : mix(side, back, smoothstep(0.0, 0.5, -vFacing));
  gl_FragColor = vec4(color * coverage, coverage);
}`
