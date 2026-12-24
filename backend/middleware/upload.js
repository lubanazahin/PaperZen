import multer from "multer";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (file.mimetype === "application/pdf") {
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
 * Middleware for single PDF upload on field name "file".
 * Wraps multer to return clean 400 JSON errors for size/type issues.
 */
export const uploadPdf = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "PDF file size must be 10MB or less" });
      }
      return res.status(400).json({ message: err.message });
    }

    return res.status(err.statusCode || 400).json({ message: err.message });
  });
};
