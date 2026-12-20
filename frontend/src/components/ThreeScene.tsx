import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode } from "react";
import type { SceneMode, SceneStatus } from "./SceneHost";

type Vector3Like = { x: number; y: number; z: number };
type GroupLike = { rotation: Vector3Like; position: Vector3Like; scale: { setScalar: (value: number) => void } };
type MeshBasicMaterialLike = { opacity: number };
type OrthographicCameraLike = { zoom: number; position: Vector3Like; updateProjectionMatrix: () => void };
const hostProps = <T extends object>(props: T): T & { children?: ReactNode } => props;

type ThreeSceneProps = {
  mode: SceneMode;
  statuses: SceneStatus[];
  verdict?: string;
  visible: boolean;
  onUnavailable: () => void;
};

const nodeXs = [-3, -1, 1, 3];
const statusColors: Record<SceneStatus, string> = {
  "WARNING SIGNS": "#F0525B",
  "USER-CHECK NEEDED": "#F5B544",
  UNKNOWN: "#7C8AAE",
  MISMATCH: "#A78BFA",
};
const heroColors = ["#9EB7F2", "#A8B8E8", "#B6A7FF", "#91A2C8"];

function GlassNode({ index, color }: { index: number; color: string }) {
  const entry = useRef<GroupLike>(null);
  const core = useRef<GroupLike>(null);

  useFrame((state, delta) => {
    const current = entry.current;
    const inner = core.current;
    if (!current || !inner) return;
    const start = index * 0.24;
    const progress = Math.max(0, Math.min(1, (state.clock.elapsedTime - start) / 0.58));
    const eased = 1 - (1 - progress) ** 3;
    current.scale.setScalar(eased);
    inner.rotation.y += delta * 0.14;
    inner.rotation.x = Math.sin(state.clock.elapsedTime * 0.45 + index) * 0.035;
    current.position.y = Math.sin(state.clock.elapsedTime * 0.5 + index * 0.8) * 0.055;
  });

  return (
    <group position={[nodeXs[index], 0, 0]}>
      <group ref={entry}>
        <mesh>
          <sphereGeometry args={[0.53, 28, 20]} />
          <meshBasicMaterial {...hostProps({ color, transparent: true, opacity: 0.08 })} />
        </mesh>
        <group ref={core}>
          <mesh>
            <sphereGeometry args={[0.42, 32, 24]} />
            <meshPhysicalMaterial {...hostProps({
              color: "#dbe4ff",
              metalness: 0.08,
              roughness: 0.18,
              transmission: 0.32,
              thickness: 0.7,
              clearcoat: 1,
              clearcoatRoughness: 0.16,
              transparent: true,
              opacity: 0.9,
            })} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.23, 22, 18]} />
            <meshStandardMaterial {...hostProps({ color, emissive: color, emissiveIntensity: 0.48, roughness: 0.24 })} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0.18 * index, 0]}>
            <torusGeometry args={[0.59, 0.014, 7, 44]} />
            <meshBasicMaterial {...hostProps({ color, transparent: true, opacity: 0.64 })} />
          </mesh>
          <mesh rotation={[0.28 * index, Math.PI / 2, 0.16]}>
            <torusGeometry args={[0.49, 0.01, 7, 40]} />
            <meshBasicMaterial {...hostProps({ color: "#d8e1ff", transparent: true, opacity: 0.44 })} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function ChainLink({ index, status }: { index: number; status: SceneStatus }) {
  const group = useRef<GroupLike>(null);
  const material = useRef<MeshBasicMaterialLike>(null);
  const color = statusColors[status];

  useFrame((state) => {
    if (!group.current) return;
    const warning = status === "WARNING SIGNS";
    group.current.rotation.z = warning ? Math.sin(state.clock.elapsedTime * 5.4 + index) * 0.08 : 0;
    if (material.current && warning) {
      material.current.opacity = 0.68 + (Math.sin(state.clock.elapsedTime * 5.4) + 1) * 0.14;
    }
  });

  return (
    <group ref={group} position={[(nodeXs[index] + nodeXs[index + 1]) / 2, 0, -0.14]}>
      {status === "MISMATCH" ? (
        <>
          <mesh position={[-0.31, 0, 0]} rotation={[0, 0, -0.08]}>
            <boxGeometry args={[0.44, 0.045, 0.045]} />
            <meshBasicMaterial {...hostProps({ color, transparent: true, opacity: 0.9 })} />
          </mesh>
          <mesh position={[0.31, 0, 0]} rotation={[0, 0, 0.08]}>
            <boxGeometry args={[0.44, 0.045, 0.045]} />
            <meshBasicMaterial {...hostProps({ color, transparent: true, opacity: 0.9 })} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <sphereGeometry args={[0.055, 10, 8]} />
            <meshBasicMaterial {...hostProps({ color })} />
          </mesh>
        </>
      ) : (
        <mesh>
          <boxGeometry args={[1.18, 0.035, 0.035]} />
          <meshBasicMaterial {...{ ref: material, color: status === "WARNING SIGNS" ? color : "#7989af", transparent: true, opacity: status === "WARNING SIGNS" ? 0.8 : 0.52 }} />
        </mesh>
      )}
    </group>
  );
}

