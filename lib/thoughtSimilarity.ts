import { Thought, Emotion } from '@/types/thought';

export interface SimilarThought {
  thought: Thought;
  similarity: number;
  classification: 'high' | 'medium' | 'low';
}

// Calculate emotional similarity (0-1)
export function calculateEmotionalSimilarity(a: Emotion, b: Emotion): number {
  const diff = Math.abs(a.curiosity - b.curiosity) +
               Math.abs(a.fear - b.fear) +
               Math.abs(a.joy - b.joy);
  return 1 - (diff / 3); // Normalize to 0-1
}

// Find similar thoughts
export function findSimilarThoughts(
  targetThought: Thought,
  allThoughts: Thought[],
  maxResults: number = 5
): SimilarThought[] {
  const similarities: SimilarThought[] = [];

  for (const thought of allThoughts) {
    if (thought.id === targetThought.id) continue;

    const similarity = calculateEmotionalSimilarity(targetThought.emotion, thought.emotion);
    
    let classification: 'high' | 'medium' | 'low';
    if (similarity >= 0.7) {
      classification = 'high';
    } else if (similarity >= 0.4) {
      classification = 'medium';
    } else {
      classification = 'low';
    }

    similarities.push({
      thought,
      similarity,
      classification,
    });
  }

  // Sort by similarity (highest first)
  similarities.sort((a, b) => b.similarity - a.similarity);

  // Return top results
  return similarities.slice(0, maxResults);
}

// Classify thoughts into groups
export function classifyThoughts(thoughts: Thought[]): Map<string, Thought[]> {
  const groups = new Map<string, Thought[]>();

  for (const thought of thoughts) {
    // Determine dominant emotion
    const { curiosity, fear, joy } = thought.emotion;
    let category: string;

    if (curiosity > fear && curiosity > joy) {
      category = curiosity > 0.7 ? 'High Curiosity' : 'Curiosity';
    } else if (fear > curiosity && fear > joy) {
      category = fear > 0.7 ? 'High Fear' : 'Fear';
    } else if (joy > curiosity && joy > fear) {
      category = joy > 0.7 ? 'High Joy' : 'Joy';
    } else {
      category = 'Balanced';
    }

    if (!groups.has(category)) {
      groups.set(category, []);
    }
    groups.get(category)!.push(thought);
  }

  return groups;
}

