import { ThoughtSession, Connection, SessionStats } from '@/types/session';
import { Thought, Emotion } from '@/types/thought';
import { generateSecureId, validateSessionId, validateShareId } from './security';

export class SessionManager {
  private static STORAGE_KEY = 'consciousness-sessions';
  private static CURRENT_SESSION_KEY = 'current-session';
  private static MAX_SESSIONS = 100; // Prevent storage bloat

  static createSession(title?: string): ThoughtSession {
    return {
      id: generateSecureId('session'),
      title: title?.trim() || undefined,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      thoughts: [],
      isPublic: false,
    };
  }

  static getCurrentSession(): ThoughtSession | null {
    try {
      const saved = localStorage.getItem(this.CURRENT_SESSION_KEY);
      if (!saved) return null;
      
      const session = JSON.parse(saved);
      if (!this.validateSession(session)) return null;
      
      return session;
    } catch (error) {
      console.error('Error loading current session:', error);
      return null;
    }
  }

  static setCurrentSession(session: ThoughtSession): void {
    if (!this.validateSession(session)) {
      throw new Error('Invalid session data');
    }
    
    try {
      localStorage.setItem(this.CURRENT_SESSION_KEY, JSON.stringify(session));
    } catch (error) {
      console.error('Error saving current session:', error);
      throw new Error('Failed to save session (storage may be full)');
    }
  }

