require('dotenv').config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const app = express();
const upload = multer({ dest: "uploads/" });
app.use(cors());
app.use(express.static("public"));

const client = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

app.post("/separate", upload.single("file"), async (req, res) => {
  try {
    const uploadedFilePath = req.file.path;
    const originalFileName = req.file.originalname;
    
    const fileNameWithoutExtension = path.parse(originalFileName).name;
    const first10Chars = fileNameWithoutExtension.substring(0, 10).trim();
    const sanitizedName = first10Chars.replace(/[^a-zA-Z0-9]/g, '_');
    
    const fileBuffer = fs.readFileSync(uploadedFilePath);
    
    const result = await client.music.separateStems({
      file: fileBuffer,
      stemVariationId: req.body.stem_variation_id || "two_stems_v1",
      outputFormat: "mp3_44100_128",
    });
    
    const zipFileName = `${sanitizedName}_stems.zip`;
    const zipPath = path.join(__dirname, zipFileName);
    const writeStream = fs.createWriteStream(zipPath);
    
    for await (const chunk of result) {
      writeStream.write(chunk);
    }
    writeStream.end();
    
    writeStream.on("finish", () => {
      fs.unlinkSync(uploadedFilePath);
      
      res.download(zipPath, zipFileName, (err) => {
        if (!err) {
          fs.unlinkSync(zipPath);
        }
      });
    });
  } catch (err) {
    console.error(err);
    
    if (err.statusCode === 401 && err.body?.detail?.status === 'quota_exceeded') {
      return res.status(402).json({ 
        error: "Insufficient ElevenLabs credits. " + err.body.detail.message
      });
    }
    
    res.status(500).json({ error: "Something went wrong" });
  }
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});