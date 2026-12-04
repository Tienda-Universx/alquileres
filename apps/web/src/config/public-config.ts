import { parsePublicEnvironment } from "./public-env";

const mode = import.meta.env.PROD
  ? "production"
  : import.meta.env.MODE === "test"
    ? "test"
    : "development";

export const publicEnvironment = parsePublicEnvironment(
  { VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL },
  mode,
);
