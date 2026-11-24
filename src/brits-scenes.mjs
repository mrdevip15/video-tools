/**
 * 2D Character & Scene Renderer for the BRITS Indonesia UTBK Story.
 * Features a rapid-fire 28-screen failure montage intro + 5 narrative 2D animation scenes.
 */

export const BRAND = {
  blue: "#0824BA",
  blueDark: "#041470",
  blueLight: "#2E5BFF",
  yellow: "#FFE600",
  yellowSoft: "#FFF380",
  white: "#FFFFFF",
  offWhite: "#F5F5F7",
  charcoal: "#1C1C1E",
  red: "#EF4444",
  redBright: "#FF2E4C",
  redDark: "#7F1D1D",
  green: "#10B981",
  greenDark: "#065F46",
};

export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOutCubic = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOutBack = (t) => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * 28 varied failed exam / tryout / SNBT portal screenshot definitions
 */
const FAILURE_SHOTS = [
  { portal: "PORTAL SNPMB • SNBT 2024", target: "Pendidikan Dokter - UI", score: "SKOR: 412", msg: "ANDA DINYATAKAN TIDAK LULUS SELEKSI SNBT", badge: "TIDAK LULUS", theme: "dark", layout: "banner" },
  { portal: "TRYOUT NASIONAL #01", target: "Teknik Informatika - ITB", score: "SKOR: 389", msg: "NILAI BELUM MEMENUHI PASSING GRADE", badge: "GAGAL", theme: "light", layout: "card" },
  { portal: "UJIAN MANDIRI SIMAK", target: "Kedokteran - UGM", score: "SKOR: 405", msg: "MOHON MAAF, PESERTA BELUM DITERIMA", badge: "TIDAK LOLOS", theme: "red", layout: "alert" },
  { portal: "TRYOUT UTBK SERI #02", target: "Sistem Informasi - ITS", score: "SKOR: 421", msg: "PERINGKAT 914 DARI 1.200 PESERTA", badge: "BELUM LOLOS", theme: "dark", layout: "stats" },
  { portal: "HASIL SELEKSI SNBT", target: "Teknik Sipil - UNDIP", score: "SKOR: 418", msg: "MAAF, ANDA TIDAK LULUS PILIHAN 1 & 2", badge: "TIDAK LULUS", theme: "light", layout: "banner" },
  { portal: "TRYOUT AKBAR TPS #03", target: "Farmasi - UNAIR", score: "SKOR: 396", msg: "SUBTES PENALARAN MATEMATIKA: RENDAH", badge: "GAGAL", theme: "dark", layout: "stats" },
  { portal: "SELEKSI MANDIRI PTN", target: "Teknik Mesin - UB", score: "SKOR: 433", msg: "STATUS KELULUSAN: TIDAK DITERIMA", badge: "GAGAL LAGI", theme: "red", layout: "card" },
  { portal: "TRYOUT LITERASI #04", target: "Ilmu Komputer - IPB", score: "SKOR: 409", msg: "SKOR MASIH DI BAWAH AMBANG BATAS (640)", badge: "BELUM BERHASIL", theme: "light", layout: "alert" },
  { portal: "SIMULASI SNBT #05", target: "Kedokteran Gigi - UNPAD", score: "SKOR: 428", msg: "PELUANG LOLOS: 12% (SANGAT RENDAH)", badge: "TIDAK LOLOS", theme: "dark", layout: "card" },
  { portal: "EVALUASI UTBK #06", target: "Arsitektur - ITB", score: "SKOR: 392", msg: "COBA LAGI PADA KESEMPATAN BERIKUTNYA", badge: "GAGAL", theme: "light", layout: "banner" },
  { portal: "PORTAL UJIAN MANDIRI", target: "Akuntansi - UI", score: "SKOR: 441", msg: "MOHON MAAF, ANDA BELUM LOLOS SELEKSI", badge: "TIDAK LULUS", theme: "red", layout: "banner" },
  { portal: "TRYOUT INTENSIF #07", target: "Teknik Elektro - ITS", score: "SKOR: 415", msg: "AKURASI JAWABAN: 38% — PERLU PERBAIKAN", badge: "GAGAL", theme: "dark", layout: "stats" },
  { portal: "SIMULASI MANDIRI #08", target: "Kedokteran - UB", score: "SKOR: 407", msg: "HASIL SELEKSI: TIDAK MEMENUHI SYARAT", badge: "TIDAK LOLOS", theme: "light", layout: "card" },
  { portal: "TRYOUT NASIONAL #09", target: "Hukum - UGM", score: "SKOR: 436", msg: "BELUM BERHASIL MASUK KUOTA PENERIMAAN", badge: "BELUM LOLOS", theme: "dark", layout: "alert" },
  { portal: "HASIL UTBK GELOMBANG 1", target: "Teknik Industri - UI", score: "SKOR: 419", msg: "ANDA DINYATAKAN TIDAK LULUS SNBT", badge: "MERAH", theme: "red", layout: "banner" },
  { portal: "TRYOUT UTBK #10", target: "Biologi - UNAIR", score: "SKOR: 401", msg: "PENALARAN UMUM: 390 • LITERASI: 412", badge: "GAGAL", theme: "light", layout: "stats" },
  { portal: "SELEKSI SEKOLAH KEDINASAN", target: "SKD CAT TAHAP 1", score: "SKOR: 345", msg: "TIDAK MEMENUHI NILAI AMBANG BATAS SKD", badge: "GUGUR", theme: "dark", layout: "alert" },
  { portal: "TRYOUT MINGGUAN #11", target: "Statistika - ITS", score: "SKOR: 429", msg: "POSISI SAAT INI: DI LUAR PASSING GRADE", badge: "BELUM LOLOS", theme: "light", layout: "card" },
  { portal: "UJIAN MANDIRI UTUL", target: "Teknik Kimia - UGM", score: "SKOR: 411", msg: "MOHON MAAF, ANDA BELUM DITERIMA", badge: "TIDAK LULUS", theme: "red", layout: "banner" },
  { portal: "SIMULASI AKHIR #12", target: "Kedokteran - UNDIP", score: "SKOR: 438", msg: "SELISIH 212 POIN DARI BATAS AMAN", badge: "GAGAL", theme: "dark", layout: "stats" },
  { portal: "TRYOUT GRATIS #13", target: "Manajemen - UNPAD", score: "SKOR: 403", msg: "HASIL: TIDAK LULUS PILIHAN 1 MAUPUN 2", badge: "TIDAK LOLOS", theme: "light", layout: "card" },
  { portal: "PORTAL SNPMB • SNBT 2025", target: "Teknik Elektro - UI", score: "SKOR: 444", msg: "JANGAN PUTUS ASA DAN TETAP SEMANGAT!", badge: "TIDAK LULUS", theme: "red", layout: "banner" },
  { portal: "TRYOUT MANDIRI #14", target: "Psikologi - UGM", score: "SKOR: 417", msg: "STATUS: BELUM MEMENUHI KRITERIA LOLOS", badge: "GAGAL LAGI", theme: "dark", layout: "alert" },
  { portal: "EVALUASI TPS #15", target: "Informatika - UB", score: "SKOR: 426", msg: "WAKTU HABIS • 18 SOAL TIDAK TERJAWAB", badge: "GAGAL", theme: "light", layout: "stats" },
  { portal: "TRYOUT AKBAR #16", target: "Kedokteran - UNHAS", score: "SKOR: 414", msg: "PERINGKAT 1.402 — BELUM BERHASIL", badge: "TIDAK LOLOS", theme: "dark", layout: "card" },
  { portal: "SELEKSI MANDIRI #17", target: "Farmasi - ITB", score: "SKOR: 431", msg: "MAAF, ANDA BELUM DAPAT DITERIMA", badge: "TIDAK LULUS", theme: "red", layout: "banner" },
  { portal: "TRYOUT KE-18", target: "Teknik Mesin - ITS", score: "SKOR: 408", msg: "SKOR STAGNAN — BUTUH STRATEGI BARU", badge: "GAGAL", theme: "light", layout: "alert" },
  { portal: "PENGUMUMAN SNBT", target: "PTN IMPIAN", score: "SKOR: 422", msg: "MOHON MAAF, ANDA DINYATAKAN TIDAK LULUS", badge: "TIDAK LULUS", theme: "red", layout: "banner" },
];

