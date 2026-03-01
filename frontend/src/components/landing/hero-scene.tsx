"use client";

import { Float, Line, Sparkles, Stars } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  MathUtils,
  Mesh,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";

function createPaperTexture(accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new CanvasTexture(canvas);
  }

  const gradient = ctx.createLinearGradient(0, 0, 512, 680);
  gradient.addColorStop(0, "#11183f");
  gradient.addColorStop(1, "#0b1032");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(191, 203, 255, 0.17)";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 464, 632);

  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(205, 214, 255, 0.82)" : "rgba(158, 171, 230, 0.75)";
    ctx.fillRect(46, 56 + i * 34, 420 - i * 6, 7);
  }

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.8;
  ctx.fillRect(46, 418, 240, 110);
  ctx.globalAlpha = 1;

  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.beginPath();
  ctx.arc(360, 472, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(360, 472);
  ctx.arc(360, 472, 58, -Math.PI / 2, Math.PI * 0.18);
  ctx.closePath();
  ctx.fill();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function CameraRig() {
  useFrame(({ camera, mouse }) => {
    camera.position.x = MathUtils.lerp(camera.position.x, mouse.x * 0.7, 0.035);
    camera.position.y = MathUtils.lerp(camera.position.y, 0.25 + mouse.y * 0.35, 0.035);
    camera.lookAt(0, 0.1, 0);
  });

  return null;
}

function OrbitalRings() {
  const ringA = useRef<Mesh>(null);
  const ringB = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (ringA.current) {
      ringA.current.rotation.z += delta * 0.07;
    }
    if (ringB.current) {
      ringB.current.rotation.z -= delta * 0.11;
    }
  });

  return (
    <>
      <mesh ref={ringA} rotation={[Math.PI / 2.6, 0.2, 0.3]}>
        <torusGeometry args={[3.35, 0.018, 18, 260]} />
        <meshBasicMaterial
          color="#7189ff"
          transparent
          opacity={0.9}
          blending={AdditiveBlending}
        />
      </mesh>

      <mesh ref={ringB} rotation={[Math.PI / 1.8, -0.2, -0.3]}>
        <torusGeometry args={[2.8, 0.015, 16, 220]} />
        <meshBasicMaterial
          color="#ba67ff"
          transparent
          opacity={0.72}
          blending={AdditiveBlending}
        />
      </mesh>
    </>
  );
}

