import { UPLOAD_MAX, VIDEO_MAX } from "@/lib/studio/guide";

// A video made ready in the browser: cut to its frame, no sound, in the two
// sizes the site plays. (Nothing on the server could do it, and the original
// may be far too heavy to send.) The encoder is only loaded here.
export type VideoFacts = {
  width: number;
  height: number;
  seconds: number;
  fps: number;
};

export async function makeVideo(
  file: File,
  focus: { x: number; y: number },
  onProgress: (part: number) => void,
  sizes: [large: number, small: number],
  weights: [large: number, small: number], // KB
  ratio = 4 / 3,
) {
  if (typeof VideoEncoder === "undefined")
    throw new Error(
      "Trình duyệt này không nén được video. Hãy dùng Chrome bản mới.",
    );
  const mb = await import("mediabunny");
  const open = (from: Blob = file) =>
    new mb.Input({
      source: new mb.BlobSource(from),
      formats: mb.ALL_FORMATS,
    });
  const input = open();
  const track = await input.getPrimaryVideoTrack().catch(() => null);
  if (!track) throw new Error("Không đọc được video. Hãy xuất lại mp4 H.264.");
  const [width, height, seconds, stats] = await Promise.all([
    track.getDisplayWidth(),
    track.getDisplayHeight(),
    track.computeDuration(),
    track.computePacketStats(120),
  ]);
  input.dispose();
  const facts: VideoFacts = {
    width,
    height,
    seconds,
    fps: Math.round(stats.averagePacketRate),
  };
  if (seconds > VIDEO_MAX)
    throw new Error(
      `Video dài ${Math.round(seconds)} giây. Cắt còn dưới ${VIDEO_MAX} giây, tốt nhất 4–8 giây.`,
    );
  const even = (n: number) => Math.floor(n / 2) * 2;
  const w = even(Math.min(width, height * ratio));
  const h = even(Math.min(height, width / ratio));
  const crop = {
    left: Math.round((width - w) * focus.x),
    top: Math.round((height - h) * focus.y),
    width: w,
    height: h,
  };

  const out: { size: number; data: ArrayBuffer }[] = [];
  for (const [i, size] of sizes.entries()) {
    const kb = weights[i];
    const wide = Math.min(size, w); // (never enlarged)
    // The small one from the large one: far quicker than from the original
    const large = out[0] && new Blob([out[0].data]);
    // Its share of the weight, but no more than such a picture can use
    let bitrate = Math.min((kb * 8 * 1024 * 0.92) / seconds, size * 4500);
    for (let go = 0; ; go++) {
      const target = new mb.BufferTarget();
      const from = open(large);
      const run = await mb.Conversion.init({
        input: from,
        output: new mb.Output({
          format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }),
          target,
        }),
        video: (_, n) =>
          n > 1
            ? { discard: true }
            : {
                crop: large ? undefined : crop,
                width: wide,
                height: even(wide / ratio),
                fit: "fill",
                codec: "avc",
                quality: new mb.Quality({ bitrate: Math.round(bitrate) }),
                keyFrameInterval: 2,
                forceTranscode: true,
                allowTransformationMetadata: false,
              },
        audio: { discard: true },
        showWarnings: false,
      });
      if (!run.isValid)
        throw new Error(
          "Trình duyệt không đọc được kiểu nén của video này. Hãy xuất lại mp4 H.264.",
        );
      run.onProgress = (p) => onProgress((i + p) / sizes.length);
      await run.execute();
      from.dispose();
      const data = target.buffer;
      if (!data) throw new Error("Nén video không thành công.");
      const most = Math.min(kb * 1024 * 1.15, UPLOAD_MAX);
      if (data.byteLength <= most || go >= 2) {
        if (data.byteLength > UPLOAD_MAX)
          throw new Error("Video vẫn quá nặng sau khi nén. Hãy cắt ngắn hơn.");
        out.push({ size, data });
        break;
      }
      bitrate *= (most / data.byteLength) * 0.9;
    }
  }
  return { facts, out };
}

/** Its first frame, as a picture. */
export async function firstFrame(data: ArrayBuffer) {
  const v = document.createElement("video");
  const url = URL.createObjectURL(new Blob([data], { type: "video/mp4" }));
  try {
    v.muted = true;
    v.preload = "auto";
    v.src = url;
    await new Promise((done, no) => {
      v.onloadeddata = done;
      v.onerror = () => no(new Error("Không lấy được khung đầu của video."));
    });
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    const blob = await new Promise<Blob | null>((r) =>
      c.toBlob(r, "image/jpeg", 0.95),
    );
    if (!blob) throw new Error("Không lấy được khung đầu của video.");
    return new File([blob], "still.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}
