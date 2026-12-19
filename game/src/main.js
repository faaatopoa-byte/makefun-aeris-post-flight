// AERIS POST — Ember Archipelago. A mail courier flight game: twelve sorties
// of ring courses, cargo drops, rescue circles and sentinel screens, with
// throttle, stall, wind, fuel, decoys, silent running and a hangar of perks.
import { SORTIES, sortieById } from "./missions-campaign.js";
import { PERKS, buyPerk, flightStats } from "./upgrades-perks.js";
import { buildArchipelago, groundHeightAt, insideCloud, ringCourse } from "./terrain-archipelago.js";
import { createPlane, distance, landingVerdict, stepFlight } from "./flight-model.js";
import { spawnSentinels, stepSentinel, worstLock } from "./sentinel-ai.js";
import { buildHazards, lightPalette, stepHazards, weatherAt } from "./hazards-weather.js";
import { drawBoats, drawCloud, drawHazards, drawIsland, drawLighthouse, drawRain, drawRing, drawRunway, drawSea, drawSentinel, drawSky, makeCamera, project } from "./render-chase-camera.js";
import { drawCourierPlane } from "./render-aircraft.js";
import { drawCockpit } from "./render-cockpit-instruments.js";
import { drawHud } from "./hud-minimap.js";
import { drawDebrief, drawMenu } from "./screens-menu-hangar.js";
import { createInput } from "./input-keyboard-mouse.js";
import { SkyAudio } from "./audio-synth.js";
import { loadSave, recordSortie, storeSave } from "./save-progress.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const audio = new SkyAudio();
const params = new URLSearchParams(window.location.search);

const game = {
  screen: "menu",
  save: loadSave(),
  selected: 1,
  stats: null,
  world: buildArchipelago(),
  sortie: SORTIES[0],
  plane: null,
  rings: [],
  sentinels: [],
  hazards: null,
  phase: "rings",
  objective: null,
  objectiveText: "",
  objectiveShort: "RING",
  time: 0,
  timeLeft: 0,
  score: 0,
  messages: [],
  buttons: [],
  view: "chase",
  paused: false,
  muted: false,
  decoy: null,
  hidden: false,
  lock: 0,
  stalled: false,
  weather: { wind: 0, lift: 0, shake: 0, inStorm: false, rain: false },
  camera: null,
  result: null,
  rescueTimer: 0,
  alarmTimer: 0,
};
game.stats = flightStats(game.save);
game.plane = createPlane(game.stats);

function say(text) {
  game.messages.push({ text, life: 3.2 });
  if (game.messages.length > 5) game.messages.shift();
}

function startSortie(id) {
  game.sortie = sortieById(id);
  game.selected = id;
  game.stats = flightStats(game.save);
  game.world = buildArchipelago(1907 + id * 17);
  game.plane = createPlane(game.stats);
  game.plane.fuel = game.sortie.fuel * game.stats.fuelCapacity;
  game.rings = ringCourse(game.sortie);
  game.sentinels = spawnSentinels(game.sortie, game.rings);
  game.hazards = buildHazards(game.sortie, game.rings);
  game.phase = "rings";
  game.timeLeft = game.sortie.time;
  game.score = 0;
  game.decoy = null;
  game.rescueTimer = 0;
  game.paused = false;
  game.screen = "flying";
  game.messages = [];
  say(`Sortie ${id}: ${game.sortie.name} — W for throttle, ↑ to climb`);
  updateObjective();
}

function updateObjective() {
  const nextRing = game.rings.find((ring) => !ring.taken);
  if (game.phase === "rings" && nextRing) {
    game.objective = nextRing;
    game.objectiveShort = `RING ${nextRing.index + 1}`;
    game.objectiveText = `Thread mail ring ${nextRing.index + 1} of ${game.rings.length}`;
    return;
  }
  if (game.phase === "rings") {
    game.phase = game.sortie.goal === "drop" ? "drop" : game.sortie.goal === "rescue" ? "rescue" : "land";
    if (game.phase === "land") say("Route complete — land at Ember Field, slow and low");
    if (game.phase === "drop") say("Rings done — drop the cargo on the Brineport pad [Space]");
    if (game.phase === "rescue") say("Rings done — circle the lighthouse low to answer the beacon");
  }
  if (game.phase === "drop") {
    game.objective = { x: game.world.brineport.x, y: game.world.brineport.y, alt: 60 };
    game.objectiveShort = "DROP PAD";
    game.objectiveText = "Drop cargo on the Brineport pad [Space]";
  } else if (game.phase === "rescue") {
    game.objective = { x: game.world.lighthouse.x, y: game.world.lighthouse.y, alt: 240 };
    game.objectiveShort = "BEACON";
    game.objectiveText = `Circle the lighthouse low (${Math.min(4, game.rescueTimer).toFixed(1)} / 4.0 s)`;
  } else {
    game.objective = { x: 0, y: 0, alt: 0 };
    game.objectiveShort = "EMBER FIELD";
    game.objectiveText = "Land on Ember Field runway";
  }
}

