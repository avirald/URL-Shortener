import { NextRequest, NextResponse } from 'next/server';
import { createShortUrl } from '@/lib/db-server';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    // Basic URL validation
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'A valid URL is required.' }, { status: 400 });
    }

    // Validate URL format
    let urlObj;
    try {
      urlObj = new URL(url);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format.' }, { status: 400 });
    }

    // Validate protocol - only allow http and https
    const urlProtocol = urlObj.protocol.toLowerCase();
    if (urlProtocol !== 'http:' && urlProtocol !== 'https:') {
      return NextResponse.json({ error: 'Invalid URL format.' }, { status: 400 });
    }

    // Create shortened URL using SQLite database
    const shortCode = createShortUrl(url);

    // Determine base URL with security validation
    let baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

    if (!baseUrl) {
      // Only allow header-based construction in non-production environments
      if (process.env.NODE_ENV === 'production') {
        console.error('NEXT_PUBLIC_BASE_URL is required in production');
        return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
      }

      // Validate host header against allowlist for development
      const host = req.headers.get('host');
      const allowedHosts = ['localhost:3000', '127.0.0.1:3000', 'localhost', '127.0.0.1'];

      if (!host || !allowedHosts.includes(host)) {
        console.error('Invalid or unsafe host header:', host);
        return NextResponse.json({ error: 'Invalid host' }, { status: 500 });
      }

      // Normalize protocol - only trust explicit known values
      const forwardedProto = req.headers.get('x-forwarded-proto');
      let protocol: string;

      if (forwardedProto === 'https') {
        protocol = 'https';
      } else if (forwardedProto === 'http' || host.includes('localhost') || host.includes('127.0.0.1')) {
        protocol = 'http';
      } else {
        console.error('Unable to determine safe protocol');
        return NextResponse.json({ error: 'Protocol validation failed' }, { status: 500 });
      }

      baseUrl = `${protocol}://${host}`;
    }

    const shortUrl = `${baseUrl}/${shortCode}`;

    return NextResponse.json({ shortUrl }, { status: 201 });

  } catch (error) {
    console.error("Failed to shorten URL:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