function SceneContents({ mode, statuses, verdict }: Pick<ThreeSceneProps, "mode" | "statuses" | "verdict">) {
  const group = useRef<GroupLike>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const colors = mode === "hero" ? heroColors : statuses.map((status) => statusColors[status]);
  const linkStatuses = statuses.slice(1).map((status, index) => {
    const previous = statuses[index];
    return status === "MISMATCH" || status === "WARNING SIGNS" ? status : previous === "MISMATCH" || previous === "WARNING SIGNS" ? previous : "UNKNOWN";
  });

  useEffect(() => {
    const onPointerMove = (event: Pick<PointerEvent, "clientX" | "clientY">) => {
      pointer.current.x = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointer.current.y = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  useFrame((state, delta) => {
    const current = group.current;
    if (!current) return;
    const targetZoom = mode === "result" && verdict ? 119 : 103;
    const camera = state.camera as OrthographicCameraLike;
    camera.zoom += (targetZoom - camera.zoom) * Math.min(1, delta * 1.45);
    camera.position.z += ((mode === "result" && verdict ? 6.8 : 8) - camera.position.z) * Math.min(1, delta * 1.15);
    camera.updateProjectionMatrix();
    current.rotation.y += delta * 0.055;
    current.rotation.y += (pointer.current.x * 0.075 - current.rotation.y) * Math.min(1, delta * 0.45);
    current.rotation.x += (pointer.current.y * -0.035 - current.rotation.x) * Math.min(1, delta * 0.4);
    current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.035;
  });

  return (
    <group ref={group}>
      <ambientLight intensity={1.05} />
      <directionalLight position={[-3, 4, 6]} intensity={2.1} color="#dbe5ff" />
      <pointLight position={[0, 1.7, 3.4]} intensity={1.35} distance={8} color="#9eb7ff" />
      {linkStatuses.map((status, index) => <ChainLink key={`link-${index}`} index={index} status={status} />)}
      {colors.map((color, index) => <GlassNode key={`node-${index}`} index={index} color={color} />)}
    </group>
  );
}

export default function ThreeScene({ mode, statuses, verdict, visible, onUnavailable }: ThreeSceneProps) {
  return (
    <Canvas
      aria-hidden="true"
      tabIndex={-1}
      orthographic
      camera={{ position: [0, 0, 8], zoom: 103, near: 0.1, far: 30 }}
      dpr={[1, 2]}
      frameloop={visible ? "always" : "never"}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (event: Event) => {
          event.preventDefault();
          onUnavailable();
        }, { once: true });
      }}
    >
      <SceneContents mode={mode} statuses={statuses} verdict={verdict} />
    </Canvas>
  );
}
