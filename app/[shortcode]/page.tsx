'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

function isValidUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url);
    // Only allow http and https protocols (prevents javascript:, data:, etc.)
    return ['http:', 'https:'].includes(parsedUrl.protocol);
  } catch {
    return false;
  }
}

export default function RedirectPage() {
  const params = useParams();
  const router = useRouter();
  const shortCode = params.shortcode as string;

  useEffect(() => {
    const redirect = async () => {
      if (!shortCode) {
        router.push('/');
        return;
      }

      try {
        const response = await fetch(`/api/expand/${shortCode}`);
        const data = await response.json();

        if (response.ok && data.originalUrl) {
          if (isValidUrl(data.originalUrl)) {
            window.location.href = data.originalUrl;
          } else {
            router.push('/');
          }
        } else {
          router.push('/');
        }
      } catch {
        router.push('/');
      }
    };

    redirect();
  }, [shortCode, router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#E2E1F8]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#8683FF] mx-auto mb-4"></div>
        <p className="text-gray-600">Redirecting...</p>
      </div>
    </div>
  );
}
