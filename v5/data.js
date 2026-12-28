// All structured portfolio data sourced verbatim from https://islamelmenshawy.github.io/islam-site/v2/

export const PROFILE = {
  name: "إسلام المنشاوي",
  alternateName: "Islam Elmenshawy",
  role: "مبيعات برمجيات B2B · أتمتة مبيعات بالذكاء الاصطناعي",
  currentRole: "باني فرق مبيعات بالذكاء الاصطناعي · +10 سنين B2B",
  location: "مصر والخليج",
  phone: "+20 106 945 2610",
  phoneHref: "tel:+201069452610",
  email: "islam.elmenshawy@gmail.com",
  emailHref: "mailto:islam.elmenshawy@gmail.com",
  linkedin: "https://linkedin.com/in/islam-elmenshawy",
  cvHref: "../v2/cv/",
  whatsappBase: "https://wa.me/201069452610",
  whatsappText:
    "أهلاً إسلام، عايز أحجز مكالمة ١٥ دقيقة بخصوص فريق مبيعات بالذكاء الاصطناعي.",
  get whatsappHref() {
    return `${this.whatsappBase}?text=${encodeURIComponent(this.whatsappText)}`;
  },
  heroLead:
    "أنا إسلام المنشاوي. ببيع برمجيات B2B من أكتر من 10 سنين — ERP وPOS ومتاجر إلكترونية — ودلوقتي ببني فرق مبيعات بالذكاء الاصطناعي جوّه الشركات، وبسلّمها شغّالة بنفسي.",
};

export const ABOUT = {
  title: "باني أنظمة مبيعات، مش كلام على السوشيال.",
  paragraphs: [
    "اشتغلت على بيع أنظمة كاملة لتجار التجزئة والشركات: كاشير ومخزون وERP ومتجر أونلاين. وفي Vodafone على بورتفوليو حلول الأعمال كامل. وسنين كقائد فريق مبيعات.",
    "دلوقتي ببني فرق مبيعات بالذكاء الاصطناعي جوّه الشركات، وبسلّمها شغّالة بنفسي في خمسة أيام.",
  ],
  facts: [
    {
      num: "01",
      text: "أنظمة كاملة في OSOSS وYalla Plus وExpandCart — من أول مكالمة لحد التفعيل.",
    },
    {
      num: "02",
      text: "بورتفوليو حلول الأعمال كامل في Vodafone — بتكلم لغة أي عميل من أول دقيقة.",
    },
    {
      num: "03",
      text: "سنين كقائد فريق: بنيت فرق، درّبتها، وتابعت الأرقام يوم بيوم.",
    },
    {
      num: "04",
      text: "أتمتة مبيعات: CRM على أي منصة، وشات بوتس بأي لغة برمجة، لعملاء في مصر والخليج.",
    },
  ],
};

export const STAGES = [
  { num: "01", title: "إشارات", desc: "مين بيبحث دلوقتي" },
  { num: "02", title: "تأهيل", desc: "مين يستاهل فعلاً" },
  { num: "03", title: "أول رسالة", desc: "مكتوبة لسياقه" },
  { num: "04", title: "ردود", desc: "على الاعتراضات" },
  { num: "05", title: "متابعة", desc: "مش سايب حد ناسي" },
  { num: "06", title: "بايبلاين", desc: "كل حاجة على ملف" },
];

export const PLATFORMS = [
  { name: "ManyChat", tag: "أتمتة" },
  { name: "Salesforce", tag: "CRM" },
  { name: "HubSpot", tag: "CRM" },
  { name: "Zoho CRM", tag: "CRM" },
  { name: "Make", tag: "أتمتة" },
  { name: "ERP/POS", tag: "أنظمة" },
  { name: "Google Sheets", tag: "بيانات" },
  { name: "WhatsApp Business", tag: "تواصل" },
  { name: "Shopify", tag: "متاجر" },
  { name: "Dialogflow", tag: "بوتس" },
  { name: "Microsoft Copilot", tag: "AI" },
  { name: "Vodafone Business", tag: "حلول أعمال" },
];

export const CERTS = [
  { name: "Anthropic", sub: "AI" },
  { name: "Microsoft", sub: "Copilot & Cloud" },
  { name: "Make", sub: "Automation" },
  { name: "Udemy", sub: "Courses" },
  { name: "LinkedIn", sub: "Learning" },
  { name: "Vodafone", sub: "Digital Business Essentials" },
];

