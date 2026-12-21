/**
 * Forward-rendered mobile lighting: one shadow map and a single, prefiltered
 * procedural reflection probe. No per-frame post-processing or asset requests.
 */
export function installIOSGraphics(T, world, renderer, {sun, rim, touch = false} = {}) {
  let probe = null;
  let ibl = 'hemisphere';
  const previousEnvironment = world.environment;
  const previousIntensity = world.environmentIntensity;
  const hemi = world.children.find(node => node.isHemisphereLight);

  // Silhouette lighting: sunlight rakes the stone and a neutral daylight rim
  // from camera-side picks up bevels on the titanium armor.
  if (sun) {
    sun.color.setHex(0xffddbb);
    sun.intensity = 2.66;
    sun.position.set(-17, 13.5, 12);
    if (sun.shadow) {
      sun.shadow.normalBias = .038;
      sun.shadow.bias = -.00016;
      // Keep one stable mobile-quality allocation, independent of DPR.
      if (!sun.shadow.map) sun.shadow.mapSize.set(touch ? 1024 : 1536, touch ? 1024 : 1536);
    }
  }
  if (rim) {
    rim.color.setHex(0xb6d8ff);
    rim.intensity = 1.68;
    rim.position.set(11.5, 7.2, -12);
  }
  if (hemi) {
    hemi.color.setHex(0xb9cae2);
    hemi.groundColor.setHex(0x686477);
    hemi.intensity = 1.13;
  }
  if (world.fog?.isFogExp2) {
    world.fog.color.setHex(0x8c838d);
    world.fog.density = .016;
  }
  renderer.toneMappingExposure = 1.14;

  // PMREM is built once from a small HDR procedural studio/sky gradient.
  // The hemisphere fallback also supports tests and devices lacking renderable
  // floating point targets. A probe failure must never stop the first frame.
  if (renderer.isWebGLRenderer &&
      (renderer.extensions?.has('EXT_color_buffer_float') ||
       renderer.extensions?.has('EXT_color_buffer_half_float'))) {
    let geometry, material, generator;
    const oldTarget = renderer.getRenderTarget();
    const oldActiveFace = renderer.getActiveCubeFace();
    const oldMip = renderer.getActiveMipmapLevel();
    const oldXR = renderer.xr.enabled;
    const oldColor = renderer.getClearColor(new T.Color());
    const oldAlpha = renderer.getClearAlpha();
    try {
      const scene = new T.Scene();
      geometry = new T.SphereGeometry(10, 20, 12);
      material = new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        toneMapped: false,
        vertexShader: `varying vec3 ray;
          void main() {
            ray=position;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
          }`,
        fragmentShader: `varying vec3 ray;
          void main() {
            vec3 n=normalize(ray);
            float sky=smoothstep(-0.32,0.84,n.y);
            vec3 light=mix(vec3(0.105,0.094,0.110),vec3(0.46,0.56,0.77),sky);
            float horizon=exp(-abs(n.y)*3.25);
            light+=vec3(0.25,0.16,0.105)*horizon;
            float skyPanel=smoothstep(0.49,0.93,dot(n,normalize(vec3(-0.43,0.53,0.62))));
            float rimPanel=smoothstep(0.62,0.98,dot(n,normalize(vec3(0.45,0.32,-0.78))));
            light+=vec3(1.60,1.48,1.32)*skyPanel;
            light+=vec3(0.65,0.96,1.38)*rimPanel;
            gl_FragColor=vec4(light,1.0);
          }`
      });
      scene.add(new T.Mesh(geometry,material));
      generator = new T.PMREMGenerator(renderer);
      probe = generator.fromScene(scene, 0, .1, 20, {size:256});
      if (probe?.texture) {
        world.environment = probe.texture;
        world.environmentIntensity = .62;
        ibl = 'procedural PBR probe';
        if (hemi) hemi.intensity = .92;
      }
    } catch {
      probe?.dispose();
      probe = null;
      world.environment = previousEnvironment;
      world.environmentIntensity = previousIntensity;
    } finally {
      renderer.setRenderTarget(oldTarget, oldActiveFace, oldMip);
      renderer.setClearColor(oldColor, oldAlpha);
      renderer.xr.enabled = oldXR;
      geometry?.dispose();
      material?.dispose();
      generator?.dispose();
    }
  }
  return {
    stats: () => ({
      ibl,
      probeFace: probe ? 256 : 0,
      shadowSize: sun?.shadow?.mapSize.x ?? 0,
      postPasses: 0
    }),
    dispose() {
      if (!probe) return;
      if (world.environment === probe.texture) {
        world.environment = previousEnvironment;
        world.environmentIntensity = previousIntensity;
      }
      probe.dispose();
      probe = null;
      ibl = 'hemisphere';
    }
  };
}
