// ============================================================
// zenCardCanvas.js – HTML5 Canvas Shareable Progress Card (PNG)
// ============================================================
import { getZenStage } from "./zenGrowth";

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || "Untitled Study Plan").trim().split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    const joined = lines.join(" ");
    if (joined.length < String(text || "").trim().length) {
      let last = lines[maxLines - 1];
      while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines;
}

function drawQrBadge(ctx, x, y, size, url = "https://paperzen.vercel.app") {
  const cells = 21;
  const pad = 8;
  const inner = size - pad * 2;
  const cell = inner / cells;

  // White rounded backing
  ctx.save();
  roundRectPath(ctx, x, y, size, size, 12);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);

  const drawFinder = (r0, c0) => {
    const fx = x + pad + c0 * cell;
    const fy = y + pad + r0 * cell;
    ctx.fillStyle = "#000000";
    ctx.fillRect(fx, fy, 7 * cell, 7 * cell);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(fx + cell, fy + cell, 5 * cell, 5 * cell);
    ctx.fillStyle = "#000000";
    ctx.fillRect(fx + 2 * cell, fy + 2 * cell, 3 * cell, 3 * cell);
  };

  drawFinder(0, 0);
  drawFinder(0, cells - 7);
  drawFinder(cells - 7, 0);

  // Deterministic hash-seeded data modules for paperzen.vercel.app
  let seed = 2166136261;
  for (let i = 0; i < url.length; i++) {
    seed ^= url.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  ctx.fillStyle = "#0f172a";
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if (isFinder(r, c)) continue;
      // Quiet separator around finders
      if (
        (r === 7 && c <= 7) ||
        (c === 7 && r <= 7) ||
        (r === 7 && c >= cells - 8) ||
        (c === cells - 8 && r <= 7) ||
        (r === cells - 8 && c <= 7) ||
        (c === 7 && r >= cells - 8)
      ) {
        continue;
      }
      seed ^= (r * 31 + c * 17) >>> 0;
      seed = Math.imul(seed, 16777619);
      if ((seed >>> 24) % 2 === 0) {
        ctx.fillRect(
          x + pad + c * cell,
          y + pad + r * cell,
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }
  ctx.restore();
}

function drawCanvasBonsai(ctx, cx, cy, stageInfo) {
  ctx.save();
  const { stage, accent } = stageInfo;

  // Enso zen circle
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0.25 * Math.PI, 1.92 * Math.PI);
  ctx.strokeStyle = `${accent}44`;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.stroke();

  // Inner subtle ring
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Ceramic bonsai pot
  ctx.fillStyle = "#171717";
  roundRectPath(ctx, cx - 54, cy + 56, 108, 28, 8);
  ctx.fill();
  ctx.fillStyle = "#404040";
  roundRectPath(ctx, cx - 60, cy + 50, 120, 10, 5);
  ctx.fill();

  // Soil mound
  ctx.beginPath();
  ctx.ellipse(cx, cy + 50, 46, 8, 0, Math.PI, 0);
  ctx.fillStyle = "#262626";
  ctx.fill();

  if (stage === 1) {
    // Glowing seed
    ctx.beginPath();
    ctx.ellipse(cx, cy + 42, 11, 15, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  } else if (stage === 2) {
    // Sprout stem & two leaves
    ctx.beginPath();
    ctx.moveTo(cx, cy + 50);
    ctx.quadraticCurveTo(cx - 4, cy + 20, cx, cy + 2);
    ctx.strokeStyle = "#d4d4d4";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(cx - 16, cy + 4, 16, 8, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 16, cy + 8, 16, 8, 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Curved bonsai trunk (stages 3, 4, 5)
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 50);
    ctx.bezierCurveTo(cx - 26, cy + 16, cx + 26, cy - 8, cx + 4, cy - 42);
    ctx.strokeStyle = stage === 5 ? "#e5e5e5" : "#737373";
    ctx.lineWidth = stage === 3 ? 9 : 13;
    ctx.lineCap = "round";
    ctx.stroke();

    // Branch
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 6);
    ctx.quadraticCurveTo(cx - 28, cy - 18, cx - 42, cy - 26);
    ctx.lineWidth = 6;
    ctx.stroke();

    const canopyColor =
      stage === 5 ? "#ffffff" : stage === 4 ? "#e5e5e5" : "#a3a3a3";
    const clusters =
      stage === 3
        ? [
            [cx + 6, cy - 46, 30],
            [cx - 42, cy - 28, 22],
          ]
        : [
            [cx + 6, cy - 52, 36],
            [cx - 42, cy - 30, 26],
            [cx + 40, cy - 24, 24],
            [cx - 10, cy - 28, 24],
          ];

    clusters.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `${canopyColor}cc`;
      ctx.fill();
    });

    if (stage >= 4) {
      const blossoms = [
        [cx - 10, cy - 60],
        [cx + 24, cy - 46],
        [cx - 46, cy - 32],
        [cx + 44, cy - 20],
        [cx + 2, cy - 30],
      ];
      blossoms.forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      });
    }
  }

  ctx.restore();
}

