const sdk = require("microsoft-cognitiveservices-speech-sdk");
const { getPool, sql } = require("../config/azureConfig");

// Fetch all announcements in descending order of creation date
exports.getAllNews = async (req, res) => {
  try {
    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline, falling back to mock news.");
      return res.status(200).json([
        {
          id: 1,
          title: "District Camporee 2026 (Mock)",
          content: "The Galle District Camporee will be held in October. Fallback mock announcements because DB is offline.",
          created_at: new Date().toISOString()
        }
      ]);
    }

    const result = await pool.request().query(`
      SELECT id, title, content, created_at
      FROM News
      ORDER BY created_at DESC;
    `);

    res.status(200).json(result.recordset);
  } catch (error) {
    console.error("Error in getAllNews:", error);
    res.status(500).json({ error: "Failed to fetch news. " + error.message });
  }
};

// Transcribe recorded audio and publish it to the News table
exports.voicePublishNews = async (req, res) => {
  try {
    const { title } = req.body;
    const audioFile = req.file; // Provided by Multer memoryStorage

    if (!title) {
      return res.status(400).json({ error: "News title is required." });
    }
    if (!audioFile) {
      return res.status(400).json({ error: "Audio file buffer is required." });
    }

    // Configure Azure Speech SDK credentials from environment
    const speechKey = process.env.AZURE_SPEECH_KEY;
    const speechRegion = process.env.AZURE_SPEECH_REGION || "centralindia";

    if (!speechKey) {
      console.warn("AZURE_SPEECH_KEY environment variable is not defined. Falling back to mock transcription.");
      // Fallback transcription if Azure credentials are not set (for testing purposes)
      return saveNewsToDb(title, "This is a placeholder transcribed text. Azure Speech credentials were not configured in process.env.", res);
    }

    // Configure push stream for PCM format using dynamically parsed WAV header metadata
    let sampleRate = 16000;
    let bitsPerSample = 16;
    let channels = 1;
    let rawAudioData = audioFile.buffer;

    try {
      if (audioFile.buffer && audioFile.buffer.length >= 44) {
        sampleRate = audioFile.buffer.readUInt32LE(24);
        bitsPerSample = audioFile.buffer.readUInt16LE(34);
        channels = audioFile.buffer.readUInt16LE(22);
        // Slice off the 44-byte WAV header to feed only raw PCM data to push stream
        rawAudioData = audioFile.buffer.subarray(44);
      }
    } catch (e) {
      console.warn("Failed to parse WAV header from buffer, using default 16kHz Mono:", e);
    }

    console.log(`Azure Speech SDK input format: ${sampleRate}Hz, ${bitsPerSample}-bit, ${channels} channels`);

    const audioFormat = sdk.AudioStreamFormat.getWaveFormatPCM(sampleRate, bitsPerSample, channels);
    const pushStream = sdk.AudioInputStream.createPushStream(audioFormat);

    // Write raw PCM data into the push stream
    pushStream.write(rawAudioData);
    pushStream.close();

    const speechConfig = sdk.SpeechConfig.fromSubscription(speechKey, speechRegion);
    speechConfig.speechRecognitionLanguage = "en-US";
    const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);

    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

    // Perform transcription
    const transcription = await new Promise((resolve, reject) => {
      recognizer.recognizeOnceAsync(
        (result) => {
          if (result.reason === sdk.ResultReason.RecognizedSpeech) {
            resolve(result.text);
          } else if (result.reason === sdk.ResultReason.NoMatch) {
            reject(new Error("Voice could not be recognized. Please speak clearly into the microphone."));
          } else if (result.reason === sdk.ResultReason.Canceled) {
            const cancellation = sdk.CancellationDetails.fromResult(result);
            reject(new Error(`Speech recognition canceled: ${cancellation.errorDetails}`));
          } else {
            reject(new Error("Unknown speech recognition event."));
          }
          recognizer.close();
        },
        (err) => {
          recognizer.close();
          reject(err);
        }
      );
    });

    // Save news to SQL Database
    await saveNewsToDb(title, transcription, res);

  } catch (error) {
    console.error("Error in voicePublishNews:", error);
    res.status(500).json({ error: "Failed to publish voice news: " + error.message });
  }
};

// Helper function to insert news and send response
async function saveNewsToDb(title, content, res) {
  const pool = getPool();
  if (!pool) {
    console.warn("Database offline. Returning transcription preview directly.");
    return res.status(200).json({
      message: "Audio transcribed successfully (Database offline).",
      title,
      content
    });
  }

  const result = await pool.request()
    .input("Title", sql.NVarChar(200), title)
    .input("Content", sql.NVarChar(sql.MAX), content)
    .query(`
      INSERT INTO News (title, content, created_at)
      OUTPUT inserted.id, inserted.title, inserted.content, inserted.created_at
      VALUES (@Title, @Content, GETDATE());
    `);

  const newNews = result.recordset[0];
  res.status(201).json({
    message: "Voice announcement published successfully!",
    id: newNews.id,
    title: newNews.title,
    content: newNews.content,
    createdAt: newNews.created_at
  });
}
