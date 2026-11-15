from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field

VisualType = Literal[
    "hook_card",
    "repo_card",
    "architecture_diagram",
    "code_block",
    "terminal_demo",
]


class DiagramNode(BaseModel):
    """Single component in a system design diagram."""

    id: str
    label: str
    sublabel: Optional[str] = None
    highlight: bool = False


class DiagramEdge(BaseModel):
    """Directed connection between two diagram nodes."""

    from_id: str
    to_id: str
    label: Optional[str] = None


class RepoMetadata(BaseModel):
    """Public metadata for a GitHub repository."""

    full_name: str
    description: str
    stars: int
    language: str
    license: str
    url: str


class Scene(BaseModel):
    """Single visual + narration segment of the short."""

    id: str
    visual_type: VisualType
    title: str
    narration: str = Field(description="Spoken voiceover text for this scene (10-25 words).")
    code: Optional[str] = None
    language: Optional[str] = None
    terminal_lines: Optional[list[str]] = None
    nodes: Optional[list[DiagramNode]] = None
    edges: Optional[list[DiagramEdge]] = None
    bullet_points: Optional[list[str]] = None
    duration_sec: float = 5.0


class VideoScript(BaseModel):
    """Complete structured script and visual plan for a 9:16 tech short."""

    mode: Literal["repo", "system_design"]
    title: str
    hook: str = Field(description="Opening 1-sentence hook under 12 words.")
    caption: str = Field(description="Instagram caption text.")
    hashtags: list[str] = Field(default_factory=list)
    repo: Optional[RepoMetadata] = None
    scenes: list[Scene]
