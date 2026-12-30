# 盤口工具

[English](README.md) · [中文](README.zh-TW.md)

## 用途

盤口工具是桌面程式，用來替換公司 web 專案裡的圖片。它把新圖對上盤口裡現有的圖，必要時修正檔名、格式或大小，再複製進去。同一個程式也提供本機 MCP server，讓外部 agent 做這些事。Commit，以及啟動或打包那個專案，仍在你的編輯器裡做。

## 功能

### 新增專案

打開設定，按新增，選 web 專案資料夾。程式會記住這個專案，並尋找 `companyList` 與專案設定檔（`multipage.project*` 或 `index*`）。有藍色標記代表已找到 `companyList`。只有這種專案能在換圖頁被選到。

專案儲存後，展開它可以設定 Node 版本。欄位可填例如 `16` 或 `18.20.8`。離開該欄位時會儲存。MCP client 做本地測試或打包時，會使用這個已儲存的版本。

同一頁的透明度可調整視窗透出桌面的程度。Terminal 可選 `bash` 或 `wsl`。從 WSL 路徑打開的專案會使用該發行版的 Git。

這次撰寫說明時打開了 1.4.0 的設定頁。當時沒有已儲存的專案，因此 Node 版本欄位沒有出現在畫面上。

![尚未儲存專案的設定頁，含透明度與終端機類型](./docs/assets/settings.png)

### 選擇盤口

打開盤口更換圖片，先選專案，再選盤口。頁面會列出 favicon、靜態圖片目錄和盤口 config。Config 預覽不能在這裡改。開啟並編輯會打開該檔，讓你在編輯器裡修改。

選擇盤口需要真實的公司專案。這次撰寫說明時沒有提供，因此沒有跑這項選擇。截圖是尚未選專案的頁面。在已儲存且含 `companyList` 的專案出現之前，選擇專案與選擇盤口都不能用。

![尚未選擇專案的盤口更換圖片](./docs/assets/change-img.png)

### 匯入、比對並替換圖片

按選取圖片，選新的檔案。每個檔會依名稱對上既有圖片。檢查項目是檔名、副檔名、長寬比，以及新檔大小是否在舊檔的 50% 以內。某一項失敗時，修正會重新命名、轉檔或壓縮。長寬比沒有自動修正。

全部匯入的圖都匹配後，替換圖片才會亮起。替換只複製檔案，不會 commit，也不會啟動或打包 web 專案。

匯入、比對與替換需要真實的盤口資料夾。這次撰寫說明時沒有跑這些步驟，因此沒有已匹配圖片或完成替換的截圖。

### 切換專案使用的盤口

測試卡片顯示專案設定檔，以及目前啟用的盤口。切換會改寫該設定，讓選中的盤口變成正在使用的那個。之後請用終端機或編輯器啟動、打包專案。這個程式不會代勞。

切換只在設定檔裡恰好有一個啟用中的宣告、以及該盤口恰好有一個被註解的宣告時可用。檔案必須用 `module.exports` 或 `export default` 匯出變數。

尚未選盤口時，切換是關閉的。下面的截圖是這個空狀態。切換真實的盤口設定需要公司專案，這次沒有提供。

![尚未選擇專案的測試與 Git Diff](./docs/assets/git-diff.png)

### 查看 Git diff

Git Diff 顯示專案根目錄、目前分支，以及 modified、staged、added、deleted、renamed、conflicted 的數量。打開變更的圖片可對照 Git 裡的舊檔，用來確認尺寸。這裡只供預覽，不會 commit。

切換到主分支並 pull latest 會把已選專案切到 `main` 或 `master`，並拉取最新 commit。工作區必須是乾淨的。若不乾淨，這次切換會停下，並請你先 commit 或捨棄本機變更。尚未選專案時，這個按鈕是關閉的。

截圖是尚未選專案的 Git Diff，因此按鈕是關閉的。真實的切換，以及換圖之後的 diff，都需要先選專案。這次沒有選到專案。

### 使用終端機

側欄底部的 terminal 會在程式裡打開 shell，類型沿用設定裡的選擇。在 Windows 上，`wsl` 會啟動 `wsl.exe`。換圖或切換盤口之後，用這個 shell 自己啟動 web 專案。

