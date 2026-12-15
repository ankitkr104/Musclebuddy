export const BUSINESS_CONFIG = {
  brandName: "MuscleBuddy",
  slogan: "CHOOSE HEALTHY • LIVE STRONGER",
  officialDescription:
    "At MuscleBuddy, we believe healthy eating should be delicious, convenient and accessible. Our goal is to make nutritious food an enjoyable part of your everyday lifestyle.",
  locationHeadline: "Near IIT Patna Main Gate 1",
  address: "Near IIT Patna Main Gate 1, Bihta, Bihar, India",
  hours: "8:00 AM – 10:00 PM (Daily)",
  whatsappDisplay: "+91 6203165882",
  whatsappDigits: "916203165882",
  whatsappUrl: "https://wa.me/916203165882",
  instagramHandle: "@musclebuddy.i",
  instagramUrl: "https://www.instagram.com/musclebuddy.i/",
  reviewFormUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSepfda8D4u53bai8nm-HDpEqAt73tLvNsntYCguZ0wpa2iUSA/viewform",
  youtubeHandle: "@musclebuddy.i",
  youtubeUrl: "https://www.youtube.com/@musclebuddy.i",
  snapchatHandle: "@musclebuddy.i",
  contactPhone: "+91 6203165882",
  contactEmail:
    process.env.NEXT_PUBLIC_CONTACT_EMAIL || "Musclebuddy.in@gmail.com",
  siteUrl: (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/+$/, ""),
  policyLastUpdated: "8 December 2026",
  googleMapsEmbedUrl: process.env.NEXT_PUBLIC_MAPS_EMBED_URL ?? "",
} as const;
