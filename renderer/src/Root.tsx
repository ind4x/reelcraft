import React from "react";
import { Composition } from "remotion";
import { TechShort, TechShortProps } from "./TechShort";

const defaultProps: TechShortProps = {
  audioFile: "",
  fps: 30,
  totalDurationSec: 15,
  script: {
    mode: "system_design",
    title: "Consistent Hashing",
    hook: "Naive modulo hashing breaks your cache on every deploy.",
    caption: "Why consistent hashing matters in distributed caches.",
    hashtags: ["#systemdesign", "#softwareengineering", "#backend"],
    scenes: [
      {
        id: "scene-1",
        visual_type: "hook_card",
        title: "The Cache Stampede Problem",
        narration:
          "Naive modulo hashing remaps almost every key whenever a single cache node goes down.",
        bullet_points: [
          "hash(key) % N invalidates ~90% of keys on resize",
          "Database gets hammered by cache misses",
        ],
        duration_sec: 5,
      },
      {
        id: "scene-2",
        visual_type: "architecture_diagram",
        title: "Hash Ring Topology",
        narration:
          "Consistent hashing places both nodes and keys on a 32-bit ring, moving only K over N keys.",
        nodes: [
          { id: "client", label: "API Gateway", sublabel: "hash(key)" },
          { id: "ring", label: "Hash Ring", sublabel: "0 .. 2^32 - 1", highlight: true },
          { id: "n1", label: "Redis Node A", sublabel: "vnodes: 150" },
          { id: "n2", label: "Redis Node B", sublabel: "vnodes: 150" },
        ],
        edges: [
          { from_id: "client", to_id: "ring", label: "clockwise lookup" },
          { from_id: "ring", to_id: "n1" },
          { from_id: "ring", to_id: "n2" },
        ],
        duration_sec: 5,
      },
      {
        id: "scene-3",
        visual_type: "code_block",
        title: "Clockwise Lookup",
        narration:
          "Binary search over sorted virtual node hashes gives O(log N) routing in a few lines.",
        language: "python",
        code: "idx = bisect_left(ring_keys, h)\nnode = ring[ring_keys[idx % len(ring_keys)]]",
        duration_sec: 5,
      },
    ],
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TechShort"
      component={TechShort}
      durationInFrames={450}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps}
      calculateMetadata={({ props }) => {
        const fps = props.fps || 30;
        const totalSec =
          props.totalDurationSec ||
          props.script.scenes.reduce((acc, s) => acc + (s.duration_sec || 5), 0);
        return {
          durationInFrames: Math.max(30, Math.ceil(totalSec * fps)),
          fps,
          width: 1080,
          height: 1920,
        };
      }}
    />
  );
};
