import { decode, measure } from "@/lib/sound";
import { AUDIO, AUDIO_FORMATS, type Audio } from "@/lib/studio/guide";

// A sound made ready in the browser: an mp3 or m4a that's light enough stays
// as it is, anything else becomes an m4a. The encoder is only loaded here.
const BAD = `Không đọc được file này. Hãy dùng ${AUDIO_FORMATS}.`;

export async function makeAudio(
  file: File,
  kind: Audio,
  onProgress: (part: number) => void,
) {
  const out = await convert(file, kind, onProgress);
  // Heard as the site will, or it isn't sent
  const url = URL.createObjectURL(out);
  const { peak } = await decode(url, 8000)
    .then(measure)
    .catch(() => {
      throw new Error(BAD);
    })
    .finally(() => URL.revokeObjectURL(url));
  if (!peak) throw new Error("File này không có tiếng.");
  return out;
}

async function convert(
  file: File,
  kind: Audio,
  onProgress: (part: number) => void,
): Promise<Blob> {
  const { kb, seconds: most, bitrate } = AUDIO[kind];
  const mb = await import("mediabunny");
  const input = new mb.Input({
    source: new mb.BlobSource(file),
    formats: mb.ALL_FORMATS,
  });
  try {
    const track = await input.getPrimaryAudioTrack().catch(() => null);
    if (!track) throw new Error(BAD);
    const seconds = await track.computeDuration();
    if (seconds > most)
      throw new Error(
        most >= 60
          ? `File dài ${Math.floor(seconds / 60)} phút ${Math.round(seconds % 60)} giây. Hãy cắt còn tối đa ${most / 60} phút.`
          : `File dài ${Math.round(seconds)} giây. Hãy cắt còn tối đa ${most} giây.`,
      );
    const [format, codec, film] = await Promise.all([
      input.getFormat(),
      track.getCodec(),
      input.getPrimaryVideoTrack(),
    ]);
    const plays =
      (format === mb.MP3 && codec === "mp3") ||
      (format === mb.MP4 && codec === "aac" && !film);
    if (plays && file.size <= kb * 1024) return file;
    const target = new mb.BufferTarget();
    const run = await mb.Conversion.init({
      input,
      output: new mb.Output({
        format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }),
        target,
      }),
      video: { discard: true },
      audio: (_, n) =>
        n > 1
          ? { discard: true }
          : {
              codec: "aac",
              numberOfChannels: 2,
              sampleRate: 44100,
              quality: new mb.Quality({ bitrate }),
              forceTranscode: true,
            },
      showWarnings: false,
    });
    if (!run.isValid)
      throw new Error(
        "Trình duyệt này không nén được âm thanh. Hãy dùng Chrome bản mới.",
      );
    run.onProgress = onProgress;
    await run.execute();
    if (!target.buffer) throw new Error("Nén âm thanh không thành công.");
    return new Blob([target.buffer], { type: "audio/mp4" });
  } finally {
    input.dispose();
  }
}
