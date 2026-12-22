import { NextRequest, NextResponse } from "next/server";

type Context = {
  params: Promise<{ path: string[] }>;
};

async function handler(request: NextRequest, context: Context) {
  const { path } = await context.params;

  const gateway =
    process.env.API_URL || "http://localhost:4000";

  const endpoint = path.map(encodeURIComponent).join("/");

  const token = request.cookies.get("motivo_token")?.value;

  const headers = new Headers();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const contentType = request.headers.get("Content-Type");

  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  const method = request.method;

  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.text();

  let response: Response;

  try {
    response = await fetch(
      `${gateway}/api/${endpoint}${request.nextUrl.search}`,
      {
        method,
        headers,
        body,
        cache: "no-store",
        signal: request.signal,
      },
    );
  } catch {
    return NextResponse.json(
      { message: "MOTIVO API Gateway unavailable" },
      { status: 502 },
    );
  }

  if (
    endpoint === "auth/login" &&
    method === "POST" &&
    response.ok
  ) {
    const data = await response.json();

    if (
      typeof data.access_token !== "string" ||
      !data.user
    ) {
      return NextResponse.json(
        { message: "Invalid authentication response" },
        { status: 502 },
      );
    }

    const result = NextResponse.json({
      user: data.user,
    });

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 3600,
    };

    result.cookies.set(
      "motivo_token",
      data.access_token,
      cookieOptions,
    );

    result.cookies.set(
      "motivo_user",
      JSON.stringify(data.user),
      cookieOptions,
    );

    return result;
  }

  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type":
        response.headers.get("Content-Type") ||
        "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export {
  handler as GET,
  handler as POST,
  handler as PATCH,
  handler as PUT,
  handler as DELETE,
};
