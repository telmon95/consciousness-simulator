import { Thought, Emotion } from './thought';

export interface Connection {
  from: string; // thought id
  to: string; // thought id
  strength: number; // 0-1
  timestamp: number;
}

export interface SessionSnapshot {
  timestamp: number;
  thoughts: Thought[];
  connections: Connection[];
  cameraPosition?: {
    x: number;
    y: number;
    z: number;
  };
}

export interface ThoughtSession {
  id: string;
  userId?: string; // Optional for anonymous
  username?: string; // Display name
  title?: string;
  createdAt: number; // Timestamp
  updatedAt: number; // Last update timestamp
  thoughts: Thought[];
  snapshot?: SessionSnapshot;
  isPublic: boolean;
  shareId?: string; // For public sharing
  tags?: string[]; // For organization
  location?: string; // Location string
}

export interface SessionStats {
  totalThoughts: number;
  averageEmotion: Emotion;
  dominantEmotion: 'curiosity' | 'fear' | 'joy';
  thoughtVelocity: number; // Thoughts per minute
  mergeCount: number;
  duration: number; // Session duration in seconds
}

