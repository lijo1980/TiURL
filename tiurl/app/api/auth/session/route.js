import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { countLinks, DAY_MS, PLANS } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ user: null, quota: null });
  }

  const plan = PLANS[user.plan] || PLANS.free;
  const used = await countLinks({
    userId: user.id,
    since: new Date(Date.now() - 30 * DAY_MS),
  });

  return NextResponse.json({
    user,
    quota: { used, limit: plan.monthlyLimit },
  });
}
