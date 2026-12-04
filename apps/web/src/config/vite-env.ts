import { z } from "zod";

const portSchema = z
  .string()
  .regex(/^\d+$/, "must contain only decimal digits")
  .transform(Number)
  .pipe(z.number().int().min(1, "must be between 1 and 65535").max(65_535));

const viteEnvironmentSchema = z.object({
  WEB_PORT: portSchema.optional(),
});

export interface ViteEnvironment {
  readonly webPort: number;
}

export function parseViteEnvironment(
  environment: Readonly<Record<string, string | undefined>>,
): ViteEnvironment {
  const result = viteEnvironmentSchema.safeParse(environment);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join(".") || "configuration"}: ${issue.message}`)
      .join("\n");

    throw new Error(`Invalid Vite environment configuration:\n${details}`);
  }

  return Object.freeze({
    webPort: result.data.WEB_PORT ?? 5173,
  });
}
