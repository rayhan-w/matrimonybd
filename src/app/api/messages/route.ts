import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, mapProfileRow, persistDb } from "@/lib/db";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const peerUserId = Number(url.searchParams.get("peerUserId") || "0");
  const db = await ensureDbReady();

  // List unique conversation partners
  const partnerRows = db
    .prepare(
      `SELECT DISTINCT
         CASE WHEN sender_user_id = ? THEN receiver_user_id ELSE sender_user_id END AS peer_id
       FROM messages
       WHERE sender_user_id = ? OR receiver_user_id = ?`
    )
    .all(userId, userId, userId);

  const conversations = partnerRows
    .map((r) => {
      const pid = Number(r.peer_id);
      const profileRow = db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(pid);
      if (!profileRow) return null;
      const lastMsg = db
        .prepare(
          `SELECT body, created_at FROM messages
           WHERE (sender_user_id = ? AND receiver_user_id = ?)
              OR (sender_user_id = ? AND receiver_user_id = ?)
           ORDER BY id DESC LIMIT 1`
        )
        .get(userId, pid, pid, userId) as { body: string; created_at: string } | undefined;

      return {
        peerUserId: pid,
        profile: mapProfileRow(profileRow),
        lastMessage: lastMsg?.body || "",
        lastAt: lastMsg?.created_at || "",
      };
    })
    .filter(Boolean);

  let thread: Array<{
    id: number;
    sender_user_id: number;
    receiver_user_id: number;
    body: string;
    created_at: string;
  }> = [];

  if (peerUserId > 0) {
    const rows = db
      .prepare(
        `SELECT * FROM messages
         WHERE (sender_user_id = ? AND receiver_user_id = ?)
            OR (sender_user_id = ? AND receiver_user_id = ?)
         ORDER BY id ASC`
      )
      .all(userId, peerUserId, peerUserId, userId);

    thread = rows.map((r) => ({
      id: Number(r.id),
      sender_user_id: Number(r.sender_user_id),
      receiver_user_id: Number(r.receiver_user_id),
      body: String(r.body),
      created_at: String(r.created_at),
    }));
  }

  return NextResponse.json({ conversations, thread });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Please sign in to send messages" }, { status: 401 });
  }

  const { receiverUserId, body } = (await request.json()) as {
    receiverUserId?: number;
    body?: string;
  };

  const text = (body || "").trim();
  if (!receiverUserId || !text) {
    return NextResponse.json({ error: "Receiver and message body are required" }, { status: 400 });
  }

  const db = await ensureDbReady();
  const res = db
    .prepare("INSERT INTO messages (sender_user_id, receiver_user_id, body) VALUES (?, ?, ?)")
    .run(userId, receiverUserId, text);

  await persistDb();
  const inserted = db
    .prepare("SELECT * FROM messages WHERE id = ?")
    .get(Number(res.lastInsertRowid));

  return NextResponse.json({ message: inserted }, { status: 201 });
}
