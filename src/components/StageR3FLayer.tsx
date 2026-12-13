'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsaData from '@/data/gsa.json';

interface StageR3FLayerProps {
  progressRef: React.MutableRefObject<number>;
  activeChapter: number;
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

function createServiceCardTexture(code: string, title: string, isSelected: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Card glass plate background matching logo porcelain & emerald
    ctx.fillStyle = isSelected ? '#0F6A31' : 'rgba(246, 250, 245, 0.95)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Architectural hairline frame
    ctx.strokeStyle = isSelected ? '#A7E6BD' : 'rgba(15, 106, 49, 0.28)';
    ctx.lineWidth = isSelected ? 6 : 3;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    // Top discipline code label
    ctx.fillStyle = isSelected ? '#A7E6BD' : '#0F6A31';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(code, 26, 56);

    // Horizontal hairline divider
    ctx.fillStyle = isSelected ? 'rgba(167, 230, 189, 0.4)' : 'rgba(15, 106, 49, 0.16)';
    ctx.fillRect(26, 76, canvas.width - 52, 2);

    // Wrapped title text
    ctx.fillStyle = isSelected ? '#F6FAF5' : '#0B2315';
    ctx.font = '600 25px sans-serif';
    const words = title.split(' ');
    let line = '';
    let y = 122;
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > canvas.width - 52 && line) {
        ctx.fillText(line, 26, y);
        line = word;
        y += 34;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, 26, y);
    }

    // Bottom architectural stamp
    ctx.fillStyle = isSelected ? 'rgba(246, 250, 245, 0.78)' : 'rgba(43, 71, 54, 0.72)';
    ctx.font = '500 16px monospace';
    ctx.fillText('GSA · INSPECT', 26, canvas.height - 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface SceneContentProps {
  progressRef: React.MutableRefObject<number>;
  activeChapter: number;
  selectedServiceId: string | null;
  onSelectService: (id: string) => void;
  reducedMotion: boolean;
  particleBudget: number;
  onFpsDrop: () => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  progressRef,
  activeChapter,
  selectedServiceId,
  onSelectService,
  reducedMotion,
  particleBudget,
  onFpsDrop,
}) => {
  const { pointer, gl, viewport } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const isoGroupRef = useRef<THREE.Group>(null);
  const serviceRingRef = useRef<THREE.Group>(null);
  const buildLineRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);

  // Viewport-bounded positioning so rings NEVER cross behind left-column copy
  const rightCenterX = Math.max(2.35, Math.min(3.1, viewport.width * 0.25));
  const stageScale = Math.max(0.56, Math.min(0.86, viewport.width / 11.4));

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

  const particlePositions = useMemo(() => {
    const arr = new Float32Array(particleBudget * 3);
    for (let i = 0; i < particleBudget; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 12;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    return arr;
  }, [particleBudget]);

  const glassEdgeMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#E2EFE7',
        roughness: 0.16,
        metalness: 0.08,
        transmission: 0.55,
        thickness: 0.35,
        clearcoat: 1,
        transparent: true,
        opacity: 0.85,
      }),
    []
  );

  const brassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#B5893E',
        emissive: '#6D5020',
        emissiveIntensity: 0.25,
        metalness: 0.82,
        roughness: 0.26,
      }),
    []
  );

  // Labeled textures for the 9 glass cards in Chapter 3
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

  useFrame((state, delta) => {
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
    const t = reducedMotion ? 0 : state.clock.getElapsedTime();

    if (rootGroupRef.current && !reducedMotion) {
      rootGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.y,
        pointer.x * 0.08,
        0.05
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        -pointer.y * 0.04,
        0.05
      );
    }

    if (keyLightRef.current && ambientLightRef.current) {
      const dawnColor = new THREE.Color('#F5F2E4');
      const goldenColor = new THREE.Color('#F5B85D');
      const nightColor = new THREE.Color('#6F8AC8');

      if (p < 0.58) {
        keyLightRef.current.color.copy(dawnColor).lerp(goldenColor, p / 0.58);
        ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.95, 0.78, p / 0.58);
      } else {
        keyLightRef.current.color.copy(goldenColor).lerp(nightColor, (p - 0.58) / 0.42);
        ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.78, 0.48, (p - 0.58) / 0.42);
      }
    }

    // Chapter 2: 3 Orbiting ISO Rings cleanly visible only in Ch 2 band
    if (isoGroupRef.current) {
      const isoVisible = p >= 0.115 && p <= 0.275;
      const targetScale = isoVisible ? stageScale : 0.001;
      isoGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(isoGroupRef.current.scale.x, targetScale, 0.14)
      );
      isoGroupRef.current.rotation.y = reducedMotion ? 0 : t * 0.22 + p * 3.8;
    }

    // Chapter 3: 9 Labeled Glass Service Cards on Brass Orbit Ring (exclusively in Ch 3)
    if (serviceRingRef.current) {
      const ringVisible = p >= 0.26 && p <= 0.425;
      const targetScale = ringVisible ? stageScale : 0.001;
      serviceRingRef.current.scale.setScalar(
        THREE.MathUtils.lerp(serviceRingRef.current.scale.x, targetScale, 0.14)
      );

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

    // Chapter 4: Brass Build-Line Sweep (exclusively in Ch 4)
    if (buildLineRef.current) {
      const buildVisible = p >= 0.41 && p <= 0.565;
      buildLineRef.current.visible = buildVisible;
      if (buildVisible) {
        const localP = (p - 0.435) / 0.10;
        buildLineRef.current.scale.setScalar(stageScale);
        buildLineRef.current.position.y = THREE.MathUtils.lerp(
          -1.8,
          1.8,
          Math.max(0, Math.min(1, localP))
        );
        buildLineRef.current.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.5) * 0.03;
      }
    }

    // Floating Golden Particles
    if (particlesRef.current && !reducedMotion) {
      particlesRef.current.rotation.y = t * 0.025 + p * 0.6;
      particlesRef.current.position.y = Math.sin(t * 0.3) * 0.12;
    }
  });

  const ringRadius = 2.65;

  return (
    <>
      <ambientLight ref={ambientLightRef} intensity={0.85} />
      <directionalLight ref={keyLightRef} position={[6, 8, 6]} intensity={2.1} />
      <pointLight position={[-4, -2, 4]} intensity={0.75} color="#22C55E" />

      <group ref={rootGroupRef} position={[rightCenterX, 0.02, 0]}>
        {/* 3 Orbiting ISO Rings (Chapter 2) */}
        <group ref={isoGroupRef} scale={0.001}>
          <mesh rotation={[0.45, 0.2, 0]} material={brassMaterial}>
            <torusGeometry args={[1.85, 0.024, 16, 96]} />
          </mesh>
          <mesh rotation={[-0.6, 0.4, 0.3]} material={brassMaterial}>
            <torusGeometry args={[2.22, 0.02, 16, 96]} />
          </mesh>
          <mesh rotation={[0.15, -0.7, 0.55]} material={glassEdgeMaterial}>
            <torusGeometry args={[2.52, 0.02, 16, 96]} />
          </mesh>
        </group>

        {/* 9 Labeled Glass Service Cards on Orbit Ring (Chapter 3) */}
        <group ref={serviceRingRef} rotation={[0.14, 0, 0]} scale={0.001}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMaterial}>
            <torusGeometry args={[ringRadius, 0.024, 18, 120]} />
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
                  scale={isSelected ? 1.18 : 1}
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
                  <boxGeometry args={[0.82, 1.08, 0.05]} />
                  <meshStandardMaterial
                    map={isSelected ? texEntry.activeTex : texEntry.defaultTex}
                    roughness={0.28}
                    metalness={0.08}
                  />
                </mesh>
                <mesh position={[0, -0.6, 0]} material={brassMaterial}>
                  <sphereGeometry args={[0.05, 12, 12]} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Brass Build-Line Sweep (Chapter 4) */}
        <group ref={buildLineRef} visible={false}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMaterial}>
            <torusGeometry args={[2.4, 0.018, 12, 80]} />
          </mesh>
        </group>

        {/* Subtle Pollen / Firefly Particles */}
        <points ref={particlesRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            size={activeChapter >= 5 ? 0.045 : 0.036}
            color="#A7E6BD"
            transparent
            opacity={0.55}
            sizeAttenuation
          />
        </points>
      </group>
    </>
  );
};

export const StageR3FLayer: React.FC<StageR3FLayerProps> = ({
  progressRef,
  activeChapter,
  selectedServiceId,
  onSelectService,
  reducedMotion,
  isMobile,
}) => {
  const [hasWebGL2, setHasWebGL2] = useState(false);
  const [dpr, setDpr] = useState<[number, number]>([1, 1.5]);
  const [particleBudget, setParticleBudget] = useState(110);

  useEffect(() => {
    setHasWebGL2(detectWebGL2());
  }, []);

  // Skip 3D rings on <768px mobile so editorial cards & headlines stay completely unobstructed
  if (!hasWebGL2 || isMobile) {
    return null;
  }

  const interactiveCanvas = activeChapter === 3;

  return (
    <div
      className={`fixed inset-0 z-10 ${interactiveCanvas ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden="true"
    >
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0.45, 9.2], fov: 38 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <SceneContent
          progressRef={progressRef}
          activeChapter={activeChapter}
          selectedServiceId={selectedServiceId}
          onSelectService={onSelectService}
          reducedMotion={reducedMotion}
          particleBudget={particleBudget}
          onFpsDrop={() => {
            setDpr([1, 1.1]);
            setParticleBudget(45);
          }}
        />
      </Canvas>
    </div>
  );
};
