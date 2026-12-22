// Home page copy and stock photos — edit here.
// Accent word: wrap ONE word per heading in *asterisks*; it is drawn in the accent style (bold + accent colour in
// Arabic, display italic in English).
//
// Photos under /assets/stock/ are free Unsplash placeholders until the shop's own photos are added.
// To replace one, drop your photo in public/ and change its path below (keep roughly the same shape).

import type { Locale } from "@/lib/i18n";

type L<T> = Record<Locale, T>;

export const HOME_IMAGES = {
  hero: "/assets/stock/hero.jpg",
  story: "/assets/stock/story.jpg",
  featured: "/assets/stock/featured.jpg",
  categories: {
    suit: "/assets/stock/cat-suits.jpg",
    jacket: "/assets/stock/cat-jackets.jpg",
    trousers: "/assets/stock/cat-trousers.jpg",
    coat: "/assets/stock/cat-coats.jpg",
  },
  strip: [
    "/assets/stock/strip-1.jpg",
    "/assets/stock/strip-2.jpg",
    "/assets/stock/strip-3.jpg",
    "/assets/stock/strip-4.jpg",
    "/assets/stock/strip-5.jpg",
    "/assets/stock/strip-6.jpg",
  ],
  message: ["/assets/stock/msg-1.jpg", "/assets/stock/msg-2.jpg", "/assets/stock/msg-3.jpg"],
};

export const HOME_COPY = {
  hero: {
    lines: { ar: ["اختار", "*القماش*", "وإحنا نفصّله."], en: ["Choose the", "*fabric*.", "We craft the suit."] } as L<string[]>,
    sentence: {
      ar: "أقمشة راقية وخياطة بالمقاس في وسط البلد، القاهرة.",
      en: "Fine fabrics and bespoke tailoring in Downtown Cairo.",
    } as L<string>,
    statLabel: { ar: "نوع قماش متاح للتفصيل", en: "fabrics ready to tailor" } as L<string>,
  },
  fabrics: {
    title: { ar: ["أقمشة مختارة،", "جاهزة *للتفصيل*"], en: ["Selected fabrics,", "ready for *tailoring*"] } as L<string[]>,
  },
  story: {
    ar: "دار المصطفى للأقمشة الرجالية الفاخرة والتفصيل حسب الطلب، *حرفية* كلاسيكية في قلب القاهرة. نختار أفضل الأقمشة من مصادر موثوقة. خياطة احترافية تناسب *قياساتك* تماماً. نرافقك في كل خطوة من الاختيار حتى التسليم.",
    en: "House of Al-Mostafa for fine menswear fabrics and bespoke tailoring, classic *craftsmanship* in the heart of Cairo. We source only the finest fabrics from trusted suppliers. Expert tailoring crafted to your exact *measurements*. We guide you from fabric selection to final fitting.",
  } as L<string>,
  categories: {
    title: { ar: ["تصفح أقمشتنا", "حسب *القطعة*"], en: ["Browse our fabrics", "by *garment*"] } as L<string[]>,
    explore: { ar: "استكشف أقمشة", en: "Explore" } as L<string>,
    shop: { ar: "استعرض الأقمشة", en: "Explore Fabrics" } as L<string>,
    items: [
      { key: "suit", ar: "البدل", en: "Suiting" },
      { key: "jacket", ar: "الجاكيتات", en: "Jacketing" },
      { key: "trousers", ar: "البناطيل", en: "Trousering" },
      { key: "coat", ar: "المعاطف", en: "Overcoating" },
    ] as const,
  },
  featured: {
    label: { ar: "قماش مميز", en: "Featured fabric" } as L<string>,
    cta: { ar: "اطلب هذا القماش", en: "Select This Fabric" } as L<string>,
    fallbackTitle: { ar: ["التفصيل", "*الخاص*"], en: ["Bespoke", "*tailoring*"] } as L<string[]>,
    fallbackText: {
      ar: "خياطة احترافية تناسب قياساتك تماماً، ونرافقك في كل خطوة من الاختيار حتى التسليم.",
      en: "Expert tailoring crafted to your exact measurements, from fabric selection to final fitting.",
    } as L<string>,
    fallbackCta: { ar: "اعرف أكتر", en: "Learn more" } as L<string>,
  },
  strip: {
    ar: ["بدل", "كتان", "رسمي", "سهرة", "تنسيق", "المحل"],
    en: ["Suits", "Linen", "Formal", "Evening", "Styling", "Showroom"],
  } as L<string[]>,
  reviews: {
    title: { ar: ["آراء", "*عملائنا*"], en: ["What our", "*clients* say"] } as L<string[]>,
    basedOn: { ar: "متوسط تقييم {n} عملاء", en: "Average of {n} client reviews" } as L<string>,
  },
  message: {
    text: {
      ar: "مواعيد خاصة ومتابعة شخصية: *تفصيل* على مقاسك من اختيار القماش حتى *التسليم*",
      en: "Private fittings and personal follow-up: *tailoring* to your measurements, from fabric to final *fitting*",
    } as L<string>,
    cta: { ar: "احجز جلسة قياسك الآن", en: "Book Your Private Fitting" } as L<string>,
    secondary: { ar: "شوف خطوات التفصيل", en: "See How Bespoke Works" } as L<string>,
  },
};

