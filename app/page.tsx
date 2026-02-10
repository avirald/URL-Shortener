'use client';

import { useState, FormEvent, useEffect } from 'react';
import Image from 'next/image';
import { LuLink2 } from "react-icons/lu";

export default function HomePage() {
  const [url, setUrl] = useState('');
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setShortUrl(null);
    setCopied(false);

    try {
      const response = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      setShortUrl(data.shortUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (shortUrl && isClient) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(shortUrl);
        } else {
          // Fallback for older browsers or non-secure contexts
          const textArea = document.createElement('textarea');
          textArea.value = shortUrl;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch (err) {
        console.error('Failed to copy URL:', err);
        setError('Failed to copy URL to clipboard');
      }
    }
  };

  return (
    <main className="flex  px-10 justify-center min-h-screen bg-[#E2E1F8]">
      <div className="w-full max-w-2xl p-8 space-y-6">
        <div className="flex flex-col items-center space-y-4">
          <Image
            src="/images/fly_hero.svg"
            alt="URL Shortener Hero"
            width={200}
            height={200}
            className="w-55 h-55 "
          />
          <h1 className="text-3xl font-bold text-center text-gray-800">Go Url</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="url-input" className="sr-only">
            Enter URL to shorten
          </label>
          <div className='group h-15 w-full px-4 py-2 text-lg flex items-center space-x-2
              text-gray-700 bg-gray-100 border-2 border-gray-200 rounded-xl focus-within:rounded-3xl transition-all duration-200
              focus-within:border-[#8683FF]/0
              focus-within:bg-white focus-within:ring-4 focus-within:ring-[#8683FF]/20'>
            <LuLink2 className='rotate-135 text-2xl text-gray-500 group-focus-within:text-[#8683FF] transition-colors' />
            <input
              id="url-input"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/very-long-url"
              required
              aria-describedby={error ? "error-message" : undefined}
              className="w-full bg-transparent focus:outline-none placeholder:text-gray-400"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full  px-4 py-3 text-white bg-[#8683FF] rounded-xl hover:bg-[#322FB5] focus:outline-none focus:ring-4 focus:ring-white disabled:bg-blue-300 transition-all duration-150 font-semibold"
          >
            {isLoading ? 'Shortening...' : 'Shorten'}
          </button>
        </form>

        {error && (
          <div
            id="error-message"
            role="alert"
            className="p-3 mt-4 text-red-800 bg-red-100 border border-red-400 rounded-lg"
          >
            {error}
          </div>
        )}

        {shortUrl && (
          <div className="mt-4 p-4 space-y-3 bg-[#ffffff]/30 border border-gray-200 rounded-xl">
            <p className="text-lg font-semibold text-gray-800">Your shortened URL</p>
            <div className="flex items-center justify-between p-3 bg-white border rounded-xl">
              <a href={shortUrl} target="_blank" rel="noopener noreferrer" className="text-black hover:underline text-lg">
                {shortUrl}
              </a>
              <button
                onClick={handleCopy}
                disabled={!isClient}
                aria-label={copied ? 'URL copied to clipboard' : 'Copy URL to clipboard'}
                className="px-4 py-2 text-sm font-semibold text-white bg-gray-700 rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}