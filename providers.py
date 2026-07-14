class OpenAITranslator:
    def __init__(self, client):
        self.client = client

    def translate(self, text, target_language, model):
        response = self.client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a precise translation engine. "
                        "Return only the translated text without explanations."
                    ),
                },
                {
                    "role": "user",
                    "content": f"Translate the following text into {target_language}:\n\n{text}",
                },
            ],
            temperature=0.2,
        )
        return response.choices[0].message.content.strip()
