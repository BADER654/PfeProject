import { Injectable } from '@nestjs/common';
import Groq from 'groq-sdk';

@Injectable()
export class GroqRagService {
  private groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  private model = 'llama-3.3-70b-versatile';

  async generateRAGResponse(
    question: string,
    contextChunks: { title: string; content_preview: string; similarity: number }[],
  ): Promise<string> {
    const contextText = contextChunks
      .map((c, i) => `[Article ${i + 1}] (${c.title} – pertinence ${c.similarity.toFixed(3)})\n${c.content_preview}`)
      .join('\n────────────────────\n');

    try {
      const response = await this.groq.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `Tu es un assistant technique expert en Linux, Node.js, DevOps et administration système.
Réponds toujours en français, de manière claire, structurée et professionnelle.`,
          },
          {
            role: 'user',
            content: `Question : ${question}

Contexte extrait des articles :
${contextText}

Réponds en te basant sur le contexte fourni :`,
          },
        ],
        temperature: 0.65,
        max_tokens: 1800,
      });

      return response.choices[0]?.message?.content?.trim() || "Aucune réponse générée.";
    } catch (err) {
      console.error('[GROQ RAG] Erreur :', err.message);
      return "Désolé, une erreur est survenue avec Groq.";
    }
  }
}