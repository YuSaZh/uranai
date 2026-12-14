import type {
  BuiltInDeckId,
  BuiltInThemeId,
  ClothLightingId,
  ClothMaterialId,
  ClothMotifId,
  CustomDeckId,
  CustomThemeId,
  Locale,
  ReadingCategoryId,
  SpreadId,
} from "@/types/tarot";
import { MUCHA_AVAILABLE_SLUGS } from "@/data/decks";

type NonZhLocale = Exclude<Locale, "zh">;

export interface SpreadSlotMetaLocale {
  label: string;
  description: string;
}

export interface SpreadMetaLocale {
  name: string;
  summary: string;
  slots: Record<number, SpreadSlotMetaLocale>;
}

export const SPREAD_TRANSLATIONS: Record<
  NonZhLocale,
  Record<SpreadId, SpreadMetaLocale>
> = {
  en: {
    single: {
      name: "Single Oracle",
      summary:
        "A piercing single-card focus for daily energy alignment, instant inspiration, or one clear, direct question.",
      slots: {
        0: {
          label: "Core Insight",
          description:
            "The central energetic message pointing straight to the heart of your question.",
        },
      },
    },
    "time-flow": {
      name: "Time Flow",
      summary:
        "The classic three-card arc tracing Past, Present, and Future to reveal how cause and momentum unfold.",
      slots: {
        0: {
          label: "Past",
          description:
            "The background currents, earlier choices, and lingering influences shaping now.",
        },
        1: {
          label: "Present",
          description:
            "Your true position in this moment, central focus, and active energies.",
        },
        2: {
          label: "Future",
          description:
            "The most likely trajectory and unfolding outcome along your current path.",
        },
      },
    },
    "action-insight": {
      name: "Insight & Action",
      summary:
        "A pragmatic three-card spread diagnosing the core dynamic, charting your best move, and previewing its resonance.",
      slots: {
        0: {
          label: "Situation",
          description:
            "The underlying structure and true crux hidden beneath surface appearances.",
        },
        1: {
          label: "Action",
          description:
            "The most effective stance, strategy, or concrete step to take right now.",
        },
        2: {
          label: "Outcome",
          description:
            "The shift, response, and harvest expected once you act on this guidance.",
        },
      },
    },
    "cross-five": {
      name: "Five-Card Cross",
      summary:
        "A balanced cross weaving time and hidden dynamics to map a question's roots, resistance, allies, and resolution.",
      slots: {
        0: {
          label: "Core",
          description:
            "The central theme of the situation and the most pressing lesson right now.",
        },
        1: {
          label: "Root",
          description:
            "Deep origins, past foundations, or long-accumulated causes behind this moment.",
        },
        2: {
          label: "Challenge",
          description:
            "Hidden resistance, blind spots, or inner friction quietly holding things back.",
        },
        3: {
          label: "Support",
          description:
            "Strengths, helpful allies, resources, or auspicious openings you can lean on.",
        },
        4: {
          label: "Outcome",
          description:
            "Where the situation naturally settles once all forces converge.",
        },
      },
    },
    "love-mirror": {
      name: "Mirror of Love",
      summary:
        "A six-card mirror spread crafted for love and deep bonds, reflecting inner feelings, outward stances, shared lessons, and what lies ahead.",
      slots: {
        0: {
          label: "Your Heart",
          description:
            "Your truest longings, tender feelings, and vulnerability within this bond.",
        },
        1: {
          label: "Their Heart",
          description:
            "The unspoken emotions, hesitations, and authentic feelings they hold for you.",
        },
        2: {
          label: "Your Stance",
          description:
            "The patterns, signals, and ways of expressing yourself you show outwardly.",
        },
        3: {
          label: "Their Stance",
          description:
            "The attitude, actions, and protective walls they present on the surface.",
        },
        4: {
          label: "Core Bond",
          description:
            "The magnetic thread uniting you both and the shared lesson calling for growth.",
        },
        5: {
          label: "Future Path",
          description:
            "The climate and natural direction this connection is moving toward next.",
        },
      },
    },
    "celtic-cross": {
      name: "Celtic Cross",
      summary:
        "The timeless ten-card panoramic spread exploring conscious aims, subconscious roots, crossing forces, environment, and ultimate destiny.",
      slots: {
        0: {
          label: "Present",
          description:
            "The heart of your present reality and the most immediate life theme.",
        },
        1: {
          label: "Crossing",
          description:
            "The immediate challenge, tension, or pivotal force crossing your path.",
        },
        2: {
          label: "Crown",
          description:
            "Your conscious aspirations, ideals, and the highest vision you strive toward.",
        },
        3: {
          label: "Foundation",
          description:
            "Deep subconscious drivers, past imprints, and unspoken core beliefs.",
        },
        4: {
          label: "Recent Past",
          description:
            "Events and chapters just receding yet still sending ripples into today.",
        },
        5: {
          label: "Near Future",
          description:
            "Emerging currents and the opening prelude of what approaches next.",
        },
        6: {
          label: "Self Attitude",
          description:
            "Your inner posture, confidence, and personal approach to this matter.",
        },
        7: {
          label: "Environment",
          description:
            "People around you, external atmosphere, and circumstances beyond your control.",
        },
        8: {
          label: "Hopes & Fears",
          description:
            "The miracle you secretly wish for—or the outcome you quietly dread.",
        },
        9: {
          label: "Final Outcome",
          description:
            "The culmination toward which all seen and unseen threads are converging.",
        },
      },
    },
  },
  ja: {
    single: {
      name: "ワンオラクル",
      summary:
        "1枚のカードから核心の導きを受け取るシンプルなスプレッド。日々のエネルギー調整や直感的な問いに最適です。",
      slots: {
        0: {
          label: "核心の啓示",
          description:
            "問いの本質を射抜くエネルギーのメッセージと、今もっとも耳を傾けるべき導き。",
        },
      },
    },
    "time-flow": {
      name: "時の流れ",
      summary:
        "過去・現在・未来の時間軸に沿って因果と流れをたどり、状況の推移を鮮やかに映し出す王道の3枚引きです。",
      slots: {
        0: {
          label: "過去の原因",
          description:
            "現在の状況を形づくった背景、過去の選択、そして今も残る影響。",
        },
        1: {
          label: "現在の状態",
          description:
            "今この瞬間の立ち位置、核心のテーマ、活発に働いているエネルギー。",
        },
        2: {
          label: "未来の兆し",
          description:
            "このままの流れを進んだ先に現れやすい展開と到達点。",
        },
      },
    },
    "action-insight": {
      name: "洞察と行動",
      summary:
        "現実的な打開策に焦点を当てた3枚構成。現状の本質を見極め、次の一手と期待される手応えを示します。",
      slots: {
        0: {
          label: "状況の本質",
          description:
            "表面的な出来事の奥にある構造と、いま向き合うべき核心の課題。",
        },
        1: {
          label: "突破の一手",
          description:
            "この局面でもっとも効果的で、いま取るべき具体的な姿勢と行動。",
        },
        2: {
          label: "行動の余韻",
          description:
            "この導きを実践した先に訪れる変化と、もたらされる実り。",
        },
      },
    },
    "cross-five": {
      name: "五芒星クロス",
      summary:
        "時間の横軸と顕在・潜在の縦軸が交差する均衡の5枚引き。原因・障壁・追い風・結末を立体的に読み解きます。",
      slots: {
        0: {
          label: "核心の現状",
          description:
            "全体の中心にあるテーマと、いまもっとも向き合うべき課題。",
        },
        1: {
          label: "過去の根源",
          description:
            "今の局面を生み出した深いきっかけや、積み重なってきた背景。",
        },
        2: {
          label: "潜む障壁",
          description:
            "水面下で歩みを阻む障害、見落としやすい盲点、内なる消耗。",
        },
        3: {
          label: "味方と追い風",
          description:
            "頼りにできる強み、支えてくれる存在、活かせる好機。",
        },
        4: {
          label: "辿り着く結末",
          description:
            "すべての要素が織り重なった先に落ち着く展開と方向性。",
        },
      },
    },
    "love-mirror": {
      name: "恋人の鏡",
      summary:
        "恋愛や深い絆のために組まれた鏡写しの6枚引き。互いの本音と態度、共鳴する課題、二人の行方を映します。",
      slots: {
        0: {
          label: "あなたの本心",
          description:
            "この関係の中であなたが抱く純粋な願い、感情、繊細な本音。",
        },
        1: {
          label: "相手の本心",
          description:
            "相手が胸の奥に秘めた想い、迷い、あなたへの率直な眼差し。",
        },
        2: {
          label: "あなたの態度",
          description:
            "やり取りの中で無意識に表れている振る舞いや表現のクセ。",
        },
        3: {
          label: "相手の態度",
          description:
            "相手が表に見せている姿勢、行動の傾向、心の守り方。",
        },
        4: {
          label: "絆のテーマ",
          description:
            "二人を引き寄せ、あるいは試している中心的な引力と共有課題。",
        },
        5: {
          label: "関係の行方",
          description:
            "このご縁が近い将来へ向かって自然に育んでいく空気感と展望。",
        },
      },
    },
    "celtic-cross": {
      name: "ケルト十字",
      summary:
        "古来より親しまれる10枚引きの本格スプレッド。顕在意識と深層心理、障害、周囲の環境、最終結末まで全景を見通します。",
      slots: {
        0: {
          label: "現在の核心",
          description:
            "いま立っている中心的な状況と、もっとも直接的なテーマ。",
        },
        1: {
          label: "立ちはだかる試練",
          description:
            "核心に交差する直接の障壁、葛藤、あるいは重要な転機。",
        },
        2: {
          label: "顕在意識・目標",
          description:
            "意識的に目指している理想像や、頭の中で描く最善の展望。",
        },
        3: {
          label: "潜在意識・基盤",
          description:
            "心の奥底にある衝動、過去の記憶、無意識の前提や信念。",
        },
        4: {
          label: "近い過去",
          description:
            "つい最近過ぎ去り、今もなお余韻を残している出来事や流れ。",
        },
        5: {
          label: "近い未来",
          description:
            "まもなく視界に現れる新しい動きと、次の章の幕開け。",
        },
        6: {
          label: "自身の姿勢",
          description:
            "この問題に向き合うあなたの内面状態、自信の度合い、対処の癖。",
        },
        7: {
          label: "周囲の環境",
          description:
            "周りの人々や場の空気感、自分では動かしがたい外的要因。",
        },
        8: {
          label: "希望と恐れ",
          description:
            "密かに願っている奇跡、あるいは心の隅で案じている展開。",
        },
        9: {
          label: "最終結末",
          description:
            "明暗すべての糸が束ねられた先に待つ、この旅の到達点。",
        },
      },
    },
  },
};

