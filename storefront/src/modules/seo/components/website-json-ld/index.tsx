export default function WebsiteJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://cardle.lk/#website",
    name: "Cardle",
    alternateName: "Cardle Sri Lanka",
    url: "https://cardle.lk",
    inLanguage: "en",
    publisher: { "@id": "https://cardle.lk/#organization" },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
    />
  )
}
