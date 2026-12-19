// Menu, campaign map, hangar and debrief screens. The map shows all twelve
// sorties as a route across the archipelago; the hangar sells six perks with
// levels and prices; the debrief grades the landing like a postmaster would.
import { SORTIES, campaignProgress, goalLabel } from "./missions-campaign.js";
import { PERKS, nextCost, perkLevel } from "./upgrades-perks.js";
import { drawPlaneProfile, rounded } from "./render-aircraft.js";
import { CONTROL_LINES } from "./input-keyboard-mouse.js";

export function drawMenu(ctx, game) {
  const { save, selected, stats, time } = game;
  skyBackdrop(ctx, time);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd23f"; ctx.font = "800 21px Trebuchet MS, sans-serif";
  ctx.fillText("THE EMBER ARCHIPELAGO MAIL ROUTE", 54, 58);
  ctx.fillStyle = "#fff8e6"; ctx.font = "800 76px Trebuchet MS, sans-serif";
  ctx.fillText("AERIS POST", 50, 132);
  ctx.fillStyle = "#cfe6f2"; ctx.font = "700 19px Trebuchet MS, sans-serif";
  ctx.fillText("Fly the mail through rings, storms and sentinel screens. Land it home.", 54, 166);
  const progress = campaignProgress(save);
  chip(ctx, 54, 188, `CAMPAIGN ${progress.cleared}/${progress.total} · ${progress.percent}%`);
  chip(ctx, 330, 188, `CREDITS ${save.credits}`);
  chip(ctx, 520, 188, `DELIVERIES ${save.deliveries}`);
  drawCampaignMap(ctx, game);
  drawBriefing(ctx, game);
  drawHangar(ctx, game);
  // Launch button and controls.
  const sortie = SORTIES[selected - 1];
  const unlocked = sortie.id <= save.unlocked;
  ctx.fillStyle = unlocked ? "#e4572e" : "#5d6b76";
  rounded(ctx, 54, 612, 360, 58, 14); ctx.fill();
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#fff8e6"; ctx.font = "800 24px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(unlocked ? `▶  FLY SORTIE ${sortie.id}  [Enter]` : "LOCKED — CLEAR THE ROUTE BEFORE", 234, 650);
  ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,243,214,.92)"; ctx.font = "700 14px Trebuchet MS, sans-serif";
  CONTROL_LINES.forEach((line, i) => ctx.fillText(line, 452, 622 + i * 21));
  game.buttons = [
    { id: "launch", x: 54, y: 612, w: 360, h: 58 },
    ...SORTIES.map((s, i) => ({ id: `sortie-${s.id}`, ...nodePosition(i), w: 54, h: 54 })),
    ...PERKS.map((perk, i) => ({ id: `perk-${perk.id}`, x: 872, y: 348 + i * 41, w: 356, h: 37 })),
  ];
}

function skyBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, "#173a52"); sky.addColorStop(0.55, "#3d7ca8"); sky.addColorStop(1, "#f2b879");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#fff3c4";
  ctx.shadowColor = "#ffd977"; ctx.shadowBlur = 60;
  ctx.beginPath(); ctx.arc(1130, 118, 46, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // Island silhouettes and sea.
  ctx.fillStyle = "#2e7d9b"; ctx.fillRect(0, 560, 1280, 160);
  ctx.fillStyle = "#356b43";
  for (const [x, y, rx, ry] of [[140, 578, 260, 44], [560, 596, 340, 52], [1010, 584, 300, 46], [800, 548, 170, 30]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,.75)";
  for (let i = 0; i < 9; i++) {
    const x = ((i * 173 + time * 14) % 1420) - 70;
    const y = 196 + (i % 3) * 34;
    ctx.beginPath(); ctx.ellipse(x, y, 62, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 38, y + 6, 44, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function nodePosition(index) {
  const points = [
    [96, 300], [196, 262], [300, 300], [398, 254], [500, 296], [604, 248],
    [700, 292], [790, 238], [700, 352], [596, 398], [486, 356], [378, 404],
  ];
  const [x, y] = points[index];
  return { x: x - 27, y: y - 15, cx: x, cy: y + 12 };
}

function drawCampaignMap(ctx, game) {
  const { save, selected } = game;
  ctx.save();
  ctx.fillStyle = "rgba(10,26,38,.62)";
  rounded(ctx, 40, 224, 812, 252, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.55)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#ffe9b8"; ctx.font = "800 14px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("CAMPAIGN ROUTE — 12 SORTIES", 62, 248);
  // Route line.
  ctx.strokeStyle = "rgba(255,217,119,.75)"; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
  ctx.beginPath();
  SORTIES.forEach((sortie, i) => {
    const p = nodePosition(i);
    if (i === 0) ctx.moveTo(p.cx, p.cy); else ctx.lineTo(p.cx, p.cy);
  });
  ctx.stroke(); ctx.setLineDash([]);
  SORTIES.forEach((sortie, i) => {
    const p = nodePosition(i);
    const cleared = save.cleared.includes(sortie.id);
    const unlocked = sortie.id <= save.unlocked;
    const isSelected = sortie.id === selected;
    ctx.fillStyle = cleared ? "#35a852" : unlocked ? "#e4572e" : "#46586a";
    ctx.strokeStyle = isSelected ? "#ffffff" : "#ffd23f";
    ctx.lineWidth = isSelected ? 4 : 2;
    ctx.beginPath(); ctx.arc(p.cx, p.cy, isSelected ? 27 : 23, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 17px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(cleared ? "✓" : unlocked ? String(sortie.id) : "🔒", p.cx, p.cy + 6);
  });
  ctx.restore();
}

function drawBriefing(ctx, game) {
  const sortie = SORTIES[game.selected - 1];
  ctx.save();
  ctx.fillStyle = "rgba(255,248,230,.96)";
  rounded(ctx, 40, 488, 812, 108, 14); ctx.fill();
  ctx.strokeStyle = "#c98a45"; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#8a3b1f"; ctx.font = "800 15px Trebuchet MS, sans-serif";
  ctx.fillText(`SORTIE ${sortie.id} · ${goalLabel(sortie).toUpperCase()} · ${sortie.light.toUpperCase()} · WIND ${sortie.wind} KT`, 62, 520);
  ctx.fillStyle = "#12303f"; ctx.font = "800 27px Trebuchet MS, sans-serif";
  ctx.fillText(sortie.name, 62, 552);
  ctx.font = "700 16px Trebuchet MS, sans-serif"; ctx.fillStyle = "#33505f";
  ctx.fillText(sortie.brief, 62, 578);
  ctx.fillStyle = "#8a3b1f"; ctx.font = "800 15px Trebuchet MS, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(`REWARD ${sortie.reward} CR · ${sortie.rings} RINGS · ${sortie.sentinels} SENTINELS`, 830, 520);
  ctx.restore();
}

function drawHangar(ctx, game) {
  const { save, stats, time } = game;
  ctx.save();
  ctx.fillStyle = "rgba(10,26,38,.78)";
  rounded(ctx, 872, 224, 368, 372, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.6)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#ffe9b8"; ctx.font = "800 15px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("HANGAR — UPGRADES", 894, 252);
  ctx.fillStyle = "#ffd23f"; ctx.textAlign = "right";
  ctx.fillText(`${save.credits} CR`, 1218, 252);
  drawPlaneProfile(ctx, 1056, 302, 0.4, stats, time);
  PERKS.forEach((perk, i) => {
    const y = 348 + i * 41;
    const level = perkLevel(save, perk.id);
    const cost = nextCost(save, perk);
    ctx.fillStyle = "rgba(255,248,230,.09)";
    rounded(ctx, 888, y, 336, 37, 10); ctx.fill();
    ctx.fillStyle = "#ffd23f"; ctx.font = "800 12px Trebuchet MS, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(perk.icon, 902, y + 16);
    ctx.fillStyle = "#fff3d6"; ctx.font = "800 15px Trebuchet MS, sans-serif";
    ctx.fillText(perk.name, 902, y + 32);
    ctx.fillStyle = "#cfe6f2"; ctx.font = "700 11px Trebuchet MS, sans-serif";
    ctx.fillText(perk.blurb, 1030, y + 32);
    for (let pip = 0; pip < perk.max; pip++) {
      ctx.fillStyle = pip < level ? "#7bd88f" : "rgba(255,243,214,.3)";
      ctx.beginPath(); ctx.arc(1046 + pip * 20, y + 14, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = cost === null ? "#7bd88f" : save.credits >= cost ? "#ffd23f" : "#ff9d94";
    ctx.font = "800 14px Trebuchet MS, sans-serif"; ctx.textAlign = "right";
    ctx.fillText(cost === null ? "MAX" : `${cost} CR`, 1212, y + 19);
  });
  ctx.restore();
}

function chip(ctx, x, y, label) {
  ctx.save();
  ctx.font = "800 14px Trebuchet MS, sans-serif";
  const w = ctx.measureText(label).width + 30;
  ctx.fillStyle = "rgba(10,26,38,.72)";
  rounded(ctx, x, y, w, 32, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,119,.6)"; ctx.stroke();
  ctx.fillStyle = "#ffe9b8"; ctx.textAlign = "left";
  ctx.fillText(label, x + 15, y + 21);
  ctx.restore();
}

export function drawDebrief(ctx, game) {
  skyBackdrop(ctx, game.time);
  const result = game.result;
  ctx.save();
  ctx.fillStyle = "rgba(255,248,230,.97)";
  rounded(ctx, 300, 92, 680, 520, 20); ctx.fill();
  ctx.strokeStyle = "#c98a45"; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = result.success ? "#2c7a3f" : "#b83a1f";
  ctx.font = "800 46px Trebuchet MS, sans-serif";
  ctx.fillText(result.success ? "MAIL DELIVERED" : "SORTIE LOST", 640, 168);
  ctx.fillStyle = "#12303f"; ctx.font = "800 24px Trebuchet MS, sans-serif";
  ctx.fillText(result.headline, 640, 212);
  ctx.font = "700 18px Trebuchet MS, sans-serif"; ctx.fillStyle = "#33505f";
  result.lines.forEach((line, i) => ctx.fillText(line, 640, 262 + i * 34));
  // Grade stamp.
  ctx.save();
  ctx.translate(842, 470); ctx.rotate(-0.22);
  ctx.strokeStyle = result.success ? "#2c7a3f" : "#b83a1f"; ctx.lineWidth = 4;
  rounded(ctx, -86, -42, 172, 84, 12); ctx.stroke();
  ctx.fillStyle = result.success ? "#2c7a3f" : "#b83a1f";
  ctx.font = "800 44px Trebuchet MS, sans-serif";
  ctx.fillText(result.grade, 0, 16);
  ctx.restore();
  ctx.fillStyle = "#e4572e";
  rounded(ctx, 440, 528, 400, 56, 14); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "800 22px Trebuchet MS, sans-serif";
  ctx.fillText("BACK TO HANGAR  [Enter]", 640, 564);
  game.buttons = [{ id: "hangar", x: 440, y: 528, w: 400, h: 56 }];
  ctx.restore();
}
