import fs from "fs";
import csv from "csv-parser";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

// --- SCHEMA & MODEL ---
const UserStorySchema = z.object({
  title: z.string().describe("A concise, action-oriented title for the story"),
  actor: z.string().describe("The user persona (e.g., 'Admin', 'Customer')"),
  goal: z.string().describe("What the user wants to achieve"),
  benefit: z.string().describe("The value or reason for the goal"),
  priority: z.enum(["High", "Medium", "Low"]).describe("Inferred priority based on urgency"),
  acceptance_criteria: z.array(z.string()).describe("List of pass/fail conditions for QA"),
});

const model = new ChatOpenAI({
  modelName: "gpt-4o", 
  temperature: 0, 
});

const structuredModel = model.withStructuredOutput(UserStorySchema);

// --- GENERATOR ---
async function generateStory(ticketId, type, description) {
  const systemPrompt = `
    You are an expert Technical Product Manager.
    Transform the following support ticket into a developer-ready User Story.
    Follow the INVEST criteria.
    
    Ticket Type: ${type}
    Raw Description: "${description}"
  `;

  try {
    const result = await structuredModel.invoke(systemPrompt);
    return { ticket_id: ticketId, ...result };
  } catch (error) {
    return null; 
  }
}

// --- EXPORTED BATCH FUNCTION ---
export async function runBatch(inputFile, onProgress) {
  return new Promise((resolve, reject) => {
    const tickets = [];
    const stories = [];

    fs.createReadStream(inputFile)
      .pipe(csv())
      .on("data", (row) => tickets.push(row))
      .on("error", (err) => reject(err))
      .on("end", async () => {
        
        for (const ticket of tickets) {
          if (onProgress) onProgress(`Ticket #${ticket.id}`);
          const story = await generateStory(ticket.id, ticket.type, ticket.description);
          if (story) stories.push(story);
        }
        
        resolve(stories);
      });
  });
}