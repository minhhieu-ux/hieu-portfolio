import {
  AUDIO,
  AUDIO_FORMATS,
  GUIDES,
  VIDEO_GOOD,
  type Audio,
  type Slot,
} from "@/lib/studio/guide";

const weight = (kb: number) =>
  `dưới ${kb >= 1000 ? `${kb / 1000} MB` : `${kb} KB`}`;

// What to export for a slot, always beside its upload button.
export function GuideText({ slot }: { slot: Slot }) {
  const g = GUIDES[slot];
  const rows = [
    [
      "Kích thước",
      g.height ? `${g.width}×${g.height} px` : `rộng ${g.width} px`,
    ],
    ...(g.ratio ? [["Tỉ lệ", g.ratio]] : []),
    ["Định dạng", g.formats],
    ["Dung lượng", `${weight(g.kb)}${slot === "icon" ? "" : " (tự nén)"}`],
    ...(slot === "video"
      ? [["Thời lượng", `${VIDEO_GOOD.join("–")} giây, 60 fps`]]
      : []),
  ];
  return <Facts rows={rows} />;
}

export function AudioGuide({ kind }: { kind: Audio }) {
  const { kb, seconds } = AUDIO[kind];
  return (
    <Facts
      rows={[
        ["Định dạng", AUDIO_FORMATS],
        ["Dung lượng", `${weight(kb)} (tự nén)`],
        [
          "Thời lượng",
          `tối đa ${seconds >= 60 ? `${seconds / 60} phút` : `${seconds} giây`}`,
        ],
      ]}
    />
  );
}

function Facts({ rows }: { rows: string[][] }) {
  return (
    <dl className="content-start text-[14px] leading-5 tracking-[0.25px] grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-(--md-on-surface-variant)">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
