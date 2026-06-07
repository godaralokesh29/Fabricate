import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { prepareRender, cameras, entitiesFromSolids, drawCommands } from '@jscad/regl-renderer';
import * as modeling from '@jscad/modeling';
import { stlSerializer } from '@jscad/io';
import { BACKEND_URL } from '../config';

interface JSCADViewerProps {
  openSCADCode: string;
  onSnapshot?: (image: string) => void;
  isGenerating?: boolean;
}

export const JSCADViewer = ({ openSCADCode, onSnapshot, isGenerating }: JSCADViewerProps) => {
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const renderLoopRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const solidsRef = useRef<any[] | null>(null);
  
  const stateRef = useRef<{
    camera: any;
    perspectiveCamera: any;
  } | null>(null);

  const toggleFullscreen = () => setIsFullscreen(!isFullscreen);

  const handleSnapshot = () => {
    if (!containerRef.current || !onSnapshot) return;
    const canvas = containerRef.current.querySelector('canvas');
    if (canvas) {
      try {
        const dataUrl = canvas.toDataURL('image/png');
        onSnapshot(dataUrl);
      } catch (e) {
        console.error("Snapshot failed", e);
      }
    }
  };

  const handleExport = () => {
    if (!solidsRef.current) return;
    try {
      const rawData = stlSerializer.serialize({ binary: true }, ...solidsRef.current);
      const blob = new Blob(rawData, { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `model_${Date.now()}.stl`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Export failed", e);
      alert("Failed to export STL. See console for details.");
    }
  };

  // --- MANUAL NAVIGATION LOGIC (THE "ATOMIC" FIX) ---
  
  const performZoom = (factor: number) => {
    const s = stateRef.current;
    if (!s) return;
    const cam = s.camera;
    const dx = cam.position[0] - cam.target[0];
    const dy = cam.position[1] - cam.target[1];
    const dz = cam.position[2] - cam.target[2];
    cam.position[0] = cam.target[0] + dx * factor;
    cam.position[1] = cam.target[1] + dy * factor;
    cam.position[2] = cam.target[2] + dz * factor;
    s.perspectiveCamera.update(cam, cam);
  };

  const performRotate = (dx: number, dy: number) => {
    const s = stateRef.current;
    if (!s) return;
    const cam = s.camera;

    // 1. Calculate relative vector
    const rx = cam.position[0] - cam.target[0];
    const ry = cam.position[1] - cam.target[1];
    const rz = cam.position[2] - cam.target[2];

    // 2. Spherical conversion
    let radius = Math.sqrt(rx*rx + ry*ry + rz*rz);
    let theta = Math.atan2(ry, rx); // azimuth
    let phi = Math.acos(rz / radius); // inclination

    // 3. Apply deltas
    theta += dx * 0.01;
    phi = Math.max(0.1, Math.min(Math.PI - 0.1, phi + dy * 0.01));

    // 4. Back to Cartesian
    cam.position[0] = cam.target[0] + radius * Math.sin(phi) * Math.cos(theta);
    cam.position[1] = cam.target[1] + radius * Math.sin(phi) * Math.sin(theta);
    cam.position[2] = cam.target[2] + radius * Math.cos(phi);

    s.perspectiveCamera.update(cam, cam);
  };

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    performZoom(0.8); 
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    performZoom(1.2);
  };

  useEffect(() => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }

    if (!containerRef.current) return;
    
    const container = containerRef.current;
    container.innerHTML = ''; 
    solidsRef.current = null;

    if (!openSCADCode) return;

    let isActive = true;

    try {
      setError(null);

      // 1. Setup JSCAD Env
      const jscadShim = {
        primitives: modeling.primitives,
        transforms: modeling.transforms,
        booleans: modeling.booleans,
        hulls: modeling.hulls,
        extrusions: modeling.extrusions,
        utils: modeling.utils,
        maths: modeling.maths,
        measurements: modeling.measurements,
        geometries: modeling.geometries,
        expansions: modeling.expansions,
        colors: modeling.colors,
      };

      const func = new Function('jscad', 'require', 'module', `
        ${openSCADCode}
        return module.exports;
      `);

      const module = { exports: {} as any };
      const exports = func(jscadShim, (m: string) => m === '@jscad/modeling' ? modeling : null, module);

      let params = {};
      if (typeof exports.getParameterDefinitions === 'function') {
        params = exports.getParameterDefinitions().reduce((acc: any, def: any) => {
          acc[def.name] = def.initial;
          return acc;
        }, {});
      }

      const solids = exports.main(params);
      solidsRef.current = Array.isArray(solids) ? solids : [solids];
      const entities = entitiesFromSolids({}, solids);

      // 2. Renderer & Camera
      const perspectiveCamera = cameras.perspective;
      const camera = Object.assign({}, perspectiveCamera.defaults);
      perspectiveCamera.setProjection(camera, camera, { 
        width: container.clientWidth, 
        height: container.clientHeight 
      });
      // Initial position for better view
      camera.position = [500, 500, 500];
      perspectiveCamera.update(camera, camera);

      stateRef.current = { camera, perspectiveCamera };

      const renderer = prepareRender({
        glOptions: { container, attributes: { preserveDrawingBuffer: true } }
      });

      // 3. High-Performance Interaction
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;

      const onDown = (e: MouseEvent) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      };

      const onUp = () => { 
        isDragging = false; 
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      const onMove = (e: MouseEvent) => {
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        performRotate(-dx, -dy);
        lastX = e.clientX;
        lastY = e.clientY;
      };
      
      const onWheel = (e: WheelEvent) => {
         e.preventDefault();
         const factor = e.deltaY > 0 ? 1.1 : 0.9;
         performZoom(factor);
      };

      container.addEventListener('mousedown', onDown);
      container.addEventListener('wheel', onWheel, { passive: false });
      container.addEventListener('contextmenu', (e) => e.preventDefault());

      // 4. Resize
      const resizeObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width === 0 || height === 0) continue;
          perspectiveCamera.setProjection(camera, camera, { width, height });
          perspectiveCamera.update(camera, camera);
          const canvas = container.querySelector('canvas');
          if (canvas) {
              const pr = window.devicePixelRatio || 1;
              canvas.width = width * pr;
              canvas.height = height * pr;
          }
        }
      });
      resizeObserver.observe(container);

      // 5. Loop
      const loop = () => {
        if (!isActive) return;
        renderer({
          camera,
          drawCommands: {
            drawAxis: drawCommands.drawAxis,
            drawGrid: drawCommands.drawGrid,
            drawLines: drawCommands.drawLines,
            drawMesh: drawCommands.drawMesh,
          },
          entities: [
            { visuals: { drawCmd: 'drawGrid', show: true, color: [0, 0.8, 0.8, 0.3], subColor: [0, 0.4, 0.4, 0.1], size: 1000, ticks: 100 } },
            { visuals: { drawCmd: 'drawAxis', show: true } },
            ...entities
          ]
        });
        renderLoopRef.current = requestAnimationFrame(loop);
      };
      loop();

      cleanupRef.current = () => {
        isActive = false;
        resizeObserver.disconnect();
        if (renderLoopRef.current) cancelAnimationFrame(renderLoopRef.current);
        container.removeEventListener('mousedown', onDown);
        container.removeEventListener('wheel', onWheel);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Render failed');
      // Log error to backend
      fetch(`${BACKEND_URL}/api/log/error`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: 'frontend_render',
            error: err instanceof Error ? err.message : 'Render failed',
            code: openSCADCode,
            timestamp: new Date().toISOString()
          })
      }).catch(e => console.warn("Failed to send error log:", e));
    }

    return () => { if (cleanupRef.current) cleanupRef.current(); };
  }, [openSCADCode, isFullscreen]);

  const viewerContent = (
    <div className={`w-full h-full relative bg-[var(--bg-secondary)] flex flex-col ${isFullscreen ? 'fixed inset-0 z-[100] w-screen h-screen' : ''}`}>
       {/* Controls */}
       <div className="absolute top-4 right-4 z-[110] flex gap-2">
        {openSCADCode && (
          <button
            onClick={handleExport}
            className="bg-white border border-[var(--border-color)] text-[var(--text-primary)] px-3 py-1.5 text-xs hover:bg-[var(--bg-secondary)] transition-all flex items-center"
          >
            Export STL
          </button>
        )}

        {onSnapshot && openSCADCode && (
          <button
            onClick={handleSnapshot}
            className="bg-white border border-[var(--border-color)] text-[var(--text-primary)] px-3 py-1.5 text-xs hover:bg-[var(--bg-secondary)] transition-all flex items-center"
          >
            Snapshot
          </button>
        )}
        
        <div className="flex border border-[var(--border-color)] rounded bg-white">
            <button type="button" onClick={handleZoomIn} className="px-3 py-1 text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] border-r border-[var(--border-color)] active:bg-[var(--accent)] active:text-white">+</button>
            <button type="button" onClick={handleZoomOut} className="px-3 py-1 text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] active:bg-[var(--accent)] active:text-white">−</button>
        </div>

        <button
          onClick={toggleFullscreen}
          className="bg-white border border-[var(--border-color)] text-[var(--text-secondary)] px-3 py-1.5 text-xs hover:text-[var(--text-primary)] transition-all"
        >
          {isFullscreen ? "Exit" : "Fullscreen"}
        </button>
      </div>

      {/* Navigation Hint */}
      {openSCADCode && (
        <div className="absolute bottom-4 left-4 z-10 pointer-events-none">
          <div className="text-xs text-[var(--text-secondary)] bg-white/80 px-3 py-2 rounded">
            Drag to rotate • Scroll to zoom
          </div>
        </div>
      )}

      {/* States */}
      {!openSCADCode && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="text-center">
            {isGenerating ? (
              <div className="text-[var(--text-secondary)] animate-pulse">
                <div className="text-sm mb-3">Generating your design...</div>
                <div className="text-2xl font-light">Processing</div>
              </div>
            ) : (
              <div className="text-[var(--text-secondary)]">
                <div className="text-sm">Waiting for design</div>
                <div className="text-xs mt-2">Sketch and describe your design above</div>
              </div>
            )}
          </div>
        </div>
      )}
      
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 z-[120] p-4">
           <div className="border border-[var(--error)] p-6 max-w-md bg-white text-[var(--error)] rounded-md">
             <div className="border-b border-[var(--error)] mb-3 font-semibold pb-2">Error</div>
             {error}
           </div>
        </div>
      )}

      {/* 3D Container */}
      <div 
        ref={containerRef} 
        className="flex-1 overflow-hidden w-full h-full relative" 
        style={{ cursor: 'grab', pointerEvents: 'auto' }} 
      />

       {/* Source Code */}
       {openSCADCode && !isFullscreen && (
        <details className="border-t border-[var(--border-color)] bg-white">
          <summary className="cursor-pointer p-3 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors font-medium">
            View Source Code
          </summary>
          <pre className="p-4 text-xs text-[var(--text-primary)] overflow-auto max-h-40 bg-[var(--bg-secondary)] selection:bg-[var(--accent)] selection:text-white">{openSCADCode}</pre>
        </details>
      )}
    </div>
  );

  return isFullscreen ? createPortal(viewerContent, document.body) : (
    <div className="h-full flex flex-col border border-[var(--border-color)] bg-[var(--bg-secondary)] overflow-hidden">{viewerContent}</div>
  );
};