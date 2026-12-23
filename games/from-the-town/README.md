# FROM: The Town — 3D prototype

An original first-person 3D mystery-survival game for browser and Android, inspired by the eerie isolated-town atmosphere of *FROM*. It uses original environments and creatures, not the show's characters, dialogue, or assets.

## Controls
- WASD or on-screen arrows to move
- Drag the screen to look around
- INTERACT near buildings
- Shift to move faster on desktop

## Current 3D prototype
- Three.js 3D town with roads, houses, trees, lighting and fog
- First-person camera and mobile touch controls
- Day/night cycle, with the creature appearing and pursuing the player after dark
- Daytime town residents who walk around and share short clues; they seek shelter at night
- Searchable buildings, supplies and a protective charm

## Android
The Android wrapper bundles Three.js locally with esbuild, so the game does not depend on a remote Three.js CDN. GitHub Actions builds a debug APK artifact.

This is an early 3D prototype, not a finished commercial game. Device testing and further optimization are still required.