function finishSortie(success, headline, lines) {
  const flown = game.sortie.time - game.timeLeft;
  const hullShare = Math.max(0, game.plane.hull) / game.stats.maxHull;
  const grade = !success ? "LOST" : hullShare > 0.82 && game.timeLeft > 25 ? "S ★" : hullShare > 0.6 ? "A" : hullShare > 0.38 ? "B" : "C";
  if (success) {
    recordSortie(game.save, game.sortie, flown, game.score);
    audio.bell();
  }
  game.result = {
    success, headline, grade,
    lines: [
      ...lines,
      `Rings ${game.rings.filter((r) => r.taken).length}/${game.rings.length} · Score ${game.score} · Hull ${Math.max(0, Math.round(game.plane.hull))}`,
      success ? `Reward ${game.sortie.reward} credits banked in the hangar` : "The postmaster shakes his head. Fly it again.",
    ],
  };
  game.screen = "debrief";
  game.stats = flightStats(game.save);
}

function dropCargo() {
  if (!game.plane.cargo) { say("Cargo already away"); return; }
  if (game.phase !== "drop") { say("Hold the cargo until the rings are done"); return; }
  const range = distance(game.plane, game.world.brineport);
  if (range < 620 && game.plane.alt < 460) {
    game.plane.cargo = false;
    game.score += 300;
    game.phase = "land";
    say("Cargo away — parachute over Brineport. Now land home");
    audio.bell();
    updateObjective();
  } else {
    say(`Too far from the pad (${Math.round(range)} m) — get low and close`);
  }
}

function launchDecoy() {
  if (game.plane.flares <= 0) { say("No flares left — buy Decoy Flares in the hangar"); return; }
  game.plane.flares -= 1;
  game.decoy = {
    x: game.plane.x + Math.sin(game.plane.heading) * 180,
    y: game.plane.y + Math.cos(game.plane.heading) * 180,
    alt: Math.max(30, game.plane.alt - 40),
    life: 4.5,
  };
  say("Decoy flare away — sentinels chase the light");
  audio.flare();
}

function handlePressed(pressed) {
  if (!pressed) return;
  audio.start();
  if (game.screen === "menu") {
    if (pressed === "enter") startSortie(game.selected);
    if (pressed === "arrowright" || pressed === "d") game.selected = Math.min(12, game.selected + 1);
    if (pressed === "arrowleft" || pressed === "a") game.selected = Math.max(1, game.selected - 1);
    return;
  }
  if (game.screen === "debrief") {
    if (pressed === "enter" || pressed === "escape") game.screen = "menu";
    return;
  }
  if (pressed === "c") { game.view = game.view === "chase" ? "cockpit" : "chase"; say(game.view === "cockpit" ? "Cockpit view — instruments lit" : "Chase view"); }
  if (pressed === "f") launchDecoy();
  if (pressed === "h") {
    game.plane.silent = !game.plane.silent;
    say(game.plane.silent ? "Silent running: less thrust, locks break faster" : "Engine loud again");
  }
  if (pressed === "g") {
    if (game.plane.alt > 26) { game.plane.gearDown = !game.plane.gearDown; say(game.plane.gearDown ? "Gear down" : "Gear up — cleaner, faster"); }
  }
  if (pressed === "space") dropCargo();
  if (pressed === "p") game.paused = !game.paused;
  if (pressed === "m") { game.muted = !game.muted; if (audio.master) audio.master.gain.value = game.muted ? 0 : 0.5; }
  if (pressed === "escape") game.screen = "menu";
}

function handleClick(click) {
  if (!click) return;
  audio.start();
  for (const button of game.buttons) {
    if (click.x < button.x || click.x > button.x + button.w || click.y < button.y || click.y > button.y + button.h) continue;
    if (button.id === "launch" && game.sortie.id <= game.save.unlocked + 11 && game.selected <= game.save.unlocked) startSortie(game.selected);
    else if (button.id.startsWith("sortie-")) game.selected = Number(button.id.slice(7));
    else if (button.id.startsWith("perk-")) {
      const perk = PERKS.find((p) => p.id === button.id.slice(5));
      const bought = buyPerk(game.save, perk);
      if (bought.ok) { storeSave(game.save); game.stats = flightStats(game.save); }
    } else if (button.id === "hangar") game.screen = "menu";
    return;
  }
}

