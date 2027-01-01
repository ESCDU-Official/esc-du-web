import { getPayload } from "payload";
import config from "@payload-config";
import { logProblem, withoutSecrets } from "@/lib/server-log";

export const dynamic = "force-dynamic";
const PATIENCE_MS = 8000;

/**
 * For a monitoring service: 200 when the website can reach its database,
 * otherwise 503. It says nothing else, because anybody can open it.
 */
export async function GET() {
  const answer = (ok: boolean) => Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  let timer: NodeJS.Timeout | undefined;
  try {
    const late = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error("The database did not answer in time.")), PATIENCE_MS)));
    const ask = async () => (await getPayload({ config })).db.connection.db!.command({ ping: 1 });
    await Promise.race([ask(), late]);
    return answer(true);
  } catch (error) {
    logProblem("health", { message: withoutSecrets(String((error as Error)?.message)) });
    return answer(false);
  } finally {
    clearTimeout(timer);
  }
}