export interface CategoryMetaLocale {
  name: string;
  sampleQuestions: string[];
}

export const CATEGORY_TRANSLATIONS: Record<
  NonZhLocale,
  Record<ReadingCategoryId, CategoryMetaLocale>
> = {
  en: {
    love: {
      name: "Love & Bonds",
      sampleQuestions: [
        "How will the warmth and closeness of this connection evolve over the next three months?",
        "What unspoken feeling is resting deepest in their heart right now?",
        "What core emotional pattern am I being invited to notice and heal in love?",
        "Is a meaningful new connection worth opening my heart to approaching soon?",
      ],
    },
    career: {
      name: "Career & Calling",
      sampleQuestions: [
        "What long-term growth can my current role or project still offer me?",
        "If I choose to change roles or pivot now, what openings and tests await?",
        "What shift in workplace communication or collaboration will serve me best?",
        "How can I break through my current career plateau over the next six months?",
      ],
    },
    wealth: {
      name: "Wealth & Flow",
      sampleQuestions: [
        "How is my financial flow moving right now, and where should I stay steady?",
        "Does the investment or major purchase I am considering align with my long-term well-being?",
        "What subtle block is keeping me from unlocking stronger streams of abundance?",
        "How can I cultivate steadier resources and resilience over the coming quarter?",
      ],
    },
    study: {
      name: "Study & Mastery",
      sampleQuestions: [
        "How well-aligned is my preparation for the upcoming exam or evaluation?",
        "How can I refine my study rhythm and methods to absorb knowledge more deeply?",
        "Which path of further study or new skill best resonates with my natural gifts?",
        "What is scattering my focus right now, and how can I return to deep flow?",
      ],
    },
    decision: {
      name: "Crossroads",
      sampleQuestions: [
        "Between the two paths before me, what hidden costs and rewards does each hold?",
        "What unfolds if I take a brave step toward the choice my heart truly desires?",
        "Is there a crucial blind spot in this situation that I haven't yet noticed?",
        "Is this the moment to act decisively, or to pause and observe a little longer?",
      ],
    },
    general: {
      name: "General Oracle",
      sampleQuestions: [
        "What is the single most important message the universe wants me to hear today?",
        "Over the coming month, where lie my bright peaks and the quiet shoals to watch for?",
        "What am I ready to release now so the next chapter of my life can enter?",
        "What unexpected blessing or gentle stroke of grace is quietly drawing near?",
      ],
    },
  },
  ja: {
    love: {
      name: "恋愛・絆",
      sampleQuestions: [
        "これからの3ヶ月で、この関係の距離感や温度はどう移ろっていくでしょうか？",
        "相手が今、胸の奥に秘めていてまだ言葉にしていない本音は何ですか？",
        "親密な関係の中で、私が気づき癒やすべき大切なテーマは何でしょうか？",
        "近い将来、心を開いて向き合える新しいご縁は訪れますか？",
      ],
    },
    career: {
      name: "仕事・天職",
      sampleQuestions: [
        "今の仕事やプロジェクトには、まだどのような長期的成長の余地がありますか？",
        "いま転職や方向転換を選ぶとしたら、どんな好機と試練が待っていますか？",
        "職場でのコミュニケーションや連携において、見直すべき工夫は何でしょうか？",
        "これからの半年で、現在のキャリアの停滞期をどう突破すればよいですか？",
      ],
    },
    wealth: {
      name: "金運・豊かさ",
      sampleQuestions: [
        "最近の収入やお金の流れはどのような傾向にあり、どこを守るべきですか？",
        "いま検討している投資や大きな出費は、長期的な実りにつながりますか？",
        "より豊かな収入の扉を開くうえで、無意識のブレーキになっているものは何ですか？",
        "次の季節に向けて、堅実に資産や資源を育てるにはどう動くべきでしょうか？",
      ],
    },
    study: {
      name: "学業・成長",
      sampleQuestions: [
        "近づいている試験や審査に向けて、現在の準備状態はどう映っていますか？",
        "学習のリズムや進め方をどう整えれば、理解と定着がぐっと深まりますか？",
        "進学・資格・新しいスキルの中で、私の資質にもっとも調和する方向はどこですか？",
        "今の集中力を散らしている要因は何で、どうすれば深い没入感を取り戻せますか？",
      ],
    },
    decision: {
      name: "選択・転機",
      sampleQuestions: [
        "目の前の二つの選択肢には、それぞれどんな隠れた代償と実りがありますか？",
        "心の奥で本当に望んでいるほうへ一歩踏み出したら、何が動き出しますか？",
        "この件について、私が見落としている大切な盲点はありますか？",
        "今は思い切って動くべきタイミングですか、それとも静観して待つべきですか？",
      ],
    },
    general: {
      name: "総合運・啓示",
      sampleQuestions: [
        "今この瞬間、星々が私にいちばん届けたい大切なメッセージは何ですか？",
        "これからの1ヶ月で、運気が高まる追い風と気をつけたい揺らぎはどこにありますか？",
        "人生の次の章を迎え入れるために、今もっとも手放すべきものは何でしょうか？",
        "今日や近い将来、思いがけない幸運はどのような形で近づいていますか？",
      ],
    },
  },
};

