# INFINITY
### The Journey Has No End.

A cinematic monochrome adventure about existence, memory, time, and the illusion of an ending.

## Creative direction
- **World:** a vast black void, restrained white light, fractured geometry, and traces of previous cycles.
- **Protagonist:** DOT, a small faceless figure with a faint light at its core.
- **Mystery:** ECHO appears to follow DOT. It is the accumulated memory of earlier attempts.
- **Story:** seven chapters — The First Breath, The Fracture, The Silence of Time, The Mirror, The Collapse, The Infinite, and The Return.
- **Design:** exploration and demanding but fair platforming, environmental storytelling, hidden memories, mastery challenges, and replayable runs.
- **Audio:** an original evolving cinematic score. No existing film score or recording is reproduced.

## Technology
Three.js, TypeScript, and Vite form the browser game. The architecture is intended to support keyboard, gamepad, touch controls, GitHub Pages, Cloudflare Pages, and a later Capacitor Android wrapper.

## Run locally
```bash
npm install
npm run dev
```

## Validate and build
```bash
npm run typecheck
npm run build
```

## Deployment
- GitHub Pages: build with `GITHUB_PAGES=true` so Vite uses the repository subpath.
- Cloudflare Pages: use `npm run build` with the default root base path; publish `dist`.

## Development status
The repository is being built as a complete seven-chapter game. Systems are added in tested, playable increments; the first milestone establishes the rendering, movement, input, world, and deployment foundations.