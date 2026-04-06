import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function withRetry<T>(operation: () => Promise<T>, maxRetries = 4, initialDelayMs = 2000): Promise<T> {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await operation();
    } catch (error: any) {
      attempt++;
      console.warn(`API call failed (attempt ${attempt}/${maxRetries}):`, error);
      
      const errorMessage = error?.message || JSON.stringify(error);
      
      // If it's a hard quota error, don't retry, fail immediately
      if (errorMessage.toLowerCase().includes('quota')) {
        throw new Error("QUOTA_EXCEEDED");
      }

      const isRateLimit = error?.status === 429 || 
                          error?.status === 'RESOURCE_EXHAUSTED' || 
                          errorMessage.includes('429') || 
                          errorMessage.includes('RESOURCE_EXHAUSTED');
      
      if (attempt >= maxRetries || !isRateLimit) {
        throw error;
      }
      
      // Exponential backoff: 2s, 4s, 8s
      const delay = initialDelayMs * Math.pow(2, attempt - 1);
      console.log(`Rate limit hit. Waiting ${delay}ms before retrying...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error("Max retries reached");
}

export interface EvaluationResult {
  score: number;
  summary: string;
  competitorAnalysis: string;
  snsDemand: string;
  monetizationStrategy: string;
}

export interface ArticleSection {
  heading: string;
  contentInstruction: string;
  isPaid: boolean;
  imagePrompt: string | null;
}

export interface ArticlePlan {
  title: string;
  thumbnailPrompt: string;
  sections: ArticleSection[];
}

export async function evaluateMarket(theme: string): Promise<EvaluationResult> {
  const prompt = `
  あなたはプロのコンテンツマーケターであり、noteの有料記事販売の専門家です。
  テーマ「${theme}」について、noteでの有料記事としての販売可能性を調査・評価してください。

  以下の軸で評価してください：
  1. noteに似たテーマはあるか？
  2. その記事は有料化されているか？
  3. SNS等で関心はあるか？
  4. 関心はあるけど有料化されてないブルーオーシャンな領域はあるか？

  結果を以下のJSONフォーマットで返してください：
  {
    "score": 0-100のスコア（有料記事として売れる可能性の高さ）,
    "summary": "総合評価の要約（200文字程度）",
    "competitorAnalysis": "競合の状況（note内での類似記事の有無、有料化の状況）",
    "snsDemand": "SNS等での需要や関心の高さ",
    "monetizationStrategy": "有料化するための切り口・戦略（どうすれば買ってもらえるか）"
  }
  `;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      toolConfig: { includeServerSideToolInvocations: true },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          summary: { type: Type.STRING },
          competitorAnalysis: { type: Type.STRING },
          snsDemand: { type: Type.STRING },
          monetizationStrategy: { type: Type.STRING },
        },
        required: ["score", "summary", "competitorAnalysis", "snsDemand", "monetizationStrategy"],
      }
    }
  }));

  return JSON.parse(response.text!);
}

export async function generateArticlePlan(theme: string, evaluation: EvaluationResult): Promise<ArticlePlan> {
  const prompt = `
  テーマ「${theme}」のnote有料記事の構成案を作成してください。
  先ほどの市場評価結果を踏まえ、読者が「お金を払ってでも読みたい」と思う構成にしてください。

  市場評価:
  ${JSON.stringify(evaluation)}

  【画像生成プロンプト（thumbnailPrompt, imagePrompt）に関する重要ルール】
  対象読者は日本人です。画像は以下の原則に従って生成するための英語プロンプトを作成してください。
  1. 目的: 言葉だけでは理解しにくい概念や構造を視覚化し、図を見るだけで内容の7割が理解できるような「図解（Infographic, Conceptual diagram, Flowchartなど）」にすること。単なる装飾画像は避ける。
  2. 色彩: 認知負荷を下げるため、使用する色は「最大3色まで（例: base color, accent color, neutral color）」のミニマルな配色を指定すること。（例: "limited palette of 3 colors", "minimalist flat design"）
  3. テキスト: 画像生成AIは文字の描画が苦手なため、具体的な文字（日本語・英語問わず）を書き込ませる指示は避け、アイコンや矢印、図形の配置で関係性を表現する指示にすること。

  以下のJSONフォーマットで返してください：
  {
    "title": "記事の魅力的なタイトル（クリックしたくなるもの）",
    "thumbnailPrompt": "サムネイル画像の生成プロンプト（英語。上記ルールに従い、記事全体のコンセプトが一目でわかる図解的イラストの指示）",
    "sections": [
      {
        "heading": "見出し",
        "contentInstruction": "このセクションで書くべき内容の詳細な指示",
        "isPaid": boolean (ここから有料エリアにする場合はtrue。通常は前半を無料、核心部分を有料にする),
        "imagePrompt": "このセクションの内容を図解する画像の生成プロンプト（英語）。言葉で説明しにくい複雑な概念がある場合のみ作成し、不要な場合はnull。上記ルールに必ず従うこと。"
      }
    ]
  }
  `;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          thumbnailPrompt: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                contentInstruction: { type: Type.STRING },
                isPaid: { type: Type.BOOLEAN },
                imagePrompt: { type: Type.STRING, nullable: true }
              },
              required: ["heading", "contentInstruction", "isPaid"]
            }
          }
        },
        required: ["title", "thumbnailPrompt", "sections"]
      }
    }
  }));

  return JSON.parse(response.text!);
}

export async function generateSectionContent(theme: string, section: ArticleSection, previousContext: string): Promise<string> {
  const prompt = `
  あなたはプロのnoteライターです。
  テーマ「${theme}」の記事の一部を執筆しています。

  以下の指示に従って、指定されたセクションの本文を執筆してください。
  読者を引き込み、価値を感じさせる文章にしてください。

  見出し: ${section.heading}
  執筆指示: ${section.contentInstruction}
  有料エリアか: ${section.isPaid ? "はい（読者がお金を払った後の価値ある情報を提供してください。出し惜しみせず具体的に書いてください。）" : "いいえ（読者の興味を引き、有料部分を読みたくなるように誘導してください。問題提起や共感を誘う内容にしてください。）"}

  これまでの文脈（参考）:
  ${previousContext || "（最初のセクションです）"}

  本文のみを出力してください（Markdown形式可）。見出し（# や ##）は含めないでください。
  `;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  }));

  return response.text || "";
}

export async function generateImage(prompt: string): Promise<string | null> {
  const enhancedPrompt = `${prompt}, minimalist flat design infographic, limited color palette of maximum 3 colors, simple conceptual diagram, visual explanation using icons and arrows, no text, clear and easy to understand, Japanese context`;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: enhancedPrompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
        }
      }
    }));

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const mimeType = part.inlineData.mimeType || 'image/png';
        return `data:${mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (e) {
    console.error("Image generation failed", e);
    return null;
  }
}
