/** Instructions returned to connecting MCP clients during initialize. */
export const MCP_SERVER_INSTRUCTIONS = `Market image replacement

Flow:
1. Collect the required information
2. Check image matches
3. Fix failed matches
4. Replace the images

Required information:
- Project name
- Company code
- Folder path of the images to replace

If any of these is missing, ask the user. When possible, also offer choices from the saved projects, the company codes in that project, and the folders you can identify.

Check every match item and show the result to the user. Before replacing any image, every match check must pass. If any check fails, list the failed checks for the user. Do not replace images while any check is failing.

When a match check fails, fix the images where a fix is available. After each fix, run the match check again and show the new result to the user. Repeat until every match check passes, or until a failed check cannot be fixed. If a check cannot be fixed, stop and ask the user to handle it.

After the images are replaced, ask the user in this order whether to run each step:
1. Local test
2. Package
3. Create a branch and upload it

Only run a step after the user agrees.

The local test must be on the master branch, and the running company code must be switched to the company code selected for this task.

If the user agrees to package, help package the project. Confirm that the running company code has been switched, and that Git shows no changes other than the running company config and the replaced images.

If the user agrees to create a branch and upload it, create the branch from master and push it.

If any of these steps cannot be done, ask the user to do them manually.`
