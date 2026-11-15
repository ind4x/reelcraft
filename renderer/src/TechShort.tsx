import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Sanzo Wada Combination #139: Deep Indigo (#051230), Salvia Blue (#97acc8), Neutral Gray (#b6bfc1)
const PALETTE = {
  deepIndigo: "#051230",
  salviaBlue: "#97acc8",
  neutralGray: "#b6bfc1",
  surface: "#0a1c47",
  surfaceElevated: "#10275e",
  textPrimary: "#f5f7fa",
  terminalBg: "#030b1f",
};

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string | null;
  highlight?: boolean;
}

export interface DiagramEdge {
  from_id: string;
  to_id: string;
  label?: string | null;
}

export interface RepoMetadata {
  full_name: string;
  description: string;
  stars: number;
  language: string;
  license: string;
  url: string;
}

export interface SceneData {
  id: string;
  visual_type:
    | "hook_card"
    | "repo_card"
    | "architecture_diagram"
    | "code_block"
    | "terminal_demo";
  title: string;
  narration: string;
  code?: string | null;
  language?: string | null;
  terminal_lines?: string[] | null;
  nodes?: DiagramNode[] | null;
  edges?: DiagramEdge[] | null;
  bullet_points?: string[] | null;
  duration_sec: number;
}

export type TechShortProps = {
  audioFile: string;
  fps: number;
  totalDurationSec: number;
  script: {
    mode: "repo" | "system_design";
    title: string;
    hook: string;
    caption: string;
    hashtags: string[];
    repo?: RepoMetadata | null;
    scenes: SceneData[];
  };
};

const cardStyle: React.CSSProperties = {
  backgroundColor: PALETTE.surface,
  border: `2px solid ${PALETTE.salviaBlue}44`,
  borderRadius: 28,
  padding: 36,
  boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
};

const HookCard: React.FC<{ scene: SceneData; hook: string }> = ({ scene, hook }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <div
      style={{
        ...cardStyle,
        transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px)`,
        opacity: enter,
      }}
    >
      <div
        style={{
          fontSize: 46,
          fontWeight: 800,
          lineHeight: 1.2,
          color: PALETTE.textPrimary,
          marginBottom: scene.bullet_points?.length ? 28 : 0,
        }}
      >
        {scene.bullet_points?.length ? scene.title : hook}
      </div>
      {scene.bullet_points?.map((point, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 16,
            marginTop: 18,
            fontSize: 30,
            lineHeight: 1.35,
            color: PALETTE.neutralGray,
          }}
        >
          <span style={{ color: PALETTE.salviaBlue, fontWeight: 700 }}>//</span>
          <span>{point}</span>
        </div>
      ))}
    </div>
  );
};

const RepoCard: React.FC<{ scene: SceneData; repo?: RepoMetadata | null }> = ({
  scene,
  repo,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <div
      style={{
        ...cardStyle,
        transform: `scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
        opacity: enter,
      }}
    >
      {repo && (
        <div
          style={{
            backgroundColor: PALETTE.surfaceElevated,
            borderRadius: 18,
            padding: 24,
            marginBottom: 28,
            border: `1px solid ${PALETTE.salviaBlue}55`,
          }}
        >
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 34,
              fontWeight: 700,
              color: PALETTE.salviaBlue,
              marginBottom: 10,
            }}
          >
            {repo.full_name}
          </div>
          <div style={{ fontSize: 26, color: PALETTE.neutralGray, lineHeight: 1.35 }}>
            {repo.description}
          </div>
          <div
            style={{
              display: "flex",
              gap: 28,
              marginTop: 18,
              fontFamily: "monospace",
              fontSize: 24,
              color: PALETTE.textPrimary,
            }}
          >
            <span>{repo.stars.toLocaleString()} stars</span>
            <span>{repo.language}</span>
            <span>{repo.license}</span>
          </div>
        </div>
      )}
      {scene.bullet_points?.map((point, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            gap: 16,
            marginTop: 16,
            fontSize: 30,
            lineHeight: 1.35,
            color: PALETTE.textPrimary,
          }}
        >
          <span style={{ color: PALETTE.salviaBlue, fontWeight: 700 }}>-&gt;</span>
          <span>{point}</span>
        </div>
      ))}
    </div>
  );
};

const ArchitectureDiagram: React.FC<{ scene: SceneData }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nodes = scene.nodes || [];
  const edges = scene.edges || [];

  return (
    <div style={cardStyle}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        {nodes.map((node, idx) => {
          const delay = idx * 6;
          const enter = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 15, stiffness: 130 },
          });
          const outgoing = edges.filter((e) => e.from_id === node.id);

          return (
            <React.Fragment key={node.id}>
              <div
                style={{
                  backgroundColor: node.highlight
                    ? PALETTE.surfaceElevated
                    : PALETTE.terminalBg,
                  border: `2px solid ${
                    node.highlight ? PALETTE.salviaBlue : `${PALETTE.neutralGray}44`
                  }`,
                  borderRadius: 18,
                  padding: "20px 26px",
                  transform: `translateX(${interpolate(enter, [0, 1], [-24, 0])}px)`,
                  opacity: enter,
                }}
              >
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 700,
                    color: node.highlight ? PALETTE.salviaBlue : PALETTE.textPrimary,
                  }}
                >
                  {node.label}
                </div>
                {node.sublabel && (
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: 24,
                      color: PALETTE.neutralGray,
                      marginTop: 6,
                    }}
                  >
                    {node.sublabel}
                  </div>
                )}
              </div>
              {outgoing.length > 0 && idx < nodes.length - 1 && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 12,
                    fontFamily: "monospace",
                    fontSize: 22,
                    color: PALETTE.salviaBlue,
                    opacity: enter,
                  }}
                >
                  <span>|</span>
                  {outgoing[0].label && <span>[{outgoing[0].label}]</span>}
                  <span>v</span>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

