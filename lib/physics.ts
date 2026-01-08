import { Thought, Emotion } from '@/types/thought';

export class PhysicsEngine {
  private config = {
    memoryDecay: 0.0001,
    emotionalGravity: 0.5,
    mutationRate: 0.001,
    conflictRepulsion: 0.8,
    damping: 0.95, // Air resistance
    maxVelocity: 0.1,
  };

  updateConfig(config: Partial<typeof this.config>) {
    this.config = { ...this.config, ...config };
  }

  // Calculate emotional similarity (0-1)
  private emotionalSimilarity(a: Emotion, b: Emotion): number {
    const diff = Math.abs(a.curiosity - b.curiosity) +
                 Math.abs(a.fear - b.fear) +
                 Math.abs(a.joy - b.joy);
    return 1 - (diff / 3); // Normalize to 0-1
  }

  // Calculate emotional conflict (0-1)
  private emotionalConflict(a: Emotion, b: Emotion): number {
    // High conflict when emotions are opposite
    const fearDiff = Math.abs(a.fear - b.fear);
    const joyDiff = Math.abs(a.joy - b.joy);
    return (fearDiff + joyDiff) / 2;
  }

  // Calculate distance between two thoughts
  private distance(a: Thought, b: Thought): number {
    const dx = a.position[0] - b.position[0];
    const dy = a.position[1] - b.position[1];
    const dz = a.position[2] - b.position[2];
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // Apply forces to a thought based on all other thoughts
  applyForces(thought: Thought, allThoughts: Thought[], deltaTime: number): void {
    let fx = 0, fy = 0, fz = 0;

    for (const other of allThoughts) {
      if (other.id === thought.id) continue;

      const dist = this.distance(thought, other);
      if (dist < 0.01) continue; // Avoid division by zero

      const similarity = this.emotionalSimilarity(thought.emotion, other.emotion);
      const conflict = this.emotionalConflict(thought.emotion, other.emotion);

      // Emotional gravity: similar thoughts attract
      const attractionStrength = this.config.emotionalGravity * similarity * thought.energy * other.energy;
      
      // Conflict repulsion: conflicting thoughts repel
      const repulsionStrength = this.config.conflictRepulsion * conflict * thought.energy * other.energy;

      // Net force
      const force = (attractionStrength - repulsionStrength) / (dist * dist + 0.1);

      // Direction vector
      const dx = (other.position[0] - thought.position[0]) / dist;
      const dy = (other.position[1] - thought.position[1]) / dist;
      const dz = (other.position[2] - thought.position[2]) / dist;

      fx += dx * force;
      fy += dy * force;
      fz += dz * force;
    }

    // Apply forces to velocity
    thought.velocity[0] += fx * deltaTime;
    thought.velocity[1] += fy * deltaTime;
    thought.velocity[2] += fz * deltaTime;

    // Apply damping
    thought.velocity[0] *= this.config.damping;
    thought.velocity[1] *= this.config.damping;
    thought.velocity[2] *= this.config.damping;

    // Limit velocity
    const speed = Math.sqrt(
      thought.velocity[0] ** 2 + 
      thought.velocity[1] ** 2 + 
      thought.velocity[2] ** 2
    );
    if (speed > this.config.maxVelocity) {
      const scale = this.config.maxVelocity / speed;
      thought.velocity[0] *= scale;
      thought.velocity[1] *= scale;
      thought.velocity[2] *= scale;
    }

    // Update position
    thought.position[0] += thought.velocity[0] * deltaTime;
    thought.position[1] += thought.velocity[1] * deltaTime;
    thought.position[2] += thought.velocity[2] * deltaTime;

    // Soft boundary (gentle push back if too far)
    const boundary = 10;
    const pushStrength = 0.1;
    if (Math.abs(thought.position[0]) > boundary) {
      thought.velocity[0] -= Math.sign(thought.position[0]) * pushStrength;
    }
    if (Math.abs(thought.position[1]) > boundary) {
      thought.velocity[1] -= Math.sign(thought.position[1]) * pushStrength;
    }
    if (Math.abs(thought.position[2]) > boundary) {
      thought.velocity[2] -= Math.sign(thought.position[2]) * pushStrength;
    }
  }

  // Apply entropy decay
  applyDecay(thought: Thought, deltaTime: number): void {
    thought.lifespan -= this.config.memoryDecay * deltaTime;
    thought.age += deltaTime;
    
    // Energy decreases with age
    thought.energy = Math.max(0, thought.energy - this.config.memoryDecay * deltaTime * 0.5);
  }

  // Check if two thoughts should merge
  shouldMerge(a: Thought, b: Thought): boolean {
    const dist = this.distance(a, b);
    const similarity = this.emotionalSimilarity(a.emotion, b.emotion);
    return dist < 0.5 && similarity > 0.7 && a.energy > 0.3 && b.energy > 0.3;
  }

  // Merge two thoughts into one
  mergeThoughts(a: Thought, b: Thought): Thought {
    const totalEnergy = a.energy + b.energy;
    return {
      id: `${a.id}-${b.id}`,
      text: `${a.text} + ${b.text}`,
      emotion: {
        curiosity: (a.emotion.curiosity * a.energy + b.emotion.curiosity * b.energy) / totalEnergy,
        fear: (a.emotion.fear * a.energy + b.emotion.fear * b.energy) / totalEnergy,
        joy: (a.emotion.joy * a.energy + b.emotion.joy * b.energy) / totalEnergy,
      },
      energy: Math.min(1, totalEnergy * 0.8), // Some energy lost in merge
      lifespan: Math.max(a.lifespan, b.lifespan),
      age: Math.min(a.age, b.age),
      position: [
        (a.position[0] + b.position[0]) / 2,
        (a.position[1] + b.position[1]) / 2,
        (a.position[2] + b.position[2]) / 2,
      ],
      velocity: [
        (a.velocity[0] + b.velocity[0]) / 2,
        (a.velocity[1] + b.velocity[1]) / 2,
        (a.velocity[2] + b.velocity[2]) / 2,
      ],
      color: [
        (a.color[0] + b.color[0]) / 2,
        (a.color[1] + b.color[1]) / 2,
        (a.color[2] + b.color[2]) / 2,
      ],
    };
  }

  // Mutate a thought (random evolution)
  mutate(thought: Thought, deltaTime: number): void {
    if (Math.random() < this.config.mutationRate * deltaTime) {
      // Slight random changes to emotions
      thought.emotion.curiosity = Math.max(0, Math.min(1, thought.emotion.curiosity + (Math.random() - 0.5) * 0.1));
      thought.emotion.fear = Math.max(0, Math.min(1, thought.emotion.fear + (Math.random() - 0.5) * 0.1));
      thought.emotion.joy = Math.max(0, Math.min(1, thought.emotion.joy + (Math.random() - 0.5) * 0.1));
    }
  }
}

