import { useState, useCallback } from 'react';
import { Canvas } from './components/Canvas';
import { JSCADViewer } from './components/JSCADViewer';
import { ValidationPanel } from './components/ValidationPanel';
import { BACKEND_URL } from './config';

function App() {
  const [imageData, setImageData] = useState('');
  const [prompt, setPrompt] = useState('');
  const [openSCADCode, setOpenSCADCode] = useState('');
  const [snapshotImage, setSnapshotImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const isIterating = !!openSCADCode;
  const hasAnyState = !!openSCADCode || !!prompt || !!imageData;

  const handleSnapshot = (image: string) => {
    setSnapshotImage(image);
  };

  const handleReset = useCallback(() => {
    if (confirm("Reset current design session? All code and progress will be cleared.")) {
      setOpenSCADCode('');
      setPrompt('');
      setImageData('');
      setSnapshotImage(null);
      setResetKey(prev => prev + 1); // Force remount Canvas
    }
  }, []);

  const generate = async (shouldIterate: boolean) => {
    if (!prompt.trim()) {
      alert('Please enter an instruction (e.g., "Add a hole" or "Make it bigger")');
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          imageBase64: imageData, 
          prompt,
          previousCode: shouldIterate ? (openSCADCode || null) : null
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'API request failed');
      }

      const data = await response.json();
      setOpenSCADCode(data.openSCADCode);
      setPrompt('');
      setSnapshotImage(null); 
    } catch (error) {
      console.error('Error:', error);
      alert(error instanceof Error ? error.message : 'Failed to process request.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = () => generate(true);

  const handleRegenerateFromScratch = () => {
      if (confirm("This will discard the current 3D model and generate a new one from scratch. Are you sure?")) {
          generate(false);
      }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-color)] bg-[var(--bg-primary)] px-8 py-4 flex justify-between items-center sticky top-0 z-20">
        <div>
          <h1 className="text-2xl font-light tracking-tight">
            Fabricate
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {isIterating ? 'Refining design' : 'Create your design'}
          </p>
        </div>
        
        <div className="flex gap-3 items-center">
            {hasAnyState && (
                <button 
                    onClick={handleReset}
                    className="text-sm px-4 py-2 border border-[var(--error)] text-[var(--error)] hover:bg-[var(--error)] hover:text-white transition-colors"
                >
                    Reset
                </button>
            )}
            <div className={`text-sm px-4 py-2 ${isGenerating ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
            {isGenerating ? 'Processing...' : 'Ready'}
            </div>
        </div>
      </header>

      <main className="flex h-[calc(100vh-89px)] overflow-hidden">
        {/* Left Pane: Input */}
        <div className="w-1/2 p-8 overflow-y-auto border-r border-[var(--border-color)] bg-[var(--bg-primary)]">
          <div className="space-y-10 max-w-2xl">
            <section>
              <h2 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-4">
                Step 1: Sketch your design
              </h2>
              <Canvas key={resetKey} onDrawComplete={setImageData} initialImage={snapshotImage} />
            </section>

            <section>
              <h2 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-4">
                Step 2: Describe your design
              </h2>
              <div>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={isIterating ? "Enter modifications (e.g., 'Add a hole in the center')" : "Describe your design"}
                  className="w-full p-4 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-md focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] focus:outline-none text-sm resize-none h-32 text-[var(--text-primary)] placeholder-[var(--text-secondary)] transition-all"
                />
              </div>
            </section>

            <section className="space-y-3">
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className={`w-full py-3 px-4 text-sm font-medium rounded-md transition-all
                  ${isGenerating 
                    ? 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] cursor-not-allowed' 
                    : 'bg-[var(--accent)] text-white hover:opacity-90 active:scale-[0.98]'}`}
              >
                {isGenerating ? 'Generating...' : isIterating ? 'Update Design' : 'Generate Design'}
              </button>

              {isIterating && !isGenerating && (
                <button
                    onClick={handleRegenerateFromScratch}
                    className="w-full py-2 border border-[var(--error)] text-[var(--error)] text-sm rounded-md hover:bg-[var(--error)] hover:text-white transition-all"
                >
                    Start Over
                </button>
              )}
            </section>
          </div>
        </div>

        {/* Right Pane: Output */}
        <div className="w-1/2 bg-[var(--bg-secondary)] relative flex flex-col">
          <div className="border-b border-[var(--border-color)] flex items-center px-6 py-3 justify-between z-10">
            <span className="text-sm text-[var(--text-secondary)] font-medium">
                {isGenerating ? 'Generating model...' : 'Design preview'}
            </span>
            <div className="flex gap-2 items-center">
              <div className={`w-2 h-2 rounded-full ${isGenerating ? 'bg-[var(--accent)] animate-pulse' : 'bg-[var(--success)]'}`}></div>
              <span className="text-xs text-[var(--text-secondary)]">{isGenerating ? 'Processing' : 'Ready'}</span>
            </div>
          </div>
          
          <div className="flex-1 relative overflow-hidden">
            <JSCADViewer
              openSCADCode={openSCADCode}
              onSnapshot={handleSnapshot}
              isGenerating={isGenerating}
            />
          </div>

          {openSCADCode && (
            <div className="h-40 border-t border-[var(--border-color)] bg-[var(--bg-primary)] overflow-y-auto p-6">
               <ValidationPanel openSCADCode={openSCADCode} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;