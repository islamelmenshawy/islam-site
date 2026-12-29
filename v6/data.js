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
  cvHref: "cv/",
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
      text: "أتمتة مبيعات وتكامل APIs مع أنظمة شركتك (n8n · Make · ManyChat · CRM) لعملاء في مصر والخليج.",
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
  { name: "ManyChat", tag: "أتمتة", logo: "assets/logos/lg-manychat.png" },
  { name: "n8n", tag: "أتمتة AI", logo: "assets/logos/n8n.svg" },
  { name: "Salesforce", tag: "CRM", logo: "assets/logos/salesforce.svg" },
  { name: "HubSpot", tag: "CRM", logo: "assets/logos/hubspot.svg" },
  { name: "Zoho CRM", tag: "CRM", logo: "assets/logos/zoho.svg" },
  { name: "Make", tag: "أتمتة", logo: "assets/logos/make.svg" },
  { name: "ERP/POS", tag: "أنظمة", logo: "assets/logos/erp-pos.svg" },
  { name: "Google Sheets", tag: "بيانات", logo: "assets/logos/googlesheets.svg" },
  { name: "WhatsApp Business", tag: "تواصل", logo: "assets/logos/whatsapp.svg" },
  { name: "Shopify", tag: "متاجر", logo: "assets/logos/shopify.svg" },
  { name: "Dialogflow", tag: "بوتس", logo: "assets/logos/dialogflow.svg" },
  { name: "Microsoft Copilot", tag: "AI", logo: "assets/logos/fav-copilot.png" },
  { name: "Vodafone Business", tag: "حلول أعمال", logo: "assets/logos/vodafone.svg" },
];

export const CERTS = [
  { name: "Anthropic", sub: "AI", logo: "assets/logos/anthropic.svg" },
  { name: "Microsoft", sub: "Copilot & Cloud", logo: "assets/logos/microsoft.svg" },
  { name: "Make", sub: "Automation", logo: "assets/logos/make.svg" },
  { name: "Udemy", sub: "Courses", logo: "assets/logos/udemy.svg" },
  { name: "LinkedIn", sub: "Learning", logo: "assets/logos/linkedin.svg" },
  { name: "Vodafone", sub: "Digital Business Essentials", logo: "assets/logos/vodafone.svg" },
];

export const AI_TOOLS = [
  { name: "ChatGPT / OpenAI", sub: "AI Models", logo: "assets/logos/openai.svg" },
  { name: "Claude", sub: "Anthropic LLM", logo: "assets/logos/claude.svg" },
  { name: "Google Gemini", sub: "Google AI", logo: "assets/logos/googlegemini.svg" },
  { name: "Anthropic", sub: "AI API", logo: "assets/logos/anthropic.svg" },
  { name: "Microsoft Copilot", sub: "AI Assistant", logo: "assets/logos/fav-copilot.png" },
  { name: "Perplexity", sub: "AI Research", logo: "assets/logos/perplexity.svg" },
  { name: "Hugging Face", sub: "Open Models", logo: "assets/logos/huggingface.svg" },
  { name: "Dialogflow", sub: "Conversational AI", logo: "assets/logos/dialogflow.svg" },
  { name: "n8n", sub: "AI Agents", logo: "assets/logos/n8n.svg" },
  { name: "Make", sub: "AI Automation", logo: "assets/logos/make.svg" },
  { name: "Zapier", sub: "AI Workflows", logo: "assets/logos/zapier.svg" },
  { name: "ManyChat", sub: "AI Chatbots", logo: "assets/logos/lg-manychat.png" },
];

