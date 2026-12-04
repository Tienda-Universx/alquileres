import { z } from "zod";

export const DEFAULT_API_BASE_URL = "http://127.0.0.1:3001/api/v1";

const runtimeEnvironmentSchema = z.enum(["development", "test", "production"]);

const publicEnvironmentSchema = z
  .object({
    VITE_API_BASE_URL: z.string().trim().min(1).optional(),
  })
  .superRefine((environment, context) => {
    if (!environment.VITE_API_BASE_URL) return;

    let url: URL;
    try {
      url = new URL(environment.VITE_API_BASE_URL);
    } catch {
      context.addIssue({
        code: "custom",
        path: ["VITE_API_BASE_URL"],
        message: "must be an absolute HTTP(S) URL without embedded credentials",
      });
      return;
    }

    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.username.length > 0 ||
      url.password.length > 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["VITE_API_BASE_URL"],
        message: "must be an absolute HTTP(S) URL without embedded credentials",
      });
    }
  });

function formatIssues(issues: readonly z.ZodIssue[]): string {
  return issues
    .map((issue) => `- ${issue.path.join(".") || "environment"}: ${issue.message}`)
    .join("\n");
}

export function parsePublicEnv(input: unknown, mode: string) {
  const parsedMode = runtimeEnvironmentSchema.safeParse(mode);

  if (!parsedMode.success) {
    throw new Error(
      "Invalid public web environment configuration:\n- MODE: must be development, test, or production",
    );
  }

  const result = publicEnvironmentSchema.safeParse(input);

  if (!result.success) {
    throw new Error(
      `Invalid public web environment configuration:\n${formatIssues(result.error.issues)}`,
    );
  }

  const configuredBaseUrl = result.data.VITE_API_BASE_URL;
  const apiBaseUrl =
    configuredBaseUrl ??
    (parsedMode.data === "production" ? undefined : DEFAULT_API_BASE_URL);

  if (!apiBaseUrl) {
    throw new Error(
      "Invalid public web environment configuration:\n- VITE_API_BASE_URL: is required in production",
    );
  }

  return Object.freeze({ apiBaseUrl });
}
