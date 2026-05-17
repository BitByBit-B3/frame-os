from typing import Any

CLIP_ID_DESC = (
    "Short id (e.g. 'c0', 'c1') of a clip from the current timeline JSON. "
    "If the timeline is empty or the clip id is unknown, do NOT invent ids."
)
CAPTION_INDEX_DESC = (
    "Zero-based index of a caption within the captions track of the current timeline."
)


TRANSFORM_TOOLS: list[dict[str, Any]] = [
    {
        "name": "trim_clip",
        "description": (
            "Trim a clip on the timeline to a new in/out range. "
            "clip_id is the id of an existing clip in the current timeline."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "in_seconds": {"type": "number"},
                "out_seconds": {"type": "number"},
            },
            "required": ["clip_id", "in_seconds", "out_seconds"],
        },
    },
    {
        "name": "delete_clip",
        "description": (
            "Remove a clip from the timeline and ripple following clips left "
            "to close the gap."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
            },
            "required": ["clip_id"],
        },
    },
    {
        "name": "delete_clip_keep_gap",
        "description": (
            "Remove a clip from the timeline but leave following clips in "
            "place (keeps the gap)."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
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
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
            },
            "required": ["clip_id"],
        },
    },
    {
        "name": "split_clip_at_playhead",
        "description": (
            "Split a clip into two at the current playhead position, or at "
            "at_seconds if provided. Use when the user says 'cut clip cX at Ns' "
            "or 'split clip cX'."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "at_seconds": {"type": "number"},
            },
            "required": ["clip_id"],
        },
    },
    {
        "name": "cut_clip_at_playhead",
        "description": "Alias for split_clip_at_playhead.",
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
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
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "start_seconds": {"type": "number"},
            },
            "required": ["clip_id", "start_seconds"],
        },
    },
    {
        "name": "add_clip",
        "description": (
            "Add a new clip to the timeline. Pass a clip object with source, "
            "in, out, start, and optional id and transform. Optionally specify "
            "track_index (0-based among video tracks)."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip": {
                    "type": "object",
                    "properties": {
                        "id": {"type": "string"},
                        "source": {"type": "string"},
                        "in_seconds": {"type": "number"},
                        "out_seconds": {"type": "number"},
                        "start": {"type": "number"},
                        "transform": {
                            "type": "object",
                            "properties": {
                                "crop": {
                                    "type": "string",
                                    "enum": ["9:16", "1:1", "16:9"],
                                },
                                "zoom": {"type": "number"},
                                "track_face": {"type": "boolean"},
                                "x": {"type": "number"},
                                "y": {"type": "number"},
                                "rotation": {"type": "number"},
                                "opacity": {"type": "number"},
                            },
                        },
                    },
                    "required": ["source", "in_seconds", "out_seconds", "start"],
                },
                "track_index": {"type": "integer"},
            },
            "required": ["clip"],
        },
    },
    {
        "name": "update_clip_transform",
        "description": (
            "Update a clip's transform properties (crop, zoom, track_face, x, y, "
            "rotation, opacity). Only provided fields are changed."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "patch": {
                    "type": "object",
                    "properties": {
                        "crop": {"type": "string", "enum": ["9:16", "1:1", "16:9"]},
                        "zoom": {"type": "number"},
                        "track_face": {"type": "boolean"},
                        "x": {"type": "number"},
                        "y": {"type": "number"},
                        "rotation": {"type": "number"},
                        "opacity": {"type": "number"},
                    },
                },
            },
            "required": ["clip_id", "patch"],
        },
    },
    {
        "name": "update_clip_properties",
        "description": (
            "Update a clip's playback properties (volume 0..2, opacity 0..1, "
            "speed 0.25..4)."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "patch": {
                    "type": "object",
                    "properties": {
                        "volume": {"type": "number"},
                        "opacity": {"type": "number"},
                        "speed": {"type": "number"},
                    },
                },
            },
            "required": ["clip_id", "patch"],
        },
    },
    {
        "name": "set_clip_transition",
        "description": (
            "Set a transition on a clip's incoming or outgoing edge. Side is "
            "'in' or 'out'. Kind is one of: cut, dissolve, dip-to-black, push, wipe."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "side": {"type": "string", "enum": ["in", "out"]},
                "kind": {
                    "type": "string",
                    "enum": ["cut", "dissolve", "dip-to-black", "push", "wipe"],
                },
            },
            "required": ["clip_id", "side", "kind"],
        },
    },
]