/**
 * Draw a realistic stylized failure screenshot window at (cx, cy)
 */
function drawFailureScreenshot(ctx, shot, index, { cx, cy, scale = 1, rot = 0, alpha = 1, w = 680, h = 400 }) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // Drop shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  roundRect(ctx, -w / 2 + 12, -h / 2 + 16, w, h, 18);
  ctx.fill();

  // Window background by theme
  const bgColor =
    shot.theme === "light"
      ? "#F8FAFC"
      : shot.theme === "red"
        ? "#2A080C"
        : "#0F172A";
  const textColor = shot.theme === "light" ? "#0F172A" : "#FFFFFF";
  const subTextColor = shot.theme === "light" ? "#475569" : "#CBD5E1";

  ctx.fillStyle = bgColor;
  roundRect(ctx, -w / 2, -h / 2, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = BRAND.redBright;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Browser / portal top bar
  ctx.fillStyle = shot.theme === "light" ? "#E2E8F0" : "#1E293B";
  roundRect(ctx, -w / 2, -h / 2, w, 44, 16);
  ctx.fill();
  ctx.fillRect(-w / 2, -h / 2 + 28, w, 16);

  // Browser dots
  ["#EF4444", "#F59E0B", "#10B981"].forEach((dc, i) => {
    ctx.fillStyle = dc;
    ctx.beginPath();
    ctx.arc(-w / 2 + 24 + i * 20, -h / 2 + 22, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // URL pill
  ctx.fillStyle = shot.theme === "light" ? "#FFFFFF" : "#0F172A";
  roundRect(ctx, -w / 2 + 86, -h / 2 + 10, w - 190, 24, 8);
  ctx.fill();
  ctx.fillStyle = subTextColor;
  ctx.font = "bold 12px 'Segoe UI', Arial";
  ctx.textAlign = "left";
  ctx.fillText(`https://pengumuman.snpmb.id/hasil/${index + 1}`, -w / 2 + 98, -h / 2 + 26);

  // Red failure header bar inside portal
  ctx.fillStyle = BRAND.red;
  roundRect(ctx, -w / 2 + 24, -h / 2 + 60, w - 48, 56, 10);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 20px 'Segoe UI', Arial";
  ctx.textAlign = "left";
  ctx.fillText(shot.portal, -w / 2 + 44, -h / 2 + 95);

  // Score pill on top-right of red bar
  ctx.fillStyle = "#450A0A";
  roundRect(ctx, w / 2 - 175, -h / 2 + 70, 134, 36, 18);
  ctx.fill();
  ctx.fillStyle = "#FCA5A5";
  ctx.font = "bold 16px 'Segoe UI', Arial";
  ctx.textAlign = "center";
  ctx.fillText(shot.score, w / 2 - 108, -h / 2 + 94);

  // Target major
  ctx.fillStyle = subTextColor;
  ctx.font = "bold 16px 'Segoe UI', Arial";
  ctx.textAlign = "left";
  ctx.fillText(`PILIHAN PROGRAM STUDI: ${shot.target.toUpperCase()}`, -w / 2 + 32, -h / 2 + 150);

  // Main rejection message box
  ctx.fillStyle = shot.theme === "light" ? "#FEE2E2" : "rgba(239, 68, 68, 0.16)";
  roundRect(ctx, -w / 2 + 28, -h / 2 + 170, w - 56, 118, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(239, 68, 68, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = "bold 26px 'Segoe UI', Arial";
  ctx.textAlign = "center";
  // Wrap message cleanly
  const words = shot.msg.split(" ");
  let line1 = "";
  let line2 = "";
  for (const word of words) {
    if ((line1 + " " + word).trim().length <= 32) line1 = (line1 + " " + word).trim();
    else line2 = (line2 + " " + word).trim();
  }
  ctx.fillText(line1, 0, line2 ? -h / 2 + 220 : -h / 2 + 236);
  if (line2) ctx.fillText(line2, 0, -h / 2 + 256);

  // Bottom mini bars or details
  ctx.fillStyle = subTextColor;
  ctx.font = "14px 'Segoe UI', Arial";
  ctx.textAlign = "left";
  ctx.fillText(`Peserta: Raka Pratama  •  Percobaan ke-${index + 1}`, -w / 2 + 32, h / 2 - 28);

  // Slanted BIG RED STAMP
  ctx.save();
  ctx.translate(w / 2 - 145, h / 2 - 58);
  ctx.rotate(-0.18);
  ctx.fillStyle = "rgba(220, 38, 38, 0.22)";
  roundRect(ctx, -110, -26, 220, 52, 8);
  ctx.fill();
  ctx.strokeStyle = BRAND.redBright;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = BRAND.redBright;
  ctx.font = "bold 22px 'Segoe UI', Arial";
  ctx.textAlign = "center";
  ctx.fillText(shot.badge, 0, 8);
  ctx.restore();

  ctx.restore();
}

/**
 * INTRO SCENE: Rapid-fire montage of 28 failure screenshots flipping rapidly
 */
export function renderIntroMontage(ctx, { width, height, progress, localTime }) {
  // Intense dark crimson-black backdrop
  const bg = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, 760);
  bg.addColorStop(0, "#24080E");
  bg.addColorStop(1, "#07090F");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle CRT/scanline texture
  ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
  for (let y = 0; y < height; y += 6) {
    ctx.fillRect(0, y, width, 2);
  }

  // Acceleration curve: starts readable (~0.28s per cut) then speeds up rapidly across all 28 screenshots!
  const totalShots = FAILURE_SHOTS.length;
  const curvedProg = Math.pow(clamp(progress / 0.94), 1.15);
  const floatIdx = clamp(curvedProg * totalShots, 0, totalShots - 0.001);
  const currentIdx = Math.floor(floatIdx);
  const subFrac = floatIdx - currentIdx;

  // Draw a chaotic background wall of previous recent screenshots piled up!
  const trailStart = Math.max(0, currentIdx - 6);
  for (let i = trailStart; i < currentIdx; i++) {
    const age = currentIdx - i;
    const pseudo = Math.sin(i * 91.7);
    const pseudo2 = Math.cos(i * 47.3);
    const ox = width / 2 + pseudo * 320;
    const oy = height / 2 + pseudo2 * 150;
    drawFailureScreenshot(ctx, FAILURE_SHOTS[i], i, {
      cx: ox,
      cy: oy,
      scale: 0.56,
      rot: pseudo * 0.22,
      alpha: Math.max(0.14, 0.55 - age * 0.08),
    });
  }

  // Camera impact shake right when a new screenshot slams in!
  const snapImpact = Math.max(0, 1 - subFrac * 3.5);
  const shakeX = Math.sin(localTime * 85 + currentIdx) * 14 * snapImpact;
  const shakeY = Math.cos(localTime * 95 + currentIdx) * 10 * snapImpact;

  // Active foreground failure screenshot slamming onto center screen
  const activeShot = FAILURE_SHOTS[currentIdx];
  const popScale = lerp(1.16, 1.0, easeOutCubic(clamp(subFrac * 4)));
  const slightRot = Math.sin(currentIdx * 2.7) * 0.045;

  drawFailureScreenshot(ctx, activeShot, currentIdx, {
    cx: width / 2 + shakeX,
    cy: height / 2 - 20 + shakeY,
    scale: popScale * 1.1,
    rot: slightRot,
    alpha: 1,
  });

  // Red vignette flash on cut impact
  if (snapImpact > 0.1) {
    ctx.fillStyle = `rgba(239, 68, 68, ${snapImpact * 0.16})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Top kinetic counter badge: "PERCOBAAN GAGAL #..."
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  roundRect(ctx, width / 2 - 190, 22, 380, 48, 24);
  ctx.fill();
  ctx.strokeStyle = BRAND.redBright;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 20px 'Segoe UI', Arial";
  ctx.textAlign = "center";
  ctx.fillText(`HASIL UJIAN & TRYOUT  •  GAGAL #${currentIdx + 1}`, width / 2, 53);
  ctx.restore();
}

/**
 * Draw expressive 2D student character ("Raka")
 */
export function drawRaka(ctx, {
  x,
  y,
  scale = 1,
  mood = "hopeful",
  t = 0,
  shirtColor = "#3B82F6",
  graduationCap = false,
  armsUp = 0,
}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const breath = Math.sin(t * 3.2) * 2.5;
  const slump = mood === "sad" ? 8 : mood === "exhausted" ? 22 : 0;
  const headTilt = mood === "sad" ? 0.12 : mood === "exhausted" ? 0.35 : mood === "happy" ? -0.05 : 0;

  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 125, 62, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, breath * 0.6 + slump * 0.4);
  ctx.fillStyle = shirtColor;
  roundRect(ctx, -56, 12, 112, 115, 34);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 20, 32, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-10, 28);
  ctx.lineTo(-12, 58);
  ctx.moveTo(10, 28);
  ctx.lineTo(12, 58);
  ctx.stroke();

  const upAngle = armsUp * 2.2;
  ctx.save();
  ctx.translate(-52, 32);
  ctx.rotate(upAngle);
  ctx.fillStyle = shirtColor;
  roundRect(ctx, -16, 0, 28, 72, 14);
  ctx.fill();
  ctx.fillStyle = "#F4C39D";
  ctx.beginPath();
  ctx.arc(-2, 74, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(52, 32);
  ctx.rotate(-upAngle);
  ctx.fillStyle = shirtColor;
  roundRect(ctx, -12, 0, 28, 72, 14);
  ctx.fill();
  ctx.fillStyle = "#F4C39D";
  ctx.beginPath();
  ctx.arc(2, 74, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  ctx.fillStyle = "#E5AE85";
  roundRect(ctx, -14, -10 + slump * 0.5, 28, 32, 10);
  ctx.fill();

  ctx.save();
  ctx.translate(0, -45 + breath + slump);
  ctx.rotate(headTilt);

  ctx.fillStyle = "#E5AE85";
  ctx.beginPath();
  ctx.arc(-50, 4, 11, 0, Math.PI * 2);
  ctx.arc(50, 4, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#F4C39D";
  roundRect(ctx, -48, -52, 96, 98, 44);
  ctx.fill();

  if (mood === "happy" || mood === "hopeful") {
    ctx.fillStyle = "rgba(244, 114, 114, 0.25)";
    ctx.beginPath();
    ctx.ellipse(-28, 14, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(28, 14, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#1E222B";
  ctx.beginPath();
  ctx.moveTo(-50, -14);
  ctx.quadraticCurveTo(-54, -64, 0, -64);
  ctx.quadraticCurveTo(54, -64, 50, -14);
  ctx.quadraticCurveTo(36, -34, 14, -26);
  ctx.quadraticCurveTo(-8, -42, -30, -24);
  ctx.quadraticCurveTo(-42, -26, -50, -14);
  ctx.fill();

  const blinkPhase = t % 3.6;
  const isBlinking = blinkPhase > 3.45 || mood === "exhausted";

  if (isBlinking) {
    ctx.strokeStyle = "#1E222B";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-28, -2);
    ctx.quadraticCurveTo(-20, 4, -12, -2);
    ctx.moveTo(12, -2);
    ctx.quadraticCurveTo(20, 4, 28, -2);
    ctx.stroke();
  } else if (mood === "happy") {
    ctx.strokeStyle = "#1E222B";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-29, 0);
    ctx.quadraticCurveTo(-20, -10, -11, 0);
    ctx.moveTo(11, 0);
    ctx.quadraticCurveTo(20, -10, 29, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#1E222B";
    ctx.beginPath();
    ctx.arc(-20, -2, 6.5, 0, Math.PI * 2);
    ctx.arc(20, -2, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-18, -4.5, 2.3, 0, Math.PI * 2);
    ctx.arc(22, -4.5, 2.3, 0, Math.PI * 2);
    ctx.fill();

    if (mood === "sad") {
      const tearY = (t * 35) % 18;
      ctx.fillStyle = "#60A5FA";
      ctx.beginPath();
      ctx.arc(-26, 8 + tearY * 0.4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = "#1E222B";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (mood === "sad" || mood === "exhausted") {
    ctx.moveTo(-30, -12);
    ctx.lineTo(-11, -17);
    ctx.moveTo(11, -17);
    ctx.lineTo(30, -12);
  } else if (mood === "focused") {
    ctx.moveTo(-30, -16);
    ctx.lineTo(-11, -13);
    ctx.moveTo(11, -13);
    ctx.lineTo(30, -16);
  } else {
    ctx.moveTo(-30, -15);
    ctx.quadraticCurveTo(-20, -20, -11, -15);
    ctx.moveTo(11, -15);
    ctx.quadraticCurveTo(20, -20, 30, -15);
  }
  ctx.stroke();

  ctx.strokeStyle = "#7C2D12";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  if (mood === "happy") {
    ctx.fillStyle = "#991B1B";
    ctx.moveTo(-18, 18);
    ctx.quadraticCurveTo(0, 36, 18, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-10, 19, 20, 4);
  } else if (mood === "sad" || mood === "exhausted") {
    ctx.moveTo(-13, 25);
    ctx.quadraticCurveTo(0, 16, 13, 25);
    ctx.stroke();
  } else if (mood === "focused") {
    ctx.moveTo(-10, 21);
    ctx.quadraticCurveTo(0, 24, 10, 21);
    ctx.stroke();
  } else {
    ctx.moveTo(-13, 19);
    ctx.quadraticCurveTo(0, 28, 13, 19);
    ctx.stroke();
  }

  if (graduationCap) {
    ctx.save();
    ctx.translate(0, -58);
    ctx.fillStyle = "#111827";
    roundRect(ctx, -32, -8, 64, 18, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(62, -10);
    ctx.lineTo(0, 6);
    ctx.lineTo(-62, -10);
    ctx.closePath();
    ctx.fillStyle = "#1F2937";
    ctx.fill();
    ctx.strokeStyle = BRAND.yellow;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = BRAND.yellow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(44, -6);
    ctx.lineTo(47, 16 + Math.sin(t * 6) * 2);
    ctx.stroke();
    ctx.fillStyle = BRAND.yellow;
    ctx.beginPath();
    ctx.arc(47, 18 + Math.sin(t * 6) * 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

export function drawMentor(ctx, { x, y, scale = 1, t = 0 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const breath = Math.sin(t * 2.8 + 1) * 2;
  const armPoint = Math.sin(t * 4) * 0.08;

  ctx.fillStyle = BRAND.blue;
  roundRect(ctx, -50, 14 + breath * 0.5, 100, 112, 30);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(-18, 14);
  ctx.lineTo(18, 14);
  ctx.lineTo(0, 56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = BRAND.yellow;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, 16);
  ctx.lineTo(0, 62);
  ctx.lineTo(16, 16);
  ctx.stroke();

  ctx.save();
  ctx.translate(-48, 34);
  ctx.rotate(1.15 + armPoint);
  ctx.fillStyle = BRAND.blue;
  roundRect(ctx, -12, 0, 24, 68, 12);
  ctx.fill();
  ctx.fillStyle = "#E8B794";
  ctx.beginPath();
  ctx.arc(0, 70, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(0, -40 + breath);
  ctx.fillStyle = "#E8B794";
  roundRect(ctx, -42, -46, 84, 88, 38);
  ctx.fill();

  ctx.fillStyle = "#18181B";
  ctx.beginPath();
  ctx.arc(0, -24, 44, Math.PI, 0);
  ctx.fill();

  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 2.8;
  roundRect(ctx, -32, -12, 26, 18, 5);
  ctx.stroke();
  roundRect(ctx, 6, -12, 26, 18, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.lineTo(6, -3);
  ctx.stroke();

  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.arc(-19, -3, 4.2, 0, Math.PI * 2);
  ctx.arc(19, -3, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#7C2D12";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, 16);
  ctx.quadraticCurveTo(0, 25, 12, 16);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawSubtitle(ctx, text, { width, height, alpha = 1 }) {
  if (!text || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.font = "bold 23px 'Segoe UI', Arial, sans-serif";
  const maxWidth = width - 160;
  const words = text.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineHeight = 32;
  const boxH = lines.length * lineHeight + 24;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const boxW = Math.min(width - 80, widest + 56);
  const boxX = (width - boxW) / 2;
  const boxY = height - boxH - 22;

  ctx.fillStyle = "rgba(8, 10, 18, 0.86)";
  roundRect(ctx, boxX, boxY, boxW, boxH, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 230, 0, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, boxY + 12 + lineHeight * (idx + 0.5));
  });

  ctx.restore();
}

export function drawCornerBadge(ctx, logoWhite, { alpha = 0.92 }) {
  if (!logoWhite) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(8, 36, 186, 0.9)";
  roundRect(ctx, 26, 22, 224, 52, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const aspect = logoWhite.width / logoWhite.height;
  const lh = 28;
  const lw = lh * aspect;
  ctx.drawImage(logoWhite, 26 + (224 - lw) / 2, 22 + (52 - lh) / 2, lw, lh);
  ctx.restore();
}

/**
 * SCENE 1: Terpuruk Setelah Puluhan Kegagalan (Rainy night + flatline score + Raka slumped)
 */
export function renderSceneStruggle(ctx, { width, height, progress, localTime, assets }) {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#0B1120");
  bg.addColorStop(1, "#181826");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Rain outside
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 45; i++) {
    const rx = ((i * 97 + localTime * 120) % (width + 100)) - 50;
    const ry = ((i * 73 + localTime * 500) % (height + 80)) - 40;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 10, ry + 32);
    ctx.stroke();
  }

  // Desk & lamp glow
  const lampGrad = ctx.createRadialGradient(210, 190, 10, 320, 420, 400);
  lampGrad.addColorStop(0, "rgba(255, 224, 130, 0.16)");
  lampGrad.addColorStop(1, "rgba(255, 224, 130, 0)");
  ctx.fillStyle = lampGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#292524";
  ctx.fillRect(0, 470, width, height - 470);
  ctx.fillStyle = "#44403C";
  ctx.fillRect(0, 470, width, 12);

  // Stack of worn books
  [
    { w: 150, h: 26, c: "#2563EB", y: 444 },
    { w: 138, h: 24, c: "#B45309", y: 420 },
    { w: 126, h: 22, c: "#475569", y: 398 },
  ].forEach((b) => {
    ctx.fillStyle = b.c;
    roundRect(ctx, 130, b.y, b.w, b.h, 5);
    ctx.fill();
  });

  // Exhausted Raka
  drawRaka(ctx, {
    x: 380,
    y: 350,
    scale: 1.05,
    mood: "exhausted",
    t: localTime,
    shirtColor: "#475569",
  });

  // Flatline score chart on right
  const cardIn = easeOutCubic(clamp(progress / 0.25));
  ctx.save();
  ctx.translate(860, 290);
  ctx.globalAlpha = cardIn;

  ctx.fillStyle = "#111827";
  roundRect(ctx, -290, -170, 580, 330, 20);
  ctx.fill();
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#CBD5E1";
  ctx.font = "bold 19px 'Segoe UI', Arial";
  ctx.textAlign = "left";
  ctx.fillText("RIWAYAT SKOR TRYOUT MANDIRI", -255, -126);

  ctx.strokeStyle = "#10B981";
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-250, -35);
  ctx.lineTo(250, -35);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#10B981";
  ctx.font = "bold 14px 'Segoe UI', Arial";
  ctx.fillText("Target PTN Impian (650+)", 65, -45);

  const pts = [
    [-230, 72],
    [-115, 60],
    [0, 78],
    [115, 66],
    [230, 70],
  ];
  ctx.strokeStyle = BRAND.red;
  ctx.lineWidth = 5;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();
  pts.forEach(([px, py]) => {
    ctx.fillStyle = BRAND.red;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#FCA5A5";
  ctx.font = "bold 24px 'Segoe UI', Arial";
  ctx.textAlign = "center";
  ctx.fillText("MENTOK DI ~410 • HAMPIR MENYERAH", 0, 128);
  ctx.restore();

  drawCornerBadge(ctx, assets.logoWhite, { alpha: 0.85 });
}

/**
 * SCENE 2: Titik Balik — Menemukan BRITS Indonesia
 */
export function renderSceneTurningPoint(ctx, { width, height, progress, localTime, assets }) {
  const sweep = easeInOutCubic(clamp(progress / 0.35));

  // Dark background transitioning to BRITS Royal Blue
  ctx.fillStyle = "#0B1120";
  ctx.fillRect(0, 0, width, height);

  // Expanding circle of BRITS Royal Blue
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, sweep * 950, 0, Math.PI * 2);
  ctx.fillStyle = BRAND.blue;
  ctx.fill();
  ctx.restore();

  // Subtle yellow rays
  if (sweep > 0.4) {
    ctx.save();
    ctx.globalAlpha = (sweep - 0.4) * 0.25;
    ctx.translate(width / 2, 230);
    ctx.rotate(localTime * 0.25);
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.fillStyle = BRAND.yellow;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-28, -700);
      ctx.lineTo(28, -700);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Official BRITS Logo reveal
  if (assets.logoWhite) {
    const logoPop = easeOutBack(clamp((progress - 0.18) / 0.28));
    ctx.save();
    ctx.translate(width / 2, 210);
    ctx.scale(logoPop, logoPop);
    const lh = 92;
    const lw = lh * (assets.logoWhite.width / assets.logoWhite.height);
    ctx.drawImage(assets.logoWhite, -lw / 2, -lh / 2, lw, lh);
    ctx.restore();
  }

  // Yellow badge
  const pillPop = easeOutBack(clamp((progress - 0.38) / 0.24));
  ctx.save();
  ctx.translate(width / 2, 330);
  ctx.scale(pillPop, pillPop);
  ctx.fillStyle = BRAND.yellow;
  roundRect(ctx, -290, -32, 580, 64, 32);
  ctx.fill();
  ctx.fillStyle = BRAND.blueDark;
  ctx.font = "bold 28px 'Segoe UI', Arial";
  ctx.textAlign = "center";
  ctx.fillText("TITIK BALIK: BELAJAR INTENSIF", 0, 10);
  ctx.restore();

  // Raka looking hopeful & energized
  const rakaUp = easeOutBack(clamp((progress - 0.25) / 0.3));
  drawRaka(ctx, {
    x: width / 2,
    y: lerp(650, 485, rakaUp),
    scale: 1.0,
    mood: "hopeful",
    t: localTime,
    shirtColor: BRAND.yellow,
  });
}

/**
 * SCENE 3: Proses Belajar Intensif di BRITS (Mentor + Whiteboard + Skor Naik!)
 */
export function renderSceneLearning(ctx, { width, height, progress, localTime, assets }) {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, BRAND.blue);
  bg.addColorStop(1, BRAND.blueDark);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < width; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 0; gy < height; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  if (assets.logoWhite) {
    ctx.save();
    ctx.translate(width / 2, 52);
    const lh = 40;
    const lw = lh * (assets.logoWhite.width / assets.logoWhite.height);
    ctx.drawImage(assets.logoWhite, -lw / 2, -lh / 2, lw, lh);
    ctx.restore();
  }

  const boardIn = easeOutCubic(clamp(progress / 0.2));
  ctx.save();
  ctx.translate(450, 315);
  ctx.scale(boardIn, boardIn);

  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, -350, -195, 700, 370, 24);
  ctx.fill();
  ctx.strokeStyle = BRAND.yellow;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = BRAND.yellow;
  roundRect(ctx, -310, -165, 355, 42, 21);
  ctx.fill();
  ctx.fillStyle = BRAND.blueDark;
  ctx.font = "bold 18px 'Segoe UI', Arial";
  ctx.textAlign = "left";
  ctx.fillText("STRATEGI LULUS PTN • BRITS", -286, -138);

  const pills = [
    { y: -92, title: "✓  Bedah Materi UTBK dari Akar", delay: 0.15 },
    { y: -32, title: "✓  Strategi Jawab Cepat Soal HOTS", delay: 0.35 },
    { y: 28, title: "✓  Mentoring & Evaluasi Progres Rutin", delay: 0.55 },
  ];
  pills.forEach((p) => {
    const pAlpha = clamp((progress - p.delay) / 0.14);
    if (pAlpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = pAlpha;
    ctx.fillStyle = "#EFF6FF";
    roundRect(ctx, -310, p.y, 410, 46, 12);
    ctx.fill();
    ctx.fillStyle = BRAND.blue;
    ctx.font = "bold 18px 'Segoe UI', Arial";
    ctx.fillText(p.title, -290, p.y + 29);
    ctx.restore();
  });

  // Rising Score Graph
  ctx.fillStyle = "#F8FAFC";
  roundRect(ctx, 120, -155, 200, 295, 16);
  ctx.fill();
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = BRAND.blueDark;
  ctx.font = "bold 16px 'Segoe UI', Arial";
  ctx.textAlign = "center";
  ctx.fillText("PROGRES TRYOUT", 220, -124);

  const growth = easeOutCubic(clamp((progress - 0.18) / 0.72));
  const currentScore = Math.round(lerp(412, 738, growth));
  const bars = [
    { x: 148, h: 52, c: "#94A3B8" },
    { x: 185, h: 52 + 58 * clamp(growth * 2), c: "#60A5FA" },
    { x: 222, h: 52 + 112 * clamp(growth * 1.4), c: BRAND.blueLight },
    { x: 259, h: 52 + 152 * growth, c: BRAND.green },
  ];
  bars.forEach((b) => {
    ctx.fillStyle = b.c;
    roundRect(ctx, b.x, 85 - b.h, 24, b.h, 6);
    ctx.fill();
  });

  ctx.fillStyle = growth > 0.65 ? BRAND.greenDark : BRAND.blue;
  ctx.font = "bold 28px 'Segoe UI', Arial";
  ctx.fillText(`SKOR: ${currentScore}`, 220, 124);

  ctx.restore();

  drawMentor(ctx, { x: 920, y: 375, scale: 1.0, t: localTime });
  drawRaka(ctx, {
    x: 1110,
    y: 385,
    scale: 0.96,
    mood: "focused",
    t: localTime,
    shirtColor: BRAND.yellow,
  });
}

/**
 * SCENE 4: Hari Pengumuman — Dari Layar Merah Berubah Hijau! (Lolos PTN Impian)
 */
export function renderSceneVictory(ctx, { width, height, progress, localTime, assets }) {
  const revealed = progress > 0.36;

  const bg = ctx.createRadialGradient(width / 2, height / 2, 60, width / 2, height / 2, 820);
  if (revealed) {
    bg.addColorStop(0, "#1D4ED8");
    bg.addColorStop(1, "#041470");
  } else {
    bg.addColorStop(0, "#240C14");
    bg.addColorStop(1, "#080A12");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (revealed) {
    ctx.save();
    ctx.translate(width / 2, height / 2 - 20);
    ctx.rotate(localTime * 0.3);
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.fillStyle = "rgba(255, 230, 0, 0.08)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-40, -900);
      ctx.lineTo(40, -900);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const burstTime = progress - 0.36;
    const colors = [BRAND.yellow, "#FFFFFF", "#34D399", "#60A5FA", "#F472B6"];
    for (let i = 0; i < 80; i++) {
      const angle = ((i * 137.5) % 360) * (Math.PI / 180);
      const speed = 180 + (i % 7) * 95;
      const cx = width / 2 + Math.cos(angle) * speed * burstTime * 2.2;
      const cy = height / 2 - 40 + Math.sin(angle) * speed * burstTime * 2.0 + burstTime * burstTime * 500;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(localTime * 5 + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-7, -4, 14, 8);
      ctx.restore();
    }
  }

  // SNBT Result Portal Card turning from Red/Dark waiting -> Vibrant Green!
  const cardScale = revealed
    ? easeOutBack(clamp((progress - 0.36) / 0.16))
    : 0.96 + Math.sin(localTime * 14) * 0.02;

  ctx.save();
  ctx.translate(450, 290);
  ctx.scale(cardScale, cardScale);

  ctx.fillStyle = revealed ? "#FFFFFF" : "#111827";
  roundRect(ctx, -295, -165, 590, 325, 24);
  ctx.fill();
  ctx.strokeStyle = revealed ? BRAND.yellow : BRAND.red;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.textAlign = "center";
  if (!revealed) {
    ctx.fillStyle = "#FCA5A5";
    ctx.font = "bold 22px 'Segoe UI', Arial";
    ctx.fillText("PORTAL PENGUMUMAN SNBT", 0, -52);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 28px 'Segoe UI', Arial";
    ctx.fillText("Membuka Hasil Terbaru...", 0, 4);

    // Animated button being clicked
    const btnScale = progress > 0.25 ? 0.92 : 1.0;
    ctx.save();
    ctx.translate(0, 74);
    ctx.scale(btnScale, btnScale);
    ctx.fillStyle = BRAND.blueLight;
    roundRect(ctx, -135, -24, 270, 48, 24);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 18px 'Segoe UI', Arial";
    ctx.fillText("LIHAT HASIL SELEKSI", 0, 7);
    ctx.restore();
  } else {
    ctx.fillStyle = BRAND.green;
    roundRect(ctx, -265, -135, 530, 68, 14);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 27px 'Segoe UI', Arial";
    ctx.fillText("SELAMAT! ANDA DINYATAKAN LULUS", 0, -92);

    ctx.fillStyle = BRAND.blueDark;
    ctx.font = "bold 35px 'Segoe UI', Arial";
    ctx.fillText("LOLOS PTN TOP IMPIAN!", 0, 2);

    ctx.fillStyle = BRAND.yellow;
    roundRect(ctx, -235, 42, 470, 56, 28);
    ctx.fill();
    ctx.fillStyle = BRAND.blueDark;
    ctx.font = "bold 23px 'Segoe UI', Arial";
    ctx.fillText("SKOR UTBK: 738 • RESMI DITERIMA!", 0, 78);
  }
  ctx.restore();

  const jumpY = revealed ? Math.abs(Math.sin(localTime * 7)) * -26 : 0;
  drawRaka(ctx, {
    x: 985,
    y: 365 + jumpY,
    scale: 1.15,
    mood: revealed ? "happy" : "hopeful",
    t: localTime,
    shirtColor: BRAND.blueLight,
    graduationCap: revealed,
    armsUp: revealed ? easeOutBack(clamp((progress - 0.36) / 0.18)) : 0,
  });

  drawCornerBadge(ctx, assets.logoWhite, { alpha: 0.92 });
}

/**
 * SCENE 5: Outro / Official BRITS Indonesia Brand End-Card
 */
export function renderSceneOutro(ctx, { width, height, progress, localTime, assets }) {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, BRAND.blue);
  bg.addColorStop(1, BRAND.blueDark);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255, 230, 0, 0.08)";
  ctx.beginPath();
  ctx.arc(160, 140, 220 + Math.sin(localTime * 2) * 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(width - 140, height - 140, 260, 0, Math.PI * 2);
  ctx.fill();

  const enter = easeOutBack(clamp(progress / 0.25));

  if (assets.logoWhite) {
    ctx.save();
    ctx.translate(width / 2, 125);
    ctx.scale(enter, enter);
    const lh = 68;
    const lw = lh * (assets.logoWhite.width / assets.logoWhite.height);
    ctx.drawImage(assets.logoWhite, -lw / 2, -lh / 2, lw, lh);
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = easeOutCubic(clamp(progress / 0.3));
  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 46px 'Segoe UI', Arial";
  ctx.fillText("Siap Masuk PTN TOP Impian?", width / 2, 228);

  ctx.fillStyle = BRAND.yellow;
  roundRect(ctx, width / 2 - 290, 258, 580, 56, 28);
  ctx.fill();
  ctx.fillStyle = BRAND.blueDark;
  ctx.font = "bold 26px 'Segoe UI', Arial";
  ctx.fillText("Bersama BRITS Belajar Intensif", width / 2, 295);

  const cards = [
    { x: width / 2 - 360, title: "Kedokteran", sub: "Reguler & IUP" },
    { x: width / 2, title: "Teknik & Favorit", sub: "PTN Top Indonesia" },
    { x: width / 2 + 360, title: "Sekolah Kedinasan", sub: "8 Instansi / Lembaga" },
  ];
  cards.forEach((c, idx) => {
    const cardPop = easeOutBack(clamp((progress - 0.14 - idx * 0.08) / 0.2));
    ctx.save();
    ctx.translate(c.x, 398);
    ctx.scale(cardPop, cardPop);
    ctx.fillStyle = "#FFFFFF";
    roundRect(ctx, -160, -52, 320, 104, 20);
    ctx.fill();
    ctx.fillStyle = BRAND.yellow;
    roundRect(ctx, -160, 42, 320, 10, 5);
    ctx.fill();

    ctx.fillStyle = BRAND.blue;
    ctx.font = "bold 23px 'Segoe UI', Arial";
    ctx.fillText(c.title, 0, -6);
    ctx.fillStyle = "#475569";
    ctx.font = "bold 17px 'Segoe UI', Arial";
    ctx.fillText(c.sub, 0, 24);
    ctx.restore();
  });

  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, width / 2 - 430, 488, 860, 54, 16);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 20px 'Segoe UI', Arial";
  ctx.fillText("britseducenter.com   •   WA 0857 7700 8985   •   @britseducenter   •   #SuksesBersama", width / 2, 522);

  ctx.restore();
}
