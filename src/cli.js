import { Command } from "commander";
import fs from "fs";
import ora from "ora"; 
import { runBatch } from "./batchProcessor.js"; 
import { publishToJira } from "./jiraClient.js"; // Import the client

const program = new Command();

program
  .name("story-gen")
  .description("AI Product Owner: Converts raw tickets into User Stories")
  .version("2.0.0")
  .requiredOption("-i, --input <path>", "Path to input CSV file")
  .option("-o, --output <path>", "Path to output Markdown file", "backlog.md")
  .option("-c, --context <path>", "Path to Product Context Markdown file")
  .option("-p, --publish", "Publish stories to Jira (Mock)") // New Flag
  .action(async (options) => {
    const spinner = ora("Initializing AI Product Owner...").start();
    
    try {
      if (!fs.existsSync(options.input)) {
        spinner.fail(`Input file not found: ${options.input}`);
        process.exit(1);
      }

      spinner.text = `Reading & Processing tickets from ${options.input}...`;
      
      const stories = await runBatch(options.input, options.context, (progress) => {
        spinner.text = progress;
      });

      spinner.succeed(`Generated ${stories.length} User Stories!`);
      
      // Markdown Output
      spinner.text = "Writing to Markdown...";
      const markdownContent = formatMarkdown(stories);
      fs.writeFileSync(options.output, markdownContent);
      
      // Jira Publish (Level Up Logic)
      if (options.publish) {
        spinner.text = "Syncing with Jira...";
        await publishToJira(stories);
      }
      
      spinner.succeed(`Done! Output saved to ${options.output}`);

    } catch (error) {
      spinner.fail(`Critical Error: ${error.message}`);
    }
  });

function formatMarkdown(stories) {
  let md = "# 📋 AI-Generated Backlog\n\n";
  
  stories.forEach((story) => {
    // Handle clustering ID display if present, or fallback to single ID
    const ids = story.related_tickets ? story.related_tickets.join(", ") : story.ticket_id;
    
    md += `## ${story.title} (Ticket IDs: ${ids})\n`;
    md += `**Priority:** ${story.priority} | **Actor:** ${story.actor}\n\n`;
    md += `> As a **${story.actor}**, I want to **${story.goal}**, so that **${story.benefit}**.\n\n`;
    md += `### ✅ Acceptance Criteria\n`;
    story.acceptance_criteria.forEach((ac) => {
      md += `- [ ] ${ac}\n`;
    });
    md += `\n---\n\n`;
  });
  
  return md;
}

program.parse(process.argv);