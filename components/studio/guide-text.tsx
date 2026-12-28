import { GUIDES, VIDEO_GOOD, type Slot } from "@/lib/studio/guide";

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
    [
      "Dung lượng",
      `dưới ${g.kb >= 1000 ? `${g.kb / 1000} MB` : `${g.kb} KB`} (tự nén)`,
    ],
    ...(slot === "video"
      ? [["Thời lượng", `${VIDEO_GOOD.join("–")} giây, 60 fps`]]
      : []),
  ];
  return (
    <dl className="content-start text-[13px] leading-[1.5] grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-black/55">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
