// Cockpit view: a brass-and-leather dashboard with lit gauges for airspeed,
// altitude, heading, fuel, hull and the artificial horizon, plus a yoke that
// turns with the bank. The world stays visible through the windshield.
import { headingDegrees } from "./flight-model.js";
import { rounded } from "./render-aircraft.js";

export function drawCockpit(ctx, plane, stats, time) {
  const W = 1280, H = 720;
  // Windshield pillars and roof.
  ctx.fillStyle = "#2b2118";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(210, 0); ctx.lineTo(96, 470); ctx.lineTo(0, 720);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(W - 210, 0); ctx.lineTo(W - 96, 470); ctx.lineTo(W, 720);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = "#3d2c1e";
  ctx.fillRect(0, 54, W, 8);
  // Rivets along the pillars.
  ctx.fillStyle = "#c98a45";
  for (let i = 0; i < 8; i++) {
    ctx.beginPath(); ctx.arc(58 + i * 8, 92 + i * 62, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W - 58 - i * 8, 92 + i * 62, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Dashboard slab.
  const dash = ctx.createLinearGradient(0, 452, 0, H);
  dash.addColorStop(0, "#4a3421"); dash.addColorStop(0.25, "#33241a"); dash.addColorStop(1, "#1d140d");
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(70, H); ctx.lineTo(120, 478);
  ctx.quadraticCurveTo(640, 420, 1160, 478);
  ctx.lineTo(1210, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c98a45"; ctx.lineWidth = 3; ctx.stroke();
  // Gauges row.
  gauge(ctx, 300, 568, 74, plane.speed / 200, `${Math.round(plane.speed)}`, "KNOTS", "#8ecae6");
  horizonGauge(ctx, 492, 562, 82, plane);
  gauge(ctx, 684, 568, 74, plane.alt / 1200, `${Math.round(plane.alt)}`, "ALT · M", "#ffd977");
  compassGauge(ctx, 862, 568, 74, plane);
  // Fuel and hull bars with lamps.
  bar(ctx, 150, 664, 250, 18, plane.fuel / 100, plane.fuel < 22 ? "#ff6b5e" : "#ffb703", `FUEL ${Math.round(plane.fuel)}%`);
  bar(ctx, 880, 664, 250, 18, plane.hull / stats.maxHull, plane.hull < 32 ? "#ff6b5e" : "#7bd88f", `HULL ${Math.round(plane.hull)}`);
  // Throttle quadrant.
  ctx.fillStyle = "#241910";
  rounded(ctx, 1012, 500, 92, 132, 12); ctx.fill();
  ctx.strokeStyle = "#c98a45"; ctx.stroke();
  ctx.fillStyle = "#ffe9b8"; ctx.font = "800 12px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("THROTTLE", 1058, 524);
  ctx.strokeStyle = "#8a6a42"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(1058, 612); ctx.lineTo(1058, 540); ctx.stroke();
  const leverY = 612 - plane.throttle * 68;
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.arc(1058, leverY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3d6"; ctx.font = "800 13px Trebuchet MS, sans-serif";
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, 1058, leverY + 5);
  // Warning lamps.
  lampLabel(ctx, 150, 496, "STALL", plane.airborne && plane.speed < stats.stallSpeed + 6, "#ff3b30");
  lampLabel(ctx, 252, 496, "GEAR", plane.gearDown, "#7bd88f");
  lampLabel(ctx, 348, 496, "SILENT", plane.silent, "#8ecae6");
  lampLabel(ctx, 928, 512, "FLARES", plane.flares > 0, "#ffd23f");
  // Yoke.
  ctx.save();
  ctx.translate(640, 648);
  ctx.rotate(plane.bank * 0.55);
  ctx.strokeStyle = "#17110c"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-104, -18); ctx.quadraticCurveTo(0, 34, 104, -18); ctx.stroke();
  ctx.strokeStyle = "#c98a45"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-104, -18); ctx.quadraticCurveTo(0, 34, 104, -18); ctx.stroke();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath(); ctx.arc(0, 16, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd23f"; ctx.font = "800 12px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("AP", 0, 21);
  ctx.restore();

}

function gauge(ctx, x, y, r, fraction, value, label, colour) {
  ctx.save();
  ctx.fillStyle = "#141a20";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c98a45"; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = "rgba(255,243,214,.55)"; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
    ctx.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.shadowColor = colour; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(needle) * (r - 17), y + Math.sin(needle) * (r - 17)); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fff3d6"; ctx.font = "800 24px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(value, x, y + r * 0.52);
  ctx.fillStyle = "#cdbb92"; ctx.font = "700 11px Trebuchet MS, sans-serif";
  ctx.fillText(label, x, y + r * 0.52 + 17);
  ctx.restore();
}

function horizonGauge(ctx, x, y, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.bank * 0.8);
  ctx.translate(0, plane.pitch * 34);
  ctx.fillStyle = "#4a90c4"; ctx.fillRect(-r, -r - 40, r * 2, r + 40);
  ctx.fillStyle = "#7a5a36"; ctx.fillRect(-r, 0, r * 2, r + 40);
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#c98a45"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 34, y); ctx.lineTo(x - 10, y); ctx.lineTo(x, y + 9); ctx.lineTo(x + 10, y); ctx.lineTo(x + 34, y);
  ctx.stroke();
  ctx.fillStyle = "#fff3d6"; ctx.font = "700 11px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("HORIZON", x, y + r + 16);
}

function compassGauge(ctx, x, y, r, plane) {
  const deg = headingDegrees(plane.heading);
  gauge(ctx, x, y, r, deg / 360, `${String(deg).padStart(3, "0")}°`, "HEADING", "#ffb3ab");
}

function bar(ctx, x, y, w, h, fraction, colour, label) {
  ctx.fillStyle = "rgba(0,0,0,.55)";
  rounded(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = colour;
  rounded(ctx, x + 2, y + 2, Math.max(4, (w - 4) * Math.max(0, Math.min(1, fraction))), h - 4, 6); ctx.fill();
  ctx.fillStyle = "#fff3d6"; ctx.font = "800 12px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(label, x + 4, y - 6);
}

function lampLabel(ctx, x, y, label, lit, colour) {
  ctx.save();
  ctx.fillStyle = lit ? colour : "rgba(90,78,60,.6)";
  ctx.shadowColor = colour; ctx.shadowBlur = lit ? 13 : 0;
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = lit ? "#fff3d6" : "#9a8a70";
  ctx.font = "800 11px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(label, x + 12, y + 4);
  ctx.restore();
}
