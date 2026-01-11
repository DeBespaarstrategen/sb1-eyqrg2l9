import { useRef, useState, useEffect } from 'react';
import { Pencil, Eraser, Trash2, Download, Ruler, Move } from 'lucide-react';

type Point = { x: number; y: number };
type Dimension = { start: Point; end: Point; value: string };

type DrawingCanvasProps = {
  initialData?: string;
  backgroundImage?: string;
  onSave: (data: string) => void;
  title: string;
};

export default function DrawingCanvas({ initialData, backgroundImage, onSave, title }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundCanvasRef = useRef<HTMLCanvasElement>(null);
  const dimensionsCanvasRef = useRef<HTMLCanvasElement>(null);
  const interactionCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<'pen' | 'eraser' | 'dimension'>('pen');
  const [lineWidth, setLineWidth] = useState(2);
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [dimensionStart, setDimensionStart] = useState<Point | null>(null);
  const [tempDimensionEnd, setTempDimensionEnd] = useState<Point | null>(null);
  const [scale, setScale] = useState(100);
  const [unit, setUnit] = useState<'cm' | 'm'>('cm');

  useEffect(() => {
    if (backgroundCanvasRef.current && backgroundImage) {
      const canvas = backgroundCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = new Image();
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);

          if (canvasRef.current) {
            canvasRef.current.width = img.width;
            canvasRef.current.height = img.height;

            if (initialData) {
              const drawingCtx = canvasRef.current.getContext('2d');
              if (drawingCtx) {
                const drawingImg = new Image();
                drawingImg.onload = () => {
                  drawingCtx.drawImage(drawingImg, 0, 0);
                };
                drawingImg.src = initialData;
              }
            }
          }

          if (dimensionsCanvasRef.current) {
            dimensionsCanvasRef.current.width = img.width;
            dimensionsCanvasRef.current.height = img.height;
          }

          if (interactionCanvasRef.current) {
            interactionCanvasRef.current.width = img.width;
            interactionCanvasRef.current.height = img.height;
          }
        };
        img.src = backgroundImage;
      }
    } else if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx && !backgroundImage) {
        canvas.width = 700;
        canvas.height = 500;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (initialData) {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, 0, 0);
          };
          img.src = initialData;
        }
      }

      if (dimensionsCanvasRef.current && !backgroundImage) {
        dimensionsCanvasRef.current.width = 700;
        dimensionsCanvasRef.current.height = 500;
      }

      if (interactionCanvasRef.current && !backgroundImage) {
        interactionCanvasRef.current.width = 700;
        interactionCanvasRef.current.height = 500;
      }
    }
  }, [initialData, backgroundImage]);

  useEffect(() => {
    redrawDimensions();
  }, [dimensions, tempDimensionEnd, dimensionStart]);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = interactionCanvasRef.current || canvasRef.current;
    if (!canvas) return null;

    const actualCanvas = canvasRef.current;
    if (!actualCanvas) return null;

    const rect = canvas.getBoundingClientRect();
    const scaleX = actualCanvas.width / rect.width;
    const scaleY = actualCanvas.height / rect.height;

    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY
      };
    } else {
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const coords = getCoordinates(e);
    if (!coords) return;

    if (tool === 'dimension') {
      if (!dimensionStart) {
        setDimensionStart(coords);
      } else {
        const distance = Math.sqrt(
          Math.pow(coords.x - dimensionStart.x, 2) + Math.pow(coords.y - dimensionStart.y, 2)
        );
        const realDistance = (distance / scale).toFixed(1);
        const newDimension: Dimension = {
          start: dimensionStart,
          end: coords,
          value: `${realDistance} ${unit}`
        };
        setDimensions([...dimensions, newDimension]);
        setDimensionStart(null);
        setTempDimensionEnd(null);
        saveCombinedCanvas();
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      setIsDrawing(true);
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    const coords = getCoordinates(e);
    if (!coords) return;

    if (tool === 'dimension' && dimensionStart) {
      setTempDimensionEnd(coords);
      return;
    }

    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineTo(coords.x, coords.y);
      const penColor = backgroundImage ? '#ef4444' : '#1e293b';
      const eraserColor = backgroundImage ? 'rgba(255, 255, 255, 0.8)' : '#ffffff';
      ctx.strokeStyle = tool === 'pen' ? penColor : eraserColor;
      ctx.lineWidth = (tool === 'pen' ? lineWidth : lineWidth * 3) * 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    if (tool !== 'dimension' && canvasRef.current) {
      saveCombinedCanvas();
    }
  };

  const saveCombinedCanvas = () => {
    const drawingCanvas = canvasRef.current;
    const dimensionsCanvas = dimensionsCanvasRef.current;
    if (!drawingCanvas || !dimensionsCanvas) return;

    const combinedCanvas = document.createElement('canvas');
    const ctx = combinedCanvas.getContext('2d');
    if (!ctx) return;

    combinedCanvas.width = drawingCanvas.width;
    combinedCanvas.height = drawingCanvas.height;

    ctx.drawImage(drawingCanvas, 0, 0);
    ctx.drawImage(dimensionsCanvas, 0, 0);

    const data = combinedCanvas.toDataURL('image/png');
    onSave(data);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const dimCanvas = dimensionsCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    if (dimCanvas) {
      const dimCtx = dimCanvas.getContext('2d');
      if (dimCtx) {
        dimCtx.clearRect(0, 0, dimCanvas.width, dimCanvas.height);
      }
    }

    setDimensions([]);
    setDimensionStart(null);
    setTempDimensionEnd(null);
    onSave('');
  };

  const drawArrow = (ctx: CanvasRenderingContext2D, from: Point, to: Point) => {
    const headLength = 15;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(
      to.x - headLength * Math.cos(angle - Math.PI / 6),
      to.y - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(
      to.x - headLength * Math.cos(angle + Math.PI / 6),
      to.y - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(
      from.x + headLength * Math.cos(angle - Math.PI / 6),
      from.y + headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(
      from.x + headLength * Math.cos(angle + Math.PI / 6),
      from.y + headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  };

  const drawDimension = (ctx: CanvasRenderingContext2D, dim: Dimension, isTemp: boolean = false) => {
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#2563eb';
    ctx.font = 'bold 16px Arial';

    drawArrow(ctx, dim.start, dim.end);

    const midX = (dim.start.x + dim.end.x) / 2;
    const midY = (dim.start.y + dim.end.y) / 2;

    const text = isTemp ? '...' : dim.value;
    const textMetrics = ctx.measureText(text);
    const textWidth = textMetrics.width;
    const textHeight = 16;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(midX - textWidth / 2 - 4, midY - textHeight / 2 - 4, textWidth + 8, textHeight + 8);

    ctx.fillStyle = '#2563eb';
    ctx.fillText(text, midX - textWidth / 2, midY + 6);
  };

  const redrawDimensions = () => {
    const canvas = dimensionsCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    dimensions.forEach(dim => drawDimension(ctx, dim));

    if (dimensionStart && tempDimensionEnd) {
      const distance = Math.sqrt(
        Math.pow(tempDimensionEnd.x - dimensionStart.x, 2) +
        Math.pow(tempDimensionEnd.y - dimensionStart.y, 2)
      );
      const realDistance = (distance / scale).toFixed(1);
      const tempDim: Dimension = {
        start: dimensionStart,
        end: tempDimensionEnd,
        value: `${realDistance} ${unit}`
      };
      drawDimension(ctx, tempDim, false);
    }
  };

  const downloadSketch = () => {
    const backgroundCanvas = backgroundCanvasRef.current;
    const drawingCanvas = canvasRef.current;
    const dimensionsCanvas = dimensionsCanvasRef.current;
    if (!drawingCanvas) return;

    const downloadCanvas = document.createElement('canvas');
    const ctx = downloadCanvas.getContext('2d');
    if (!ctx) return;

    downloadCanvas.width = drawingCanvas.width;
    downloadCanvas.height = drawingCanvas.height;

    if (backgroundCanvas) {
      ctx.drawImage(backgroundCanvas, 0, 0);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, downloadCanvas.width, downloadCanvas.height);
    }

    ctx.drawImage(drawingCanvas, 0, 0);

    if (dimensionsCanvas) {
      ctx.drawImage(dimensionsCanvas, 0, 0);
    }

    const link = document.createElement('a');
    link.download = `${title}-schets.png`;
    link.href = downloadCanvas.toDataURL('image/png');
    link.click();
  };

  const openMeasureApp = () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isAndroid = /Android/.test(navigator.userAgent);

    if (isIOS) {
      window.location.href = 'measure://';
      setTimeout(() => {
        alert('Gebruik de Measure app op je iPhone om objecten te meten. Open de Measure app handmatig als deze niet automatisch opent.');
      }, 500);
    } else if (isAndroid) {
      alert('Gebruik Google Measure of een vergelijkbare meet-app op je Android apparaat om objecten te meten.');
    } else {
      alert('Measure functionaliteit is beschikbaar op mobiele apparaten (iPhone/iPad met iOS 12+ of Android met ARCore). Open de Measure app op je mobiele apparaat om objecten te meten en afmetingen vast te leggen.');
    }
  };

  return (
    <div className="border border-slate-300 rounded-lg p-4 bg-white">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-slate-900">{title} Schets</h4>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`p-2 rounded-lg transition-colors ${
              tool === 'pen' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
            title="Tekenen"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`p-2 rounded-lg transition-colors ${
              tool === 'eraser' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
            title="Gummen"
          >
            <Eraser className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setTool('dimension');
              setDimensionStart(null);
              setTempDimensionEnd(null);
            }}
            className={`p-2 rounded-lg transition-colors ${
              tool === 'dimension' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
            title="Maatvoering"
          >
            <Move className="w-4 h-4" />
          </button>
          <div className="w-px h-6 bg-slate-300" />
          <select
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="px-2 py-1 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            disabled={tool === 'dimension'}
          >
            <option value="1">Dun</option>
            <option value="2">Normaal</option>
            <option value="4">Dik</option>
            <option value="6">Extra dik</option>
          </select>
          <div className="w-px h-6 bg-slate-300" />
          <input
            type="number"
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="w-16 px-2 py-1 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            title="Schaal (pixels per eenheid)"
            min="1"
          />
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as 'cm' | 'm')}
            className="px-2 py-1 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="cm">cm</option>
            <option value="m">m</option>
          </select>
          <div className="w-px h-6 bg-slate-300" />
          <button
            type="button"
            onClick={openMeasureApp}
            className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
            title="Open Measure App"
          >
            <Ruler className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={downloadSketch}
            className="p-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
            title="Downloaden"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            title="Wissen"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative w-full" style={{ maxHeight: '70vh' }}>
        <canvas
          ref={backgroundCanvasRef}
          className="absolute top-0 left-0 w-full h-full object-contain"
          style={{ pointerEvents: 'none', zIndex: 1 }}
        />
        <canvas
          ref={canvasRef}
          width={backgroundImage ? undefined : 700}
          height={backgroundImage ? undefined : 500}
          className="absolute top-0 left-0 w-full h-full object-contain"
          style={{ pointerEvents: 'none', zIndex: 2 }}
        />
        <canvas
          ref={dimensionsCanvasRef}
          width={backgroundImage ? undefined : 700}
          height={backgroundImage ? undefined : 500}
          className="absolute top-0 left-0 w-full h-full object-contain"
          style={{ pointerEvents: 'none', zIndex: 3 }}
        />
        <canvas
          ref={interactionCanvasRef}
          width={backgroundImage ? undefined : 700}
          height={backgroundImage ? undefined : 500}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="border border-slate-300 rounded-lg bg-transparent w-full relative"
          style={{
            touchAction: 'none',
            maxHeight: '70vh',
            cursor: tool === 'dimension' ? 'crosshair' : tool === 'pen' ? 'crosshair' : 'pointer',
            zIndex: 4
          }}
        />
      </div>

      <p className="text-xs text-slate-600 mt-2">
        {tool === 'dimension'
          ? 'Klik twee punten om een maatlijn te plaatsen. Pas de schaal aan (pixels per eenheid) voor nauwkeurige metingen.'
          : backgroundImage
          ? 'Teken annotaties over de gescande bouwtekening. Gebruik de gereedschappen hierboven om te tekenen, wissen of maten toe te voegen.'
          : 'Teken hier de gevelaanzicht met afmetingen. Gebruik de gereedschappen hierboven om te tekenen, wissen of maten toe te voegen.'
        }
      </p>
    </div>
  );
}
