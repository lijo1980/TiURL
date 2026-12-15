export default function sitemap() {
  const lastModified = new Date("2026-12-15T00:00:00.000Z");
  return [
    { url: "https://www.tiurl.in/", lastModified, changeFrequency: "weekly", priority: 1 },
    { url: "https://www.tiurl.in/docs", lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: "https://www.tiurl.in/tos", lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: "https://www.tiurl.in/privacy", lastModified, changeFrequency: "yearly", priority: 0.3 },
  ];
}
