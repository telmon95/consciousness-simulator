// Utility functions for session display

// Generate a random username if not set
export function getUsername(session: { userId?: string; username?: string; id: string }): string {
  if (session.username) {
    // Ensure it starts with @
    return session.username.startsWith('@') ? session.username : `@${session.username}`;
  }
  if (session.userId) return `@user_${session.userId.slice(-6)}`;
  
  // Generate consistent username from session ID
  const hash = session.id.split('-').pop() || '';
  const names = ['MindExplorer', 'ThoughtWanderer', 'ConsciousnessSeeker', 'ReflectionMaster', 'InnerJourney', 'MindfulObserver', 'ThoughtfulSoul', 'AwarenessSeeker'];
  const index = parseInt(hash.slice(0, 2), 36) % names.length;
  return `@${names[index]}`;
}

// Get relative time (e.g., "2h ago", "3d ago")
export function getRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (years > 0) return `${years}y ago`;
  if (months > 0) return `${months}mo ago`;
  if (weeks > 0) return `${weeks}w ago`;
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'just now';
}

// Generate location from session data
export function getLocation(session: { location?: string; thoughts: Array<{ position?: [number, number, number] }> }): string {
  if (session.location) return session.location;
  
  // Calculate average position of thoughts
  if (session.thoughts.length > 0) {
    const positions = session.thoughts
      .filter(t => t.position)
      .map(t => t.position!);
    
    if (positions.length > 0) {
      const avgX = positions.reduce((sum, p) => sum + p[0], 0) / positions.length;
      const avgY = positions.reduce((sum, p) => sum + p[1], 0) / positions.length;
      const avgZ = positions.reduce((sum, p) => sum + p[2], 0) / positions.length;
      
      // Convert to "location" names based on position
      const locations = [
        'The Void', 'Mind Space', 'Consciousness Realm', 'Thought Dimension',
        'Inner Universe', 'Mental Plane', 'Awareness Zone', 'Reflection Point',
        'Mindscape', 'Consciousness Field', 'Thought Cluster', 'Mental Nexus'
      ];
      
      const index = Math.abs(Math.floor((avgX + avgY + avgZ) * 10)) % locations.length;
      return locations[index];
    }
  }
  
  return 'Unknown Location';
}

// Format full date/time
export function getFullDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

