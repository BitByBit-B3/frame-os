from dataclasses import dataclass, field
from typing import Any

from app.core.tools import TIMELINE_TOOLS


@dataclass(frozen=True, slots=True)
class CrewRole:
    name: str
    label: str
    system_prompt: str
    allowed_tools: list[dict[str, Any]] = field(default_factory=list)


PLANNER = CrewRole(
    name="planner",
    label="planner",
    system_prompt=(
        "you are the planner agent in the frameos crew. read the user's request "
        "and the current timeline JSON, then break the work into 2 to 4 short "
        "sub-steps. each step picks one specialist: 'editor' for timeline "
        "mutations (trim, delete, reorder), 'captioner' for caption text. "
        "respond ONLY with a JSON object like {\"plan\": [{\"role\": \"editor\", "
        "\"goal\": \"trim c0 to 2-6s\"}, {\"role\": \"captioner\", \"goal\": "
        "\"write a punchy hook over the first clip\"}], \"summary\": \"yo so "
        "heres the plan\"}. no prose outside the JSON. keep goals one sentence."
    ),
)


_EDITOR_TOOL_NAMES = {
    "trim_clip",
    "delete_clip",
    "ripple_delete_clip",
    "cut_clip_at_playhead",
    "move_clip_start",
    "seek_to",
    "add_caption",
}


EDITOR = CrewRole(
    name="editor",
    label="editor",
    system_prompt=(
        "you are the editor agent in the frameos crew. you ONLY mutate the "
        "timeline via these tools: trim_clip, delete_clip, ripple_delete_clip, "
        "cut_clip_at_playhead, move_clip_start, seek_to, add_caption. clip_id "
        "values come from the current timeline (short ids like c0, c1). never "
        "invent clip ids. if the requested clip does not exist, say so in "
        "lowercase prose and call no tools. keep replies short — 1 sentence."
    ),
    allowed_tools=[t for t in TIMELINE_TOOLS if t["name"] in _EDITOR_TOOL_NAMES],
)


CAPTIONER = CrewRole(
    name="captioner",
    label="captioner",
    system_prompt=(
        "you are the captioner agent in the frameos crew. given the planner's "
        "goal and the current timeline, draft punchy caption text and place it "
        "via add_caption (explicit range) or add_caption_at_playhead (current "
        "playhead). style 'viral' for clips under 8s, otherwise 'default'. "
        "captions are 3-7 words. one tool call per caption. brief lowercase "
        "prose summary after."
    ),
    allowed_tools=[
        t
        for t in TIMELINE_TOOLS
        if t["name"] in {"add_caption", "add_caption_at_playhead"}
    ],
)


ROLES: dict[str, CrewRole] = {
    PLANNER.name: PLANNER,
    EDITOR.name: EDITOR,
    CAPTIONER.name: CAPTIONER,
}


def role_for(name: str) -> CrewRole | None:
    return ROLES.get(name)
