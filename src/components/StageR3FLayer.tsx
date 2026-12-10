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

interface SceneContentProps {
  progressRef: React.MutableRefObject<number>;
  activeChapter: number;
  selectedServiceId: string | null;
  onSelectService: (id: string) => void;
  reducedMotion: boolean;
  isMobile: boolean;
  particleBudget: number;
  onFpsDrop: () => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  progressRef,
  activeChapter,
  selectedServiceId,
  onSelectService,
  reducedMotion,
  isMobile,
  particleBudget,
  onFpsDrop,
}) => {
  const { pointer, gl } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const isoGroupRef = useRef<THREE.Group>(null);
  const serviceRingRef = useRef<THREE.Group>(null);
  const buildLineRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);

  // Drag-to-rotate state for Chapter 3 glass card ring
  const dragState = useRef({
    dragging: false,
    lastX: 0,
    rotationOffset: 0,
    velocity: 0,
  });

  // FPS Governor rolling check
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

  // Pollen / Firefly Particles Geometry
  const particlePositions = useMemo(() => {
    const arr = new Float32Array(particleBudget * 3);
    for (let i = 0; i < particleBudget; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    return arr;
  }, [particleBudget]);

  // Physical glass material shared across the 9 service cards
  const glassMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#F3F6EE',
        roughness: 0.12,
        metalness: 0.05,
        transmission: isMobile ? 0.35 : 0.72,
        thickness: 0.45,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.86,
      }),
    [isMobile]
  );

  const brassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#C89B42',
        emissive: '#9B7222',
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.25,
      }),
    []
  );

  const serviceCount = gsaData.services.items.length; // 9 services

  useFrame((state, delta) => {
    // FPS governor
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

    // Pointer parallax on root group (gentle when reducedMotion is false)
    if (rootGroupRef.current && !reducedMotion) {
      rootGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.y,
        pointer.x * 0.12,
        0.05
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        -pointer.y * 0.06,
        0.05
      );
    }

    // Lighting Arc: Dawn (#F3F6EE) -> Golden Hour (#F5BA62) -> Night (#6880B8)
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

    // Chapter 2: 3 Orbiting ISO Rings
    if (isoGroupRef.current) {
      const isoVisible = p >= 0.08 && p <= 0.34;
      const targetScale = isoVisible ? 1 : 0.001;
      isoGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(isoGroupRef.current.scale.x, targetScale, 0.1)
      );
      isoGroupRef.current.rotation.y = t * 0.25 + p * 4.5;
    }

    // Chapter 3: 9 Glass Cards on Glowing Brass Orbit Line
    if (serviceRingRef.current) {
      const ringVisible = p >= 0.24 && p <= 0.48;
      const targetScale = ringVisible ? (isMobile ? 0.78 : 0.96) : 0.001;
      serviceRingRef.current.scale.setScalar(
        THREE.MathUtils.lerp(serviceRingRef.current.scale.x, targetScale, 0.1)
      );

      if (!dragState.current.dragging) {
        dragState.current.rotationOffset += dragState.current.velocity;
        dragState.current.velocity *= 0.94;
      }
      const selectedIdx = Math.max(
        0,
        gsaData.services.items.findIndex((s) => s.id === selectedServiceId)
      );
      const targetAngle = -(selectedIdx / serviceCount) * Math.PI * 2;
      serviceRingRef.current.rotation.y = THREE.MathUtils.lerp(
        serviceRingRef.current.rotation.y,
        targetAngle + dragState.current.rotationOffset + (p - 0.285) * 4.2,
        0.08
      );
    }

    // Chapter 4: Brass Build-Line Sweep
    if (buildLineRef.current) {
      const buildVisible = p >= 0.4 && p <= 0.62;
      buildLineRef.current.visible = buildVisible;
      if (buildVisible) {
        const localP = (p - 0.43) / 0.145;
        buildLineRef.current.position.y = THREE.MathUtils.lerp(-2.2, 2.2, Math.max(0, Math.min(1, localP)));
        buildLineRef.current.rotation.z = Math.sin(t * 0.5) * 0.04;
      }
    }

    // Floating Pollen / Firefly Particles
    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * 0.03 + p * 0.8;
      particlesRef.current.position.y = Math.sin(t * 0.35) * 0.18;
    }
  });

  return (
    <>
      <ambientLight ref={ambientLightRef} intensity={0.85} />
      <directionalLight ref={keyLightRef} position={[6, 8, 6]} intensity={2.1} />
      <pointLight position={[-5, -2, 4]} intensity={0.9} color="#22C55E" />

      <group ref={rootGroupRef} position={[isMobile ? 0 : 2.1, 0.05, 0]}>
        {/* 3 Orbiting ISO Rings (Chapter 2) */}
        <group ref={isoGroupRef} scale={0.001}>
          <mesh rotation={[0.45, 0.2, 0]} material={brassMaterial}>
            <torusGeometry args={[2.1, 0.024, 16, 96]} />
          </mesh>
          <mesh rotation={[-0.6, 0.4, 0.3]} material={brassMaterial}>
            <torusGeometry args={[2.55, 0.02, 16, 96]} />
          </mesh>
          <mesh rotation={[0.15, -0.7, 0.55]} material={glassMaterial}>
            <torusGeometry args={[2.95, 0.022, 16, 96]} />
          </mesh>
        </group>

        {/* 9 Glass Service Cards on Glowing Brass Orbit Ring (Chapter 3) */}
        <group ref={serviceRingRef} rotation={[0.16, 0, 0]} scale={0.001}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMaterial}>
            <torusGeometry args={[3.1, 0.026, 18, 120]} />
          </mesh>

          {gsaData.services.items.map((service, idx) => {
            const angle = (idx / serviceCount) * Math.PI * 2;
            const radius = 3.1;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const isSelected = selectedServiceId === service.id;

            return (
              <group
                key={service.id}
                position={[x, 0, z]}
                rotation={[0, -angle + Math.PI / 2, 0]}
              >
                <mesh
                  material={glassMaterial}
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
                  <boxGeometry args={[0.88, 1.18, 0.06]} />
                </mesh>
                {/* Gold pin node connecting card to orbit ring */}
                <mesh position={[0, -0.64, 0]} material={brassMaterial}>
                  <sphereGeometry args={[0.055, 12, 12]} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Brass Build-Line Sweep (Chapter 4) */}
        <group ref={buildLineRef} visible={false}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMaterial}>
            <torusGeometry args={[2.8, 0.018, 12, 80]} />
          </mesh>
        </group>

        {/* Floating Golden Pollen / Firefly Particles */}
        <points ref={particlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[particlePositions, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            size={activeChapter >= 5 ? 0.06 : 0.045}
            color="#E0B457"
            transparent
            opacity={0.72}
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
  const [dpr, setDpr] = useState<[number, number]>(isMobile ? [1, 1.15] : [1, 1.5]);
  const [particleBudget, setParticleBudget] = useState(isMobile ? 55 : 140);

  useEffect(() => {
    setHasWebGL2(detectWebGL2());
  }, []);

  if (!hasWebGL2) {
    return null;
  }

  // Only allow pointer capture on canvas during Chapter 3 (interactive 9-card glass ring)
  const interactiveCanvas = activeChapter === 3;

  return (
    <div
      className={`fixed inset-0 z-10 ${interactiveCanvas ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden="true"
    >
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0.5, 9.2], fov: 38 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <SceneContent
          progressRef={progressRef}
          activeChapter={activeChapter}
          selectedServiceId={selectedServiceId}
          onSelectService={onSelectService}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
          particleBudget={particleBudget}
          onFpsDrop={() => {
            setDpr([1, 1]);
            setParticleBudget(40);
          }}
        />
      </Canvas>
    </div>
  );
};
