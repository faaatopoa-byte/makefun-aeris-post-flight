// The courier plane, drawn as a built machine: cream fuselage, ember wings,
// brass fittings, mail pod, lit lamps and perk hardware that appears as you
// buy it. Banking, pitch, gear, cargo and damage all show on the airframe.
export function drawCourierPlane(ctx, plane, stats, time, view = "chase") {
  const cx = 640 + plane.bank * 46;
  const cy = view === "chase" ? 548 - plane.pitch * 26 : 600;
  const scale = view === "chase" ? 1 : 0.72;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.42);
  ctx.scale(scale, scale);
  // Shadow of effort: exhaust puffs scale with throttle and engine perk.
  if (plane.throttle > 0.08) {
    for (let i = 0; i < 7; i++) {
      const t = (time * 2.4 + i / 7) % 1;
      ctx.fillStyle = `rgba(240,244,246,${0.34 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc((i % 2 ? -1 : 1) * (26 + t * 22), 62 + t * 88, 7 + t * (17 + stats.engine * 4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Wings behind fuselage, with ailerons that answer the bank.
  wing(ctx, -1, plane, stats);
  wing(ctx, 1, plane, stats);
  // Tailplane and fin.
  ctx.fillStyle = "#d96f32";
  rounded(ctx, -118, 58, 236, 24, 11); ctx.fill();
  ctx.fillStyle = "#f2e3c1";
  ctx.beginPath();
  ctx.moveTo(-13, 72); ctx.lineTo(0, -4); ctx.lineTo(15, 72); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c24b3f";
  ctx.beginPath();
  ctx.moveTo(-8, 48); ctx.lineTo(0, 8); ctx.lineTo(9, 48); ctx.closePath(); ctx.fill();
  // Fuselage: a tapered body seen from behind and slightly above.
  const body = ctx.createLinearGradient(-58, 0, 58, 0);
  body.addColorStop(0, "#cbb489"); body.addColorStop(0.28, "#f6ead0");
  body.addColorStop(0.55, "#fff8e6"); body.addColorStop(1, "#b99d6f");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(48, -104, 62, -34, 54, 34);
  ctx.bezierCurveTo(48, 82, 26, 104, 0, 106);
  ctx.bezierCurveTo(-26, 104, -48, 82, -54, 34);
  ctx.bezierCurveTo(-62, -34, -48, -104, 0, -118);
  ctx.fill();
  ctx.strokeStyle = "rgba(96,64,34,.55)"; ctx.lineWidth = 2; ctx.stroke();
  // Panel lines and rivets.
  ctx.strokeStyle = "rgba(120,86,46,.4)"; ctx.lineWidth = 1.4;
  for (const y of [-58, -8, 42]) {
    ctx.beginPath(); ctx.ellipse(0, y, 50 - Math.abs(y) * 0.16, 13, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  ctx.fillStyle = "rgba(96,64,34,.55)";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 47, -8 + Math.sin(a) * 12, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  // Canopy glass with a lit instrument glow inside.
  const glass = ctx.createLinearGradient(0, -104, 0, -38);
  glass.addColorStop(0, "#bfe8f7"); glass.addColorStop(0.55, "#3d7ca8"); glass.addColorStop(1, "#173a52");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -108);
  ctx.bezierCurveTo(34, -98, 40, -58, 30, -36);
  ctx.lineTo(-30, -36);
  ctx.bezierCurveTo(-40, -58, -34, -98, 0, -108);
  ctx.fill();
  ctx.strokeStyle = "#6b4a26"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "rgba(255,214,110,.95)";
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-18 + i * 9, -46, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.beginPath(); ctx.ellipse(-13, -82, 9, 22, -0.35, 0, Math.PI * 2); ctx.fill();
  // Mail stripe, roundel and registration.
  ctx.fillStyle = "#e4572e";
  ctx.fillRect(-52, 14, 104, 13);
  ctx.fillStyle = "#fff3d6";
  ctx.font = "800 13px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("AERIS POST", 0, 25);
  ctx.fillStyle = "#1d5c7a";
  ctx.beginPath(); ctx.arc(0, 58, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath(); ctx.arc(0, 58, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#12303f"; ctx.font = "800 10px Trebuchet MS, sans-serif";
  ctx.fillText("AP-07", 0, 62);
  // Armour plates and belly tank appear with their perks.
  if (stats.armour > 0) {
    ctx.fillStyle = "rgba(150,104,52,.9)";
    for (const side of [-1, 1]) rounded(ctx, side * 38 - 13, -28, 26, 66, 7), ctx.fill();
  }
  if (stats.tank > 0) {
    ctx.fillStyle = "#7a4a2d";
    rounded(ctx, -24, 78, 48, 30, 14); ctx.fill();
    ctx.fillStyle = "#ffd977"; ctx.font = "700 10px Trebuchet MS, sans-serif";
    ctx.fillText("FUEL", 0, 97);
  }
  // Cargo pod under the tail until the drop.
  if (plane.cargo) {
    ctx.fillStyle = "#8a5a33";
    rounded(ctx, -27, 96, 54, 34, 6); ctx.fill();
    ctx.strokeStyle = "#5e3c22"; ctx.stroke();
    ctx.fillStyle = "#fff3d6"; ctx.font = "800 11px Trebuchet MS, sans-serif";
    ctx.fillText("MAIL", 0, 117);
  }
  // Decoy tubes under each wing.
  if (stats.decoy > 0 || plane.flares > 0) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#33414d";
      rounded(ctx, side * 128 - 15, 22, 30, 15, 5); ctx.fill();
      ctx.fillStyle = "#ffd23f";
      for (let i = 0; i < Math.min(3, plane.flares); i++) ctx.fillRect(side * 128 - 10 + i * 8, 26, 5, 7);
    }
  }
  // Landing gear.
  if (plane.gearDown) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = "#33414d"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(side * 34, 62); ctx.lineTo(side * 58, 112); ctx.stroke();
      ctx.fillStyle = "#1c242e";
      ctx.beginPath(); ctx.ellipse(side * 60, 120, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#c9d4dc";
      ctx.beginPath(); ctx.arc(side * 60, 120, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Navigation lamps: red left, green right, white tail strobe.
  lamp(ctx, -252, 6, "#ff3b30", time);
  lamp(ctx, 252, 6, "#35e08a", time + 0.4);
  if (Math.sin(time * 6) > 0.72) lamp(ctx, 0, 102, "#ffffff", time);
  if (plane.silent) {
    ctx.fillStyle = "rgba(142,202,230,.9)";
    ctx.font = "800 12px Trebuchet MS, sans-serif";
    ctx.fillText("SILENT RUNNING", 0, 146);
  }
  if (plane.damageFlash > 0) {
    ctx.fillStyle = `rgba(255,70,50,${plane.damageFlash * 0.28})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 270, 150, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function wing(ctx, side, plane, stats) {
  const droop = plane.bank * side * -16;
  const grad = ctx.createLinearGradient(side * 40, 0, side * 262, 0);
  grad.addColorStop(0, "#f0a04b"); grad.addColorStop(0.7, "#e4572e"); grad.addColorStop(1, "#b83a1f");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(side * 34, -26);
  ctx.lineTo(side * 258, 2 + droop);
  ctx.quadraticCurveTo(side * 272, 12 + droop, side * 254, 24 + droop);
  ctx.lineTo(side * 40, 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,40,20,.55)"; ctx.lineWidth = 2; ctx.stroke();
  // Rib lines and a cream tip stripe.
  ctx.strokeStyle = "rgba(255,243,214,.5)"; ctx.lineWidth = 2;
  for (let i = 1; i <= 4; i++) {
    const x = side * (70 + i * 42);
    ctx.beginPath(); ctx.moveTo(x, -18 + i * 5 + droop * (i / 5)); ctx.lineTo(x, 30 + droop * (i / 5)); ctx.stroke();
  }
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath();
  ctx.moveTo(side * 222, -2 + droop); ctx.lineTo(side * 258, 2 + droop); ctx.lineTo(side * 254, 24 + droop); ctx.lineTo(side * 220, 22 + droop);
  ctx.closePath(); ctx.fill();
  if (stats.wings > 0) {
    ctx.fillStyle = "#1d5c7a";
    ctx.beginPath();
    ctx.moveTo(side * 248, 0 + droop); ctx.lineTo(side * 286, -22 + droop); ctx.lineTo(side * 262, 22 + droop);
    ctx.closePath(); ctx.fill();
  }
}

function lamp(ctx, x, y, colour, time) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.shadowColor = colour; ctx.shadowBlur = 16 + Math.sin(time * 5) * 5;
  ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPlaneProfile(ctx, x, y, scale, stats, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Side profile for the hangar: nose, prop blur, wing, tail, mail pod.
  const body = ctx.createLinearGradient(0, -46, 0, 42);
  body.addColorStop(0, "#fff8e6"); body.addColorStop(1, "#cbb489");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(190, -6);
  ctx.bezierCurveTo(150, -38, 60, -44, -30, -34);
  ctx.bezierCurveTo(-120, -24, -190, -12, -214, 2);
  ctx.bezierCurveTo(-160, 22, -60, 36, 40, 34);
  ctx.bezierCurveTo(120, 32, 176, 18, 190, -6);
  ctx.fill();
  ctx.strokeStyle = "rgba(96,64,34,.6)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#e4572e";
  ctx.fillRect(-150, 2, 300, 13);
  ctx.fillStyle = "#3d7ca8";
  ctx.beginPath(); ctx.ellipse(58, -34, 52, 24, -0.08, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#6b4a26"; ctx.stroke();
  ctx.fillStyle = "#f0a04b";
  ctx.beginPath();
  ctx.moveTo(26, 12); ctx.lineTo(-66, 74); ctx.lineTo(-18, 80); ctx.lineTo(74, 22);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#d96f32";
  ctx.beginPath();
  ctx.moveTo(-196, -4); ctx.lineTo(-238, -66); ctx.lineTo(-206, -70); ctx.lineTo(-168, -16);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-196, 8); ctx.lineTo(-248, 34); ctx.lineTo(-214, 42); ctx.lineTo(-170, 20);
  ctx.closePath(); ctx.fill();
  // Propeller blur disc and spinner.
  ctx.fillStyle = "rgba(220,232,240,.34)";
  ctx.beginPath(); ctx.ellipse(198, -4, 13, 86, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(90,110,125,.6)"; ctx.stroke();
  ctx.fillStyle = "#c24b3f";
  ctx.beginPath(); ctx.ellipse(192, -4, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
  // Wheels, cargo pod, lamps.
  for (const wx of [72, -148]) {
    ctx.strokeStyle = "#33414d"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(wx, 30); ctx.lineTo(wx + 8, 76); ctx.stroke();
    ctx.fillStyle = "#1c242e";
    ctx.beginPath(); ctx.arc(wx + 10, 86, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c9d4dc";
    ctx.beginPath(); ctx.arc(wx + 10, 86, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#8a5a33";
  rounded(ctx, -42, 40, 92, 34, 8); ctx.fill();
  ctx.fillStyle = "#fff3d6"; ctx.font = "800 15px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("AERIS POST · AP-07", 4, 62);
  if (stats.engine > 0) {
    ctx.fillStyle = "#ffd977"; ctx.font = "800 13px Trebuchet MS, sans-serif";
    ctx.fillText(`EMBER ENGINE Mk ${stats.engine + 1}`, 128, -52);
  }
  ctx.restore();
}
