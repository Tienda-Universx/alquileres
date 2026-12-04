import { useEffect, useState } from "react";
import { createApiClient } from "@alquileres/api-client";
import { publicEnvironment } from "../config/public-config";

const api = createApiClient(publicEnvironment.apiBaseUrl);

export function App() {
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    let active = true;

    api
      .getHealth()
      .then(() => {
        if (active) setApiStatus("online");
      })
      .catch(() => {
        if (active) setApiStatus("offline");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 px-6">
      <p className="text-sm font-semibold tracking-wide text-slate-500">ALQUILERES · BOOTSTRAP</p>
      <h1 className="text-4xl font-semibold tracking-tight">Fundación del producto</h1>
      <p className="max-w-xl text-slate-600">
        La aplicación web está inicializada. Las funcionalidades inmobiliarias todavía no están
        implementadas.
      </p>
      <p className="text-sm" role="status" aria-live="polite">
        API:{" "}
        {apiStatus === "checking"
          ? "verificando…"
          : apiStatus === "online"
            ? "conectada"
            : "sin conexión"}
      </p>
    </main>
  );
}
