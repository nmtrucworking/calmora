import type { Language } from "@app/providers/LanguageContext";
import { pageSeo, standardPages, thankYouMessages, type SeoContent, type StandardPageContent } from "./sitePages";

const englishSeo: Record<string, SeoContent> = {
  "/": {
    title: "Senova — An experiential lotus tea | by Calmora",
    description: "Senova is Calmora's experiential lotus tea project, connecting products, rituals and Vietnamese stories.",
  },
  "/about": {
    title: "The Calmora brand | Senova",
    description: "Calmora is the brand behind Senova, reframing Vietnamese lotus-scented tea through product, experience and story for contemporary life.",
  },
  "/team": {
    title: "The Calmora team | Senova",
    description: "Meet the interdisciplinary team developing Senova across technology and data, business administration, pharmacy, culture and sustainability.",
  },
  "/story": {
    title: "Our story | Senova by Calmora",
    description: "A lotus petal opens a Vietnamese story through Senova's Keep — Open — Share narrative.",
  },
  "/products": {
    title: "Products | Senova by Calmora",
    description: "Explore Senova Classic, Senova Petal Pack and Senova Gift Set in one lotus tea experience.",
  },
  "/ritual": {
    title: "Liên Trà Hoà Thức — Lotus–Tea Harmony Ritual | Senova by Calmora",
    description: "Liên Trà Hoà Thức: six mindful movements — Tĩnh Quan, Khai Liên, Tức Hương, Giao Hoà, Tĩnh Đợi, and Thưởng Vị — uniting physical lotus tea and digital storytelling.",
  },
  "/seasonal": {
    title: "Lotus season | Senova by Calmora",
    description: "Senova's seasonal space, where lotus fragrance, memory and stories meet.",
  },
  "/contact": {
    title: "Contact | Senova by Calmora",
    description: "Contact Calmora about Senova products, samples, events, distribution or brand partnerships.",
  },
  "/partners": {
    title: "Partnerships | Senova by Calmora",
    description: "Partner with Calmora on ingredients, production, distribution and Senova brand experiences.",
  },
  "/order-request": {
    title: "Preorder request | Senova by Calmora",
    description: "Choose a configuration and send a Senova preorder request for confirmation by email and Zalo within 1–2 business days.",
  },
  "/order-request/success": {
    title: "Request received | Senova by Calmora",
    description: "Senova has received your request and will contact you to confirm it before any bank transfer.",
    robots: "noindex,follow",
  },
  "/thank-you": {
    title: "Thank you | Senova by Calmora",
    description: "Thank you for contacting Senova.",
    robots: "noindex,follow",
  },
  "/privacy": {
    title: "Data policy | Senova by Calmora",
    description: "How Senova collects, uses and stores information submitted through its forms.",
  },
  "/terms": {
    title: "Terms of use | Senova by Calmora",
    description: "Terms for using the Senova product introduction and testing website.",
  },
  "/404": {
    title: "Page not found | Senova by Calmora",
    description: "The requested Senova page could not be found.",
    robots: "noindex,follow",
  },
};

export const publicSeo: Record<Language, Record<string, SeoContent>> = {
  vi: pageSeo,
  en: englishSeo,
};

