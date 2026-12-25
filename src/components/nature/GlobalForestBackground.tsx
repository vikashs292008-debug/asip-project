import React, { useEffect, useMemo, useRef, useState } from 'react';
import sylvaInnerHtml from '@threeui-sylva-html';
import sylvaThreeRuntime from '@threeui-sylva-three';
import {
  EffectiveForestTier,
  useBackgroundQuality,
} from '../../context/BackgroundQualityContext';
import { useTheme } from '../../context/ThemeContext';

const HERO_HTML_MARKER = '<main class="hero" id="hero">';
const THREE_SCRIPT_TAG = '<script src="inner-green-assets/three.min.js"><\\/script>';

interface TierConfig {
  bladesNear: number;
  bladesFar: number;
  fernsNear: number;
  flowersNear: number;
  fernsFar: number;
  flowersFar: number;
  motesCount: number;
  firefliesCount: number;
  leavesCount: number;
  maxDpr: number;
  antialias: boolean;
  allowButterfly: boolean;
  reduced: boolean;
  targetFps: number;
}

const TIER_CONFIGS: Record<EffectiveForestTier, TierConfig> = {
  high: {
    bladesNear: 155000,
    bladesFar: 46000,
    fernsNear: 44,
    flowersNear: 240,
    fernsFar: 16,
    flowersFar: 85,
    motesCount: 3600,
    firefliesCount: 72,
    leavesCount: 42,
    maxDpr: 2,
    antialias: true,
    allowButterfly: true,
    reduced: false,
    targetFps: 60,
  },
  balanced: {
    bladesNear: 78000,
    bladesFar: 22000,
    fernsNear: 28,
    flowersNear: 140,
    fernsFar: 10,
    flowersFar: 48,
    motesCount: 1800,
    firefliesCount: 44,
    leavesCount: 24,
    maxDpr: 1.5,
    antialias: true,
    allowButterfly: true,
    reduced: false,
    targetFps: 48,
  },
  performance: {
    bladesNear: 34000,
    bladesFar: 10000,
    fernsNear: 16,
    flowersNear: 70,
    fernsFar: 6,
    flowersFar: 22,
    motesCount: 850,
    firefliesCount: 24,
    leavesCount: 12,
    maxDpr: 1.15,
    antialias: false,
    allowButterfly: false,
    reduced: false,
    targetFps: 36,
  },
  reduced: {
    bladesNear: 26000,
    bladesFar: 8000,
    fernsNear: 12,
    flowersNear: 50,
    fernsFar: 4,
    flowersFar: 16,
    motesCount: 400,
    firefliesCount: 0,
    leavesCount: 0,
    maxDpr: 1,
    antialias: false,
    allowButterfly: false,
    reduced: true,
    targetFps: 15,
  },
};

/**
 * Adapts the MIT-licensed SylvaLivingWorldScene from @designcodeio/threeui (used in the portfolio)
 * with adaptive quality presets, WebGL context-loss fallback, visibility pause without teardown,
 * parent pointer/touch bridge, and luminous forest fireflies & falling leaves.
 */
