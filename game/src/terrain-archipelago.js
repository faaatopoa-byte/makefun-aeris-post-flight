// The Ember Archipelago: a seeded ring of islands around Ember Field, with a
// river mouth, a lighthouse rock, Brineport town and one honest runway. The
// same seed always grows the same coast, so a route can be learned.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const RUNWAY = { x: 0, y: 0, heading: 0, length: 620, width: 46, name: "Ember Field" };
export const LIGHTHOUSE = { x: -2100, y: 2600, height: 120, name: "Last Lighthouse" };
export const BRINEPORT = { x: 1900, y: 1500, radius: 520, name: "Brineport" };

export function buildArchipelago(seed = 1907) {
  const rand = seededRandom(seed);
  const islands = [];
  const names = ["Gullwater", "Bell Isle", "Saltmarsh", "Kite Rock", "Tern Bay", "Cinder Cay", "Moth Island", "Harbour Holm", "Reef of Bells", "Low Lantern", "Pumice Isle", "Widow's Rest"];
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + rand() * 0.24;
    const dist = 950 + rand() * 3400;
    const x = Math.sin(angle) * dist + (rand() - 0.5) * 500;
    const y = Math.cos(angle) * dist + (rand() - 0.5) * 500;
    if (Math.hypot(x, y) < 780) continue;
    islands.push({
      x, y, radius: 260 + rand() * 620, height: 26 + rand() * 150,
      name: names[i % names.length], trees: 14 + Math.floor(rand() * 30),
      town: rand() > 0.62, seed: Math.floor(rand() * 1e9),
    });
  }
  islands.push({ x: BRINEPORT.x, y: BRINEPORT.y, radius: 640, height: 54, name: "Brineport", trees: 22, town: true, seed: 77 });
  islands.push({ x: LIGHTHOUSE.x, y: LIGHTHOUSE.y, radius: 330, height: 96, name: "Lighthouse Rock", trees: 6, town: false, seed: 99 });
  islands.push({ x: -350, y: -520, radius: 900, height: 38, name: "Ember Field Isle", trees: 30, town: true, seed: 12 });
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({ x: (rand() - 0.5) * 9000, y: (rand() - 0.5) * 9000, alt: 260 + rand() * 520, radius: 180 + rand() * 360, seed: rand() * 10 });
  }
  const boats = [];
  for (let i = 0; i < 14; i++) boats.push({ x: (rand() - 0.5) * 7600, y: (rand() - 0.5) * 7600, heading: rand() * Math.PI * 2, seed: rand() * 10 });
  return { islands, clouds, boats, runway: RUNWAY, lighthouse: LIGHTHOUSE, brineport: BRINEPORT };
}

export function groundHeightAt(world, x, y) {
  let height = 0;
  for (const isle of world.islands) {
    const d = Math.hypot(x - isle.x, y - isle.y);
    if (d < isle.radius) {
      const dome = Math.cos((d / isle.radius) * Math.PI * 0.5);
      height = Math.max(height, isle.height * dome * dome);
    }
  }
  const onField = Math.abs(x - RUNWAY.x) < 130 && y > -420 && y < 420;
  return onField ? 0 : height;
}

export function insideCloud(world, plane) {
  for (const cloud of world.clouds) {
    const d = Math.hypot(plane.x - cloud.x, plane.y - cloud.y);
    if (d < cloud.radius && Math.abs(plane.alt - cloud.alt) < 130) return cloud;
  }
  return null;
}

export function ringCourse(sortie, seed = 41) {
  const rand = seededRandom(seed + sortie.id * 131);
  const rings = [];
  let x = 0, y = 520, heading = 0;
  for (let i = 0; i < sortie.rings; i++) {
    heading += (rand() - 0.5) * 0.85;
    const leg = 620 + rand() * 420;
    x += Math.sin(heading) * leg;
    y += Math.cos(heading) * leg;
    rings.push({ x, y, alt: 170 + rand() * 330, radius: 58 - Math.min(18, sortie.id), heading, taken: false, index: i });
  }
  return rings;
}
