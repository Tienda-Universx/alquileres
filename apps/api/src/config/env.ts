import { z } from "zod";

const portSchema = z
  .string()
  .regex(/^\d+$/, "must contain only decimal digits")
  .transform(Number)
  .pipe(z.number().int().min(1, "must be between 1 and 65535").max(65_535));

const apiEnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_HOST: z.string().trim().min(1, "must not be empty").optional(),
    API_PORT: portSchema.optional(),
  })
  .superRefine((environment, context) => {
    if (environment.NODE_ENV !== "production") return;

    if (environment.API_HOST === undefined) {
      context.addIssue({
        code: "custom",
        path: ["API_HOST"],
        message: "is required when NODE_ENV is production",
      });
    }

    if (environment.API_PORT === undefined) {
      context.addIssue({
        code: "custom",
        path: ["API_PORT"],
        message: "is required when NODE_ENV is production",
      });
    }
  });

export interface ApiEnvironment {
  readonly nodeEnv: "development" | "test" | "production";
  readonly host: string;
  readonly port: number;
}

export function parseApiEnvironment(
  environment: Readonly<Record<string, string | undefined>>,
): ApiEnvironment {
  const result = apiEnvironmentSchema.safeParse(environment);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join(".") || "configuration"}: ${issue.message}`)
      .join("\n");

    throw new Error(`Invalid API environment configuration:\n${details}`);
  }

  return Object.freeze({
    nodeEnv: result.data.NODE_ENV,
    host: result.data.API_HOST ?? "127.0.0.1",
    port: result.data.API_PORT ?? 3001,
  });
}
