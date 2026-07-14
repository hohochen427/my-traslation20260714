const sourceText = document.querySelector("#sourceText");
const sourceLanguage = document.querySelector("#sourceLanguage");
const targetLanguage = document.querySelector("#targetLanguage");
const translateButton = document.querySelector("#translateButton");
const speakButton = document.querySelector("#speakButton");
const faceSpeakButton = document.querySelector("#faceSpeakButton");
const swapButton = document.querySelector("#swapButton");
const resultText = document.querySelector("#resultText");
const faceResultText = document.querySelector("#faceResultText");
const charCount = document.querySelector("#charCount");
const toolButtons = document.querySelectorAll(".tool-grid button");
const actionButtons = document.querySelectorAll("[data-action]");
const modeButton = document.querySelector("#modeButton");
const facePanel = document.querySelector("#facePanel");
const faceTargetLabel = document.querySelector("#faceTargetLabel");
const faceSourceLabel = document.querySelector("#faceSourceLabel");
const cameraInput = document.querySelector("#cameraInput");
const fileInput = document.querySelector("#fileInput");

let faceMode = false;

function updateCount() {
  charCount.textContent = `${sourceText.value.length}/200`;
}

function selectedLabel(select) {
  return select.options[select.selectedIndex]?.textContent || select.value;
}

function syncFaceLabels() {
  faceSourceLabel.textContent = selectedLabel(sourceLanguage);
  faceTargetLabel.textContent = selectedLabel(targetLanguage);
}

async function translateText() {
  const text = sourceText.value.trim();
  if (!text) {
    resultText.textContent = "請先輸入要翻譯的文字。";
    sourceText.focus();
    return;
  }

  translateButton.disabled = true;
  speakButton.disabled = true;
  resultText.textContent = "翻譯中...";

  try {
    const response = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        source_language: sourceLanguage.value,
        target_language: targetLanguage.value,
      }),
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error("伺服器回傳了網頁錯誤頁，請等待 Render 完成部署後重新整理。");
    }

    if (!response.ok || !data.ok) {
      throw new Error(data.error || "翻譯失敗");
    }

    resultText.textContent = data.translation;
    faceResultText.textContent = data.translation;
  } catch (error) {
    resultText.textContent = `錯誤：${error.message}`;
    faceResultText.textContent = `錯誤：${error.message}`;
  } finally {
    translateButton.disabled = false;
    speakButton.disabled = false;
    faceSpeakButton.disabled = false;
  }
}

function swapLanguages() {
  const from = sourceLanguage.value;
  sourceLanguage.value = targetLanguage.value;
  targetLanguage.value = from;
  syncFaceLabels();
}

function toggleFaceMode() {
  faceMode = !faceMode;
  modeButton.textContent = faceMode ? "👥 面對面" : "👤 單人";
  facePanel.classList.toggle("active", faceMode);
  resultText.textContent = faceMode
    ? "面對面模式已開啟：請把手機平放桌上，翻譯結果會倒轉給對面的人看。"
    : "單人模式已開啟。";
  syncFaceLabels();
}

function handlePickedFile(file, source) {
  if (!file) return;

  const label = source === "camera" ? "照片" : "檔案";
  resultText.textContent = `已選擇${label}：${file.name || "相機照片"}。`;
  faceResultText.textContent = `已選擇${label}，可改用文字輸入進行翻譯。`;

  if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
    const reader = new FileReader();
    reader.onload = () => {
      sourceText.value = String(reader.result || "").slice(0, 200);
      updateCount();
      resultText.textContent = "已讀入文字檔前 200 字，可按翻譯。";
    };
    reader.readAsText(file);
    return;
  }

  if (file.type.startsWith("image/")) {
    resultText.textContent += " 目前這版會先完成選圖，尚未內建圖片 OCR；若要翻譯照片文字，請先手動輸入文字。";
  }
}

function showAssistant() {
  resultText.textContent = [
    "助手可以協助你：",
    "1. 提醒目前怎麼使用翻譯。",
    "2. 說明拍照與上傳檔案限制。",
    "3. 協助切換單人 / 面對面模式。",
    "目前可用：輸入文字後按翻譯；點單人可切換成面對面。"
  ].join("\n");
}

sourceText.addEventListener("input", updateCount);
sourceLanguage.addEventListener("change", syncFaceLabels);
targetLanguage.addEventListener("change", syncFaceLabels);
translateButton.addEventListener("click", translateText);
speakButton.addEventListener("click", translateText);
faceSpeakButton.addEventListener("click", translateText);
swapButton.addEventListener("click", swapLanguages);
modeButton.addEventListener("click", toggleFaceMode);
cameraInput.addEventListener("change", () => handlePickedFile(cameraInput.files[0], "camera"));
fileInput.addEventListener("change", () => handlePickedFile(fileInput.files[0], "upload"));

toolButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.tool === "camera") {
      cameraInput.click();
      return;
    }
    if (button.dataset.tool === "upload") {
      fileInput.click();
      return;
    }
    if (button.dataset.tool === "assistant") {
      showAssistant();
      return;
    }
    resultText.textContent = button.dataset.message;
  });
});

actionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "settings") {
      resultText.textContent = "設定：目前使用 OpenAI API，目標語言可在上方選單切換。若翻譯失敗，請到 Render 檢查 OPENAI_API_KEY。";
      return;
    }
    if (action === "history") {
      resultText.textContent = "歷史紀錄功能尚未開啟。";
      return;
    }
    toggleFaceMode();
  });
});

updateCount();
syncFaceLabels();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/static/sw.js").catch(() => {});
  });
}
