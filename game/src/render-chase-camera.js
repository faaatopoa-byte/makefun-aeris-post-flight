// Chase-camera renderer. The world is projected from the plane's heading:
// islands, runway, rings, sentinels and weather all sit where the flight
// model put them, so the screenshot and the game agree with each other.
import { headingVector, rightVector } from "./flight-model.js";
import { seededRandom } from "./terrain-archipelago.js";

export function makeCamera(plane, width, height, shake = 0, time = 0) {
  const horizon = height * (0.46 - plane.pitch * 0.13 + plane.bank * 0.012);
  const jitterX = shake ? Math.sin(time * 39) * shake * 7 : 0;
  const jitterY = shake ? Math.cos(time * 47) * shake * 5 : 0;
  return { plane, width, height, horizon: horizon + jitterY, focal: height * 1.18, jitterX };
}

export function project(camera, x, y, alt = 0) {
  const plane = camera.plane;
  const forwardVec = headingVector(plane.heading);
  const rightVec = rightVector(plane.heading);
  const relX = x - plane.x, relY = y - plane.y;
  const forward = relX * forwardVec.x + relY * forwardVec.y;
  const right = relX * rightVec.x + relY * rightVec.y;
  if (forward < 24) return null;
  const scale = camera.focal / forward;
  return {
    x: camera.width / 2 + right * scale + camera.jitterX,
    y: camera.horizon + (plane.alt - alt) * scale,
    scale, forward, right,
  };
}

export function drawSky(ctx, camera, palette, light, time) {
  const { width, height, horizon } = camera;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 90);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.62, palette.skyMid);
  sky.addColorStop(1, palette.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon + 92);
  // Sun or moon, placed by heading so turning sweeps it across the sky.
  const sunAngle = ((camera.plane.heading + 0.7) % (Math.PI * 2)) - Math.PI;
  const sunX = width / 2 - sunAngle * width * 0.42;
  const sunY = horizon - height * (light === "night" ? 0.34 : 0.27);
  if (sunX > -160 && sunX < width + 160) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
    glow.addColorStop(0, palette.sun);
    glow.addColorStop(0.18, light === "night" ? "rgba(220,232,255,.55)" : "rgba(255,226,150,.75)");
    glow.addColorStop(1, "rgba(255,226,150,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = palette.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, light === "night" ? 25 : 34, 0, Math.PI * 2); ctx.fill();
    if (light === "night") {
      ctx.fillStyle = palette.skyTop;
      ctx.beginPath(); ctx.arc(sunX + 13, sunY - 7, 22, 0, Math.PI * 2); ctx.fill();
      const rand = seededRandom(7);
      ctx.fillStyle = "rgba(255,255,255,.9)";
      for (let i = 0; i < 130; i++) ctx.fillRect(rand() * width, rand() * horizon * 0.92, rand() > 0.85 ? 2.4 : 1.3, 1.3);
    }
  }
  drawFarRidge(ctx, camera, palette, time);
}

