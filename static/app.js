const sourceText = document.querySelector("#sourceText");
const sourceLanguage = document.querySelector("#sourceLanguage");
const targetLanguage = document.querySelector("#targetLanguage");
const translateButton = document.querySelector("#translateButton");
const speakButton = document.querySelector("#speakButton");
const swapButton = document.querySelector("#swapButton");
const resultText = document.querySelector("#resultText");
const charCount = document.querySelector("#charCount");
const toolButtons = document.querySelectorAll(".tool-grid button");

function updateCount() {
  charCount.textContent = `${sourceText.value.length}/200`;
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

    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "翻譯失敗");
    }

    resultText.textContent = data.translation;
  } catch (error) {
    resultText.textContent = `錯誤：${error.message}`;
  } finally {
    translateButton.disabled = false;
    speakButton.disabled = false;
  }
}

function swapLanguages() {
  const from = sourceLanguage.value;
  sourceLanguage.value = targetLanguage.value;
  targetLanguage.value = from;
}

sourceText.addEventListener("input", updateCount);
translateButton.addEventListener("click", translateText);
speakButton.addEventListener("click", translateText);
swapButton.addEventListener("click", swapLanguages);

toolButtons.forEach((button) => {
  button.addEventListener("click", () => {
    resultText.textContent = button.dataset.message;
  });
});

updateCount();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/static/sw.js").catch(() => {});
  });
}
