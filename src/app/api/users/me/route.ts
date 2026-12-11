import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/api-auth";
import { serializeUser } from "@/lib/db-collections";

export async function GET(request: NextRequest) {
  const authResult = await requireActiveUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  return NextResponse.json({ user: serializeUser(authResult.dbUser) });
}