![程式內的終端機提示](./docs/assets/terminal.png)

### 使用本機 MCP

打開側欄的本機 MCP。這一頁是 `/mcp`。Server 預設關閉。打開開啟 MCP server。徽章會從未啟動變成監聽中。關掉開關就會停止監聽。

預設 URL 是 `http://127.0.0.1:17321/mcp`。改 Port 後按 Enter，或離開該欄位。URL 會跟著更新，server 改在新的 port 監聽。

頁面會顯示 token，以及給 Cursor 的 `mcp.json` 片段。複製到 client。token 不要外流。下面的截圖已隱藏 token。每個請求都要帶 `Authorization: Bearer <token>`。沒有這個標頭的請求會被拒絕。

![本機 MCP，server 關閉](./docs/assets/mcp-disabled.png)

![本機 MCP 正在預設 URL 監聽](./docs/assets/mcp-enabled.png)

外部 agent 用 Streamable HTTP 連上該 URL，並帶上 bearer token。Initialize 時，server 會送出盤口換圖說明。任何替換開始前，agent 會被要求先把專案切到主分支並拉取最新 commit。若因為工作區不乾淨而失敗，agent 會告訴你，並協助 stash 或捨棄變更，然後再試一次。這次更新成功之前，不會開始替換。

接著 agent 會收集專案名稱、盤口代碼，以及要替換的圖片資料夾；顯示每一項匹配檢查；能修的失敗項目就修正；全部檢查通過後才替換。替換之後，依序詢問是否做本地測試、打包，以及建立分支並上傳，而且只在你同意後才執行該步驟。

本地測試或打包會使用專案設定裡已儲存的 Node 版本。Agent 會用 `nvm` 切換 Node；若 `nvm` 沒有該版本，則改用 `fnm`。本地測試或打包成功後，只有在專案尚未儲存 Node 版本時，才會把這次使用的版本記下來。打包完成後，會打開輸出資料夾。

這些 tools 涵蓋已儲存專案、盤口資料夾、圖片比對與替換、Git 狀態、切換到主分支並拉取，以及打開檔案或資料夾。它們接收明確路徑。檔案對話框留在視窗裡。tool 改了專案、盤口設定、圖片檔或 Git 之後，視窗會重新整理。用這些 tools 替換圖片仍需要真實的公司專案。

要貼上的片段如下，token 從頁面複製：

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

## 啟動方式

從[最新的 Release](https://github.com/ZiJson/changeImgGUI/releases/latest) 下載 Windows 安裝檔。目前的檔案是 [changeimggui-1.4.0-setup.exe](https://github.com/ZiJson/changeImgGUI/releases/download/v1.4.0/changeimggui-1.4.0-setup.exe)。

執行 `setup.exe`。安裝程式會在桌面建立名為盤口工具的捷徑。從捷徑開啟，不要從終端機啟動。

截圖那次沒有執行這個安裝檔。畫面來自同一個 1.4.0 程式，從原始碼啟動。

若要改這個程式本身：`pnpm install`，然後 `pnpm dev`。`pnpm release:win` 會發布新的 `setup.exe`，需要 `GH_TOKEN` 或 `GITHUB_TOKEN`。1.4.0 是用這個發布指令發出的。

## 架構

視窗是操作畫面。動作會交給 Electron 程序，由它更新專案檔並讀取 Git。MCP client 透過本機 HTTP 使用同一個程序。這段工作的錯誤會列在 Error Logs。

```mermaid
flowchart LR
  User --> Window["盤口工具"]
  Agent["MCP client"] --> Main["Electron 程序"]
  Window --> Main
  Main --> Files["盤口圖片與設定檔"]
  Main --> Git["Git 或 WSL Git"]
  Main -->|錯誤| Window
```

## 專案結構

```text
src/main/        負責改檔、讀取 Git，並提供本機 MCP server 的 Electron 程序
src/preload/     視窗用來呼叫該程序的橋
src/renderer/    React 介面，包含盤口更換圖片、本機 MCP 與設定
src/shared/      介面與 Electron 程序共用的型別
docs/assets/     上面使用的截圖
```
