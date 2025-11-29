require('dotenv').config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

const app = express();
const upload = multer({ dest: "uploads/" }); // where uploaded files are stored temporarily

app.use(cors());
app.use(express.static("public")); // serve front-end files from /public folder

// TODO: put your real ElevenLabs API key here
const client = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

app.post("/separate", upload.single("file"), async (req, res) => {
  try {
    // Get the uploaded file path
    const uploadedFilePath = req.file.path;

    // Read the uploaded file into memory
    const fileBuffer = fs.readFileSync(uploadedFilePath);

    // Call ElevenLabs stem separation
    const result = await client.music.separateStems({
      file: fileBuffer,
      stemVariationId: "six_stems_v1",
      outputFormat: "mp3_44100_128",
    });

    // Save the result as stems.zip
    const zipPath = path.join(__dirname, "stems.zip");
    const writeStream = fs.createWriteStream(zipPath);

    for await (const chunk of result) {
      writeStream.write(chunk);
    }

    writeStream.end();

    writeStream.on("finish", () => {
      // Delete the uploaded file (cleanup)
      fs.unlinkSync(uploadedFilePath);

      // Send the ZIP file back to the browser
      res.download(zipPath, "stems.zip", (err) => {
        if (!err) {
          // Delete the ZIP after sending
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

// Start the server
const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
