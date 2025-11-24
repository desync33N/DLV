import { logout } from "@/services/auth-service";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  // This endpoint is no longer used for creating sessions.
  // Session creation is handled by the login/signup server actions.
  return NextResponse.json({ success: false, error: 'Method not allowed' }, { status: 405 });
}

export async function DELETE() {
  try {
    await logout();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: 'Failed to log out' }, { status: 500 });
  }
}
