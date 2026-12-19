// Storm sentinels: brass weather-drones with a readable state machine.
// PATROL circles a reef, TRACK turns toward you, LOCK charges a warning,
// FIRE sends a tracer burst, and DECOYED / BLIND show the counterplay working.
import { angleDifference, bearingTo, clamp, distance } from "./flight-model.js";

export const SentinelState = { PATROL: "PATROL", TRACK: "TRACK", LOCK: "LOCK", FIRE: "FIRE", DECOYED: "DECOYED", BLIND: "BLIND" };

export function spawnSentinels(sortie, rings) {
  const sentinels = [];
  for (let i = 0; i < sortie.sentinels; i++) {
    const anchor = rings[Math.min(rings.length - 1, 1 + i * 2)] || { x: 800, y: 1200, alt: 320 };
    sentinels.push({
      x: anchor.x + (i % 2 ? 420 : -420), y: anchor.y + 260, alt: anchor.alt + 60,
      heading: i * 1.7, speed: 74 + i * 6, state: SentinelState.PATROL,
      lock: 0, cooldown: 0, home: { x: anchor.x, y: anchor.y, alt: anchor.alt + 60 },
      phase: i * 2.1, tracers: [],
    });
  }
  return sentinels;
}

export function stepSentinel(sentinel, plane, dt, context) {
  const range = distance(sentinel, plane);
  const seen = range < 1500 && !context.hidden && plane.airborne;
  sentinel.cooldown = Math.max(0, sentinel.cooldown - dt);
  if (context.decoy && range < 1700) sentinel.state = SentinelState.DECOYED;
  else if (context.hidden && sentinel.state !== SentinelState.PATROL) sentinel.state = SentinelState.BLIND;
  else if (!seen) sentinel.state = SentinelState.PATROL;
  else if (sentinel.lock > 0.82 && sentinel.cooldown <= 0) sentinel.state = SentinelState.FIRE;
  else if (range < 980) sentinel.state = SentinelState.LOCK;
  else sentinel.state = SentinelState.TRACK;

  let target = sentinel.home;
  if (sentinel.state === SentinelState.DECOYED && context.decoy) target = context.decoy;
  else if (seen || sentinel.state === SentinelState.BLIND) target = plane;
  else target = { x: sentinel.home.x + Math.sin(context.time * 0.24 + sentinel.phase) * 520, y: sentinel.home.y + Math.cos(context.time * 0.24 + sentinel.phase) * 520, alt: sentinel.home.alt };

  const wanted = bearingTo(sentinel, target);
  sentinel.heading += clamp(angleDifference(wanted, sentinel.heading), -dt * 0.9, dt * 0.9);
  const chaseSpeed = sentinel.state === SentinelState.TRACK || sentinel.state === SentinelState.LOCK ? 118 : 78;
  sentinel.speed += (chaseSpeed - sentinel.speed) * dt;
  sentinel.x += Math.sin(sentinel.heading) * sentinel.speed * 1.45 * dt;
  sentinel.y += Math.cos(sentinel.heading) * sentinel.speed * 1.45 * dt;
  sentinel.alt += clamp((target.alt || plane.alt) - sentinel.alt, -42 * dt, 42 * dt);

  if (sentinel.state === SentinelState.LOCK) sentinel.lock = clamp(sentinel.lock + dt * 0.42, 0, 1);
  else sentinel.lock = clamp(sentinel.lock - dt * (context.hidden ? 0.9 : 0.35), 0, 1);

  let hit = 0;
  if (sentinel.state === SentinelState.FIRE) {
    sentinel.cooldown = 2.4;
    sentinel.lock = 0.25;
    const accuracy = clamp(1 - range / 1300, 0.08, 0.72) * (plane.silent ? 0.55 : 1);
    hit = Math.random() < accuracy ? 7 + Math.random() * 8 : 0;
    sentinel.tracers.push({ x: sentinel.x, y: sentinel.y, alt: sentinel.alt, tx: plane.x, ty: plane.y, talt: plane.alt, life: 0.55, hit: hit > 0 });
  }
  sentinel.tracers = sentinel.tracers.filter((t) => (t.life -= dt) > 0);
  return { range, hit, locking: sentinel.state === SentinelState.LOCK };
}

export function worstLock(sentinels) {
  return sentinels.reduce((worst, s) => Math.max(worst, s.lock), 0);
}
