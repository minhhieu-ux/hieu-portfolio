import { GUIDES, VIDEO_GOOD, type Slot } from "@/lib/studio/guide";

// The rules of a slot, always beside its upload button.
export function GuideText({ slot }: { slot: Slot }) {
  const g = GUIDES[slot];
  const rows = [
    [
      "Kích thước",
      g.height ? `${g.width}×${g.height} px` : `rộng ${g.width} px`,
    ],
    ["Tỉ lệ", g.ratio],
    ["Định dạng", g.formats],
    [
      "Dung lượng",
      `dưới ${g.kb >= 1000 ? `${g.kb / 1000} MB` : `${g.kb} KB`} (tự nén)`,
    ],
    ...(slot === "video"
      ? [["Thời lượng", `${VIDEO_GOOD.join("–")} giây, 60 fps`]]
      : []),
  ];
  return (
    <div className="flex flex-col gap-3 text-[13px] leading-[1.5]">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-black/55">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-black/70">
        <span className="font-medium text-black">Hiện ở: </span>
        {g.where}
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-4 text-black/70 marker:text-black/30">
        {g.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
