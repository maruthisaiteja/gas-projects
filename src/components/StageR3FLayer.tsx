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
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isSelected ? '#0F6A31' : 'rgba(246, 250, 245, 0.96)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = isSelected ? '#A7E6BD' : 'rgba(15, 106, 49, 0.28)';
    ctx.lineWidth = isSelected ? 6 : 3;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = isSelected ? '#A7E6BD' : '#0F6A31';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(code, 26, 52);

    ctx.fillStyle = isSelected ? 'rgba(167, 230, 189, 0.4)' : 'rgba(15, 106, 49, 0.16)';
    ctx.fillRect(26, 72, canvas.width - 52, 2);

    ctx.fillStyle = isSelected ? '#F6FAF5' : '#0B2315';
    ctx.font = '600 24px sans-serif';
    const words = title.split(' ');
    let line = '';
    let y = 118;
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > canvas.width - 52 && line) {
        ctx.fillText(line, 26, y);
        line = word;
        y += 32;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, 26, y);
    }

    ctx.fillStyle = isSelected ? 'rgba(246, 250, 245, 0.8)' : 'rgba(36, 64, 48, 0.72)';
    ctx.font = '500 15px sans-serif';
    ctx.fillText('Inspect scope', 26, canvas.height - 30);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface SceneContentProps {
  progressRef: React.MutableRefObject<number>;
  selectedServiceId: string | null;
  onSelectService: (id: string) => void;
  reducedMotion: boolean;
  onFpsDrop: () => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  progressRef,
  selectedServiceId,
  onSelectService,
  reducedMotion,
  onFpsDrop,
}) => {
  const { pointer, gl, viewport } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const serviceRingRef = useRef<THREE.Group>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);

  // Bounded strictly right-of-center in Beat 2 upper sky pocket
  const rightCenterX = Math.max(2.4, Math.min(3.15, viewport.width * 0.255));
  const stageScale = Math.max(0.54, Math.min(0.8, viewport.width / 12));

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
        emissiveIntensity: 0.22,
        metalness: 0.82,
        roughness: 0.26,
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
        pointer.x * 0.07,
        0.05
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        -pointer.y * 0.04,
        0.05
      );
    }

    if (serviceRingRef.current) {
      const ringVisible = p >= 0.35 && p <= 0.51;
      const targetScale = ringVisible ? stageScale : 0.001;
      serviceRingRef.current.scale.setScalar(
        THREE.MathUtils.lerp(serviceRingRef.current.scale.x, targetScale, 0.16)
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
        0.1
      );
    }
  });

  const ringRadius = 2.55;

  return (
    <>
      <ambientLight intensity={0.95} />
      <directionalLight ref={keyLightRef} position={[6, 8, 6]} intensity={1.9} />
      <pointLight position={[-4, -2, 4]} intensity={0.6} color="#22C55E" />

      <group ref={rootGroupRef} position={[rightCenterX, 0.32, 0]}>
        <group ref={serviceRingRef} rotation={[0.14, 0, 0]} scale={0.001}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMaterial}>
            <torusGeometry args={[ringRadius, 0.022, 16, 110]} />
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
                  scale={isSelected ? 1.16 : 1}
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
                  <boxGeometry args={[0.8, 1.06, 0.05]} />
                  <meshStandardMaterial
                    map={isSelected ? texEntry.activeTex : texEntry.defaultTex}
                    roughness={0.28}
                    metalness={0.08}
                  />
                </mesh>
                <mesh position={[0, -0.58, 0]} material={brassMaterial}>
                  <sphereGeometry args={[0.045, 10, 10]} />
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

  // Only keep the interactive 3D ring mounted on desktop Beat 2 (Disciplines)
  if (!hasWebGL2 || isMobile || activeBeat !== 2) {
    return null;
  }

  return (
    <div className="pointer-events-auto fixed inset-0 z-10" aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0.4, 9.2], fov: 38 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <SceneContent
          progressRef={progressRef}
          selectedServiceId={selectedServiceId}
          onSelectService={onSelectService}
          reducedMotion={reducedMotion}
          onFpsDrop={() => setDpr([1, 1.1])}
        />
      </Canvas>
    </div>
  );
};
