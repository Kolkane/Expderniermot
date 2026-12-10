// Appelé chaque nuit par Vercel (voir vercel.json). Le rejouer ne change rien.
import { menage } from "../../../lib/stockage.ts";

export const dynamic = "force-dynamic";

export async function GET() {
  await menage();
  return new Response(null, { status: 204 });
}