export interface ThemeMetaLocale {
  name: string;
  clothName: string;
  tagline: string;
}

export const THEME_TRANSLATIONS: Record<
  NonZhLocale,
  Record<BuiltInThemeId, ThemeMetaLocale> &
    Partial<Record<CustomThemeId, ThemeMetaLocale>>
> = {
  en: {
    "celestial-velvet": {
      name: "Celestial Velvet",
      clothName: "Obsidian Astrolabe Velvet",
      tagline:
        "Deep obsidian velvet and antique gold leaf—gazing into fate beneath a quiet dome.",
    },
    "emerald-salon": {
      name: "Emerald Salon",
      clothName: "Vintage Emerald Velvet",
      tagline:
        "Victorian salon velvet and warm brass candlelight—refined, hushed, and timeless.",
    },
    "astral-nebula": {
      name: "Astral Nebula",
      clothName: "Astral Aurora Glass Cloth",
      tagline:
        "Indigo nebulae and icy cyan auroras woven into a luminous, weightless sanctuary.",
    },
    "parchment-linen": {
      name: "Parchment Linen",
      clothName: "Handwoven Natural Linen",
      tagline:
        "Warm parchment and illuminated-manuscript charm—gentle divination in afternoon sunlight.",
    },
    "lunar-ink": {
      name: "Lunar Ink",
      clothName: "Sumi Ink & Vermilion Brocade",
      tagline:
        "Minimalist ink-wash shadows and a seal of vermilion—clarity emerging from stillness.",
    },
  },
  ja: {
    "celestial-velvet": {
      name: "星夜ベルベット",
      clothName: "黒曜の星盤ベルベット",
      tagline:
        "深い黒曜と古典の箔押し。静謐な星穹の下で運命の軌跡を見つめる",
    },
    "emerald-salon": {
      name: "エメラルド・サロン",
      clothName: "深緑ヴィンテージ・ベルベット",
      tagline:
        "ヴィクトリア朝サロンの深緑ベルベットと真鍮の燭火、優雅で温かな気配",
    },
    "astral-nebula": {
      name: "星雲オーロラ",
      clothName: "星界オーロラ琉璃クロス",
      tagline:
        "藍紫の星雲と氷青のオーロラが織りなす、透き通る星界の静域",
    },
    "parchment-linen": {
      name: "羊皮紙リネン",
      clothName: "手織り生成りリネン",
      tagline:
        "温もりある羊皮紙と古写本の手触り、午後の陽だまりに包まれる穏やかな時間",
    },
    "lunar-ink": {
      name: "月影墨染",
      clothName: "玄墨と朱印の織錦",
      tagline:
        "静謐な水墨の陰影に一滴の朱砂。余白の奥から微かな兆しが浮かび上がる",
    },
  },
};

