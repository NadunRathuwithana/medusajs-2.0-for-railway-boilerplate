export default function OrganisationJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": "https://cardle.lk/#organization",
    name: "Cardle",
    alternateName: ["Cardle Sri Lanka", "cardle.lk"],
    url: "https://cardle.lk",
    logo: "https://cardle.lk/cardle-premium-cotton-tote-bags-logo.png",
    foundingDate: "2024",
    description:
      "Cardle is a Sri Lankan brand of handmade bags: cotton canvas tote bags, duffel bags and crossbody bags, made to order and delivered island-wide.",
    knowsAbout: ["Tote bags", "Canvas bags", "Duffel bags", "Crossbody bags", "Handmade bags in Sri Lanka"],
    areaServed: { "@type": "Country", name: "Sri Lanka" },
    // Store-wide policies (mirrors /shipping and /returns pages).
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "LK",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 7,
      returnMethod: "https://schema.org/ReturnByMail",
      url: "https://cardle.lk/lk/returns",
    },
    email: "hello@cardle.lk",
    telephone: "+94779497859",
    address: {
      "@type": "PostalAddress",
      addressCountry: "LK",
      addressRegion: "Western Province",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: "hello@cardle.lk",
      telephone: "+94779497859",
      availableLanguage: ["English", "Sinhala"],
    },
    sameAs: [
      "https://www.instagram.com/cardle_lk/",
      "https://www.tiktok.com/@cardle.srilanka/",
      "https://www.facebook.com/people/Cardlelk/61585796349137/",
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
    />
  )
}
