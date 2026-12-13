export const SANDBOX_ORIGIN="https://feature-membership-tiers-ai.princesstgcreations.pages.dev";
export const SANDBOX_AI="https://princesstg-ai-sandbox.transgirl1991.workers.dev";
export const SANDBOX_TEXT=Object.freeze({prompt:"Reply with exactly: Bubbly sandbox OK.",maxOutputTokens:64});
export const sandboxTextMatches=input=>input?.prompt===SANDBOX_TEXT.prompt&&input.maxOutputTokens===SANDBOX_TEXT.maxOutputTokens;