export interface DeckMetaLocale {
  name: string;
  subtitle: string;
  description: string;
  badge: string;
}

const muchaCount = MUCHA_AVAILABLE_SLUGS.size;

export const DECK_TRANSLATIONS: Record<
  NonZhLocale,
  Record<BuiltInDeckId, DeckMetaLocale> &
    Partial<Record<CustomDeckId, DeckMetaLocale>>
> = {
  en: {
    "rider-waite": {
      name: "Rider-Waite-Smith",
      subtitle: "1909 Classic HD Restoration · Full 78 Cards",
      description:
        "Pamela Colman Smith's iconic cornerstone of modern Tarot, restored in crisp detail with all 22 Major and 56 Minor Arcana.",
      badge: "Full 78 Cards",
    },
    "mucha-hamster": {
      name: "Mucha Hamster Tarot",
      subtitle:
        muchaCount >= 78
          ? "Art Nouveau Lithograph Edition · Full 78 Cards"
          : `Art Nouveau Lithograph Edition · ${muchaCount}/78 Cards`,
      description:
        muchaCount >= 78
          ? "An original 78-card collector's deck blending Alphonse Mucha's Art Nouveau floral arches with endearing hamster protagonists and a celestial twin-hamster card back."
          : `An original Art Nouveau deck blending Mucha's floral arches with charming hamster illustrations (${muchaCount}/78 artworks complete with custom card back).`,
      badge: muchaCount >= 78 ? "Full 78 Cards" : `HD ${muchaCount}/78`,
    },
  },
  ja: {
    "rider-waite": {
      name: "ライダー・ウェイト版",
      subtitle: "1909年古典高精細修復 · 全78枚",
      description:
        "パメラ・コールマン・スミスが描いた現代タロットの礎。大アルカナ22枚と小アルカナ56枚の全78枚を高精細に収録。",
      badge: "全78枚収録",
    },
    "mucha-hamster": {
      name: "ミュシャ・ハムスタータロット",
      subtitle:
        muchaCount >= 78
          ? "アール・ヌーヴォー石版画典蔵 · 全78枚"
          : `アール・ヌーヴォー石版画典蔵 · ${muchaCount}/78枚収録`,
      description:
        muchaCount >= 78
          ? "アルフォンス・ミュシャ風の優美な装飾曲線と花環に愛らしいハムスターが息づく、全78枚のオリジナル高精細デッキ。専用の双子星夜バック付き。"
          : `アール・ヌーヴォーの装飾曲線と癒やしのハムスターが織りなすオリジナルデッキ（現在 ${muchaCount}/78 枚の原画と専用カードバックを収録）。`,
      badge: muchaCount >= 78 ? "全78枚収録" : `高精細 ${muchaCount}/78`,
    },
  },
};

