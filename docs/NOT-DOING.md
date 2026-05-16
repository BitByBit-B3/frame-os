# shit we're not doing (for now)

these are features that came up while spec'ing FrameOS but we're cutting for the 20-hr hackathon scope. keeping them here so we remember to come back later man. order is rough priority for v2.

---

## hard cuts - not building this hackathon

- **camera stabilization** - sorta requires frame-level processing and ffmpeg's vidstab is hit or miss. low ROI for the demo, takes a chunk of time to make it not look like garbage. punt to v2
- **sound FX library** - would be cool to have like punch sounds, whooshes, ding effects and shit but curating a library + the UI to drag-and-drop them eats too much time. judges aren't gonna ask about sound FX in a Gemini demo ykwim?
- **text alignment / typography editor** - everyone wants to control fonts, kerning, drop shadows, outlines, etc but it's a deep rabbit hole. just use sensible defaults baked into the caption styles for now
- **advanced audio mixing** (multi-track ducking, EQ, sidechain compression, noise reduction) - this is real audio engineering territory. ffmpeg can technically do it but exposing it well is like a week of work. one-knob "auto level voice over music" is fine for v1
- **multi-platform export presets** (TikTok vertical with safe zones, IG square, YouTube 16:9 with end-screen safe area, etc) - we just ship MP4 export at the timeline aspect ratio. presets are a v2 thing
- **brand kits / templates** (saved color palettes, fonts, intros, lower-thirds) - core SaaS feature for repeat users but you can't see the value in a 60s demo. skip
- **collaboration / multi-cursor editing** - the editor is single-player this hackathon. real collab needs a CRDT or operational transforms and that's a project of its own
- **veo transitions between clips** - cool idea on paper but Veo takes 30-90s per gen. a transition that takes 90s to render is a UX disaster mid-edit. skip unless we get really fast and only as a "render in background" thing
- **camera switching for multicam** - we'd need to ingest 2+ tracks, sync them, and pick the active speaker per moment. Descript does this. it's a beast. punt
- **review video functionality / UAT comments** - needs auth + a comments DB + sharing flow + email notifications. solid product feature, terrible demo feature. v2

---

## stretch tier - only if we're crushing it by hour 14

these we'd love to ship but only if Tier 1 + Tier 2 are already wrapped and we have time to polish.

- **color tone presets** (cinematic teal-orange, vintage warm, b&w high-contrast) - CSS filters can fake the preview for the demo, real color grading is its own product. if we have spare hours, one preset row is mentionable
- **Live API talk-to-edit** - websocket voice "hey Gemini, cut this segment" is THE coolest stretch goal but 3-4hr to wire and risky on stage. only if everything else is locked down by hour 16
- **video stabilization (subtle)** - one ffmpeg deshake pass with sensible defaults. if we have 30 min spare, fine
- **noise reduction on voice** - rnnoise via ffmpeg, one toggle. cheap if time permits
- **batch render / queue** - good for the deployed product but not the demo
- **export to Premiere/Resolve XML** - Eddie AI does this. nice handoff story but eats time. skip unless we want the "we're more than a player, we plug into your pro workflow" pitch beat

---

## things we WILL mention but build shallow

these get a thin implementation - enough to demo / mention - but no deep polish.

- **semantic search** - free byproduct of the transcript + Gemini. just a search bar that calls Gemini with the project's transcript index. one shot, no fancy ranking UI
- **chapters / section labelling** - Gemini emits these as part of the auto-edit pass anyway. render the labels in the timeline + as YouTube-style markers. done
- **thumbnail generation** - one Imagen call returning 3-4 options. user picks one. that's it
- **QnA with content** - the chat already does this whenever the project has a transcript loaded. just make sure the UI doesn't hide the fact that you can ask "what's the most controversial thing said in this video"
- **timeline heatmap** - same Gemini call that does retention prediction also returns "strong" vs "weak" moment scores. render as a gradient overlay on the timeline. cheap visual win
- **transitions library** - 4-5 hand-picked CSS/canvas transitions (fade, crossfade, slide, zoom). no Veo. just drag from a panel

---

## things to revisit explicitly post-hackathon

these aren't cuts forever - just out of scope this weekend:

- collaboration + sharing
- brand kits
- export to Premiere/Resolve/FCP XML or OTIO
- multi-platform export presets
- Veo transitions when latency drops
- Live API voice control
- review video / UAT workflow with comments
- multicam camera switching
- advanced audio mixing
- color grading
- mobile capture app (record on phone, edit on web)
- agent marketplace ("hire a Gemini editor with a specific style")
