import { ThoughtSession } from '@/types/session';
import { Thought, Emotion } from '@/types/thought';
import { generateSecureId } from './security';
import { createRandomThought } from './thoughtFactory';

const mockUsernames = [
  'MindExplorer', 'ThoughtWanderer', 'ConsciousnessSeeker', 'ReflectionMaster',
  'InnerJourney', 'MindfulObserver', 'ThoughtfulSoul', 'AwarenessSeeker',
  'DeepThinker', 'MindScape', 'ConsciousFlow', 'ThoughtMatrix',
  'InnerVoice', 'MindfulMoment', 'ReflectiveMind', 'ConsciousBeing'
];

const mockLocations = [
  'The Void', 'Mind Space', 'Consciousness Realm', 'Thought Dimension',
  'Inner Universe', 'Mental Plane', 'Awareness Zone', 'Reflection Point',
  'Mindscape', 'Consciousness Field', 'Thought Cluster', 'Mental Nexus',
  'The Abyss', 'Thought Garden', 'Mind Palace', 'Consciousness Core'
];

const mockTitles = [
  'Late Night Reflections',
  'Morning Contemplation',
  'Deep Dive into Consciousness',
  'Questioning Reality',
  'Exploring Inner Space',
  'Thoughts on Existence',
  'Mindful Meditation',
  'Philosophical Musings',
  'Consciousness Exploration',
  'Inner Dialogue',
  'Reflecting on Life',
  'Mental Journey',
  'Thought Experiment',
  'Awareness Session',
  'Mindful Moment',
  'Deep Thinking'
];

export function generateMockSessions(count: number = 10): ThoughtSession[] {
  const sessions: ThoughtSession[] = [];
  const now = Date.now();
  
  for (let i = 0; i < count; i++) {
    // Generate random time in the past (from 1 hour to 30 days ago)
    const daysAgo = Math.random() * 30;
    const hoursAgo = Math.random() * 24;
    const createdAt = now - (daysAgo * 24 * 60 * 60 * 1000) - (hoursAgo * 60 * 60 * 1000);
    const duration = 300 + Math.random() * 3600; // 5 minutes to 1 hour
    const updatedAt = createdAt + (duration * 1000);
    
    // Generate random thoughts (5 to 25 thoughts per session)
    const thoughtCount = 5 + Math.floor(Math.random() * 20);
    const thoughts: Thought[] = [];
    
    for (let j = 0; j < thoughtCount; j++) {
      const thought = createRandomThought(generateSecureId('thought'));
      thought.sessionId = `session-${i}`;
      thought.createdAt = createdAt + (j * (duration * 1000 / thoughtCount));
      thoughts.push(thought);
    }
    
    const username = mockUsernames[Math.floor(Math.random() * mockUsernames.length)];
    const location = mockLocations[Math.floor(Math.random() * mockLocations.length)];
    const title = mockTitles[Math.floor(Math.random() * mockTitles.length)];
    const isPublic = Math.random() > 0.4; // 60% public
    
    const session: ThoughtSession = {
      id: generateSecureId('session'),
      username: `@${username}`,
      userId: `user-${Math.floor(Math.random() * 1000)}`,
      title: title,
      createdAt: createdAt,
      updatedAt: updatedAt,
      thoughts: thoughts,
      isPublic: isPublic,
      location: location,
      tags: [],
    };
    
    sessions.push(session);
  }
  
  // Sort by creation date (newest first)
  sessions.sort((a, b) => b.createdAt - a.createdAt);
  
  return sessions;
}

export function addMockSessionsToStorage(count: number = 10): void {
  const mockSessions = generateMockSessions(count);
  const existingSessions = JSON.parse(localStorage.getItem('consciousness-sessions') || '[]');
  
  // Combine and save
  const allSessions = [...existingSessions, ...mockSessions];
  // Sort by date
  allSessions.sort((a: ThoughtSession, b: ThoughtSession) => b.createdAt - a.createdAt);
  
  localStorage.setItem('consciousness-sessions', JSON.stringify(allSessions));
}

