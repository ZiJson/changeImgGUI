# 盤口工具

[English](README.md) · [中文](README.zh-TW.md)

## Purpose

盤口工具 is a desktop app for swapping images in a company web project. It matches new files to the images already in a company folder, fixes the name, format, or size when needed, and copies them into place. A local MCP server on the same app lets an external agent run that work. Commit, and running or building that project, stay in your editor.

## Features

### Add a project

Open 設定 and click 新增. Choose the web project folder. The app keeps the project and looks for `companyList` and a project config file (`multipage.project*` or `index*`). A blue mark means `companyList` was found. Only those projects can be selected on the image page.

After a project is saved, expand it to set Node 版本. The field accepts a version such as `16` or `18.20.8`. The value is saved when you leave the field. An MCP client uses that saved version for a local test or a package step.

On the same page, 透明度 changes how much of the desktop shows through the window. Terminal chooses `bash` or `wsl`. A project opened from a WSL path uses that distro's Git.

This documentation pass opened 設定 on version 1.4.0. No project was saved, so the Node 版本 field was not on screen.

![Settings with no saved project, the opacity slider, and the terminal type](./docs/assets/settings.png)

### Choose a company folder

Open 盤口更換圖片, select the project, then select a company folder. The page lists the favicon, the static image directory, and the company config. The config preview is read-only. 開啟並編輯 opens that file for you to change in an editor.

Choosing a company folder needs a real company project. None was supplied for this documentation pass, so that selection was not run. The screenshot shows the page before a project is selected. 選擇專案 and 選擇盤口 stay unavailable until a saved project with `companyList` exists.

![盤口更換圖片 before a project is selected](./docs/assets/change-img.png)

### Import, check, and replace images

Click 選取圖片 and choose the new files. Each file is matched to an existing image by name. The checks are filename, extension, aspect ratio, and whether the new file is within 50% of the old file's size. 修正 renames, converts, or compresses when that check failed. Aspect ratio has no automatic fix.

替換圖片 stays off until every imported file has a match. Replace only copies the files. It does not commit, and it does not start or build the web project.

Those import, check, and replace steps need a real company folder. They were not run for this documentation pass, so there is no screenshot of a matched image or a completed replace.

### Switch the company the project runs

The 測試 card shows the project config and the company that is active now. 切換 updates that config so the selected company is the one in use. Afterward, start or build the project from the terminal or your editor. This app does not do that for you.

Switching only works when that config has exactly one active declaration and exactly one commented declaration for the company, and the file exports a variable with `module.exports` or `export default`.

Without a selected company, 切換 stays off. The screenshot below shows that empty state. Switching a real company config needs a company project, which was not supplied here.

![測試 and Git Diff with no project selected](./docs/assets/git-diff.png)

### Review the Git diff

Git Diff shows the repo root, the current branch, and how many files are modified, staged, added, deleted, renamed, or in conflict. Open a changed image to compare the new file with the copy from Git. The card is a preview of size and dimensions. It does not commit.

切換到主分支並 pull latest switches the selected project to `main` or `master` and pulls the latest commits. The working tree must be clean. If it is not clean, the switch stops and asks you to commit or discard the local changes. The button stays off until a project is selected.

The screenshot shows Git Diff with no project selected, so the button is off. A real switch and a diff after an image replace need a project, which was not selected here.

### Use the terminal

The terminal button at the bottom of the sidebar opens a shell in the app. It uses the type selected in 設定. On Windows, `wsl` starts `wsl.exe`. The shell is for running the web project yourself after a switch or a replace.

![The in-app terminal prompt](./docs/assets/terminal.png)

### Use the local MCP server

Open 本機 MCP in the sidebar. That page is `/mcp`. The server starts off. Turn on 開啟 MCP server. The badge changes from 未啟動 to 監聽中. Turn the switch off to stop listening.

The default URL is `http://127.0.0.1:17321/mcp`. Change Port and confirm with Enter or by leaving the field. The URL updates, and the server listens on the new port.

The page shows the token and a Cursor `mcp.json` snippet. Copy those into the client. Keep the token private. The screenshots below hide the token. Send `Authorization: Bearer <token>` on each request. A request without that header is rejected.

![本機 MCP with the server off](./docs/assets/mcp-disabled.png)

![本機 MCP listening on the default URL](./docs/assets/mcp-enabled.png)

An external agent connects to that URL with Streamable HTTP and the bearer token. During initialize, the server sends market image replacement instructions. Before any replacement, the agent is told to switch the project to the main branch and pull the latest commits. If that fails because the working tree is not clean, the agent tells you and helps you stash or discard the changes, then tries again. Replacement does not start until that update succeeds.

The agent then collects the project name, company code, and folder of images to replace; shows every match check; fixes failed checks when a fix exists; and replaces only after every check passes. After replace, it asks in order whether to run a local test, package, and create a branch and upload it, and it runs a step only after you agree.

A local test or a package step uses the Node version saved in the project settings. The agent switches Node with `nvm`, or with `fnm` if `nvm` is missing that version. After a successful local test or package, it records the Node version only when the saved project Node version is empty. After packaging, it opens the output folder.

The tools cover saved projects, company folders, image match and replace, Git status, switching to the main branch and pulling, and opening a file or folder. They take explicit paths. File dialogs stay in the window. After a tool changes projects, company config, image files, or Git, the window refreshes. Replacing images through those tools still needs a real company project.

The snippet to paste looks like this, with the token copied from the page:

```json
{
  "mcpServers": {
    "changeImgGUI": {
      "url": "http://127.0.0.1:17321/mcp",
      "headers": {
        "Authorization": "Bearer <token>"
      }
    }
  }
}
```

## Getting started

Download the Windows installer from the [latest release](https://github.com/ZiJson/changeImgGUI/releases/latest). The current file is [changeimggui-1.4.0-setup.exe](https://github.com/ZiJson/changeImgGUI/releases/download/v1.4.0/changeimggui-1.4.0-setup.exe).

Run `setup.exe`. The installer adds a desktop shortcut named 盤口工具. Open the app from that shortcut. You do not start it from a terminal.

This installer was not run in the session that captured the screenshots above. Those screenshots are from the same app, version 1.4.0, started from source.

To change this app itself: `pnpm install`, then `pnpm dev`. `pnpm release:win` publishes a new `setup.exe` and needs `GH_TOKEN` or `GITHUB_TOKEN`. Version 1.4.0 was published with that release command.

## Architecture

The window is the React UI. Actions go to the Electron process, which updates the project files and reads Git. An MCP client uses the same process over local HTTP. Errors from that work are listed in Error Logs.

```mermaid
flowchart LR
  User --> Window["盤口工具"]
  Agent["MCP client"] --> Main["Electron process"]
  Window --> Main
  Main --> Files["Company images and config"]
  Main --> Git["Git or WSL Git"]
  Main -->|errors| Window
```

## Repository structure

```text
src/main/        Electron process that edits files, reads Git, and hosts the local MCP server
src/preload/     Bridge the window uses
src/renderer/    React UI, including 盤口更換圖片, 本機 MCP, and 設定
src/shared/      Types shared by the UI and the Electron process
docs/assets/     Screenshots used above
```