const CodeBlock: React.FC<{ scene: SceneData }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const lines = (scene.code || "").split("\n");

  return (
    <div
      style={{
        backgroundColor: PALETTE.terminalBg,
        border: `2px solid ${PALETTE.salviaBlue}55`,
        borderRadius: 24,
        padding: 32,
        opacity: enter,
      }}
    >
      <div
        style={{
          fontFamily: "monospace",
          fontSize: 22,
          color: PALETTE.salviaBlue,
          marginBottom: 18,
          textTransform: "uppercase",
          letterSpacing: 1.5,
        }}
      >
        {scene.language || "code"}
      </div>
      <pre
        style={{
          margin: 0,
          fontFamily: "monospace",
          fontSize: 26,
          lineHeight: 1.5,
          color: PALETTE.textPrimary,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {lines.join("\n")}
      </pre>
    </div>
  );
};

const TerminalDemo: React.FC<{ scene: SceneData }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const lines = scene.terminal_lines || (scene.code ? scene.code.split("\n") : []);

  return (
    <div
      style={{
        backgroundColor: PALETTE.terminalBg,
        border: `2px solid ${PALETTE.neutralGray}44`,
        borderRadius: 24,
        padding: 32,
      }}
    >
      <div
        style={{
          fontFamily: "monospace",
          fontSize: 22,
          color: PALETTE.neutralGray,
          marginBottom: 20,
        }}
      >
        $ zsh
      </div>
      {lines.map((line, idx) => {
        const visible = frame >= idx * 10;
        return (
          <div
            key={idx}
            style={{
              fontFamily: "monospace",
              fontSize: 27,
              lineHeight: 1.55,
              color: line.startsWith("$") ? PALETTE.salviaBlue : PALETTE.textPrimary,
              opacity: visible ? 1 : 0.12,
              marginBottom: 8,
            }}
          >
            {line}
          </div>
        );
      })}
    </div>
  );
};

const SceneView: React.FC<{
  scene: SceneData;
  hook: string;
  repo?: RepoMetadata | null;
  mode: "repo" | "system_design";
  index: number;
  total: number;
}> = ({ scene, hook, repo, mode, index, total }) => {
  return (
    <AbsoluteFill
      style={{
        padding: "130px 64px 210px 64px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 24,
            fontFamily: "monospace",
            fontSize: 24,
            color: PALETTE.salviaBlue,
            letterSpacing: 1.5,
          }}
        >
          <span>{mode === "repo" ? "OPEN SOURCE" : "SYSTEM DESIGN"}</span>
          <span>
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>
        <div
          style={{
            fontSize: 42,
            fontWeight: 800,
            color: PALETTE.textPrimary,
            marginBottom: 32,
          }}
        >
          {scene.title}
        </div>

        {scene.visual_type === "hook_card" && <HookCard scene={scene} hook={hook} />}
        {scene.visual_type === "repo_card" && <RepoCard scene={scene} repo={repo} />}
        {scene.visual_type === "architecture_diagram" && (
          <ArchitectureDiagram scene={scene} />
        )}
        {scene.visual_type === "code_block" && <CodeBlock scene={scene} />}
        {scene.visual_type === "terminal_demo" && <TerminalDemo scene={scene} />}
      </div>

      <div
        style={{
          backgroundColor: `${PALETTE.terminalBg}ee`,
          border: `1px solid ${PALETTE.salviaBlue}44`,
          borderRadius: 20,
          padding: "24px 30px",
          fontSize: 33,
          fontWeight: 600,
          lineHeight: 1.38,
          color: PALETTE.textPrimary,
          textAlign: "center",
        }}
      >
        {scene.narration}
      </div>
    </AbsoluteFill>
  );
};

export const TechShort: React.FC<TechShortProps> = ({ script, audioFile }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  let cursorFrame = 0;
  const sequences = script.scenes.map((scene, index) => {
    const durationInSceneFrames = Math.max(
      30,
      Math.round((scene.duration_sec || 5) * fps)
    );
    const from = cursorFrame;
    cursorFrame += durationInSceneFrames;
    return { scene, index, from, durationInSceneFrames };
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.deepIndigo,
        fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Top progress bar */}
      <div
        style={{
          position: "absolute",
          top: 56,
          left: 64,
          right: 64,
          height: 6,
          backgroundColor: `${PALETTE.neutralGray}33`,
          borderRadius: 999,
          overflow: "hidden",
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            backgroundColor: PALETTE.salviaBlue,
          }}
        />
      </div>

      {audioFile ? <Audio src={staticFile(audioFile)} /> : null}

      {sequences.map(({ scene, index, from, durationInSceneFrames }) => (
        <Sequence
          key={scene.id}
          from={from}
          durationInFrames={durationInSceneFrames}
        >
          <SceneView
            scene={scene}
            hook={script.hook}
            repo={script.repo}
            mode={script.mode}
            index={index}
            total={script.scenes.length}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
