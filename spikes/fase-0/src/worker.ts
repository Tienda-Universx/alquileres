interface Env {
  TEST_MARKER: string;
}

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    return Response.json({
      runtime: "workerd",
      marker: env.TEST_MARKER,
    });
  },
};
