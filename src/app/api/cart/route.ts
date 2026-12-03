import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { resolveOwnerKey } from "@/lib/auth";
import { getCartSnapshot } from "@/lib/cart";

export async function GET(request: NextRequest) {
  const ownerKey = resolveOwnerKey(request);
  return NextResponse.json(getCartSnapshot(ownerKey));
}

export async function DELETE(request: NextRequest) {
  const ownerKey = resolveOwnerKey(request);
  const db = getDb();
  db.prepare("DELETE FROM cart_items WHERE owner_key = ?").run(ownerKey);

  return NextResponse.json({
    items: [],
    cartCount: 0,
    cartTotal: 0,
  });
}
