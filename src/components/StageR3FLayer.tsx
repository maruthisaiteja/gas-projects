'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsaData from '@/data/gsa.json';

interface StageR3FLayerProps {
  progressRef: React.MutableRefObject<number>;
  activeBeat: number;
  selectedServiceId: string | null;
  onSelectService: (id: string) => void;
  reducedMotion: boolean;
  isMobile: boolean;
}

function detectWebGL2(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

function createServiceCardTexture(
  code: string,
  title: string,
  isSelected: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 510;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Card base
    ctx.fillStyle = isSelected ? '#0F6A31' : 'rgba(246, 250, 245, 0.98)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle brass header band
    ctx.fillStyle = isSelected ? '#D4A95B' : '#B5893E';
    ctx.fillRect(0, 0, canvas.width, 8);

    // Concentric hairline frame
    ctx.strokeStyle = isSelected ? 'rgba(212, 169, 91, 0.72)' : 'rgba(15, 106, 49, 0.24)';
    ctx.lineWidth = isSelected ? 6 : 3;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    // Code index
    ctx.fillStyle = isSelected ? '#E7C88B' : '#B5893E';
    ctx.font = '600 30px sans-serif';
    ctx.fillText(code, 38, 76);

    // Thin divider rule
    ctx.fillStyle = isSelected ? 'rgba(246, 250, 245, 0.24)' : 'rgba(15, 106, 49, 0.14)';
    ctx.fillRect(38, 104, canvas.width - 76, 2);

    // Service title in serif
    ctx.fillStyle = isSelected ? '#F6FAF5' : '#0B2315';
    ctx.font = '600 36px Georgia, serif';
    const words = title.split(' ');
    let line = '';
    let y = 172;
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > canvas.width - 76 && line) {
        ctx.fillText(line, 38, y);
        line = word;
        y += 46;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, 38, y);
    }

    // Bottom action cue
    ctx.fillStyle = isSelected ? 'rgba(167, 230, 189, 0.92)' : '#0F6A31';
    ctx.font = '500 22px sans-serif';
    ctx.fillText('Inspect scope ->', 38, canvas.height - 46);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface SceneContentProps {
  progressRef: React.MutableRefObject<number>;
  activeBeat: number;
  selectedServiceId: string | null;
  onSelectService: (id: string) => void;
  reducedMotion: boolean;
  onFpsDrop: () => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  progressRef,
  activeBeat,
  selectedServiceId,
  onSelectService,
  reducedMotion,
  onFpsDrop,
}) => {
  const { pointer, gl, viewport } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const serviceRingRef = useRef<THREE.Group>(null);

  // Positioned cleanly in upper-right clear sky pocket above excavator bucket & clear of left panel
  const rightCenterX = Math.max(1.85, Math.min(2.55, viewport.width * 0.19));
  const stageScale = Math.max(0.48, Math.min(0.72, viewport.width / 13.5));

  const dragState = useRef({
    dragging: false,
    lastX: 0,
    rotationOffset: 0,
    velocity: 0,
  });

  const fpsMonitor = useRef({ frames: 0, elapsed: 0, downgraded: false });

  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      dragState.current.dragging = true;
      dragState.current.lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragState.current.dragging) return;
      const dx = e.clientX - dragState.current.lastX;
      dragState.current.lastX = e.clientX;
      dragState.current.velocity = dx * 0.008;
      dragState.current.rotationOffset += dx * 0.006;
    };
    const onPointerUp = () => {
      dragState.current.dragging = false;
    };
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl]);

  const brassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#B5893E',
        emissive: '#6D5020',
        emissiveIntensity: 0.2,
        metalness: 0.85,
        roughness: 0.24,
      }),
    []
  );

  const cardTextures = useMemo(() => {
    return gsaData.services.items.map((svc) => ({
      id: svc.id,
      defaultTex: createServiceCardTexture(svc.code, svc.title, false),
      activeTex: createServiceCardTexture(svc.code, svc.title, true),
    }));
  }, []);

  useEffect(() => {
    return () => {
      cardTextures.forEach((entry) => {
        entry.defaultTex.dispose();
        entry.activeTex.dispose();
      });
    };
  }, [cardTextures]);

  const serviceCount = gsaData.services.items.length;

  useFrame((_, delta) => {
    const fm = fpsMonitor.current;
    fm.frames += 1;
    fm.elapsed += delta;
    if (fm.elapsed >= 2.0 && !fm.downgraded) {
      const avgFps = fm.frames / fm.elapsed;
      if (avgFps < 36) {
        fm.downgraded = true;
        onFpsDrop();
      }
      fm.frames = 0;
      fm.elapsed = 0;
    }

    const p = progressRef.current;

    if (rootGroupRef.current && !reducedMotion) {
      rootGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.y,
        pointer.x * 0.06,
        0.05
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        -pointer.y * 0.035,
        0.05
      );
    }

    if (serviceRingRef.current) {
      const ringVisible = activeBeat === 2 || (p >= 0.34 && p <= 0.52);
      const targetScale = ringVisible ? stageScale : 0.001;
      const lerpSpeed = ringVisible && serviceRingRef.current.scale.x < 0.05 ? 0.32 : 0.16;
      serviceRingRef.current.scale.setScalar(
        THREE.MathUtils.lerp(serviceRingRef.current.scale.x, targetScale, lerpSpeed)
      );
      serviceRingRef.current.visible = serviceRingRef.current.scale.x > 0.02;

      if (!dragState.current.dragging) {
        dragState.current.rotationOffset += dragState.current.velocity;
        dragState.current.velocity *= 0.92;
      }
      const selectedIdx = Math.max(
        0,
        gsaData.services.items.findIndex((s) => s.id === selectedServiceId)
      );
      const targetAngle = -(selectedIdx / serviceCount) * Math.PI * 2;
      serviceRingRef.current.rotation.y = THREE.MathUtils.lerp(
        serviceRingRef.current.rotation.y,
        targetAngle + dragState.current.rotationOffset,
        0.12
      );
    }
  });

  const ringRadius = 2.22;

  return (
    <>
      <ambientLight intensity={1.05} />
      <directionalLight position={[6, 8, 6]} intensity={1.85} />
      <pointLight position={[-4, 2, 5]} intensity={0.65} color="#74D395" />

      <group ref={rootGroupRef} position={[rightCenterX, 0.72, 0]}>
        <group ref={serviceRingRef} rotation={[0.22, 0, -0.04]} scale={stageScale}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMaterial}>
            <torusGeometry args={[ringRadius, 0.02, 16, 110]} />
          </mesh>

          {gsaData.services.items.map((service, idx) => {
            const angle = (idx / serviceCount) * Math.PI * 2;
            const x = Math.cos(angle) * ringRadius;
            const z = Math.sin(angle) * ringRadius;
            const isSelected = selectedServiceId === service.id;
            const texEntry = cardTextures[idx];

            return (
              <group
                key={service.id}
                position={[x, 0, z]}
                rotation={[0, -angle + Math.PI / 2, 0]}
              >
                <mesh
                  scale={isSelected ? 1.15 : 0.96}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectService(service.id);
                  }}
                  onPointerOver={() => {
                    document.body.style.cursor = 'pointer';
                  }}
                  onPointerOut={() => {
                    document.body.style.cursor = '';
                  }}
                >
                  <boxGeometry args={[0.74, 0.98, 0.04]} />
                  <meshStandardMaterial
                    map={isSelected ? texEntry.activeTex : texEntry.defaultTex}
                    roughness={0.22}
                    metalness={0.08}
                  />
                </mesh>
                <mesh position={[0, -0.54, 0]} material={brassMaterial}>
                  <sphereGeometry args={[0.042, 10, 10]} />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
    </>
  );
};

export const StageR3FLayer: React.FC<StageR3FLayerProps> = ({
  progressRef,
  activeBeat,
  selectedServiceId,
  onSelectService,
  reducedMotion,
  isMobile,
}) => {
  const [hasWebGL2, setHasWebGL2] = useState(false);
  const [dpr, setDpr] = useState<[number, number]>([1, 1.5]);

  useEffect(() => {
    setHasWebGL2(detectWebGL2());
  }, []);

  if (!hasWebGL2 || isMobile) {
    return null;
  }

  const isActive = activeBeat === 2;

  return (
    <div
      className={`fixed inset-0 z-10 transition-opacity duration-300 ${
        isActive ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden="true"
    >
      <Canvas
        dpr={dpr}
        frameloop={isActive ? 'always' : 'never'}
        camera={{ position: [0, 0.4, 9.2], fov: 38 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <SceneContent
          progressRef={progressRef}
          activeBeat={activeBeat}
          selectedServiceId={selectedServiceId}
          onSelectService={onSelectService}
          reducedMotion={reducedMotion}
          onFpsDrop={() => setDpr([1, 1.1])}
        />
      </Canvas>
    </div>
  );
};
