/** Instructions returned to connecting MCP clients during initialize. */
export const MCP_SERVER_INSTRUCTIONS = `Market image replacement

Required information:
- Project name
- Company code
- Folder path of the images to replace

If any of these is missing, ask the user. When possible, also offer choices from the saved projects, the company codes in that project, and the folders you can identify.

Before replacing any image, every match check must pass. If any check fails, stop and list the failed checks for the user. Do not replace images while any check is failing.

After the images are replaced, help the user run a runtime test. The runtime test must be on the master branch, and the running company code must be switched to the company code selected for this task.

After the runtime test is complete, help the user package the project. Confirm that the running company code has been switched, and that Git shows no changes other than the running company config and the replaced images.

Also help the user create a branch from master and push it.

If any of these steps cannot be done, ask the user to do them manually.`