function updateFlight(dt) {
  const plane = game.plane;
  game.weather = weatherAt(game.sortie, game.hazards, plane, game.time);
  const flight = stepFlight(plane, input, dt, game.stats, game.weather);
  game.stalled = flight.stalled;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    finishSortie(false, "Out of daylight", ["The route window closed with mail still aboard."]);
    return;
  }
  // Rings.
  if (game.phase === "rings" && !game.rings.some((ring) => !ring.taken)) updateObjective();
  const nextRing = game.rings.find((ring) => !ring.taken);
  if (nextRing && plane.airborne) {
    const range = Math.hypot(plane.x - nextRing.x, plane.y - nextRing.y, (plane.alt - nextRing.alt) * 0.8);
    if (range < nextRing.radius + 26) {
      nextRing.taken = true;
      game.score += 150;
      say(`Ring ${nextRing.index + 1} threaded · +150`);
      audio.ring();
      updateObjective();
    }
  }
  // Rescue circle.
  if (game.phase === "rescue") {
    const range = distance(plane, game.world.lighthouse);
    if (range < 680 && plane.alt < 400 && plane.alt > 90) {
      game.rescueTimer += dt;
      if (game.rescueTimer >= 4) {
        game.phase = "land";
        game.score += 350;
        say("Beacon answered — the keeper waves you home. Land at Ember Field");
        audio.bell();
      }
    } else game.rescueTimer = Math.max(0, game.rescueTimer - dt * 0.5);
    updateObjective();
  }
  // Hide: cloud or silent running breaks sentinel sight.
  const cloud = insideCloud(game.world, plane);
  game.hidden = Boolean(cloud) || (plane.silent && plane.alt < 520);
  if (game.decoy) {
    game.decoy.life -= dt;
    game.decoy.alt = Math.max(12, game.decoy.alt - 26 * dt);
    if (game.decoy.life <= 0) game.decoy = null;
  }
  let damage = 0;
  for (const sentinel of game.sentinels) {
    const outcome = stepSentinel(sentinel, plane, dt, { hidden: game.hidden, decoy: game.decoy, time: game.time });
    damage += outcome.hit;
    if (outcome.hit > 0) say("Tracer hit — hull taking fire");
  }
  game.lock = worstLock(game.sentinels);
  if (game.lock > 0.55) {
    game.alarmTimer -= dt;
    if (game.alarmTimer <= 0) { audio.alarm(); game.alarmTimer = 0.55; }
  }
  const hazardOutcome = stepHazards(game.hazards, plane, dt, game.time);
  damage += hazardOutcome.damage;
  hazardOutcome.events.forEach(say);
  if (damage > 0) {
    plane.hull -= damage;
    plane.damageFlash = 1;
    audio.thud();
    if (plane.hull <= 0) {
      finishSortie(false, "Shot down over the archipelago", ["The sentinels finally read your route. Decoys and cloud are your friends."]);
      return;
    }
  }
  // Ground contact: landing, rough arrival or terrain.
  const ground = groundHeightAt(game.world, plane.x, plane.y);
  if (plane.airborne && plane.alt <= ground + 3 && plane.vertical < 6) {
    const verdict = landingVerdict(plane, game.world.runway);
    if (verdict.kind === "terrain" && ground > 8) {
      finishSortie(false, "Into the hillside", ["Terrain does not negotiate. Climb earlier over the islands."]);
      return;
    }
    if (!plane.gearDown) {
      plane.hull -= 34;
      say("Belly landing — gear was up");
    }
    plane.airborne = false;
    plane.alt = ground;
    if (game.phase === "land" && verdict.kind !== "terrain") {
      game.score += verdict.kind === "smooth" ? 400 : 180;
      finishSortie(true, verdict.label, [
        verdict.kind === "smooth" ? "Wheels kiss the strip and the mail is home." : "A firm arrival, but the mail is home.",
        `Fuel remaining ${Math.round(plane.fuel)}% · Flares left ${plane.flares}`,
      ]);
      return;
    }
    if (verdict.kind !== "terrain") {
      say(`${verdict.label} — route not finished, take off again`);
      plane.speed = Math.min(plane.speed, 40);
    } else {
      plane.hull -= 22;
      say("Rough field touchdown — hull dented, climb out");
      plane.alt = ground + 30;
      plane.airborne = true;
      plane.vertical = 12;
    }
  }
  if (plane.fuel <= 0 && !plane.airborne && plane.speed < 4 && game.phase !== "land") {
    finishSortie(false, "Tanks dry", ["Fuel is a decision, and the decision was made for you."]);
  }
  game.messages.forEach((message) => { message.life -= dt; });
  game.messages = game.messages.filter((message) => message.life > 0);
  audio.update(plane, true);
}

