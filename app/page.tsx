'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ConsciousnessSimulator from '@/components/ConsciousnessSimulator';
import TimelineView from '@/components/TimelineView';

function HomeContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams?.get('session');
  const [view, setView] = useState<'simulator' | 'timeline'>('simulator');
  const [mounted, setMounted] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    setMounted(true);
    // If session ID in URL, show simulator
    if (sessionId) {
      setView('simulator');
    }

    // Show splash screen for 1.5 seconds, then fade out over 0.5 seconds
    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, 1500);

    const hideTimer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [sessionId]);

  if (!mounted) {
    return (
      <div className="min-h-screen text-white flex items-center justify-center" style={{ backgroundColor: '#000000' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <>
      {/* Enhanced Splash Screen */}
      {showSplash && (
        <div className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-700 ${
          fadeOut ? 'opacity-0' : 'opacity-100'
        }`} style={{ backgroundColor: '#000000' }}>
          <div className="relative">
            <div className={`text-7xl font-extrabold bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 bg-clip-text text-transparent transition-all duration-700 ${
              fadeOut ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
            }`}>
              Consciousness Journal
            </div>
            <div className={`absolute inset-0 blur-2xl bg-gradient-to-r from-indigo-400 via-purple-400 to-blue-400 opacity-20 -z-10 transition-all duration-700 ${
              fadeOut ? 'opacity-0' : 'opacity-20'
            }`}></div>
          </div>
        </div>
      )}

      {/* Enhanced Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b-2 border-slate-800/90 p-4 shadow-xl animate-slide-up" style={{ backgroundColor: '#000000' }}>
        <div className="max-w-7xl mx-auto flex justify-end items-center">
          <div className="flex gap-3">
            <button
              onClick={() => setView('simulator')}
              className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 transform hover:scale-105 ${
                view === 'simulator' 
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-[0_0_20px_rgba(99,102,241,0.6)] border-2 border-indigo-400' 
                  : 'bg-slate-700/80 text-slate-200 hover:bg-slate-600 border-2 border-slate-600 hover:border-slate-500'
              }`}
            >
              Simulator
            </button>
            <button
              onClick={() => setView('timeline')}
              className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 transform hover:scale-105 ${
                view === 'timeline' 
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-[0_0_20px_rgba(99,102,241,0.6)] border-2 border-indigo-400' 
                  : 'bg-slate-700/80 text-slate-200 hover:bg-slate-600 border-2 border-slate-600 hover:border-slate-500'
              }`}
            >
              Timeline
            </button>
          </div>
        </div>
      </nav>

      <div className="pt-16">
        {view === 'simulator' ? (
          <ConsciousnessSimulator sessionId={sessionId || undefined} />
        ) : (
          <TimelineView />
        )}
      </div>
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen text-white flex items-center justify-center" style={{ backgroundColor: '#000000' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
