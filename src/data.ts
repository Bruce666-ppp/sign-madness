export const items = ["page", "shirt", "art", "vase"] as const;
export type Kind = (typeof items)[number];
export const weights = [40, 30, 15, 15];
export const acts = ["jump", "faint", "cry", "kneel", "carry"] as const;
export type Act = (typeof acts)[number];
export const pick = <T>(arr: readonly T[]) =>
  arr[Math.floor(Math.random() * arr.length)];
export function lottery() {
  let r = Math.random() * weights.reduce((a, b) => a + b);
  return items[weights.findIndex((w) => (r -= w) < 0)];
}
export function bag() {
  let left: Act[] = [],
    last: Act | undefined;
  return () => {
    if (!left.length) left = [...acts];
    const act = pick(left.filter((a) => a !== last));
    left.splice(left.indexOf(act), 1);
    return (last = act);
  };
}
export const palette = [
  "#141322",
  "#eb193b",
  "#234dff",
  "#ffca16",
  "#1bbb62",
  "#ffffff",
];
export const widths = [4, 10, 23];
export const languages = ["zh-CN", "zh-HK", "en"] as const;
export type Lang = (typeof languages)[number];
export const copy = {
  "zh-CN": {
    lang: "简体中文",
    title: "疯狂签名会",
    intro: "你随便画，粉丝都为你疯狂！",
    name: "输入你的艺名",
    enter: "进入签名会",
    clear: "重写",
    done: "签好了",
    count: "已签名",
    sizes: ["细", "中", "粗"],
    colors: ["黑", "红", "蓝", "黄", "绿", "白"],
    mute: "静音",
    sound: "开启声音",
    close: "收起",
    tip: "点击物品，开始签名！",
    page: " 粉丝专属签名页",
    error: "无法启动三维会场，请开启 WebGL 2 后刷新。",
    ask: [
      "啊啊啊！终于见到你本人了！",
      "能给我签个名吗？",
      "我排了一整天的队！",
      "我真的太喜欢你了！",
    ],
    special: [
      ["给我的签名册开个头吧！", "这页我一直留给你！"],
      ["这件衣服我再也不洗了！", "请在我胸口签个名！"],
      ["这是我家祖传的宝贝！", "请一定要签在这幅画上！"],
      ["传家宝就交给你啦！", "我妈还不知道我拿了这个花瓶！"],
    ],
    cheers: [
      "天啊！这简直是艺术品！",
      "我要把它供起来！",
      "我一辈子都忘不了今天！",
      "这绝对是无价之宝！",
      "我太幸福了！",
      "我要留给我的子孙后代！",
      "现在这玩意至少值一个亿！",
    ],
    endings: [
      ["我能跳到天花板上！", "啊啊啊！我要飞啦！"],
      ["快扶我一下！我要晕了！", "幸福得腿都软了！"],
      ["我没哭！是幸福溢出来了！", "我感动到爆哭！"],
      ["请收下我的膝盖！", "我要一生追随你！"],
      ["让我再看一眼！", "等一下！我还能再排一次！"],
    ],
    fx: ["嗨翻！", "咚！", "哗啦！", "扑通！", "再见啦！"],
  },
  "zh-HK": {
    lang: "繁體中文（香港）",
    title: "瘋狂簽名會",
    intro: "你求其畫，粉絲都為你癲！",
    name: "輸入你嘅藝名",
    enter: "入場",
    clear: "重寫",
    done: "簽好喇",
    count: "已簽名",
    sizes: ["幼", "中", "粗"],
    colors: ["黑", "紅", "藍", "黃", "綠", "白"],
    mute: "靜音",
    sound: "開聲",
    close: "收起",
    tip: "撳一下件物品，開始簽名啦！",
    page: " 粉絲專屬簽名頁",
    error: "開唔到三維會場，請啟用 WebGL 2 再重新載入。",
    ask: [
      "嘩！終於見到你真人喇！",
      "可唔可以幫我簽個名呀？",
      "我排咗成日隊呀！",
      "我真係好鍾意你㗎！",
    ],
    special: [
      ["第一個簽名留咗畀你呀！", "呢頁專登留畀你㗎！"],
      ["呢件衫我以後唔洗㗎喇！", "幫我簽喺心口度呀！"],
      ["呢件係我屋企嘅傳家寶嚟㗎！", "拜託你幫我喺呢幅畫度簽個名啦！"],
      ["傳家寶交畀你喇！", "阿媽仲未知我攞咗個花樽出嚟！"],
    ],
    cheers: [
      "嘩！呢個直情係藝術品嚟㗎！",
      "我要拎返屋企供奉呀！",
      "我成世都唔會唔記得今日！",
      "呢件嘢依家無價㗎喇！",
      "我真係幸福到癲呀！",
      "我要留畀我啲仔仔孫孫呀！",
      "呢件嘢依家起碼值一億呀！",
    ],
    endings: [
      ["開心到彈起呀！", "嘩！我飛得起呀！"],
      ["快啲扶住我！我就嚟暈喇！", "開心到腳軟呀！"],
      ["我冇喊！係幸福滿瀉咋！", "感動到喊晒呀！"],
      ["收我做徒弟啦！", "我跟硬你一世呀！"],
      ["畀我望多眼啦！", "咪住！我可以再排過㗎！"],
    ],
    fx: ["正呀！", "嘭！", "嘩啦！", "噗通！", "拜拜！"],
  },
  en: {
    lang: "English",
    title: "SIGN MADNESS",
    intro: "Draw anything. Fans love everything.",
    name: "Enter your stage name",
    enter: "Enter the signing event",
    clear: "Clear",
    done: "Done!",
    count: "Autographs signed",
    sizes: ["Fine", "Medium", "Thick"],
    colors: ["Black", "Red", "Blue", "Yellow", "Green", "White"],
    mute: "Mute",
    sound: "Unmute",
    close: "Close",
    tip: "Tap the item to start signing!",
    page: " — Exclusive Fan Autograph",
    error: "Enable WebGL 2 and reload to open the event.",
    ask: [
      "OH MY GOD! It's really you!",
      "Please sign this for me!",
      "I've been waiting all day!",
      "I'm your biggest fan!",
    ],
    special: [
      ["Be the first to sign my book!", "I saved this page for you!"],
      ["I'm never washing this shirt again!", "Sign right over my heart!"],
      [
        "This is my family's most treasured heirloom!",
        "Please sign this painting!",
      ],
      ["An heirloom, all yours!", "Mom has no idea I took this vase!"],
    ],
    cheers: [
      "THIS IS A MASTERPIECE!",
      "I'm putting this in a shrine!",
      "I'll remember this day forever!",
      "It's absolutely priceless!",
      "THIS IS THE BEST DAY OF MY LIFE!",
      "I'm passing this down to my grandchildren!",
      "This is worth a hundred million now!",
    ],
    endings: [
      ["I could jump through the roof!", "I CAN FLY!"],
      ["Somebody catch me! I'm going to faint!", "My knees just gave out!"],
      ["These are tears of joy!", "I need a whole box of tissues!"],
      ["I AM NOT WORTHY!", "Your biggest fan for life!"],
      ["One more look, please!", "Wait! I'll get back in line!"],
    ],
    fx: ["BOING!", "THUD!", "SPLASH!", "WHUMP!", "BYE!"],
  },
};
