import { useEffect, useState } from 'react';
import { validatePhysics } from '../lib/validation';
import type { ValidationResult } from '../types';

interface ValidationPanelProps {
  openSCADCode: string;
}

export const ValidationPanel = ({ openSCADCode }: ValidationPanelProps) => {
  const [results, setResults] = useState<ValidationResult | null>(null);

  useEffect(() => {
    if (openSCADCode) {
      const validation = validatePhysics(openSCADCode);
      setResults(validation);
    }
  }, [openSCADCode]);

  if (!results) {
    return (
      <div className="p-3 text-[var(--text-secondary)] text-xs animate-pulse">
        Analyzing design...
      </div>
    );
  }

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)] border-b border-[var(--border-color)] pb-2">
        Design Analysis
      </h3>

      <div className="space-y-2 text-xs">
        {/* Center of Gravity */}
        <div
          className={`p-2.5 border rounded ${
            results.centerOfGravity.stable
              ? 'border-[var(--success)] bg-green-50'
              : 'border-[var(--error)] bg-red-50'
          }`}
        >
          <div className="flex items-start gap-2">
            <span className={`font-semibold ${
              results.centerOfGravity.stable ? 'text-[var(--success)]' : 'text-[var(--error)]'
            }`}>
              {results.centerOfGravity.stable ? '✓' : '✗'}
            </span>
            <div>
              <div className="font-medium text-[var(--text-primary)]">Center of Gravity</div>
              <div className={`text-[11px] ${results.centerOfGravity.stable ? 'text-green-700' : 'text-red-700'}`}>
                {results.centerOfGravity.stable ? 'Stable' : 'Structure may be unstable'}
              </div>
            </div>
          </div>
        </div>

        {/* Wall Thickness */}
        <div
          className={`p-2.5 border rounded ${
            results.wallThickness.ok
              ? 'border-[var(--success)] bg-green-50'
              : 'border-[var(--error)] bg-red-50'
          }`}
        >
          <div className="flex items-start gap-2">
            <span className={`font-semibold ${
              results.wallThickness.ok ? 'text-[var(--success)]' : 'text-[var(--error)]'
            }`}>
              {results.wallThickness.ok ? '✓' : '✗'}
            </span>
            <div>
              <div className="font-medium text-[var(--text-primary)]">Wall Thickness</div>
              <div className={`text-[11px] ${results.wallThickness.ok ? 'text-green-700' : 'text-red-700'}`}>
                {results.wallThickness.ok 
                  ? 'Adequate' 
                  : `Too thin (${results.wallThickness.min}mm)`}
              </div>
            </div>
          </div>
        </div>

        {/* Overhang Angle */}
        <div
          className={`p-2.5 border rounded ${
            results.overhangAngle.ok
              ? 'border-[var(--success)] bg-green-50'
              : 'border-yellow-400 bg-yellow-50'
          }`}
        >
          <div className="flex items-start gap-2">
            <span className={`font-semibold ${
              results.overhangAngle.ok ? 'text-[var(--success)]' : 'text-yellow-700'
            }`}>
              {results.overhangAngle.ok ? '✓' : '⚠'}
            </span>
            <div>
              <div className="font-medium text-[var(--text-primary)]">Printability</div>
              <div className={`text-[11px] ${results.overhangAngle.ok ? 'text-green-700' : 'text-yellow-700'}`}>
                {results.overhangAngle.ok 
                  ? 'Printable' 
                  : `Overhangs >45° (${results.overhangAngle.max}°)`}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