export const BRAND_TILES = [
  { name: "ManyChat", logo: "assets/logos/lg-manychat.png", bg: "#0E1722", accent: "#0084FF" },
  { name: "Salesforce", logo: "assets/logos/salesforce.svg", bg: "#0B1B2B", accent: "#00A1E0" },
  { name: "HubSpot", logo: "assets/logos/hubspot.svg", bg: "#221512", accent: "#FF7A59" },
  { name: "Zoho CRM", logo: "assets/logos/zoho.svg", bg: "#241314", accent: "#E42527" },
  { name: "Make", logo: "assets/logos/make.svg", bg: "#1B1228", accent: "#A855F7" },
  { name: "ERP/POS", logo: "assets/logos/erp-pos.svg", bg: "#0B1E26", accent: "#2FD4E4" },
  { name: "Sheets", logo: "assets/logos/googlesheets.svg", bg: "#0E2116", accent: "#34A853" },
  { name: "WhatsApp", logo: "assets/logos/whatsapp.svg", bg: "#0B2418", accent: "#25D366" },
  { name: "Shopify", logo: "assets/logos/shopify.svg", bg: "#162210", accent: "#95BF47" },
  { name: "Dialogflow", logo: "assets/logos/dialogflow.svg", bg: "#24180B", accent: "#FF9800" },
  { name: "Copilot", logo: "assets/logos/fav-copilot.png", bg: "#141A29", accent: "#60A5FA" },
  { name: "Vodafone", logo: "assets/logos/vodafone.svg", bg: "#240C0E", accent: "#E60000" },
  { name: "Anthropic", logo: "assets/logos/anthropic.svg", bg: "#1E1B18", accent: "#F2F2F2" },
  { name: "Microsoft", logo: "assets/logos/microsoft.svg", bg: "#141820", accent: "#00A4EF" },
  { name: "Udemy", logo: "assets/logos/udemy.svg", bg: "#1E1328", accent: "#A435F0" },
  { name: "LinkedIn", logo: "assets/logos/linkedin.svg", bg: "#0B1829", accent: "#0A66C2" },
  { name: "n8n", logo: "assets/logos/n8n.svg", bg: "#241118", accent: "#EA4B71" },
  { name: "Zapier", logo: "assets/logos/zapier.svg", bg: "#24150B", accent: "#FF4F00" },
  { name: "Gemini", logo: "assets/logos/googlegemini.svg", bg: "#1A1626", accent: "#8E75B2" },
  { name: "Claude", logo: "assets/logos/claude.svg", bg: "#241914", accent: "#D97757" },
  { name: "Perplexity", logo: "assets/logos/perplexity.svg", bg: "#0E2122", accent: "#20B2AA" },
  { name: "Instagram", logo: "assets/logos/instagram.svg", bg: "#24111A", accent: "#E4405F" },
  { name: "Messenger", logo: "assets/logos/messenger.svg", bg: "#0B192B", accent: "#0084FF" },
  { name: "Telegram", logo: "assets/logos/telegram.svg", bg: "#0C1D29", accent: "#26A5E4" },
  { name: "Meta", logo: "assets/logos/meta.svg", bg: "#0B1829", accent: "#0081FB" },
  { name: "Notion", logo: "assets/logos/notion.svg", bg: "#18181B", accent: "#F2F2F2" },
  { name: "Airtable", logo: "assets/logos/airtable.svg", bg: "#0E1D28", accent: "#18BFFF" },
  { name: "Stripe", logo: "assets/logos/stripe.svg", bg: "#151428", accent: "#635BFF" },
  { name: "Woo", logo: "assets/logos/woocommerce.svg", bg: "#1E1424", accent: "#96588A" },
  { name: "Gmail", logo: "assets/logos/gmail.svg", bg: "#241312", accent: "#EA4335" },
  { name: "Python", logo: "assets/logos/python.svg", bg: "#111D29", accent: "#3776AB" },
  { name: "GitHub", logo: "assets/logos/github.svg", bg: "#16181D", accent: "#F2F2F2" },
  { name: "Analytics", logo: "assets/logos/googleanalytics.svg", bg: "#24190C", accent: "#E37400" },
  { name: "OpenAI", logo: "assets/logos/openai.svg", bg: "#141619", accent: "#F2F2F2" },
  { name: "HuggingFace", logo: "assets/logos/huggingface.svg", bg: "#24200E", accent: "#FFD21E" },
];

