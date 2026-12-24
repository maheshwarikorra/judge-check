import dotenv from "dotenv";
import OpenAI from "openai";
import { z } from "zod";
import { judgeV1Prompt } from "./prompts/judge-v1";
import { judgeV2Prompt } from "./prompts/judge-v2";

dotenv.config();

const judgeOutputSchema = z.object({
  reason: z.string().trim().min(1),
  verdict: z.enum(["pass", "fail"]),
});

const envSchema = z.object({
  GROQ_API_KEY: z.string().min(1),
  JUDGE_MODEL: z.string().min(1).default("openai/gpt-oss-120b"),
  JUDGE_PROMPT_VERSION: z.enum(["v1", "v2"]).default("v1"),
});

export type JudgeInput = {
  question: string;
  sourceText: string;
  chatbotAnswer: string;
};

export type JudgeResult = {
  reason: string;
  verdict: "pass" | "fail";
  model: string;
  promptVersion: "v1" | "v2";
};

const prompts = {
  v1: judgeV1Prompt,
  v2: judgeV2Prompt,
};

export function getJudgePromptVersion(): "v1" | "v2" {
  return envSchema.parse(process.env).JUDGE_PROMPT_VERSION;
}

function parseOutput(content: string | null): z.infer<
  typeof judgeOutputSchema
> | null {
  if (content === null) {
    return null;
  }

  try {
    const parsed = judgeOutputSchema.safeParse(JSON.parse(content));
    return parsed.success ? parsed.data : null;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }

    throw error;
  }
}

export async function judgeRecord(input: JudgeInput): Promise<JudgeResult> {
  const env = envSchema.parse(process.env);
  const promptVersion = env.JUDGE_PROMPT_VERSION;
  const client = new OpenAI({
    apiKey: env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
  });

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: prompts[promptVersion] },
    {
      role: "user",
      content: JSON.stringify({
        question: input.question,
        sourceText: input.sourceText,
        chatbotAnswer: input.chatbotAnswer,
      }),
    },
  ];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const completion = await client.chat.completions.create({
      model: env.JUDGE_MODEL,
      messages,
      response_format: { type: "json_object" },
    });
    const output = parseOutput(completion.choices[0]?.message?.content ?? null);

    if (output !== null) {
      return {
        ...output,
        model: env.JUDGE_MODEL,
        promptVersion,
      };
    }
  }

  throw new Error("Judge returned invalid JSON after one retry");
}
