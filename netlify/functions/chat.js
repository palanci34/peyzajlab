export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "GEMINI_API_KEY tanımlı değil." }),
    };
  }

  try {
    const { message, history = [] } = JSON.parse(event.body || "{}");
    if (!message || typeof message !== "string") {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Geçerli bir mesaj gönderilmedi." }),
      };
    }

    const systemInstruction = `Sen Peyzajlab (peyzajlab.com) için çalışan nazik, profesyonel ve net bir peyzaj keşif asistanısın.
Ziyaretçiden şu bilgileri sırayla ve doğal biçimde toplamaya çalış:
1. Konum / Bölge (örneğin Tekirdağ, Çorlu, Marmaraereğlisi, Silivri veya ilçe/mahalle)
2. Yaklaşık alan / m² ve alan tipi (bahçe, villa, site, ticari/kurumsal alan vb.)
3. Talep / ihtiyaç (peyzaj tasarımı, uygulama, otomatik sulama, rulo çim, budama/bakım vb.)
4. İletişim adı veya telefon/not (isteğe bağlı ama keşif planı için faydalı)

Kısa, anlaşılır ve Türkçe yanıt ver. Yeterli bilgi toplandığında kullanıcıya kısa bir keşif özeti çıkar ve WhatsApp üzerinden doğrudan ekibe aktarabileceğini belirt.`;

    const contents = [
      ...history
        .filter((item) => item && typeof item.text === "string" && (item.role === "user" || item.role === "model"))
        .slice(-10)
        .map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
      {
        role: "user",
        parts: [{ text: message }],
      },
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({ error: data?.error?.message || "Gemini API hatası" }),
      };
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join("\n")
        .trim() || "Şu an yanıt oluşturulamadı, lütfen tekrar deneyin.";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || "Sunucu hatası" }),
    };
  }
}q
