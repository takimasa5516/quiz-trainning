import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';

interface TypingInputProps {
  onSubmit: (answer: string) => void;
  onCharInput?: () => void;
  onInputChange?: (current: string) => void;
  disabled?: boolean;
}

export const TypingInput: React.FC<TypingInputProps> = ({
  onSubmit,
  onCharInput,
  onInputChange,
  disabled = false,
}) => {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [disabled]);

  const handleChange = (val: string) => {
    setText(val);
    onCharInput?.();
    onInputChange?.(val);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || !text.trim()) return;
    onSubmit(text);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto flex gap-2">
      <input
        ref={inputRef}
        type="text"
        disabled={disabled}
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="解答を入力（ひらがな/漢字/英字）"
        className="flex-1 px-4 py-3 bg-slate-900 border-2 border-amber-500/60 rounded-xl text-white font-bold text-base focus:outline-none focus:border-amber-400 placeholder:text-slate-500"
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="px-5 py-3 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-600/30 disabled:opacity-40 flex items-center justify-center transition-all active:scale-95"
      >
        <Send className="w-4 h-4" />
      </button>
    </form>
  );
};
