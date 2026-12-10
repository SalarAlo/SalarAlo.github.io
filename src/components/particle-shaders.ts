import { ripple } from './particle-ripple'

export const particleVertex = /* glsl */ `
  attribute vec3 aSymbolFrom;
  attribute vec3 aSymbolTo;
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
  uniform int uPulseCount;
  uniform vec3 uPulses[${ripple.maxActive}];
  uniform float uMotion;
  uniform float uMorph;
  uniform float uTargetBlend;
  uniform float uSymbolRadius;
  uniform float uSymbolAngle;

  varying float vOpacity;
  varying float vHeat;

  vec2 withinCanvas(vec2 pixel, vec2 movement) {
    float travel = length(movement);
    if (travel < 0.001) return pixel;
    vec2 direction = movement / travel;
    vec2 room = mix(pixel, uViewport - pixel, step(vec2(0.0), direction)) - vec2(5.0);
    vec2 toEdge = room / max(abs(direction), vec2(0.001));
    float limit = max(0.0, min(toEdge.x, toEdge.y));
    float softRange = limit * 0.36;
    float freeRange = limit - softRange;
    if (travel > freeRange) {
      travel = freeRange + softRange * (1.0 - exp(-(travel - freeRange) / max(softRange, 0.001)));
    }
    return pixel + direction * travel;
  }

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
      vec3 icon = mix(aSymbolFrom, aSymbolTo, uTargetBlend);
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

    if (uHover > 0.003) {
      vec2 offset = pixel - uPointer;
      float d = length(offset);
      vec2 away = offset / max(d, 9.0);
      float strength = (1.0-smoothstep(5.0, min(78.0, uRadius*0.51), d)) * uHover * mix(0.41, 1.0, facing) * mix(1.0,0.55,uMorph);
      pixel += (away*13.0 + vec2(-away.y, away.x)*8.0) * strength;
    }

    float heat = 0.0;
    vec2 totalMovement = vec2(0.0);
    float width = clamp(uRadius*0.21, 12.0, 47.0);
    for (int i = 0; i < ${ripple.maxActive}; i++) {
      if (i >= uPulseCount) break;
      vec3 pulse = uPulses[i];
      vec2 source = uCenter + pulse.xy*uRadius;
      vec2 offset = pixel - source;
      float d = length(offset);
      if (uMotion < 0.5) {
        heat = max(heat, (1.0 - smoothstep(0.0, width*2.0, d)) * 0.72);
      } else {
        float waveDistance = (pulse.z + 0.012) * uRadius * ${ripple.speed};
        float wobbleAmplitude = width * 0.13 * smoothstep(0.0, 0.12, pulse.z);
        if (d > waveDistance + width + wobbleAmplitude || d < waveDistance - width*2.16 - wobbleAmplitude) continue;
        float angle = atan(offset.y, offset.x + 0.001);
        float wobble = wobbleAmplitude * sin(angle*5.0 - pulse.z*15.0);
        float phase = (d - waveDistance - wobble) / width;
        float front = 1.0 - smoothstep(0.16, 1.0, abs(phase));
        float echo = 0.32 * smoothstep(0.09, 0.18, pulse.z)
          * (1.0 - smoothstep(0.08, 0.76, abs(phase + 1.4)));
        float decay = 1.0 - smoothstep(0.26, ${ripple.duration}, pulse.z);
        float waveHeat = (front + echo) * decay;
        vec2 radial = offset / max(d, 7.0);
        vec2 tangent = vec2(-radial.y, radial.x);
        vec2 movement = radial * (front - echo) * min(13.0, uRadius*0.105)
          + tangent * waveHeat * sin(angle*4.0 + pulse.z*12.0) * 3.4;
        totalMovement += movement * decay;
        heat = max(heat, waveHeat);
      }
    }
    float maxTravel = ${ripple.maxTravel.toFixed(1)};
    pixel = withinCanvas(pixel, totalMovement * (maxTravel / max(maxTravel, length(totalMovement))));

    projected.xy = (pixel / uViewport - 0.5) * vec2(2.0,-2.0) * projected.w;
    gl_Position = projected;
    gl_PointSize = uDpr * mix(uPointSize, 1.74 + iconDepth*0.16, uMorph);
    float visibility = mix(1.0, smoothstep(0.21, 0.79, uMorph)*0.87, aSymbolFiller);
    vOpacity = uOpacity * mix(mix(0.24,0.9,facing), 0.84 + 0.11*iconDepth, uMorph) * visibility;
    vHeat = heat * (0.55 + 0.45 * facing) * (1.0-uMorph);
  }
`

export const particleFragment = /* glsl */ `
  varying float vOpacity;
  varying float vHeat;

  void main() {
    float distance = length(gl_PointCoord-0.5);
    float coverage = 1.0-smoothstep(0.23,0.51,distance);
    if (coverage <= 0.0 || vOpacity <= 0.001) discard;
    vec3 silver = vec3(${ripple.silver});
    vec3 crimson = vec3(${ripple.crimson.join(',')});
    gl_FragColor = vec4(mix(silver,crimson,vHeat), coverage*vOpacity);
  }
`
