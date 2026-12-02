import { NextRequest, NextResponse } from "next/server";
import { getDb } from "../../../lib/db";

const allowedReactions = ["loved_it", "great_collection", "keep_it_metal"] as const;
type Reaction = (typeof allowedReactions)[number];

export async function GET() {
  try {
    const rows = await getDb()`
      SELECT reaction, COUNT(*)::int AS count
      FROM visitor_feedback
      WHERE reaction IS NOT NULL
      GROUP BY reaction
    `;
    const counts: Record<string, number> = {
      loved_it: 0, great_collection: 0, keep_it_metal: 0,
    };
    for (const row of rows) counts[String(row.reaction)] = Number(row.count || 0);
    return NextResponse.json({ counts, total: Object.values(counts).reduce((sum, n) => sum + n, 0) });
  } catch (error) {
    console.error("Could not load visitor reactions:", error);
    return NextResponse.json({ error: "Feedback is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ success: true });
    }
    const reaction = typeof body.reaction === "string" && allowedReactions.includes(body.reaction as Reaction)
      ? body.reaction as Reaction : null;
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 600) : "";
    const pathname = typeof body.pathname === "string" && body.pathname.startsWith("/")
      ? body.pathname.slice(0, 200) : "/";
    if (!reaction && !message) {
      return NextResponse.json({ error: "Choose a reaction or write a short message." }, { status: 400 });
    }
    await getDb()`
      INSERT INTO visitor_feedback (reaction, message, pathname)
      VALUES (${reaction}, ${message || null}, ${pathname})
    `;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not save visitor feedback:", error);
    return NextResponse.json({ error: "Could not save your feedback right now." }, { status: 503 });
  }
}
