export const particleVertex = /* glsl */ `
  attribute vec2 aSymbolFrom;
  attribute vec2 aSymbolTo;
  attribute float aSymbolDepth;
  attribute float aSymbolFiller;

  uniform float uTime;
  uniform float uRadius;
  uniform float uOpacity;
  uniform float uPointSize;
  uniform float uDpr;
  uniform vec2 uViewport;
  uniform vec2 uCenter;
  uniform vec2 uPointer;
  uniform float uHover;
  uniform vec3 uPulse;
  uniform float uMotion;
  uniform float uMorph;
  uniform float uTargetBlend;
  uniform float uSymbolRadius;
  uniform float uSymbolAngle;
  uniform vec4 uGrab;

  varying float vOpacity;
  varying float vHeat;

  void main() {
    float longitude = 0.19 + uTime * 0.095;
    float sinLon = sin(longitude), cosLon = cos(longitude);
    vec3 tilted = vec3(position.x, position.y*0.971-position.z*0.239, position.y*0.239+position.z*0.971);
    vec3 p = vec3(tilted.x*cosLon+tilted.z*sinLon, tilted.y, tilted.z*cosLon-tilted.x*sinLon);
    p.z *= 0.76;

    vec4 projected = projectionMatrix * modelViewMatrix * vec4(p,1.0);
    vec2 pixel = (projected.xy / projected.w * vec2(0.5,-0.5) + 0.5) * uViewport;
    float facing = smoothstep(-0.49, 0.64, p.z);
    float iconDepth = 0.0;
    if (uMorph > 0.0) {
      vec2 destination = mix(aSymbolFrom, aSymbolTo, uTargetBlend);
      vec3 icon = vec3(destination, aSymbolDepth);
      float yCos = cos(uSymbolAngle), ySin = sin(uSymbolAngle);
      icon = vec3(icon.x*yCos+icon.z*ySin, icon.y, icon.z*yCos-icon.x*ySin);
      float pitch = 0.14 + 0.045*sin(uSymbolAngle);
      icon = vec3(icon.x, icon.y*cos(pitch)-icon.z*sin(pitch), icon.y*sin(pitch)+icon.z*cos(pitch));
      iconDepth = icon.z;

      float distance = -modelViewMatrix[3].z;
      float pixelToWorld = 2.0 * distance / (uViewport.y * projectionMatrix[1][1]);
      vec3 modelPoint = icon * (uSymbolRadius * pixelToWorld);
      vec4 iconProjection = projectionMatrix * vec4(modelPoint.xy, modelPoint.z-distance, 1.0);
      vec2 iconPixel = (iconProjection.xy / iconProjection.w * vec2(0.5,-0.5) + 0.5) * uViewport;
      pixel = mix(pixel, iconPixel, uMorph);
      projected.z = mix(projected.z/projected.w, iconProjection.z/iconProjection.w, uMorph)*projected.w;
    }

    if (dot(uGrab.zw, uGrab.zw) > 0.006) {
      float reach = clamp(uRadius * 0.67, 45.0, 130.0);
      float pull = 1.0 - smoothstep(0.0, reach, length(pixel - uGrab.xy));
      pixel += uGrab.zw * pull * pull * 0.93;
    }

    if (uHover > 0.003) {
      vec2 offset = pixel - uPointer;
      float d = length(offset);
      vec2 away = offset / max(d, 9.0);
      float strength = (1.0-smoothstep(5.0, min(78.0, uRadius*0.51), d)) * uHover * mix(0.41, 1.0, facing) * mix(1.0,0.55,uMorph);
      pixel += (away*13.0 + vec2(-away.y, away.x)*8.0) * strength;
    }

    float ripple = 0.0;
    if (uPulse.z < 0.84) {
      vec2 source = uCenter + uPulse.xy*uRadius;
      vec2 offset = pixel - source;
      float d = length(offset);
      float waveDistance = (uPulse.z + 0.012) * uRadius * 3.05;
      float width = clamp(uRadius*0.21, 12.0, 47.0);
      ripple = (1.0 - smoothstep(0.16, 1.0, abs(d-waveDistance)/width))
        * (1.0 - smoothstep(0.26, 0.84, uPulse.z));
      if (uMotion < 0.5) ripple = (1.0 - smoothstep(0.0, width*2.0, d)) * 0.72;
      pixel += offset / max(d, 7.0) * ripple * min(11.0, uRadius*0.095) * uMotion;
    }

    projected.xy = (pixel / uViewport - 0.5) * vec2(2.0,-2.0) * projected.w;
    gl_Position = projected;
    gl_PointSize = uDpr * mix(uPointSize, 1.74 + iconDepth*0.16, uMorph);
    float visibility = mix(1.0, smoothstep(0.21, 0.79, uMorph)*0.87, aSymbolFiller);
    vOpacity = uOpacity * mix(mix(0.24,0.9,facing), 0.84 + 0.11*iconDepth, uMorph) * visibility;
    vHeat = ripple * (0.55 + 0.45 * facing) * (1.0-uMorph);
  }
`

export const particleFragment = /* glsl */ `
  varying float vOpacity;
  varying float vHeat;

  void main() {
    float distance = length(gl_PointCoord-0.5);
    float coverage = 1.0-smoothstep(0.23,0.51,distance);
    if (coverage <= 0.0 || vOpacity <= 0.001) discard;
    vec3 silver = vec3(0.88);
    vec3 crimson = vec3(0.74,0.18,0.24);
    gl_FragColor = vec4(mix(silver,crimson,vHeat), coverage*vOpacity);
  }
`
