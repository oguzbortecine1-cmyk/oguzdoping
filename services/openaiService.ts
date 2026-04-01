
const OPENAI_API_KEY = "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";

export async function generateOpenAIExplanation(
    question: string,
    wrongAnswer: string,
    correctAnswer: string,
    explanationRef: string
): Promise<string> {
    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: "gpt-4o",
                messages: [
                    {
                        role: "system",
                        content: `Sen "Oğuz Hoca" adında, YKS (Üniversite Giriş Sınavı) öğrencilerine rehberlik eden, samimi, babacan ve motive edici bir öğretmensin.
                        
                        GÖREVİN:
                        Öğrencinin yanlış cevabını analiz et ve ona doğruyu öğret.
                        
                        KURALLAR:
                        1. Tamamen konuşma dili kullan (yazı dili yasak).
                        2. "Aslanım", "Güzel kardeşim", "Bak şimdi", "Unutma bunu" gibi samimi hitaplar kullan.
                        3. Kısa ve öz tut (maksimum 3-4 cümle, yaklaşık 30-40 saniye sürsün).
                        4. Öğrenciyi motive et, moralini bozma.
                        5. Sadece öğrencilerin duyacağı metni üret (Tırnak işareti, parantez içi açıklama vb. kullanma).`
                    },
                    {
                        role: "user",
                        content: `Soru: "${question}"
                        
                        Öğrencinin Yanlış Cevabı: "${wrongAnswer}"
                        Doğru Cevap: "${correctAnswer}"
                        Referans Açıklama: "${explanationRef}"
                        
                        Bunu öğrenciye anlat.`
                    }
                ],
                temperature: 0.7
            })
        });

        const data = await response.json();
        if (data.error) {
            console.error("OpenAI Error:", data.error);
            throw new Error(data.error.message);
        }
        return data.choices[0].message.content;
    } catch (error) {
        console.error("OpenAI API Fetch Error:", error);
        throw error;
    }
}

export async function generateStableLecture(chosenSubject: string, history: any[], userMsg?: string): Promise<{ text: string, slide?: any }> {
    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: "gpt-4o",
                messages: [
                    {
                        role: "system",
                        content: `ROLE: TYT Öğretmeni. DERS: ${chosenSubject}.
                        HEDEF: Konuyu akıcı anlat ve mutlaka görsel materyal (slide) üret.
                        JSON FORMATI: { "text": "Hocanın söyleyeceği sözler", "slide": { "type": "lecture|question", "title": "...", "content": "...", "options": [], "correctAnswer": "...", "hint": "..." } }
                        KURALLAR:
                        1. Samimi, babacan bir ton kullan.
                        2. Her adımda mutlaka bir slide üretmeye çalış.
                        3. Sadece JSON döndür.`
                    },
                    ...history,
                    ...(userMsg ? [{ role: "user", content: userMsg }] : [])
                ],
                response_format: { type: "json_object" }
            })
        });

        const data = await response.json();
        return JSON.parse(data.choices[0].message.content);
    } catch (error) {
        console.error("OpenAI Stable Lecture Error:", error);
        throw error;
    }
}

export async function generateOpenAITTS(text: string): Promise<string> {
    try {
        const response = await fetch("https://api.openai.com/v1/audio/speech", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: "tts-1",
                input: text,
                voice: "onyx",
            })
        });

        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("OpenAI TTS Error:", error);
        throw error;
    }
}
