import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import Jimp from "jimp";
import cors from "cors";
import path from "path";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";

const app = express();
const PORT = 3000;

// Database setup
const db = new Database("enigma.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT
  )
`);

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const upload = multer({ storage: multer.memoryStorage() });

// --- 3D PytoCrypt Logic ---

const SHAPES = ["CUBE", "SPHERE", "CYLINDER", "CONE", "PYRAMID"];

function getKeyOffset(key: string) {
  return key.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 256;
}

function encrypt3DPytoCrypt(text: string, key: string) {
  const keyOffset = getKeyOffset(key);
  const volumes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    // Character transformation before volume calculation
    const transformedCharCode = (text.charCodeAt(i) + keyOffset) % 256;
    const shapeIndex = i % 5;
    let volume = 0;

    switch (shapeIndex) {
      case 0: // Cube: V = a^3
        volume = Math.pow(transformedCharCode, 3);
        break;
      case 1: // Sphere: V = (4/3) * PI * r^3
        volume = (4 / 3) * Math.PI * Math.pow(transformedCharCode, 3);
        break;
      case 2: // Cylinder: V = PI * r^2 * h (r=h=charCode)
        volume = Math.PI * Math.pow(transformedCharCode, 3);
        break;
      case 3: // Cone: V = (1/3) * PI * r^2 * h (r=h=charCode)
        volume = (1 / 3) * Math.PI * Math.pow(transformedCharCode, 3);
        break;
      case 4: // Pyramid: V = (1/3) * l * w * h (l=w=h=charCode)
        volume = (1 / 3) * Math.pow(transformedCharCode, 3);
        break;
    }
    volumes.push(volume);
  }
  return volumes;
}

function decrypt3DPytoCrypt(volumes: number[], key: string) {
  const keyOffset = getKeyOffset(key);
  let result = "";

  for (let i = 0; i < volumes.length; i++) {
    const volume = volumes[i];
    const shapeIndex = i % 5;
    let charCode = 0;

    switch (shapeIndex) {
      case 0: // Cube: a = V^(1/3)
        charCode = Math.round(Math.pow(volume, 1 / 3));
        break;
      case 1: // Sphere: r = (3V / 4PI)^(1/3)
        charCode = Math.round(Math.pow((3 * volume) / (4 * Math.PI), 1 / 3));
        break;
      case 2: // Cylinder: x = (V / PI)^(1/3)
        charCode = Math.round(Math.pow(volume / Math.PI, 1 / 3));
        break;
      case 3: // Cone: x = (3V / PI)^(1/3)
        charCode = Math.round(Math.pow((3 * volume) / Math.PI, 1 / 3));
        break;
      case 4: // Pyramid: x = (3V)^(1/3)
        charCode = Math.round(Math.pow(3 * volume, 1 / 3));
        break;
    }

    // Reverse character transformation after de-volumizing
    const originalCharCode = (charCode - keyOffset + 256) % 256;

    result += String.fromCharCode(originalCharCode);
  }
  return result;
}

// --- LSB Steganography Logic ---

async function embedLSB(imageBuffer: Buffer, data: string) {
  const image = await Jimp.read(imageBuffer);
  const binaryData = Buffer.from(data).toString('binary')
    .split('')
    .map(char => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('') + '00000000'; // Null terminator

  let bitIndex = 0;
  const { width, height } = image.bitmap;

  if (binaryData.length > width * height * 3) {
    throw new Error("Data too large for this image.");
  }

  for (let y = 0; y < height && bitIndex < binaryData.length; y++) {
    for (let x = 0; x < width && bitIndex < binaryData.length; x++) {
      const pixelColor = Jimp.intToRGBA(image.getPixelColor(x, y));

      if (bitIndex < binaryData.length) {
        pixelColor.r = (pixelColor.r & 0xFE) | parseInt(binaryData[bitIndex++]);
      }
      if (bitIndex < binaryData.length) {
        pixelColor.g = (pixelColor.g & 0xFE) | parseInt(binaryData[bitIndex++]);
      }
      if (bitIndex < binaryData.length) {
        pixelColor.b = (pixelColor.b & 0xFE) | parseInt(binaryData[bitIndex++]);
      }

      image.setPixelColor(Jimp.rgbaToInt(pixelColor.r, pixelColor.g, pixelColor.b, pixelColor.a), x, y);
    }
  }

  return await image.getBufferAsync(Jimp.MIME_PNG);
}

async function extractLSB(imageBuffer: Buffer) {
  const image = await Jimp.read(imageBuffer);
  const { width, height } = image.bitmap;
  let binaryData = "";

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixelColor = Jimp.intToRGBA(image.getPixelColor(x, y));
      binaryData += (pixelColor.r & 1).toString();
      binaryData += (pixelColor.g & 1).toString();
      binaryData += (pixelColor.b & 1).toString();
    }
  }

  const chars = [];
  for (let i = 0; i < binaryData.length; i += 8) {
    const byte = binaryData.slice(i, i + 8);
    const charCode = parseInt(byte, 2);
    if (charCode === 0) break; // Null terminator
    chars.push(String.fromCharCode(charCode));
  }

  return chars.join('');
}

// --- Auth Endpoints ---

app.post("/api/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const stmt = db.prepare("INSERT INTO users (email, password) VALUES (?, ?)");
    stmt.run(email, hashedPassword);
    res.status(201).json({ message: "User registered successfully." });
  } catch (error: any) {
    if (error.code === "SQLITE_CONSTRAINT") {
      res.status(400).json({ error: "Email already exists." });
    } else {
      res.status(500).json({ error: "Registration failed." });
    }
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const stmt = db.prepare("SELECT * FROM users WHERE email = ?");
    const user = stmt.get(email) as any;

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    res.json({ message: "Login successful.", user: { email: user.email } });
  } catch (error) {
    res.status(500).json({ error: "Login failed." });
  }
});

// --- API Endpoints ---

app.post("/api/encrypt", upload.single("image"), async (req, res) => {
  try {
    const { text, key } = req.body;
    const imageBuffer = (req as any).file?.buffer;

    if (!text || !imageBuffer || !key) {
      return res.status(400).json({ error: "Text, image, and key are required." });
    }

    if (text.length > 2000) {
      return res.status(400).json({ error: "Message exceeds the maximum limit of 2000 characters." });
    }

    if (key.length < 4) {
      return res.status(400).json({ error: "Secret key must be at least 4 characters long." });
    }

    // 1. Encrypt text using 3D PytoCrypt
    const volumes = encrypt3DPytoCrypt(text, key);
    const cipherText = volumes.join(",");

    // 2. Embed cipher text into image using LSB
    const stegoImageBuffer = await embedLSB(imageBuffer, cipherText);

    res.set("Content-Type", Jimp.MIME_PNG);
    res.send(stegoImageBuffer);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: "Encryption failed. The image might be too small or corrupted." });
  }
});

app.post("/api/decrypt", upload.single("image"), async (req, res) => {
  try {
    const { key } = req.body;
    const imageBuffer = (req as any).file?.buffer;

    if (!key || !imageBuffer) {
      return res.status(400).json({ error: "Key and stego-image are required." });
    }

    if (key.length < 4) {
      return res.status(400).json({ error: "Secret key must be at least 4 characters long." });
    }

    // 1. Extract cipher text from stego-image
    const cipherText = await extractLSB(imageBuffer);

    if (!cipherText || cipherText.trim() === "") {
      return res.status(400).json({ error: "Invalid stego-image format. Ensure the correct image is uploaded." });
    }

    // 2. Decrypt using 3D PytoCrypt and the secret key
    const volumes = cipherText.split(",").map(Number);

    if (volumes.some(isNaN)) {
      return res.status(400).json({ error: "Invalid stego-image format. Ensure the correct image is uploaded." });
    }

    const plainText = decrypt3DPytoCrypt(volumes, key);

    if (!plainText) {
      return res.status(400).json({ error: "Decryption failed. The secret key might be incorrect." });
    }

    res.json({ text: plainText });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: "Decryption failed. Ensure you have uploaded a valid stego-image and provided the correct key." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