export const FAQS = [
  {
    q: "الفريق ده بيشتغل على إيه بالظبط؟",
    a: "على بيانات شركتك: منتجك، أسعارك، وعملاءك. بيجيب الإشارة، يأهّل، يكتب أول رسالة، يرد، يتابع، ويحط كل حاجة على البايبلاين.",
  },
  {
    q: "مين اللي بيبعت الرسايل؟",
    a: "الوكلاء هي اللي بتكتب وتبعت وترد. إنت اللي بتحدد القواعد، وبتشوف الردود قبل ما تطلع لو عايز.",
  },
  {
    q: "كام يوم عشان يشتغل؟",
    a: "خمسة أيام عمل من بعد استلام صلاحيات الحسابات لحد التسليم، وأنا اللي ببني وبسلّم بنفسي.",
  },
  {
    q: "بيشتغل مع أنهي CRM؟",
    a: "مع أي منصة بتستخدمها — أو على ملفات منظّمة لو مفيش CRM أصلاً.",
  },
  {
    q: "في ضمان تشغيلي، أو خطوة أصغر قبل التأسيس؟",
    a: "أيوة. التسليم بيشمل اختبار حي أمامك على سيناريوهات حقيقية + 14 يوم مراقبة وتحسين مجاني بعد التشغيل؛ ولو السيستم ما اشتغلش وفق المتفق عليه بنكمل التعديل مجاناً. ولو عندك فريق تقني وتحتاج خريطة تنفيذ فقط، تقدر تبدأ بجلسة تشخيص وهندسة أنظمة (Paid Audit) تُخصم بالكامل من التأسيس لو بدأت خلال 7 أيام.",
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
    image: "assets/3d/offer.webp",
    summary:
      "مش بوت بيردّ على أسئلة. فريق وكلاء بيشتغل على بيانات شركتك، وأنا اللي ببنيه وبسلّمه لك شغّال في خمسة أيام.",
    note: "الإشارة والتأهيل وأول رسالة والردود والمتابعة — كلها بتتنفّذ بوكلاء ذكاء اصطناعي. الضمان التشغيلي: اختبار حي على سيناريوهات حقيقية + 14 يوم مراقبة وتحسين مجاني بعد التسليم، أو ابدأ بجلسة تشخيص Paid Audit (60 دقيقة) تُخصم من التأسيس.",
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
    image: "assets/3d/work.webp",
    summary: "بوت مبيعات على إنستجرام وواتساب، وموقع Shopify كامل للبراند.",
    built:
      "بوت بلغتين عربي وإنجليزي: أسعار وأطوال وحجز، ومتجر Shopify كامل.",
    listTitle: "اللي اتبني فعلاً",
    items: [
      {
        num: "01",
        title: "بوت مبيعات بلغتين",
        desc: "على إنستجرام وواتساب (عربي وإنجليزي) للرد على الأسعار والأطوال والحجز.",
      },
      {
        num: "02",
        title: "متجر Shopify كامل",
        desc: "بناء وتجهيز متجر البراند الكامل على منصة Shopify.",
      },
      {
        num: "03",
        title: "الأثر التجاري",
        desc: "رد فوري 24/7 بلغتين بدون ضياع استفسارات خارج ساعات العمل، وتوحيد الحجز والبيع مع متجر Shopify.",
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
    image: "assets/3d/data.webp",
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
      {
        num: "04",
        title: "الأثر التجاري",
        desc: "عدم ضياع أي عميل محتمل قادم من إعلانات Meta، وتأهيل تلقائي وتنظيم البايبلاين على Google Sheets.",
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
    id: "ai-tools",
    index: "008",
    title: "أدوات الـ AI",
    subtitle: "أدوات الذكاء الاصطناعي · 12 أداة",
    category: "أدوات الـ AI",
    selected: true,
    accent: {
      bg1: "#121024",
      bg2: "#080712",
      glow: "#2FD4E4",
      ink: "#F2F4FF",
      badge: "أدوات الـ AI",
    },
    image: null,
    summary:
      "كل أدوات الذكاء الاصطناعي والوكلاء والأتمتة اللي بشتغل عليها في بناء فرق المبيعات الذكية.",
    listTitle: "أدوات الـ AI",
    gridItems: AI_TOOLS.map((t) => ({ name: t.name, sub: t.sub, logo: t.logo })),
    tags: ["ChatGPT", "Claude", "Gemini", "Copilot", "n8n", "Make"],
    ctaLabel: "احجز مكالمة 15 دقيقة",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "platforms",
    index: "009",
    title: "المنصات والأدوات",
    subtitle: "بيشتغل عليها · 13 منصة",
    category: "الأدوات",
    selected: true,
    accent: {
      bg1: "#141826",
      bg2: "#090B12",
      glow: "#7AA2FF",
      ink: "#F2F4F8",
      badge: "13 منصة",
    },
    image: null,
    summary:
      "أنظمة CRM، أتمتة، شات بوتس، متاجر إلكترونية، وحلول أعمال — مربوطة كلها في دورة مبيعات واحدة.",
    listTitle: "المنصات",
    gridItems: PLATFORMS.map((p) => ({ name: p.name, sub: p.tag, logo: p.logo })),
    tags: ["CRM", "Automation", "Chatbots", "ERP/POS", "Shopify"],
    ctaLabel: "احجز مكالمة 15 دقيقة",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "certifications",
    index: "010",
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
    gridItems: CERTS.map((c) => ({ name: c.name, sub: c.sub, logo: c.logo })),
    tags: ["Anthropic", "Microsoft", "Make", "Udemy", "LinkedIn", "Vodafone"],
    ctaLabel: "افتح السيرة الذاتية",
    ctaHref: PROFILE.cvHref,
  },
  {
    id: "faq",
    index: "011",
    title: "أسئلة بتتكرر",
    subtitle: "FAQ · 5 إجابات واضحة",
    category: "أسئلة شائعة",
    selected: true,
    accent: {
      bg1: "#1A1C1E",
      bg2: "#0C0D0E",
      glow: "#F2F2F2",
      ink: "#F2F2F2",
      badge: "FAQ",
    },
    image: "assets/3d/faq.webp",
    summary: "إجابات مباشرة على أكتر أسئلة بتتسأل قبل ما نبدأ.",
    listTitle: "الأسئلة",
    faqs: FAQS,
    tags: ["AI Sales", "CRM", "5 Days", "Automation"],
    ctaLabel: "عندك سؤال تاني؟",
    ctaHref: PROFILE.whatsappHref,
  },
  {
    id: "contact-call",
    index: "012",
    title: "احجز مكالمة 15 دقيقة",
    subtitle: "تواصل مباشر · ابدأ الآن",
    category: "تواصل",
    selected: true,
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
      { num: "01", title: "واتساب", desc: "أسرع رد مباشر — \u2066" + PROFILE.phone + "\u2069" },
      { num: "02", title: "اتصال مباشر", desc: "\u2066" + PROFILE.phone + "\u2069" },
      { num: "03", title: "البريد الإلكتروني", desc: PROFILE.email },
      { num: "04", title: "LinkedIn", desc: "linkedin.com/in/islam-elmenshawy" },
    ],
    tags: ["WhatsApp", "Call", "Email", "LinkedIn"],
    ctaLabel: "احجز المكالمة على واتساب",
    ctaHref: PROFILE.whatsappHref,
  },
];

// Client-side $0 "Flow Architect" (مهندس الفلوهات) engine
export const FLOW_BUILDER_DATA = {
  steps: [
    {
      key: "industry",
      labelAr: "ما هو مجال عمل شركتك؟",
      labelEn: "What is your industry?",
      options: [
        { id: "clinic", icon: "✦", labelAr: "عيادة / مركز طبي وتجميل", labelEn: "Clinic / Medical & Aesthetics" },
        { id: "ecom", icon: "◈", labelAr: "تجارة إلكترونية / Shopify", labelEn: "E-commerce / Shopify" },
        { id: "b2b", icon: "◆", labelAr: "خدمات B2B / برمجيات", labelEn: "B2B Services / Software" },
        { id: "realestate", icon: "▣", labelAr: "عقارات / بروكرج", labelEn: "Real Estate / Brokerage" },
        { id: "services", icon: "○", labelAr: "تعليم / استشارات / خدمات", labelEn: "Education / Consulting / Services" },
      ],
    },
    {
      key: "volume",
      labelAr: "كم عدد الاستفسارات أو الـ Leads شهرياً تقريباً؟",
      labelEn: "Approx. monthly inquiries / leads?",
      options: [
        { id: "low", icon: "01", labelAr: "أقل من 100 استفسار / شهر", labelEn: "Under 100 leads / month" },
        { id: "mid", icon: "02", labelAr: "100 – 500 استفسار / شهر", labelEn: "100 – 500 leads / month" },
        { id: "high", icon: "03", labelAr: "أكثر من 500 استفسار / شهر", labelEn: "500+ leads / month" },
      ],
    },
    {
      key: "bottleneck",
      labelAr: "ما هي أكبر مشكلة تضيع منكم مبيعات حالياً؟",
      labelEn: "Biggest sales leak right now?",
      options: [
        { id: "slow", icon: "⚡", labelAr: "بطء الرد وتأخره خارج أوقات العمل", labelEn: "Slow replies / after-hours drop-off" },
        { id: "followup", icon: "↻", labelAr: "غياب المتابعة بعد أول رسالة أو عرض", labelEn: "No follow-up after first message/quote" },
        { id: "crm", icon: "⊞", labelAr: "تشتت البيانات وعدم وجود بايبلاين واضح", labelEn: "Scattered chats & no clean CRM pipeline" },
      ],
    },
  ],
};

export function buildFlowPlan(answers, lang = "ar") {
  const isEn = lang === "en";
  const pickLabel = (key) => {
    const s = FLOW_BUILDER_DATA.steps.find((x) => x.key === key);
    const o = s?.options.find((x) => x.id === answers[key]);
    return o ? (isEn ? o.labelEn : o.labelAr) : "";
  };

  const ind = answers.industry || "b2b";
  const vol = answers.volume || "mid";
  const bot = answers.bottleneck || "slow";

  const isEcom = ind === "ecom";
  const isClinic = ind === "clinic";
  const isReal = ind === "realestate";
  const isHigh = vol === "high";

  const entryTool = isEcom
    ? { tool: "ManyChat + Instagram/WA", logo: "assets/logos/lg-manychat.png" }
    : { tool: "WhatsApp Business + Meta", logo: "assets/logos/whatsapp.svg" };

  const orchTool = isHigh
    ? { tool: "n8n + AI Agent", logo: "assets/logos/n8n.svg" }
    : { tool: "Make / n8n + AI", logo: "assets/logos/make.svg" };

  const crmTool = isHigh || ind === "b2b" || isReal
    ? { tool: "HubSpot / Zoho CRM", logo: "assets/logos/hubspot.svg" }
    : { tool: "Google Sheets CRM", logo: "assets/logos/googlesheets.svg" };

  const convTool = isEcom
    ? { tool: "Shopify + WhatsApp", logo: "assets/logos/shopify.svg" }
    : { tool: "WhatsApp + Booking", logo: "assets/logos/whatsapp.svg" };

  const steps = isEn
    ? [
        {
          num: "01",
          tool: entryTool.tool,
          logo: entryTool.logo,
          role: isEcom
            ? "Instant reply to every ad comment & DM 24/7 in AR/EN."
            : isClinic
            ? "Instant capture & greeting for every ad inquiry without wait time."
            : "Unified capture of incoming ad, DM & website inquiries into one queue.",
          outcome: "Zero cold leads waiting hours for a first response.",
        },
        {
          num: "02",
          tool: orchTool.tool,
          logo: orchTool.logo,
          role: isClinic
            ? "Ask 3 fast screening questions (service, preferred branch, timing)."
            : isReal
            ? "Qualify budget, area & buying timeline automatically."
            : isEcom
            ? "Match size/product needs, pricing & stock options automatically."
            : "Qualify company size, use case & urgency against your ICP.",
          outcome: "Your sales team only talks to ready, qualified prospects.",
        },
        {
          num: "03",
          tool: bot === "slow" ? "AI Objection Handler" : convTool.tool,
          logo: bot === "slow" ? "assets/logos/openai.svg" : convTool.logo,
          role:
            bot === "slow"
              ? "Answer pricing, scope & FAQ objections grounded strictly in your approved data."
              : isEcom
              ? "Send direct Shopify checkout or booking link inside the chat."
              : "Push qualified leads directly to a confirmed booking slot.",
          outcome: "Higher conversion rate with consistent, accurate messaging.",
        },
        {
          num: "04",
          tool: bot === "followup" ? "n8n Follow-up Engine" : crmTool.tool,
          logo: bot === "followup" ? "assets/logos/n8n.svg" : crmTool.logo,
          role:
            bot === "followup"
              ? "Automated multi-touch reminders (Day 1 · Day 3 · Day 7) that stop the moment they reply."
              : "Log every lead, score, source ad & status into a clean pipeline automatically.",
          outcome:
            bot === "followup"
              ? "Recover forgotten leads automatically without chasing manually."
              : "Full visibility on ad ROI, lead stages & team handoffs.",
        },
        {
          num: "05",
          tool: crmTool.tool,
          logo: crmTool.logo,
          role: "Daily hot-lead summary & instant handoff alerts for your closing team.",
          outcome: "Management sees every conversation and deal stage in one view.",
        },
      ]
    : [
        {
          num: "01",
          tool: entryTool.tool,
          logo: entryTool.logo,
          role: isEcom
            ? "رد فوري 24/7 على تعليقات ورسايل الإعلانات عربي وإنجليزي."
            : isClinic
            ? "استقبال كل استفسار من إعلانات Meta في نفس اللحظة بدون انتظار."
            : "تجميع كل استفسارات الإعلانات والموقع والرسايل في مسار واحد.",
          outcome: "صفر عملاء محتملين يبردوا أو يروحوا لمنافس بسبب التأخير.",
        },
        {
          num: "02",
          tool: orchTool.tool,
          logo: orchTool.logo,
          role: isClinic
            ? "تأهيل سريع بـ 3 أسئلة (الخدمة المطلوبة، الفرع، الموعد المناسب)."
            : isReal
            ? "تأهيل الميزانية، المنطقة، وموعد الشراء تلقائياً قبل تدخل السيلز."
            : isEcom
            ? "مساعدة العميل في اختيار المنتج والأسعار والمقاس/الطول تلقائياً."
            : "تأهيل حجم الشركة والاحتياج والأولوية على بيانات منتجك.",
          outcome: "فريق المبيعات يركز فقط على العملاء الجاهزين فعلاً للشراء.",
        },
        {
          num: "03",
          tool: bot === "slow" ? "AI Objection Handler" : convTool.tool,
          logo: bot === "slow" ? "assets/logos/openai.svg" : convTool.logo,
          role:
            bot === "slow"
              ? "الرد على الأسئلة والاعتراضات المتكررة من بيانات شركتك المعتمدة فقط."
              : isEcom
              ? "إرسال رابط الشراء أو الحجز المباشر على Shopify داخل المحادثة."
              : "تحويل العميل المؤهل مباشرة لتأكيد موعد أو مكالمة.",
          outcome: "رفع معدل التحويل برسائل دقيقة ومتسقة طوال اليوم.",
        },
        {
          num: "04",
          tool: bot === "followup" ? "n8n Follow-up Engine" : crmTool.tool,
          logo: bot === "followup" ? "assets/logos/n8n.svg" : crmTool.logo,
          role:
            bot === "followup"
              ? "متابعة تلقائية ذكية (يوم 1 · يوم 3 · يوم 7) تتوقف فوراً بمجرد رد العميل."
              : "تسجيل كل عميل وتصنيفه ومصدر الإعلان وحالته تلقائياً في البايبلاين.",
          outcome:
            bot === "followup"
              ? "استرجاع العملاء المنسيين بدون مجهود يدوي من الفريق."
              : "رؤية كاملة لكل فرصة بيع وتوقف التشتت بين الرسايل والشيتات.",
        },
        {
          num: "05",
          tool: crmTool.tool,
          logo: crmTool.logo,
          role: "تنبيه فوري بالعملاء الساخنين وتقرير بايبلاين منظم للإدارة والفريق.",
          outcome: "تحكم كامل في الأرقام والمتابعة من لوحة واحدة واضحة.",
        },
      ];

  const isAuditFit = vol === "low";
  const tierTitle = isEn
    ? isAuditFit
      ? "Paid Architecture Audit (60 min)"
      : "5-Day AI Sales Sprint (Done-For-You)"
    : isAuditFit
    ? "جلسة تشخيص وهندسة أنظمة (Paid Audit — 60 دقيقة)"
    : "سبرنت تأسيس فريق المبيعات AI في 5 أيام (Done-For-You)";

  const tierDesc = isEn
    ? isAuditFit
      ? "Best fit for your current lead volume — get the full architecture & scripts first, fully credited toward full setup if you upgrade within 7 days."
      : "Built, tested & handed over live inside your company in 5 business days — plus 14 days of free monitoring & tuning."
    : isAuditFit
    ? "أنسب خطوة لحجم الاستفسارات الحالي — تاخد خريطة التنفيذ والاسكريبتات كاملة، وتُخصم بالكامل من التأسيس لو بدأت خلال 7 أيام."
    : "نبني السيستم ونختبره أمامك ونسلّمه شغال جوه شركتك خلال 5 أيام عمل — مع 14 يوم مراقبة وتحسين مجاني.";

  const indL = pickLabel("industry");
  const volL = pickLabel("volume");
  const botL = pickLabel("bottleneck");

  const summaryLines = isEn
    ? [
        `Hi Islam, I just used the Flow Architect on your 3D portfolio.`,
        `Industry: ${indL}`,
        `Monthly leads: ${volL}`,
        `Main leak: ${botL}`,
        `Recommended path: ${tierTitle}`,
        `Steps: ${steps.map((s) => `${s.num} ${s.tool}`).join(" -> ")}`,
        `I'd like to book 15 minutes to discuss building this live.`,
      ]
    : [
        `أهلاً إسلام، جرّبت "مهندس الفلوهات" على موقعك الـ 3D.`,
        `المجال: ${indL}`,
        `حجم الاستفسارات: ${volL}`,
        `أكبر مشكلة حالياً: ${botL}`,
        `المسار المقترح: ${tierTitle}`,
        `الخطوات: ${steps.map((s) => `${s.num} ${s.tool}`).join(" ← ")}`,
        `عايز أحجز 15 دقيقة نشوف إزاي ننفذ السيستم ده شغال جوه شركتي في 5 أيام.`,
      ];

  const whatsappText = summaryLines.join("\n");
  const whatsappHref = `${PROFILE.whatsappBase}?text=${encodeURIComponent(whatsappText)}`;

  return {
    industryLabel: indL,
    volumeLabel: volL,
    bottleneckLabel: botL,
    tierTitle,
    tierDesc,
    steps,
    whatsappHref,
  };
}

