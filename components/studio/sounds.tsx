"use client";

import { useEffect, useId, useRef, useState } from "react";
import { tryMusic } from "@/lib/music";
import {
  type Effect,
  type Settings,
  type SoundSettings,
  VOLUME_MAX,
} from "@/lib/settings";
import { tryEffect } from "@/lib/sound";
import { AUDIO_FORMATS } from "@/lib/studio/guide";
import { fileAt, track, uploadSound, type Files } from "./api";
import { makeAudio } from "./audio";
import { AudioGuide } from "./guide-text";
import { bare, Icon, quiet, removed, small, subtitle, wrong } from "./ui";

// The site's sounds, in Settings: the music and each effect can be a file, or
// the site's own; and how loud they are. What's played here is what the site
// will play, at the volume it'll have.
type Props = {
  sound: SoundSettings;
  files: Files;
  onChange: (part: (now: Settings) => Partial<Settings>, files?: Files) => void;
};

// (from the settings as they are by then: an upload takes its time)
const music =
  (part: Partial<SoundSettings["music"]>) =>
  ({ sound }: Settings) => ({
    sound: { ...sound, music: { ...sound.music, ...part } },
  });
const effects =
  (part: Partial<SoundSettings["effects"]>) =>
  ({ sound }: Settings) => ({
    sound: { ...sound, effects: { ...sound.effects, ...part } },
  });
const effect = (name: Effect, src?: string) => (now: Settings) =>
  effects({ files: { ...now.sound.effects.files, [name]: src } })(now);

const GROUPS: [string, [Effect, string][]][] = [
  [
    "Giao diện",
    [
      ["hover", "Di chuột"],
      ["click", "Bấm"],
      ["scroll", "Cuộn ở Work"],
      ["open", "Mở dự án"],
      ["close", "Đóng dự án"],
    ],
  ],
  [
    "Game",
    [
      ["launch", "Bắn bóng"],
      ["paddle", "Chạm thanh đỡ, gạch chạm đáy"],
      ["wall", "Bóng chạm tường"],
      ["brick", "Vỡ gạch"],
      ["flap", "Xoay gạch"],
      ["point", "Ăn điểm"],
      ["milestone", "Đạt mốc"],
      ["over", "Thua"],
    ],
  ],
];

function Volume({
  name,
  value,
  onChange,
}: {
  name: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="flex max-w-md items-center gap-4">
      <label htmlFor={id} className="shrink-0 text-[16px] leading-6">
        Âm lượng
        <span className="sr-only"> {name}</span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={VOLUME_MAX}
        step={5}
        value={value}
        aria-valuetext={`${value}%`}
        onChange={(e) => onChange(+e.target.value)}
        style={{ "--at": value / VOLUME_MAX } as React.CSSProperties}
        className="m3-slider min-w-0"
      />
      <span className="w-12 shrink-0 text-right text-[14px] font-medium tabular-nums">
        {value}%
      </span>
    </div>
  );
}

/** Choosing a file, making it ready and sending it. */
function useUpload(
  name: "music" | Effect,
  done: (src: string, files: Files) => void,
) {
  const pick = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const take = async (file: File) => {
    setError("");
    setBusy("Đang nén…");
    try {
      const data = await makeAudio(
        file,
        name === "music" ? "music" : "effect",
        (p) => setBusy(`Đang nén ${Math.round(p * 100)}%`),
      );
      setBusy("Đang tải lên…");
      const made = await uploadSound(name, data);
      done(made.src, made.files);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy("");
  };
  return {
    busy,
    error,
    setError,
    choose: () => pick.current?.click(),
    input: (
      <input
        ref={pick}
        type="file"
        hidden
        data-slot={name}
        accept="audio/*,.mp3,.m4a,.wav"
        aria-label={AUDIO_FORMATS}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void track(take(file));
          e.target.value = "";
        }}
      />
    ),
  };
}