COLOR_TOOLS: list[dict[str, Any]] = [
    {
        "name": "update_clip_color",
        "description": (
            "Update a clip's color grade. Patch fields: lut, lift (0..2), gamma "
            "(0..2), gain (0..2), exposure (-2..2), contrast (-1..1), highlights "
            "(-1..1), shadows (-1..1), saturation (-1..1), vibrance (-1..1), "
            "temp (-1..1), tint (-1..1). Only provided fields are changed."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "patch": {
                    "type": "object",
                    "properties": {
                        "lut": {
                            "type": "string",
                            "enum": [
                                "neutral",
                                "teal-orange",
                                "mono",
                                "warm",
                                "cool",
                                "high-contrast",
                            ],
                        },
                        "lift": {"type": "number"},
                        "gamma": {"type": "number"},
                        "gain": {"type": "number"},
                        "exposure": {"type": "number"},
                        "contrast": {"type": "number"},
                        "highlights": {"type": "number"},
                        "shadows": {"type": "number"},
                        "saturation": {"type": "number"},
                        "vibrance": {"type": "number"},
                        "temp": {"type": "number"},
                        "tint": {"type": "number"},
                    },
                },
            },
            "required": ["clip_id", "patch"],
        },
    },
    {
        "name": "apply_color_patch_to_all_clips",
        "description": "Apply a partial color patch to every clip in the timeline.",
        "parameters": {
            "type": "object",
            "properties": {
                "patch": {
                    "type": "object",
                    "properties": {
                        "lut": {
                            "type": "string",
                            "enum": [
                                "neutral",
                                "teal-orange",
                                "mono",
                                "warm",
                                "cool",
                                "high-contrast",
                            ],
                        },
                        "lift": {"type": "number"},
                        "gamma": {"type": "number"},
                        "gain": {"type": "number"},
                        "exposure": {"type": "number"},
                        "contrast": {"type": "number"},
                        "highlights": {"type": "number"},
                        "shadows": {"type": "number"},
                        "saturation": {"type": "number"},
                        "vibrance": {"type": "number"},
                        "temp": {"type": "number"},
                        "tint": {"type": "number"},
                    },
                },
            },
            "required": ["patch"],
        },
    },
    {
        "name": "reset_clip_color",
        "description": "Reset a single clip's color grade to defaults.",
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
            },
            "required": ["clip_id"],
        },
    },
    {
        "name": "reset_all_clips_color",
        "description": "Reset every clip's color grade to defaults across the timeline.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "apply_lut_to_clip",
        "description": "Apply a named LUT to one clip.",
        "parameters": {
            "type": "object",
            "properties": {
                "clip_id": {"type": "string", "description": CLIP_ID_DESC},
                "lut": {
                    "type": "string",
                    "enum": [
                        "neutral",
                        "teal-orange",
                        "mono",
                        "warm",
                        "cool",
                        "high-contrast",
                    ],
                },
            },
            "required": ["clip_id", "lut"],
        },
    },
    {
        "name": "apply_lut_to_all_clips",
        "description": "Apply a named LUT to every clip on the timeline.",
        "parameters": {
            "type": "object",
            "properties": {
                "lut": {
                    "type": "string",
                    "enum": [
                        "neutral",
                        "teal-orange",
                        "mono",
                        "warm",
                        "cool",
                        "high-contrast",
                    ],
                },
            },
            "required": ["lut"],
        },
    },
]


CAPTION_TOOLS: list[dict[str, Any]] = [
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
        "name": "add_caption",
        "description": "Add a caption to the captions track at an explicit timecode range.",
        "parameters": {
            "type": "object",
            "properties": {
                "text": {"type": "string"},
                "start": {"type": "number"},
                "end": {"type": "number"},
                "style": {
                    "type": "string",
                    "enum": ["default", "highlight", "viral", "bg"],
                },
            },
            "required": ["text", "start", "end"],
        },
    },
    {
        "name": "move_caption",
        "description": "Move an existing caption to a new start/end range.",
        "parameters": {
            "type": "object",
            "properties": {
                "caption_index": {
                    "type": "integer",
                    "description": CAPTION_INDEX_DESC,
                },
                "start": {"type": "number"},
                "end": {"type": "number"},
            },
            "required": ["caption_index", "start", "end"],
        },
    },
    {
        "name": "update_caption_text",
        "description": "Rewrite the text of an existing caption by index.",
        "parameters": {
            "type": "object",
            "properties": {
                "caption_index": {
                    "type": "integer",
                    "description": CAPTION_INDEX_DESC,
                },
                "text": {"type": "string"},
            },
            "required": ["caption_index", "text"],
        },
    },
    {
        "name": "set_caption_style",
        "description": "Change the visual style of a single caption.",
        "parameters": {
            "type": "object",
            "properties": {
                "caption_index": {
                    "type": "integer",
                    "description": CAPTION_INDEX_DESC,
                },
                "style": {
                    "type": "string",
                    "enum": ["default", "highlight", "viral", "bg"],
                },
            },
            "required": ["caption_index", "style"],
        },
    },
    {
        "name": "apply_caption_style_to_all",
        "description": "Apply a style to every caption in the captions track.",
        "parameters": {
            "type": "object",
            "properties": {
                "style": {
                    "type": "string",
                    "enum": ["default", "highlight", "viral", "bg"],
                },
            },
            "required": ["style"],
        },
    },
]


