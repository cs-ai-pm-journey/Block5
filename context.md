Product Context: "TaskFlow" (B2B SaaS)

Product Vision

TaskFlow is a project management tool designed specifically for Marketing Agencies.
We focus on visual collaboration, asset management, and client approval workflows.

Target Audience

Creative Directors: Need fast approval cycles.

Account Managers: Need exportable reports for clients.

Freelancers: Need simple task lists without complex admin features.

Technical Constraints

Mobile App is iOS only (for now).

Reports must be exportable to PDF (client requirement).

All file uploads must scan for viruses (security policy).


### **Next Steps**

Now that you have all the pieces:

1.  **`src/batchProcessor.js`**: (Updated with Clustering & Context logic)
2.  **`src/jiraClient.js`**: (Created for Mock Integration)
3.  **`src/cli.js`**: (Updated to handle flags)
4.  **`context.md`**: (Created above)

**Run the Triple Threat Command:**

```bash
npm run generate -- --publish --context context.md