/**
 * Generates a 1200x675 dark/zen PNG milestone card and returns { dataUrl, blob }.
 */
export async function generateZenMilestoneCard({
  title = "PaperZen Study Plan",
  streak = 0,
  quizAccuracy = null,
  completionPercent = 0,
  dateLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }),
}) {
  const width = 1200;
  const height = 675;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const stageInfo = getZenStage(streak, completionPercent);

  // 1. Deep monochrome black gradient background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#000000");
  bg.addColorStop(0.55, "#0a0a0a");
  bg.addColorStop(1, "#171717");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Ambient radial glow
  const glow = ctx.createRadialGradient(930, 290, 20, 930, 290, 360);
  glow.addColorStop(0, "rgba(255,255,255,0.12)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle outer border frame
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  roundRectPath(ctx, 24, 24, width - 48, height - 48, 28);
  ctx.stroke();

  // 2. Top PaperZen branding
  ctx.save();
  roundRectPath(ctx, 64, 58, 42, 42, 12);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // Book icon inside badge
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(75, 71);
  ctx.lineTo(85, 74);
  ctx.lineTo(85, 89);
  ctx.lineTo(75, 86);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(95, 71);
  ctx.lineTo(85, 74);
  ctx.lineTo(85, 89);
  ctx.lineTo(95, 86);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 28px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("PaperZen", 118, 88);

  // Milestone pill
  ctx.save();
  const pillText = `STAGE ${stageInfo.stage} · ${stageInfo.name.toUpperCase()}`;
  ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  const pillW = ctx.measureText(pillText).width + 28;
  roundRectPath(ctx, 64, 132, pillW, 30, 15);
  ctx.fillStyle = `${stageInfo.accent}22`;
  ctx.fill();
  ctx.strokeStyle = `${stageInfo.accent}66`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = stageInfo.accent;
  ctx.fillText(pillText, 78, 152);
  ctx.restore();

  // 3. Book / PDF Title
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 44px 'Segoe UI', system-ui, sans-serif";
  const titleLines = wrapText(ctx, title, 640, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, 64, 218 + idx * 54);
  });

  const afterTitleY = 218 + titleLines.length * 54 + 6;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 19px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(`Daily Zen Milestone · ${dateLabel}`, 64, afterTitleY);

  // 4. Stat cards row
  const stats = [
    {
      label: "CURRENT STREAK",
      value: `${streak} ${streak === 1 ? "Day" : "Days"}`,
      accent: "#ffffff",
    },
    {
      label: "QUIZ ACCURACY",
      value: quizAccuracy !== null && quizAccuracy !== undefined ? `${quizAccuracy}%` : "100%",
      accent: "#e5e5e5",
    },
    {
      label: "PLAN PROGRESS",
      value: `${completionPercent}%`,
      accent: "#d4d4d4",
    },
  ];

  const cardY = 398;
  const cardW = 204;
  const cardH = 128;
  const gap = 18;

  stats.forEach((st, i) => {
    const cx = 64 + i * (cardW + gap);
    ctx.save();
    roundRectPath(ctx, cx, cardY, cardW, cardH, 18);
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(st.label, cx + 20, cardY + 34);

    ctx.fillStyle = st.accent;
    ctx.font = "700 38px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(st.value, cx + 20, cardY + 86);
    ctx.restore();
  });

  // 5. Right side Bonsai + Enso illustration
  drawCanvasBonsai(ctx, 935, 265, stageInfo);

  // 6. Footer branding + QR code
  ctx.fillStyle = "#64748b";
  ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("Read smarter. Study deeper.", 64, 596);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 17px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("paperzen.vercel.app", 64, 622);

  drawQrBadge(ctx, width - 156, height - 156, 98, "https://paperzen.vercel.app");

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );

  return { dataUrl, blob };
}
