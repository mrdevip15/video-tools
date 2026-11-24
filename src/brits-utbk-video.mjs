import { createCanvas, loadImage } from "@napi-rs/canvas";
import { spawn, execFileSync } from "child_process";
import { createHash } from "crypto";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { synthesizeSpeechToFile } from "./elevenlabs-tts.mjs";
import {
  drawSubtitle,
  renderIntroMontage,
  renderSceneStruggle,
  renderSceneTurningPoint,
  renderSceneLearning,
  renderSceneVictory,
  renderSceneOutro,
} from "./brits-scenes.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;

const SCENES = [
  {
    id: "intro_montage",
    narration:
      "Sekali gagal, sakit. Dua kali, masih wajar. Tapi gimana rasanya kalau puluhan kali mencoba, hasilnya tetap merah?",
    render: renderIntroMontage,
    minDuration: 6.5,
  },
  {
    id: "scene_struggle",
    narration:
      "Ini Raka. Belajar sendirian tiap malam, ikut puluhan tryout dan ujian mandiri, tapi skornya terus mentok. Sampai rasanya, masuk PTN impian cuma angan-angan.",
    render: renderSceneStruggle,
    minDuration: 6.0,
  },
  {
    id: "scene_turning",
    narration:
      "Sampai akhirnya, Raka mengambil satu keputusan berani: bergabung bimbingan belajar intensif di BRITS Indonesia.",
    render: renderSceneTurningPoint,
    minDuration: 5.0,
  },
  {
    id: "scene_learning",
    narration:
      "Di BRITS, semuanya berubah. Materi UTBK dibedah dari akar, strategi jawab cepat diajarkan, dan mentor selalu membimbing setiap progresnya.",
    render: renderSceneLearning,
    minDuration: 6.0,
  },
  {
    id: "scene_victory",
    narration:
      "Saat hari pengumuman SNBT tiba, jantung berdegup kencang. Dan akhirnya, layar yang dulu selalu merah... kini berubah hijau! Raka resmi lulus di PTN impian!",
    render: renderSceneVictory,
    minDuration: 6.5,
  },
  {
    id: "scene_outro",
    narration:
      "Puluhan kali gagal hanya butuh satu kali berhasil. Siap masuk PTN TOP impianmu? Yuk gabung bersama BRITS Indonesia. Sukses bersama!",
    render: renderSceneOutro,
    minDuration: 5.5,
  },
];

function getAudioDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf-8" }
  );
  return parseFloat(out.trim());
}

/**
 * Synthesize dynamic emotional soundtrack + rapid intro tension ticks in PCM WAV
 */
