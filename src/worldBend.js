export const bendUniforms = {
  uBendX: { value: 0.0 },
  uBendY: { value: -0.00042 },
};

export function applyWorldBend(material) {
  if (!material || material.userData?.worldBent) return material;
  material.userData = { ...material.userData, worldBent: true };
  material.customProgramCacheKey = () => 'subway-world-bend-v2';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBendX = bendUniforms.uBendX;
    shader.uniforms.uBendY = bendUniforms.uBendY;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
uniform float uBendX;
uniform float uBendY;`
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 wbWorld = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  wbWorld = instanceMatrix * wbWorld;
#endif
wbWorld = modelMatrix * wbWorld;
float wbDist = max( 0.0, -wbWorld.z - 4.0 );
wbWorld.x += uBendX * wbDist * wbDist;
wbWorld.y += uBendY * wbDist * wbDist;
vec4 mvPosition = viewMatrix * wbWorld;
gl_Position = projectionMatrix * mvPosition;`
    );
  };
  return material;
}

export function updateWorldBend(time) {
  bendUniforms.uBendX.value = Math.sin(time * 0.24) * 0.00024;
  bendUniforms.uBendY.value = -0.00042 + Math.cos(time * 0.17) * 0.00005;
}
