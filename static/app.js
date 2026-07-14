const sourceText = document.querySelector("#sourceText");
const targetLanguage = document.querySelector("#targetLanguage");
const translateButton = document.querySelector("#translateButton");
const resultText = document.querySelector("#resultText");

async function translateText() {
  const text = sourceText.value.trim();
  if (!text) {
    resultText.textContent = "請先輸入要翻譯的文字。";
    return;
  }

  translateButton.disabled = true;
  resultText.textContent = "翻譯中...";

  try {
    const response = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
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
  }
}

translateButton.addEventListener("click", translateText);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/static/sw.js").catch(() => {});
  });
}