function generateAmbientBgmWav(outputPath, totalDuration, timeline) {
  const sampleRate = 44100;
  const numSamples = Math.floor(totalDuration * sampleRate);
  const buffer = Buffer.alloc(44 + numSamples * 4);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 4, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 4, 40);

  const sadChords = [
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
    [196.0, 246.94, 293.66], // G
    [164.81, 196.0, 246.94], // Em
  ];
  const brightChords = [
    [261.63, 329.63, 392.0], // C
    [196.0, 246.94, 293.66], // G
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
  ];

  const introEnd = timeline[0].end;
  const turnPoint = timeline[2].start; // Scene Turning Point start
  const victoryReveal = timeline[4].start + timeline[4].sceneDur * 0.36;

  // Precompute rapid cut timestamps matching intro montage acceleration
  const cutTimes = [];
  const totalShots = 28;
  for (let s = 0; s < totalShots; s++) {
    const norm = Math.pow(s / totalShots, 1 / 1.15) * 0.94;
    cutTimes.push(norm * introEnd);
  }

  let cutPtr = 0;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const isBright = t >= turnPoint;
    const chords = isBright ? brightChords : sadChords;
    const chordIdx = Math.floor(t / 2.4) % chords.length;
    const chordLocal = t % 2.4;
    const chord = chords[chordIdx];

    const env = Math.min(1, chordLocal / 0.14) * Math.exp(-chordLocal * 0.65);

    let sample = 0;
    for (let n = 0; n < chord.length; n++) {
      const freq = chord[n];
      sample += Math.sin(2 * Math.PI * freq * t) * 0.33;
      sample += Math.sin(2 * Math.PI * (freq * 2) * t) * 0.08;
    }

    // Crisp subtle tension ticks during intro failure montage
    if (t < introEnd) {
      while (cutPtr + 1 < cutTimes.length && t >= cutTimes[cutPtr + 1]) {
        cutPtr++;
      }
      const dtCut = t - cutTimes[cutPtr];
      if (dtCut >= 0 && dtCut < 0.07) {
        const tickEnv = Math.exp(-dtCut * 65);
        sample += Math.sin(2 * Math.PI * (140 - dtCut * 900) * dtCut) * 0.55 * tickEnv;
      }
    }

    // Bright arpeggio sparkle in BRITS scenes
    if (isBright) {
      const arpNote = chord[Math.floor(t * 2.5) % chord.length] * 2;
      const arpLocal = (t * 2.5) % 1;
      const arpEnv = Math.exp(-arpLocal * 4.5);
      sample += Math.sin(2 * Math.PI * arpNote * t) * 0.18 * arpEnv;
    }

    // Celebratory chime swell at victory reveal!
    const dtVic = t - victoryReveal;
    if (dtVic >= 0 && dtVic < 1.8) {
      const swell = Math.exp(-dtVic * 2.2);
      sample +=
        (Math.sin(2 * Math.PI * 523.25 * dtVic) +
          Math.sin(2 * Math.PI * 659.25 * dtVic) +
          Math.sin(2 * Math.PI * 783.99 * dtVic) +
          Math.sin(2 * Math.PI * 1046.5 * dtVic)) *
        0.14 *
        swell;
    }

    const masterFade =
      Math.min(1, t / 0.6) * Math.min(1, Math.max(0, (totalDuration - t) / 1.5));

    const val = Math.max(-1, Math.min(1, sample * env * masterFade * 0.22));
    const intVal = Math.round(val * 32767);
    const offset = 44 + i * 4;
    buffer.writeInt16LE(intVal, offset);
    buffer.writeInt16LE(intVal, offset + 2);
  }

  writeFileSync(outputPath, buffer);
  return outputPath;
}

