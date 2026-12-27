export const UPGRADE_LEVELS = 5;

export const UPGRADES = [
  { id: 'engine', name: 'Engine', about: 'More top speed and pull', cost: 350 },
  { id: 'tyres', name: 'Tyres', about: 'Sharper steering', cost: 250 },
  { id: 'hotbox', name: 'Hot box', about: 'Momos cool more slowly', cost: 400 },
  { id: 'lid', name: 'Strong lid', about: 'Every second step absorbs one more crash', cost: 300 },
];

export const upgradeCost = (upgrade, owned) =>
  owned >= UPGRADE_LEVELS ? null : Math.round((upgrade.cost * (owned + 1) ** 1.35) / 50) * 50;

/** Final riding numbers for a vehicle with the player's upgrades fitted. */
export function rideStats(vehicle, upgrades = {}) {
  const { engine = 0, tyres = 0, hotbox = 0, lid = 0 } = upgrades;
  return {
    ...vehicle,
    speed: vehicle.speed * (1 + engine * 0.025),
    accel: vehicle.accel * (1 + engine * 0.05),
    grip: vehicle.grip * (1 + tyres * 0.05),
    warmth: vehicle.warmth * (1 - hotbox * 0.06),
    armour: vehicle.armour + Math.floor((lid + 1) / 2),
  };
}
