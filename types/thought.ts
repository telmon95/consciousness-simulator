export interface Emotion {
  curiosity: number; // 0-1
  fear: number;      // 0-1
  joy: number;       // 0-1
}

export interface Thought {
  id: string;
  text: string;
  emotion: Emotion;
  energy: number;      // 0-1, affects size and influence
  lifespan: number;    // 0-1, decreases over time
  age: number;        // time since creation
  position: [number, number, number];
  velocity: [number, number, number];
  color: [number, number, number]; // RGB for visualization
  sessionId?: string; // Which session this thought belongs to
  createdAt?: number; // When thought was created
}

export interface ThoughtConfig {
  memoryDecay?: number;      // How fast thoughts fade
  emotionalGravity?: number;  // Strength of emotional attraction
  mutationRate?: number;      // How often thoughts change
  conflictRepulsion?: number; // Strength of repulsion between conflicting thoughts
}

