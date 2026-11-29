// Materials: density, friction and restitution per build material, plus the
// colours the renderer uses. Density feeds mass (area * density * 0.01).
export const MATERIALS = {
  wood: {
    id: 'wood', name: 'Wood', density: 0.6, friction: 0.5, restitution: 0.08,
    fill: '#b07a3e', edge: '#7d5426', light: '#d9a55f', dark: '#8a5c2a',
  },
  steel: {
    id: 'steel', name: 'Steel', density: 2.0, friction: 0.38, restitution: 0.05,
    fill: '#8d99a8', edge: '#5c6673', light: '#c3ccd6', dark: '#6b7683',
  },
  rubber: {
    id: 'rubber', name: 'Rubber', density: 0.8, friction: 0.95, restitution: 0.32,
    fill: '#33373d', edge: '#1d2024', light: '#565d66', dark: '#23262b',
  },
  ice: {
    id: 'ice', name: 'Ice', density: 0.5, friction: 0.05, restitution: 0.12,
    fill: '#a8d8e8', edge: '#6fa8bd', light: '#d6f0f8', dark: '#7fb8cc',
  },
  gold: {
    id: 'gold', name: 'Gold', density: 1.2, friction: 0.45, restitution: 0.1,
    fill: '#e8b73a', edge: '#a67c14', light: '#ffd968', dark: '#c08f1d',
  },
  stone: {
    id: 'stone', name: 'Stone', density: 3.0, friction: 0.7, restitution: 0.0,
    fill: '#7a756c', edge: '#57534a', light: '#9a948a', dark: '#5f5b52',
  },
};

// The four materials the player can pick in the toolbar.
export const BUILD_MATERIAL_IDS = ['wood', 'steel', 'rubber', 'ice'];

export function materialById(id) {
  return MATERIALS[id] || MATERIALS.wood;
}
