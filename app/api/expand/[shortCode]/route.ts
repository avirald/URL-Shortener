import { NextRequest, NextResponse } from 'next/server';
import { getOriginalUrl } from '@/lib/db-server';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> }
) {
  try {
    const { shortCode } = await params;

    if (!shortCode) {
      return NextResponse.json({ error: 'Short code is required' }, { status: 400 });
    }

    // Get original URL from SQLite database (also increments click count)
    const originalUrl = await getOriginalUrl(shortCode);
    if (!originalUrl) {
      return NextResponse.json({ error: 'URL not found' }, { status: 404 });
    }

    return NextResponse.json({ originalUrl }, { status: 200 });

  } catch (error) {
    console.error("Failed to expand URL:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
