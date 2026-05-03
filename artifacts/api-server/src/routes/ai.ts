import { Router, type IRouter } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { AnalyzeSymbolParams, ChatWithAssistantBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();
const GROQ_KEY = process.env.GROQ_API_KEY ?? "";
const GROQ_BASE = "https://api.groq.com/openai/v1/chat/completions";

async function callGroq(messages: { role: string; content: string }[], model = "llama-3.3-70b-versatile") {
  const res = await fetch(GROQ_BASE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 1024 }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error: ${err}`);
  }
  const data = await res.json() as { choices: { message: { content: string } }[] };
  return data.choices[0].message.content;
}

async function getMarketDataForSymbol(symbol: string) {
  const AV_KEY = process.env.ALPHA_VANTAGE_KEY ?? "";
  try {
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${AV_KEY}`;
    const res = await fetch(url);
    const data = await res.json() as Record<string, Record<string, string>>;
    const q = data["Global Quote"];
    if (!q || !q["05. price"]) return null;
    return {
      price: parseFloat(q["05. price"]),
      change: parseFloat(q["09. change"]),
      changePercent: parseFloat(q["10. change percent"].replace("%", "")),
      open: parseFloat(q["02. open"]),
      high: parseFloat(q["03. high"]),
      low: parseFloat(q["04. low"]),
      volume: parseInt(q["06. volume"]),
    };
  } catch {
    return null;
  }
}

router.get("/ai/analyze/:symbol", requireAuth, async (req, res): Promise<void> => {
  const params = AnalyzeSymbolParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const symbol = params.data.symbol.toUpperCase();

  try {
    const marketData = await getMarketDataForSymbol(symbol);
    const marketContext = marketData
      ? `Current price: $${marketData.price}, Change: ${marketData.changePercent.toFixed(2)}%, Open: $${marketData.open}, High: $${marketData.high}, Low: $${marketData.low}, Volume: ${marketData.volume.toLocaleString()}`
      : "Market data currently unavailable.";

    const prompt = `You are a professional trading analyst specialising in Indian equity markets (NSE and BSE). Analyse the stock symbol "${symbol}" and provide a trading recommendation. Prices are in Indian Rupees (INR).

Market Data: ${marketContext}

Respond ONLY with a valid JSON object (no markdown, no code fences) in this exact format:
{
  "recommendation": "BUY" | "SELL" | "HOLD",
  "confidence": <number 0-100>,
  "reasoning": "<2-3 sentence explanation referencing Indian market context>",
  "keyFactors": ["<factor1>", "<factor2>", "<factor3>"],
  "riskLevel": "LOW" | "MEDIUM" | "HIGH",
  "priceTarget": <number in INR or null>
}`;

    const raw = await callGroq([{ role: "user", content: prompt }]);
    let analysis: {
      recommendation: string;
      confidence: number;
      reasoning: string;
      keyFactors: string[];
      riskLevel: string;
      priceTarget: number | null;
    };

    try {
      analysis = JSON.parse(raw.trim());
    } catch {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("Failed to parse AI response");
      analysis = JSON.parse(jsonMatch[0]);
    }

    res.json({
      symbol,
      recommendation: analysis.recommendation,
      confidence: analysis.confidence,
      reasoning: analysis.reasoning,
      keyFactors: analysis.keyFactors,
      riskLevel: analysis.riskLevel,
      priceTarget: analysis.priceTarget ?? null,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "Failed to analyze symbol");
    res.status(500).json({ error: "Failed to generate AI analysis" });
  }
});

router.post("/ai/chat", requireAuth, async (req, res): Promise<void> => {
  const parsed = ChatWithAssistantBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const systemPrompt = `You are TradeGenie, an expert AI trading assistant specialising in Indian equity markets — NSE (National Stock Exchange) and BSE (Bombay Stock Exchange). You help users make informed trading decisions about Indian stocks. All prices and targets you mention are in Indian Rupees (₹). You are knowledgeable about SEBI regulations, Nifty 50, Sensex, Indian sectoral trends, FII/DII activity, and Indian macroeconomics. Always remind users that trading involves risk and to do their own research.${parsed.data.context ? ` Context: ${parsed.data.context}` : ""}`;

  try {
    const reply = await callGroq([
      { role: "system", content: systemPrompt },
      { role: "user", content: parsed.data.message },
    ]);

    res.json({ reply, timestamp: new Date().toISOString() });
  } catch (err) {
    logger.error({ err }, "Failed to chat with AI");
    res.status(500).json({ error: "Failed to get AI response" });
  }
});

export default router;
