import { defineConfig } from 'tsup';

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/art.ts', 'src/types.ts', 'src/daytype.ts', 'src/gen.ts',
    'src/scene.ts', 'src/timeline.ts', 'src/living.ts', 'src/ghost.ts',
    'src/names.ts', 'src/fixture.ts', 'src/play.ts',
    'src/seasons.ts', 'src/homestead.ts', 'src/TheValley.tsx',
    'src/art-people.ts', 'src/art-first.ts', 'src/light.ts', 'src/first-scene.ts',
    'src/first-cells.ts', 'src/marker.ts', 'src/townsfolk.ts', 'src/art-ground.ts', 'src/art-homes.ts', 'src/art-river.ts', 'src/art-beasts.ts', 'src/art-company.ts',
    'src/phone-bridge.ts',
    'src/game/index.ts', 'src/game/checks.ts', 'src/game/page/TheGame.tsx',
    'src/TheGenesis.tsx', 'src/PastDays.tsx', 'src/Catalog.tsx',
  ],
  format: ['esm'],
  target: 'es2022',
  platform: 'browser',
  splitting: true,
  treeshake: true,
  sourcemap: true,
  dts: true,
  clean: true,
  external: ['react', 'react-dom', 'react/jsx-runtime'],
});
