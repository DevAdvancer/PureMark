import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  MeshDistortMaterial,
  Sphere,
  Torus,
  Icosahedron,
  TorusKnot,
  RoundedBox,
} from "@react-three/drei";
import { useRef } from "react";
import type { Mesh } from "three";

function Blob({ position, color, scale = 1 }: { position: [number, number, number]; color: string; scale?: number }) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.x = state.clock.elapsedTime * 0.2;
    ref.current.rotation.y = state.clock.elapsedTime * 0.15;
  });
  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
      <Sphere ref={ref} args={[1, 64, 64]} position={position} scale={scale}>
        <MeshDistortMaterial color={color} distort={0.45} speed={2} roughness={0.2} metalness={0.6} />
      </Sphere>
    </Float>
  );
}

function Ring({ position, color }: { position: [number, number, number]; color: string }) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.x = state.clock.elapsedTime * 0.4;
    ref.current.rotation.y = state.clock.elapsedTime * 0.3;
  });
  return (
    <Float speed={1.5} floatIntensity={1.5}>
      <Torus ref={ref} args={[0.8, 0.18, 32, 100]} position={position}>
        <meshStandardMaterial color={color} metalness={0.8} roughness={0.2} />
      </Torus>
    </Float>
  );
}

function Crystal({ position, color }: { position: [number, number, number]; color: string }) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.5;
  });
  return (
    <Float speed={2.5} floatIntensity={2}>
      <Icosahedron ref={ref} args={[0.6, 0]} position={position}>
        <meshStandardMaterial color={color} metalness={0.9} roughness={0.1} flatShading />
      </Icosahedron>
    </Float>
  );
}

function Knot({
  position,
  color,
  scale = 1,
}: {
  position: [number, number, number];
  color: string;
  scale?: number;
}) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.x = state.clock.elapsedTime * 0.18;
    ref.current.rotation.y = state.clock.elapsedTime * 0.35;
  });

  return (
    <Float speed={1.4} floatIntensity={1.2} rotationIntensity={1.5}>
      <TorusKnot ref={ref} args={[0.6, 0.18, 160, 24]} position={position} scale={scale}>
        <meshStandardMaterial color={color} metalness={0.95} roughness={0.12} />
      </TorusKnot>
    </Float>
  );
}

function Monolith({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.3;
    ref.current.rotation.z = Math.cos(state.clock.elapsedTime * 0.25) * 0.08;
  });

  return (
    <Float speed={1.1} floatIntensity={1.1}>
      <RoundedBox ref={ref} args={[0.8, 2.4, 0.4]} radius={0.08} smoothness={4} position={position}>
        <meshStandardMaterial color={color} metalness={0.8} roughness={0.18} />
      </RoundedBox>
    </Float>
  );
}

export const Scene3D = ({ primaryColor, accentColor }: { primaryColor: string; accentColor: string }) => {
  return (
    <Canvas camera={{ position: [0, 0, 7.5], fov: 42 }} dpr={[1, 2]}>
      <color attach="background" args={["#000000"]} />
      <fog attach="fog" args={["#03030a", 8, 18]} />
      <ambientLight intensity={0.65} />
      <pointLight position={[6, 4, 5]} intensity={1.8} color={primaryColor} />
      <pointLight position={[-6, -4, 3]} intensity={1.4} color={accentColor} />
      <spotLight position={[0, 6, 8]} angle={0.4} penumbra={0.8} intensity={2} color={accentColor} />

      <group>
        <Blob position={[-2.7, 0.9, 0.2]} color={primaryColor} scale={1.2} />
        <Ring position={[2.8, -0.2, -0.3]} color={accentColor} />
        <Crystal position={[0.2, 2.2, -1.4]} color={primaryColor} />
        <Crystal position={[-1.9, -2.2, -1.6]} color={accentColor} />
        <Knot position={[0.6, -1.1, 0.9]} color={primaryColor} scale={1.15} />
        <Monolith position={[3.4, 1.2, -0.8]} color={accentColor} />
        <Monolith position={[-3.5, -0.8, -1.2]} color={primaryColor} />
      </group>
    </Canvas>
  );
};
