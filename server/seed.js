// Seeds the database with the products from client/src/assets/assets.js (dummyProducts),
// using the original images. Safe to run many times (it updates by product name).
//
//   node seed.js          -> copy images + write products to MongoDB
//   node seed.js --dry    -> only parse and print what it would do
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, "../client/src/assets");
const PUBLIC_DIR = path.resolve(__dirname, "../client/public/seed-images");
const dry = process.argv.includes("--dry");

const src = fs.readFileSync(path.join(ASSETS_DIR, "assets.js"), "utf8");

// 1) map every `import name from "./file.ext"` to a public URL
const imports = {};
for (const m of src.matchAll(/^import\s+(\w+)\s+from\s+"\.\/([^"]+)";?/gm)) {
  imports[m[1]] = m[2];
}

// 2) cut out the dummyProducts array and evaluate it with the image names resolved
const start = src.indexOf("export const dummyProducts");
const end = src.indexOf("export const dummyAddress");
if (start < 0 || end < 0) throw new Error("Could not find dummyProducts in assets.js");
const body = src.slice(start, end).replace("export const dummyProducts =", "return");

const names = Object.keys(imports);
const values = names.map((n) => `/seed-images/${imports[n]}`);
const dummyProducts = new Function(...names, body)(...values);

const used = new Set(dummyProducts.flatMap((p) => p.image));
console.log(`Parsed ${dummyProducts.length} products, ${used.size} distinct images`);
if (dry) process.exit(0);

// 3) copy the image files into client/public so Vite/your host serves them
fs.mkdirSync(PUBLIC_DIR, { recursive: true });
for (const url of used) {
  const file = url.replace("/seed-images/", "");
  fs.copyFileSync(path.join(ASSETS_DIR, file), path.join(PUBLIC_DIR, file));
}
console.log(`Copied images to ${PUBLIC_DIR}`);

// 4) write to MongoDB
await import("dotenv/config");
const { default: mongoose } = await import("mongoose");
const { default: Product } = await import("./models/Product.js");
await mongoose.connect(process.env.MONGODB_URI);

// remove the earlier placeholder test products
const removed = await Product.deleteMany({ image: /placehold\.co/ });
console.log(`Removed ${removed.deletedCount} placeholder products`);

await Product.bulkWrite(
  dummyProducts.map((p) => ({
    updateOne: {
      filter: { name: p.name },
      update: {
        $set: {
          name: p.name,
          category: p.category,
          price: p.price,
          offerPrice: p.offerPrice,
          description: p.description,
          image: p.image,
          inStock: p.inStock ?? true,
        },
      },
      upsert: true,
    },
  }))
);
console.log(`Seeded ${dummyProducts.length} products`);
await mongoose.disconnect();
