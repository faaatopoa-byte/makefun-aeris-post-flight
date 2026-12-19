// Flight model: throttle, bank, pitch, stall, wind and fuel all push on each
// other. Climbing bleeds speed, diving buys it back, a hard bank turns faster
// and sinks, and silent running trades thrust for invisibility.
export function createPlane(stats) {
  return {
    x: 0, y: -260, alt: 0, heading: 0, speed: 0, throttle: 0,
    bank: 0, pitch: 0, vertical: 0, fuel: 100, hull: stats.maxHull,
    flares: stats.flares, airborne: false, gearDown: true, cargo: true,
    silent: false, hideMeter: 0, propAngle: 0, damageFlash: 0, landed: false,
  };
}

export function headingVector(heading) { return { x: Math.sin(heading), y: Math.cos(heading) }; }
export function rightVector(heading) { return { x: Math.cos(heading), y: -Math.sin(heading) }; }
export function headingDegrees(heading) {
  const deg = Math.round((heading * 180) / Math.PI) % 360;
  return (deg + 360) % 360;
}
export function compassPoint(deg) {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8];
}

export function stepFlight(plane, input, dt, stats, weather) {
  const throttleRate = input.throttleUp ? 0.55 : input.throttleDown ? -0.7 : 0;
  plane.throttle = clamp(plane.throttle + throttleRate * dt, 0, 1);
  const targetBank = (input.left ? -0.85 : 0) + (input.right ? 0.85 : 0) + (input.mouseBank || 0);
  plane.bank += (clamp(targetBank, -1, 1) - plane.bank) * Math.min(1, dt * 3.4);
  const targetPitch = (input.climb ? 0.55 : 0) + (input.dive ? -0.6 : 0) + (input.mousePitch || 0);
  plane.pitch += (clamp(targetPitch, -0.8, 0.8) - plane.pitch) * Math.min(1, dt * 2.8);

  const silentFactor = plane.silent ? 0.55 : 1;
  const boost = input.boost && plane.fuel > 0 ? 1.35 : 1;
  const brake = input.brake ? 0.55 : 1;
  const engineSpeed = plane.throttle * 168 * stats.thrust * silentFactor * boost * brake;
  const gravityTrade = -plane.pitch * 46;
  const drag = plane.speed * 0.16 + Math.abs(plane.bank) * 7;
  plane.speed = clamp(plane.speed + (engineSpeed - plane.speed * 0.92 + gravityTrade - drag * 0.22) * dt * 0.55, 0, 215);

  const stalled = plane.airborne && plane.speed < stats.stallSpeed;
  const lift = plane.airborne ? (plane.speed - stats.stallSpeed) / 90 : 0;
  plane.vertical = plane.pitch * plane.speed * 0.42 + lift * 14 - Math.abs(plane.bank) * 5 + (weather.lift || 0);
  if (stalled) plane.vertical -= 26;
  if (!plane.airborne && plane.speed > 62 && plane.pitch > 0.12) plane.airborne = true;

  const turn = plane.bank * 0.62 * stats.turnRate * clamp(plane.speed / 110, 0.25, 1.25);
  plane.heading += turn * dt;
  const windPush = weather.wind || 0;
  plane.x += (Math.sin(plane.heading) * plane.speed * 1.55 + windPush * 0.7) * dt;
  plane.y += (Math.cos(plane.heading) * plane.speed * 1.55 + windPush * 0.25) * dt;
  if (plane.airborne) plane.alt = Math.max(0, plane.alt + plane.vertical * dt);
  else plane.alt = 0;

  const burn = (0.22 + plane.throttle * 0.95) * stats.fuelBurn * (input.boost ? 1.8 : 1);
  if (plane.fuel > 0) plane.fuel = Math.max(0, plane.fuel - burn * dt);
  else plane.throttle = Math.max(0, plane.throttle - dt * 0.4);
  plane.propAngle += dt * (4 + plane.throttle * 46);
  plane.damageFlash = Math.max(0, plane.damageFlash - dt * 2);
  return { stalled, turn };
}

export function landingVerdict(plane, runway) {
  const along = plane.y - runway.y;
  const across = Math.abs(plane.x - runway.x);
  const aligned = Math.abs(((plane.heading % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) > Math.PI - 0.35
    || Math.abs(((plane.heading % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.35;
  const overStrip = across < runway.width && along > -runway.length / 2 && along < runway.length / 2;
  if (!overStrip) return { kind: "terrain", label: "Off-strip touchdown" };
  if (!aligned) return { kind: "rough", label: "Crosswind arrival" };
  if (plane.speed > 96) return { kind: "rough", label: "Too fast: gear protested" };
  if (plane.vertical < -17) return { kind: "rough", label: "Firm arrival" };
  return { kind: "smooth", label: "Smooth landing at Ember Field" };
}

export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function bearingTo(from, to) { return Math.atan2(to.x - from.x, to.y - from.y); }
export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
