import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { Queue } from "bullmq";
import "./worker.js";
import { QdrantVectorStore } from "@langchain/qdrant";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai"; // ✅ Added


const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const xai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

// ------------------------- Express Config -----------------------
const app = express();
app.use(cors());
app.use(express.json());

//-----------------------------------------------------------------
// ------------------------- BullMQ Config (Queue) ----------------
const queue = new Queue("file-upload-queue", {
  connection: {
    host: "localhost",
    port: 6379,
  },
});

// ----------------------------------------------------------------

// ------------------------- Multer Config ------------------------
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({ storage });

// ---------------------------------------------------------------
// ------------------------- APIs --------------------------------

app.get("/", (req, res) => {
  res.json({ status: "All Good!" });
});

// Upload PDF Api
app.post("/upload/pdf", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    await queue.add(
      "file-ready",
      JSON.stringify({
        filename: req.file.originalname,
        destination: req.file.destination,
        path: req.file.path,
      }),
    );

    return res.json({ message: "PDF uploaded successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Upload failed" });
  }
});

// Chat API
app.get("/chat", async (req, res) => {
  try {
    const userQuery = req.query.message;

    const embeddings = new GoogleGenerativeAIEmbeddings({
      model: "gemini-embedding-001",
      apiKey: process.env.GOOGLE_API_KEY,
    });

    const vectorStore = await QdrantVectorStore.fromExistingCollection(
      embeddings,
      {
        url: "http://localhost:6333",
        collectionName: "langchainjs-testing",
      },
    );

    const retriever = vectorStore.asRetriever({ k: 2 });
    const result = await retriever.invoke(userQuery);

    const SYSTEM_PROMPT = `
      You are a helpful AI Assistant who answers the user query based on the available context from PDF File.
      Context:
      ${JSON.stringify(result)}
    `;

    // const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    // const chatResult = await model.generateContent([
    //   { text: SYSTEM_PROMPT },
    //   { text: userQuery },
    // ]);

    const chatResult = await xai.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userQuery },
      ],
    });

    return res.json({
      message: chatResult.choices[0].message.content,
      docs: result,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Chat failed" });
  }
});

// ---------------------------------------------------------------
// ------------------------- Node.js Listening -------------------
app.listen(8000, () => {
  console.log("🚀 Server running on http://localhost:8000");
});

// ---------------------------------------------------------------
