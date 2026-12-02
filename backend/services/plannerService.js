/**
 * Counts words in a text string.
 * @param {string} text
 * @returns {number}
 */
export const countWords = (text) => {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
};

/**
 * Splits extracted PDF pages into N days based on word count,
 * never splitting a single page across two days.
 *
 * @param {Array<{ page: number, text: string }>} pages
 * @param {number} requestedDays
 * @returns {Array<{ dayNumber: number, pageRange: { from: number, to: number }, text: string, wordCount: number }>}
 */
export const splitPagesIntoDays = (pages, requestedDays) => {
  if (!Array.isArray(pages) || pages.length === 0) {
    const err = new Error("Pages array cannot be empty");
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isInteger(requestedDays) || requestedDays < 1) {
    const err = new Error("daysToFinish must be a positive integer");
    err.statusCode = 400;
    throw err;
  }

  // If fewer pages than requested days, cap days to total pages
  const effectiveDays = Math.min(requestedDays, pages.length);

  const pagesWithCounts = pages.map((p) => ({
    ...p,
    words: countWords(p.text),
  }));

  const totalWords = pagesWithCounts.reduce((sum, p) => sum + p.words, 0);
  const targetWordsPerDay = totalWords / effectiveDays;

  const days = [];
  let bucket = [];
  let bucketWords = 0;

  for (let i = 0; i < pagesWithCounts.length; i++) {
    const page = pagesWithCounts[i];
    bucket.push(page);
    bucketWords += page.words;

    const currentDayNumber = days.length + 1;
    const isLastDay = currentDayNumber === effectiveDays;
    const remainingPages = pagesWithCounts.length - (i + 1);
    const remainingDays = effectiveDays - currentDayNumber;

    // Close the bucket if we reached target words and still have enough pages for remaining days
    const shouldCloseBucket =
      !isLastDay &&
      bucketWords >= targetWordsPerDay &&
      remainingPages >= remainingDays;

    if (shouldCloseBucket) {
      days.push({
        dayNumber: currentDayNumber,
        pageRange: {
          from: bucket[0].page,
          to: bucket[bucket.length - 1].page,
        },
        text: bucket.map((p) => p.text).join("\n\n"),
        wordCount: bucketWords,
      });
      bucket = [];
      bucketWords = 0;
    }
  }

  // Put any remaining pages into the last day
  if (bucket.length > 0) {
    days.push({
      dayNumber: days.length + 1,
      pageRange: {
        from: bucket[0].page,
        to: bucket[bucket.length - 1].page,
      },
      text: bucket.map((p) => p.text).join("\n\n"),
      wordCount: bucketWords,
    });
  }

  return days;
};
