const MIN_WORDS_PER_PAGE_THRESHOLD = 10;

function ensurePdfGlobals() {
  if (typeof globalThis.DOMMatrix === "undefined") {
    globalThis.DOMMatrix = class DOMMatrix {
      constructor() {
        this.a = 1;
        this.b = 0;
        this.c = 0;
        this.d = 1;
        this.e = 0;
        this.f = 0;
      }
      multiply() { return new globalThis.DOMMatrix(); }
      inverse() { return new globalThis.DOMMatrix(); }
      translate() { return new globalThis.DOMMatrix(); }
      scale() { return new globalThis.DOMMatrix(); }
      transformPoint(p = { x: 0, y: 0 }) { return p; }
    };
  }
  if (typeof globalThis.Path2D === "undefined") {
    globalThis.Path2D = class Path2D {};
  }
  if (typeof globalThis.ImageData === "undefined") {
    globalThis.ImageData = class ImageData {
      constructor(width = 0, height = 0) {
        this.width = width;
        this.height = height;
        this.data = new Uint8ClampedArray(width * height * 4);
      }
    };
  }
}

/**
 * Extracts text page-by-page from a PDF buffer.
 * Lazy-loads pdf-parse after polyfilling DOMMatrix for Vercel serverless.
 *
 * @param {Buffer} buffer
 * @returns {Promise<Array<{ page: number, text: string }>>}
 */
export const extractPages = async (buffer) => {
  ensurePdfGlobals();
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    const pages = (result.pages || []).map((p) => ({
      page: p.num,
      text: (p.text || "").trim(),
    }));

    if (pages.length === 0) {
      const err = new Error("Could not read any pages from the PDF");
      err.statusCode = 400;
      throw err;
    }

    const totalWords = pages.reduce((sum, p) => {
      const words = p.text ? p.text.split(/\s+/).length : 0;
      return sum + words;
    }, 0);

    const avgWordsPerPage = totalWords / pages.length;

    if (totalWords < 20 || avgWordsPerPage < MIN_WORDS_PER_PAGE_THRESHOLD) {
      const err = new Error(
        "Scanned PDF supported na. Please upload a text-based PDF."
      );
      err.statusCode = 400;
      throw err;
    }

    return pages;
  } finally {
    await parser.destroy();
  }
};