// ⚠️ PLACEHOLDER REVIEWS — written as samples at the owner's request, not from real customers.
// Replace them with real reviews (or remove the block) before the site goes live: showing invented reviews to
// shoppers as if they were real is misleading and can break consumer-protection rules.
export const REVIEWS: { name: L<string>; meta: L<string>; text: L<string>; rating: number }[] = [
  {
    name: { ar: "محمود السيد", en: "Mahmoud El-Sayed" },
    meta: { ar: "بدلة صوف · القاهرة", en: "Wool suit · Cairo" },
    text: {
      ar: "اشتريت صوف كحلي وفصّلت بدلة الفرح عندهم. القماش ممتاز والمقاس مظبوط من أول بروفة.",
      en: "I bought navy wool and had my wedding suit made here. Excellent cloth, and the fit was right from the first fitting.",
    },
    rating: 5,
  },
  {
    name: { ar: "أحمد عبد الرحمن", en: "Ahmed Abdel-Rahman" },
    meta: { ar: "جاكيت · وسط البلد", en: "Jacket · Downtown" },
    text: {
      ar: "خدمة محترمة جداً. ساعدوني أختار قماش جاكيت يناسب الشغل، والسعر كان معقول.",
      en: "Very respectful service. They helped me choose a jacket cloth for work, at a fair price.",
    },
    rating: 5,
  },
  {
    name: { ar: "كريم مصطفى", en: "Karim Mostafa" },
    meta: { ar: "بدلة كاملة · مدينة نصر", en: "Full suit · Nasr City" },
    text: {
      ar: "دي تاني مرة أفصّل عندهم. التشطيب نضيف والتسليم في المعاد اللي اتفقنا عليه.",
      en: "My second suit with them. Clean finishing and delivered on the day we agreed.",
    },
    rating: 5,
  },
  {
    name: { ar: "عمر حسن", en: "Omar Hassan" },
    meta: { ar: "طلب أونلاين · الجيزة", en: "Online order · Giza" },
    text: {
      ar: "طلبت قماش من الموقع ووصلني تاني يوم. الألوان زي الصور بالظبط.",
      en: "Ordered fabric online and it arrived the next day. The colours match the photos exactly.",
    },
    rating: 4,
  },
  {
    name: { ar: "يوسف إبراهيم", en: "Youssef Ibrahim" },
    meta: { ar: "بنطلون وجاكيت · المعادي", en: "Trousers & jacket · Maadi" },
    text: {
      ar: "البروفة كانت دقيقة جداً، والخياط اهتم بكل تفصيلة في الكتف والأكمام.",
      en: "A very precise fitting; the tailor cared about every detail in the shoulders and sleeves.",
    },
    rating: 5,
  },
];
