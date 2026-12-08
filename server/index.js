import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import express from "express";
import nodemailer from "nodemailer";
import { createClient } from "webdav";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publishedDirectory = path.resolve(projectRoot, process.env.PUBLISHED_DIR || "data/published");
const catalogPath = path.resolve(projectRoot, process.env.PORTFOLIO_FILE || "data/portfolio.json");
const reviewsPath = path.resolve(projectRoot, process.env.REVIEWS_FILE || "data/reviews.json");
const diaryReviewsPath = path.resolve(projectRoot, process.env.DIARY_REVIEWS_FILE || "data/diary-reviews.json");
const sourceRoot = path.posix.normalize(`/${(process.env.NEXTCLOUD_SOURCE_PATH || "Photos").replace(/^\/+/, "")}`);
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);
const contentTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};
const maxImageBytes = 30 * 1024 * 1024;
const parivaarCloudApiUrl = (process.env.PARIVAAR_CLOUD_API_URL || "http://127.0.0.1:3101").replace(/\/+$/, "");
const parivaarCloudWebUrl = process.env.PARIVAAR_CLOUD_WEB_URL || "http://127.0.0.1:5174";
const cookieName = "parivaar_admin";
const sessionDurationMs = 8 * 60 * 60 * 1000;
const loginFailures = new Map();
const contactSubmissions = new Map();
const reviewSubmissions = new Map();
const app = express();
let reviewWriteQueue = Promise.resolve();
let publicCloudGalleryCache = { expiresAt: 0, galleries: [] };

async function readPublicCloudGalleries() {
  if (publicCloudGalleryCache.expiresAt > Date.now()) return publicCloudGalleryCache.galleries;

  const cloudResponse = await fetch(`${parivaarCloudApiUrl}/api/public/galleries`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  if (!cloudResponse.ok) throw new Error(`Parivaar Cloud returned ${cloudResponse.status}.`);

  const galleries = await cloudResponse.json();
  if (!Array.isArray(galleries)) throw new Error("Parivaar Cloud returned an invalid gallery list.");

  publicCloudGalleryCache = { expiresAt: Date.now() + 15000, galleries };
  return galleries;
}

const nextcloudConfigured = Boolean(
  process.env.NEXTCLOUD_URL && process.env.NEXTCLOUD_USERNAME && process.env.NEXTCLOUD_APP_PASSWORD,
);
const webdav = nextcloudConfigured
  ? createClient(process.env.NEXTCLOUD_URL, {
      username: process.env.NEXTCLOUD_USERNAME,
      password: process.env.NEXTCLOUD_APP_PASSWORD,
    })
  : null;
const smtpConfigured = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASSWORD,
);
const mailTransport = smtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    })
  : null;

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use((request, response, next) => {
  const origin = request.get("origin");
  const allowedOrigins = new Set([
    "https://ctrlcreate94-ship-it.github.io",
    ...(process.env.CONTACT_ALLOWED_ORIGIN || "").split(",").map((value) => value.trim()).filter(Boolean),
  ]);
  const originAllowed = allowedOrigins.has(origin);
  if (originAllowed) {
    response.set("Access-Control-Allow-Origin", origin);
    response.set("Vary", "Origin");
    response.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.set("Access-Control-Allow-Headers", "Content-Type");
  }
  if (request.method === "OPTIONS") return response.sendStatus(originAllowed ? 204 : 403);
  next();
});
app.use(express.json({ limit: "32kb" }));
app.use(
  "/media",
  express.static(publishedDirectory, {
    fallthrough: false,
    maxAge: "1h",
    immutable: false,
    dotfiles: "deny",
    index: false,
  }),
);

function safeEqual(first, second) {
  const firstHash = crypto.createHash("sha256").update(String(first)).digest();
  const secondHash = crypto.createHash("sha256").update(String(second)).digest();
  return crypto.timingSafeEqual(firstHash, secondHash);
}

function signExpiry(expiry) {
  return crypto.createHmac("sha256", process.env.SESSION_SECRET).update(String(expiry)).digest("hex");
}