export interface NameDescLocale {
  name: string;
  desc: string;
}

export const CLOTH_MATERIAL_TRANSLATIONS: Record<
  Locale,
  Record<ClothMaterialId, NameDescLocale>
> = {
  zh: {
    velvet: {
      name: "高密丝绒",
      desc: "细腻绒毛肌理与柔润漫反射，最具神殿仪式感",
    },
    linen: {
      name: "粗织亚麻",
      desc: "经纬交错的自然亚麻布纹，博物复古手作质感",
    },
    silk: {
      name: "提花锦缎",
      desc: "宫廷暗纹提花与缎面光泽，随光流动显影",
    },
    suede: {
      name: "哑光麂皮",
      desc: "柔和温润的细微绒粒，低调沉静不反光",
    },
    constellation: {
      name: "织金星纱",
      desc: "斜纹织布夹织细碎金属丝线，微光星点闪烁",
    },
  },
  en: {
    velvet: {
      name: "Plush Velvet",
      desc: "Fine velvety nap and soft diffuse depth for true temple ceremony",
    },
    linen: {
      name: "Woven Linen",
      desc: "Crisp organic warp-and-weft texture with artisanal archival warmth",
    },
    silk: {
      name: "Silk Brocade",
      desc: "Embossed courtly damask weave with luminous sheen shifting in light",
    },
    suede: {
      name: "Brushed Suede",
      desc: "Quiet, matte microfiber softness with understated glare-free calm",
    },
    constellation: {
      name: "Gilded Twill",
      desc: "Diagonal twill woven with fine metallic threads sparkling like stardust",
    },
  },
  ja: {
    velvet: {
      name: "高密度ベルベット",
      desc: "きめ細かな起毛と柔らかな陰影が神殿の荘厳さを演出",
    },
    linen: {
      name: "粗織りリネン",
      desc: "経糸と緯糸が交わる自然な布目、博物誌のような手仕事の質感",
    },
    silk: {
      name: "ジャカード錦緞",
      desc: "宮廷風の織り模様と絹の光沢が光の角度で優雅に浮かび上がる",
    },
    suede: {
      name: "マット・スエード",
      desc: "穏やかな微細起毛が反射を抑え、静かで落ち着いた手触りに",
    },
    constellation: {
      name: "金糸星紗ツイル",
      desc: "綾織りに繊細な金糸を織り込み、星屑のように微かな煌めきを宿す",
    },
  },
};