export function Music({ sound, files, onChange }: Props) {
  const { src, volume } = sound.music;
  const [on, setOn] = useState(false);
  const player = useRef<Awaited<ReturnType<typeof tryMusic>> | null>(null);
  const turn = useRef(0); // (stopped before it was ready: it doesn't start)
  const stop = () => {
    turn.current++;
    player.current?.stop();
    player.current = null;
    setOn(false);
  };
  useEffect(
    () => () => {
      turn.current++;
      player.current?.stop();
    },
    [],
  );
  const up = useUpload("music", (src, added) => {
    stop();
    onChange(music({ src }), added);
  });
  const start = async () => {
    const mine = ++turn.current;
    setOn(true);
    const made = await tryMusic(src && fileAt(src, files), volume);
    if (turn.current !== mine) return made.stop();
    player.current = made;
  };
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={`${bare} -ml-3`}
            aria-label={on ? "Dừng nhạc nền" : "Nghe nhạc nền"}
            onClick={() => (on ? stop() : void start())}
          >
            <Icon name={on ? "stop" : "play"} size={24} />
          </button>
          <span className="min-w-0 flex-1 text-[16px] leading-6">
            {src ? "File của bạn" : "Mặc định"}
          </span>
          <button
            type="button"
            className={quiet}
            disabled={!!up.busy}
            onClick={up.choose}
          >
            {up.busy || (
              <>
                <Icon name="upload" /> {src ? "Thay nhạc" : "Tải nhạc lên"}
              </>
            )}
          </button>
          {src && (
            <button
              type="button"
              className={bare}
              aria-label="Gỡ nhạc, dùng nhạc mặc định"
              title="Dùng nhạc mặc định"
              onClick={() => {
                stop();
                onChange(music({ src: undefined }));
                removed("Đã gỡ nhạc nền", () => onChange(music({ src })));
              }}
            >
              <Icon name="x" />
            </button>
          )}
        </div>
        {up.input}
        {up.error && (
          <p role="alert" className={wrong}>
            {up.error}
          </p>
        )}
        <AudioGuide kind="music" />
      </div>
      <Volume
        name="nhạc nền"
        value={volume}
        onChange={(volume) => {
          player.current?.volume(volume);
          onChange(music({ volume }));
        }}
      />
    </>
  );
}

export function Effects({ sound, files, onChange }: Props) {
  const { volume, files: own } = sound.effects;
  return (
    <>
      <div className="flex flex-col gap-3">
        <Volume
          name="hiệu ứng"
          value={volume}
          onChange={(volume) => onChange(effects({ volume }))}
        />
        <AudioGuide kind="effect" />
      </div>
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
        {GROUPS.map(([title, list]) => (
          <div key={title} className="flex min-w-0 flex-col gap-1">
            <h3 className={`${subtitle} mb-1`}>{title}</h3>
            {list.map(([name, label]) => (
              <Row
                key={name}
                name={name}
                label={label}
                src={own?.[name]}
                volume={volume}
                files={files}
                onChange={onChange}
              />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Row({
  name,
  label,
  src,
  volume,
  files,
  onChange,
}: {
  name: Effect;
  label: string;
  src?: string;
  volume: number;
} & Omit<Props, "sound">) {
  const up = useUpload(name, (src, added) =>
    onChange(effect(name, src), added),
  );
  return (
    <div>
      <div className="flex min-h-12 items-center gap-1">
        <button
          type="button"
          className={`${bare} -ml-3`}
          aria-label={`Nghe tiếng ${label}`}
          onClick={() => {
            up.setError("");
            tryEffect(name, src && fileAt(src, files), volume).catch(() =>
              up.setError("Không phát được file này."),
            );
          }}
        >
          <Icon name="play" size={24} />
        </button>
        <span className="min-w-0 flex-1 text-[16px] leading-6">{label}</span>
        <span className={`${small} shrink-0`}>
          {up.busy || (src ? "File của bạn" : "Mặc định")}
        </span>
        {src && (
          <button
            type="button"
            className={bare}
            aria-label={`Gỡ tiếng ${label}, dùng tiếng mặc định`}
            title="Dùng tiếng mặc định"
            onClick={() => {
              onChange(effect(name));
              removed(`Đã gỡ tiếng “${label}”`, () =>
                onChange(effect(name, src)),
              );
            }}
          >
            <Icon name="x" />
          </button>
        )}
        <button
          type="button"
          className={bare}
          aria-label={`${src ? "Thay" : "Tải lên"} tiếng ${label}`}
          title={src ? "Thay file" : "Tải file lên"}
          disabled={!!up.busy}
          onClick={up.choose}
        >
          <Icon name="upload" />
        </button>
      </div>
      {up.input}
      {up.error && (
        <p role="alert" className={`${wrong} pl-9`}>
          {up.error}
        </p>
      )}
    </div>
  );
}
