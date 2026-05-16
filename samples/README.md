# samples/

> hero footage for the demo. **do not delete or move anything in this dir** — it's load-bearing for the recorded walkthrough.

---

## what's here

| file | duration | size | use for |
|---|---|---|---|
| `bigbuck-1mb.mp4` | ~5s | 1MB | tiny smoke-test asset for fast pipeline runs (CI, local sanity check) |
| `sintel-30s.mp4` | 30s | 22MB | the **hero demo clip** — visual variety (snow, dragon, sword fight) makes semantic search pop |

both are creative-commons licensed — bigbuck bunny and sintel are blender foundation open movies, free to redistribute.

---

## suggested chat prompts during the demo

run these against `sintel-30s.mp4` after the pipeline finishes:

- `add a caption at 5 seconds that says "the magic"` — exercises `add_caption` tool
- `trim the first clip to 3 seconds` — exercises `trim_clip` tool
- `add a b-roll slot at 10 seconds with snowy mountains` — exercises `add_b_roll` tool

for the search bar:

- `dragon flying` — visual hit, no transcript match (gemma 3 frame caption flex)
- `snow` — visual + transcript hit
- `sword fight` — visual hit

---

## if these files go missing

pull the originals again — same names, same versions used in the demo recording:

```bash
cd samples/

curl -L -o bigbuck-1mb.mp4 \
  "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4"

curl -L -o sintel-30s.mp4 \
  "https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4"
```

if those mirrors die, fallback to:
- bigbuck: https://archive.org/details/BigBuckBunny_124
- sintel: https://durian.blender.org/download/

both are CC-BY 3.0 — credit the blender foundation in any redistributed build.

---

## adding new sample footage

before adding a new file here:
- keep it under ~30 seconds — the demo budget is tight, longer clips blow out the gemini file api upload + multimodal pass
- keep it under ~25MB — bigger clips slow the seaweedfs put + the desktop signed-url stream
- creative commons or public domain only — judges may redistribute the demo recording
- mp4, h.264, aac — anything weirder (mov, webm, h.265) risks ffmpeg frame extraction stalling
- add a row to the table above with what makes it a good demo asset

never delete or rename `bigbuck-1mb.mp4` or `sintel-30s.mp4` — `docs/DEMO.md` references them by name.