export const CLOTH_MOTIF_TRANSLATIONS: Record<
  Locale,
  Record<ClothMotifId, NameDescLocale>
> = {
  zh: {
    astrolabe: {
      name: "星盘六芒",
      desc: "经典十二宫星盘刻度与八芒法阵",
    },
    "lunar-phases": {
      name: "月相轮回",
      desc: "盈亏月相环与星月轨线刺绣",
    },
    "mucha-botanical": {
      name: "穆夏藤蔓",
      desc: "新艺术装饰拱门、鸢尾与缠枝花环",
    },
    "celtic-knot": {
      name: "凯尔特结",
      desc: "交织神圣几何与四方神殿方位纹",
    },
    minimal: {
      name: "纯素无纹",
      desc: "纯粹展现织物肌理与光影褶皱",
    },
  },
  en: {
    astrolabe: {
      name: "Astrolabe Sigil",
      desc: "Classic zodiacal astrolabe dial and eight-pointed sacred star",
    },
    "lunar-phases": {
      name: "Lunar Phases",
      desc: "Waxing and waning moon ring woven with celestial orbital lines",
    },
    "mucha-botanical": {
      name: "Mucha Botanical",
      desc: "Art Nouveau gilded arches, irises, and curling botanical wreaths",
    },
    "celtic-knot": {
      name: "Celtic Knot",
      desc: "Interlaced sacred geometry and four cardinal temple emblems",
    },
    minimal: {
      name: "Pure Minimal",
      desc: "Unadorned fabric letting textile weave, folds, and light take center stage",
    },
  },
  ja: {
    astrolabe: {
      name: "星盤アストロラーベ",
      desc: "十二宮の星盤目盛りと八芒星の魔法陣刺繍",
    },
    "lunar-phases": {
      name: "月の満ち欠け",
      desc: "新月から満月へ巡る月相環と星月の軌跡模様",
    },
    "mucha-botanical": {
      name: "ミュシャ花草文様",
      desc: "アール・ヌーヴォーの装飾アーチ、アイリスと絡み合う花環",
    },
    "celtic-knot": {
      name: "ケルト結び",
      desc: "途切れぬ神聖幾何学と四方位の守護文様",
    },
    minimal: {
      name: "無地ミニマル",
      desc: "文様を排し、布地の織り目と陰影の美しさだけを味わう",
    },
  },
};

export const CLOTH_LIGHTING_TRANSLATIONS: Record<
  Locale,
  Record<ClothLightingId, NameDescLocale>
