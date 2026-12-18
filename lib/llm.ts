// LLM provider adapter. The chat route picks a provider via LLM_PROVIDER.
// Demo mode (no LLM_API_KEY) never calls this module.

export type ToolDef = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
};

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_call_id?: string;
  name?: string;
};

export type CompletionResult = {
  content: string;
  toolCalls: ToolCall[];
};

export function llmConfigured(): boolean {
  return Boolean(process.env.LLM_API_KEY);
}

export function llmProvider(): string {
  return process.env.LLM_PROVIDER || "openai";
}

/**
 * OpenAI-compatible chat completions endpoint.
 * Works with OpenAI, OpenRouter, Groq, Together, etc. by setting
 * LLM_BASE_URL + LLM_MODEL + LLM_API_KEY.
 */
export async function complete(opts: {
  messages: ChatMessage[];
  tools: ToolDef[];
}): Promise<CompletionResult> {
  const provider = llmProvider();
  if (provider !== "openai") {
    throw new Error(`LLM provider "${provider}" is not implemented yet.`);
  }
  const baseUrl = process.env.LLM_BASE_URL || "https://api.openai.com/v1";
  const model = process.env.LLM_MODEL || "gpt-4o-mini";
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: opts.messages.map((m) => ({
        role: m.role,
        content: m.content,
        ...(m.name ? { name: m.name } : {}),
        ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
      })),
      tools: opts.tools.map((t) => ({
        type: "function",
        function: { name: t.name, description: t.description, parameters: t.parameters },
      })),
    }),
  });
  if (!res.ok) {
    throw new Error(`LLM request failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  const msg = data.choices?.[0]?.message ?? {};
  const toolCalls: ToolCall[] = (msg.tool_calls ?? []).map(
    (tc: { id: string; function: { name: string; arguments: string } }) => ({
      id: tc.id,
      name: tc.function.name,
      arguments: JSON.parse(tc.function.arguments || "{}"),
    }),
  );
  return { content: msg.content ?? "", toolCalls };
}
