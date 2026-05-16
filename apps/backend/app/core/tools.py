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