> = {
  zh: {
    candlelight: {
      name: "暖黄烛光",
      desc: "模拟桌畔烛火温润微曳与深邃暗角",
    },
    moonlight: {
      name: "清冷月光",
      desc: "斜向银蓝冷光勾勒织物褶皱起伏",
    },
    spotlight: {
      name: "神殿顶灯",
      desc: "高对比聚焦中心牌阵，四周沉入暗夜",
    },
    ambient: {
      name: "柔和自然",
      desc: "均衡温润漫射光，适合浅色与长时阅读",
    },
  },
  en: {
    candlelight: {
      name: "Warm Candlelight",
      desc: "Gentle flickering amber glow with rich, intimate shadow vignette",
    },
    moonlight: {
      name: "Cool Moonlight",
      desc: "Slanted silver-blue illumination tracing every sculpted fabric fold",
    },
    spotlight: {
      name: "Altar Spotlight",
      desc: "High-contrast overhead beam focusing the spread against deep night",
    },
    ambient: {
      name: "Soft Daylight",
      desc: "Balanced diffuse illumination ideal for light cloths and long reading",
    },
  },
  ja: {
    candlelight: {
      name: "暖かな燭光",
      desc: "卓上のキャンドルのように揺らぐ温かな光と深い陰影",
    },
    moonlight: {
      name: "澄んだ月光",
      desc: "斜めから差し込む銀青の冷光が布のドレープを繊細に浮かび上がらせる",
    },
    spotlight: {
      name: "神殿スポット光",
      desc: "中央のスプレッドに光を集め、周囲を深い夜陰に沈める演出",
    },
    ambient: {
      name: "柔らかな自然光",
      desc: "均一で目に優しい拡散光。明るいクロスや長時間のリーディングに最適",
    },
  },
};

export interface DeckPoolPresetLocale {
  name: string;
  badge: string;
  desc: string;
  shortLabel: string;
}

export const DECK_POOL_PRESET_TRANSLATIONS: Record<
  string,
  Record<Locale, DeckPoolPresetLocale>
