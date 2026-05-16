from typing import Any

TIMELINE_TOOLS: list[dict[str, Any]] = [
    {
        "name": "trim_clip",
        "description": (
            "Trim a clip on the timeline to a new in/out range. "
            "clip_id is the id of an existing clip in the current timeline."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string"},
                "in_seconds": {"type": "number"},
                "out_seconds": {"type": "number"},
            },
            "required": ["clip_id", "in_seconds", "out_seconds"],
        },
    },
    {
        "name": "delete_clip",
        "description": "Remove a clip from the timeline by id.",
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string"},
            },
            "required": ["clip_id"],
        },
    },
    {
        "name": "ripple_delete_clip",
        "description": (
            "Remove a clip and shift later clips left to close the gap. "
            "Use when the user says 'ripple delete' or wants the gap closed."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string"},
            },
            "required": ["clip_id"],
        },
    },
    {
        "name": "cut_clip_at_playhead",
        "description": (
            "Split a clip into two at the current playhead position, or at "
            "at_seconds if provided. Use when the user says 'cut clip cX at Ns' "
            "or 'split clip cX'."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string"},
                "at_seconds": {"type": "number"},
            },
            "required": ["clip_id"],
        },
    },
    {
        "name": "move_clip_start",
        "description": (
            "Move an existing clip so it begins at start_seconds on the timeline. "
            "Use when the user says 'move clip cX to Ns'."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string"},
                "start_seconds": {"type": "number"},
            },
            "required": ["clip_id", "start_seconds"],
        },
    },
    {
        "name": "add_caption_at_playhead",
        "description": (
            "Add a caption at the current playhead with a short default duration. "
            "Pass text to set the caption copy."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "text": {"type": "string"},
            },
            "required": [],
        },
    },
    {
        "name": "seek_to",
        "description": (
            "Move the playhead to the given absolute timecode in seconds. "
            "Use before cut_clip_at_playhead when the user names a precise time."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "seconds": {"type": "number"},
            },
            "required": ["seconds"],
        },
    },
    {
        "name": "add_caption",
        "description": "Add a caption to the captions track at the given timecode.",
        "parameters": {
            "type": "object",
            "properties": {
                "text": {"type": "string"},
                "start": {"type": "number"},
                "end": {"type": "number"},
                "style": {
                    "type": "string",
                    "enum": ["default", "highlight", "viral"],
                },
            },
            "required": ["text", "start", "end"],
        },
    },
]


_GEMINI_TYPE_MAP = {
    "string": "STRING",
    "number": "NUMBER",
    "integer": "INTEGER",
    "boolean": "BOOLEAN",
    "object": "OBJECT",
    "array": "ARRAY",
}


def to_gemini_schema(node: Any) -> Any:
    if isinstance(node, dict):
        out: dict[str, Any] = {}
        for k, v in node.items():
            if k == "type" and isinstance(v, str) and v in _GEMINI_TYPE_MAP:
                out[k] = _GEMINI_TYPE_MAP[v]
            else:
                out[k] = to_gemini_schema(v)
        return out
    if isinstance(node, list):
        return [to_gemini_schema(x) for x in node]
    return node
