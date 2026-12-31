import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'console',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    framework: 'Next.js 16',
  });
}
