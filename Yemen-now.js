/**
 * تم بواسطة: 𝑻𝒂𝒊𝒃💀
 * قناة: https://whatsapp.com/channel/0029Vb2VEyaHAdNLWqDcRz1v
 * المصدر: موقع يمن الآن (ym-now.net)
 */

import axios from "axios";
import * as cheerio from "cheerio";

// 📰 جلب قائمة الأخبار
const fetchNewsList = async () => {
  const { data } = await axios.get("https://ym-now.net/");
  const $ = cheerio.load(data);
  const items = [];

  $(".more_news_item2").each((i, el) => {
    const a = $(el).find("a").first();
    const title = a.text().trim();
    const href = a.attr("href") || "";
    const link = href.startsWith("http") ? href : `https://ym-now.net${href}`;
    const img = $(el).find("img").first().attr("src") || "";
    const image = img.startsWith("http") ? img : `https://ym-now.net${img}`;
    if (title && link) items.push({ title, link, img: image });
  });

  return items;
};

export default async function handler(req, res) {
  try {
    if (req.method !== "GET") {
      return res.status(405).json({ success: false, message: "❌ الطريقة غير مسموحة" });
    }

    if (req.query.id) {
      // 📌 جلب خبر كامل حسب الفهرس
      const idx = parseInt(req.query.id, 10);
      const items = await fetchNewsList();
      if (isNaN(idx) || idx < 0 || idx >= items.length) {
        return res.status(404).json({ success: false, message: "❌ لا يوجد خبر بهذا الرقم" });
      }

      const news = items[idx];
      const { data: articlePage } = await axios.get(news.link);
      const $ = cheerio.load(articlePage);

      const canonical = $("link[rel='canonical']").attr("href") || news.link;
      let iframeSrc = $("iframe").attr("src");
      if (iframeSrc && !iframeSrc.startsWith("http")) {
        iframeSrc = new URL(news.link).origin + iframeSrc;
      }

      let fullText = "";
      if (iframeSrc) {
        const { data: iframePage } = await axios.get(iframeSrc);
        const $$ = cheerio.load(iframePage);
        fullText = $$("p").map((i, el) => $$(el).text().trim()).get().join("\n\n");
        if (!fullText) fullText = "❌ لم أتمكن من استخراج نص الخبر من iframe.";
      } else {
        fullText = "❌ لم أتمكن من العثور على رابط النص الكامل.";
      }

      return res.json({
        success: true,
        title: news.title,
        link: canonical,
        img: news.img,
        content: fullText
      });
    }

    // 📌 جلب جميع الأخبار
    const items = await fetchNewsList();
    return res.json({ success: true, count: items.length, news: items });

  } catch (e) {
    console.error("خطأ:", e);
    return res.status(500).json({ success: false, message: "❌ خطأ داخلي" });
  }
}