export const FAQS = [
  {
    q: "الفريق ده بيشتغل على إيه بالظبط؟",
    a: "على بيانات شركتك: منتجك، أسعارك، وعملاءك. بيجيب الإشارة، يأهّل، يكتب أول رسالة، يرد، يتابع، ويحط كل حاجة على البايبلاين.",
  },
  {
    q: "مين اللي بيبعت الرسايل؟",
    a: "الوكلاء هى اللى بتكتب وتبعت وترد. إنت اللي بتحدد القواعد، وبتشوف الردود قبل ما تطلع لو عايز.",
  },
  {
    q: "كام يوم عشان يشتغل؟",
    a: "خمسة أيام من أول اجتماع لحد التسليم، وأنا اللي ببني وبسلّم بنفسي.",
  },
  {
    q: "بيشتغل مع أنهي CRM؟",
    a: "مع أي منصة بتستخدمها — أو على ملفات لو مفيش CRM أصلاً.",
  },
];

export const WORKS = [
  {
    id: "ai-sales-team",
    index: "001",
    title: "فريق مبيعات بالذكاء الاصطناعي",
    subtitle: "العرض الرئيسي · جاهز في خمسة أيام",
    category: "العرض الرئيسي",
    selected: true,
    accent: {
      bg1: "#0A1E3C",
      bg2: "#071222",
      glow: "#2FD4E4",
      ink: "#F3EFE4",
      badge: "جاهز في 5 أيام",
    },
    image: "assets/3d/offer.png",
    summary:
      "مش بوت بيردّ على أسئلة. فريق وكلاء بيشتغل على بيانات شركتك، وأنا اللي ببنيه وبسلّمه لك شغّال في خمسة أيام.",
    note: "الإشارة والتأهيل وأول رسالة والردود والمتابعة — كلها بتتنفّذ بوكلاء ذكاء اصطناعى، مش بشخص بيبعت بإيده.",
    listTitle: "مراحل النظام الستة",
    items: STAGES.map((s) => ({
      num: s.num,
      title: s.title,
      desc: s.desc,
    })),
    tags: ["AI Agents", "B2B Sales", "5 Days Delivery", "Pipeline"],
    ctaLabel: "نشوف لو ينفع لشركتك",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "baytree",
    index: "002",
    title: "Baytree",
    subtitle: "شغل اتعمل فعلاً · إكستنشنز الشعر",
    category: "دراسة حالة",
    selected: true,
    accent: {
      bg1: "#1E1B16",
      bg2: "#0F0D0A",
      glow: "#E6C79C",
      ink: "#F6EFE4",
      badge: "01 — إكستنشنز الشعر",
    },
    image: "assets/3d/work.png",
    summary: "بوت مبيعات على إنستجرام وواتساب، وموقع Shopify كامل للبراند.",
    built:
      "بوت بلغتين عربي وإنجليزي: أسعار وطولات وحجز، ومتجر Shopify كامل.",
    listTitle: "اللي اتبني فعلاً",
    items: [
      {
        num: "01",
        title: "بوت مبيعات بلغتين",
        desc: "على إنستجرام وواتساب (عربي وإنجليزي) للرد على الأسعار والطولات والحجز.",
      },
      {
        num: "02",
        title: "متجر Shopify كامل",
        desc: "بناء وتجهيز متجر البراند الكامل على منصة Shopify.",
      },
    ],
    tags: ["Instagram Bot", "WhatsApp", "Shopify", "AR / EN"],
    ctaLabel: "اطلب نظام مماثل",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "iqs",
    index: "003",
    title: "IQS",
    subtitle: "شغل اتعمل فعلاً · برنامج صحي، لبنان",
    category: "دراسة حالة",
    selected: true,
    accent: {
      bg1: "#0E2429",
      bg2: "#071418",
      glow: "#2FD4E4",
      ink: "#EDF6F7",
      badge: "02 — برنامج صحي، لبنان",
    },
    image: "assets/3d/data.png",
    summary:
      "أتمتة ManyChat مربوطة بـ CRM على Google Sheets، وموقع الحجز بتاعهم.",
    built:
      "رد تلقائي لكل إعلان، وCRM على Google Sheets، وموقع حجز بأربع أسئلة.",
    listTitle: "اللي اتبني فعلاً",
    items: [
      {
        num: "01",
        title: "أتمتة ManyChat",
        desc: "رد تلقائي مخصّص لكل إعلان لتحويل التفاعل لمحادثات جاهزة.",
      },
      {
        num: "02",
        title: "CRM على Google Sheets",
        desc: "تسجيل وتتبع بيانات العملاء وحالاتهم تلقائياً.",
      },
      {
        num: "03",
        title: "موقع حجز بأربع أسئلة",
        desc: "تأهيل سريع قبل الحجز بدون تعقيد.",
      },
    ],
    tags: ["ManyChat", "Google Sheets CRM", "Booking Site", "Lebanon"],
    ctaLabel: "اطلب نظام مماثل",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "signals-qualification",
    index: "004",
    title: "01 إشارات · 02 تأهيل",
    subtitle: "مراحل النظام · وكلاء الذكاء الاصطناعي",
    category: "مراحل النظام",
    selected: false,
    accent: {
      bg1: "#101E30",
      bg2: "#090F18",
      glow: "#58B9FF",
      ink: "#F2F4F8",
      badge: "وكلاء AI",
    },
    image: null,
    summary:
      "أول مرحلتين في فريق المبيعات: رصد مين بيبحث دلوقتي، وتأهيل مين يستاهل فعلاً على بيانات شركتك.",
    listTitle: "تفاصيل المرحلتين",
    items: [
      {
        num: "01",
        title: "إشارات",
        desc: "مين بيبحث دلوقتي — رصد الإشارات والاهتمام الفعلي بدون بحث يدوي.",
      },
      {
        num: "02",
        title: "تأهيل",
        desc: "مين يستاهل فعلاً — فلترة وتقييم على بيانات منتجك وأسعارك وعملائك.",
      },
    ],
    tags: ["Signals", "Qualification", "AI Agents"],
    ctaLabel: "احجز مكالمة 15 دقيقة",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "first-message-replies",
    index: "005",
    title: "03 أول رسالة · 04 ردود",
    subtitle: "مراحل النظام · وكلاء الذكاء الاصطناعي",
    category: "مراحل النظام",
    selected: false,
    accent: {
      bg1: "#161B22",
      bg2: "#0B0E12",
      glow: "#2FD4E4",
      ink: "#F2F2F2",
      badge: "وكلاء AI",
    },
    image: null,
    summary:
      "كتابة أول رسالة مخصّصة لسياق العميل، والرد على الاعتراضات تلقائياً وفق القواعد اللي بتحددها.",
    listTitle: "تفاصيل المرحلتين",
    items: [
      {
        num: "03",
        title: "أول رسالة",
        desc: "مكتوبة لسياقه — رسالة افتتاحية مبنية على بيانات العميل مش قالب عام.",
      },
      {
        num: "04",
        title: "ردود",
        desc: "على الاعتراضات — إجابات مدروسة من بيانات منتجك وأسعارك، وتقدر تراجعها قبل ما تطلع لو عايز.",
      },
    ],
    tags: ["Outreach", "Objection Handling", "AI Agents"],
    ctaLabel: "احجز مكالمة 15 دقيقة",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "followup-pipeline",
    index: "006",
    title: "05 متابعة · 06 بايبلاين",
    subtitle: "مراحل النظام · وكلاء الذكاء الاصطناعي",
    category: "مراحل النظام",
    selected: false,
    accent: {
      bg1: "#0F2220",
      bg2: "#081211",
      glow: "#3AE07C",
      ink: "#F0F7F4",
      badge: "وكلاء AI",
    },
    image: null,
    summary:
      "متابعة مستمرة مش سايبة حد منسي، وكل حاجة متسجّلة ومنظّمة على البايبلاين أو الـ CRM بتاعك.",
    listTitle: "تفاصيل المرحلتين",
    items: [
      {
        num: "05",
        title: "متابعة",
        desc: "مش سايب حد ناسي — متابعة تلقائية ومنظّمة لحد ما يتحول العميل لاجتماع أو صفقة.",
      },
      {
        num: "06",
        title: "بايبلاين",
        desc: "كل حاجة على ملف — شغال مع أي CRM بتستخدمه، أو على ملفات لو مفيش CRM أصلاً.",
      },
    ],
    tags: ["Follow-up", "Pipeline", "CRM"],
    ctaLabel: "احجز مكالمة 15 دقيقة",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "b2b-experience",
    index: "007",
    title: "+10 سنين مبيعات B2B",
    subtitle: "مين أنا · ERP · POS · E-COM",
    category: "الخبرة",
    selected: true,
    accent: {
      bg1: "#1D1B18",
      bg2: "#0E0D0B",
      glow: "#F3EFE4",
      ink: "#F3EFE4",
      badge: "ERP · POS · E-COM",
    },
    image: "assets/portrait-520.jpg",
    summary: ABOUT.paragraphs[0],
    listTitle: "محطات الخبرة",
    items: ABOUT.facts.map((f) => ({
      num: f.num,
      title: "",
      desc: f.text,
    })),
    tags: ["OSOSS", "Yalla Plus", "ExpandCart", "Vodafone"],
    ctaLabel: "افتح السيرة الذاتية",
    ctaHref: PROFILE.cvHref,
  },
  {
    id: "platforms",
    index: "008",
    title: "المنصات والأدوات",
    subtitle: "بيشتغل عليها · 12 منصة",
    category: "الأدوات",
    selected: true,
    accent: {
      bg1: "#141826",
      bg2: "#090B12",
      glow: "#7AA2FF",
      ink: "#F2F4F8",
      badge: "12 منصة",
    },
    image: null,
    summary:
      "أنظمة CRM، أتمتة، شات بوتس، متاجر إلكترونية، وحلول أعمال — مربوطة كلها في دورة مبيعات واحدة.",
    listTitle: "المنصات",
    gridItems: PLATFORMS.map((p) => ({ name: p.name, sub: p.tag })),
    tags: ["CRM", "Automation", "Chatbots", "ERP/POS", "Shopify"],
    ctaLabel: "احجز مكالمة 15 دقيقة",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "certifications",
    index: "009",
    title: "الشهادات والاعتمادات",
    subtitle: "شهادات من · 6 جهات",
    category: "الشهادات",
    selected: false,
    accent: {
      bg1: "#1F1824",
      bg2: "#0E0B11",
      glow: "#D4A5FF",
      ink: "#F5F0FA",
      badge: "6 جهات",
    },
    image: null,
    summary: "شهادات معتمدة في الذكاء الاصطناعي، الأتمتة، وحلول الأعمال الرقمية.",
    listTitle: "شهادات من",
    gridItems: CERTS.map((c) => ({ name: c.name, sub: c.sub })),
    tags: ["Anthropic", "Microsoft", "Make", "Udemy", "LinkedIn", "Vodafone"],
    ctaLabel: "افتح السيرة الذاتية",
    ctaHref: PROFILE.cvHref,
  },
  {
    id: "faq",
    index: "010",
    title: "أسئلة بتتكرر",
    subtitle: "FAQ · 4 إجابات واضحة",
    category: "أسئلة شائعة",
    selected: true,
    accent: {
      bg1: "#1A1C1E",
      bg2: "#0C0D0E",
      glow: "#F2F2F2",
      ink: "#F2F2F2",
      badge: "FAQ",
    },
    image: "assets/3d/faq.png",
    summary: "إجابات مباشرة على أكتر أسئلة بتتسأل قبل ما نبدأ.",
    listTitle: "الأسئلة",
    faqs: FAQS,
    tags: ["AI Sales", "CRM", "5 Days", "Automation"],
    ctaLabel: "عندك سؤال تاني؟",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "contact-call",
    index: "011",
    title: "احجز مكالمة 15 دقيقة",
    subtitle: "تواصل مباشر · ابدأ الآن",
    category: "تواصل",
    selected: false,
    accent: {
      bg1: "#0B2620",
      bg2: "#061411",
      glow: "#25D366",
      ink: "#F2FBF6",
      badge: "15 دقيقة",
    },
    image: null,
    summary:
      "نشوف لو فريق مبيعات بالذكاء الاصطناعي ينفع في شركتك، وإيه أول حاجة تتعمل.",
    listTitle: "قنوات التواصل",
    items: [
      { num: "01", title: "واتساب", desc: "أسرع رد مباشر — " + PROFILE.phone },
      { num: "02", title: "اتصال مباشر", desc: PROFILE.phone },
      { num: "03", title: "البريد الإلكتروني", desc: PROFILE.email },
      { num: "04", title: "LinkedIn", desc: "linkedin.com/in/islam-elmenshawy" },
    ],
    tags: ["WhatsApp", "Call", "Email", "LinkedIn"],
    ctaLabel: "احجز المكالمة على واتساب",
    ctaHref: PROFILE.whatsappHref,
  },
];
