import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Center, Text3D, Float } from "@react-three/drei";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";

const FONT_URL = "https://threejs.org/examples/fonts/helvetiker_bold.typeface.json";

const Wordmark = () => {
  const mesh = useRef<THREE.Mesh | null>(null);
  useFrame(({ pointer, clock }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    mesh.current.rotation.y = pointer.x * 0.12 + Math.sin(t * 0.4) * 0.04;
    mesh.current.rotation.x = -pointer.y * 0.08;
  });
  return (
    <Float floatIntensity={0.5} rotationIntensity={0.2} speed={1.2}>
      <Center>
        <Text3D
          ref={mesh as React.MutableRefObject<THREE.Mesh>}
          font={FONT_URL}
          size={1.4}
          height={0.18}
          bevelEnabled
          bevelSize={0.014}
          bevelThickness={0.018}
          bevelSegments={4}
          curveSegments={12}
        >
          FrameOS
          <meshPhysicalMaterial
            color="#f5f5f7"
            emissive="#8b5cf6"
            emissiveIntensity={0.18}
            metalness={0.62}
            roughness={0.32}
            clearcoat={0.6}
            clearcoatRoughness={0.2}
          />
        </Text3D>
      </Center>
    </Float>
  );
};

const StreakField = () => {
  const ref = useRef<THREE.InstancedMesh | null>(null);
  const count = 120;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        a: Math.random() * Math.PI * 2,
        r: 2.4 + Math.random() * 2.0,
        s: 0.4 + Math.random() * 0.8,
        h: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2,
      })),
    [],
  );
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      if (!s) continue;
      const angle = s.a + t * s.s * 0.15;
      const x = Math.cos(angle) * s.r;
      const y = s.h + Math.sin(t * 0.5 + s.phase) * 0.1;
      const z = Math.sin(angle) * s.r - 1.5;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, -angle + Math.PI / 2, 0);
      dummy.scale.set(0.6, 0.012, 0.012);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial
        color="#8b5cf6"
        transparent
        opacity={0.55}
        toneMapped={false}
      />
    </instancedMesh>
  );
};

const Lighting = () => (
  <>
    <ambientLight intensity={0.18} />
    <spotLight
      position={[4, 6, 6]}
      angle={0.4}
      penumbra={0.8}
      intensity={1.6}
      color="#ffffff"
    />
    <spotLight
      position={[-5, -2, 4]}
      angle={0.6}
      penumbra={0.7}
      intensity={1.0}
      color="#8b5cf6"
    />
  </>
);

export const HeroCanvas = () => {
  return (
    <Canvas
      gl={{ antialias: true, alpha: true }}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.6], fov: 38 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={["#06070b"]} />
      <Suspense fallback={null}>
        <Lighting />
        <StreakField />
        <Wordmark />
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.65} luminanceThreshold={0.45} mipmapBlur />
          <ChromaticAberration
            offset={[0.0006, 0.0006]}
            blendFunction={BlendFunction.NORMAL}
            radialModulation={false}
            modulationOffset={0}
          />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
};

export default HeroCanvas;
