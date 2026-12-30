import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const API_BASE_URL = (process.env.API_BASE_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

export async function GET() {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, { cache: "no-store" });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { status: "offline", detail: "FastAPI backend is unreachable." },
      { status: 503 }
    );
  }
}

