'use client';

import { useState, useEffect, useRef } from 'react';
import { ThoughtSession, SessionStats } from '@/types/session';
import { SessionManager } from '@/lib/sessionManager';
import { escapeHtml } from '@/lib/security';
import { getUsername, getRelativeTime, getLocation, getFullDateTime } from '@/lib/sessionUtils';
import { addMockSessionsToStorage } from '@/lib/mockSessions';

export default function TimelineView() {
  const [sessions, setSessions] = useState<ThoughtSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ThoughtSession | null>(null);
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [hoveredSession, setHoveredSession] = useState<string | null>(null);
  const [hoverPosition, setHoverPosition] = useState({ x: 0, y: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [editingSession, setEditingSession] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [showToast, setShowToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [hasLoadedMocks, setHasLoadedMocks] = useState(false);

  useEffect(() => {
    loadSessions();
    
    // Add mock sessions on first load if there are few sessions
    if (!hasLoadedMocks) {
      const existingSessions = SessionManager.getAllSessions();
      if (existingSessions.length < 5) {
        addMockSessionsToStorage(15); // Add 15 mock sessions
        setHasLoadedMocks(true);
        loadSessions(); // Reload to show mocks
      } else {
        setHasLoadedMocks(true);
      }
    }
  }, [hasLoadedMocks]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadSessions = () => {
    try {
      const allSessions = SessionManager.getAllSessions();
      setSessions(allSessions);
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  };

  const handleSelectSession = (session: ThoughtSession) => {
    setSelectedSession(session);
    const sessionStats = SessionManager.calculateStats(session);
    setStats(sessionStats);
    setOpenDropdown(null);
  };

  const handleCreateSession = () => {
    try {
      const newSession = SessionManager.createSession('New Thought Session');
      SessionManager.saveSession(newSession);
      loadSessions();
      setSelectedSession(newSession);
      setStats(SessionManager.calculateStats(newSession));
      showToastMessage('Session created successfully!', 'success');
      // Navigate to simulator with new session
      window.location.href = `/?session=${newSession.id}`;
    } catch (error) {
      console.error('Error creating session:', error);
      showToastMessage('Failed to create session', 'error');
    }
  };

  const handleUpdateSession = (sessionId: string, newTitle: string) => {
    try {
      if (!newTitle.trim()) {
        showToastMessage('Title cannot be empty', 'error');
        return;
      }
      const updated = SessionManager.updateSession(sessionId, { title: newTitle.trim() });
      loadSessions();
      if (selectedSession?.id === sessionId) {
        setSelectedSession(updated);
        setStats(SessionManager.calculateStats(updated));
      }
      setEditingSession(null);
      setEditTitle('');
      setOpenDropdown(null);
      showToastMessage('Session updated successfully!', 'success');
    } catch (error) {
      console.error('Error updating session:', error);
      showToastMessage('Failed to update session', 'error');
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    try {
      SessionManager.deleteSession(sessionId);
      loadSessions();
      if (selectedSession?.id === sessionId) {
        setSelectedSession(null);
        setStats(null);
      }
      setShowDeleteConfirm(null);
      setOpenDropdown(null);
      showToastMessage('Session deleted successfully!', 'success');
    } catch (error) {
      console.error('Error deleting session:', error);
      showToastMessage('Failed to delete session', 'error');
    }
  };

  const showToastMessage = (message: string, type: 'success' | 'error') => {
    setShowToast({ message, type });
    setTimeout(() => setShowToast(null), 3000);
  };

  const startEditing = (session: ThoughtSession) => {
    setEditingSession(session.id);
    setEditTitle(session.title || '');
    setOpenDropdown(null);
  };

  const handleShare = (session: ThoughtSession) => {
    try {
      const shareLink = SessionManager.generateShareLink(session.id);
      navigator.clipboard.writeText(shareLink);
      alert('Share link copied to clipboard!');
      loadSessions();
      setOpenDropdown(null);
    } catch (error) {
      console.error('Error generating share link:', error);
      alert('Failed to generate share link');
    }
  };

  const handleExport = (session: ThoughtSession) => {
    try {
      const json = SessionManager.exportSession(session.id);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `consciousness-session-${session.id}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setOpenDropdown(null);
    } catch (error) {
      console.error('Error exporting session:', error);
      alert('Failed to export session');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8" style={{ backgroundColor: '#000000' }}>
      {/* Toast Notification */}
      {showToast && (
        <div className={`fixed top-20 right-4 z-[100] px-6 py-4 rounded-lg shadow-xl border-2 animate-slide-up ${
          showToast.type === 'success' 
            ? 'bg-emerald-500 border-emerald-600 text-white' 
            : 'bg-rose-500 border-rose-600 text-white'
        }`}>
          <div className="font-semibold">{showToast.message}</div>
        </div>
      )}
      
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-10 animate-slide-up">
          <div>
            <h1 className="text-5xl font-extrabold mb-3 bg-gradient-to-r from-indigo-300 via-purple-300 to-blue-300 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(99,102,241,0.7)]">
              Your Consciousness Timeline
            </h1>
            <p className="text-slate-200 text-lg font-medium">
              Explore your past thought sessions
            </p>
            <div className="mt-2 flex items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,1)]"></span>
                <span>Create</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-blue-400 rounded-full shadow-[0_0_8px_rgba(96,165,250,1)]"></span>
                <span>Edit</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-rose-400 rounded-full shadow-[0_0_8px_rgba(251,113,133,1)]"></span>
                <span>Delete</span>
              </span>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleCreateSession}
              className="px-5 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(99,102,241,0.5)] hover:shadow-[0_0_30px_rgba(99,102,241,0.8)] border border-indigo-400/50 text-sm transform hover:scale-105"
            >
              <span className="flex items-center gap-2">
                <span>+</span>
                <span>New Session</span>
              </span>
            </button>
            <button
              onClick={() => {
                addMockSessionsToStorage(10);
                loadSessions();
                showToastMessage('Mock posts added!', 'success');
              }}
              className="px-5 py-3 bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-400 hover:to-cyan-500 text-white font-bold rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(20,184,166,0.5)] hover:shadow-[0_0_30px_rgba(20,184,166,0.8)] border border-teal-400/50 text-sm transform hover:scale-105"
            >
              <span className="flex items-center gap-2">
                <span>+</span>
                <span>Add Mock Posts</span>
              </span>
            </button>
          </div>
        </div>
        
        <div className="space-y-6">
          {sessions.length === 0 ? (
            <div className="border-2 border-indigo-400/70 p-8 rounded-xl text-center shadow-2xl backdrop-blur-sm" style={{ backgroundColor: '#0a0a0a' }}>
              <p className="text-slate-100 text-lg font-medium">No sessions yet. Start adding thoughts to create your timeline!</p>
            </div>
          ) : (
            sessions.map((session) => {
              const username = getUsername(session);
              const relativeTime = getRelativeTime(session.createdAt);
              const fullTime = getFullDateTime(session.createdAt);
              const location = getLocation(session);
              
              const sessionStats = SessionManager.calculateStats(session);
              const sampleThoughts = session.thoughts.slice(0, 3);
              
              return (
                <div
                  key={session.id}
                  className={`border-2 rounded-2xl transition-all duration-300 hover:border-indigo-400 hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] transform hover:scale-[1.01] cursor-pointer relative mb-4 shadow-2xl ${
                    selectedSession?.id === session.id 
                      ? 'border-indigo-400 shadow-[0_0_50px_rgba(99,102,241,0.8)] scale-[1.01] ring-2 ring-indigo-400/70' 
                      : 'border-slate-800'
                  }`}
                  style={{ backgroundColor: '#0a0a0a' }}
                  onClick={() => handleSelectSession(session)}
                  onMouseEnter={(e) => {
                    setHoveredSession(session.id);
                    setHoverPosition({ x: e.clientX, y: e.clientY });
                  }}
                  onMouseMove={(e) => {
                    if (hoveredSession === session.id) {
                      setHoverPosition({ x: e.clientX, y: e.clientY });
                    }
                  }}
                  onMouseLeave={() => setHoveredSession(null)}
                >
                  {/* Social Media Post Style Header */}
                  <div className="p-5 pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        {/* Avatar */}
                        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-300 via-purple-300 to-blue-300 flex items-center justify-center text-slate-900 font-bold text-xl shadow-[0_0_20px_rgba(99,102,241,0.8)] ring-2 ring-indigo-300/60">
                          {username.charAt(1).toUpperCase()}
                        </div>
                        
                        {/* User Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-indigo-200 text-lg">{username}</span>
                            {session.isPublic && (
                              <span className="text-xs bg-emerald-500/40 text-emerald-200 px-3 py-1 rounded-full border border-emerald-400/60 font-semibold shadow-[0_0_15px_rgba(52,211,153,0.5)]">
                                Public
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5 font-medium">
                            <span>{relativeTime}</span>
                            <span>·</span>
                            <span title={fullTime} className="text-slate-200">{fullTime}</span>
                            <span>·</span>
                            <span className="flex items-center gap-1">
                            <span>{location}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Dropdown Menu */}
                      <div 
                        className="relative" 
                        onClick={(e) => e.stopPropagation()}
                        ref={openDropdown === session.id ? dropdownRef : null}
                      >
                        <button
                          onClick={() => setOpenDropdown(openDropdown === session.id ? null : session.id)}
                          className="px-4 py-2 bg-slate-700/90 text-indigo-300 hover:bg-slate-600 hover:text-indigo-200 rounded-lg transition-all border-2 border-indigo-400/50 hover:border-indigo-400 font-bold text-xl shadow-lg hover:shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                          title="Menu"
                        >
                          ⋯
                        </button>
                        
                        {openDropdown === session.id && (
                          <div className="absolute right-0 mt-2 w-56 border-2 border-slate-700 rounded-lg shadow-2xl z-50 overflow-hidden transform -translate-x-full backdrop-blur-md" style={{ backgroundColor: '#0f0f0f' }}>
                            <div className="py-2">
                              <button
                                onClick={() => startEditing(session)}
                                className="w-full text-left px-5 py-3 text-blue-400 hover:bg-slate-700 hover:text-blue-300 transition-colors flex items-center gap-3 text-base font-medium"
                              >
                                <span>Edit Title</span>
                              </button>
                              {session.isPublic && (
                                <button
                                  onClick={() => handleShare(session)}
                                  className="w-full text-left px-5 py-3 text-emerald-400 hover:bg-slate-700 hover:text-emerald-300 transition-colors flex items-center gap-3 text-base font-medium"
                                >
                                  <span>Copy Share Link</span>
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  if (!session.isPublic) {
                                    handleShare(session);
                                  } else {
                                    handleExport(session);
                                  }
                                }}
                                className="w-full text-left px-5 py-3 text-indigo-400 hover:bg-slate-700 hover:text-indigo-300 transition-colors flex items-center gap-3 text-base font-medium"
                              >
                                <span>{session.isPublic ? 'Export' : 'Share & Export'}</span>
                              </button>
                              {!session.isPublic && (
                                <button
                                  onClick={() => handleExport(session)}
                                  className="w-full text-left px-5 py-3 text-indigo-400 hover:bg-slate-700 hover:text-indigo-300 transition-colors flex items-center gap-3 text-base font-medium"
                                >
                                  <span>Export Only</span>
                                </button>
                              )}
                              <div className="border-t border-slate-600/70 my-2 mx-3"></div>
                              <button
                                onClick={() => setShowDeleteConfirm(session.id)}
                                className="w-full text-left px-5 py-3 text-rose-400 hover:bg-slate-700 hover:text-rose-300 transition-colors flex items-center gap-3 text-base font-medium"
                              >
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Post Content */}
                  <div className="px-5 pb-4">
                    {editingSession === session.id ? (
                      <div className="mb-2">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleUpdateSession(session.id, editTitle);
                            } else if (e.key === 'Escape') {
                              setEditingSession(null);
                              setEditTitle('');
                            }
                          }}
                          className="w-full bg-slate-800 text-slate-100 p-2 rounded-lg border-2 border-indigo-400 focus:border-indigo-400 focus:outline-none text-lg font-semibold shadow-lg"
                          autoFocus
                        />
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={() => handleUpdateSession(session.id, editTitle)}
                            className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg text-sm transition-colors shadow-md"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => {
                              setEditingSession(null);
                              setEditTitle('');
                            }}
                            className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold rounded-lg text-sm transition-colors shadow-lg"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-xl font-bold mb-3 text-white flex-1 leading-tight drop-shadow-[0_0_5px_rgba(255,255,255,0.3)]">
                          {escapeHtml(session.title || 'Untitled Thought Session')}
                        </h3>
                        {/* Quick Delete Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowDeleteConfirm(session.id);
                          }}
                          className="px-3 py-1.5 bg-rose-500/40 hover:bg-rose-500/50 text-rose-200 hover:text-rose-100 rounded-lg transition-all border border-rose-400/60 hover:border-rose-400 text-sm font-semibold shadow-lg"
                          title="Delete session"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                    <div className="flex items-center gap-6 text-sm font-semibold">
                      <span className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/40 rounded-lg border border-indigo-400/60 shadow-lg">
                        <span className="text-indigo-200 font-bold">{session.thoughts.length}</span>
                        <span className="text-indigo-100">thought{session.thoughts.length !== 1 ? 's' : ''}</span>
                      </span>
                      <span className="flex items-center gap-2 px-3 py-1.5 bg-teal-500/40 rounded-lg border border-teal-400/60 shadow-lg">
                        <span className="text-teal-200">{Math.round((session.updatedAt - session.createdAt) / 1000)}s</span>
                        <span className="text-teal-100">duration</span>
                      </span>
                    </div>
                  </div>

                  {/* Hover Preview Card */}
                  {hoveredSession === session.id && (
                    <div
                      className="fixed z-[70] border-2 border-indigo-400/90 rounded-lg shadow-2xl backdrop-blur-md pointer-events-none"
                      style={{
                        left: `${Math.min(hoverPosition.x + 20, window.innerWidth - 400)}px`,
                        top: `${Math.min(hoverPosition.y + 20, window.innerHeight - 300)}px`,
                        width: '380px',
                        maxHeight: '400px',
                        overflowY: 'auto',
                        backgroundColor: '#0f0f0f'
                      }}
                    >
                      <div className="p-4">
                        {/* Sample Thoughts */}
                        {sampleThoughts.length > 0 && (
                          <div>
                            <div className="text-xs font-semibold text-indigo-300 mb-2">
                              Sample Thoughts ({sampleThoughts.length} of {session.thoughts.length})
                            </div>
                            <div className="space-y-2">
                              {sampleThoughts.map((thought, idx) => (
                                <div
                                  key={thought.id}
                                  className="bg-indigo-500/30 border border-indigo-400/60 rounded p-2 text-xs"
                                >
                                  <div className="text-slate-200 mb-1 line-clamp-2 font-medium">
                                    {escapeHtml(thought.text)}
                                  </div>
                                  <div className="flex items-center gap-2 text-xs text-slate-400">
                                    <span>C:{(thought.emotion.curiosity * 100).toFixed(0)}%</span>
                                    <span>F:{(thought.emotion.fear * 100).toFixed(0)}%</span>
                                    <span>J:{(thought.emotion.joy * 100).toFixed(0)}%</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Emotional Profile Preview */}
                        <div className="mt-4 pt-3 border-t border-slate-600/70">
                          <div className="text-xs font-semibold text-indigo-200 mb-2">Emotional Profile</div>
                          <div className="space-y-1.5">
                            <div>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-slate-200">Curiosity</span>
                                <span className="text-indigo-200 font-semibold">{(sessionStats.averageEmotion.curiosity * 100).toFixed(0)}%</span>
                              </div>
                              <div className="w-full bg-slate-800/90 rounded-full h-2">
                                <div
                                  className="bg-indigo-500 h-2 rounded-full"
                                  style={{ width: `${sessionStats.averageEmotion.curiosity * 100}%` }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-slate-200">Fear</span>
                                <span className="text-rose-200 font-semibold">{(sessionStats.averageEmotion.fear * 100).toFixed(0)}%</span>
                              </div>
                              <div className="w-full bg-slate-800/90 rounded-full h-2">
                                <div
                                  className="bg-rose-500 h-2 rounded-full"
                                  style={{ width: `${sessionStats.averageEmotion.fear * 100}%` }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-slate-200">Joy</span>
                                <span className="text-emerald-200 font-semibold">{(sessionStats.averageEmotion.joy * 100).toFixed(0)}%</span>
                              </div>
                              <div className="w-full bg-slate-800/90 rounded-full h-2">
                                <div
                                  className="bg-emerald-500 h-2 rounded-full"
                                  style={{ width: `${sessionStats.averageEmotion.joy * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Click hint */}
                        <div className="mt-3 pt-3 border-t border-slate-600/70 text-center">
                          <div className="text-xs text-slate-300 italic">
                            Click to view full details
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Delete Confirmation */}
                  {showDeleteConfirm === session.id && (
                    <div className="mx-4 mb-4 p-4 bg-rose-500/30 border-2 border-rose-400/60 rounded-lg shadow-xl">
                      <p className="text-sm mb-3 text-rose-100 font-medium">Are you sure you want to delete this session?</p>
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSession(session.id);
                          }}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold transition-colors shadow-lg"
                        >
                          Confirm Delete
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowDeleteConfirm(null);
                          }}
                          className="px-4 py-2 bg-slate-600 hover:bg-slate-500 text-slate-100 rounded-lg font-semibold transition-colors border border-slate-500 shadow-lg"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Session Stats Sidebar */}
        {selectedSession && stats && (
          <div className="fixed right-4 top-20 w-80 backdrop-blur-md border-2 border-indigo-400/70 p-6 rounded-xl shadow-2xl max-h-[calc(100vh-120px)] overflow-y-auto" style={{ backgroundColor: '#0a0a0a' }}>
            <h2 className="text-2xl font-semibold mb-4 bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(99,102,241,0.5)]">Session Stats</h2>
            
            <div className="space-y-4">
              <div>
                <div className="text-sm text-slate-300 mb-1 font-medium">Total Thoughts</div>
                <div className="text-2xl font-bold text-indigo-300">{stats.totalThoughts}</div>
              </div>
              
              <div>
                <div className="text-sm text-slate-300 mb-1 font-medium">Dominant Emotion</div>
                <div className="text-xl font-semibold capitalize text-indigo-200">{stats.dominantEmotion}</div>
              </div>
              
              <div>
                <div className="text-sm text-slate-300 mb-2 font-medium">Emotional Profile</div>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-xs mb-1 text-slate-300">
                      <span>Curiosity</span>
                      <span className="font-semibold text-indigo-300">{Math.round(stats.averageEmotion.curiosity * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-3">
                      <div
                        className="bg-indigo-500 h-3 rounded-full"
                        style={{ width: `${stats.averageEmotion.curiosity * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1 text-slate-300">
                      <span>Fear</span>
                      <span className="font-semibold text-rose-300">{Math.round(stats.averageEmotion.fear * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-3">
                      <div
                        className="bg-rose-500 h-3 rounded-full"
                        style={{ width: `${stats.averageEmotion.fear * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1 text-slate-300">
                      <span>Joy</span>
                      <span className="font-semibold text-emerald-300">{Math.round(stats.averageEmotion.joy * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-3">
                      <div
                        className="bg-emerald-500 h-3 rounded-full"
                        style={{ width: `${stats.averageEmotion.joy * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <div className="text-sm text-slate-300 mb-1 font-medium">Duration</div>
                <div className="text-lg text-indigo-200 font-semibold">{Math.round(stats.duration)}s</div>
              </div>
              
              <div>
                <div className="text-sm text-slate-300 mb-1 font-medium">Thought Velocity</div>
                <div className="text-lg text-indigo-200 font-semibold">{stats.thoughtVelocity.toFixed(1)} thoughts/min</div>
              </div>
              
              <div>
                <div className="text-sm text-slate-300 mb-1 font-medium">Merges</div>
                <div className="text-lg text-indigo-200 font-semibold">{stats.mergeCount}</div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-600/70">
              <button
                onClick={() => {
                  window.location.href = `/?session=${selectedSession.id}`;
                }}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold px-4 py-3 rounded-lg transition-all shadow-lg hover:shadow-xl"
              >
                View in Simulator
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
