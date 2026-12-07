import { createHash } from "crypto";
import { existsSync, mkdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  createClient,
  synthesizeSpeechToFile,
  writeAudioStreamToFile,
} from "./elevenlabs-tts.mjs";
import { generateSoundEffectToFile } from "./elevenlabs-sfx.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const OUT_AUDIO_DIR = path.join(ROOT_DIR, "out", "utbk-science-short", "audio");
const OUT_SFX_DIR = path.join(OUT_AUDIO_DIR, "sfx");

export const DEFAULT_VOICE_ID = "plgKUYgnlZ1DCNh54DwJ"; // Dakocan - Young Male Indonesian

export const VO_SEGMENTS = [
  {
    id: "01_hook",
    text: "Kamu kira masih bisa pilih tes di kampus impian? Udah nggak bisa.",
  },
  {
    id: "02_snpmb",
    text: "Sejak SNBT 2026, lokasi tes ditentukan sistem. Kamu baru tahu tempatnya sekitar H minus 10.",
  },
  {
    id: "03_why",
    text: "Alasannya buat nutup celah joki yang dulu sengaja ditempatkan di pusat UTBK tertentu.",
  },
  {
    id: "04_pivot",
    text: "Begitu lokasi keluar, langsung lakukan 5 hal ini.",
  },
  {
    id: "05_maps",
    text: "Satu, cek rute dan waktu tempuh pas jam berangkat aslinya, jangan pas jalanan sepi.",
  },
  {
    id: "06_cities",
    text: "Dua, kalau lokasinya di luar kota, langsung amankan transport dan penginapan.",
  },
  {
    id: "07_docs",
    text: "Tiga, kartu peserta, identitas, surat keterangan kelas 12 kalau belum punya ijazah. Cek juga aturan pakaian.",
  },
  {
    id: "08_early",
    text: "Empat, rencanakan datang 60 menit lebih awal. Gedungnya asing, jadi kasih waktu buat nyari ruangan.",
  },
  {
    id: "09_cbt",
    text: "Lima, yang paling sering bikin blank itu suasana baru. Latih mentalmu dengan simulasi CBT.",
  },
  {
    id: "10_cta",
    text: "Tryout CBT BRITS, rasanya kayak hari H. Simpan video ini, dan tag temanmu yang masih ngira bisa pilih lokasi.",
  },
];

export const SFX_CUES = [
  {
    id: "01_alert_ping",
    text: "Sharp modern smartphone alert notification ping followed by a subtle cinematic sub-bass drop",
    durationSeconds: 1.0,
    promptInfluence: 0.7,
  },
  {
    id: "02_roulette_lock",
    text: "Fast digital slot-machine selection ticks slowing down and snapping into a crisp mechanical lock click",
    durationSeconds: 1.8,
    promptInfluence: 0.7,
  },
  {
    id: "03_stamp_thud",
    text: "Tight editorial whoosh transition into a firm rubber stamp thud impact",
    durationSeconds: 1.0,
    promptInfluence: 0.7,
  },
  {
    id: "04_whip_riser",
    text: "Snappy whip pan air whoosh with a short bright upward synth swell",
    durationSeconds: 0.8,
    promptInfluence: 0.7,
  },
  {
    id: "05_ui_pop",
    text: "Clean tactile UI bubble pop with subtle map pin chime",
    durationSeconds: 0.6,
    promptInfluence: 0.75,
  },
  {
    id: "07_check_tick",
    text: "Crisp paper folder rustle followed by a clean positive UI checkmark click",
    durationSeconds: 1.0,
    promptInfluence: 0.7,
  },
  {
    id: "08_clock_chime",
    text: "Sharp wristwatch tick-tock into a clean subtle glass notification chime",
    durationSeconds: 1.2,
    promptInfluence: 0.7,
  },
  {
    id: "09_cbt_typing",
    text: "Quiet focused computer lab mouse click and soft mechanical keyboard tap",
    durationSeconds: 1.2,
    promptInfluence: 0.7,
  },
  {
    id: "10_outro_resolve",
    text: "Warm modern uplifting synth chord resolve logo sting, clean and crisp",
    durationSeconds: 2.0,
    promptInfluence: 0.65,
  },
];

export async function generateBgmToFile({
  outputPath = path.join(OUT_AUDIO_DIR, "bgm_elevenlabs.mp3"),
  prompt = "Upbeat modern science explainer instrumental background music, crisp electronic pluck synth, subtle driving tech percussion groove, curious and motivating energy, clean studio mix, strictly instrumental with no vocals and no lyrics",
  musicLengthMs = 75000,
} = {}) {
  if (existsSync(outputPath)) {
    console.log(`[bgm] cache hit: ${path.basename(outputPath)}`);
    return outputPath;
  }
  const client = createClient();
  console.log("[bgm] composing instrumental BGM with ElevenLabs music_v2_5...");
  const audio = await client.music.compose({
    prompt,
    musicLengthMs,
    modelId: "music_v2_5",
  });
  await writeAudioStreamToFile(audio, outputPath);
  console.log(`[bgm] saved ${path.basename(outputPath)}`);
  return outputPath;
}

export async function generateAllVideoAudio({ voiceId = DEFAULT_VOICE_ID } = {}) {
  mkdirSync(OUT_AUDIO_DIR, { recursive: true });
  mkdirSync(OUT_SFX_DIR, { recursive: true });

  const voFiles = [];
  for (let i = 0; i < VO_SEGMENTS.length; i++) {
    const seg = VO_SEGMENTS[i];
    const hash = createHash("sha256")
      .update(`${voiceId}:eleven_v4:${seg.text}`)
      .digest("hex")
      .slice(0, 8);
    const outputPath = path.join(OUT_AUDIO_DIR, `${seg.id}_v4_${hash}.mp3`);

    if (!existsSync(outputPath)) {
      console.log(`[vo] synthesizing ${seg.id} (${voiceId})...`);
      await synthesizeSpeechToFile({
        text: seg.text,
        outputPath,
        voiceId,
        modelId: "eleven_v4",
        languageCode: "id",
        previousText: i > 0 ? VO_SEGMENTS[i - 1].text : undefined,
        nextText: i < VO_SEGMENTS.length - 1 ? VO_SEGMENTS[i + 1].text : undefined,
      });
    }
    voFiles.push({ id: seg.id, outputPath });
  }

  const sfxFiles = [];
  for (const cue of SFX_CUES) {
    const outputPath = path.join(OUT_SFX_DIR, `${cue.id}.mp3`);
    if (!existsSync(outputPath)) {
      console.log(`[sfx] generating ${cue.id}...`);
      await generateSoundEffectToFile({
        text: cue.text,
        outputPath,
        modelId: "eleven_text_to_sound_v3",
        durationSeconds: cue.durationSeconds,
        promptInfluence: cue.promptInfluence,
      });
    }
    sfxFiles.push({ id: cue.id, outputPath });
  }

  const bgmPath = await generateBgmToFile();

  return { voFiles, sfxFiles, bgmPath };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  generateAllVideoAudio()
    .then(({ voFiles, sfxFiles, bgmPath }) => {
      console.log(`Ready: ${voFiles.length} VO clips, ${sfxFiles.length} SFX cues, BGM=${path.basename(bgmPath)}`);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
