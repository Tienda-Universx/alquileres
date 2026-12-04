import { z } from "zod";

export type EnvironmentMode = "development" | "test" | "production";

const localApiBaseUrl = "http://127.0.0.1:3001/api/v1";

const publicEnvironmentSchema = z
  .object({
    VITE_API_BASE_URL: z.url().optional(),
  })
  .strict();

export interface PublicEnvironment {
  readonly apiBaseUrl: string;
}

export function parsePublicEnvironment(
  environment: Readonly<Record<string, string | undefined>>,
  mode: EnvironmentMode,
): PublicEnvironment {
  const result = publicEnvironmentSchema.safeParse(environment);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join(".") || "configuration"}: ${issue.message}`)
      .join("\n");

    throw new Error(`Invalid public environment configuration:\n${details}`);
  }

  const apiBaseUrl = result.data.VITE_API_BASE_URL;

  if (apiBaseUrl === undefined) {
    if (mode === "production") {
      throw new Error(
        "Invalid public environment configuration:\n- VITE_API_BASE_URL: is required for production",
      );
    }

    return Object.freeze({ apiBaseUrl: localApiBaseUrl });
  }

  const parsedUrl = new URL(apiBaseUrl);

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error(
      "Invalid public environment configuration:\\n- VITE_API_BASE_URL: must use HTTP or HTTPS",
    );
  }

  if (parsedUrl.username !== "" || parsedUrl.password !== "") {
    throw new Error(
      "Invalid public environment configuration:\n- VITE_API_BASE_URL: must not contain URL credentials",
    );
  }

  return Object.freeze({ apiBaseUrl });
}
