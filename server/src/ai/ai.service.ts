
import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly ai: GoogleGenAI | null;

  private readonly model =
    process.env.GEMINI_MODEL || 'gemini-3.8-flash';

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;

    this.ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

    if (!this.ai) {
      this.logger.warn('Gemini API key not configured');
    }
  }

  // Existing ball-by-ball commentary
  async generateCommentary(ball: {
    innings: number;
    over: number;
    ballInOver: number;
    batsman: string;
    bowler: string;
    batsmanRuns: number;
    totalRuns: number;
    isWicket: boolean;
    wicketType?: string | null;
  }): Promise<string | null> {
    if (!this.ai) return null;

    try {
      const prompt = `
You are a professional cricket commentator.
Write one short, exciting commentary sentence for this delivery.

Innings: ${ball.innings}
Over: ${ball.over + 1}.${ball.ballInOver}
Batsman: ${ball.batsman}
Bowler: ${ball.bowler}
Batsman runs: ${ball.batsmanRuns}
Total runs: ${ball.totalRuns}
Wicket: ${ball.isWicket}
Wicket type: ${ball.wicketType ?? 'None'}

Do not invent match facts or events.
Keep it under 25 words.
`;

      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: prompt,
        config: { maxOutputTokens: 80 },
      });

      return response.text?.trim() || null;
    } catch (error) {
      this.logger.error('Gemini commentary generation failed', error);
      return null;
    }
  }

  // New Ask Match AI
  async askMatch(
    question: string,
    matchContext: string,
  ): Promise<string> {
    if (!this.ai) {
      return 'AI service is currently unavailable. Please try again later.';
    }

    try {
      const prompt = `
You are Krikbuzz Live AI, a knowledgeable cricket match assistant.

Answer the user's question using ONLY the match information provided below.

RULES:
1. Never invent scores, player names, wickets, deliveries or match events.
2. If information is unavailable, clearly say that it is not available.
3. Explain cricket statistics in simple language.
4. Keep answers concise, useful and conversational.
5. If the user asks something unrelated to cricket or this match, politely redirect them.

MATCH INFORMATION:
${matchContext}

USER QUESTION:
${question}
`;

      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          maxOutputTokens: 250,
        },
      });

      return (
        response.text?.trim() ||
        'I could not generate an answer. Please try again.'
      );
    } catch (error) {
      this.logger.error('Ask Match AI failed', error);
      return 'Unable to answer right now. Please try again later.';
    }
  }
}
