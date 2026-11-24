import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { createWriteStream, mkdirSync } from "fs";
import { dirname } from "path";
import { Readable } from "stream";
import { finished } from "stream/promises";

/**
 * Create an ElevenLabs client reading ELEVENLABS_API_KEY from the environment.
 */
export function createClient() {
  return new ElevenLabsClient();
}

/**
 * Convert text to speech and save as an audio file.
 * Defaults to eleven_v4 and George (pre-made voice compatible with all plans).
 *
 * @param {object} options
 * @param {string} options.text - Text to synthesize
 * @param {string} options.outputPath - Destination .mp3 file path
 * @param {string} [options.voiceId="JBFqnCBsd6RMkjVDRZzb"] - ElevenLabs voice ID
 * @param {string} [options.modelId="eleven_v4"] - Model ID
 * @param {string} [options.languageCode="id"] - ISO 639-1 language code
 * @param {string} [options.previousText] - Context from previous segment
 * @param {string} [options.nextText] - Context for next segment
 */
export async function synthesizeSpeechToFile({
  text,
  outputPath,
  voiceId = "JBFqnCBsd6RMkjVDRZzb",
  modelId = "eleven_v4",
  languageCode = "id",
  previousText,
  nextText,
}) {
  const client = createClient();
  mkdirSync(dirname(outputPath), { recursive: true });

  const request = {
    text,
    modelId,
    languageCode,
    voiceSettings: {
      stability: 0.55,
      similarityBoost: 0.78,
    },
  };

  if (previousText) request.previousText = previousText;
  if (nextText) request.nextText = nextText;

  const audio = await client.textToSpeech.convert(voiceId, request);
  const outStream = createWriteStream(outputPath);
  await finished(Readable.fromWeb(audio).pipe(outStream));
  return outputPath;
}
