import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import {
  EffectComposer,
  Bloom,
  ChromaticAberration,
  DepthOfField,
  Vignette,
  Noise,
} from "@react-three/postprocessing";
import { BlendFunction, KernelSize } from "postprocessing";

interface CinematicSceneProps {
  frame: number;
  totalFrames: number;
}

const PARTICLE_COUNT = 260;

interface ParticleSeed {
  x: number;
  y: number;
  z: number;
  driftSpeed: number;
  phase: number;
  baseScale: number;
  hue: number;
}

const seedRandom = (s: number): number => {
  const x = Math.sin(s * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const useParticles = (count: number): ParticleSeed[] =>
  useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (seedRandom(i * 1.7) - 0.5) * 30,
        y: (seedRandom(i * 2.9) - 0.5) * 18,
        z: (seedRandom(i * 4.3) - 0.5) * 22 - 3,
        driftSpeed: 0.05 + seedRandom(i * 5.7) * 0.22,
        phase: seedRandom(i * 6.1) * Math.PI * 2,
        baseScale: 0.025 + seedRandom(i * 7.3) * 0.075,
        hue: seedRandom(i * 8.5),
      })),
    [count],
  );

const Particles: React.FC<{ frame: number; seeds: ParticleSeed[] }> = ({
  frame,
  seeds,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colors = useMemo(() => {
    const arr = new Float32Array(seeds.length * 3);
    seeds.forEach((s, i) => {
      const c = new THREE.Color();
      if (s.hue < 0.55) {
        c.setHSL(0.74, 0.7, 0.7);
      } else if (s.hue < 0.85) {
        c.setHSL(0.88, 0.7, 0.7);
      } else {
        c.setHSL(0.55, 0.65, 0.75);
      }
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    });
    return arr;
  }, [seeds]);

  if (meshRef.current) {
    const t = frame / 30;
    seeds.forEach((s, i) => {
      dummy.position.set(
        s.x + Math.sin(t * s.driftSpeed + s.phase) * 0.6,
        s.y + Math.cos(t * s.driftSpeed * 0.6 + s.phase) * 0.7,
        s.z + Math.sin(t * s.driftSpeed * 0.4 + s.phase) * 0.3,
      );
      const pulse =
        0.65 +
        0.35 * (Math.sin(t * (s.driftSpeed * 4 + 0.6) + s.phase) + 1) * 0.5;
      const scale = s.baseScale * pulse;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, seeds.length]}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 14, 14]} />
      <meshStandardMaterial
        emissive={"white"}
        emissiveIntensity={1.4}
        color={"#ffffff"}
        toneMapped={true}
      />
      <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
    </instancedMesh>
  );
};

const DriftLight: React.FC<{
  basePos: [number, number, number];
  color: string;
  intensity?: number;
  frame: number;
  phaseOffset?: number;
  driftRadius?: number;
}> = ({
  basePos,
  color,
  intensity = 25,
  frame,
  phaseOffset = 0,
  driftRadius = 4,
}) => {
  const t = frame / 30;
  const x = basePos[0] + Math.sin(t * 0.25 + phaseOffset) * driftRadius;
  const y =
    basePos[1] + Math.cos(t * 0.22 + phaseOffset) * driftRadius * 0.6;
  const z = basePos[2] + Math.sin(t * 0.18 + phaseOffset * 1.4) * 2;
  return (
    <pointLight
      position={[x, y, z]}
      color={color}
      intensity={intensity}
      distance={26}
      decay={1.6}
    />
  );
};

const CameraRig: React.FC<{ frame: number; totalFrames: number }> = ({
  frame,
  totalFrames,
}) => {
  const { camera } = useThree();
  const t = Math.min(1, frame / totalFrames);
  const eased = 1 - Math.pow(1 - t, 3);
  camera.position.set(
    Math.sin(t * Math.PI * 0.25) * 0.6,
    Math.cos(t * Math.PI * 0.2) * 0.3,
    10 - eased * 3.5,
  );
  camera.lookAt(0, 0, 0);
  if ("fov" in camera) {
    (camera as unknown as THREE.PerspectiveCamera).fov = 48 - eased * 4;
    (camera as unknown as THREE.PerspectiveCamera).updateProjectionMatrix();
  }
  return null;
};

const BackdropPlane: React.FC = () => (
  <mesh position={[0, 0, -8]}>
    <planeGeometry args={[40, 24]} />
    <meshStandardMaterial
      color="#0a0612"
      roughness={0.95}
      metalness={0.0}
      toneMapped={true}
    />
  </mesh>
);

export const CinematicScene: React.FC<CinematicSceneProps> = ({
  frame,
  totalFrames,
}) => {
  const seeds = useParticles(PARTICLE_COUNT);
  return (
    <>
      <color attach="background" args={["#040407"]} />
      <fog attach="fog" args={["#040407", 8, 24]} />
      <ambientLight intensity={0.12} color="#1a0e2e" />
      <CameraRig frame={frame} totalFrames={totalFrames} />
      <BackdropPlane />
      <DriftLight
        basePos={[-5, 2.5, 1]}
        color="#c084fc"
        intensity={26}
        frame={frame}
        phaseOffset={0}
        driftRadius={5}
      />
      <DriftLight
        basePos={[5, -2, 0.5]}
        color="#f472b6"
        intensity={20}
        frame={frame}
        phaseOffset={Math.PI * 0.6}
        driftRadius={4}
      />
      <DriftLight
        basePos={[0, 3.5, 2]}
        color="#38bdf8"
        intensity={15}
        frame={frame}
        phaseOffset={Math.PI * 1.2}
        driftRadius={3}
      />
      <DriftLight
        basePos={[-2, -2.5, -1]}
        color="#fbbf24"
        intensity={11}
        frame={frame}
        phaseOffset={Math.PI * 1.7}
        driftRadius={3.5}
      />
      <Particles frame={frame} seeds={seeds} />
      <EffectComposer multisampling={4}>
        <Bloom
          intensity={0.55}
          luminanceThreshold={0.55}
          luminanceSmoothing={0.85}
          mipmapBlur
          kernelSize={KernelSize.LARGE}
        />
        <DepthOfField
          focusDistance={0.02}
          focalLength={0.04}
          bokehScale={2.4}
          height={720}
        />
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={new THREE.Vector2(0.0011, 0.0011)}
          radialModulation={false}
          modulationOffset={0}
        />
        <Vignette eskil={false} offset={0.28} darkness={0.6} />
        <Noise opacity={0.03} blendFunction={BlendFunction.OVERLAY} premultiply />
      </EffectComposer>
    </>
  );
};