  static saveSession(session: ThoughtSession): void {
    if (!this.validateSession(session)) {
      throw new Error('Invalid session data');
    }

    try {
      session.updatedAt = Date.now();
      const sessions = this.getAllSessions();
      const index = sessions.findIndex(s => s.id === session.id);
      
      if (index >= 0) {
        sessions[index] = session;
      } else {
        // Limit total sessions to prevent storage issues
        if (sessions.length >= this.MAX_SESSIONS) {
          // Remove oldest session
          sessions.sort((a, b) => a.createdAt - b.createdAt);
          sessions.shift();
        }
        sessions.push(session);
      }
      
      // Sort by updatedAt descending
      sessions.sort((a, b) => b.updatedAt - a.updatedAt);
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(sessions));
      this.setCurrentSession(session);
    } catch (error) {
      console.error('Error saving session:', error);
      throw new Error('Failed to save session');
    }
  }

  static getAllSessions(): ThoughtSession[] {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (!saved) return [];
      
      const sessions = JSON.parse(saved);
      if (!Array.isArray(sessions)) return [];
      
      // Validate and filter invalid sessions
      return sessions.filter(s => this.validateSession(s));
    } catch (error) {
      console.error('Error loading sessions:', error);
      return [];
    }
  }

  static getSession(sessionId: string): ThoughtSession | null {
    if (!validateSessionId(sessionId)) {
      return null;
    }
    
    const sessions = this.getAllSessions();
    return sessions.find(s => s.id === sessionId) || null;
  }

  static getSharedSession(shareId: string): ThoughtSession | null {
    if (!validateShareId(shareId)) {
      return null;
    }
    
    const sessions = this.getAllSessions();
    const session = sessions.find(s => s.shareId === shareId && s.isPublic);
    return session || null;
  }

  static addThoughtToSession(sessionId: string, thought: Thought): void {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    thought.sessionId = sessionId;
    thought.createdAt = Date.now();
    session.thoughts.push(thought);
    this.saveSession(session);
  }

  static createSnapshot(sessionId: string, connections: Connection[] = []): void {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    session.snapshot = {
      timestamp: Date.now(),
      thoughts: session.thoughts.map(t => ({ ...t })), // Deep copy
      connections: connections.map(c => ({ ...c })), // Deep copy
    };
    
    this.saveSession(session);
  }

  static generateShareLink(sessionId: string): string {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    if (!session.shareId) {
      session.shareId = generateSecureId('share');
    }
    
    session.isPublic = true;
    this.saveSession(session);
    
    return `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${session.shareId}`;
  }

  static updateSession(sessionId: string, updates: Partial<ThoughtSession>): ThoughtSession {
    if (!validateSessionId(sessionId)) {
      throw new Error('Invalid session ID');
    }
    
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    const updatedSession: ThoughtSession = {
      ...session,
      ...updates,
      id: session.id, // Prevent ID changes
      createdAt: session.createdAt, // Prevent creation date changes
      updatedAt: Date.now(),
    };
    
    if (!this.validateSession(updatedSession)) {
      throw new Error('Invalid session data');
    }
    
    this.saveSession(updatedSession);
    return updatedSession;
  }

  static deleteSession(sessionId: string): void {
    if (!validateSessionId(sessionId)) {
      throw new Error('Invalid session ID');
    }
    
    const sessions = this.getAllSessions();
    const filtered = sessions.filter(s => s.id !== sessionId);
    
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
    
    // Clear current session if it was deleted
    const current = this.getCurrentSession();
    if (current && current.id === sessionId) {
      localStorage.removeItem(this.CURRENT_SESSION_KEY);
    }
  }

  static calculateStats(session: ThoughtSession): SessionStats {
    const thoughts = session.thoughts;
    if (thoughts.length === 0) {
      return {
        totalThoughts: 0,
        averageEmotion: { curiosity: 0, fear: 0, joy: 0 },
        dominantEmotion: 'curiosity',
        thoughtVelocity: 0,
        mergeCount: 0,
        duration: 0,
      };
    }

    // Calculate average emotions
    const avgEmotion: Emotion = {
      curiosity: thoughts.reduce((sum, t) => sum + t.emotion.curiosity, 0) / thoughts.length,
      fear: thoughts.reduce((sum, t) => sum + t.emotion.fear, 0) / thoughts.length,
      joy: thoughts.reduce((sum, t) => sum + t.emotion.joy, 0) / thoughts.length,
    };

    // Find dominant emotion
    const dominant = 
      avgEmotion.curiosity > avgEmotion.fear && avgEmotion.curiosity > avgEmotion.joy ? 'curiosity' :
      avgEmotion.fear > avgEmotion.joy ? 'fear' : 'joy';

    // Calculate thought velocity (thoughts per minute)
    const duration = (session.updatedAt - session.createdAt) / 1000 / 60; // minutes
    const thoughtVelocity = duration > 0 ? thoughts.length / duration : 0;

    // Count merges (thoughts with merged IDs)
    const mergeCount = thoughts.filter(t => t.id.includes('-')).length;

    return {
      totalThoughts: thoughts.length,
      averageEmotion: avgEmotion,
      dominantEmotion: dominant,
      thoughtVelocity,
      mergeCount,
      duration: (session.updatedAt - session.createdAt) / 1000,
    };
  }

  private static validateSession(session: any): session is ThoughtSession {
    if (!session || typeof session !== 'object') return false;
    if (!validateSessionId(session.id)) return false;
    if (typeof session.createdAt !== 'number') return false;
    if (typeof session.updatedAt !== 'number') return false;
    if (typeof session.isPublic !== 'boolean') return false;
    if (!Array.isArray(session.thoughts)) return false;
    return true;
  }

  static exportSession(sessionId: string): string {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Remove sensitive data before export
    const exportData = {
      ...session,
      userId: undefined, // Don't export user IDs
    };
    
    return JSON.stringify(exportData, null, 2);
  }

  static importSession(jsonData: string): ThoughtSession {
    try {
      const data = JSON.parse(jsonData);
      
      // Create new session with imported data
      const session: ThoughtSession = {
        id: generateSecureId('session'),
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        thoughts: data.thoughts || [],
        isPublic: false, // Imported sessions are private by default
        title: data.title ? `${data.title} (Imported)` : 'Imported Session',
      };
      
      // Validate and sanitize thoughts
      session.thoughts = session.thoughts.map(t => ({
        ...t,
        id: generateSecureId('thought'), // Generate new IDs
        sessionId: session.id,
      }));
      
      if (!this.validateSession(session)) {
        throw new Error('Invalid session data');
      }
      
      return session;
    } catch (error) {
      throw new Error('Failed to import session: Invalid JSON');
    }
  }
}

