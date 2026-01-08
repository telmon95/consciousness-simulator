'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import ConsciousnessSimulator from '@/components/ConsciousnessSimulator';
import { ThoughtSession } from '@/types/session';
import { SessionManager } from '@/lib/sessionManager';
import { validateShareId } from '@/lib/security';

export default function SharePage() {
  const params = useParams();
  const shareId = params?.shareId as string;
  const [session, setSession] = useState<ThoughtSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shareId) {
      setError('Invalid share link');
      setLoading(false);
      return;
    }

    // Validate share ID format
    if (!validateShareId(shareId)) {
      setError('Invalid share link format');
      setLoading(false);
      return;
    }

    try {
      const sharedSession = SessionManager.getSharedSession(shareId);
      if (!sharedSession) {
        setError('Shared session not found or is no longer public');
      } else {
        setSession(sharedSession);
      }
    } catch (err) {
      console.error('Error loading shared session:', err);
      setError('Failed to load shared session');
    } finally {
      setLoading(false);
    }
  }, [shareId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading shared consciousness...</p>
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Session Not Found</h1>
          <p className="text-gray-400 mb-6">{error || 'This shared session is no longer available.'}</p>
          <a
            href="/"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
          >
            Go Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="fixed top-4 right-4 z-50 bg-black/80 text-white px-4 py-2 rounded-lg backdrop-blur-sm border border-white/20">
        <p className="text-sm">
          Viewing shared session: <span className="font-semibold">{session.title || 'Untitled'}</span>
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Created: {new Date(session.createdAt).toLocaleString()}
        </p>
      </div>
      <ConsciousnessSimulator sessionId={session.id} readOnly={true} />
    </div>
  );
}

