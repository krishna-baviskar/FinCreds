export function reply(status: number, data: unknown) {
  return Response.json(
    status === 200 ? { data } : { error: { message: data } },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}