function readCookie(request, name) {
  const prefix = `${name}=`;
  const cookie = (request.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : "";
}

function isAuthenticated(request) {
  if (!process.env.SESSION_SECRET) return false;
  const [expiry, signature] = readCookie(request, cookieName).split(".");
  if (!expiry || !signature || !/^\d+$/.test(expiry) || Number(expiry) <= Date.now()) return false;

  const expected = Buffer.from(signExpiry(expiry), "hex");
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function requireAdmin(request, response, next) {
  if (!isAuthenticated(request)) return response.status(401).json({ error: "Admin sign-in required." });
  next();
}

function requireWebdav(response) {
  if (webdav) return true;
  response.status(503).json({ error: "Nextcloud is not configured on the server." });
  return false;
}

function sourcePath(relativePath = "") {
  const relative = String(relativePath).replace(/^\/+/, "");
  const normalized = path.posix.normalize(relative);
  if (normalized === ".." || normalized.startsWith("../")) {
    const error = new Error("Invalid Nextcloud path.");
    error.status = 400;
    throw error;
  }
  return path.posix.join(sourceRoot, normalized === "." ? "" : normalized);
}

function relativeSourcePath(remotePath) {
  return `/${path.posix.relative(sourceRoot, remotePath)}`.replace(/\/$/, "") || "/";
}

async function readCatalog() {
  try {
    const data = JSON.parse(await readFile(catalogPath, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeCatalog(items) {
  const temporaryPath = `${catalogPath}.${crypto.randomUUID()}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(items, null, 2)}\n`, "utf8");
  await rename(temporaryPath, catalogPath);
}

async function readSubmittedReviews(filePath = reviewsPath) {
  try {
    const reviews = JSON.parse(await readFile(filePath, "utf8"));
    return Array.isArray(reviews) ? reviews : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeSubmittedReviews(reviews, filePath = reviewsPath) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(reviews, null, 2)}\n`, "utf8");
  await rename(temporaryPath, filePath);
}

function appendSubmittedReview(review, filePath = reviewsPath) {
  const operation = reviewWriteQueue.then(async () => {
    const reviews = await readSubmittedReviews(filePath);
    reviews.unshift(review);
    await writeSubmittedReviews(reviews, filePath);
    return reviews;
  });
  reviewWriteQueue = operation.catch(() => undefined);
  return operation;
}

function checkReviewLimit(request, response) {
  const key = request.ip;
  const current = reviewSubmissions.get(key);
  if (current && current.expiresAt > Date.now() && current.count >= 3) {
    response.status(429).json({ error: "You’ve sent several reviews recently. Please try again later." });
    return false;
  }
  reviewSubmissions.set(key, {
    count: current?.expiresAt > Date.now() ? current.count + 1 : 1,
    expiresAt: current?.expiresAt > Date.now() ? current.expiresAt : Date.now() + 60 * 60 * 1000,
  });
  return true;
}

async function findPublishedImages(directory = publishedDirectory, relativeDirectory = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const images = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const relativePath = path.join(relativeDirectory, entry.name);
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      images.push(...await findPublishedImages(absolutePath, relativePath));
      continue;
    }
    if (!entry.isFile() || !imageExtension(entry.name)) continue;

    const fileInfo = await stat(absolutePath);
    if (fileInfo.size > maxImageBytes) continue;
    images.push({ relativePath, modifiedAt: fileInfo.mtimeMs });
  }

  return images;
}

function labelFromImagePath(relativePath) {
  const filename = path.posix.basename(relativePath.replaceAll(path.sep, "/"));
  const words = filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return words.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) || "Portfolio photo";
}

function imageExtension(fileName) {
  const extension = path.posix.extname(fileName).toLowerCase();
  return allowedExtensions.has(extension) ? extension : "";
}

function checkLoginLimit(request, response) {
  const key = request.ip;
  const current = loginFailures.get(key);
  if (current && current.expiresAt > Date.now() && current.count >= 5) {
    response.status(429).json({ error: "Too many sign-in attempts. Try again in 15 minutes." });
    return false;
  }
  if (current && current.expiresAt <= Date.now()) loginFailures.delete(key);
  return true;
}

function checkContactLimit(request, response) {
  const key = request.ip;
  const current = contactSubmissions.get(key);
  if (current && current.expiresAt > Date.now() && current.count >= 5) {
    response.status(429).json({ error: "Too many enquiries. Please wait before trying again." });
    return false;
  }
  contactSubmissions.set(key, {
    count: current?.expiresAt > Date.now() ? current.count + 1 : 1,
    expiresAt: current?.expiresAt > Date.now() ? current.expiresAt : Date.now() + 15 * 60 * 1000,
  });
  return true;
}

app.post("/api/contact", async (request, response) => {
  if (!mailTransport) {
    return response.status(503).json({ error: "The enquiry email service is not configured." });
  }
  if (!checkContactLimit(request, response)) return;

  const { name, email, phone, needs, message, company } = request.body || {};
  if (company) return response.status(200).json({ success: true });
  if (typeof name !== "string" || !name.trim() || name.length > 120
    || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
    || typeof needs !== "string" || !needs.trim() || needs.length > 120
    || typeof message !== "string" || !message.trim() || message.length > 5000
    || (phone !== undefined && (typeof phone !== "string" || phone.length > 80))) {
    return response.status(400).json({ error: "Please check the enquiry fields and try again." });
  }

  try {
    const isDharmaDiary = needs.trim() === "The Dharma Diary";
    await mailTransport.sendMail({
      from: process.env.SMTP_USER,
      to: isDharmaDiary
        ? (process.env.DIARY_TO_EMAIL || "prints@parivaar.co.za")
        : (process.env.CONTACT_TO_EMAIL || "photography@parivaar.co.za"),
      replyTo: email.trim(),
      subject: `${isDharmaDiary ? "Dharma Diary request" : "Photography enquiry"} from ${name.trim()}`,
      text: [
        `Name: ${name.trim()}`,
        `Email: ${email.trim()}`,
        `Phone: ${String(phone || "Not provided").trim()}`,
        `Photography needs: ${needs.trim()}`,
        "",
        "Message:",
        message.trim(),
      ].join("\n"),
    });
    response.json({ success: true });
  } catch (error) {
    console.error("SMTP contact request failed:", error);
    response.status(502).json({ error: "The email service is temporarily unavailable. Please try again or email us directly." });
  }
});

app.get("/api/reviews", async (_request, response, next) => {
  response.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });

  try {
    const submittedReviews = await readSubmittedReviews();
    const { GOOGLE_PLACES_API_KEY, GOOGLE_PLACE_ID } = process.env;
    let place = null;

    if (GOOGLE_PLACES_API_KEY && GOOGLE_PLACE_ID) {
      try {
        const googleResponse = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(GOOGLE_PLACE_ID)}`, {
          headers: {
            "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
            "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,reviews,googleMapsUri",
          },
          signal: AbortSignal.timeout(5000),
        });
        if (googleResponse.ok) place = await googleResponse.json();
        else console.error("Google Reviews request failed:", googleResponse.status);
      } catch (error) {
        console.error("Google Reviews request failed:", error.name || "error");
      }
    }

    const customerReviews = submittedReviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      text: review.text,
      author: review.name,
      authorUri: null,
      authorPhoto: null,
      relativeTime: new Date(review.createdAt).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }),
      publishTime: review.createdAt,
      googleMapsUri: null,
      flagContentUri: null,
      source: "Parivaar Photography",
    }));
    const googleReviews = (place?.reviews || []).map((review) => ({
      id: review.name || review.publishTime || crypto.randomUUID(),
      rating: review.rating ?? null,
      text: review.text?.text || "",
      author: review.authorAttribution?.displayName || "Google user",
      authorUri: review.authorAttribution?.uri || null,
      authorPhoto: review.authorAttribution?.photoUri || null,
      relativeTime: review.relativePublishTimeDescription || "",
      publishTime: review.publishTime || null,
      googleMapsUri: review.googleMapsUri || null,
      flagContentUri: review.flagContentUri || null,
      source: "Google",
    }));

    response.json({
      businessName: place?.displayName?.text || "Parivaar Photography",
      rating: place?.rating ?? null,
      reviewCount: place?.userRatingCount ?? 0,
      customerRating: submittedReviews.length
        ? submittedReviews.reduce((total, review) => total + review.rating, 0) / submittedReviews.length
        : null,
      customerReviewCount: submittedReviews.length,
      mapsUri: place?.googleMapsUri || null,
      reviews: [...customerReviews, ...googleReviews],
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/reviews", async (request, response, next) => {
  response.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  const { name, rating, text, website } = request.body || {};
  if (typeof website === "string" && website.trim()) {
    return response.status(201).json({ success: true, review: null });
  }

  const cleanName = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  const cleanText = typeof text === "string" ? text.replace(/\r\n?/g, "\n").trim() : "";
  if (cleanName.length < 2 || cleanName.length > 80
    || !Number.isInteger(rating) || rating < 1 || rating > 5
    || cleanText.length < 5 || cleanText.length > 2000) {
    return response.status(400).json({ error: "Please add your name, a rating from 1 to 5, and a short review." });
  }
  if (!checkReviewLimit(request, response)) return;

  try {
    const review = {
      id: crypto.randomUUID(),
      name: cleanName,
      rating,
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
    const savedReviews = await appendSubmittedReview(review);
    response.status(201).json({
      success: true,
      review: {
        id: review.id,
        rating: review.rating,
        text: review.text,
        author: review.name,
        authorUri: null,
        authorPhoto: null,
        relativeTime: new Date(review.createdAt).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }),
        publishTime: review.createdAt,
        googleMapsUri: null,
        flagContentUri: null,
        source: "Parivaar Photography",
      },
      customerRating: savedReviews.reduce((total, item) => total + item.rating, 0) / savedReviews.length,
      customerReviewCount: savedReviews.length,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/diary-reviews", async (_request, response, next) => {
  response.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });

  try {
    const submittedReviews = await readSubmittedReviews(diaryReviewsPath);
    response.json({
      businessName: "The Dharma Diary",
      customerRating: submittedReviews.length
        ? submittedReviews.reduce((total, review) => total + review.rating, 0) / submittedReviews.length
        : null,
      customerReviewCount: submittedReviews.length,
      reviews: submittedReviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        text: review.text,
        author: review.name,
        authorUri: null,
        authorPhoto: null,
        relativeTime: new Date(review.createdAt).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }),
        publishTime: review.createdAt,
        source: "The Dharma Diary",
      })),
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/diary-reviews", async (request, response, next) => {
  response.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  const { name, rating, text, website } = request.body || {};
  if (typeof website === "string" && website.trim()) {
    return response.status(201).json({ success: true, review: null });
  }

  const cleanName = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  const cleanText = typeof text === "string" ? text.replace(/\r\n?/g, "\n").trim() : "";
  if (cleanName.length < 2 || cleanName.length > 80
    || !Number.isInteger(rating) || rating < 1 || rating > 5
    || cleanText.length < 5 || cleanText.length > 2000) {
    return response.status(400).json({ error: "Please add your name, a rating from 1 to 5, and a short review." });
  }
  if (!checkReviewLimit(request, response)) return;

  try {
    const review = {
      id: crypto.randomUUID(),
      name: cleanName,
      rating,
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
    const savedReviews = await appendSubmittedReview(review, diaryReviewsPath);
    response.status(201).json({
      success: true,
      review: {
        id: review.id,
        rating: review.rating,
        text: review.text,
        author: review.name,
        authorUri: null,
        authorPhoto: null,
        relativeTime: new Date(review.createdAt).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }),
        publishTime: review.createdAt,
        source: "The Dharma Diary",
      },
      customerRating: savedReviews.reduce((total, item) => total + item.rating, 0) / savedReviews.length,
      customerReviewCount: savedReviews.length,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/portfolio", async (_request, response, next) => {
  try {
    response.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    const [catalog, files] = await Promise.all([readCatalog(), findPublishedImages()]);
    const metadataByImage = new Map(catalog.map((item) => [item.image, item]));
    const items = files
      .sort((first, second) => second.modifiedAt - first.modifiedAt || first.relativePath.localeCompare(second.relativePath))
      .map(({ relativePath }) => {
        const image = `/media/${relativePath.split(path.sep).map(encodeURIComponent).join("/")}`;
        const metadata = metadataByImage.get(image);
        const label = metadata?.label || labelFromImagePath(relativePath);
        return {
          id: metadata?.id || relativePath,
          label,
          alt: metadata?.alt || label,
          image,
        };
      });
    response.json(items);
  } catch (error) {
    next(error);
  }
});