TIMELINE_STRUCTURE_TOOLS: list[dict[str, Any]] = [
    {
        "name": "set_timeline",
        "description": (
            "Replace the entire timeline. Pass a full Timeline JSON object "
            "matching the timeline schema (duration, tracks, metadata). Use this "
            "sparingly - prefer surgical tools."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "timeline": {"type": "object"},
            },
            "required": ["timeline"],
        },
    },
    {
        "name": "set_timeline_from_server",
        "description": (
            "Replace the timeline with a server-provided value without recording "
            "an undo step. Use only when reloading from backend state."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "timeline": {"type": "object"},
            },
            "required": ["timeline"],
        },
    },
    {
        "name": "add_track",
        "description": "Add a new empty track of the given kind to the timeline.",
        "parameters": {
            "type": "object",
            "properties": {
                "kind": {
                    "type": "string",
                    "enum": ["video", "audio", "captions", "broll", "music", "image"],
                },
            },
            "required": ["kind"],
        },
    },
    {
        "name": "remove_track",
        "description": (
            "Remove a track by its zero-based index. Cannot remove the last "
            "remaining track."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "track_index": {"type": "integer"},
            },
            "required": ["track_index"],
        },
    },
    {
        "name": "add_image_still",
        "description": (
            "Place an image still on the image track. Required fields: source "
            "(URL or asset id), start (seconds on the timeline), duration "
            "(seconds). Optional: id."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "source": {"type": "string"},
                "start": {"type": "number"},
                "duration": {"type": "number"},
                "id": {"type": "string"},
            },
            "required": ["source", "start", "duration"],
        },
    },
    {
        "name": "add_marker_at_playhead",
        "description": "Drop a marker at the current playhead position.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "set_markers",
        "description": (
            "Replace all timeline markers with the provided list. Each marker "
            "has frame (int, at 30fps) and name (string) and optional color."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "markers": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "frame": {"type": "integer"},
                            "name": {"type": "string"},
                            "color": {
                                "type": "string",
                                "enum": ["blue", "green", "yellow", "purple", "red"],
                            },
                        },
                        "required": ["frame", "name"],
                    },
                },
            },
            "required": ["markers"],
        },
    },
    {
        "name": "undo",
        "description": "Undo the most recent timeline mutation.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "redo",
        "description": "Redo the most recently undone timeline mutation.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "seek_to",
        "description": (
            "Move the playhead to the given absolute timecode in seconds. "
            "Use before split_clip_at_playhead when the user names a precise time."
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
        "name": "get_timeline",
        "description": (
            "Read the current timeline JSON. The timeline is also injected into "
            "the system context, so prefer reading it directly from there."
        ),
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
]


AUTO_TOOLS: list[dict[str, Any]] = [
    {
        "name": "run_auto_edit",
        "description": (
            "Run the full auto-edit pipeline on an asset given a user goal. "
            "Returns a fresh timeline. Long-running; the frontend will replace "
            "the timeline when it completes."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "asset_id": {"type": "string"},
                "goal": {"type": "string"},
            },
            "required": ["asset_id", "goal"],
        },
    },
    {
        "name": "find_viral_hook",
        "description": (
            "Find the highest-scoring viral moment within an asset and return a "
            "trimmed timeline covering it. Long-running."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "asset_id": {"type": "string"},
                "window_seconds": {"type": "number"},
            },
            "required": ["asset_id"],
        },
    },
    {
        "name": "remove_silences",
        "description": (
            "Trim silent gaps from the current timeline based on the asset's "
            "transcript. keep_ms keeps a small buffer; threshold_ms is the "
            "minimum gap to consider silent."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "asset_id": {"type": "string"},
                "keep_ms": {"type": "integer"},
                "threshold_ms": {"type": "integer"},
            },
            "required": ["asset_id"],
        },
    },
    {
        "name": "auto_reframe",
        "description": (
            "Reframe every clip in the current timeline to a target aspect ratio, "
            "tracking faces. Long-running."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "asset_id": {"type": "string"},
                "target_aspect": {
                    "type": "string",
                    "enum": ["9:16", "1:1", "16:9"],
                },
            },
            "required": ["asset_id"],
        },
    },
    {
        "name": "generate_chapters",
        "description": (
            "Detect chapter boundaries on an asset and place markers on the "
            "current timeline at each chapter start."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "asset_id": {"type": "string"},
            },
            "required": ["asset_id"],
        },
    },
]