function drawFarRidge(ctx, camera, palette, time) {
  const { width, horizon } = camera;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = palette.landDark;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 4);
  for (let x = 0; x <= width; x += 32) {
    const phase = x * 0.006 + camera.plane.heading * 2.4;
    const peak = 34 + Math.abs(Math.sin(phase)) * 86 + Math.sin(phase * 2.7) * 18;
    ctx.lineTo(x, horizon - peak);
  }
  ctx.lineTo(width, horizon + 4);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawSea(ctx, camera, palette, time) {
  const { width, height, horizon } = camera;
  const sea = ctx.createLinearGradient(0, horizon, 0, height);
  sea.addColorStop(0, palette.sea);
  sea.addColorStop(1, palette.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, width, height - horizon);
  // Moving sparkle lanes give speed over water.
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,.28)";
  ctx.lineWidth = 1.4;
  const speedPhase = (camera.plane.y * 0.02 + time * 2) % 1;
  for (let row = 0; row < 17; row++) {
    const t = (row + speedPhase) / 17;
    const y = horizon + Math.pow(t, 1.7) * (height - horizon);
    const spread = 30 + t * 260;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 197 + row * 83 + Math.sin(camera.plane.heading) * 120) % (width + 160)) - 80;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + spread * 0.24, y); ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawIsland(ctx, camera, isle, palette, light) {
  const base = project(camera, isle.x, isle.y, 0);
  if (!base || base.forward > 9000) return;
  const rx = isle.radius * base.scale;
  if (rx < 3 || base.x + rx < -80 || base.x - rx > camera.width + 80) return;
  const peak = project(camera, isle.x, isle.y, isle.height);
  const ry = Math.max(3, (base.y - peak.y) + rx * 0.16);
  const rand = seededRandom(isle.seed);
  // Sand rim, green dome, darker ridge: three readable layers per island.
  blob(ctx, base.x, base.y, rx * 1.06, ry * 0.62, palette.sand);
  blob(ctx, base.x, base.y - ry * 0.18, rx, ry * 0.78, palette.land);
  blob(ctx, base.x - rx * 0.12, base.y - ry * 0.42, rx * 0.62, ry * 0.62, palette.landDark);
  if (rx > 26) {
    ctx.fillStyle = light === "night" ? "#1d4638" : "#2c6b3e";
    for (let i = 0; i < Math.min(isle.trees, 26); i++) {
      const tx = base.x + (rand() - 0.5) * rx * 1.5;
      const ty = base.y - rand() * ry * 0.72;
      const size = Math.min(15, Math.max(2, rx * 0.035));
      ctx.beginPath();
      ctx.moveTo(tx, ty - size * 2.2); ctx.lineTo(tx - size, ty); ctx.lineTo(tx + size, ty);
      ctx.closePath(); ctx.fill();
    }
  }
  if (isle.town && rx > 44) drawTown(ctx, base, rx, ry, light, isle.seed);
}