app.get("/api/public-galleries", async (_request, response) => {
  response.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });

  try {
    const galleries = await readPublicCloudGalleries();
    response.json(galleries.map((gallery) => ({
      ...gallery,
      cover_url: gallery.cover_url ? `/api/public-galleries/${encodeURIComponent(gallery.slug)}/cover` : null,
      gallery_url: new URL(`/share/${encodeURIComponent(gallery.slug)}`, parivaarCloudWebUrl).href,
    })));
  } catch (error) {
    console.error("Parivaar Cloud public galleries request failed:", error.name || "error");
    response.status(502).json({ error: "Public galleries are temporarily unavailable." });
  }
});

app.get("/api/public-galleries/:slug/cover", async (request, response) => {
  response.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  try {
    const gallery = (await readPublicCloudGalleries()).find((item) => item.slug === request.params.slug);
    if (!gallery?.cover_url) return response.sendStatus(404);

    const coverUrl = new URL(gallery.cover_url, parivaarCloudApiUrl);
    const coverResponse = await fetch(coverUrl, { signal: AbortSignal.timeout(10000) });
    const contentType = coverResponse.headers.get("content-type") || "";
    if (!coverResponse.ok || !contentType.startsWith("image/")) return response.sendStatus(404);

    response.set("Content-Type", contentType);
    if (coverResponse.headers.has("content-length")) response.set("Content-Length", coverResponse.headers.get("content-length"));
    Readable.fromWeb(coverResponse.body).on("error", () => response.destroy()).pipe(response);
  } catch (error) {
    console.error("Parivaar Cloud cover request failed:", error.name || "error");
    if (!response.headersSent) response.sendStatus(502);
    else response.destroy();
  }
});

