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
  /** The height of its screens (at 375 wide), if not 832. */
  phone?: number;
  screens: Screen[];
};

const back = (to: string): Spot => [to, "Back", 12, 58, 46, 46];

export const tidiApp: App = {
  name: "Tidi Express",
  base: "/images/work/tidi-express/app",
  backdrop: "/images/work/tidi-express/blur-2.webp",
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

export const ctvtlApp: App = {
  name: "C-TVTL",
  base: "/images/work/c-tvtl/app",
  backdrop: "/images/work/c-tvtl/blur.webp",
  screens: [
    {
      id: "onb1",
      label: "Welcome",
      h: 832,
      spots: [
        ["onb4", "Tiếp tục", 16, 760, 343, 48],
        ["onb4", "Bỏ qua", 296, 62, 72, 42],
      ],
    },
    {
      id: "onb4",
      label: "Sign up",
      h: 832,
      spots: [
        ["home", "Đăng ký", 16, 760, 343, 48],
        ["home", "Đăng nhập", 16, 700, 343, 48],
        back("onb1"),
      ],
    },
    {
      id: "home",
      label: "Home",
      h: 832,
      spots: [
        ["topics", "Khảo sát", 82, 750, 68, 76],
        ["topics", "Đánh giá", 24, 160, 330, 212],
        ["expert", "Đặt lịch ngay", 20, 464, 335, 194],
        ["chat", "Tin nhắn", 153, 750, 68, 76],
        ["calls", "Tư vấn", 224, 750, 68, 76],
      ],
    },
    {
      id: "topics",
      label: "Surveys",
      h: 832,
      spots: [
        ["survey", "Đánh giá lo âu học đường", 21, 140, 158, 190],
        ["survey", "Trầm cảm trẻ em", 196, 140, 158, 190],
        ["survey", "Khảo sát", 21, 348, 333, 394],
        ["home", "Trang chủ", 10, 750, 68, 76],
      ],
    },
    {
      id: "survey",
      label: "Questions",
      h: 832,
      spots: [["result", "Hoàn thành", 16, 760, 343, 48], back("topics")],
    },
    {
      id: "result",
      label: "Result",
      h: 1024,
      spots: [
        ["list", "Đặt lịch tư vấn cùng chuyên gia", 16, 892, 343, 48],
        ["home", "Trang chủ", 16, 952, 166, 48],
        ["survey", "Làm lại", 193, 952, 166, 48],
      ],
    },
    {
      id: "list",
      label: "Experts",
      h: 832,
      spots: [
        ["expert", "Nguyễn Văn Biên", 20, 131, 335, 201],
        ["expert", "Chuyên gia", 20, 345, 335, 480],
        back("home"),
      ],
    },
    {
      id: "expert",
      label: "Profile",
      h: 832,
      spots: [["booking", "Đặt lịch ngay", 16, 760, 343, 48], back("list")],
    },
    {
      id: "booking",
      label: "Booking",
      h: 1301,
      spots: [["check", "Tiếp tục", 16, 1229, 343, 48], back("expert")],
    },
    {
      id: "check",
      label: "Confirm",
      h: 832,
      spots: [["paid", "Thanh toán", 16, 760, 343, 48], back("booking")],
    },
    {
      id: "paid",
      label: "Booked",
      h: 832,
      spots: [
        ["calls", "Xem danh sách lịch tư vấn", 16, 700, 343, 48],
        ["home", "Trang chủ", 16, 760, 343, 48],
      ],
    },
    {
      id: "calls",
      label: "Sessions",
      h: 832,
      spots: [
        ["call", "Tham gia", 21, 298, 333, 44],
        ["rate", "Đánh giá", 21, 672, 333, 44],
        ["home", "Trang chủ", 10, 750, 68, 76],
        ["topics", "Khảo sát", 82, 750, 68, 76],
        ["chat", "Tin nhắn", 153, 750, 68, 76],
      ],
    },
    {
      id: "call",
      label: "Video call",
      h: 832,
      spots: [["chat", "Kết thúc", 162, 698, 52, 52]],
    },
    {
      id: "chat",
      label: "Chat",
      h: 832,
      spots: [["rate", "Gửi", 318, 762, 46, 46], back("home")],
    },
    {
      id: "rate",
      label: "Rating",
      h: 832,
      spots: [["thanks", "Tiếp tục", 16, 760, 343, 48]],
    },
    {
      id: "thanks",
      label: "Thanks",
      h: 832,
      spots: [["home", "Trang chủ", 16, 760, 343, 48]],
    },
  ],
};

export const animeApp: App = {
  name: "Anime App",
  base: "/images/work/anime-app/app",
  backdrop: "/images/work/anime-app/blur.webp",
  phone: 812,
  screens: [
    {
      id: "splash",
      label: "Splash",
      h: 813,
      spots: [["onb1", "Start", 0, 60, 375, 690]],
    },
    {
      id: "onb1",
      label: "Discover",
      h: 813,
      spots: [
        ["onb2", "Next", 302, 698, 50, 50],
        ["home", "Skip", 322, 74, 40, 30],
      ],
    },
    {
      id: "onb2",
      label: "Swipe",
      h: 813,
      spots: [
        ["onb3", "Next", 302, 698, 50, 50],
        ["onb1", "Back", 19, 698, 50, 50],
        ["home", "Skip", 322, 74, 40, 30],
      ],
    },
    {
      id: "onb3",
      label: "Library intro",
      h: 813,
      spots: [
        ["home", "Get started", 302, 698, 50, 50],
        ["onb2", "Back", 19, 698, 50, 50],
        ["home", "Skip", 322, 74, 40, 30],
      ],
    },
    {
      id: "home",
      label: "Home",
      h: 813,
      spots: [
        ["explore", "Explore", 118, 735, 52, 50],
        ["explore", "Search", 250, 78, 45, 40],
        ["grid", "Library", 205, 735, 50, 50],
        ["settings", "Settings", 290, 735, 55, 50],
      ],
    },
    {
      id: "explore",
      label: "Explore",
      h: 813,
      spots: [
        ["detail", "Shadow Circuit", 45, 240, 285, 405],
        ["home", "Home", 30, 735, 55, 50],
        ["grid", "Library", 205, 735, 50, 50],
        ["settings", "Settings", 290, 735, 55, 50],
      ],
    },
    {
      id: "detail",
      label: "Title",
      h: 1135,
      spots: [
        ["explore", "Watch now", 19, 544, 144, 52],
        ["explore", "Back", 19, 70, 52, 52],
      ],
    },
    {
      id: "grid",
      label: "Library",
      h: 813,
      spots: [
        ["list", "List view", 316, 136, 44, 44],
        ["home", "Home", 30, 735, 55, 50],
        ["explore", "Explore", 118, 735, 52, 50],
        ["settings", "Settings", 290, 735, 55, 50],
      ],
    },
    {
      id: "list",
      label: "Library list",
      h: 813,
      spots: [
        ["grid", "Grid view", 316, 136, 44, 44],
        ["home", "Home", 30, 735, 55, 50],
        ["explore", "Explore", 118, 735, 52, 50],
        ["settings", "Settings", 290, 735, 55, 50],
      ],
    },
    {
      id: "settings",
      label: "Settings",
      h: 813,
      spots: [
        ["home", "Home", 30, 735, 55, 50],
        ["explore", "Explore", 118, 735, 52, 50],
        ["grid", "Library", 205, 735, 50, 50],
      ],
    },
  ],
};

export const ourMomentsApp: App = {
  name: "Our Moments",
  base: "/images/work/our-moments/app",
  backdrop: "/images/work/our-moments/blur.webp",
  phone: 812,
  screens: [
    {
      id: "splash",
      label: "Splash",
      h: 812,
      spots: [["welcome", "Start", 0, 60, 375, 690]],
    },
    {
      id: "welcome",
      label: "Welcome",
      h: 812,
      spots: [["swipe", "Next", 160, 715, 56, 56]],
    },
    {
      id: "swipe",
      label: "Home",
      h: 812,
      spots: [
        ["type", "Couple", 60, 316, 255, 325],
        ["grid", "Grid view", 300, 152, 55, 55],
        ["setup", "Create with AI", 302, 718, 58, 58],
        ["list2", "List", 160, 725, 40, 45],
      ],
    },
    {
      id: "grid",
      label: "Collections",
      h: 812,
      spots: [
        ["type", "Couple", 20, 316, 160, 204],
        ["pricing", "Family", 195, 316, 160, 204],
      ],
    },
    {
      id: "type",
      label: "Question type",
      h: 812,
      spots: [["mode", "Next", 48, 517, 280, 56]],
    },
    {
      id: "mode",
      label: "Game mode",
      h: 812,
      spots: [["basic", "Start", 48, 500, 280, 56]],
    },
    {
      id: "basic",
      label: "Cards",
      h: 812,
      spots: [
        ["card", "Open a card", 20, 137, 163, 240],
        ["swipe", "Back", 14, 68, 40, 40],
      ],
    },
    {
      id: "card",
      label: "Question",
      h: 812,
      spots: [
        ["rec", "Record an answer", 150, 616, 74, 74],
        ["basic", "Back", 16, 48, 50, 50],
      ],
    },
    {
      id: "rec",
      label: "Recording",
      h: 812,
      spots: [
        ["badge", "Save", 305, 612, 42, 42],
        ["card", "Back", 16, 48, 50, 50],
      ],
    },
    {
      id: "badge",
      label: "Achievement",
      h: 812,
      spots: [["swipe", "Close", 16, 60, 320, 690]],
    },
    {
      id: "setup",
      label: "New collection",
      h: 812,
      spots: [
        ["aiok", "Create questions with AI", 52, 716, 270, 54],
        ["swipe", "Back", 16, 55, 48, 48],
      ],
    },
    {
      id: "aiok",
      label: "Created",
      h: 812,
      spots: [["swipe", "Close", 16, 60, 320, 690]],
    },
    {
      id: "list2",
      label: "Card list",
      h: 812,
      spots: [["swipe", "Home", 30, 725, 90, 45]],
    },
    {
      id: "pricing",
      label: "Pricing",
      h: 812,
      spots: [
        ["paid", "Payment", 21, 717, 334, 52],
        ["swipe", "Back", 16, 55, 48, 48],
      ],
    },
    {
      id: "paid",
      label: "Paid",
      h: 812,
      spots: [["swipe", "Close", 16, 60, 320, 690]],
    },
  ],
};

export const viricalApp: App = {
  name: "Virical",
  base: "/images/work/virical/app",
  backdrop: "/images/work/virical/blur-2.webp",
  phone: 812,
  screens: [
    {
      id: "signin",
      label: "Sign in",
      h: 812,
      spots: [["home1", "Sign in", 31, 434, 314, 54]],
    },
    {
      id: "home1",
      label: "Home",
      h: 812,
      spots: [
        ["floor", "Add Floor", 228, 127, 130, 42],
        ["scene", "Add scene", 206, 219, 72, 92],
        ["lighton", "Lights", 8, 457, 178, 150],
        ["acon", "Air conditioner", 8, 611, 178, 115],
      ],
    },
    {
      id: "floor",
      label: "Add floor",
      h: 812,
      spots: [
        ["rooms", "Continue", 192, 734, 157, 53],
        ["home1", "Cancel", 20, 60, 335, 60],
      ],
    },
    {
      id: "rooms",
      label: "Add rooms",
      h: 812,
      spots: [
        ["floorok", "Save", 192, 734, 157, 53],
        ["floor", "Back", 19, 270, 42, 42],
      ],
    },
    {
      id: "floorok",
      label: "Floor added",
      h: 812,
      spots: [["scene", "Continue", 0, 60, 375, 690]],
    },
    {
      id: "scene",
      label: "Add scene",
      h: 812,
      spots: [
        ["actions", "Continue", 192, 734, 157, 53],
        ["home1", "Cancel", 20, 60, 335, 60],
      ],
    },
    {
      id: "actions",
      label: "Actions",
      h: 855,
      spots: [["sceneok", "Save", 192, 776, 157, 53]],
    },
    {
      id: "sceneok",
      label: "Scene added",
      h: 812,
      spots: [["connect", "Continue", 0, 60, 375, 690]],
    },
    {
      id: "connect",
      label: "Connect",
      h: 812,
      spots: [
        ["ha1", "Connect to Home Assistant", 36, 476, 304, 53],
        ["home1", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "ha1",
      label: "Home Assistant",
      h: 812,
      spots: [
        ["lighton", "Light 1", 8, 378, 178, 150],
        ["connect", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "lighton",
      label: "Light",
      h: 812,
      spots: [
        ["lightrgb", "Custom color", 298, 612, 40, 22],
        ["home1", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "lightrgb",
      label: "Light color",
      h: 961,
      spots: [
        ["acon", "Next device", 0, 130, 375, 250],
        ["lighton", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "acon",
      label: "Air conditioner",
      h: 812,
      spots: [
        ["lockoff", "Next device", 0, 130, 375, 190],
        ["home1", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "lockoff",
      label: "Door lock",
      h: 812,
      spots: [
        ["lockon", "Slide to unlock", 91, 382, 195, 62],
        ["home1", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "lockon",
      label: "Unlocked",
      h: 812,
      spots: [
        ["gateon", "Next device", 0, 130, 375, 190],
        ["home1", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "gateon",
      label: "Front gate",
      h: 812,
      spots: [
        ["gateopen", "Open 2 doors", 191, 382, 165, 50],
        ["home1", "Back", 19, 66, 42, 42],
      ],
    },
    {
      id: "gateopen",
      label: "Gate open",
      h: 812,
      spots: [["home1", "Home", 19, 66, 42, 42]],
    },
  ],
};

export const memoryMapApp: App = {
  name: "Memory Map",
  base: "/images/work/memory-map/app",
  backdrop: "/images/work/memory-map/blur-2.webp",
  phone: 812,
  screens: [
    {
      id: "onb1",
      label: "Welcome",
      h: 812,
      spots: [["onb3", "Next", 310, 716, 50, 50]],
    },
    {
      id: "onb3",
      label: "Interests",
      h: 812,
      spots: [["login", "Get started", 15, 724, 344, 50]],
    },
    {
      id: "login",
      label: "Log in",
      h: 812,
      spots: [["home", "Log in", 27, 600, 320, 50]],
    },
    {
      id: "home",
      label: "Map",
      h: 812,
      spots: [
        ["new1", "New memory", 160, 718, 56, 56],
        ["place", "Stara Baška", 55, 333, 155, 36],
        ["feed", "Feed", 90, 725, 45, 45],
        ["album", "Album", 250, 725, 45, 45],
        ["profile", "Profile", 318, 725, 45, 45],
      ],
    },
    {
      id: "new1",
      label: "New memory",
      h: 1018,
      spots: [
        ["new2", "Create", 15, 929, 344, 50],
        ["home", "Back", 20, 60, 42, 42],
      ],
    },
    {
      id: "new2",
      label: "Details",
      h: 1110,
      spots: [
        ["newok", "Create", 15, 1021, 344, 50],
        ["new1", "Back", 20, 60, 42, 42],
      ],
    },
    {
      id: "newok",
      label: "Created",
      h: 812,
      spots: [["place", "View memory", 193, 724, 166, 50]],
    },
    {
      id: "place",
      label: "Place",
      h: 812,
      spots: [
        ["photo", "Photo", 15, 378, 200, 133],
        ["home", "Map", 15, 60, 345, 70],
      ],
    },
    {
      id: "photo",
      label: "Photo",
      h: 812,
      spots: [
        ["album", "Next", 0, 200, 375, 400],
        ["place", "Back", 20, 60, 42, 42],
      ],
    },
    {
      id: "album",
      label: "Album",
      h: 812,
      spots: [
        ["town", "Saint-Tropez", 15, 132, 168, 168],
        ["home", "Map", 22, 725, 45, 45],
        ["feed", "Feed", 90, 725, 45, 45],
        ["new1", "New memory", 160, 718, 56, 56],
        ["profile", "Profile", 318, 725, 45, 45],
      ],
    },
    {
      id: "town",
      label: "Saint-Tropez",
      h: 812,
      spots: [
        ["feed", "Restaurants", 15, 130, 165, 160],
        ["album", "Back", 20, 60, 42, 42],
      ],
    },
    {
      id: "feed",
      label: "Feed",
      h: 812,
      spots: [
        ["profile", "Profile", 318, 725, 45, 45],
        ["home", "Map", 22, 725, 45, 45],
        ["new1", "New memory", 160, 718, 56, 56],
        ["album", "Album", 250, 725, 45, 45],
      ],
    },
    {
      id: "profile",
      label: "Profile",
      h: 812,
      spots: [
        ["home", "Map", 22, 725, 45, 45],
        ["feed", "Feed", 90, 725, 45, 45],
        ["new1", "New memory", 160, 718, 56, 56],
        ["album", "Album", 250, 725, 45, 45],
      ],
    },
  ],
};
