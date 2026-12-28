# Meridian Spatial Museum

Meridian Spatial Museum is an interactive WebXR gallery for exploring scale-accurate 3D architectural landmarks and planetary models in a spatial environment.

## Project Highlights

### Architecture Wing

- Eiffel Tower (330 m)
- Great Pyramid of Giza (146.6 m)
- Colosseum (48.5 m)
- Burj Khalifa (828 m)

### Planetary Wing

- Earth and its Moon
- Saturn with the Cassini Division and Titan
- Jupiter with the Great Red Spot and Galilean moons
- Mars with Phobos

### True-Scale Compare Mode

Compare two exhibits side-by-side with exact relative scaling. Architecture comparisons include a 1.75 m human reference marker; planetary comparisons include an Earth reference marker for immediate scale context.

### Spatial Interactions

- Grab, rotate, and scale exhibits directly in the scene
- Drag the UICard museum placard to reposition it
- Switch between Obsidian Gallery, Cosmic Dome, and AR Room backdrops
- Toggle auto-rotation, scale references, and exhibit placards

## Tech Stack

- TypeScript
- Three.js
- XR Blocks
- Vite

## Getting Started

### Development

```bash
npm install
npm run dev
```

The development server runs on port `3000`.

### Production Build

```bash
npm run build
```

### Tests

```bash
npx tsx --test src/museum/scaleMath.test.ts
```
