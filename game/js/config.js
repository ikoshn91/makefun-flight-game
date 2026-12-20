// Sunset Courier: shared tuning, palette and route definitions.
export const VIEW = { width: 1280, height: 800, horizon: 512 };

export const PALETTE = {
  skyTop: '#2b1458', skyMid: '#7b2d8b', skyLow: '#e85d3d', skyGlow: '#ffb347',
  sunCore: '#fff3b0', sunEdge: '#ff8c42',
  seaDeep: '#0b5563', seaMid: '#128091', seaSpark: '#ffd98a',
  sand: '#f2c879', grass: '#2e8b57', grassDark: '#1d5c3a', palm: '#177245',
  gold: '#ffcf3f', goldHot: '#fff0a6', cream: '#fff6e0', ink: '#24113f',
  planeRed: '#c93b2e', planeCream: '#f7e3b8', teal: '#17a2a8', danger: '#ff4d4d',
};

export const FLIGHT = {
  minSpeed: 42, cruiseSpeed: 118, maxSpeed: 196, stallSpeed: 58,
  lateralLimit: 1.35, ceiling: 1.25, seaLevel: 0.04,
  ringRadius: 0.62, fuelBurnCruise: 0.55, fuelBurnBoost: 1.9,
};

export const ROUTES = [
  {
    id: 1, name: 'Calm Post', tag: 'Learn the rings, deliver two parcels',
    rings: 6, deliveries: 2, wind: 0.04, rain: 0, dusk: 0, ringScale: 1,
    spacing: 150, landing: false, parTime: 95,
  },
  {
    id: 2, name: 'Squall Run', tag: 'Rain, crosswind gusts, tighter rings',
    rings: 8, deliveries: 2, wind: 0.55, rain: 1, dusk: 0.25, ringScale: 0.82,
    spacing: 138, landing: false, parTime: 105,
  },
  {
    id: 3, name: 'Dusk Final', tag: 'Follow the beacons, land on the strip',
    rings: 7, deliveries: 1, wind: 0.22, rain: 0, dusk: 0.75, ringScale: 0.9,
    spacing: 142, landing: true, parTime: 115,
  },
];

export const SCORE = {
  ring: 250, bullseye: 600, nearDrop: 300, splashDrop: 60,
  smoothLanding: 800, bumpyLanding: 300, hullBonusPerPoint: 6,
};