function NeuralCore() {
  const core = useRef<Mesh>(null);
  const n = 24;

  const nodes = useMemo(() => {
    return Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      const y = 1 - t * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = i * Math.PI * (3 - Math.sqrt(5));
      return new Vector3(
        Math.cos(theta) * radius * 1.55,
        y * 1.55,
        Math.sin(theta) * radius * 1.55
      );
    });
  }, [n]);

  const links = useMemo(() => {
    return nodes.map((node, i) => {
      const a = node;
      const b = nodes[(i + 5) % nodes.length];
      return [a, b] as const;
    });
  }, [nodes]);

  useFrame((state, delta) => {
    if (core.current) {
      core.current.rotation.y += delta * 0.25;
      core.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.4) * 0.2;
    }
  });

  return (
    <group>
      <mesh ref={core}>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshStandardMaterial
          color="#6d74ff"
          emissive="#5962ff"
          emissiveIntensity={0.95}
          wireframe
          transparent
          opacity={0.5}
        />
      </mesh>

      {links.map((line, idx) => (
        <Line
          key={idx}
          points={[line[0], line[1]]}
          color="#9ba6ff"
          transparent
          opacity={0.35}
          lineWidth={0.8}
        />
      ))}

      {nodes.map((node, idx) => (
        <mesh key={idx} position={node}>
          <sphereGeometry args={[0.045, 14, 14]} />
          <meshStandardMaterial color="#d7dcff" emissive="#8f99ff" emissiveIntensity={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function FloatingPaper({
  position,
  rotation,
  accent,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  accent: string;
}) {
  const texture = useMemo(() => createPaperTexture(accent), [accent]);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <Float speed={1.5} floatIntensity={0.8} rotationIntensity={0.55}>
      <mesh position={position} rotation={rotation}>
        <planeGeometry args={[1.36, 1.78]} />
        <meshStandardMaterial
          map={texture}
          transparent
          metalness={0.28}
          roughness={0.45}
          emissive="#2b2f62"
          emissiveIntensity={0.45}
        />
      </mesh>
    </Float>
  );
}

function Flask({
  position,
  scale = 1,
  liquidColor,
}: {
  position: [number, number, number];
  scale?: number;
  liquidColor: string;
}) {
  const liquid = useRef<Mesh>(null);
  const profile = useMemo(
    () => [
      new Vector2(0.04, -1.08),
      new Vector2(0.16, -0.98),
      new Vector2(0.36, -0.3),
      new Vector2(0.49, 0.18),
      new Vector2(0.18, 0.62),
      new Vector2(0.12, 0.94),
      new Vector2(0.09, 1.25),
      new Vector2(0.08, 1.45),
    ],
    []
  );

  useFrame((state) => {
    if (liquid.current) {
      liquid.current.position.y = -0.44 + Math.sin(state.clock.elapsedTime * 1.4) * 0.02;
    }
  });

  return (
    <Float speed={1.25} floatIntensity={0.45} rotationIntensity={0.2}>
      <group position={position} scale={scale}>
        <mesh>
          <latheGeometry args={[profile, 56]} />
          <meshPhysicalMaterial
            color="#c5c8ff"
            roughness={0.12}
            transmission={0.88}
            thickness={0.3}
            transparent
            opacity={0.55}
            ior={1.19}
            metalness={0.08}
          />
        </mesh>
        <mesh ref={liquid} position={[0, -0.44, 0]}>
          <cylinderGeometry args={[0.24, 0.19, 0.4, 26]} />
          <meshStandardMaterial
            color={liquidColor}
            emissive={liquidColor}
            emissiveIntensity={1.2}
            transparent
            opacity={0.86}
          />
        </mesh>
      </group>
    </Float>
  );
}

function HeroStage() {
  const stage = useRef<Group>(null);
  useFrame((state, delta) => {
    if (stage.current) {
      stage.current.rotation.y += delta * 0.03;
      stage.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.09;
    }
  });

  return (
    <>
      <CameraRig />
      <ambientLight intensity={0.55} />
      <pointLight position={[0, 2.2, 4]} color="#8f91ff" intensity={34} distance={15} />
      <pointLight position={[-5, -0.5, -2]} color="#4bc2ff" intensity={20} distance={14} />
      <pointLight position={[4, -1, -3]} color="#de70ff" intensity={24} distance={13} />

      <Stars radius={90} depth={48} count={2000} factor={4} fade saturation={0} speed={0.75} />
      <Sparkles
        count={90}
        size={3}
        scale={[12, 5, 8]}
        speed={0.18}
        color="#9ca8ff"
        opacity={0.65}
      />

      <group ref={stage} position={[0, -0.1, 0]}>
        <OrbitalRings />
        <NeuralCore />

        <FloatingPaper position={[-4.2, 1.7, -1.3]} rotation={[0.18, 0.4, -0.24]} accent="#735eff" />
        <FloatingPaper position={[4.1, 1.35, -1.8]} rotation={[-0.1, -0.42, 0.18]} accent="#45b8ff" />
        <FloatingPaper position={[-4.35, -1.5, -1.1]} rotation={[-0.14, 0.32, 0.2]} accent="#b75aff" />
        <FloatingPaper position={[4.45, -1.25, -1.4]} rotation={[0.2, -0.2, -0.24]} accent="#54d8b8" />

        <Flask position={[2.25, -1.35, 0.2]} scale={0.9} liquidColor="#ba68ff" />
        <Flask position={[3.65, -1.9, -0.8]} scale={0.55} liquidColor="#5b7dff" />
      </group>
    </>
  );
}

export default function HeroScene() {
  return (
    <div className="hero-canvas">
      <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0.25, 8], fov: 44 }} gl={{ alpha: true }}>
        <HeroStage />
      </Canvas>
    </div>
  );
}

