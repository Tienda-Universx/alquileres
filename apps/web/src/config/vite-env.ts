import { z } from "zod";

const DEFAULT_WEB_PORT = 5173;

const portSchema = z
  .string()
  .regex(/^\d+$/, "must be an integer between 1 and 65535")
  .transform(Number)
  .pipe(z.number().int().min(1).max(65_535));

const viteEnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    WEB_PORT: portSchema.optional(),
  })
  .transform((environment) =>
    Object.freeze({
      nodeEnv: environment.NODE_ENV,
      webPort: environment.WEB_PORT ?? DEFAULT_WEB_PORT,
    }),
  );

function formatIssues(issues: readonly z.ZodIssue[]): string {
  return issues
    .map((issue) => `- ${issue.path.join(".") || "environment"}: ${issue.message}`)
    .join("\n");
}

export type ViteEnvironment = z.infer<typeof viteEnvironmentSchema>;

export function parseViteEnv(input: unknown): ViteEnvironment {
  const result = viteEnvironmentSchema.safeParse(input);

  if (!result.success) {
    throw new Error(
      `Invalid Vite environment configuration:\n${formatIssues(result.error.issues)}`,
    );
  }

  return result.data;
}
