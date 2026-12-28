/*----------------------------------------------------
  「全部活動」目錄頁（adventure / adventureZN）的卡片資料
  中英文頁共用這一份；頁面不寫死任何卡片，全部由這裡產生。

  欄位說明：
    cat     分類：climbing 攀岩／hiking 健行／canyoning 溯溪溪降／technical 技術課程／custom 客製化與代訂
    sub     （選填）分類內的小標，例如健行的「入門健行／高山健行」
    level   難度：beginner 初階／intermediate 中階／advanced 進階；不分難度的（代訂、客製）填 null
    img     封面圖（/adventurepics/ 底下的路徑）；沒有圖就填 null，會顯示中性佔位
    price   （選填）活動頁上寫的價格；CSV 有原價時以 CSV 為準，沒有才顯示這個（也可寫在 zh/en 裡分語言）
    csvZh / csvEn  場次 CSV「活動類型」「活動類型 EN」欄的值（要一字不差）；CSV 沒有這個活動就省略
    noSessions     true＝這張卡不顯示「下一場次」（代訂服務、客製表單）
    csvPrefixZh / csvPrefixEn  場次名稱會變的活動（例：社群日「TPF社群攀岩日(岩館名)」）：用開頭比對 CSV，找下一場次
    priceFixed     true＝價格只用這裡寫的（zh/en 的 price），不讀場次 CSV 的原價（2027 價格公布前用）
    zh / en        各語言的 name 名稱、url 連結、dur 時長（沒有就省略）、line 一行特色短句、cta 按鈕文字（選填）
    external       true＝連結在新分頁開啟（外部表單）
----------------------------------------------------*/

