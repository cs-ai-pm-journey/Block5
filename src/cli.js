import { Command } from "commander";
import fs from "fs";
import ora from "ora"; // The spinner
import { runBatch } from "./batchProcessor.js"; // We will export this function next

const program = new Command();

program
  .name("story-gen")
  .description("AI Product Owner: Converts raw tickets into User Stories")
  .version("1.0.0")
  .requiredOption("-i, --input <path>", "Path to input CSV file")
  .option("-o, --output <path>", "Path to output Markdown file", "stories.md")
  .action(async (options) => {
    const spinner = ora("Initializing AI Product Owner...").start();
    
    try {
      if (!fs.existsSync(options.input)) {
        spinner.fail(`Input file not found: ${options.input}`);
        process.exit(1);
      }

      spinner.text = `Reading tickets from ${options.input}...`;
      
      // We need to modify batchProcessor.js slightly to return the data instead of just logging it.
      // Assuming runBatch returns an array of stories.
      const stories = await runBatch(options.input, (progress) => {
        spinner.text = `Processing: ${progress}`;
      });

      spinner.succeed(`Successfully generated ${stories.length} User Stories!`);
      
      // Format as Markdown
      spinner.text = "Writing to Markdown...";
      const markdownContent = formatMarkdown(stories);
      fs.writeFileSync(options.output, markdownContent);
      
      spinner.succeed(`Done! Saved to ${options.output}`);

    } catch (error) {
      spinner.fail(`Critical Error: ${error.message}`);
    }
  });

// Helper: Convert JSON to Markdown
function formatMarkdown(stories) {
  let md = "# 📋 AI-Generated User Stories\n\n";
  
  stories.forEach((story) => {
    md += `## ${story.ticket_id}: ${story.title}\n`;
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