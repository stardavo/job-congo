import { isAuthorizedCron } from "@/lib/auth";
import { collectGroup } from "@/pipeline/collect";

export const maxDuration = 300;

/** Appelé chaque jour par Vercel Cron : GET /api/cron/collect?group=1 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"))) {
    return new Response("Non autorisé", { status: 401 });
  }
  const group = Number(new URL(request.url).searchParams.get("group") ?? "1");
  if (!Number.isInteger(group) || group < 1) return new Response("Groupe invalide", { status: 400 });
  const results = await collectGroup(group);
  return Response.json({ group, results });
}
