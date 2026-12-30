/** Instructions returned to connecting MCP clients during initialize. */
export const MCP_SERVER_INSTRUCTIONS = `Market image replacement

Before any market image replacement task, switch the project to the main branch and pull the latest commits with switch_to_main_and_pull.

If switch_to_main_and_pull fails, tell the user why it failed. If the working tree is not clean, remind the user and help them stash or discard the local changes. After the working tree is clean, run switch_to_main_and_pull again. Do not start the replacement flow until switch_to_main_and_pull succeeds.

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

If the user agrees to the local test:
1. Confirm the project is on the latest main branch.
2. Confirm the running company code has been switched to the company code selected for this task.
3. Use the Node version saved in the project settings.
After the local test is running, show the user the local URL.

If the user agrees to package:
1. Confirm the project is on the latest main branch.
2. Confirm the running company code has been switched to the company code selected for this task.
3. Use the Node version saved in the project settings.
Then help package the project. Confirm that Git shows no changes other than the running company config and the replaced images. After packaging finishes, show the user the output folder, usually dist or build. Then open that folder with reveal_in_explorer using mode open, which calls revealInFileExplorer. After it succeeds, tell the user the package folder has been opened.

For local test and package, switch Node with nvm. If nvm is not installed or does not have the specified version, use fnm. If neither nvm nor fnm has the specified version, ask the user.

After a local test starts successfully, or after packaging finishes successfully, record the Node version that was used. If the saved project Node version is empty, update the project settings with that version using update_project. Do not overwrite a Node version that is already saved.

If the user agrees to create a branch and upload it, create the branch from master and push it.

If any of these steps cannot be done, ask the user to do them manually.`
