import { createClient, writeAudioStreamToFile } from "./elevenlabs-tts.mjs";

/**
 * Generate a sound effect from a text description using ElevenLabs SFX v3.
 *
 * @param {object} options
 * @param {string} options.text - Specific description of the sound effect
 * @param {string} options.outputPath - Destination .mp3 file path
 * @param {string} [options.modelId="eleven_text_to_sound_v3"] - SFX model ID
 * @param {number} [options.durationSeconds] - Duration in seconds (0.5 - 30)
 * @param {number} [options.promptInfluence=0.6] - Prompt adherence (0 - 1)
 * @param {boolean} [options.loop=false] - Generate seamlessly looping audio
 * @param {string} [options.outputFormat="mp3_44100_128"] - Output audio format
 */
export async function generateSoundEffectToFile({
  text,
  outputPath,
  modelId = "eleven_text_to_sound_v3",
  durationSeconds,
  promptInfluence = 0.6,
  loop = false,
  outputFormat = "mp3_44100_128",
}) {
  const client = createClient();

  const request = {
    text,
    modelId,
    promptInfluence,
    loop,
    outputFormat,
  };

  if (durationSeconds != null) {
    request.durationSeconds = durationSeconds;
  }

  const audio = await client.textToSoundEffects.convert(request);
  return writeAudioStreamToFile(audio, outputPath);
}
