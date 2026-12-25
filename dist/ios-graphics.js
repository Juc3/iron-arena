import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js';
/** Budgeted forward lighting. A measured HDR panorama hydrates only on an idle
 * frame. Procedural ambient persists for dark/storm presets or GPU fallback.
 * Reflections are distant IBL, not local ray tracing or dynamic GI. */
export function installIOSGraphics(T, world, renderer, {sun, rim, touch = false, localGateBounce = true, shadowSpan = 38.9} = {}) {
  let probe = null, measured = null, pendingHDR = null, measuredKey=null;
  let ibl = 'hemisphere', hdrStatus = 'waiting', hdrEpoch=0, weather='golden-dawn';
  let quality = 'auto';
  const HDR_SOURCE={day:new URL('./lighting/industrial-sunset-1k.hdr',import.meta.url),night:new URL('./lighting/qwantani-night-1k.hdr',import.meta.url)};
  const floatRenderable=()=>!!(renderer.isWebGLRenderer && (renderer.extensions?.has('EXT_color_buffer_float') || renderer.extensions?.has('EXT_color_buffer_half_float')));
  const weatherKey=()=>['moonlit-night','foundry-midnight','blue-hour'].includes(weather)?'night':['distant-thunder','rain-squall'].includes(weather)?null:'day';
  const selectEnvironment=()=>{world.environment=measured&&measuredKey===weatherKey()?measured.texture:probe?.texture??previousEnvironment;ibl=world.environment===measured?.texture&&measured?'Measured '+measuredKey+' HDRI · Poly Haven':probe?'Procedural HDR probe':'hemisphere';};
  const previousEnvironment = world.environment;
  const previousIntensity = world.environmentIntensity;
  const hemi = world.children.find(node => node.isHemisphereLight);
  let gateBounce = null;

  // Silhouette lighting: sunlight rakes the stone and a neutral daylight rim
  // from camera-side picks up bevels on the titanium armor.
  if (sun) {
    sun.color.setHex(0xffddbb);
    sun.intensity = 2.66;
    sun.position.set(-17, 13.5, 12);
    if (sun.shadow) {
      sun.shadow.normalBias = .023;
      sun.shadow.bias = -.00014;
      sun.shadow.intensity = .96;
      // Keep the complete 18 m training disk in view, not the empty world.
      // With the weather direction above y=9 this still leaves margin for feet.
      const f=Math.max(1,Number.isFinite(shadowSpan)?shadowSpan/38.9:1);
      Object.assign(sun.shadow.camera,{left:-19.45*f,right:19.45*f,bottom:-19.15*f,top:20.75*f,near:.65,far:56*f});
      sun.shadow.camera.updateProjectionMatrix();
      // One power-of-two allocation, independent of DPR. No second shadow pass.
      if (!sun.shadow.map) sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
    }
  }
  if (rim) {
    rim.color.setHex(0xb6d8ff);
    rim.intensity = 1.68;
    // Sky presets alter energy but not this shallow cross-rake.
    rim.position.set(12, 5.9, 4.5);
  }
  if (hemi) {
    hemi.color.setHex(0xb9cae2);
    hemi.groundColor.setHex(0x585664);
    hemi.intensity = 1.13;
  }
  if (world.fog?.isFogExp2) {
    world.fog.color.setHex(0x8c838d);
    world.fog.density = .016;
  }
  renderer.toneMappingExposure = 1.04;

  // Local bounce from the gate's pale stone, angled across the spawn instead
  // of another global fill. Its bounded cone is a deliberate art light, not
  // dynamic GI; it stays still and never allocates a shadow or light cookie.
  if (localGateBounce && T.SpotLight) {
    gateBounce = new T.SpotLight(0xbcd8fc, touch ? 37 : 43, 15.2, .70, .78, 2);
    gateBounce.name = 'Pale stone return at training gate';
    gateBounce.position.set(-5.1, 5.1, 9.5);
    gateBounce.target.position.set(1.2, .8, 5.6);
    gateBounce.castShadow = false;
    world.add(gateBounce,gateBounce.target);
  }

  // PMREM is built once from a small HDR procedural studio/sky gradient.
  // The hemisphere fallback also supports tests and devices lacking renderable
  // floating point targets. A probe failure must never stop the first frame.
  if (floatRenderable()) {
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
            vec3 light=mix(vec3(0.043,0.045,0.055),vec3(0.40,0.48,0.63),sky);
            float horizon=exp(-abs(n.y)*3.25);
            light+=vec3(0.20,0.145,0.092)*horizon;
            float skyPanel=smoothstep(0.66,0.94,dot(n,normalize(vec3(-0.43,0.53,0.62))));
            float rimPanel=smoothstep(0.72,0.98,dot(n,normalize(vec3(0.71,0.22,0.53))));
            light+=vec3(2.38,2.20,1.97)*skyPanel;
            light+=vec3(1.04,1.40,1.92)*rimPanel;
            gl_FragColor=vec4(light,1.0);
          }`
      });
      scene.add(new T.Mesh(geometry,material));
      generator = new T.PMREMGenerator(renderer);
      probe = generator.fromScene(scene, 0, .1, 20, {size:256});
      if (probe?.texture) {
        world.environment = probe.texture;
        world.environmentIntensity = .67;
        ibl = 'Procedural HDR probe';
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
  // Network transfer and GPU hydration are split. Upload never starts on an
  // active attack, roll, or first input; the game invokes update at idle gates.
  function update() {
    if(!floatRenderable()||typeof globalThis.fetch!=='function')return false;
    const key=weatherKey();
    if(hdrStatus==='waiting'&&key){
      hdrStatus='downloading '+key;const epoch=hdrEpoch;
      fetch(HDR_SOURCE[key]).then(r=>{if(!r.ok)throw Error('HDR source unavailable');return r.arrayBuffer();}).then(bytes=>{
        if(epoch!==hdrEpoch)return;
        if(bytes.byteLength>2_000_000)throw Error('HDR source budget');
        pendingHDR=bytes;hdrStatus='decoded '+key+' bytes ready';
      }).catch(()=>{if(epoch===hdrEpoch)hdrStatus='unavailable';});
      return false;
    }
    if(!pendingHDR||!key)return false;
    let texture,generator;
    const oldTarget=renderer.getRenderTarget(),oldFace=renderer.getActiveCubeFace(),oldMip=renderer.getActiveMipmapLevel();
    const oldColor=renderer.getClearColor(new T.Color()),oldAlpha=renderer.getClearAlpha(),oldXR=renderer.xr.enabled;
    try{
      const data=new HDRLoader().parse(pendingHDR);
      if(data.width!==1024||data.height!==512)throw Error('HDR source dimensions');
      texture=new T.DataTexture(data.data,data.width,data.height,T.RGBAFormat,data.type);
      texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.LinearSRGBColorSpace;
      texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.flipY=true;texture.needsUpdate=true;
      generator=new T.PMREMGenerator(renderer);measured=generator.fromEquirectangular(texture);
      if(!measured?.texture)throw Error('HDR PMREM missing');
      measuredKey=key;hdrStatus='measured '+key;selectEnvironment();
    }catch{measured?.dispose();measured=null;hdrStatus='unavailable';selectEnvironment();}
    finally{pendingHDR=null;renderer.setRenderTarget(oldTarget,oldFace,oldMip);renderer.setClearColor(oldColor,oldAlpha);renderer.xr.enabled=oldXR;texture?.dispose();generator?.dispose();}
    return true;
  }
  return {
    update,
    setWeather(id){const prior=weatherKey();weather=id;
      if(prior!==weatherKey()){++hdrEpoch;pendingHDR=null;hdrStatus='waiting';
        if(measured){world.environment=probe?.texture??previousEnvironment;measured.dispose();measured=null;measuredKey=null;}
      }selectEnvironment();},
    setQuality(mode){
      quality=mode;
      const sh=sun?.shadow;if(!sh)return;
      const requested=mode==='detail'?4096:touch?1024:2048;
      // A single shadow map, never larger than the renderer can address.
      const maximum=renderer.capabilities?.maxTextureSize??4096;
      const edge=Math.min(requested,2**Math.floor(Math.log2(Math.max(1,maximum))));
      if(sh.mapSize.x===edge&&sh.mapSize.y===edge)return;
      sh.map?.dispose();sh.map=null;sh.mapSize.setScalar(edge);sh.needsUpdate=true;
    },
    stats: () => ({
      ibl,
      probeFace: measured&&measuredKey===weatherKey()||probe ? 256 : 0,
      hdrStatus, quality,
      shadowSize: sun?.shadow?.mapSize.x ?? 0,
      shadowSpan: sun ? Math.abs(sun.shadow.camera.right-sun.shadow.camera.left) : 0,
      localBounce: gateBounce !== null,
      postPasses: 0
    }),
    invalidateGPU() {
      // Render-target texels are lost. Reset to direct fill and rehydrate
      // measured lighting opportunistically at a safe frame after restoration.
      ++hdrEpoch;pendingHDR=null;hdrStatus='waiting';
      if(probe||measured)world.environment=previousEnvironment;
      probe?.dispose();measured?.dispose();probe=measured=null;measuredKey=null;ibl='hemisphere';
    },
    dispose() {
      if (gateBounce) {world.remove(gateBounce,gateBounce.target);gateBounce=null;}
      this.invalidateGPU();
    }
  };
}
