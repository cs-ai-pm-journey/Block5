import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

// 1. Define the "Shape" of a User Story using Zod
// This acts as a contract. The AI *must* return data fitting this mold.
const UserStorySchema = z.object({
  title: z.string().describe("A concise, action-oriented title for the story"),
  actor: z.string().describe("The user persona (e.g., 'Admin', 'Customer')"),
  goal: z.string().describe("What the user wants to achieve"),
  benefit: z.string().describe("The value or reason for the goal"),
  priority: z.enum(["High", "Medium", "Low"]).describe("Inferred priority based on urgency"),
  acceptance_criteria: z.array(z.string()).describe("List of pass/fail conditions for QA"),
});

// 2. Initialize the Model
const model = new ChatOpenAI({
  modelName: "gpt-4o", // Or "gpt-4o-mini" to save money
  temperature: 0, // Deterministic = consistency
});

// 3. Bind the Schema to the Model
// We tell the model: "Your output MUST match this schema."
const structuredModel = model.withStructuredOutput(UserStorySchema);

// 4. Test Function (The "One-Shot")
async function generateStory(rawTicket) {
  console.log("🧠 Analyzing ticket...");
  
  const systemPrompt = `
    You are an expert Technical Product Manager.
    Transform the following support ticket into a developer-ready User Story.
    Follow the INVEST criteria.
    
    Raw Ticket: "${rawTicket}"
  `;

  try {
    const result = await structuredModel.invoke(systemPrompt);
    console.log("\n✅ Generated Story Object:");
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Error generating story:", error);
  }
}

// --- RUN THE TEST ---
// We hardcode a ticket just for today to prove the Brain works.
const sampleTicket = "The login button on the mobile app is greyed out even when I type my password. I'm on iOS 16.";
generateStory(sampleTicket);