const englishStandardPages: Record<string, StandardPageContent> = {
  "/ritual": {
    path: "/ritual",
    eyebrow: "Liên Trà Hoà Thức · Lotus–Tea Harmony Ritual",
    title: "Tĩnh Quan — Khai Liên — Tức Hương — Giao Hoà — Tĩnh Đợi — Thưởng Vị.",
    description: "A contemporary six-movement tea ritual designed by Senova around 'Lotus and tea in harmony, Vietnamese stories echoing onward' — unlocked via QR right upon unboxing to guide five sensory dimensions and digital cultural storytelling.",
    blocks: [
      {
        label: "01 / Thức I · Tĩnh Quan (Still Gaze)",
        title: "Observe the blossom, hold its quiet form (QR Opening)",
        text: "Scan the package QR code right upon unboxing to verify your batch and launch the guided companion. Lift the whole dried An Giang lotus bud from its wrap, observe its natural petal silhouette, and hold gently at the base.",
        image: "/assets/UX/petal-pack/touch.png",
        imageAlt: "Holding the base of a whole dried An Giang lotus bud upon unboxing",
        iconName: "eye",
        tag: "Visual & Tactile · QR Launch",
        detail: "Scan QR upon unboxing · Hold gently at the base without squeezing",
      },
      {
        label: "02 / Thức II · Khai Liên (Petal Unfolding)",
        title: "Part the outer petals to awaken the bud",
        text: "Create a gentle opening between the outer lotus petals so the hidden floral and tea aroma can breathe. Keep the blossom intact — do not detach the petals or remove the portioned tea sachet inside.",
        image: "/assets/UX/petal-pack/open.png",
        imageAlt: "Gently parting the outer petals of the whole dried lotus bud",
        iconName: "flower",
        tag: "Tactile · Physical Interaction",
        detail: "Part outer petals slightly · Keep the filter tea sachet nestled inside",
      },
      {
        label: "03 / Thức III · Tức Hương (First Breath)",
        title: "Slow one breath to welcome the dry aroma",
        text: "Bring the lotus bud close and slow your breathing for a beat. Inhale the pure scent of whole dried An Giang lotus meeting highland Lam Dong green tea before water touches it, then note your first impression on screen.",
        image: "/assets/UX/petal-pack/sense.png",
        imageAlt: "Bringing the lotus bud close to inhale natural lotus and tea aroma",
        iconName: "feather",
        tag: "Olfactory · Pure Botanical Scent",
        detail: "100% natural floral scent · Record your first aroma note on Web",
      },
      {
        label: "04 / Thức IV · Giao Hoà (Harmonious Infusion)",
        title: "Pour slowly as lotus, tea and water unite",
        text: "Place the whole lotus bud (cradling 2 g of portioned Lam Dong green tea) into a clear cup or vessel, keeping the filter string outside. Slowly pour 220 ml of ~85°C water around the bud so lotus and tea infuse in harmony.",
        image: "/assets/UX/petal-pack/brew.png",
        imageAlt: "Pouring 220ml of 85°C water slowly around the whole lotus bud",
        iconName: "flame",
        tag: "Whole-Bud Brew · 220 ml · ≈ 85°C",
        detail: "01 whole lotus bud cradling 2 g tea for one calibrated brew",
      },
      {
        label: "05 / Thức V · Tĩnh Đợi (Quiet Steep & Story)",
        title: "Let the petals bloom while the Vietnamese story unfolds",
        text: "Start the 3-minute countdown timer on Web. As the lotus petals gradually open and the liquor turns luminous gold, listen to the narrated story of terroir, artisans, and Vietnamese tea heritage.",
        image: "/assets/UX/petal-pack/wait.png",
        imageAlt: "Three-minute brew timer accompanying the blooming lotus bud and audio narrative",
        iconName: "clock",
        tag: "Digital Cognition · 3-Min Steep & Audio",
        detail: "3-minute guided timer paired with cultural audio storytelling",
      },
      {
        label: "06 / Thức VI · Thưởng Vị (Savour & Resonance)",
        title: "Lotus and tea in full harmony, resonance carried forward",
        text: "Sip slowly to savour the silky green tea body and lingering sweet floral finish. Complete the loop by recording the movement that stayed with you most, inspecting batch provenance, or sharing tasting feedback.",
        image: "/assets/UX/petal-pack/enjoy.png",
        imageAlt: "Savouring golden lotus tea while exploring batch traceability and reflection",
        iconName: "droplets",
        tag: "Taste & Connection · Provenance & Reflection",
        detail: "Sweet floral finish · Closing the Physical ↔ Digital experience loop",
      },
    ],
    cta: {
      title: "Enter Liên Trà Hoà Thức in your own rhythm",
      text: "Petal Pack unfolds all six movements; Classic keeps lotus aroma in daily life; Gift Set shares the complete cultural journey.",
      primary: { label: "Explore products", href: "/products" },
      secondary: { label: "Pre-order Petal Pack", href: "/order-request?product=petal-pack" },
    },
    seo: englishSeo["/ritual"],
  },
  "/seasonal": {
    path: "/seasonal",
    eyebrow: "Lotus season",
    title: "Where fragrance, memory and stories meet.",
    description: "Senova's seasonal editorial space introduces cultural context without reducing places to decorative product labels.",
    blocks: [
      {
        label: "Context · West Lake Harvest",
        title: "Dawn over Quảng Bá & Trị Pond",
        text: "Each year, Bach Diep lotus flowers bloom only from May through July. Boatmen harvest hundred-petal blossoms at 4:30 AM while still closed in morning dew.",
        image: "/assets/brand/about/calmora-material-hero-1440.webp",
        imageAlt: "West Lake lotus pond at daybreak",
        iconName: "sun",
        tag: "May – July Harvest",
        detail: "Hundred-petal lotus gathered at the crack of dawn",
      },
      {
        label: "Artisan Craft · 7 Scenting Cycles",
        title: "Painstaking collection of lotus stamens",
        text: "Crafting 1kg of Senova lotus tea requires 1,000 to 1,400 fresh blossoms. Tea leaves and stamens are layered and charcoal-baked over seven patient cycles.",
        image: "/assets/tea-ritual/step-2.png",
        imageAlt: "Artisans gathering lotus stamens by hand",
        iconName: "sparkles",
        tag: "Heritage Craft",
        detail: "1,000 – 1,400 blossoms per 1kg of tea",
      },
      {
        label: "Application · Elegant Gifting",
        title: "A cultural gift shaped by season",
        text: "Senova frames this ephemeral harvest in lacquer boxes and silk pouches. Every gift carries a wish for serenity and unhurried living.",
        image: "/assets/products/gift-set-1440.webp",
        imageAlt: "Curated Senova lotus tea gift collection",
        iconName: "gift",
        tag: "Limited Season Edition",
        detail: "Silk pouches and handwritten calligraphy cards",
      },
    ],
    cta: {
      title: "Bring lotus season into a specific experience",
      text: "If you are planning a seasonal event or gift, Senova can develop a fitting content direction with you.",
      primary: { label: "Discuss a partnership", href: "/partners" },
      secondary: { label: "View Gift Set", href: "/products/gift-set" },
    },
    seo: englishSeo["/seasonal"],
  },
  "/privacy": {
    path: "/privacy",
    eyebrow: "Data policy",
    title: "Data is collected to support your Senova experience.",
    description: "The website asks only for information needed for feedback, preorders, contact and partnerships.",
    blocks: [
      { title: "Types of data", text: "Forms may collect your name, email, phone number, products of interest, feedback and contact needs." },
      { title: "How data is used", text: "Data is used to answer requests, improve products, understand demand and plan product trials." },
      { title: "Storage and your requests", text: "You may request an update or deletion by contacting hello@senova.vn. Senova does not sell personal data." },
      { title: "Survey data", text: "Feedback may be used in aggregate; personal information is not published on the website." },
    ],
    seo: englishSeo["/privacy"],
  },
  "/terms": {
    path: "/terms",
    eyebrow: "Terms of use",
    title: "This website introduces and tests Senova products.",
    description: "Website information may change as products, content and operating plans evolve.",
    blocks: [
      { title: "Nature of the content", text: "Mockups and product descriptions do not necessarily represent the final commercial version." },
      { title: "Preorders", text: "A preorder request helps Senova measure demand and is not yet a payment transaction." },
      { title: "Brand assets", text: "Do not copy Senova by Calmora logos, images, content or brand assets without permission." },
      { title: "Third-party content", text: "The website may link to external sources; Senova is not responsible for content outside its operations." },
    ],
    seo: englishSeo["/terms"],
  },
};

export const localizedStandardPages: Record<Language, Record<string, StandardPageContent>> = {
  vi: standardPages,
  en: englishStandardPages,
};

export const localizedThankYouMessages: Record<Language, Record<string, { title: string; text: string }>> = {
  vi: thankYouMessages,
  en: {
    feedback: { title: "Thank you for your feedback.", text: "Your notes will help Senova improve future products and experiences." },
    "pre-order": { title: "Your request has been received.", text: "The Senova team will contact you when information is available for your selected product." },
    "sample-interest": { title: "Your sample interest has been received.", text: "Senova will aggregate anonymous Petal Pack / Gift Set feedback and contact you when a suitable sample session is available." },
    contact: { title: "Your message has been sent.", text: "The Senova team expects to reply within 1–3 business days." },
    partners: { title: "Your partnership proposal has been received.", text: "Calmora will review it and respond when there is a suitable direction to discuss." },
  },
};
