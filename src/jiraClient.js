import fs from "fs";

export async function publishToJira(stories) {
  const logFile = "jira_sync_log.json";
  console.log(`\n🚀 Connecting to Jira API (Mock)...`);
  
  // Transform our internal Story format to Jira's format
  const uploadData = stories.map(s => ({
    project_key: "PROD",
    issue_type: "Story",
    summary: s.title,
    // Jira uses a specific markup description
    description: `*As a* ${s.actor}, *I want* ${s.goal}, *so that* ${s.benefit}.\n\n*Acceptance Criteria:*\n${s.acceptance_criteria.map(ac => `- ${ac}`).join("\n")}`,
    priority: s.priority,
    // Add custom labels for tracking
    labels: ["ai-generated", ...s.related_tickets.map(id => `ticket-${id}`)]
  }));

  // Simulate network latency
  await new Promise(r => setTimeout(r, 1500));
  
  // "Push" the data (Write to file)
  fs.writeFileSync(logFile, JSON.stringify(uploadData, null, 2));
  
  console.log(`✅ Successfully created ${stories.length} issues in Jira.`);
  console.log(`📄 Sync log saved to: ${logFile}`);
}