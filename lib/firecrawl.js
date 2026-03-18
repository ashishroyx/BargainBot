import FirecrawlApp from "@mendable/firecrawl-js";

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY,
});

export async function scrapeProduct(url) {
  try {
    
    const scrapeResult = await firecrawl.scrape(url);

    console.log("SCRAPE RESULT:", scrapeResult);

    const content =
      scrapeResult?.markdown ||
      scrapeResult?.html ||
      "";

    if (!content) {
      throw new Error("No content fetched from URL");
    }

   
    const extractResult = await firecrawl.extract({
      content,
      prompt: 
"Extract the product name as 'productName', current price as a number as 'currentPrice', currency code (USD, EUR, etc) as 'currencyCode', and product image URL as 'productImageUrl' if available"
,
      schema: {
        type: "object",
        properties: {
          productName: { type: "string" },
          currentPrice: { type: "number" },
          currencyCode: { type: "string" },
          productImageUrl: { type: "string" },
        },
      },
    });

    console.log("EXTRACT RESULT:", extractResult);

    let data = extractResult?.data || {};


    if (!data.currentPrice) {
      const matches = content.match(/₹\s?[\d,]+/g);
      if (matches?.length) {
        const prices = matches.map((p) =>
          parseFloat(p.replace(/[^\d]/g, ""))
        );
        data.currentPrice = Math.max(...prices);
        data.currencyCode = "INR";
      }
    }

    if (!data.productImageUrl) {
      const imgMatch = content.match(
        /https?:\/\/[^ )]+\.(jpg|jpeg|png|webp)/i
      );
      if (imgMatch) {
        data.productImageUrl = imgMatch[0];
      }
    }

    if (!data.productName) {
      const titleMatch = content.match(/# (.+)/);
      if (titleMatch) {
        data.productName = titleMatch[1];
      } else {
        data.productName = "Product";
      }
    }

    return {
      productName: data.productName,
      currentPrice: data.currentPrice || 0,
      currencyCode: data.currencyCode || "INR",
      productImageUrl: data.productImageUrl || null,
    };
  } catch (error) {
    console.error("Firecrawl scrape error FULL:", error);
    throw new Error(`Failed to scrape product: ${error.message}`);
  }
}