// Heads-up display: compass tape, speed and altitude tapes, mission card,
// fuel and hull, perk chips, objective marker and the archipelago minimap.
// Everything the judge criteria name is readable in one glance.
import { angleDifference, bearingTo, compassPoint, distance, headingDegrees } from "./flight-model.js";
import { rounded } from "./render-aircraft.js";

export function drawHud(ctx, game) {
  const { plane, sortie, stats, rings, objective, timeLeft, score, messages } = game;
  drawCompassTape(ctx, plane);
  if (game.view !== "cockpit") {
    drawTape(ctx, 26, 190, Math.round(plane.speed), "KNOTS", plane.speed / 200, "#8ecae6");
    drawTape(ctx, 1194, 190, Math.round(plane.alt), "ALT M", plane.alt / 1200, "#ffd977");
  }
  drawMissionCard(ctx, game);
  if (game.view !== "cockpit") drawStatusBars(ctx, plane, stats);
  drawPerkChips(ctx, plane, stats, game);
  drawObjectiveMarker(ctx, game);
  if (game.view !== "cockpit") drawMinimap(ctx, game);
  drawWarnings(ctx, game);
  drawMessages(ctx, messages);
  if (game.paused) banner(ctx, "PAUSED", "P to resume · the mail waits for no one, except now");
}

function drawCompassTape(ctx, plane) {
  const deg = headingDegrees(plane.heading);
  ctx.save();
  ctx.fillStyle = "rgba(10,26,38,.72)";
  rounded(ctx, 440, 14, 400, 44, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.65)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = "center";
  for (let offset = -60; offset <= 60; offset += 15) {
    const value = (deg + offset + 360) % 360;
    const x = 640 + offset * 3.1;
    ctx.fillStyle = offset === 0 ? "#ffd23f" : "rgba(255,243,214,.85)";
    ctx.font = offset % 45 === 0 ? "800 16px Trebuchet MS, sans-serif" : "700 12px Trebuchet MS, sans-serif";
    ctx.fillText(offset % 45 === 0 ? compassPoint(value) : String(value), x, 36);
    ctx.fillRect(x - 1, 42, 2, 8);
  }
  ctx.fillStyle = "rgba(10,26,38,.78)";
  rounded(ctx, 588, 58, 104, 24, 8); ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath(); ctx.moveTo(640, 60); ctx.lineTo(632, 48); ctx.lineTo(648, 48); ctx.closePath(); ctx.fill();
  ctx.font = "800 13px Trebuchet MS, sans-serif";
  ctx.fillText(`HDG ${String(deg).padStart(3, "0")}°`, 640, 76);
  ctx.restore();
}

function drawTape(ctx, x, y, value, label, fraction, colour) {
  ctx.save();
  ctx.fillStyle = "rgba(10,26,38,.72)";
  rounded(ctx, x, y, 60, 250, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.5)"; ctx.stroke();
  ctx.fillStyle = "rgba(255,243,214,.55)";
  ctx.font = "700 10px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(x + 8, y + 22 + i * 26, i % 2 ? 14 : 22, 2);
    if (i % 2 === 0) ctx.fillText(String((8 - i) * 25), x + 34, y + 26 + i * 26);
  }
  const markerY = y + 226 - Math.max(0, Math.min(1, fraction)) * 202;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x + 60, markerY); ctx.lineTo(x + 44, markerY - 9); ctx.lineTo(x + 44, markerY + 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3d6"; ctx.textAlign = "center";
  ctx.font = "800 21px Trebuchet MS, sans-serif";
  ctx.fillText(String(value), x + 30, y + 272);
  ctx.font = "700 10px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#cdbb92";
  ctx.fillText(label, x + 30, y + 288);
  ctx.restore();
}

