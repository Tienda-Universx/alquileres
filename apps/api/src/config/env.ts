import { z } from "zod";

const DEFAULT_API_HOST = "127.0.0.1";
const DEFAULT_API_PORT = 3001;

const portSchema = z
  .string()
  .regex(/^\d+$/, "must be an integer between 1 and 65535")
  .transform(Number)
  .pipe(z.number().int().min(1).max(65_535));

const apiEnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_HOST: z.string().trim().min(1, "must not be empty").optional(),
    API_PORT: portSchema.optional(),
  })
  .superRefine((environment, context) => {
    if (environment.NODE_ENV === "development") return;

    if (!environment.API_HOST) {
      context.addIssue({
        code: "custom",
        path: ["API_HOST"],
        message: "is required outside development",
      });
    }

    if (environment.API_PORT === undefined) {
      context.addIssue({
        code: "custom",
        path: ["API_PORT"],
        message: "is required outside development",
      });
    }
  })
  .transform((environment) =>
    Object.freeze({
      nodeEnv: environment.NODE_ENV,
      host: environment.API_HOST ?? DEFAULT_API_HOST,
      port: environment.API_PORT ?? DEFAULT_API_PORT,
    }),
  );

function formatIssues(issues: readonly z.ZodIssue[]): string {
  return issues
    .map((issue) => `- ${issue.path.join(".") || "environment"}: ${issue.message}`)
    .join("\n");
}

export type ApiEnvironment = z.infer<typeof apiEnvironmentSchema>;

export function parseApiEnv(input: unknown): ApiEnvironment {
  const result = apiEnvironmentSchema.safeParse(input);

  if (!result.success) {
    throw new Error(`Invalid API environment configuration:\n${formatIssues(result.error.issues)}`);
  }

  return result.data;
}