function renderFlight() {
  const palette = lightPalette(game.sortie.light);
  const camera = makeCamera(game.plane, 1280, 720, game.weather.shake, game.time);
  game.camera = camera;
  drawSky(ctx, camera, palette, game.sortie.light, game.time);
  drawSea(ctx, camera, palette, game.time);
  const islands = [...game.world.islands].sort((a, b) => distance(game.plane, b) - distance(game.plane, a));
  for (const isle of islands) drawIsland(ctx, camera, isle, palette, game.sortie.light);
  drawBoats(ctx, camera, game.world.boats, game.time);
  drawRunway(ctx, camera, game.world.runway, palette, game.sortie.light, game.time);
  drawLighthouse(ctx, camera, game.world.lighthouse, game.sortie.light, game.time);
  drawDropPad(ctx, camera);
  drawHazards(ctx, camera, game.hazards, game.sortie.light, game.time);
  const farClouds = game.world.clouds.filter((cloud) => distance(game.plane, cloud) > 700);
  for (const cloud of farClouds) drawCloud(ctx, camera, cloud, game.sortie.light);
  game.rings.forEach((ring, i) => { if (!ring.taken) drawRing(ctx, camera, ring, game.phase === "rings" && ring === game.rings.find((r) => !r.taken), game.time); });
  for (const sentinel of game.sentinels) drawSentinel(ctx, camera, sentinel, game.time);
  if (game.decoy) drawDecoy(ctx, camera);
  if (game.view === "chase") {
    const shadow = project(camera, game.plane.x, game.plane.y + 60, 0);
    if (shadow && game.plane.alt > 12) {
      ctx.fillStyle = "rgba(8,30,44,.32)";
      ctx.beginPath();
      ctx.ellipse(shadow.x, Math.min(706, shadow.y), 150, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCourierPlane(ctx, game.plane, game.stats, game.time, "chase");
  }
  const nearClouds = game.world.clouds.filter((cloud) => distance(game.plane, cloud) <= 700);
  for (const cloud of nearClouds) drawCloud(ctx, camera, cloud, game.sortie.light);
  if (game.hidden && insideCloud(game.world, game.plane)) {
    ctx.fillStyle = "rgba(240,248,252,.34)";
    ctx.fillRect(0, 0, 1280, 720);
  }
  drawRain(ctx, camera, game.time, game.weather.rain ? 1 : 0);
  if (game.view === "cockpit") drawCockpit(ctx, game.plane, game.stats, game.time);
  drawHud(ctx, game);
}

function drawDropPad(ctx2, camera) {
  if (game.phase !== "drop") return;
  const pad = project(camera, game.world.brineport.x, game.world.brineport.y, 58);
  if (!pad || pad.forward > 7000) return;
  const r = Math.max(6, pad.scale * 150);
  ctx2.save();
  ctx2.strokeStyle = "#ffd23f"; ctx2.lineWidth = Math.max(2, r * 0.06);
  ctx2.shadowColor = "#ffb703"; ctx2.shadowBlur = 16;
  ctx2.beginPath(); ctx2.ellipse(pad.x, pad.y, r, r * 0.34, 0, 0, Math.PI * 2); ctx2.stroke();
  ctx2.fillStyle = "#fff3d6"; ctx2.font = "800 13px Trebuchet MS, sans-serif"; ctx2.textAlign = "center";
  ctx2.fillText("BRINEPORT DROP PAD", pad.x, pad.y - r * 0.45);
  ctx2.restore();
}

function drawDecoy(ctx2, camera) {
  const point = project(camera, game.decoy.x, game.decoy.y, game.decoy.alt);
  if (!point) return;
  ctx2.save();
  ctx2.fillStyle = "#ffd23f";
  ctx2.shadowColor = "#ffb703"; ctx2.shadowBlur = 34;
  ctx2.beginPath(); ctx2.arc(point.x, point.y, Math.max(4, point.scale * 22), 0, Math.PI * 2); ctx2.fill();
  ctx2.restore();
  ctx2.fillStyle = "#fff3d6"; ctx2.font = "800 12px Trebuchet MS, sans-serif"; ctx2.textAlign = "center";
  ctx2.fillText("DECOY", point.x, point.y - 22);
}

// Deterministic screenshot scenes: real game states, posed by query string the
// same way the kit starter poses its shots, so screenshots are honest renders.
function poseShot(name) {
  if (name === "hangar") {
    game.save = { credits: 1240, cleared: [1, 2, 3, 4], unlocked: 5, perks: { engine: 2, armour: 1, decoy: 2, quiet: 1, tank: 1, wings: 2 }, bestTimes: {}, sortiesFlown: 5, deliveries: 4 };
    game.stats = flightStats(game.save);
    game.selected = 5;
    game.screen = "menu";
    return;
  }
  if (name === "storm") {
    startSortie(5);
    posePlane({ x: -240, y: 900, alt: 390, heading: 0.22, speed: 132, throttle: 0.86 });
    game.rings[0].taken = true; game.rings[1].taken = true; game.rings[2].taken = true;
    game.view = "cockpit";
    const stormRing = game.rings[3]; stormRing.x = game.plane.x + 60; stormRing.y = game.plane.y + 980; stormRing.alt = 400;
    game.sentinels.forEach((s, i) => { s.x = game.plane.x + 520 - i * 980; s.y = game.plane.y + 1500; s.alt = 450; s.state = i ? "TRACK" : "LOCK"; s.lock = i ? 0.3 : 0.78; });
    game.messages = [];
    game.lock = 0.78;
    launchDecoy();
    say("Storm cell ahead — decoy away, hold the throttle");
    updateObjective();
    return;
  }
  if (name === "landing") {
    startSortie(7);
    game.rings.forEach((ring) => { ring.taken = true; });
    game.phase = "land";
    game.plane.cargo = false;
    posePlane({ x: 6, y: -640, alt: 64, heading: 0.02, speed: 76, throttle: 0.3, pitch: -0.16 });
    game.sentinels.forEach((s, i) => { s.x = game.plane.x + (i ? 1500 : -1500); s.y = game.plane.y + 1900; s.alt = 420; });
    game.messages = [];
    game.score = 1450;
    say("Final approach — Ember Field lit, gear down, PAPI two white two red");
    updateObjective();
    return;
  }
  // Cover: golden-hour chase view, ring ahead, runway and sentinels in frame.
  startSortie(4);
  posePlane({ x: -120, y: -980, alt: 330, heading: 0.1, speed: 128, throttle: 0.82, bank: -0.18 });
  game.rings[0].taken = true; game.rings[1].taken = true;
  const next = game.rings[2];
  next.x = game.plane.x + 70; next.y = game.plane.y + 780; next.alt = 348;
  game.messages = [];
  game.sentinels.forEach((s, i) => {
    s.x = game.plane.x + (i - 1) * 560;
    s.y = game.plane.y + 1250 + i * 320;
    s.alt = 390 + i * 40;
    s.state = i === 1 ? "LOCK" : "TRACK";
    s.lock = i === 1 ? 0.46 : 0.18;
  });
  game.lock = 0.46;
  game.score = 640;
  say("Ring 3 ahead — sentinel locking, flare ready [F]");
  updateObjective();
}

function posePlane(values) {
  Object.assign(game.plane, values);
  game.plane.airborne = true;
  game.plane.gearDown = true;
  game.plane.fuel = Math.max(game.plane.fuel, 68);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  handlePressed(input.takePressed());
  handleClick(input.takeClick());
  if (game.screen === "flying" && !game.paused) updateFlight(dt);
  if (game.screen === "menu") drawMenu(ctx, game);
  else if (game.screen === "debrief") drawDebrief(ctx, game);
  else renderFlight();
  requestAnimationFrame(frame);
}

const shot = params.get("shot");
if (shot) poseShot(shot);
requestAnimationFrame(frame);

// Playtest hooks: automated checks drive the real update loop and read state.
window.__aeris = {
  game,
  startSortie,
  poseShot,
  step(seconds) {
    const steps = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < steps; i++) {
      game.time += 1 / 60;
      if (game.screen === "flying" && !game.paused) updateFlight(1 / 60);
    }
    if (game.screen === "flying") renderFlight();
    else if (game.screen === "menu") drawMenu(ctx, game);
    else drawDebrief(ctx, game);
    return this.state();
  },
  state() {
    return {
      screen: game.screen,
      sortie: game.sortie.id,
      phase: game.phase,
      x: Math.round(game.plane.x), y: Math.round(game.plane.y),
      alt: Math.round(game.plane.alt), speed: Math.round(game.plane.speed),
      fuel: Math.round(game.plane.fuel), hull: Math.round(game.plane.hull),
      rings: game.rings.filter((r) => r.taken).length,
      ringsTotal: game.rings.length,
      sentinels: game.sentinels.map((s) => s.state),
      objective: game.objectiveText,
      score: game.score,
    };
  },
};
