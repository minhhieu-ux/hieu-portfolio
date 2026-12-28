import { gate } from "@/lib/studio/auth";
import { store } from "@/lib/studio/store";

export async function GET(request: Request) {
  const no = await gate();
  if (no) return no;
  const commit = new URL(request.url).searchParams.get("commit") ?? "";
  const state = await store()
    .status(commit)
    .catch(() => "unknown");
  return Response.json({ state });
}
