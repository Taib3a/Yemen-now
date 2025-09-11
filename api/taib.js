import axios from "axios";
import * as cheerio from "cheerio";

export default async function handler(req, res) {
  try {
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

    res.status(200).json({
      success: true,
      count: items.length,
      news: items
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: "فشل في جلب الأخبار",
      details: err.message
    });
  }
}
