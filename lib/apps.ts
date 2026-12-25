// Apps a visitor can tap through inside a case study
// (components/app-mockup.tsx). Each screen is the design itself, exported
// from Figma at 2x (public/<base>/<id>.webp). Spots are where its buttons
// are, in the design's own px (375 wide); the first one is the way on, and
// gets the hint.
export type Spot = [
  to: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
];
export type Screen = {
  id: string;
  label: string;
  /** Its height at 375 wide; taller than the phone, it pans down by itself. */
  h: number;
  spots: Spot[];
  /** Goes on by itself, even once the visitor has taken over. */
  waits?: boolean;
};
export type App = {
  name: string;
  base: string;
  /** Behind the phones: the project's cover, blurred. */
  backdrop: string;
  screens: Screen[];
};

const back = (to: string): Spot => [to, "Back", 12, 58, 46, 46];

export const tidiApp: App = {
  name: "Tidi Express",
  base: "/images/work/tidi-express/app",
  backdrop: "/images/work/tidi-express/blur.webp",
  screens: [
    {
      id: "welcome",
      label: "Welcome",
      h: 832,
      spots: [
        ["home", "Đăng ký", 16, 623, 343, 48],
        ["home", "Đăng nhập", 16, 564, 343, 48],
        ["home", "Tiếp tục với Google", 16, 735, 343, 48],
      ],
    },
    {
      id: "home",
      label: "Home",
      h: 1181,
      spots: [
        ["address", "Bạn muốn giao hàng đến đâu?", 16, 160, 343, 50],
        ["track", "Có 2 đơn hàng đang diễn ra", 16, 292, 343, 48],
        ["address", "Giao hàng nhanh", 16, 356, 343, 146],
      ],
    },
    {
      id: "address",
      label: "Address",
      h: 832,
      spots: [
        ["map", "Tìm trên bản đồ", 16, 507, 343, 48],
        ["map", "Gần đây", 16, 330, 343, 158],
        back("home"),
      ],
    },
    {
      id: "map",
      label: "Pickup",
      h: 832,
      spots: [
        ["details", "Xác nhận", 16, 752, 343, 48],
        ["address", "Thay đổi", 260, 598, 99, 36],
        back("address"),
      ],
    },
    {
      id: "details",
      label: "Order",
      h: 1014,
      spots: [
        ["confirm", "Tiếp tục", 133, 933, 226, 48],
        ["goods", "Thêm chi tiết", 16, 328, 343, 56],
        ["pay", "Thanh toán", 16, 869, 180, 52],
        back("map"),
      ],
    },
    {
      id: "goods",
      label: "Goods",
      h: 832,
      spots: [
        ["pay", "Lưu và tiếp tục", 16, 752, 343, 48],
        ["details", "Back", 0, 0, 375, 66],
      ],
    },
    {
      id: "pay",
      label: "Payment",
      h: 832,
      spots: [
        ["confirm", "Cập nhật", 16, 752, 343, 48],
        ["details", "Back", 14, 260, 40, 44],
      ],
    },
    {
      id: "confirm",
      label: "Confirm",
      h: 1058,
      spots: [
        ["finding", "Đặt giao hàng", 133, 978, 226, 48],
        ["goods", "Chi tiết hàng hóa", 16, 372, 343, 56],
        ["pay", "Thanh toán", 16, 913, 180, 52],
        back("details"),
      ],
    },
    {
      id: "finding",
      label: "Matching",
      h: 832,
      waits: true,
      spots: [["found", "Đang tìm tài xế", 0, 624, 375, 208], back("confirm")],
    },
    {
      id: "found",
      label: "Driver",
      h: 832,
      spots: [
        ["track", "Đợi lấy hàng", 16, 580, 343, 102],
        ["chat", "Gửi tin nhắn", 16, 772, 172, 52],
        back("finding"),
      ],
    },
    {
      id: "track",
      label: "Tracking",
      h: 832,
      spots: [["chat", "Nguyễn Công Minh", 16, 744, 343, 88], back("found")],
    },
    { id: "chat", label: "Chat", h: 841, spots: [back("track")] },
  ],
};
