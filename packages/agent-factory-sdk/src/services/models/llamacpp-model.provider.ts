import { createOpenAI } from '@ai-sdk/openai';
import { LanguageModel } from 'ai';

type ModelProvider = {
  resolveModel: (modelName: string) => LanguageModel;
};

export type LlamaCppModelProviderOptions = {
  baseUrl?: string;
  defaultModel?: string;
};

export function createLlamaCppModelProvider({
  baseUrl = 'http://127.0.0.1:8080/v1',
  defaultModel = 'mistral-7b',
}: LlamaCppModelProviderOptions = {}): ModelProvider {
  // Create an OpenAI-compatible provider pointing to llama.cpp server
  const llamaCpp = createOpenAI({
    baseURL: baseUrl,
    apiKey: 'not-needed', // llama.cpp doesn't require an API key
    compatibility: 'strict', // Use standard OpenAI API format
  });

  return {
    resolveModel: (modelName) => {
      const finalModel = modelName || defaultModel;
      if (!finalModel) {
        throw new Error(
          "[AgentFactory] Missing llama.cpp model. Provide it as 'llamacpp/<model-name>' or set LLAMACPP_MODEL.",
        );
      }
      // Use chat method to get chat completion models
      return llamaCpp.chat(finalModel);
    },
  };
}