function blob(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTown(ctx, base, rx, ry, light, seed) {
  const rand = seededRandom(seed + 5);
  for (let i = 0; i < 16; i++) {
    const hx = base.x + (rand() - 0.5) * rx * 1.25;
    const hy = base.y - rand() * ry * 0.5;
    const w = Math.min(30, Math.max(4, rx * 0.07)), h = w * (0.7 + rand() * 0.7);
    ctx.fillStyle = light === "night" ? "#3a4666" : "#f3e3c2";
    ctx.fillRect(hx - w / 2, hy - h, w, h);
    ctx.fillStyle = light === "night" ? "#232c47" : "#b85c43";
    ctx.beginPath();
    ctx.moveTo(hx - w * 0.62, hy - h); ctx.lineTo(hx, hy - h - w * 0.45); ctx.lineTo(hx + w * 0.62, hy - h);
    ctx.closePath(); ctx.fill();
    if (light === "night" || light === "dusk") {
      ctx.fillStyle = "#ffd977";
      ctx.fillRect(hx - w * 0.22, hy - h * 0.62, Math.max(2, w * 0.18), Math.max(2, w * 0.18));
      ctx.fillRect(hx + w * 0.08, hy - h * 0.34, Math.max(2, w * 0.18), Math.max(2, w * 0.18));
    }
  }
}

export function drawRunway(ctx, camera, runway, palette, light, time) {
  const corners = [
    project(camera, runway.x - runway.width, runway.y - runway.length / 2, 2),
    project(camera, runway.x + runway.width, runway.y - runway.length / 2, 2),
    project(camera, runway.x + runway.width, runway.y + runway.length / 2, 2),
    project(camera, runway.x - runway.width, runway.y + runway.length / 2, 2),
  ];
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = "#33414d";
  polygon(ctx, corners); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2;
  polygon(ctx, corners); ctx.stroke();
  // Centreline dashes and threshold bars, projected so they converge.
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) {
    const y = runway.y - runway.length / 2 + 36 + i * 66;
    const a = project(camera, runway.x - 3, y, 3);
    const b = project(camera, runway.x + 3, y + 34, 3);
    if (a && b) ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(2, Math.abs(b.x - a.x)), Math.max(2, Math.abs(b.y - a.y)));
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const y = runway.y - runway.length / 2 + i * 100;
      const lamp = project(camera, runway.x + side * (runway.width + 9), y, 5);
      if (!lamp) continue;
      const pulse = 0.65 + Math.sin(time * 4 - i) * 0.35;
      ctx.fillStyle = light === "day" ? "#ffe9a8" : `rgba(255,214,110,${pulse})`;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y, Math.max(2, lamp.scale * 4), 0, Math.PI * 2); ctx.fill();
    }
  }
  const label = project(camera, runway.x, runway.y + runway.length / 2 + 60, 26);
  if (label && label.forward < 4200) {
    ctx.fillStyle = "rgba(255,244,214,.92)";
    ctx.font = `700 ${Math.max(11, Math.min(22, label.scale * 26))}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("EMBER FIELD  •  RWY 36", label.x, label.y);
  }
}

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

export function drawLighthouse(ctx, camera, lighthouse, light, time) {
  const base = project(camera, lighthouse.x, lighthouse.y, 70);
  const top = project(camera, lighthouse.x, lighthouse.y, 70 + lighthouse.height);
  if (!base || !top || base.forward > 8000) return;
  const w = Math.max(3, base.scale * 26);
  ctx.fillStyle = "#f4ead2";
  ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
  ctx.fillStyle = "#c24b3f";
  for (let i = 0; i < 3; i++) ctx.fillRect(base.x - w / 2, top.y + (base.y - top.y) * (0.18 + i * 0.3), w, (base.y - top.y) * 0.14);
  ctx.fillStyle = "#ffd977";
  ctx.beginPath(); ctx.arc(top.x, top.y - w * 0.3, Math.max(3, w * 0.42), 0, Math.PI * 2); ctx.fill();
  if (light === "night" || light === "dusk" || light === "storm") {
    const sweep = Math.sin(time * 0.55) * 0.8;
    const beam = ctx.createLinearGradient(top.x, top.y, top.x + Math.sin(sweep) * 520, top.y + 90);
    beam.addColorStop(0, "rgba(255,226,150,.5)");
    beam.addColorStop(1, "rgba(255,226,150,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - w * 0.3);
    ctx.lineTo(top.x + Math.sin(sweep) * 560, top.y + 40);
    ctx.lineTo(top.x + Math.sin(sweep) * 560, top.y + 170);
    ctx.closePath(); ctx.fill();
  }
}

export function drawRing(ctx, camera, ring, active, time) {
  const centre = project(camera, ring.x, ring.y, ring.alt);
  if (!centre || centre.forward > 7000) return;
  const radius = ring.radius * centre.scale;
  if (radius < 2) return;
  const pulse = active ? 1 + Math.sin(time * 4.4) * 0.05 : 1;
  ctx.save();
  ctx.translate(centre.x, centre.y);
  ctx.scale(1, 0.92);
  ctx.lineWidth = Math.max(2, radius * 0.1);
  ctx.strokeStyle = ring.taken ? "rgba(140,220,170,.35)" : active ? "#ffd23f" : "rgba(255,180,84,.72)";
  ctx.shadowColor = active ? "#ffb703" : "transparent";
  ctx.shadowBlur = active ? 24 : 0;
  ctx.beginPath(); ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1, radius * 0.035);
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.beginPath(); ctx.arc(0, 0, radius * 0.86 * pulse, 0, Math.PI * 2); ctx.stroke();
  // Mail pennants on the ring so it reads as a post gate, not a hoop.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * (active ? 0.7 : 0.15);
    const px = Math.cos(a) * radius * pulse, py = Math.sin(a) * radius * pulse;
    ctx.fillStyle = i % 2 ? "#e4572e" : "#fff3d6";
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(px + radius * 0.16, py + radius * 0.06); ctx.lineTo(px, py + radius * 0.13);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (active && radius > 90) {
    ctx.fillStyle = "#fff3d6";
    ctx.font = "700 13px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`MAIL RING ${ring.index + 1}`, centre.x, centre.y + radius + 22);
  }
}

export function drawCloud(ctx, camera, cloud, light) {
  const centre = project(camera, cloud.x, cloud.y, cloud.alt);
  if (!centre || centre.forward > 8000 || centre.forward < 90) return;
  const rx = Math.min(330, cloud.radius * centre.scale);
  if (rx < 8) return;
  const rand = seededRandom(Math.floor(cloud.seed * 1000));
  ctx.save();
  ctx.globalAlpha = light === "storm" ? 0.72 : 0.5;
  ctx.fillStyle = light === "night" ? "#2a3c5e" : light === "storm" ? "#5d7182" : "#ffffff";
  for (let i = 0; i < 7; i++) {
    const ox = (rand() - 0.5) * rx * 1.35;
    const oy = (rand() - 0.5) * rx * 0.3;
    ctx.beginPath();
    ctx.ellipse(centre.x + ox, centre.y + oy, rx * (0.34 + rand() * 0.3), rx * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSentinel(ctx, camera, sentinel, time) {
  const centre = project(camera, sentinel.x, sentinel.y, sentinel.alt);
  if (!centre || centre.forward > 7000) return;
  const size = Math.max(5, centre.scale * 46);
  ctx.save();
  ctx.translate(centre.x, centre.y + Math.sin(time * 3 + sentinel.phase) * size * 0.08);
  // Rotor arms and spinning discs.
  ctx.strokeStyle = "#2c3542"; ctx.lineWidth = Math.max(1.5, size * 0.09);
  for (const [dx, dy] of [[-1, -0.35], [1, -0.35], [-1, 0.4], [1, 0.4]]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * size, dy * size); ctx.stroke();
    ctx.fillStyle = "rgba(220,232,240,.5)";
    ctx.beginPath(); ctx.ellipse(dx * size, dy * size - size * 0.08, size * 0.42, size * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  }
  const body = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.6);
  body.addColorStop(0, "#8a5a33"); body.addColorStop(0.5, "#c98a45"); body.addColorStop(1, "#5e3c22");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.58, size * 0.44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#33241a"; ctx.lineWidth = Math.max(1, size * 0.05); ctx.stroke();
  const eyeColour = sentinel.state === "LOCK" || sentinel.state === "FIRE" ? "#ff3b30" : sentinel.state === "DECOYED" ? "#ffd23f" : sentinel.state === "BLIND" ? "#8ecae6" : "#ffb703";
  ctx.fillStyle = eyeColour;
  ctx.shadowColor = eyeColour; ctx.shadowBlur = size * 0.5;
  ctx.beginPath(); ctx.arc(0, -size * 0.05, size * 0.19, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (size > 13) {
    ctx.fillStyle = "rgba(10,24,36,.78)";
    const label = `SENTINEL · ${sentinel.state}`;
    ctx.font = "700 11px Trebuchet MS, sans-serif";
    const w = ctx.measureText(label).width + 14;
    ctx.fillRect(centre.x - w / 2, centre.y - size - 26, w, 17);
    ctx.fillStyle = sentinel.state === "LOCK" ? "#ffb3ab" : "#ffe9b8";
    ctx.textAlign = "center";
    ctx.fillText(label, centre.x, centre.y - size - 14);
    if (sentinel.lock > 0.03) {
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.fillRect(centre.x - w / 2, centre.y - size - 8, w, 4);
      ctx.fillStyle = "#ff3b30";
      ctx.fillRect(centre.x - w / 2, centre.y - size - 8, w * sentinel.lock, 4);
    }
  }
  for (const tracer of sentinel.tracers) {
    const from = project(camera, tracer.x, tracer.y, tracer.alt);
    const to = project(camera, tracer.tx, tracer.ty, tracer.talt);
    if (from && to) {
      ctx.strokeStyle = tracer.hit ? "rgba(255,80,60,.95)" : "rgba(255,190,90,.75)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    }
  }
}

export function drawHazards(ctx, camera, hazards, light, time) {
  for (const cell of hazards.stormCells) {
    const centre = project(camera, cell.x, cell.y, 620);
    if (!centre || centre.forward > 8000) continue;
    const rx = cell.radius * centre.scale;
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = "#46586a";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(centre.x + Math.sin(cell.phase + i * 1.7) * rx * 0.45, centre.y + Math.cos(i * 2.3) * rx * 0.1, rx * 0.48, rx * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = "#d7e6ee"; ctx.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      const x = centre.x + Math.sin(i * 12.9 + cell.phase) * rx * 0.8;
      const y = centre.y + 20 + ((i * 47 + time * 260) % Math.max(30, rx * 0.9));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22); ctx.stroke();
    }
    if (Math.sin(time * 2.2 + cell.phase) > 0.93) {
      ctx.globalAlpha = 0.95; ctx.strokeStyle = "#fff6bf"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(centre.x, centre.y + 24); ctx.lineTo(centre.x - 18, centre.y + rx * 0.55); ctx.lineTo(centre.x + 8, centre.y + rx * 0.55); ctx.lineTo(centre.x - 12, centre.y + rx * 1.05);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const balloon of hazards.balloons) {
    if (balloon.burst) continue;
    const centre = project(camera, balloon.x, balloon.y, balloon.alt);
    if (!centre || centre.forward > 6000) continue;
    const r = Math.max(4, centre.scale * 34);
    ctx.fillStyle = "#c93b3b";
    ctx.beginPath(); ctx.arc(centre.x, centre.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(centre.x - r, centre.y - r * 0.18, r * 2, r * 0.36);
    ctx.strokeStyle = "rgba(20,30,40,.7)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(centre.x, centre.y + r); ctx.lineTo(centre.x, centre.y + r * 2.5); ctx.stroke();
    if (r > 12) {
      ctx.fillStyle = "#fff";
      ctx.font = "800 11px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("!", centre.x, centre.y + 4);
    }
  }
  for (const flock of hazards.flocks) {
    const centre = project(camera, flock.x, flock.y, flock.alt);
    if (!centre || centre.forward > 6000) continue;
    ctx.strokeStyle = "rgba(24,38,48,.85)"; ctx.lineWidth = Math.max(1.2, centre.scale * 3);
    for (let i = 0; i < flock.count; i++) {
      const bx = centre.x + (i % 3 - 1) * centre.scale * 52 + Math.sin(time * 2 + i) * 4;
      const by = centre.y + Math.floor(i / 3) * centre.scale * 30;
      const wing = Math.sin(time * 11 + i * 1.3) * centre.scale * 16;
      ctx.beginPath();
      ctx.moveTo(bx - centre.scale * 18, by - wing);
      ctx.quadraticCurveTo(bx, by + centre.scale * 7, bx + centre.scale * 18, by - wing);
      ctx.stroke();
    }
  }
  for (const lamp of hazards.searchlights) {
    const base = project(camera, lamp.x, lamp.y, 30);
    if (!base || base.forward > 7000) continue;
    const sweep = Math.sin(time * 0.45 + lamp.phase) * 0.75;
    const beam = ctx.createLinearGradient(base.x, base.y, base.x + Math.sin(sweep) * 420, base.y - 430);
    beam.addColorStop(0, "rgba(255,240,190,.42)");
    beam.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x + Math.sin(sweep) * 420 - 54, base.y - 430);
    ctx.lineTo(base.x + Math.sin(sweep) * 420 + 54, base.y - 430);
    ctx.closePath(); ctx.fill();
  }
}

export function drawBoats(ctx, camera, boats, time) {
  for (const boat of boats) {
    const centre = project(camera, boat.x, boat.y, 4);
    if (!centre || centre.forward > 7000 || centre.scale < 0.02) continue;
    const w = Math.max(4, centre.scale * 74);
    ctx.fillStyle = "#7a4a2d";
    ctx.beginPath();
    ctx.moveTo(centre.x - w / 2, centre.y); ctx.lineTo(centre.x + w / 2, centre.y); ctx.lineTo(centre.x + w * 0.34, centre.y + w * 0.18); ctx.lineTo(centre.x - w * 0.34, centre.y + w * 0.18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff6e0";
    ctx.beginPath();
    ctx.moveTo(centre.x, centre.y - w * 0.72); ctx.lineTo(centre.x, centre.y); ctx.lineTo(centre.x + w * 0.36, centre.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(centre.x - w * 0.7, centre.y + w * 0.24); ctx.lineTo(centre.x + w * 0.7, centre.y + w * 0.24); ctx.stroke();
  }
}

export function drawRain(ctx, camera, time, strength) {
  if (!strength) return;
  ctx.save();
  ctx.strokeStyle = "rgba(220,238,248,.4)";
  ctx.lineWidth = 1.3;
  const rand = seededRandom(Math.floor(time * 24));
  for (let i = 0; i < 90 * strength; i++) {
    const x = rand() * camera.width, y = rand() * camera.height;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26); ctx.stroke();
  }
  ctx.restore();
}