> = {
  "full-78": {
    zh: {
      name: "完整 78 张全牌组",
      badge: "标准伟特 · 全维占卜",
      desc: "22 张大阿卡纳 + 56 张小阿卡纳，兼顾宏大命运课题与日常细节脉络。",
      shortLabel: "全牌",
    },
    en: {
      name: "Full 78-Card Deck",
      badge: "Classic RWS · Complete",
      desc: "All 22 Major Arcana and 56 Minor Arcana, uniting archetypal destiny with everyday nuance.",
      shortLabel: "Full",
    },
    ja: {
      name: "フルデッキ 78枚",
      badge: "標準ウェイト · 全領域",
      desc: "大アルカナ22枚＋小アルカナ56枚。大きな運命のテーマから日常の細部まで網羅します。",
      shortLabel: "フル",
    },
  },
  "major-22": {
    zh: {
      name: "仅大阿卡纳 22 张",
      badge: "马赛 / 欧陆流派",
      desc: "仅纳入 0–XXI 大阿卡纳，聚焦灵魂课题、人生重大转折与高维启示。",
      shortLabel: "仅大牌",
    },
    en: {
      name: "Major Arcana Only (22)",
      badge: "Marseille · Archetypal",
      desc: "Cards 0–XXI only, distilled to soul lessons, pivotal turning points, and higher insight.",
      shortLabel: "Major",
    },
    ja: {
      name: "大アルカナのみ 22枚",
      badge: "マルセイユ・欧州流派",
      desc: "0〜XXIの大アルカナのみを使用。魂の課題や人生の大きな転機に焦点を絞ります。",
      shortLabel: "大アルカナ",
    },
  },
  "minor-56": {
    zh: {
      name: "仅小阿卡纳 56 张",
      badge: "日常事件 · 细节推演",
      desc: "仅纳入四元素数字牌与宫廷牌，专注现实生活进展、具体事务与行动趋势。",
      shortLabel: "仅小牌",
    },
    en: {
      name: "Minor Arcana Only (56)",
      badge: "Daily Flow · Practical",
      desc: "Pips and Court cards across all four suits, focused on concrete developments and daily momentum.",
      shortLabel: "Minor",
    },
    ja: {
      name: "小アルカナのみ 56枚",
      badge: "日常の展開・実務",
      desc: "四大元素の数札とコートカードのみで構成。具体的な出来事や行動の推移を読み解きます。",
      shortLabel: "小アルカナ",
    },
  },
  "pips-40": {
    zh: {
      name: "仅数字牌 40 张",
      badge: "纯事件周期 · Ace–10",
      desc: "排除大牌与宫廷人物，纯粹观察四元素从萌芽（Ace）到圆满（10）的节奏。",
      shortLabel: "数字牌",
    },
    en: {
      name: "Numbered Pips Only (40)",
      badge: "Pure Cycles · Ace–10",
      desc: "Excludes Major and Court cards to trace the pure elemental arc from Ace to Ten.",
      shortLabel: "Pips",
    },
    ja: {
      name: "数札のみ 40枚",
      badge: "純粋な周期 · A〜10",
      desc: "大アルカナと人物札を除き、四大元素が芽生え（エース）から完結（10）へ至る流れを辿ります。",
      shortLabel: "数札",
    },
  },
  "major-court-38": {
    zh: {
      name: "大牌 + 宫廷人物 38 张",
      badge: "命运原型 · 人物互动",
      desc: "22 张大阿卡纳配 16 张宫廷牌，擅长剖析关系角色定位与关键贵人动态。",
      shortLabel: "大牌+宫廷",
    },
    en: {
      name: "Major + Court (38)",
      badge: "Archetypes · People",
      desc: "22 Major Arcana paired with 16 Court cards—ideal for relationship dynamics and key figures.",
      shortLabel: "Major+Court",
    },
    ja: {
      name: "大アルカナ＋人物札 38枚",
      badge: "運命原型・人間関係",
      desc: "大アルカナ22枚とコートカード16枚の組み合わせ。関係性の役割やキーパーソンの動きに強い構成です。",
      shortLabel: "大+人物",
    },
  },
  "court-16": {
    zh: {
      name: "仅宫廷人物牌 16 张",
      badge: "人物画像 · 性格洞察",
      desc: "侍从、骑士、王后、国王 16 张人物牌，专测他人性格、心态与角色特质。",
      shortLabel: "宫廷牌",
    },
    en: {
      name: "Court Cards Only (16)",
      badge: "Portraits · Personality",
      desc: "The 16 Pages, Knights, Queens, and Kings for reading character, mindset, and personal roles.",
      shortLabel: "Court",
    },
    ja: {
      name: "コートカードのみ 16枚",
      badge: "人物像・気質洞察",
      desc: "ペイジ・ナイト・クイーン・キングの16枚のみ。相手の性格や心境、役割を映し出します。",
      shortLabel: "人物札",
    },
  },
  custom: {
    zh: {
      name: "自定义牌池",
      badge: "自由筛选",
      desc: "按元素花色、牌组类型或单张排除规则定制专属抽牌范围。",
      shortLabel: "自定义",
    },
    en: {
      name: "Custom Pool",
      badge: "Tailored",
      desc: "Custom selection configured by arcana groups, elemental suits, or individual exclusions.",
      shortLabel: "Custom",
    },
    ja: {
      name: "カスタムデッキ",
      badge: "自由構成",
      desc: "アルカナ種別・スート・個別除外を自由に組み合わせた専用デッキ構成。",
      shortLabel: "カスタム",
    },
  },
  "love-cups-36": {
    zh: {
      name: "情感专测（大牌+圣杯）",
      badge: "36 张",
      desc: "22 大阿卡纳 + 14 圣杯牌，聚焦感情共振与情绪流动",
      shortLabel: "情感",
    },
    en: {
      name: "Love Focus (Major + Cups)",
      badge: "36 Cards",
      desc: "22 Major Arcana + 14 Cups for emotional resonance and heart-to-heart bonds.",
      shortLabel: "Love",
    },
    ja: {
      name: "恋愛特化（大アルカナ＋カップ）",
      badge: "36枚",
      desc: "大アルカナ22枚＋カップ14枚。心の共鳴や感情の流れに集中します。",
      shortLabel: "恋愛",
    },
  },
  "career-wealth-50": {
    zh: {
      name: "事业财富（大牌+权杖+星币）",
      badge: "50 张",
      desc: "22 大阿卡纳 + 权杖与星币 28 张，聚焦行动力与现实收获",
      shortLabel: "事业财富",
    },
    en: {
      name: "Career & Wealth (Major + Wands + Pentacles)",
      badge: "50 Cards",
      desc: "22 Major Arcana + 28 Wands & Pentacles for ambition, action, and tangible harvest.",
      shortLabel: "Career",
    },
    ja: {
      name: "仕事・金運（大＋ワンド＋ペンタクル）",
      badge: "50枚",
      desc: "大アルカナ22枚＋ワンド＆ペンタクル28枚。行動力と現実的な成果に焦点を当てます。",
      shortLabel: "仕事・金運",
    },
  },
  "clarity-swords-36": {
    zh: {
      name: "思辨抉择（大牌+宝剑）",
      badge: "36 张",
      desc: "22 大阿卡纳 + 14 宝剑牌，专注清晰判断与局势破冰",
      shortLabel: "思辨",
    },
    en: {
      name: "Clarity & Choice (Major + Swords)",
      badge: "36 Cards",
      desc: "22 Major Arcana + 14 Swords for lucid judgment, truth, and decisive breakthroughs.",
      shortLabel: "Clarity",
    },
    ja: {
      name: "思索・決断（大アルカナ＋ソード）",
      badge: "36枚",
      desc: "大アルカナ22枚＋ソード14枚。明晰な判断と停滞の打開に特化します。",
      shortLabel: "決断",
    },
  },
};
