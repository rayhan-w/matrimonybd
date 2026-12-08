import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { enrichProfileForViewer, ensureDbReady, mapProfileRow, persistDb } from "@/lib/db";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const peerUserId = Number(url.searchParams.get("peerUserId") || "0");
  const db = await ensureDbReady();

  // Mark incoming messages from active peer as read
  if (peerUserId > 0) {
    const readRes = db
      .prepare(
        `UPDATE messages
         SET is_read = 1, read_at = COALESCE(read_at, datetime('now'))
         WHERE sender_user_id = ? AND receiver_user_id = ? AND is_read = 0`
      )
      .run(peerUserId, userId);
    if (Number(readRes.changes) > 0) {
      await persistDb();
    }
  }

  // List unique conversation partners ordered by most recent message
  const partnerRows = db
    .prepare(
      `SELECT peer_id, MAX(id) as last_msg_id
       FROM (
         SELECT CASE WHEN sender_user_id = ? THEN receiver_user_id ELSE sender_user_id END AS peer_id, id
         FROM messages
         WHERE sender_user_id = ? OR receiver_user_id = ?
       )
       GROUP BY peer_id
       ORDER BY last_msg_id DESC`
    )
    .all(userId, userId, userId);

  const conversations = partnerRows
    .map((r) => {
      const pid = Number(r.peer_id);
      const profileRow = db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(pid);
      if (!profileRow) return null;
      const lastMsg = db
        .prepare(
          `SELECT id, sender_user_id, body, is_read, created_at FROM messages
           WHERE (sender_user_id = ? AND receiver_user_id = ?)
              OR (sender_user_id = ? AND receiver_user_id = ?)
           ORDER BY id DESC LIMIT 1`
        )
        .get(userId, pid, pid, userId) as
        | { id: number; sender_user_id: number; body: string; is_read: number; created_at: string }
        | undefined;

      const unreadRow = db
        .prepare(
          `SELECT COUNT(*) as cnt FROM messages
           WHERE sender_user_id = ? AND receiver_user_id = ? AND is_read = 0`
        )
        .get(pid, userId) as { cnt: number };

      return {
        peerUserId: pid,
        profile: enrichProfileForViewer(db, mapProfileRow(profileRow), userId),
        lastMessage: lastMsg?.body || "",
        lastSenderId: lastMsg ? Number(lastMsg.sender_user_id) : 0,
        lastAt: lastMsg?.created_at || "",
        unreadCount: Number(unreadRow.cnt),
      };
    })
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const unreadTotalRow = db
    .prepare("SELECT COUNT(*) as cnt FROM messages WHERE receiver_user_id = ? AND is_read = 0")
    .get(userId) as { cnt: number };

  // Also gather suggested contacts (accepted interests + unlocked contacts) not yet in conversations
  const existingPeerIds = new Set(conversations.map((c) => c.peerUserId));
  const myProfileRow = db.prepare("SELECT id FROM profiles WHERE user_id = ?").get(userId) as
    | { id: number }
    | undefined;

  const suggestedUserIds = new Set<number>();
  const acceptedSentRows = db
    .prepare(
      `SELECT p.user_id FROM interests i
       JOIN profiles p ON p.id = i.receiver_profile_id
       WHERE i.sender_user_id = ? AND i.status = 'accepted'`
    )
    .all(userId) as Array<{ user_id: number }>;
  for (const row of acceptedSentRows) suggestedUserIds.add(Number(row.user_id));

  if (myProfileRow) {
    const acceptedReceivedRows = db
      .prepare(
        `SELECT sender_user_id FROM interests
         WHERE receiver_profile_id = ? AND status = 'accepted'`
      )
      .all(myProfileRow.id) as Array<{ sender_user_id: number }>;
    for (const row of acceptedReceivedRows) suggestedUserIds.add(Number(row.sender_user_id));
  }

  const unlockedRows = db
    .prepare(
      `SELECT p.user_id FROM contact_unlocks c
       JOIN profiles p ON p.id = c.profile_id
       WHERE c.user_id = ?`
    )
    .all(userId) as Array<{ user_id: number }>;
  for (const row of unlockedRows) suggestedUserIds.add(Number(row.user_id));

  const suggestedPeers = Array.from(suggestedUserIds)
    .filter((pid) => pid !== userId && !existingPeerIds.has(pid))
    .map((pid) => {
      const pRow = db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(pid);
      return pRow ? enrichProfileForViewer(db, mapProfileRow(pRow), userId) : null;
    })
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  let activePeerProfile = null;
  let thread: Array<{
    id: number;
    sender_user_id: number;
    receiver_user_id: number;
    body: string;
    is_read: boolean;
    read_at: string | null;
    created_at: string;
  }> = [];

  if (peerUserId > 0 && peerUserId !== userId) {
    const peerRow = db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(peerUserId);
    if (peerRow) {
      activePeerProfile = enrichProfileForViewer(db, mapProfileRow(peerRow), userId);
    }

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
      is_read: Boolean(r.is_read),
      read_at: r.read_at ? String(r.read_at) : null,
      created_at: String(r.created_at),
    }));
  }

  return NextResponse.json({
    conversations,
    suggestedPeers,
    activePeerProfile,
    thread,
    unreadTotal: Number(unreadTotalRow.cnt),
  });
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
  if (Number(receiverUserId) === userId) {
    return NextResponse.json({ error: "Cannot message yourself" }, { status: 400 });
  }

  const db = await ensureDbReady();
  const receiverExists = db.prepare("SELECT id FROM users WHERE id = ?").get(Number(receiverUserId));
  if (!receiverExists) {
    return NextResponse.json({ error: "Recipient not found" }, { status: 404 });
  }

  const res = db
    .prepare(
      "INSERT INTO messages (sender_user_id, receiver_user_id, body, is_read) VALUES (?, ?, ?, 0)"
    )
    .run(userId, Number(receiverUserId), text);

  await persistDb();
  const inserted = db
    .prepare("SELECT * FROM messages WHERE id = ?")
    .get(Number(res.lastInsertRowid)) as Record<string, unknown>;

  return NextResponse.json(
    {
      message: {
        id: Number(inserted.id),
        sender_user_id: Number(inserted.sender_user_id),
        receiver_user_id: Number(inserted.receiver_user_id),
        body: String(inserted.body),
        is_read: Boolean(inserted.is_read),
        read_at: inserted.read_at ? String(inserted.read_at) : null,
        created_at: String(inserted.created_at),
      },
    },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const messageId = Number(url.searchParams.get("id") || "0");
  if (!messageId) {
    return NextResponse.json({ error: "Message id is required" }, { status: 400 });
  }

  const db = await ensureDbReady();
  const res = db
    .prepare("DELETE FROM messages WHERE id = ? AND sender_user_id = ?")
    .run(messageId, userId);

  if (Number(res.changes) > 0) {
    await persistDb();
  }

  return NextResponse.json({ ok: true });
}