function buildDreamConnectForestDoc(cfg: TierConfig): string {
  const heroIdx = sylvaInnerHtml.indexOf(HERO_HTML_MARKER);
  const threeIdx = sylvaInnerHtml.indexOf(THREE_SCRIPT_TAG);
  if (heroIdx < 0 || threeIdx < 0 || threeIdx <= heroIdx) {
    throw new Error('Could not initialize SylvaLivingWorldScene runtime.');
  }

  const headAndBody =
    `${sylvaInnerHtml.slice(0, heroIdx)}` +
    `<main class="hero" id="hero"><canvas id="scene" role="img" aria-label="DreamConnect Living 3D Forest"></canvas><div class="stage" id="stage" aria-hidden="true"></div></main>\n` +
    `${sylvaInnerHtml.slice(threeIdx)}`;

  const customCss = `
<style data-dreamconnect-forest>
  html, body {
    width: 100% !important;
    height: 100% !important;
    min-height: 0 !important;
    margin: 0 !important;
    overflow: hidden !important;
    background: #07110b !important;
  }
  body {
    position: relative !important;
    background:
      radial-gradient(ellipse 68% 42% at 50% 10%, rgba(16, 60, 36, 0.72) 0%, transparent 62%),
      radial-gradient(ellipse 46% 34% at 82% 18%, rgba(34, 197, 94, 0.14) 0%, transparent 64%),
      linear-gradient(155deg, #0b2412 0%, #07110b 70%) !important;
  }
  .hero { height: 100% !important; min-height: 0 !important; }
  #scene { pointer-events: none !important; display: block; width: 100%; height: 100%; }
</style>`;

  const configScript = `
<script>
  window.__DC_CFG__ = ${JSON.stringify(cfg)};
  window.__DC_PAUSED__ = false;
</script>`;

  let doc = headAndBody
    .replace('</head>', `${customCss}${configScript}</head>`)
    .replace(THREE_SCRIPT_TAG, `<script data-threeui-three>${sylvaThreeRuntime}<\\/script>`);

  // Inject parent-window WebGL/fallback reporter & context loss resilience
  doc = doc.replace(
    "var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;",
    "var CFG = window.__DC_CFG__ || {}; var REDUCED = !!CFG.reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches;"
  );

  // Replace raw rAF loop with visibility-aware + FPS-capped loop so tab switching never crashes or burns battery
  doc = doc.replace(
    '(function loop() { requestAnimationFrame(loop); tick(); })();',
    `var __dcLastFrame = 0;
     var __dcMinStep = CFG.targetFps ? (1000 / CFG.targetFps) : 16;
     (function loop(now) {
       requestAnimationFrame(loop);
       if (window.__DC_PAUSED__ || document.hidden || REDUCED) return;
       if (now && __dcLastFrame && (now - __dcLastFrame) < (__dcMinStep - 1.5)) return;
       __dcLastFrame = now || performance.now();
       tick();
     })();`
  );

  // Adaptive blade, fern, flower, pixelRatio, antialias & butterfly controls
  doc = doc.replace(
    'var BLADES_NEAR = small ? 70000 : 190000;\n    var BLADES_FAR  = small ? 20000 :  60000;',
    `var BLADES_NEAR = CFG.bladesNear || (small ? 55000 : 155000);
     var BLADES_FAR  = CFG.bladesFar  || (small ? 16000 : 46000);`
  );

  doc = doc.replace(
    'renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !small });',
    `try {
       renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: CFG.antialias !== undefined ? CFG.antialias : !small, powerPreference: 'high-performance' });
     } catch (glErr) {
       try { window.parent.postMessage({ type: 'dreamconnect:forest-status', status: 'fallback' }, '*'); } catch (_) {}
       return;
     }
     canvas.addEventListener('webglcontextlost', function (ev) {
       ev.preventDefault();
       window.__DC_PAUSED__ = true;
       try { window.parent.postMessage({ type: 'dreamconnect:forest-status', status: 'fallback' }, '*'); } catch (_) {}
     }, false);
     canvas.addEventListener('webglcontextrestored', function () {
       window.__DC_PAUSED__ = false;
       try { window.parent.postMessage({ type: 'dreamconnect:forest-status', status: 'active' }, '*'); } catch (_) {}
     }, false);`
  );

  doc = doc.replace(
    'renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2));',
    'renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CFG.maxDpr || (small ? 1.35 : 2)));'
  );

  doc = doc.replace(
    'blades: BLADES_NEAR, ferns: small ? 26 : 46, flowers: small ? 120 : 260,',
    'blades: BLADES_NEAR, ferns: CFG.fernsNear || (small ? 22 : 44), flowers: CFG.flowersNear || (small ? 100 : 240),'
  );

  doc = doc.replace(
    'blades: BLADES_FAR, ferns: small ? 8 : 16, flowers: small ? 40 : 90,',
    'blades: BLADES_FAR, ferns: CFG.fernsFar || (small ? 8 : 16), flowers: CFG.flowersFar || (small ? 36 : 85),'
  );

  doc = doc.replace(
    'if (!small) bf = buildButterfly(nearGroup, nearLimbs, nearGroup.userData.uni);',
    'if (CFG.allowButterfly !== false) bf = buildButterfly(nearGroup, nearLimbs, nearGroup.userData.uni);'
  );

  doc = doc.replace(
    'var COUNT = (NARROW.matches || (window.innerWidth * window.innerHeight) < 620000) ? 1500 : 4200;',
    'var COUNT = CFG.motesCount || ((NARROW.matches || (window.innerWidth * window.innerHeight) < 620000) ? 1200 : 3600);'
  );

  // Enhance buildAmbient with glowing warm-emerald fireflies (#a5f3a8) & notify parent when first two frames render
  doc = doc.replace(
    'if (++frames === 2) window.__ready = true;',
    `if (++frames === 2) {
       window.__ready = true;
       try { window.parent.postMessage({ type: 'dreamconnect:forest-status', status: 'active' }, '*'); } catch (_) {}
     }`
  );

  doc = doc.replace(
    'buildCursorSpray();',
    `buildCursorSpray();
     // DreamConnect Glowing Emerald Fireflies (#a5f3a8)
     var FF_N = CFG.firefliesCount || 0;
     if (FF_N > 0) {
       var ffPos = new Float32Array(FF_N * 3);
       var ffSeed = new Float32Array(FF_N * 4);
       for (var fi = 0; fi < FF_N; fi++) {
         ffPos[fi * 3]     = (Math.random() - 0.5) * 2600;
         ffPos[fi * 3 + 1] = (Math.random() - 0.5) * 1250;
         ffPos[fi * 3 + 2] = -180 + Math.random() * 680;
         ffSeed[fi * 4]     = Math.random() * 6.283;
         ffSeed[fi * 4 + 1] = 0.4 + Math.random() * 0.85;
         ffSeed[fi * 4 + 2] = 0.6 + Math.random() * 1.4;
         ffSeed[fi * 4 + 3] = 1.6 + Math.random() * 2.1;
       }
       var ffGeo = new THREE.BufferGeometry();
       ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
       ffGeo.setAttribute('seed', new THREE.BufferAttribute(ffSeed, 4));
       var ffTex = radialTexture(64, [
         [0, 'rgba(240,253,244,1)'],
         [0.25, 'rgba(165,243,168,0.85)'],
         [0.6, 'rgba(34,197,94,0.28)'],
         [1, 'rgba(34,197,94,0)']
       ]);
       var fireflies = new THREE.Points(ffGeo, new THREE.ShaderMaterial({
         uniforms: { uTime: uTime, uMap: { value: ffTex }, uSize: { value: 26 }, uScale: { value: 440 } },
         transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
         vertexShader: [
           'attribute vec4 seed;',
           'uniform float uTime, uSize, uScale;',
           'varying float vGlow;',
           'void main(){',
           '  float ph = seed.x, sp = seed.y, am = seed.z;',
           '  vec3 p = position;',
           '  p.x += sin(uTime * sp * 0.7 + ph) * 65.0 * am;',
           '  p.y += cos(uTime * sp * 0.52 + ph * 1.7) * 44.0 * am;',
           '  p.z += sin(uTime * sp * 0.41 + ph * 0.8) * 38.0;',
           '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
           '  gl_PointSize = uSize * seed.w * (uScale / max(-mv.z, 1.0));',
           '  vGlow = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (1.2 + sp * 1.8) + ph * 2.3), 2.0);',
           '  gl_Position = projectionMatrix * mv;',
           '}'
         ].join('\\\\n'),
         fragmentShader: [
           'precision highp float;',
           'uniform sampler2D uMap;',
           'varying float vGlow;',
           'void main(){',
           '  vec4 t = texture2D(uMap, gl_PointCoord);',
           '  gl_FragColor = vec4(t.rgb, t.a * vGlow * 0.85);',
           '}'
         ].join('\\\\n')
       }));
       fireflies.frustumCulled = false;
       fireflies.renderOrder = 8;
       scene.add(fireflies);
     }`
  );

  // Bridge pointer/touch/visibility messages from parent app (so overlay UI never blocks forest parallax!)
  doc = doc.replace(
    'window.addEventListener(\'pointerleave\', function () {',
    `window.addEventListener('message', function (ev) {
       var data = ev && ev.data;
       if (!data || typeof data.type !== 'string') return;
       if (data.type === 'dreamconnect:pointer') {
         pointer.x = data.nx;
         pointer.y = data.ny;
         ndc.x = data.nx;
         ndc.y = -data.ny;
       } else if (data.type === 'dreamconnect:visibility') {
         window.__DC_PAUSED__ = !!data.hidden;
       } else if (data.type === 'dreamconnect:dispose') {
         window.__DC_PAUSED__ = true;
         try {
           if (renderer) renderer.dispose();
         } catch (_) {}
       }
     });
     window.addEventListener('pointerleave', function () {`
  );

  // If Three.js fails to load or build throws, notify fallback gracefully
  doc = doc.replace(
    'if (!window.THREE) { ready(); return; }',
    `if (!window.THREE) {
       try { window.parent.postMessage({ type: 'dreamconnect:forest-status', status: 'fallback' }, '*'); } catch (_) {}
       ready();
       return;
     }`
  );

  doc = doc.replace(
    'catch (err) { console.error(err); }',
    `catch (err) {
       try { window.parent.postMessage({ type: 'dreamconnect:forest-status', status: 'fallback' }, '*'); } catch (_) {}
     }`
  );

  return doc;
}

