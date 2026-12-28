# Agent Instructions

Start with the lightweight context router:

```text
docs/agent/index.md
```

Do not load every file in `docs/agent/` by default. Use the router to select only the context needed for the current task.

Default guardrails:

- Preserve the calm, low-saturation blog identity.
- Articles are text-first; photography is immersive and fixed dark.
- Do not add explanatory design copy.
- Do not reintroduce dynamic tag-cloud animation or heavy client-side behavior.
- Run `npm run check:content-health` and `npm run build` after meaningful changes.
- Run `npm run check:security` for dependency or release-sensitive changes.

## Illustrations for essays

- Read the finished draft first. For a longer personal essay, aim for two or three inline drawings. Use fewer or none when the prose stands on its own. Keep photography posts separate.
- Start with a specific sentence. Draw an everyday scene that adds feeling, tension, or a little dry humor. The line “现在我走了，我的经验还可以留下来继续上班。” inspired an empty chair, a headset and a call waveform still on screen. Skip generic AI imagery and explanatory captions.
- Use fine, slightly irregular charcoal lines, a wide transparent canvas and generous empty space. Give just one small detail a muted terracotta accent. Avoid lettering, borders, gradients and heavy shading.
- Use the [coffee cup](public/images/posts/before-moving-to-the-us/coffee.webp) and [headset](public/images/posts/whose-time-does-ai-save/headset.webp) as references for line weight and color. Keep these consistent across the set and choose fresh subjects for each essay.
- Place each drawing just after the scene, turn or punchline it echoes. Let the reader get there first. Leave a strong closing line on its own.
- Save transparent WebP files around 1200 × 500 px in `public/images/posts/<slug>/`. Follow the [existing post markup](src/content/posts/2026-12-28-whose-time-does-ai-save.md) for dimensions, centering, dark mode and lazy loading. Write descriptive alt text in the article’s language.
- Check line contrast, accent color and spacing on mobile and desktop in both themes.
