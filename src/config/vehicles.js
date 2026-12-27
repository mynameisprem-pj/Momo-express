/**
 * speed, accel  world units (x2 is roughly km/h)
 * grip          steering strength
 * warmth        multiplier on cooling, lower keeps momos hot for longer
 * armour        crashes absorbed per delivery before momos start to fall out
 * offroad       share of top speed kept on the roadside
 * sure          true if ice and mud do not make it slide
 */
export const VEHICLES = [
  {
    id: 'scooter',
    name: 'City scooter',
    price: 0,
    about: 'Small, red and reliable. It knows the way to every kitchen.',
    speed: 38,
    accel: 18,
    grip: 1,
    warmth: 1,
    armour: 0,
    offroad: 0.42,
    half: 0.38,
    paint: '#e3202f',
  },
  {
    id: 'trail',
    name: 'Trail bike',
    price: 2500,
    about: 'Knobbly tyres and a loud heart. Quick off the line and happy on dirt.',
    speed: 43,
    accel: 23,
    grip: 1.2,
    warmth: 1,
    armour: 0,
    offroad: 0.75,
    half: 0.38,
    paint: '#1c74c9',
  },
  {
    id: 'tempo',
    name: 'Safa tempo',
    price: 4800,
    about: 'An electric three-wheeler with a proper oven in the back. Wide, but very warm.',
    speed: 41,
    accel: 19,
    grip: 1,
    warmth: 0.68,
    armour: 1,
    offroad: 0.45,
    half: 0.72,
    paint: '#168a50',
  },
  {
    id: 'yak',
    name: 'Tenzing the yak',
    price: 7500,
    about: 'Never slips, hardly notices a crash and keeps the box warm with his fur.',
    speed: 40,
    accel: 26,
    grip: 1.15,
    warmth: 0.8,
    armour: 3,
    offroad: 1,
    half: 0.6,
    sure: true,
    paint: '#d9202e',
  },
  {
    id: 'snow',
    name: 'Snowmobile',
    price: 12000,
    about: 'Skis in front, track behind. Ice is just another road.',
    speed: 47,
    accel: 27,
    grip: 1.25,
    warmth: 0.88,
    armour: 1,
    offroad: 0.85,
    half: 0.55,
    sure: true,
    paint: '#ff7a1a',
  },
  {
    id: 'rocket',
    name: 'Rocket scooter',
    price: 20000,
    about: 'Built in a shed in Patan. The exhaust doubles as a grill.',
    speed: 54,
    accel: 34,
    grip: 1.4,
    warmth: 0.72,
    armour: 1,
    offroad: 0.6,
    half: 0.4,
    paint: '#7a2fb0',
  },
];

export const PAINT_PRICE = 400;
export const PAINTS = [
  '#d9202e',
  '#ff7a1a',
  '#ffc42e',
  '#168a50',
  '#1c74c9',
  '#7a2fb0',
  '#f0609a',
  '#2b2b3a',
];

export const vehicleById = (id) => VEHICLES.find((vehicle) => vehicle.id === id) ?? VEHICLES[0];
