import { Thought, Emotion } from '@/types/thought';
import { generateSecureId } from './security';

const sampleThoughts = [
  "What if consciousness is just a pattern?",
  "Do we create reality by observing it?",
  "Is free will an illusion?",
  "What exists beyond our perception?",
  "Are memories real or constructed?",
  "What is the nature of time?",
  "Do we have a purpose or create one?",
  "What happens when we question everything?",
  "Is suffering necessary for growth?",
  "What would we be without our stories?",
  "Are we alone in experiencing consciousness?",
  "What if death is just a transition?",
  "Do we choose our thoughts or do they choose us?",
  "What is the difference between knowing and understanding?",
  "Can we ever truly know another mind?",
  "What if reality is a simulation?",
  "Is there meaning in chaos?",
  "What would we discover if we silenced our minds?",
  "Are we the observer or the observed?",
  "What if love is the fundamental force?",
  "Do we find truth or create it?",
  "What exists in the space between thoughts?",
  "Is consciousness expanding or contracting?",
  "What if we are all one mind?",
  "Do we remember the future?",
  "What is the sound of one thought thinking?",
  "Are we dreaming or being dreamed?",
  "What if nothing matters and everything matters?",
  "Do we evolve or unfold?",
  "What would we see if we looked without judgment?",
  "Is the universe conscious?",
  "What if time is an illusion?",
  "Do we create our own limitations?",
  "What exists beyond language?",
  "Are we separate or connected?",
  "What if death is just another beginning?",
  "Do we choose our path or discover it?",
  "What is the nature of nothingness?",
  "Are we seeking or being sought?",
  "What if consciousness is infinite?",
];

export function createRandomThought(id: string): Thought {
  const text = sampleThoughts[Math.floor(Math.random() * sampleThoughts.length)];
  
  // Random emotions
  const emotion: Emotion = {
    curiosity: Math.random(),
    fear: Math.random(),
    joy: Math.random(),
  };

  // Random position in 3D space
  const position: [number, number, number] = [
    (Math.random() - 0.5) * 10,
    (Math.random() - 0.5) * 10,
    (Math.random() - 0.5) * 10,
  ];

  // Random velocity
  const velocity: [number, number, number] = [
    (Math.random() - 0.5) * 0.02,
    (Math.random() - 0.5) * 0.02,
    (Math.random() - 0.5) * 0.02,
  ];

  // Color based on emotions
  const color: [number, number, number] = [
    emotion.curiosity * 0.5 + 0.3,      // Red component
    emotion.joy * 0.5 + 0.3,             // Green component
    (1 - emotion.fear) * 0.5 + 0.3,     // Blue component
  ];

  return {
    id,
    text,
    emotion,
    energy: 0.5 + Math.random() * 0.5,
    lifespan: 0.8 + Math.random() * 0.2,
    age: 0,
    position,
    velocity,
    color,
  };
}

export function createThought(
  text: string,
  emotion: Emotion,
  position?: [number, number, number]
): Thought {
  const pos = position || [
    (Math.random() - 0.5) * 5,
    (Math.random() - 0.5) * 5,
    (Math.random() - 0.5) * 5,
  ];

  const color: [number, number, number] = [
    emotion.curiosity * 0.5 + 0.3,
    emotion.joy * 0.5 + 0.3,
    (1 - emotion.fear) * 0.5 + 0.3,
  ];

  return {
    id: generateSecureId('thought'),
    text,
    emotion,
    energy: 0.7,
    lifespan: 1.0,
    age: 0,
    position: pos,
    velocity: [0, 0, 0],
    color,
    createdAt: Date.now(),
  };
}
