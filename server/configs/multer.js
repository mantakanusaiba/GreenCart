import multer from "multer";

// Keep files in memory and stream them to Cloudinary (no temp files on disk).
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return cb(null, true);
    cb(new Error("Only JPEG, PNG, WEBP or GIF images are allowed"));
  },
});
