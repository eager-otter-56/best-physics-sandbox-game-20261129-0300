// materials.js — the build materials of the Crashworks Yard.
// Each material trades density, grip and bounce differently, so a beam of
// steel behaves nothing like a beam of ice: that contrast is the sandbox.

export const MATERIALS = {
  wood: {
    id: "wood", label: "WOOD", density: 0.85, friction: 0.62, restitution: 0.08,
    fill: "#c98d4b", edge: "#8a5a24", dark: "#a06c30", light: "#e8b877",
  },
  steel: {
    id: "steel", label: "STEEL", density: 2.6, friction: 0.38, restitution: 0.22,
    fill: "#9fb2c8", edge: "#5d7189", dark: "#74879e", light: "#cfdcec",
  },
  rubber: {
    id: "rubber", label: "RUBBER", density: 0.7, friction: 0.95, restitution: 0.78,
    fill: "#3d4457", edge: "#232837", dark: "#2c3140", light: "#59637c",
  },
  ice: {
    id: "ice", label: "ICE", density: 0.95, friction: 0.05, restitution: 0.3,
    fill: "#bfe8f7", edge: "#6fb6d4", dark: "#93cfe8", light: "#eafaff",
  },
  gold: {
    id: "gold", label: "STAR CRATE", density: 1.1, friction: 0.55, restitution: 0.12,
    fill: "#ffd94d", edge: "#c9930a", dark: "#eab615", light: "#ffef9e",
  },
  stone: {
    id: "stone", label: "STONE", density: 2.1, friction: 0.8, restitution: 0.04,
    fill: "#8d8d96", edge: "#5b5b64", dark: "#6f6f78", light: "#b5b5bd",
  },
};

export const BUILD_MATERIAL_IDS = ["wood", "steel", "rubber", "ice"];

export function materialById(id) {
  return MATERIALS[id] || MATERIALS.wood;
}
