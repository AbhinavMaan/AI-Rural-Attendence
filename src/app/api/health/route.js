import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'online',
    service: 'Student Attendance Next.js Server',
    server_time: new Date().toISOString(),
    version: '2.0.0'
  });
}
