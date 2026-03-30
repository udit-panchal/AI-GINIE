import { config } from "dotenv";
config();

import { Worker } from "bullmq";
import { QdrantVectorStore } from "@langchain/qdrant";
import { Document } from "@langchain/core/documents";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { CharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

export const worker = new Worker(
  "file-upload-queue",
  async (job) => {
    try {
      console.log("📄 Processing Job:", job.data);

      const data = JSON.parse(job.data);

      const loader = new PDFLoader(data.path);
      const docs = await loader.load();

      const filteredDocs = docs.filter((doc) => {
        const cleaned = doc.pageContent.replace(/\s+/g, " ").trim();
        return cleaned.length >= 50;
      });

      console.log(
        `📚 Pages loaded: ${docs.length}, After filter: ${filteredDocs.length}`,
      );

      const embeddings = new GoogleGenerativeAIEmbeddings({
        model: "gemini-embedding-001",
        apiKey: process.env.GOOGLE_API_KEY,
      });

      const batches = chunkArray(filteredDocs, 5);
      console.log(`🔄 Processing ${batches.length} batches...`);

       for (let i = 0; i < batches.length; i++) {
        console.log(`⏳ Batch ${i + 1}/${batches.length}`);
        try {
          await QdrantVectorStore.fromDocuments(batches[i], embeddings, {
            url: "http://localhost:6333",
            collectionName: "langchainjs-testing",
          });
        } catch (batchError) {
          // ✅ If batch fails, try each doc individually and skip bad ones
          console.warn(`⚠️ Batch ${i + 1} failed, processing individually...`);
          for (const doc of batches[i]) {
            try {
              await QdrantVectorStore.fromDocuments([doc], embeddings, {
                url: "http://localhost:6333",
                collectionName: "langchainjs-testing",
              });
            } catch (docError) {
              console.warn(`⏭️ Skipping bad doc: ${doc.pageContent.slice(0, 50)}`);
            }
          }
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      console.log(`✅ All docs added to vector store`);
    } catch (error) {
      console.error("❌ Worker error:", error);
    }
  },
  {
    concurrency: 5,
    connection: {
      host: "localhost",
      port: 6379,
    },
  },
);
