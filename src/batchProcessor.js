import fs from "fs";
import csv from "csv-parser";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

// --- CONFIG ---
const model = new ChatOpenAI({ 
  modelName: "gpt-4o", 
  temperature: 0 
});

// --- SCHEMAS ---
const UserStorySchema = z.object({
  title: z.string().describe("Action-oriented title"),
  actor: z.string().describe("User persona"),
  goal: z.string().describe("User goal"),
  benefit: z.string().describe("Value/Benefit"),
  priority: z.enum(["High", "Medium", "Low"]),
  acceptance_criteria: z.array(z.string()),
  related_tickets: z.array(z.number()).describe("List of ticket IDs covered by this story")
});

// Output schema for the clustering step
const ClusterSchema = z.object({
  clusters: z.array(z.object({
    topic: z.string().describe("The shared topic of these tickets"),
    ticket_ids: z.array(z.string()).describe("Array of Ticket IDs belonging to this topic") 
  }))
});

const storyGenerator = model.withStructuredOutput(UserStorySchema);
const ticketClusterer = model.withStructuredOutput(ClusterSchema);

// --- 1. CLUSTERING AGENT ---
async function clusterTickets(tickets) {
  console.log(`\n🧩 Clustering ${tickets.length} tickets...`);
  
  // Simplify input for the LLM context window
  const ticketSummary = tickets.map(t => `ID ${t.id}: [${t.type}] ${t.description}`).join("\n");
  
  const clusterPrompt = `
    You are a Senior Product Manager grooming a backlog.
    Analyze these support tickets and group them into logical "User Stories".
    
    RULES:
    - Group tickets that describe the SAME underlying feature or bug.
    - Keep distinct issues separate (e.g., "Login UI" vs "Login API" should be separate unless clearly related).
    - If a ticket is unique, put it in its own cluster.
    
    Tickets:
    ${ticketSummary}
  `;

  try {
    const result = await ticketClusterer.invoke(clusterPrompt);
    return result.clusters;
  } catch (error) {
    console.error("❌ Clustering Failed:", error);
    return [];
  }
}

// --- 2. STORY GENERATOR ---
async function generateStoryFromCluster(cluster, allTickets, context = "") {
  // Find the full ticket objects for this cluster
  const relevantTickets = allTickets.filter(t => cluster.ticket_ids.includes(t.id));
  const descriptions = relevantTickets.map(t => `- [${t.type}] ${t.description}`).join("\n");
  
  // Map IDs to numbers for schema
  const ticketNumbers = cluster.ticket_ids.map(id => parseInt(id));

  // Context Block
  const contextBlock = context ? `\nPRODUCT CONTEXT:\n${context}\n` : "";

  const systemPrompt = `
    You are an expert Technical Product Manager for "TaskFlow".
    Create ONE comprehensive User Story that resolves all the tickets in this cluster.
    
    ${contextBlock}
    
    Cluster Topic: "${cluster.topic}"
    Raw Tickets:
    ${descriptions}
    
    CRITICAL INSTRUCTIONS:
    1. Synthesize the "Goal" to cover the core need of all tickets.
    2. Use the Product Context to define the specific Actor (e.g. "Creative Director" vs "User").
    3. Define strict Acceptance Criteria that would verify the fix for ALL linked tickets.
  `;

  try {
    const result = await storyGenerator.invoke(systemPrompt);
    // Overwrite the related_tickets with our validated list
    return { ...result, related_tickets: ticketNumbers };
  } catch (error) {
    console.error(`❌ Error generating story for "${cluster.topic}":`, error.message);
    return null;
  }
}

// --- 3. BATCH RUNNER ---
export async function runBatch(inputFile, contextFile, onProgress) {
  return new Promise((resolve, reject) => {
    const tickets = [];

    // Read Product Context
    let productContext = "";
    if (contextFile && fs.existsSync(contextFile)) {
      productContext = fs.readFileSync(contextFile, "utf-8");
    }

    fs.createReadStream(inputFile)
      .pipe(csv())
      .on("data", (row) => tickets.push(row))
      .on("error", (err) => reject(err))
      .on("end", async () => {
        try {
          // A. Cluster
          const clusters = await clusterTickets(tickets);
          const stories = [];

          // B. Generate for each Cluster
          for (const cluster of clusters) {
            if (onProgress) onProgress(`Generating Story: ${cluster.topic}`);
            const story = await generateStoryFromCluster(cluster, tickets, productContext);
            if (story) stories.push(story);
          }
          
          resolve(stories);
        } catch (e) {
          reject(e);
        }
      });
  });
}