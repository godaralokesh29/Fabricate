import { useState } from 'react';
import { generateCode } from '../lib/api';

interface GenerateButtonProps {
  imageData: string;
  prompt: string;
  onCodeGenerated: (code: string) => void;
}

export const GenerateButton = ({ imageData, prompt, onCodeGenerated }: GenerateButtonProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!imageData || !prompt.trim()) {
      setError('Please draw a sketch and enter a description');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await generateCode(imageData, prompt);
      onCodeGenerated(response.openSCADCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleGenerate}
        disabled={loading}
        className={`w-full py-2.5 px-4 rounded-md font-medium text-sm transition-all ${
          loading
            ? 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] cursor-not-allowed'
            : 'bg-[var(--accent)] text-white hover:opacity-90 active:scale-[0.98]'
        }`}
      >
        {loading ? 'Generating...' : 'Generate Design'}
      </button>
      {error && (
        <div className="mt-2 p-3 bg-red-50 border border-[var(--error)] text-[var(--error)] text-sm rounded-md">
          {error}
        </div>
      )}
    </div>
  );
};
    </div>
  );
};
