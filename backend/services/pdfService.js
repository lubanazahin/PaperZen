import { PDFParse } from "pdf-parse";

const MIN_WORDS_PER_PAGE_THRESHOLD = 10;

/**
 * Extracts text page-by-page from a PDF buffer.
 * Throws a 400 error if the PDF appears to be scanned (no selectable text).
 *
 * @param {Buffer} buffer
 * @returns {Promise<Array<{ page: number, text: string }>>}
 */
export const extractPages = async (buffer) => {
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