window.ADVENTURE_CATALOG = [
    /* ---------- 攀岩 ---------- */
    { cat: 'climbing', level: 'beginner', img: 'cards/longdong.jpg', csvZh: '龍洞新手攀岩體驗', csvEn: 'Longdong Beginner Rock Climbing', priceFixed: true,
      zh: { name: '龍洞新手攀岩體驗', url: '/adven-longdongBeginnerClimbing-ZN/', dur: '5–6 小時', price: 'NT$4,500 起', line: '在太平洋旁的海崖上，跟著嚮導完成第一次戶外攀岩。' },
      en: { name: 'Longdong Beginner Rock Climbing', url: '/adven-longdongBeginnerClimbing/', dur: '5–6 hours', price: 'From NT$4,500', line: 'Your first outdoor climb on sea cliffs above the Pacific, with a guide beside you.' } },
    { cat: 'climbing', level: 'beginner', img: 'cards/rehai.jpg', csvZh: '熱海攀岩體驗', csvEn: 'Rehai Rock Climbing',
      zh: { name: '熱海新手攀岩體驗', url: '/adven-zehaiBeginnerClimbing-ZN/', dur: '1 天', line: '藏在山林裡的隱密岩場，結束後還能到附近泡溫泉。' },
      en: { name: 'Rehai Beginner Rock Climbing', url: '/adven-zehaiBeginnerClimbing/', dur: '1 day', line: 'A hidden crag in the forest, with hot springs nearby for afterwards.' } },
    { cat: 'climbing', level: 'beginner', img: 'cards/dapao.jpg', csvZh: '大砲岩攀岩體驗', csvEn: 'Dapaoyan Rock Climbing',
      zh: { name: '大砲岩新手攀岩體驗', url: '/adven-DaPaoBeginnerClimbing-ZN/', dur: '1 天', line: '在大砲岩的戶外岩場，感受身體與自然的對話。' },
      en: { name: 'DaPao Beginner Rock Climbing', url: '/adven-DaPaoBeginnerClimbing/', dur: '1 day', line: 'Outdoor rock climbing on the crags of Cannon Rock.' } },
    { cat: 'climbing', level: 'intermediate', priceFixed: true, img: 'cards/clifftoreef.jpg',
      zh: { name: '龍洞攀岩垂降冒險', url: '/adven-CliffToReef-ZN/', dur: '6 小時', price: 'NT$4,500 起', line: '一天內體驗攀岩、垂降和浮潛，在龍洞上山下海。' },
      en: { name: 'Longdong Cliff to Reef', url: '/adven-CliffToReef/', dur: '6 hours', price: 'From NT$4,500', line: 'Climbing, rappelling and snorkeling in one day at Longdong.' } },
    { cat: 'climbing', level: 'beginner', img: 'cards/dws.jpg', csvZh: '龍洞深水抱石專場 DWS', csvEn: 'Longdong Deep Water Soloing (DWS)', priceFixed: true,
      zh: { name: '龍洞深水抱石體驗（DWS）', url: '/adven-longdongDWS-ZN/', dur: '4–5 小時（不含交通）', price: 'NT$4,500 起', line: '不用繩索，在海面上方的岩壁攀爬，再躍入海中。' },
      en: { name: 'Longdong Deep Water Solo (DWS)', url: '/adven-longdongDWS/', dur: '4–5 hours (excl. transport)', price: 'From NT$4,500', line: 'Climb sea cliffs without ropes, then drop into the ocean.' } },
    { cat: 'climbing', level: 'beginner', img: 'cards/communityday.jpg', csvPrefixZh: 'TPF社群攀岩日', csvPrefixEn: 'TPF Community Climb Day', priceFixed: true,
      zh: { name: 'TPF 社群攀岩日', url: '/adven-CommunityDay-ZN/', dur: '約 3 小時（19:00–22:00）', price: '免費', line: '每月一次，在室內岩館一起攀岩、聊天、認識新朋友。' },
      en: { name: 'TPF Community Climb Day', url: '/adven-CommunityDay/', dur: 'About 3 hours (7–10 PM)', price: 'Free', line: 'Once a month, climb, chat and meet new friends at an indoor gym.' } },

    /* ---------- 健行 ---------- */
    { cat: 'hiking', sub: 'beginner', level: 'beginner', price: 'NT$880', img: 'cards/0-580-social.jpg', csvZh: '0–580 登山交友語言交換', csvEn: '0–580 Language Exchange Hike',
      zh: { name: '0–580 登山交友語言交換', url: '/adven-0-580-social-ZN/', dur: '約 6–7 小時', line: '帶一樣食物，來山上交朋友：從海平面走到金瓜石，途中語言交換、交換明信片。' },
      en: { name: '0–580 Language Exchange Hike', url: '/adven-0-580-social/', dur: 'About 6–7 hours', line: 'Bring a snack, make friends on the trail: language exchange and postcards from sea level to Jinguashi.' } },
    { cat: 'hiking', sub: 'beginner', level: 'beginner', price: 'NT$880', img: 'cards/0-580.jpg',
      zh: { name: '金瓜石漫步0-580', url: '/adven-0-580-ZN/', dur: '1 天', line: '走訪金瓜石礦業遺跡，一路欣賞山海景色。' },
      en: { name: 'Jinguashi 0-580 Hike', url: '/adven-0-580/', dur: '1 day', line: 'Explore Jinguashi’s mining heritage with mountain and sea views along the way.' } },
    { cat: 'hiking', sub: 'beginner', level: 'intermediate', img: 'cards/wuyancape.jpg', csvZh: '烏岩角健行', csvEn: 'Wuyan Cape Hiking',
      zh: { name: '烏岩角健行體驗', url: '/adven-WuYanCape-ZN/', dur: '1 天', line: '攀爬、健行加玩水，從中央山脈的起點出發。' },
      en: { name: 'Wu Yan Cape Hiking Experience', url: '/adven-WuYanCape/', dur: '1 day', line: 'Scrambling, hiking and water play where the Central Mountain Range begins.' } },
    { cat: 'hiking', sub: 'beginner', level: 'intermediate', price: 'NT$2,500', img: 'cards/jianlong.jpg',
      zh: { name: '劍龍稜健行體驗', url: '/adven-Jianlong-Ridge-ZN/', dur: '1 天', line: '沿著岩稜攀行，眺望茶壺山與山海景色。' },
      en: { name: 'Jianlong Ridge Hiking Experience', url: '/adven-Jianlong-Ridge/', dur: '1 day', line: 'A rocky ridge scramble with views of Teapot Mountain and the sea.' } },
    { cat: 'hiking', sub: 'beginner', level: 'beginner', price: 'NT$2,500', img: 'cards/thunderpeak.jpg',
      zh: { name: '雷霆鋒健行體驗', url: '/adven-Thunder-Peak-ZN/', dur: '1 天', line: '沿著懸崖步道走上山頭，俯瞰基隆山與海岸。' },
      en: { name: 'Thunder Peak Hiking Experience', url: '/adven-Thunder-Peak/', dur: '1 day', line: 'A cliffside trail with panoramic views over Keelung Mountain and the coast.' } },
    { cat: 'hiking', sub: 'alpine', level: 'intermediate', img: 'cards/xueshan.jpg',
      zh: { name: '雪山主東峰健行', url: '/adven-xueshan-ZN/', dur: '2 天 2 夜', line: '登上雪山主峰與東峰的高山行程。' },
      en: { name: 'Xueshan Trekking', url: '/adven-xueshan/', dur: '2 days, 2 nights', line: 'An alpine trek to Xueshan’s Main and East Peaks.' } },
    { cat: 'hiking', sub: 'alpine', level: 'intermediate', img: 'cards/yushan.jpg',
      zh: { name: '玉山主峰健行', url: '/adven-Yushan-ZN/', dur: '2 天 2 夜', line: '登上東亞第一高峰，夜宿排雲山莊。' },
      en: { name: 'Yushan Trekking', url: '/adven-Yushan/', dur: '2 days, 2 nights', line: 'Climb East Asia’s highest peak, staying at Paiyun Lodge.' } },

    /* ---------- 溯溪溪降 ---------- */
    { cat: 'canyoning', level: 'beginner', price: 'NT$3,000', img: 'cards/dagui.jpg',
      zh: { name: '大鬼瀑布溯溪', url: '/adven-Dagui-ZN/', dur: '5–6 小時', line: '東北角秘境裡的溯溪，體驗垂降、跳瀑與滑瀑。' },
      en: { name: 'Dagui Waterfall River Tracing', url: '/adven-Dagui/', dur: '5–6 hours', line: 'River tracing in a hidden northeast-coast canyon, with rappels, jumps and slides.' } },
    { cat: 'canyoning', level: 'beginner', img: 'cards/dajianshan.jpg', csvZh: '大尖山瀑布群溪降體驗', csvEn: 'Dajianshan Waterfall Canyoning', priceFixed: true,
      zh: { name: '大尖山瀑布群溪降體驗', url: '/adven-DajianshanCanyoning-ZN/', dur: '約 5–6 小時', price: 'NT$5,000 起', line: '在專業嚮導帶領下，逐段垂降多段瀑布。' },
      en: { name: 'Dajianshan Waterfall Canyoning', url: '/adven-DajianshanCanyoning/', dur: 'About 5–6 hours', price: 'From NT$5,000', line: 'Rappel down a series of waterfalls with a professional guide.' } },

    /* ---------- 技術課程 ---------- */
    { cat: 'technical', level: 'beginner', price: 'NT$2,500', img: 'cards/toprope.jpg',
      zh: { name: '頂繩攀登課程', url: '/adven-TopRopeCourse-ZN/', dur: '2 天，每天約 3 小時', line: '從頂繩攀登與確保開始，打好攀岩基礎。' },
      en: { name: 'Top Rope Climbing Course', url: '/adven-TopRopeCourse/', dur: '2 days, about 3 hours each', line: 'Build your climbing basics with top-rope climbing and belaying.' } },
    { cat: 'technical', level: 'intermediate', price: 'NT$4,000', img: 'cards/leading.jpg',
      zh: { name: '先鋒攀登課程', url: '/adven-LeadingCourse-ZN/', dur: '2 天，每天約 3 小時', line: '從頂繩進階到先鋒攀登，學習運動攀登的技巧。' },
      en: { name: 'Lead Climbing Course', url: '/adven-LeadingCourse/', dur: '2 days, about 3 hours each', line: 'Move up from top-roping to lead climbing and sport-climbing skills.' } },
    { cat: 'technical', level: 'intermediate', priceFixed: true, img: 'cards/trad.jpg', csvZh: '傳攀工作坊', csvEn: 'Traditional Climbing Workshop',
      zh: { name: '傳統攀登工作坊', url: '/adven-TradWorkshop-ZN/', dur: '1 天，約 6 小時', price: 'NT$2,000', line: '學習自己放置保護，認識傳統攀登。' },
      en: { name: 'Traditional Climbing Workshop', url: '/adven-TradWorkshop/', dur: '1 day, about 6 hours', price: 'NT$2,000', line: 'Learn to place your own protection and get to know trad climbing.' } },

    /* ---------- 客製化與代訂 ---------- */
    // 行程代訂：中文版頁面是舊版設計（使用者決定不更新），中文卡片沿用目前的做法連到英文頁
    { cat: 'custom', level: null, img: 'cards/booking.jpg', noSessions: true,
      zh: { name: '登山代訂服務', url: '/adven-TripBookingAssistance/', dur: '依需求安排', price: 'NT$1,000／天／團', line: '代辦入園許可與山屋抽籤、訂位。' },
      en: { name: 'Mountain Permit & Booking Assistance Service', url: '/adven-TripBookingAssistance/', price: 'NT$1,000 / day / group', line: 'Park permits and mountain lodge lotteries and bookings, handled for you.' } },
    { cat: 'custom', level: null, img: 'custom-trip.svg', noSessions: true, external: true,
      zh: { name: '客製行程、包團與許願', url: 'https://forms.fillout.com/t/oZt4SQ3jBMus', line: '告訴我們人數、日期與想去的地方，我們幫你規劃。', cta: '填寫表單' },
      en: { name: 'Custom Trips, Private Groups & Requests', url: 'https://forms.fillout.com/t/oZt4SQ3jBMus', line: 'Tell us your group size, dates and where you’d like to go, and we’ll plan it with you.', cta: 'Fill out the form' } },

    /* ★ 在此新增活動：複製上面任一筆，改成新活動的資料，放進對應分類的位置即可（不用改 HTML） */
];