app.post("/api/admin/login", (request, response) => {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !SESSION_SECRET) {
    return response.status(503).json({ error: "Admin credentials are not configured on the server." });
  }
  if (!checkLoginLimit(request, response)) return;

  const valid = safeEqual(request.body?.username || "", ADMIN_USERNAME)
    && safeEqual(request.body?.password || "", ADMIN_PASSWORD);
  if (!valid) {
    const existing = loginFailures.get(request.ip);
    loginFailures.set(request.ip, {
      count: existing?.expiresAt > Date.now() ? existing.count + 1 : 1,
      expiresAt: existing?.expiresAt > Date.now() ? existing.expiresAt : Date.now() + 15 * 60 * 1000,
    });
    return response.status(401).json({ error: "Username or password is incorrect." });
  }

  loginFailures.delete(request.ip);
  const expiry = Date.now() + sessionDurationMs;
  response.cookie(cookieName, `${expiry}.${signExpiry(expiry)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: sessionDurationMs,
    path: "/",
  });
  response.json({ authenticated: true });
});

app.get("/api/admin/session", requireAdmin, (_request, response) => {
  response.json({ authenticated: true });
});

app.post("/api/admin/logout", requireAdmin, (_request, response) => {
  response.clearCookie(cookieName, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
  response.status(204).end();
});

app.get("/api/admin/files", requireAdmin, async (request, response, next) => {
  if (!requireWebdav(response)) return;
  try {
    const currentPath = String(request.query.path || "/");
    const remotePath = sourcePath(currentPath);
    const contents = await webdav.getDirectoryContents(remotePath);
    const entries = contents
      .filter((entry) => entry.type === "directory" || (entry.type === "file" && imageExtension(entry.basename) && Number(entry.size) <= maxImageBytes))
      .map((entry) => ({
        name: entry.basename,
        type: entry.type,
        path: relativeSourcePath(entry.filename),
        size: Number(entry.size) || 0,
        previewUrl: entry.type === "file" ? `/api/admin/preview?path=${encodeURIComponent(relativeSourcePath(entry.filename))}` : undefined,
      }))
      .sort((first, second) => Number(second.type === "directory") - Number(first.type === "directory") || first.name.localeCompare(second.name));

    response.json({ currentPath, entries });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/preview", requireAdmin, async (request, response, next) => {
  if (!requireWebdav(response)) return;
  try {
    const remotePath = sourcePath(request.query.path);
    const extension = imageExtension(path.posix.basename(remotePath));
    if (!extension) return response.status(415).json({ error: "This file type cannot be previewed." });

    const fileInfo = await webdav.stat(remotePath);
    if (fileInfo.type !== "file" || Number(fileInfo.size) > maxImageBytes) {
      return response.status(413).json({ error: "This file is too large to preview." });
    }

    const contents = await webdav.getFileContents(remotePath, { format: "binary" });
    response.set({
      "Cache-Control": "private, max-age=60",
      "Content-Type": contentTypes[extension],
      "X-Content-Type-Options": "nosniff",
    });
    response.send(Buffer.from(contents));
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/publish", requireAdmin, async (request, response, next) => {
  if (!requireWebdav(response)) return;
  let destinationPath;
  try {
    const relativePath = String(request.body?.path || "");
    const label = String(request.body?.label || "").trim();
    const alt = String(request.body?.alt || "").trim();
    const remotePath = sourcePath(relativePath);
    const extension = imageExtension(path.posix.basename(remotePath));
    if (!extension || !label || label.length > 100 || !alt || alt.length > 240) {
      return response.status(400).json({ error: "Choose an image and provide a title and description within the limits." });
    }

    const existingItems = await readCatalog();
    if (existingItems.some((item) => item.sourcePath === relativeSourcePath(remotePath))) {
      return response.status(409).json({ error: "This image is already in the portfolio." });
    }

    const fileInfo = await webdav.stat(remotePath);
    if (fileInfo.type !== "file" || Number(fileInfo.size) > maxImageBytes) {
      return response.status(413).json({ error: "This image exceeds the 30 MB publishing limit." });
    }

    const contents = await webdav.getFileContents(remotePath, { format: "binary" });
    const id = crypto.randomUUID();
    const fileName = `${id}${extension}`;
    destinationPath = path.join(publishedDirectory, fileName);
    await writeFile(destinationPath, Buffer.from(contents), { flag: "wx" });

    const item = {
      id,
      label,
      alt,
      image: `/media/${fileName}`,
      galleryUrl: `/media/${fileName}`,
      sourcePath: relativeSourcePath(remotePath),
      publishedAt: new Date().toISOString(),
    };

    try {
      await writeCatalog([item, ...existingItems]);
    } catch (error) {
      await rm(destinationPath, { force: true });
      throw error;
    }

    response.status(201).json({ item });
  } catch (error) {
    next(error);
  }
});

app.use((error, _request, response, _next) => {
  console.error(error);
  if (response.headersSent) return;
  response.status(error.status || 500).json({ error: error.status ? error.message : "The server could not complete the request." });
});

const port = Number(process.env.PORT) || 3001;

await mkdir(publishedDirectory, { recursive: true });
await mkdir(path.dirname(catalogPath), { recursive: true });
await mkdir(path.dirname(reviewsPath), { recursive: true });
try {
  await stat(catalogPath);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  await writeFile(catalogPath, "[]\n", "utf8");
}

app.listen(port, "127.0.0.1", (error) => {
  if (error) {
    console.error(`Parivaar publishing API could not listen on 127.0.0.1:${port}:`, error);
    process.exitCode = 1;
    return;
  }
  console.log(`Parivaar publishing API listening on 127.0.0.1:${port}`);
});
