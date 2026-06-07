import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

// The single, standard structure every recipe is normalized into, regardless of
// where it came from (pasted text or a URL). This is the "same structure for all
// recipes" the user asked for. prepType classifies the recipe for Phase 3
// (weekend prep vs quick weekday assembly vs freezer backup).

export const IngredientSchema = z.object({
  quantity: z.string().nullable(),
  unit: z.string().nullable(),
  item: z.string(),
  note: z.string().nullable(),
});

export const NormalizedRecipeSchema = z.object({
  name: z.string(),
  servings: z.number().int().positive(),
  totalTimeMinutes: z.number().int().nullable(),
  ingredients: z.array(IngredientSchema),
  steps: z.array(z.string()),
  tags: z.array(z.string()),
  prepType: z.enum(["prep", "assembly", "freezer"]),
});

export type NormalizedRecipe = z.infer<typeof NormalizedRecipeSchema>;
export type Ingredient = z.infer<typeof IngredientSchema>;

const SYSTEM_PROMPT = `You normalize cooking recipes into a single consistent structure.
Rules:
- Extract the recipe faithfully. Do NOT invent ingredients, steps, or quantities that are not present in the source.
- Split ingredients into atomic items with a numeric/textual quantity, a unit, the item name, and an optional note (e.g. "finely chopped").
- If a quantity or unit is not stated, use null — do not guess amounts.
- Write steps as concise, imperative sentences, one action group per step.
- Classify prepType:
  - "prep": a make-ahead/batch component worth cooking on the weekend (sauces, cooked proteins, grains, stocks, roasted veg) that can be reused across dishes.
  - "assembly": a quick dish you put together in minutes, ideally from prepped components.
  - "freezer": something that freezes and reheats well as a low-effort backup meal.
- tags: short lowercase descriptors (cuisine, meal type, dietary notes actually evidenced by the recipe).
- If the source has multiple recipes, normalize the main one only.`;

const MODEL = "claude-opus-4-8";

export class AINotConfiguredError extends Error {}

/** Normalize raw recipe text into the standard structure using Claude. */
export async function normalizeRecipeText(
  rawText: string,
): Promise<NormalizedRecipe> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new AINotConfiguredError(
      "AI is not configured. Add ANTHROPIC_API_KEY to .env to import recipes.",
    );
  }
  const client = new Anthropic({ apiKey });
  const message = await client.messages.parse({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Normalize this recipe into the required structure:\n\n${rawText.slice(0, 16000)}`,
      },
    ],
    output_config: {
      format: zodOutputFormat(NormalizedRecipeSchema),
    },
  });
  const parsed = message.parsed_output;
  if (!parsed) {
    throw new Error("Could not extract a recipe from that input.");
  }
  return parsed;
}

/**
 * Fetch a URL server-side (no CORS limits) and reduce it to recipe-relevant text.
 * Prefers schema.org JSON-LD Recipe blocks (which most recipe sites embed and
 * which are far more reliable than scraped prose); falls back to stripped HTML.
 */
export async function fetchRecipeTextFromUrl(url: string): Promise<string> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("Only http(s) URLs are supported.");
  }

  const res = await fetch(parsedUrl, {
    headers: { "User-Agent": "MealPlannerBot/1.0 (recipe import)" },
    redirect: "follow",
  });
  if (!res.ok) {
    throw new Error(`Could not fetch the page (HTTP ${res.status}).`);
  }
  const html = await res.text();

  const jsonLd = extractJsonLdRecipes(html);
  const stripped = stripHtml(html);

  // Give the model the structured JSON-LD first (if any), then a text fallback.
  const parts: string[] = [];
  if (jsonLd) parts.push(`STRUCTURED DATA (schema.org JSON-LD):\n${jsonLd}`);
  parts.push(`PAGE TEXT:\n${stripped}`);
  const combined = parts.join("\n\n").slice(0, 16000);
  if (!combined.trim()) {
    throw new Error("Could not read any recipe content from that page.");
  }
  return combined;
}

/** Pull JSON-LD <script> blocks that look like a Recipe. */
function extractJsonLdRecipes(html: string): string | null {
  const blocks: string[] = [];
  const regex =
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const body = match[1].trim();
    if (/"@type"\s*:\s*"?Recipe"?/i.test(body) || /recipeIngredient/i.test(body)) {
      blocks.push(body);
    }
  }
  return blocks.length ? blocks.join("\n").slice(0, 12000) : null;
}

/** Remove scripts/styles/tags and collapse whitespace. */
function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}