async function main() {
  const outDir = path.join(ROOT_DIR, "out");
  const audioDir = path.join(outDir, "audio");
  mkdirSync(audioDir, { recursive: true });

  console.log("=== Step 1: Generating ElevenLabs Indonesian Voiceover ===");
  const audioClips = [];

  for (let i = 0; i < SCENES.length; i++) {
    const scene = SCENES[i];
    const hash = createHash("sha256").update(scene.narration).digest("hex").slice(0, 8);
    const mp3Path = path.join(audioDir, `${scene.id}_${hash}.mp3`);

    if (existsSync(mp3Path)) {
      console.log(`[Cache hit] ${scene.id}: ${path.basename(mp3Path)}`);
    } else {
      console.log(`[ElevenLabs TTS] Synthesizing ${scene.id}...`);
      await synthesizeSpeechToFile({
        text: scene.narration,
        outputPath: mp3Path,
        voiceId: "JBFqnCBsd6RMkjVDRZzb", // George (narrative)
        modelId: "eleven_v4",
        languageCode: "id",
        previousText: i > 0 ? SCENES[i - 1].narration : undefined,
        nextText: i < SCENES.length - 1 ? SCENES[i + 1].narration : undefined,
      });
      console.log(`[ElevenLabs TTS] Saved ${path.basename(mp3Path)}`);
    }

    const audioDur = getAudioDuration(mp3Path);
    const sceneDur = Math.max(scene.minDuration, audioDur + 0.85);
    audioClips.push({ ...scene, mp3Path, audioDur, sceneDur });
    console.log(`  -> ${scene.id}: voice=${audioDur.toFixed(2)}s, scene=${sceneDur.toFixed(2)}s`);
  }

  let cursor = 0;
  const timeline = audioClips.map((clip) => {
    const start = cursor;
    const end = cursor + clip.sceneDur;
    cursor = end;
    return { ...clip, start, end };
  });
  const totalDuration = cursor;
  const totalFrames = Math.ceil(totalDuration * FPS);
  console.log(`Total video duration: ${totalDuration.toFixed(2)}s (${totalFrames} frames @ ${FPS}fps)`);

  const logoWhitePath = path.join(ROOT_DIR, "assets", "brits", "brits-logo-white.png");
  const logoWhite = existsSync(logoWhitePath) ? await loadImage(logoWhitePath) : null;
  const assets = { logoWhite };

  console.log("=== Step 2: Generating Dynamic Soundtrack & SFX ===");
  const bgmPath = path.join(audioDir, "bgm.wav");
  generateAmbientBgmWav(bgmPath, totalDuration, timeline);

  console.log("=== Step 3: Rendering 2D Animation Frames ===");
  const silentVideoPath = path.join(outDir, "brits_utbk_silent.mp4");
  const finalVideoPath = path.join(outDir, "brits_utbk_story.mp4");

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");

  await new Promise((resolve, reject) => {
    const ffmpeg = spawn(
      "ffmpeg",
      [
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-r",
        String(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "medium",
        "-crf",
        "19",
        silentVideoPath,
      ],
      { stdio: ["pipe", "inherit", "inherit"] }
    );

    ffmpeg.on("error", reject);
    ffmpeg.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg video render failed with code ${code}`));
    });

    (async () => {
      try {
        for (let frame = 0; frame < totalFrames; frame++) {
          const globalTime = frame / FPS;
          const active =
            timeline.find((s) => globalTime >= s.start && globalTime < s.end) ||
            timeline[timeline.length - 1];

          const localTime = globalTime - active.start;
          const progress = Math.min(1, Math.max(0, localTime / active.sceneDur));

          ctx.clearRect(0, 0, WIDTH, HEIGHT);
          active.render(ctx, {
            width: WIDTH,
            height: HEIGHT,
            progress,
            localTime,
            globalTime,
            assets,
          });

          const subAlpha =
            localTime < 0.2
              ? localTime / 0.2
              : localTime > active.audioDur + 0.35
                ? Math.max(0, 1 - (localTime - (active.audioDur + 0.35)) / 0.3)
                : 1;
          drawSubtitle(ctx, active.narration, { width: WIDTH, height: HEIGHT, alpha: subAlpha });

          // Quick punchy cut from intro into scene 1, smooth fade elsewhere
          const fadeInDur = active.id === "intro_montage" ? 0.15 : 0.28;
          const fadeOutDur = active.id === "intro_montage" ? 0.2 : 0.28;
          let fadeOverlay = 0;
          if (localTime < fadeInDur) {
            fadeOverlay = 1 - localTime / fadeInDur;
          } else if (active.sceneDur - localTime < fadeOutDur) {
            fadeOverlay = 1 - (active.sceneDur - localTime) / fadeOutDur;
          }
          if (fadeOverlay > 0) {
            ctx.fillStyle = `rgba(6, 10, 24, ${fadeOverlay * 0.85})`;
            ctx.fillRect(0, 0, WIDTH, HEIGHT);
          }

          if (frame % 90 === 0) {
            console.log(`  Rendered frame ${frame}/${totalFrames} (${Math.round((frame / totalFrames) * 100)}%)`);
          }

          const png = canvas.toBuffer("image/png");
          if (!ffmpeg.stdin.write(png)) {
            await new Promise((r) => ffmpeg.stdin.once("drain", r));
          }
        }
        ffmpeg.stdin.end();
      } catch (err) {
        ffmpeg.stdin.destroy();
        reject(err);
      }
    })();
  });

  console.log("=== Step 4: Mixing Voiceover + Soundtrack into Final MP4 ===");
  const ffmpegInputs = ["-y", "-i", silentVideoPath, "-i", bgmPath];
  const filterParts = ["[1:a]volume=0.45[bgm]"];
  const mixInputs = ["[bgm]"];

  timeline.forEach((clip, idx) => {
    ffmpegInputs.push("-i", clip.mp3Path);
    const inputIdx = idx + 2;
    const delayMs = Math.round((clip.start + 0.18) * 1000);
    filterParts.push(`[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=1.35[v${idx}]`);
    mixInputs.push(`[v${idx}]`);
  });

  filterParts.push(
    `${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=2,dynaudnorm=f=150:g=15[aout]`
  );

  execFileSync(
    "ffmpeg",
    [
      ...ffmpegInputs,
      "-filter_complex",
      filterParts.join(";"),
      "-map",
      "0:v",
      "-map",
      "[aout]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-shortest",
      "-movflags",
      "+faststart",
      finalVideoPath,
    ],
    { stdio: "inherit" }
  );

  console.log(`\n[SUCCESS] Final 2D animation video ready at:\n${finalVideoPath}`);
}

main().catch((err) => {
  console.error("Failed to create BRITS UTBK story video:", err);
  process.exit(1);
});
