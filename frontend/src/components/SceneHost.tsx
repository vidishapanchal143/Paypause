import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";

const ThreeScene = lazy(() => import("./ThreeScene"));

export type SceneStatus = "WARNING SIGNS" | "USER-CHECK NEEDED" | "UNKNOWN" | "MISMATCH";
export type SceneMode = "hero" | "result";

type SceneHostProps = {
  mode: SceneMode;
  labels?: string[];
  statuses?: SceneStatus[];
  reduceEffects: boolean;
  verdict?: string;
};

const statusColors: Record<SceneStatus, string> = {
  "WARNING SIGNS": "#F0525B",
  "USER-CHECK NEEDED": "#F5B544",
  UNKNOWN: "#7C8AAE",
  MISMATCH: "#A78BFA",
};

const heroColors = ["#9EB7F2", "#A8B8E8", "#B6A7FF", "#91A2C8"];
const centers = [112, 344, 576, 808];

function SceneFallback({ mode, statuses }: { mode: SceneMode; statuses: SceneStatus[] }) {
  const colors = mode === "hero" ? heroColors : statuses.map((status) => statusColors[status]);
  const linkStatus = (index: number): SceneStatus => {
    const next = statuses[index + 1];
    const current = statuses[index];
    if (next === "MISMATCH" || next === "WARNING SIGNS") return next;
    if (current === "MISMATCH" || current === "WARNING SIGNS") return current;
    return "UNKNOWN";
  };
  return (
    <>
      <svg className="scene-fallback scene-fallback-wide" viewBox="0 0 920 210" preserveAspectRatio="xMidYMid meet" focusable="false">
        <path d="M112 105 H808" fill="none" stroke="#34415d" strokeWidth="3" />
        {colors.slice(0, 3).map((color, index) => {
          const status = mode === "result" ? linkStatus(index) : "UNKNOWN";
          const start = centers[index] + 47;
          const end = centers[index + 1] - 47;
          return status === "MISMATCH" ? (
            <g key={`link-${index}`} className="scene-fallback-link broken" stroke={color} strokeWidth="3" strokeLinecap="round">
              <path d={`M${start} 105 H${start + 78}`} />
              <path d={`M${end - 78} 105 H${end}`} />
            </g>
          ) : (
            <path
              key={`link-${index}`}
              className={status === "WARNING SIGNS" ? "scene-fallback-link warning" : "scene-fallback-link"}
              d={`M${start} 105 H${end}`}
              fill="none"
              stroke={color}
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
        {colors.map((color, index) => (
          <g key={`node-${index}`} className="scene-fallback-node" style={{ animationDelay: `${index * 240}ms` }}>
            <circle cx={centers[index]} cy="105" r="46" fill={color} opacity=".1" />
            <circle cx={centers[index]} cy="105" r="35" fill="#111a30" fillOpacity=".9" stroke={color} strokeOpacity=".86" strokeWidth="2" />
            <circle cx={centers[index]} cy="105" r="21" fill={color} fillOpacity=".18" stroke={color} strokeOpacity=".68" strokeWidth="1.5" />
            <circle cx={centers[index]} cy="105" r="8" fill={color} fillOpacity=".78" />
          </g>
        ))}
      </svg>
      {mode === "result" && (
        <svg className="scene-fallback scene-fallback-tall" viewBox="0 0 210 488" preserveAspectRatio="xMidYMid meet" focusable="false">
          <path d="M105 55 V433" fill="none" stroke="#34415d" strokeWidth="3" />
          {colors.slice(0, 3).map((color, index) => {
            const status = linkStatus(index);
            const start = 55 + index * 126 + 47;
            const end = 55 + (index + 1) * 126 - 47;
            return status === "MISMATCH" ? (
              <g key={`vertical-link-${index}`} className="scene-fallback-link broken" stroke={color} strokeWidth="3" strokeLinecap="round">
                <path d={`M105 ${start} V${start + 27}`} />
                <path d={`M105 ${end - 27} V${end}`} />
              </g>
            ) : (
              <path
                key={`vertical-link-${index}`}
                className={status === "WARNING SIGNS" ? "scene-fallback-link warning" : "scene-fallback-link"}
                d={`M105 ${start} V${end}`}
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
              />
            );
          })}
          {colors.map((color, index) => {
            const y = 55 + index * 126;
            return (
              <g key={`vertical-node-${index}`} className="scene-fallback-node" style={{ animationDelay: `${index * 240}ms` }}>
                <circle cx="105" cy={y} r="46" fill={color} opacity=".1" />
                <circle cx="105" cy={y} r="35" fill="#111a30" fillOpacity=".9" stroke={color} strokeOpacity=".86" strokeWidth="2" />
                <circle cx="105" cy={y} r="21" fill={color} fillOpacity=".18" stroke={color} strokeOpacity=".68" strokeWidth="1.5" />
                <circle cx="105" cy={y} r="8" fill={color} fillOpacity=".78" />
              </g>
            );
          })}
        </svg>
      )}
    </>
  );
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<{
  fallback: ReactNode;
  onError: () => void;
  children: ReactNode;
}, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function SceneHost({ mode, labels = [], statuses = ["UNKNOWN", "UNKNOWN", "UNKNOWN", "UNKNOWN"], reduceEffects, verdict }: SceneHostProps) {
  const [idleReady, setIdleReady] = useState(mode === "result");
  const [environmentFallback, setEnvironmentFallback] = useState(true);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    if (mode === "result") {
      setIdleReady(true);
      return;
    }
    setIdleReady(false);
    const timer = window.setTimeout(() => setIdleReady(true), 1500);
    let idleId: number | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (idleWindow.requestIdleCallback) {
      idleId = idleWindow.requestIdleCallback(() => {
        window.clearTimeout(timer);
        setIdleReady(true);
      }, { timeout: 1800 });
    }
    return () => {
      window.clearTimeout(timer);
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
    };
  }, [mode]);

  useEffect(() => {
    const motionPreference = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    const updateSupport = () => {
      setEnvironmentFallback(window.innerWidth <= 520 || !motionPreference || motionPreference.matches || !supportsWebGL());
    };
    updateSupport();
    window.addEventListener("resize", updateSupport);
    motionPreference?.addEventListener("change", updateSupport);
    return () => {
      window.removeEventListener("resize", updateSupport);
      motionPreference?.removeEventListener("change", updateSupport);
    };
  }, []);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => setSceneFailed(false), [mode, reduceEffects]);

  const useSvg = reduceEffects || environmentFallback || sceneFailed;
  const loadThree = !useSvg && (mode === "result" || idleReady);
  const fallback = <SceneFallback mode={mode} statuses={statuses} />;

  return (
    <div
      className={`scene-host scene-host-${mode}`}
      data-testid={`scene-host-${mode}`}
      data-renderer={useSvg ? "svg" : loadThree ? "webgl" : "idle-svg"}
    >
      <div className="scene-visual" aria-hidden="true">
        {loadThree ? (
          <SceneErrorBoundary fallback={fallback} onError={() => setSceneFailed(true)} key={`${mode}-${verdict ?? "hero"}`}>
            <Suspense fallback={fallback}>
              <ThreeScene
                mode={mode}
                statuses={statuses}
                verdict={verdict}
                visible={pageVisible}
                onUnavailable={() => setSceneFailed(true)}
              />
            </Suspense>
          </SceneErrorBoundary>
        ) : fallback}
      </div>
      {mode === "hero" && labels.length > 0 && (
        <div className="scene-html-labels">
          {labels.map((label, index) => <span key={`${index}-${label}`}>{label}</span>)}
        </div>
      )}
    </div>
  );
}
