import { NextRequest, NextResponse } from "next/server";

export function GET(request: NextRequest) {
  const token = request.cookies.get("motivo_token")?.value;
  const userCookie = request.cookies.get("motivo_user")?.value;

  if (!token || !userCookie) {
    return NextResponse.json({ user: null });
  }

  try {
    return NextResponse.json({
      user: JSON.parse(userCookie),
    });
  } catch {
    return NextResponse.json({ user: null });
  }
}

export function DELETE() {
  const response = NextResponse.json({ success: true });

  response.cookies.delete("motivo_token");
  response.cookies.delete("motivo_user");

  return response;
}