GENERATION_TOOLS: list[dict[str, Any]] = [
    {
        "name": "generate_image",
        "description": (
            "Generate an image with Imagen (gemini) or local fallback. Returns "
            "an asset_id and signed_url. Long-running."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "prompt": {"type": "string"},
                "width": {"type": "integer"},
                "height": {"type": "integer"},
                "project_id": {"type": "string"},
            },
            "required": ["prompt"],
        },
    },
    {
        "name": "generate_video",
        "description": (
            "Generate a short video clip with Veo (gemini) or local fallback. "
            "Long-running."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "prompt": {"type": "string"},
                "seed_image_url": {"type": "string"},
                "duration_seconds": {"type": "number"},
                "project_id": {"type": "string"},
            },
            "required": ["prompt"],
        },
    },
    {
        "name": "generate_music",
        "description": (
            "Generate a music bed with Lyria-style local generation. Long-running."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "prompt": {"type": "string"},
                "duration_seconds": {"type": "number"},
                "project_id": {"type": "string"},
            },
            "required": ["prompt"],
        },
    },
]


PROJECT_TOOLS: list[dict[str, Any]] = [
    {
        "name": "create_project",
        "description": "Create a new project. Returns the new project id.",
        "parameters": {
            "type": "object",
            "properties": {
                "name": {"type": "string"},
                "target_aspect": {
                    "type": "string",
                    "enum": ["9:16", "1:1", "16:9"],
                },
                "target_duration_seconds": {"type": "number"},
            },
            "required": ["name"],
        },
    },
    {
        "name": "update_project",
        "description": "Patch project fields (name, target_aspect, target_duration_seconds).",
        "parameters": {
            "type": "object",
            "properties": {
                "project_id": {"type": "string"},
                "name": {"type": "string"},
                "target_aspect": {
                    "type": "string",
                    "enum": ["9:16", "1:1", "16:9"],
                },
                "target_duration_seconds": {"type": "number"},
            },
            "required": ["project_id"],
        },
    },
    {
        "name": "delete_project",
        "description": (
            "Delete a project. DESTRUCTIVE: requires confirm=true to actually run."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "project_id": {"type": "string"},
                "confirm": {"type": "boolean"},
            },
            "required": ["project_id", "confirm"],
        },
    },
    {
        "name": "export_timeline",
        "description": (
            "Render the current timeline to mp4 via ffmpeg and return a signed "
            "URL. Long-running."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "asset_id": {"type": "string"},
            },
            "required": ["asset_id"],
        },
    },
    {
        "name": "search",
        "description": (
            "Semantic search across indexed transcripts and frames. Scope to a "
            "single asset with asset_id."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "query": {"type": "string"},
                "asset_id": {"type": "string"},
                "limit": {"type": "integer"},
            },
            "required": ["query"],
        },
    },
    {
        "name": "set_provider",
        "description": (
            "Switch the active LLM provider for subsequent calls. 'gemini' uses "
            "the cloud Gemini API; 'local' uses on-device Ollama."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "provider": {"type": "string", "enum": ["gemini", "local"]},
            },
            "required": ["provider"],
        },
    },
]


TIMELINE_TOOLS: list[dict[str, Any]] = (
    TRANSFORM_TOOLS
    + COLOR_TOOLS
    + CAPTION_TOOLS
    + TIMELINE_STRUCTURE_TOOLS
    + AUTO_TOOLS
    + GENERATION_TOOLS
    + PROJECT_TOOLS
)


def tools_by_name(names: set[str]) -> list[dict[str, Any]]:
    return [t for t in TIMELINE_TOOLS if t["name"] in names]


EDITOR_TOOL_NAMES: set[str] = {
    *(t["name"] for t in TRANSFORM_TOOLS),
    *(t["name"] for t in COLOR_TOOLS),
    *(t["name"] for t in TIMELINE_STRUCTURE_TOOLS),
    "seek_to",
}


CAPTIONER_TOOL_NAMES: set[str] = {
    *(t["name"] for t in CAPTION_TOOLS),
    "seek_to",
    "get_timeline",
}


DIRECTOR_TOOL_NAMES: set[str] = {
    *(t["name"] for t in AUTO_TOOLS),
    *(t["name"] for t in GENERATION_TOOLS),
    *(t["name"] for t in PROJECT_TOOLS),
    "search",
    "get_timeline",
    "seek_to",
    "set_provider",
}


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
