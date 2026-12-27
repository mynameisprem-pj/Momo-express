/**
 * slope    average climb of the road
 * traffic  vehicles that drive in lanes (on the left, as in Nepal)
 * hazards  everything else that gets in the way
 * sky      top / horizon / sunlight / ground-bounce colours for daytime
 * road     two alternating surface colours
 */
export const BIOMES = {
  city: {
    slope: 0.02,
    traffic: ['taxi', 'taxi', 'tempo', 'bus'],
    hazards: ['cow'],
    sky: ['#2f8fe6', '#ffdcae', '#ffe6bd', '#c9a07a'],
    road: ['#5c5a68', '#66636f'],
  },
  jungle: {
    slope: 0.015,
    traffic: ['jeep', 'tempo', 'jeep'],
    hazards: ['elephant', 'rhino', 'deer', 'puddle', 'deer'],
    sky: ['#2a9fd6', '#e3f3c4', '#fff3cf', '#7d9a4c'],
    road: ['#a56f45', '#b47d50'],
  },
  lake: {
    slope: 0.025,
    traffic: ['bus', 'taxi', 'jeep'],
    hazards: ['cow', 'trekker', 'puddle'],
    sky: ['#2590e8', '#d5efff', '#fff5dc', '#8fb36a'],
    road: ['#6b6975', '#75737f'],
  },
  terrace: {
    slope: 0.1,
    traffic: ['truck', 'tempo', 'truck', 'bus'],
    hazards: ['buffalo', 'porter', 'puddle', 'boulder'],
    sky: ['#1f8fe6', '#d6f2f2', '#fff5dc', '#8fb36a'],
    road: ['#a87850', '#b5855b'],
  },
  desert: {
    slope: 0.08,
    traffic: ['jeep', 'truck'],
    hazards: ['horse', 'goat', 'boulder', 'goat'],
    sky: ['#1d79d8', '#ffe3bd', '#fff0d2', '#d39a68'],
    road: ['#d9a878', '#cf9c6b'],
  },
  alpine: {
    slope: 0.13,
    traffic: null,
    hazards: ['yak', 'trekker', 'porter', 'yak', 'boulder'],
    sky: ['#1576d1', '#c8e8f6', '#fff8ea', '#8a9a7c'],
    road: ['#c0ab92', '#b19b84'],
  },
  glacier: {
    slope: 0.13,
    traffic: null,
    hazards: ['boulder', 'yak', 'serac', 'ice', 'climber', 'snowball'],
    sky: ['#1560b8', '#dce9f8', '#f4f8ff', '#a9b6cc'],
    road: ['#cfd3e2', '#bfc5d8'],
  },
  ridge: {
    slope: 0.26,
    traffic: null,
    hazards: ['climber', 'snowball', 'ice', 'serac', 'snowball'],
    sky: ['#1b2f94', '#ffc3a6', '#ffd2a6', '#a9a4dc'],
    road: ['#dfeaff', '#cfdffc'],
  },
};

/** half = half width, length = half length, tall = how high a jump must be to clear it. */
export const HAZARDS = {
  taxi: { half: 0.85, length: 1.8, tall: 1.5 },
  tempo: { half: 0.75, length: 1.6, tall: 1.9 },
  jeep: { half: 0.95, length: 1.9, tall: 1.7 },
  bus: { half: 1.2, length: 3.5, tall: 9 },
  truck: { half: 1.2, length: 3, tall: 9 },
  cow: { half: 0.65, length: 1.4, tall: 1.3, living: true },
  buffalo: { half: 0.7, length: 1.4, tall: 1.3, living: true },
  yak: { half: 0.95, length: 1.4, tall: 1.5, living: true },
  horse: { half: 0.65, length: 1.4, tall: 1.6, living: true },
  goat: { half: 0.45, length: 0.9, tall: 0.9, living: true },
  deer: { half: 0.5, length: 1, tall: 1.1, living: true },
  rhino: { half: 1, length: 1.8, tall: 1.8, living: true },
  elephant: { half: 1.4, length: 2, tall: 9, living: true },
  trekker: { half: 0.4, length: 0.4, tall: 1.6, living: true },
  porter: { half: 0.5, length: 0.5, tall: 1.8, living: true },
  climber: { half: 0.5, length: 0.5, tall: 1.6, living: true },
  boulder: { half: 1.35, length: 1.1, tall: 1.2 },
  snowball: { half: 1.2, length: 1.2, tall: 1.9 },
  serac: { half: 1.2, length: 1.1, tall: 9 },
  ice: { half: 1.8, length: 3, tall: 0, slick: true },
  puddle: { half: 1.8, length: 2.6, tall: 0, slick: true },
};
