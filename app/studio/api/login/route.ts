import { foreign, signIn, signOut } from "@/lib/studio/auth";

export async function POST(request: Request) {
  const no = foreign(request);
  if (no) return no;
  const body = await request.json().catch(() => ({}));
  const error = await signIn(body?.password);
  return Response.json({ error }, { status: error ? 401 : 200 });
}

export async function DELETE(request: Request) {
  const no = foreign(request);
  if (no) return no;
  await signOut();
  return Response.json({});
}