const FALLING_LEAVES = [
  { left: '8%', delay: '0s', duration: '15s', size: 12 },
  { left: '22%', delay: '3.2s', duration: '18s', size: 10 },
  { left: '39%', delay: '6.1s', duration: '16s', size: 13 },
  { left: '57%', delay: '1.8s', duration: '19s', size: 11 },
  { left: '74%', delay: '4.5s', duration: '17s', size: 12 },
  { left: '89%', delay: '7.4s', duration: '15s', size: 10 },
];

export const GlobalForestBackground: React.FC = () => {
  const { effectiveTier, webglStatus, setWebglStatus } = useBackgroundQuality();
  const { isAnimated } = useTheme();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [mountNonce, setMountNonce] = useState(0);

  const cfg = TIER_CONFIGS[effectiveTier];

  const srcDoc = useMemo(() => {
    if (!isAnimated) return null;
    try {
      return buildDreamConnectForestDoc(cfg);
    } catch {
      return null;
    }
  }, [cfg, isAnimated]);

  useEffect(() => {
    if (!isAnimated) {
      setWebglStatus('fallback');
      return;
    }
    setWebglStatus(srcDoc ? 'loading' : 'fallback');
  }, [isAnimated, setWebglStatus, srcDoc]);

  // Fallback timeout in case restricted iframe or slow software WebGL stalls
  useEffect(() => {
    if (!srcDoc) return;
    const timer = window.setTimeout(() => {
      setWebglStatus((prev) => (prev === 'loading' ? 'fallback' : prev));
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [setWebglStatus, srcDoc, mountNonce]);

  // Handle status messages from the living forest scene
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.data?.type !== 'dreamconnect:forest-status') return;
      if (ev.data.status === 'active') setWebglStatus('active');
      if (ev.data.status === 'fallback') setWebglStatus('fallback');
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [setWebglStatus]);

  // Pause rendering when browser tab is hidden or user switched to Light/Dark static theme
  useEffect(() => {
    const syncVisibility = () => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'dreamconnect:visibility', hidden: document.hidden || !isAnimated },
        '*'
      );
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, [isAnimated]);

  // Pass pointer & touch movements passively to forest scene without blocking UI clicks/scrolls
  useEffect(() => {
    if (!isAnimated || effectiveTier === 'reduced') return;
    let rafId = 0;
    let pending: { nx: number; ny: number } | null = null;

    const flush = () => {
      rafId = 0;
      if (!pending || !iframeRef.current?.contentWindow) return;
      iframeRef.current.contentWindow.postMessage(
        { type: 'dreamconnect:pointer', nx: pending.nx, ny: pending.ny },
        '*'
      );
      pending = null;
    };

    const schedulePoint = (clientX: number, clientY: number) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pending = {
        nx: (clientX / w) * 2 - 1,
        ny: (clientY / h) * 2 - 1,
      };
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onPointerMove = (e: PointerEvent) => schedulePoint(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) schedulePoint(t.clientX, t.clientY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [effectiveTier]);

  if (!isAnimated) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 w-full h-dvh min-h-screen pointer-events-none select-none overflow-hidden"
      style={{
        zIndex: 0,
        background:
          'radial-gradient(ellipse at 50% 15%, #183d25 0%, transparent 56%), linear-gradient(155deg, #0b2412 0%, #07110b 72%)',
      }}
      aria-hidden="true"
      data-forest-tier={effectiveTier}
      data-forest-status={webglStatus}
    >
      {/* Persistent Single-Instance 3D SylvaLivingWorldScene Runtime */}
      {srcDoc && (
        <iframe
          key={`${effectiveTier}-${mountNonce}`}
          ref={iframeRef}
          title="DreamConnect Living 3D Forest"
          srcDoc={srcDoc}
          sandbox="allow-scripts"
          className="absolute inset-0 w-full h-full border-0 pointer-events-none block"
          style={{
            opacity: webglStatus === 'fallback' ? 0 : 1,
            transition: 'opacity 0.55s ease',
          }}
        />
      )}

      {/* Lightweight CSS/SVG Forest Fallback & Subtle Atmospheric Sunlight / Falling Leaves */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
        style={{ opacity: webglStatus === 'fallback' ? 1 : 0.72 }}
      >
        {/* Volumetric forest canopy sunlight shafts */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(70% 45% at 28% 8%, rgba(165, 243, 168, 0.08), transparent 60%), radial-gradient(50% 40% at 80% 22%, rgba(34, 197, 94, 0.09), transparent 65%)',
          }}
        />

        {/* Silhouette foliage fallback visible if WebGL is unavailable */}
        {webglStatus === 'fallback' && (
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full opacity-55"
          >
            <path
              d="M0,740 Q280,620 580,690 T1160,640 T1440,680 L1440,900 L0,900 Z"
              fill="#0c2617"
            />
            <path
              d="M0,790 Q360,700 720,760 T1440,730 L1440,900 L0,900 Z"
              fill="#07180e"
            />
          </svg>
        )}

        {/* Wind-drifting subtle leaves (disabled in reduced motion mode) */}
        {effectiveTier !== 'reduced' && (
          <div className="absolute inset-0 overflow-hidden">
            {FALLING_LEAVES.slice(0, effectiveTier === 'performance' ? 3 : 6).map((leaf, i) => (
              <span
                key={i}
                className="dream-leaf"
                style={{
                  left: leaf.left,
                  width: leaf.size,
                  height: leaf.size * 0.65,
                  animationDelay: leaf.delay,
                  animationDuration: leaf.duration,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Depth Readability Veil */}
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-300"
        style={{
          background:
            'linear-gradient(180deg, rgba(7, 17, 11, 0.18) 0%, rgba(7, 17, 11, 0.28) 45%, rgba(7, 17, 11, 0.68) 100%)',
        }}
      />

      {/* Recoverable hidden trigger for WebGL retry on rare software fallback */}
      {webglStatus === 'fallback' && false && (
        <button type="button" onClick={() => setMountNonce((n) => n + 1)}>
          Retry
        </button>
      )}
    </div>
  );
};
