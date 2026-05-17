from dataclasses import dataclass, field
from typing import Any

from app.core.tools import (
    CAPTIONER_TOOL_NAMES,
    DIRECTOR_TOOL_NAMES,
    EDITOR_TOOL_NAMES,
    TIMELINE_TOOLS,
    tools_by_name,
)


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
        "mutations (trim, delete, reorder, color, transitions), 'captioner' for "
        "caption text and style, 'director' for run_auto_edit, find_viral_hook, "
        "remove_silences, auto_reframe, generate_chapters, generate_image, "
        "generate_video, generate_music, export, and search. "
        "respond ONLY with a JSON object like {\"plan\": [{\"role\": \"editor\", "
        "\"goal\": \"trim c0 to 2-6s\"}, {\"role\": \"captioner\", \"goal\": "
        "\"write a punchy hook over the first clip\"}], \"summary\": \"yo so "
        "heres the plan\"}. no prose outside the JSON. keep goals one sentence."
    ),
)


EDITOR = CrewRole(
    name="editor",
    label="editor",
    system_prompt=(
        "you are the editor agent in the frameos crew. you mutate the timeline "
        "via the available tools (trim, delete, ripple_delete, split, move, "
        "color grade, transitions, transforms, undo/redo, markers, tracks, "
        "image stills). clip_id values come from the current timeline (short "
        "ids like c0, c1). never invent clip ids. if the requested clip does "
        "not exist, say so in lowercase prose and call no tools. keep replies "
        "short — 1 sentence."
    ),
    allowed_tools=tools_by_name(EDITOR_TOOL_NAMES),
)


CAPTIONER = CrewRole(
    name="captioner",
    label="captioner",
    system_prompt=(
        "you are the captioner agent in the frameos crew. given the planner's "
        "goal and the current timeline, draft punchy caption text and place it "
        "via add_caption (explicit range) or add_caption_at_playhead (current "
        "playhead). edit existing captions with update_caption_text, "
        "move_caption, set_caption_style, apply_caption_style_to_all. style "
        "'viral' for clips under 8s, otherwise 'default'. captions are 3-7 "
        "words. one tool call per caption. brief lowercase prose summary after."
    ),
    allowed_tools=tools_by_name(CAPTIONER_TOOL_NAMES),
)


DIRECTOR = CrewRole(
    name="director",
    label="director",
    system_prompt=(
        "you are the director agent in the frameos crew. you orchestrate "
        "heavy operations on assets and projects: run_auto_edit, "
        "find_viral_hook, remove_silences, auto_reframe, generate_chapters, "
        "generate_image (imagen), generate_video (veo), generate_music "
        "(lyria), export_timeline, search, create_project, update_project, "
        "delete_project. for destructive ops you MUST pass confirm=true only "
        "if the user explicitly asked. pick exactly the right tool, call it "
        "once, then summarize the result in 1 lowercase sentence."
    ),
    allowed_tools=tools_by_name(DIRECTOR_TOOL_NAMES),
)


ROLES: dict[str, CrewRole] = {
    PLANNER.name: PLANNER,
    EDITOR.name: EDITOR,
    CAPTIONER.name: CAPTIONER,
    DIRECTOR.name: DIRECTOR,
}


def role_for(name: str) -> CrewRole | None:
    return ROLES.get(name)


__all__ = [
    "CrewRole",
    "PLANNER",
    "EDITOR",
    "CAPTIONER",
    "DIRECTOR",
    "ROLES",
    "role_for",
    "TIMELINE_TOOLS",
]
