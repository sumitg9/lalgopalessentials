import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateEnvironment } from "@/lib/env-validator";

export const dynamic = "force-dynamic";

export async function GET() {
  const startTime = Date.now();
  const envCheck = validateEnvironment();

  let dbStatus = "unknown";
  let dbLatencyMs = 0;

  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - dbStart;
    dbStatus = "connected";
  } catch (err: any) {
    dbStatus = "disconnected";
  }

  const isHealthy = dbStatus === "connected" && envCheck.isValid;
  const totalResponseTimeMs = Date.now() - startTime;

  return NextResponse.json(
    {
      status: isHealthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      uptimeSeconds: Math.floor(process.uptime()),
      services: {
        database: {
          status: dbStatus,
          latencyMs: dbLatencyMs,
        },
        environment: {
          valid: envCheck.isValid,
          missingVariablesCount: envCheck.missingVariables.length,
        },
      },
      responseTimeMs: totalResponseTimeMs,
    },
    {
      status: isHealthy ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
