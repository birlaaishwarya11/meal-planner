import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";

// Server-side Anthropic proxy. The API key never reaches the browser — it lives
// only in process.env on the server. This is a foundation endpoint; Phase 2
// (recipe normalization, theme→prep-plan generation) will build richer prompts
// on top of it. For now it relays a single prompt and returns the text.

const schema = z.object({
  prompt: z.string().min(1).max(20000),
});

export async function POST(request: Request) {
  // Require an authenticated user so this can't be used as an open relay.
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI features are not configured. Add ANTHROPIC_API_KEY to .env to enable them.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  try {
    const client = new Anthropic({ apiKey });
    const message = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 4096,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: parsed.data.prompt }],
    });
    const text = message.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return NextResponse.json({ text });
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `AI request failed (${error.status})` },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: "AI request failed" }, { status: 502 });
  }
}
