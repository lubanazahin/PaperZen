import multer from "multer";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const isPdfMime =
    file.mimetype === "application/pdf" || file.mimetype === "application/x-pdf";
  const isPdfExt = file.originalname?.toLowerCase().endsWith(".pdf");

  if (isPdfMime || isPdfExt) {
    cb(null, true);
  } else {
    const err = new Error("Only PDF files are allowed");
    err.statusCode = 400;
    cb(err, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

/**
 * Middleware for single PDF upload on field name "file" (or "pdf").
 * Wraps multer to return clean 400 JSON errors for size/type issues.
 */
export const uploadPdf = (req, res, next) => {
  upload.fields([
    { name: "file", maxCount: 1 },
    { name: "pdf", maxCount: 1 },
  ])(req, res, (err) => {
    if (!err) {
      req.file = req.files?.file?.[0] || req.files?.pdf?.[0] || undefined;
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "PDF file size must be 10MB or less" });
      }
      return res.status(400).json({ message: err.message });
    }

    return res.status(err.statusCode || 400).json({ message: err.message });
  });
};