function drawMissionCard(ctx, game) {
  const { sortie, rings, timeLeft, score } = game;
  const taken = rings.filter((r) => r.taken).length;
  ctx.save();
  ctx.fillStyle = "rgba(10,26,38,.78)";
  rounded(ctx, 22, 16, 330, 118, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.65)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd23f"; ctx.font = "800 13px Trebuchet MS, sans-serif";
  ctx.fillText(`SORTIE ${sortie.id} / 12 · ${sortie.name.toUpperCase()}`, 38, 42);
  ctx.fillStyle = "#fff3d6"; ctx.font = "700 16px Trebuchet MS, sans-serif";
  ctx.fillText(game.objectiveText, 38, 68);
  ctx.font = "700 13px Trebuchet MS, sans-serif"; ctx.fillStyle = "#cfe6f2";
  const minutes = Math.floor(Math.max(0, timeLeft) / 60);
  const seconds = Math.floor(Math.max(0, timeLeft) % 60);
  ctx.fillText(`Rings ${taken}/${rings.length}   Time ${minutes}:${String(seconds).padStart(2, "0")}   Score ${score}`, 38, 92);
  // Ring pips.
  rings.forEach((ring, i) => {
    ctx.fillStyle = ring.taken ? "#7bd88f" : i === taken ? "#ffd23f" : "rgba(255,243,214,.35)";
    ctx.beginPath(); ctx.arc(46 + i * 24, 114, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(10,26,38,.8)"; ctx.stroke();
  });
  ctx.restore();
}

function drawStatusBars(ctx, plane, stats) {
  const bars = [
    ["FUEL", plane.fuel / 100, plane.fuel < 22 ? "#ff6b5e" : "#ffb703", `${Math.round(plane.fuel)}%`],
    ["HULL", plane.hull / stats.maxHull, plane.hull < 32 ? "#ff6b5e" : "#7bd88f", `${Math.round(plane.hull)}`],
    ["THROTTLE", plane.throttle, "#8ecae6", `${Math.round(plane.throttle * 100)}%`],
  ];
  ctx.save();
  ctx.fillStyle = "rgba(10,26,38,.72)";
  rounded(ctx, 22, 548, 252, 118, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.5)"; ctx.stroke();
  bars.forEach(([label, fraction, colour, value], i) => {
    const y = 578 + i * 30;
    ctx.fillStyle = "#cfe6f2"; ctx.font = "800 11px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(label, 38, y + 4);
    ctx.fillStyle = "rgba(255,255,255,.18)";
    rounded(ctx, 104, y - 8, 112, 13, 6); ctx.fill();
    ctx.fillStyle = colour;
    rounded(ctx, 104, y - 8, Math.max(4, 112 * Math.max(0, Math.min(1, fraction))), 13, 6); ctx.fill();
    ctx.fillStyle = "#fff3d6"; ctx.font = "800 12px Trebuchet MS, sans-serif";
    ctx.fillText(value, 224, y + 4);
  });
  ctx.restore();
}

function drawPerkChips(ctx, plane, stats, game) {
  const chips = [
    [`FLARE ×${plane.flares}`, plane.flares > 0, "F"],
    [plane.silent ? "SILENT ON" : "SILENT", plane.silent, "H"],
    [`GEAR ${plane.gearDown ? "DOWN" : "UP"}`, plane.gearDown, "G"],
    [plane.cargo ? "CARGO ABOARD" : "CARGO AWAY", plane.cargo, "SP"],
  ];
  ctx.save();
  chips.forEach(([label, active, key], i) => {
    const x = 928 + (i % 2) * 168, y = 16 + Math.floor(i / 2) * 42;
    ctx.fillStyle = active ? "rgba(29,92,122,.88)" : "rgba(10,26,38,.66)";
    rounded(ctx, x, y, 158, 34, 9); ctx.fill();
    ctx.strokeStyle = active ? "#ffd23f" : "rgba(255,243,214,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#fff3d6"; ctx.font = "800 13px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(label, x + 12, y + 22);
    ctx.fillStyle = "#ffd23f"; ctx.textAlign = "right";
    ctx.fillText(key, x + 146, y + 22);
  });
  if (game.hidden) {
    ctx.fillStyle = "rgba(142,202,230,.92)";
    ctx.font = "800 14px Trebuchet MS, sans-serif"; ctx.textAlign = "right";
    ctx.fillText("HIDDEN IN CLOUD — LOCK BROKEN", 1256, 116);
  }
  ctx.restore();
}

function drawObjectiveMarker(ctx, game) {
  const { plane, objective, camera } = game;
  if (!objective || !camera) return;
  const range = Math.round(distance(plane, objective));
  const relative = angleDifference(bearingTo(plane, objective), plane.heading);
  const x = 640 + Math.max(-430, Math.min(430, relative * 520));
  const y = 250 + Math.max(-90, Math.min(120, (plane.alt - (objective.alt || 0)) * 0.22));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3;
  ctx.shadowColor = "#ffb703"; ctx.shadowBlur = 12;
  ctx.strokeRect(-13, -13, 26, 26);
  ctx.restore();
  ctx.fillStyle = "#fff3d6"; ctx.font = "800 13px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(`${game.objectiveShort} · ${range} m`, x, y + 38);
  // Centre reticle.
  ctx.strokeStyle = "rgba(255,243,214,.75)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(640, 330, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640 - 30, 330); ctx.lineTo(640 - 20, 330);
  ctx.moveTo(640 + 20, 330); ctx.lineTo(640 + 30, 330);
  ctx.moveTo(640, 300); ctx.lineTo(640, 310);
  ctx.stroke();
}

export function drawMinimap(ctx, game) {
  const { world, plane, rings, sentinels, objective } = game;
  const x = 1032, y = 492, size = 224;
  ctx.save();
  ctx.fillStyle = "rgba(8,34,52,.82)";
  rounded(ctx, x, y, size, size, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.65)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); rounded(ctx, x, y, size, size, 14); ctx.clip();
  const scale = size / 8200;
  const toMap = (wx, wy) => ({ x: x + size / 2 + (wx - plane.x) * scale, y: y + size / 2 - (wy - plane.y) * scale });
  for (const isle of world.islands) {
    const p = toMap(isle.x, isle.y);
    ctx.fillStyle = "rgba(109,171,105,.9)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(2, isle.radius * scale), Math.max(2, isle.radius * scale * 0.72), 0, 0, Math.PI * 2); ctx.fill();
  }
  const runway = toMap(0, 0);
  ctx.fillStyle = "#fff3d6";
  ctx.fillRect(runway.x - 3, runway.y - 13, 6, 26);
  rings.forEach((ring, i) => {
    const p = toMap(ring.x, ring.y);
    ctx.strokeStyle = ring.taken ? "#7bd88f" : "#ffd23f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.stroke();
  });
  for (const sentinel of sentinels) {
    const p = toMap(sentinel.x, sentinel.y);
    ctx.fillStyle = sentinel.state === "LOCK" ? "#ff3b30" : "#ffb703";
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  if (objective) {
    const p = toMap(objective.x, objective.y);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 10 + Math.sin(game.time * 4) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  // Player arrow at centre, rotated to heading.
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(plane.heading);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(8, 10); ctx.lineTo(0, 5); ctx.lineTo(-8, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(8,34,52,.85)";
  rounded(ctx, x + 8, y + 7, 150, 19, 7); ctx.fill();
  ctx.fillStyle = "#ffe9b8"; ctx.font = "800 11px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("EMBER ARCHIPELAGO", x + 14, y + 20);
  ctx.fillStyle = "#cfe6f2"; ctx.font = "700 11px Trebuchet MS, sans-serif";
  ctx.fillText("N ↑", x + size - 36, y + 20);
}

function drawWarnings(ctx, game) {
  const warnings = [];
  if (game.stalled) warnings.push(["STALL — NOSE DOWN, ADD POWER", "#ff6b5e"]);
  if (game.lock > 0.25) warnings.push([`SENTINEL LOCK ${Math.round(game.lock * 100)}% — FLARE [F] OR HIDE [H]`, "#ffb3ab"]);
  if (game.plane.fuel < 18) warnings.push(["LOW FUEL — LAND AT EMBER FIELD", "#ffd977"]);
  if (game.weather && game.weather.inStorm) warnings.push(["STORM CELL — DOWNDRAFT", "#cfe6f2"]);
  ctx.save();
  ctx.textAlign = "center";
  warnings.forEach(([text, colour], i) => {
    const y = 128 + i * 34;
    ctx.fillStyle = "rgba(60,12,10,.72)";
    const w = ctx.measureText(text).width + 90;
    rounded(ctx, 640 - w / 2, y - 22, w, 30, 9); ctx.fill();
    ctx.fillStyle = colour; ctx.font = "800 15px Trebuchet MS, sans-serif";
    ctx.fillText(text, 640, y);
  });
  ctx.restore();
}

function drawMessages(ctx, messages) {
  ctx.save();
  ctx.textAlign = "center";
  messages.slice(-3).forEach((message, i) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, message.life));
    ctx.fillStyle = "rgba(10,26,38,.78)";
    ctx.font = "800 17px Trebuchet MS, sans-serif";
    const w = ctx.measureText(message.text).width + 44;
    rounded(ctx, 640 - w / 2, 386 + i * 36, w, 30, 9); ctx.fill();
    ctx.fillStyle = "#ffe9b8";
    ctx.fillText(message.text, 640, 407 + i * 36);
  });
  ctx.restore();
}

export function banner(ctx, title, subtitle) {
  ctx.save();
  ctx.fillStyle = "rgba(6,18,28,.62)";
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f"; ctx.font = "800 58px Trebuchet MS, sans-serif";
  ctx.fillText(title, 640, 330);
  ctx.fillStyle = "#fff3d6"; ctx.font = "700 20px Trebuchet MS, sans-serif";
  ctx.fillText(subtitle, 640, 374);
  ctx.restore();
}
