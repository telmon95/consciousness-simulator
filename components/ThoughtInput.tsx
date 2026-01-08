'use client';

import { useState, useCallback } from 'react';
import { Emotion } from '@/types/thought';
import { validateThoughtText, validateEmotion, sanitizeInput } from '@/lib/security';

interface ThoughtInputProps {
  onAdd: (text: string, emotion: Emotion) => void;
  onCancel?: () => void;
}

export default function ThoughtInput({ onAdd, onCancel }: ThoughtInputProps) {
  const [text, setText] = useState('');
  const [emotion, setEmotion] = useState<Emotion>({
    curiosity: 0.5,
    fear: 0.5,
    joy: 0.5,
  });
  const [showInput, setShowInput] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(() => {
    setError(null);
    
    // Validate text
    const textValidation = validateThoughtText(text);
    if (!textValidation.valid) {
      setError(textValidation.error || 'Invalid input');
      return;
    }

    // Validate emotion
    const emotionValidation = validateEmotion(emotion);
    if (!emotionValidation.valid) {
      setError(emotionValidation.error || 'Invalid emotion values');
      return;
    }

    // Sanitize and add
    const sanitizedText = sanitizeInput(text);
    onAdd(sanitizedText, emotion);
    
    // Reset form
    setText('');
    setEmotion({ curiosity: 0.5, fear: 0.5, joy: 0.5 });
    setShowInput(false);
    setError(null);
  }, [text, emotion, onAdd]);

  const handleCancel = useCallback(() => {
    setText('');
    setError(null);
    setShowInput(false);
    onCancel?.();
  }, [onCancel]);

  if (!showInput) {
    return (
      <button
        onClick={() => setShowInput(true)}
        className="fixed bottom-8 right-8 z-50 bg-gradient-to-r from-green-400 to-green-500 hover:from-green-300 hover:to-green-400 text-black font-bold px-10 py-5 rounded-full text-lg shadow-[0_0_25px_rgba(74,222,128,0.6)] hover:shadow-[0_0_40px_rgba(74,222,128,0.9)] transition-all duration-300 hover:scale-110 border-2 border-green-300 animate-float"
        aria-label="Add a new thought"
      >
        <span>Add Thought</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-8 right-8 z-50 border-2 border-yellow-400/60 rounded-2xl p-6 min-w-[450px] max-w-[550px] shadow-[0_0_40px_rgba(250,204,21,0.5)] animate-slide-up backdrop-blur-md" style={{ backgroundColor: '#0f0f0f' }}>
      <h3 className="text-yellow-400 text-2xl font-bold mb-5 drop-shadow-[0_0_15px_rgba(250,204,21,0.6)]">
        Add Your Thought
      </h3>
      
      {error && (
        <div className="mb-4 p-4 bg-red-500/20 border-2 border-red-500/60 rounded-xl text-red-200 text-sm shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-slide-up">
          <span>{error}</span>
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        placeholder="What's on your mind? Share your thoughts..."
        className="w-full bg-black/40 text-yellow-200 p-4 rounded-xl mb-2 resize-none border-2 border-yellow-400/40 focus:border-yellow-400 focus:outline-none focus:shadow-[0_0_20px_rgba(250,204,21,0.4)] transition-all duration-300 placeholder:text-yellow-400/40"
        rows={4}
        maxLength={500}
        aria-label="Thought text input"
      />
      <div className="text-xs text-green-300 mb-5 text-right font-semibold">
        <span className={text.length > 450 ? 'text-yellow-400' : ''}>{text.length}</span>/500
      </div>
      
      <div className="space-y-5 mb-5">
        <div>
          <label className="text-sm text-yellow-300 mb-3 block font-semibold">
            Curiosity: <span className="text-green-400">{Math.round(emotion.curiosity * 100)}%</span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={emotion.curiosity}
            onChange={(e) => setEmotion({...emotion, curiosity: parseFloat(e.target.value)})}
            className="w-full h-3 bg-black/50 rounded-lg appearance-none cursor-pointer accent-yellow-400"
            style={{
              background: `linear-gradient(to right, yellow 0%, yellow ${emotion.curiosity * 100}%, rgba(255,255,255,0.1) ${emotion.curiosity * 100}%, rgba(255,255,255,0.1) 100%)`
            }}
            aria-label="Curiosity slider"
          />
        </div>
        <div>
          <label className="text-sm text-yellow-300 mb-3 block font-semibold">
            Fear: <span className="text-red-400">{Math.round(emotion.fear * 100)}%</span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={emotion.fear}
            onChange={(e) => setEmotion({...emotion, fear: parseFloat(e.target.value)})}
            className="w-full h-3 bg-black/50 rounded-lg appearance-none cursor-pointer accent-red-400"
            style={{
              background: `linear-gradient(to right, red 0%, red ${emotion.fear * 100}%, rgba(255,255,255,0.1) ${emotion.fear * 100}%, rgba(255,255,255,0.1) 100%)`
            }}
            aria-label="Fear slider"
          />
        </div>
        <div>
          <label className="text-sm text-yellow-300 mb-3 block font-semibold">
            Joy: <span className="text-green-400">{Math.round(emotion.joy * 100)}%</span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={emotion.joy}
            onChange={(e) => setEmotion({...emotion, joy: parseFloat(e.target.value)})}
            className="w-full h-3 bg-black/50 rounded-lg appearance-none cursor-pointer accent-green-400"
            style={{
              background: `linear-gradient(to right, green 0%, green ${emotion.joy * 100}%, rgba(255,255,255,0.1) ${emotion.joy * 100}%, rgba(255,255,255,0.1) 100%)`
            }}
            aria-label="Joy slider"
          />
        </div>
      </div>
      
      <div className="flex gap-3">
        <button
          onClick={handleSubmit}
          className="flex-1 bg-gradient-to-r from-green-400 to-green-500 hover:from-green-300 hover:to-green-400 text-black font-bold px-6 py-3.5 rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(74,222,128,0.6)] hover:shadow-[0_0_30px_rgba(74,222,128,0.9)] border-2 border-green-300 transform hover:scale-105 flex items-center justify-center gap-2"
          aria-label="Add thought"
        >
          Add Thought
        </button>
        <button
          onClick={handleCancel}
          className="px-6 py-3.5 text-yellow-300 hover:text-yellow-200 hover:bg-yellow-400/20 rounded-xl transition-all duration-300 border-2 border-yellow-400/50 hover:border-yellow-400 hover:shadow-[0_0_15px_rgba(250,204,21,0.3)] font-semibold transform hover:scale-105"
          aria-label="Cancel"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
