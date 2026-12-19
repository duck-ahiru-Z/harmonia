'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveSelection, Canvas, FabricImage, FabricObject, filters as FabricFilters } from 'fabric';
import { useHarmoniaStore } from '../store/useHarmoniaStore';

interface CustomFabricObject extends FabricObject {
  customData?: {
    vx: number;
    vy: number;
    baseScaleX: number;
    baseScaleY: number;
    phase: number;
  };
}

interface FieldStats {
  materials: number;
  balance: number;
  coherence: number;
}

function getTargetImages(canvas: Canvas, scope?: string) {
  if (scope === 'all') {
    return canvas.getObjects().filter((object) => object instanceof FabricImage) as FabricImage[];
  }
  const active = canvas.getActiveObject();
  if (active instanceof ActiveSelection) {
    return active.getObjects().filter((object) => object instanceof FabricImage) as FabricImage[];
  }
  return active instanceof FabricImage ? [active] : [];
}

export function CanvasArea() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fieldPointRef = useRef<{ x: number; y: number } | null>(null);
  const [canvasInstance, setCanvasInstance] = useState<Canvas | null>(null);
  const [fusionStage, setFusionStage] = useState<'idle' | 'materialize' | 'align' | 'blend' | 'complete'>('idle');
  const [fieldStats, setFieldStats] = useState<FieldStats>({ materials: 0, balance: 50, coherence: 0 });
  const animationFrameRef = useRef<number>(undefined);
  const historyRef = useRef<string[]>([]);
  
  const { mode, isPlaying, isProcessing, materialStyle, setIsBusy, setSelectedObject } = useHarmoniaStore();

  const publishSelection = useCallback((canvas: Canvas) => {
    const active = canvas.getActiveObject();
    if (!active || active instanceof ActiveSelection) {
      setSelectedObject(null);
      return;
    }
    setSelectedObject({
      size: Math.round((active.scaleX || 1) * 100),
      angle: Math.round(active.angle || 0),
      opacity: Math.round((active.opacity ?? 1) * 100),
    });
  }, [setSelectedObject]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
      backgroundColor: 'transparent',
      selectionBorderColor: '#1A1A1A',
      selectionColor: 'rgba(26, 26, 26, 0.05)',
      selectionLineWidth: 1,
    });

    // Keep Fabric's controls deliberately architectural: thin charcoal borders,
    // square handles, and no rounded UI affordances.
    FabricObject.prototype.set({
      transparentCorners: false,
      cornerStyle: 'rect',
      cornerColor: '#F9F9F9',
      cornerStrokeColor: '#1A1A1A',
      cornerSize: 8,
      borderColor: '#1A1A1A',
      borderScaleFactor: 1,
    });

    setCanvasInstance(canvas);

    const saveHistory = () => {
      historyRef.current.push(JSON.stringify(canvas.toObject(['customData'])));
      if (historyRef.current.length > 20) historyRef.current.shift();
    };
    const undo = () => {
      const previous = historyRef.current.pop();
      if (!previous) return;
      void canvas.loadFromJSON(JSON.parse(previous)).then(() => {
        canvas.renderAll();
        setSelectedObject(null);
      });
    };
    const clear = () => {
      saveHistory();
      canvas.clear();
      canvas.renderAll();
    };
    const exportCanvas = () => {
      const link = document.createElement('a');
      link.download = `harmonia-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = canvas.toDataURL({ format: 'png', multiplier: 2 });
      link.click();
    };
    window.addEventListener('trigger-undo', undo);
    window.addEventListener('trigger-clear', clear);
    window.addEventListener('trigger-export', exportCanvas);
    canvas.on('selection:created', () => publishSelection(canvas));
    canvas.on('selection:updated', () => publishSelection(canvas));
    canvas.on('selection:cleared', () => publishSelection(canvas));
    canvas.on('object:modified', () => publishSelection(canvas));

    const handleResize = () => {
      if (containerRef.current) {
        canvas.setDimensions({ width: containerRef.current.clientWidth, height: containerRef.current.clientHeight });
        canvas.renderAll();
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('trigger-undo', undo);
      window.removeEventListener('trigger-clear', clear);
      window.removeEventListener('trigger-export', exportCanvas);
      canvas.off('selection:created');
      canvas.off('selection:updated');
      canvas.off('selection:cleared');
      canvas.off('object:modified');
      canvas.dispose();
    };
  }, [publishSelection, setSelectedObject]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !canvasInstance) return;

    const addImageFromFile = (file: File, dropPoint?: { x: number; y: number }) => {
      if (!file.type.startsWith('image/')) return;
      historyRef.current.push(JSON.stringify(canvasInstance.toObject(['customData'])));
      const reader = new FileReader();
      reader.onload = (f) => {
        const data = f.target?.result as string;
        void FabricImage.fromURL(data).then((img) => {
          if (img.width! > 300) img.scaleToWidth(300);
          const left = dropPoint ? dropPoint.x - (img.getScaledWidth() / 2) : ((canvasInstance.width || 0) - img.getScaledWidth()) / 2;
          const top = dropPoint ? dropPoint.y - (img.getScaledHeight() / 2) : ((canvasInstance.height || 0) - img.getScaledHeight()) / 2;
          img.set({
            left,
            top,
            borderColor: '#1A1A1A',
            cornerColor: '#F9F9F9',
            cornerStrokeColor: '#1A1A1A',
            cornerStyle: 'rect',
            transparentCorners: false,
            cornerSize: 8,
            borderScaleFactor: 1,
          });
          (img as CustomFabricObject).customData = {
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            baseScaleX: img.scaleX || 1,
            baseScaleY: img.scaleY || 1,
            phase: Math.random() * Math.PI * 2,
          };
          canvasInstance.add(img);
          canvasInstance.setActiveObject(img);
          canvasInstance.renderAll();
        });
      };
      reader.readAsDataURL(file);
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.dataTransfer!.dropEffect = 'copy';
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file) {
        const rect = container.getBoundingClientRect();
        addImageFromFile(file, { x: e.clientX - rect.left, y: e.clientY - rect.top });
      }
    };

    const handleUpload = (event: Event) => {
      const file = (event as CustomEvent<{ file?: File }>).detail?.file;
      if (file) addImageFromFile(file);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      fieldPointRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const handlePointerLeave = () => {
      fieldPointRef.current = null;
    };

    container.addEventListener('dragover', handleDragOver);
    container.addEventListener('drop', handleDrop);
    window.addEventListener('trigger-upload', handleUpload);
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      container.removeEventListener('dragover', handleDragOver);
      container.removeEventListener('drop', handleDrop);
      window.removeEventListener('trigger-upload', handleUpload);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [canvasInstance]);

  useEffect(() => {
    if (!canvasInstance) return;

    const transformSelection = (event: Event) => {
      const detail = (event as CustomEvent<{ size?: number; angle?: number; opacity?: number }>).detail;
      const active = canvasInstance.getActiveObject();
      if (!active || active instanceof ActiveSelection) return;
      if (typeof detail.size === 'number') {
        active.set({ scaleX: detail.size / 100, scaleY: detail.size / 100 });
      }
      if (typeof detail.angle === 'number') active.set({ angle: detail.angle });
      if (typeof detail.opacity === 'number') active.set({ opacity: detail.opacity / 100 });
      canvasInstance.renderAll();
      publishSelection(canvasInstance);
    };
    window.addEventListener('transform-selection', transformSelection);
    return () => window.removeEventListener('transform-selection', transformSelection);
  }, [canvasInstance, publishSelection]);

  useEffect(() => {
    if (!canvasInstance) return;

    const measureField = () => {
      const objects = canvasInstance.getObjects().filter((object) => object instanceof FabricImage);
      const width = canvasInstance.width || 1;
      const height = canvasInstance.height || 1;
      if (objects.length === 0) {
        setFieldStats({ materials: 0, balance: 50, coherence: 0 });
        return;
      }

      const centers = objects.map((object) => ({
        x: (object.left || 0) + object.getScaledWidth() / 2,
        y: (object.top || 0) + object.getScaledHeight() / 2,
      }));
      const center = centers.reduce((sum, point) => ({ x: sum.x + point.x / centers.length, y: sum.y + point.y / centers.length }), { x: 0, y: 0 });
      const distanceFromCenter = Math.hypot(center.x - width / 2, center.y - height / 2) / Math.hypot(width / 2, height / 2);
      const spread = centers.reduce((sum, point) => sum + Math.hypot(point.x - center.x, point.y - center.y), 0) / centers.length;
      const normalizedSpread = Math.min(1, spread / Math.hypot(width / 2, height / 2));
      setFieldStats({
        materials: objects.length,
        balance: Math.round(100 - Math.min(100, distanceFromCenter * 100)),
        coherence: Math.round(100 - Math.min(100, normalizedSpread * 100)),
      });
    };

    measureField();
    const timer = window.setInterval(measureField, 450);
    return () => window.clearInterval(timer);
  }, [canvasInstance]);

  useEffect(() => {
    if (!canvasInstance) return;

    const applyTexture = (event: Event) => {
      const detail = (event as CustomEvent<{ texture?: string; scope?: string }>).detail;
      const texture = detail?.texture;
      if (!texture) return;
      const filtersByTexture: Record<string, FabricImage['filters']> = {
        水面: [new FabricFilters.Blur({ blur: 0.08 }), new FabricFilters.Saturation({ saturation: -0.2 })],
        インク: [new FabricFilters.Grayscale(), new FabricFilters.Contrast({ contrast: 0.35 })],
        霧: [new FabricFilters.Blur({ blur: 0.14 }), new FabricFilters.Brightness({ brightness: 0.04 })],
        砂: [new FabricFilters.Grayscale(), new FabricFilters.Pixelate({ blocksize: 4 })],
        光: [new FabricFilters.Contrast({ contrast: 0.35 }), new FabricFilters.Saturation({ saturation: 0.45 })],
        ガラス: [new FabricFilters.Blur({ blur: 0.05 }), new FabricFilters.Brightness({ brightness: 0.1 })],
        織物: [new FabricFilters.Sepia(), new FabricFilters.Contrast({ contrast: 0.2 })],
        金属: [new FabricFilters.Grayscale(), new FabricFilters.Contrast({ contrast: 0.5 })],
        夜: [new FabricFilters.Saturation({ saturation: -0.45 }), new FabricFilters.Brightness({ brightness: -0.12 })],
      };
      const filters = filtersByTexture[texture] || [];
      historyRef.current.push(JSON.stringify(canvasInstance.toObject(['customData'])));
      getTargetImages(canvasInstance, detail?.scope).forEach((object) => {
        object.filters = [...filters];
        object.applyFilters();
      });
      canvasInstance.renderAll();
    };

    window.addEventListener('trigger-texture', applyTexture);
    return () => window.removeEventListener('trigger-texture', applyTexture);
  }, [canvasInstance]);

  useEffect(() => {
    if (!canvasInstance) return;

    const handleHarmonize = () => {
      setTimeout(() => {
        // The final action should complete the artwork, not replace it with a
        // generic placeholder. Reuse the same pixel fusion pipeline with a
        // gentle gathering force so the final result remains recognisably ours.
        window.dispatchEvent(new CustomEvent('trigger-fusion', {
          detail: { strength: 0.68, scope: 'all' },
        }));
      }, 3000);
    };

    window.addEventListener('trigger-harmonize', handleHarmonize);
    return () => window.removeEventListener('trigger-harmonize', handleHarmonize);
  }, [canvasInstance]);

  useEffect(() => {
    if (!canvasInstance) return;

    const compose = (event: Event) => {
      const scope = (event as CustomEvent<{ scope?: string }>).detail?.scope;
      const images = getTargetImages(canvasInstance, scope);
      if (images.length === 0) return;
      historyRef.current.push(JSON.stringify(canvasInstance.toObject(['customData'])));
      setFusionStage('align');

      const width = canvasInstance.width || 1;
      const height = canvasInstance.height || 1;
      const centerX = width / 2;
      const centerY = height / 2;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const starts = images.map((image) => ({ left: image.left || 0, top: image.top || 0, scaleX: image.scaleX || 1, scaleY: image.scaleY || 1, angle: image.angle || 0 }));
      const targets = images.map((image, index) => {
        const radius = Math.min(width, height) * (0.08 + index * 0.035);
        const angle = index * goldenAngle - Math.PI / 2;
        const scale = Math.max(0.78, 1 - index * 0.025);
        const targetWidth = image.getScaledWidth() * scale;
        const targetHeight = image.getScaledHeight() * scale;
        const rawLeft = centerX + Math.cos(angle) * radius;
        const rawTop = centerY + Math.sin(angle) * radius;
        return {
          left: Math.max(targetWidth / 2 + 16, Math.min(width - targetWidth / 2 - 16, rawLeft)),
          top: Math.max(targetHeight / 2 + 16, Math.min(height - targetHeight / 2 - 16, rawTop)),
          scaleX: (image.scaleX || 1) * scale,
          scaleY: (image.scaleY || 1) * scale,
          angle: (image.angle || 0) + (index % 2 === 0 ? -6 : 6),
        };
      });

      const startedAt = performance.now();
      const animateCompose = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / 1200);
        const eased = 1 - Math.pow(1 - progress, 3);
        images.forEach((image, index) => {
          const start = starts[index];
          const target = targets[index];
          image.set({
            left: start.left + (target.left - start.left) * eased,
            top: start.top + (target.top - start.top) * eased,
            scaleX: start.scaleX + (target.scaleX - start.scaleX) * eased,
            scaleY: start.scaleY + (target.scaleY - start.scaleY) * eased,
            angle: start.angle + (target.angle - start.angle) * eased,
            opacity: 0.78 + eased * 0.22,
          });
        });
        canvasInstance.renderAll();
        if (progress < 1) {
          window.requestAnimationFrame(animateCompose);
        } else {
          setFusionStage('complete');
          window.setTimeout(() => setFusionStage('idle'), 850);
          setIsBusy(false);
        }
      };
      window.requestAnimationFrame(animateCompose);
    };

    const materialize = (event: Event) => {
      const scope = (event as CustomEvent<{ scope?: string }>).detail?.scope;
      const images = getTargetImages(canvasInstance, scope);
      if (images.length === 0) return;
      historyRef.current.push(JSON.stringify(canvasInstance.toObject(['customData'])));
      setFusionStage('materialize');
      const filtersByStyle = {
        LINE: [
          new FabricFilters.Grayscale(),
          new FabricFilters.Contrast({ contrast: 0.28 }),
        ],
        PAPER: [
          new FabricFilters.Sepia(),
          new FabricFilters.Brightness({ brightness: 0.06 }),
          new FabricFilters.Saturation({ saturation: -0.18 }),
        ],
        HALFTONE: [
          new FabricFilters.Grayscale(),
          new FabricFilters.Pixelate({ blocksize: 5 }),
        ],
        COLORFIELD: [
          new FabricFilters.Saturation({ saturation: -0.25 }),
          new FabricFilters.Contrast({ contrast: 0.12 }),
        ],
        PENCIL: [
          new FabricFilters.Grayscale(),
          new FabricFilters.Contrast({ contrast: 0.42 }),
          new FabricFilters.Brightness({ brightness: 0.08 }),
        ],
        WOODBLOCK: [
          new FabricFilters.Grayscale(),
          new FabricFilters.Contrast({ contrast: 0.55 }),
          new FabricFilters.Saturation({ saturation: -0.5 }),
        ],
      } as const;

      const startedAt = performance.now();
      const startingAngles = images.map((object) => object.angle || 0);
      const startingScales = images.map((object) => ({ x: object.scaleX || 1, y: object.scaleY || 1 }));
      const animateMaterial = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / 1400);
        const eased = 1 - Math.pow(1 - progress, 3);
        images.forEach((object, index) => {
          const image = object as FabricImage;
          const breath = Math.sin(progress * Math.PI) * 0.035;
          image.set({
            angle: startingAngles[index] * (1 - eased) + Math.sin(progress * Math.PI * 2 + index) * 2.5,
            scaleX: startingScales[index].x * (1 + breath),
            scaleY: startingScales[index].y * (1 + breath),
            opacity: 0.72 + eased * 0.28,
          });
        });
        canvasInstance.renderAll();
        if (progress < 1) {
          window.requestAnimationFrame(animateMaterial);
        } else {
          images.forEach((object) => {
            object.filters = [...filtersByStyle[materialStyle]];
            object.applyFilters();
          });
          canvasInstance.renderAll();
          window.setTimeout(() => setFusionStage('idle'), 500);
        }
      };
      window.requestAnimationFrame(animateMaterial);
    };

    const fuse = (event: Event) => {
      const detail = (event as CustomEvent<{ strength?: number; scope?: string }>).detail;
      const images = getTargetImages(canvasInstance, detail?.scope);
      if (images.length === 0) return;
      historyRef.current.push(JSON.stringify(canvasInstance.toObject(['customData'])));

      const requestedStrength = detail?.strength ?? 0;
      const strength = Math.max(0, Math.min(1, requestedStrength));

      const centerX = (canvasInstance.width || 0) / 2;
      const centerY = (canvasInstance.height || 0) / 2;
      const starts = images.map((object) => ({ left: object.left || 0, top: object.top || 0, scaleX: object.scaleX || 1, scaleY: object.scaleY || 1 }));
      const targets = images.map((object, index) => {
        const image = object as FabricImage;
        const targetScale = Math.min(1.25, 1 + images.length * 0.035);
        return {
          left: centerX - image.getScaledWidth() / 2 + (index - (images.length - 1) / 2) * 18,
          top: centerY - image.getScaledHeight() / 2 + (index - (images.length - 1) / 2) * 12,
          opacity: Math.max(0.58, 0.92 - index * 0.06),
          scaleX: (image.scaleX || 1) * targetScale,
          scaleY: (image.scaleY || 1) * targetScale,
        };
      });

      setFusionStage('align');
      const startedAt = performance.now();
      const animateAlignment = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / 1500);
        const eased = 1 - Math.pow(1 - progress, 3);
        images.forEach((object, index) => {
          const image = object as FabricImage;
          const start = starts[index];
          const target = targets[index];
          image.set({
            left: start.left + (target.left - start.left) * strength * eased,
            top: start.top + (target.top - start.top) * strength * eased,
            scaleX: start.scaleX + (target.scaleX - start.scaleX) * strength * eased,
            scaleY: start.scaleY + (target.scaleY - start.scaleY) * strength * eased,
            opacity: 1 - (1 - target.opacity) * strength * eased,
            globalCompositeOperation: index % 2 === 0 ? 'source-over' : 'multiply',
          });
        });
        canvasInstance.renderAll();
        if (progress < 1) {
          window.requestAnimationFrame(animateAlignment);
        } else {
          canvasInstance.discardActiveObject();
          setFusionStage('blend');
          rasterizeFusion();
        }
      };

      const rasterizeFusion = () => {
        window.setTimeout(() => {
          const allImages = canvasInstance.getObjects().filter((object) => object instanceof FabricImage) as FabricImage[];
          const visibility = allImages.map((image) => image.visible);
          const layerSources = images.map((target) => {
            allImages.forEach((image) => image.set({ visible: image === target }));
            canvasInstance.renderAll();
            return canvasInstance.toDataURL({ format: 'png', multiplier: 1 });
          });
          allImages.forEach((image, index) => image.set({ visible: visibility[index] }));
          canvasInstance.renderAll();

          const loadLayer = (source: string) => new Promise<HTMLImageElement>((resolve) => {
            const layer = new Image();
            layer.onload = () => resolve(layer);
            layer.src = source;
          });

          Promise.all(layerSources.map(loadLayer)).then((layers) => {
            const width = canvasInstance.width || layers[0].width;
            const height = canvasInstance.height || layers[0].height;
            const layerData = layers.map((layer) => {
              const layerCanvas = document.createElement('canvas');
              layerCanvas.width = width;
              layerCanvas.height = height;
              const layerContext = layerCanvas.getContext('2d', { willReadFrequently: true });
              if (!layerContext) return new Uint8ClampedArray(width * height * 4);
              layerContext.drawImage(layer, 0, 0, width, height);
              return layerContext.getImageData(0, 0, width, height).data;
            });
            const contextCanvas = document.createElement('canvas');
            contextCanvas.width = width;
            contextCanvas.height = height;
            const context = contextCanvas.getContext('2d', { willReadFrequently: true });
            if (!context) return;
            const pixels = context.createImageData(width, height);
            const data = pixels.data;
            const palette = [[28, 28, 28], [102, 99, 92], [178, 169, 148], [239, 236, 225]];
            const fieldTime = performance.now() * 0.001;
            const sampleChannel = (layer: Uint8ClampedArray, x: number, y: number, channel: number) => {
              const safeX = Math.max(0, Math.min(width - 1, Math.round(x)));
              const safeY = Math.max(0, Math.min(height - 1, Math.round(y)));
              return layer[(safeY * width + safeX) * 4 + channel];
            };
            const textureNoise = (x: number, y: number, time: number) => {
              const value = Math.sin(x * 12.9898 + y * 78.233 + time * 17.17) * 43758.5453;
              return (value - Math.floor(value)) - 0.5;
            };
            for (let i = 0; i < data.length; i += 4) {
              const pixel = i / 4;
              const x = pixel % width;
              const y = Math.floor(pixel / width);
              let offsetX = 0;
              let offsetY = 0;
              if (mode === 'Drift') {
                offsetX = Math.sin(y * 0.018 + fieldTime * 0.8) * 3.5;
                offsetY = Math.cos(x * 0.014 + fieldTime * 0.65) * 2.2;
              } else if (mode === 'Gravity') {
                const dx = width / 2 - x;
                const dy = height / 2 - y;
                const distance = Math.max(1, Math.hypot(dx, dy));
                offsetX = (dx / distance) * Math.min(4, distance * 0.012);
                offsetY = (dy / distance) * Math.min(4, distance * 0.012);
              } else {
                offsetX = Math.sin(x * 0.04 + y * 0.02 + fieldTime) * 3.2;
                offsetY = Math.sin(y * 0.035 - x * 0.018 + fieldTime * 1.3) * 3.2;
              }
              let totalWeight = 0;
              let red = 0;
              let green = 0;
              let blue = 0;
              let alpha = 0;
              layerData.forEach((layer) => {
                const sampleX = x + offsetX;
                const sampleY = y + offsetY;
                const layerAlpha = sampleChannel(layer, sampleX, sampleY, 3) / 255;
                if (layerAlpha <= 0) return;
                const currentLuma = sampleChannel(layer, sampleX, sampleY, 0) * 0.299 + sampleChannel(layer, sampleX, sampleY, 1) * 0.587 + sampleChannel(layer, sampleX, sampleY, 2) * 0.114;
                const neighborLuma = sampleChannel(layer, sampleX + 1, sampleY, 0) * 0.299 + sampleChannel(layer, sampleX + 1, sampleY, 1) * 0.587 + sampleChannel(layer, sampleX + 1, sampleY, 2) * 0.114;
                const edgeWeight = 1 + Math.min(0.8, Math.abs(currentLuma - neighborLuma) / 90);
                const weight = layerAlpha * edgeWeight;
                totalWeight += weight;
                red += sampleChannel(layer, sampleX, sampleY, 0) * weight;
                green += sampleChannel(layer, sampleX, sampleY, 1) * weight;
                blue += sampleChannel(layer, sampleX, sampleY, 2) * weight;
                alpha = 1 - (1 - alpha) * (1 - layerAlpha);
              });
              if (totalWeight === 0) continue;
              red /= totalWeight;
              green /= totalWeight;
              blue /= totalWeight;
              const luminance = (red * 0.299 + green * 0.587 + blue * 0.114) / 255;
              const target = palette[Math.min(palette.length - 1, Math.floor(luminance * palette.length))];
              const blend = Math.min(0.72, 0.38 + layerData.length * 0.08);
              const grain = textureNoise(x, y, fieldTime) * 1.8;
              data[i] = Math.round(red * (1 - blend) + target[0] * blend);
              data[i] = Math.max(0, Math.min(255, data[i] + grain));
              data[i + 1] = Math.max(0, Math.min(255, Math.round(green * (1 - blend) + target[1] * blend) + grain));
              data[i + 2] = Math.max(0, Math.min(255, Math.round(blue * (1 - blend) + target[2] * blend) + grain));
              data[i + 3] = Math.round(alpha * 255);
            }
            context.putImageData(pixels, 0, 0);
            void FabricImage.fromURL(contextCanvas.toDataURL('image/png')).then((harmonizedImage) => {
              harmonizedImage.set({ left: 0, top: 0, selectable: true, evented: true });
              (harmonizedImage as CustomFabricObject).customData = { vx: 0.35, vy: -0.2, baseScaleX: 1, baseScaleY: 1, phase: 0 };
              images.forEach((image) => canvasInstance.remove(image));
              canvasInstance.add(harmonizedImage);
              canvasInstance.renderAll();
              setFusionStage('complete');
              setIsBusy(false);
            });
          });
        }, 600);
      };

      window.requestAnimationFrame(animateAlignment);
    };

    const loadDemo = (event: Event) => {
      historyRef.current.push(JSON.stringify(canvasInstance.toObject(['customData'])));
      const samples = [
        { color: '#1A1A1A', x: 80, y: 70, rotate: -8, design: '<circle cx="130" cy="110" r="58" fill="none" stroke="#F9F9F9" stroke-width="2"/><path d="M45 165 L105 82 L145 130 L185 70 L220 165" fill="none" stroke="#F9F9F9" stroke-width="3"/>' },
        { color: '#7A7A7A', x: 250, y: 150, rotate: 7, design: '<path d="M42 150 C80 30 180 30 218 150 C180 105 80 105 42 150Z" fill="none" stroke="#F9F9F9" stroke-width="3"/><circle cx="130" cy="110" r="38" fill="none" stroke="#F9F9F9" stroke-width="2"/>' },
        { color: '#C7C7C7', x: 420, y: 60, rotate: -3, design: '<path d="M35 55 H225 M35 110 H225 M35 165 H225 M80 25 V195 M130 25 V195 M180 25 V195" stroke="#F9F9F9" stroke-width="2"/><circle cx="130" cy="110" r="42" fill="none" stroke="#F9F9F9" stroke-width="3"/>' },
        { color: '#B3A58C', x: 230, y: 285, rotate: 12, design: '<path d="M130 30 C80 70 70 140 130 190 C190 140 180 70 130 30Z" fill="none" stroke="#F9F9F9" stroke-width="3"/><path d="M130 45 V175" stroke="#F9F9F9" stroke-width="2"/>' },
        { color: '#4A4A4A', x: 560, y: 250, rotate: -14, design: '<path d="M130 25 C40 25 40 195 130 195 C220 195 220 25 130 25Z M130 55 C85 55 85 165 130 165 C175 165 175 55 130 55Z" fill="none" stroke="#F9F9F9" stroke-width="3"/>' },
        { color: '#D0C8B8', x: 510, y: 120, rotate: 5, design: '<ellipse cx="130" cy="110" rx="90" ry="48" fill="none" stroke="#F9F9F9" stroke-width="3"/><ellipse cx="130" cy="110" rx="48" ry="90" fill="none" stroke="#F9F9F9" stroke-width="2"/>' },
        { color: '#6B6B6B', x: 70, y: 300, rotate: 18, design: '<path d="M40 160 Q130 20 220 160" fill="none" stroke="#F9F9F9" stroke-width="4"/><path d="M70 160 Q130 70 190 160" fill="none" stroke="#F9F9F9" stroke-width="2"/>' },
        { color: '#A39A86', x: 690, y: 90, rotate: -6, design: '<path d="M130 25 L155 85 L220 90 L170 130 L188 195 L130 160 L72 195 L90 130 L40 90 L105 85Z" fill="none" stroke="#F9F9F9" stroke-width="3"/>' },
        { color: '#3D3D3D', x: 390, y: 300, rotate: 9, design: '<path d="M45 110 C75 45 185 45 215 110 C185 175 75 175 45 110Z" fill="none" stroke="#F9F9F9" stroke-width="3"/><path d="M80 110 H180" stroke="#F9F9F9" stroke-width="2"/>' },
        { color: '#C2B79E', x: 760, y: 270, rotate: -11, design: '<path d="M40 110 Q90 35 130 110 Q170 185 220 110" fill="none" stroke="#F9F9F9" stroke-width="3"/><circle cx="130" cy="110" r="22" fill="none" stroke="#F9F9F9" stroke-width="2"/>' },
      ];
      const requestedIndex = (event as CustomEvent<{ index?: number }>).detail?.index;
      const indexes = typeof requestedIndex === 'number' ? [requestedIndex % samples.length] : samples.map((_, index) => index);
      let loaded = 0;
      indexes.forEach((sampleIndex, index) => {
        const sample = samples[sampleIndex];
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="220"><rect x="18" y="18" width="224" height="184" fill="${sample.color}"/>${sample.design}</svg>`;
        void FabricImage.fromURL(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`).then((image) => {
          image.set({
            left: 90 + sample.x,
            top: 80 + sample.y,
            angle: sample.rotate,
            originX: 'center',
            originY: 'center',
          });
          image.scaleToWidth(Math.min(220, (canvasInstance.width || 700) * 0.28));
          (image as CustomFabricObject).customData = {
            vx: (index % 2 ? -0.35 : 0.35),
            vy: (index === 1 ? 0.25 : -0.2),
            baseScaleX: image.scaleX || 1,
            baseScaleY: image.scaleY || 1,
            phase: index * 1.4,
          };
          canvasInstance.add(image);
          canvasInstance.setActiveObject(image);
          canvasInstance.renderAll();
          loaded += 1;
          if (loaded === indexes.length) setIsBusy(false);
        });
      });
    };

    window.addEventListener('trigger-compose', compose);
    window.addEventListener('trigger-materialize', materialize);
    window.addEventListener('trigger-fusion', fuse);
    window.addEventListener('trigger-demo', loadDemo);
    window.addEventListener('trigger-piece', loadDemo);
    return () => {
      window.removeEventListener('trigger-compose', compose);
      window.removeEventListener('trigger-materialize', materialize);
      window.removeEventListener('trigger-fusion', fuse);
      window.removeEventListener('trigger-demo', loadDemo);
      window.removeEventListener('trigger-piece', loadDemo);
    };
  }, [canvasInstance, materialStyle, mode, setIsBusy]);

  useEffect(() => {
    if (!canvasInstance) return;

    const animate = (time = 0) => {
      if (!isPlaying || isProcessing) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      const objs = canvasInstance.getObjects() as CustomFabricObject[];
      let needsRender = false;

      objs.forEach(obj => {
        const data = obj.customData;
        if (!data || canvasInstance.getActiveObject() === obj) return;

        needsRender = true;

        if (mode === 'Drift') {
          const breeze = Math.sin(time * 0.00045 + (obj.top || 0) * 0.012) * 0.22;
          obj.left = (obj.left || 0) + data.vx * 0.28 + breeze;
          obj.top = (obj.top || 0) + data.vy * 0.28 + Math.cos(time * 0.00035 + (obj.left || 0) * 0.01) * 0.16;

          const w = obj.getScaledWidth();
          const h = obj.getScaledHeight();
          const cw = canvasInstance.width || 0;
          const ch = canvasInstance.height || 0;

          if ((obj.left || 0) < 0 || (obj.left || 0) + w > cw) data.vx *= -1;
          if ((obj.top || 0) < 0 || (obj.top || 0) + h > ch) data.vy *= -1;
          
        } else if (mode === 'Gravity') {
          const cx = fieldPointRef.current?.x ?? (canvasInstance.width || 0) / 2;
          const cy = fieldPointRef.current?.y ?? (canvasInstance.height || 0) / 2;
          const dx = cx - ((obj.left || 0) + obj.getScaledWidth() / 2);
          const dy = cy - ((obj.top || 0) + obj.getScaledHeight() / 2);
          
          obj.left = (obj.left || 0) + dx * 0.0018;
          obj.top = (obj.top || 0) + dy * 0.0018;
          
        } else if (mode === 'Erosion') {
          data.phase += 0.02;
          const distanceToPointer = fieldPointRef.current ? Math.hypot((obj.left || 0) - fieldPointRef.current.x, (obj.top || 0) - fieldPointRef.current.y) : 400;
          const influence = Math.max(0, 1 - distanceToPointer / 260);
          const scaleDiff = Math.sin(data.phase) * (0.01 + influence * 0.018);
          
          const oldW = obj.getScaledWidth();
          const oldH = obj.getScaledHeight();
          
          obj.scaleX = data.baseScaleX + scaleDiff;
          obj.scaleY = data.baseScaleY + scaleDiff;
          
          const newW = obj.getScaledWidth();
          const newH = obj.getScaledHeight();
          
          obj.left = (obj.left || 0) - (newW - oldW) / 2;
          obj.top = (obj.top || 0) - (newH - oldH) / 2;
        }
      });

      if (needsRender) {
        canvasInstance.renderAll();
      }
      
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [canvasInstance, mode, isPlaying, isProcessing]);

  return (
    <main className="flex-1 relative flex flex-col items-center justify-center bg-[#F9F9F9] overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
        {!isProcessing && (!canvasInstance || canvasInstance.getObjects().length === 0) && (
          <div className="text-center">
            <p className="font-serif text-2xl text-[#1A1A1A]/55 tracking-[0.12em]">調和の場</p>
            <p className="font-serif text-sm text-[#1A1A1A]/40 mt-3">素材を置いて、選んで、ひとつの像へ</p>
            <p className="font-mono text-[10px] text-[#1A1A1A]/30 text-center tracking-[0.25em] leading-loose mt-5">
              画像をここへドロップ　/　サンプル生成<br/>
              [ ローカル画像のみ ]
            </p>
          </div>
        )}
      </div>

      {isProcessing && (
        <div className="absolute inset-0 flex items-center justify-center z-20 bg-[#F9F9F9]/80 backdrop-blur-sm">
          <p className="font-mono text-xl text-[#1A1A1A] tracking-widest animate-pulse">
            [ 調和を計算中 ]
          </p>
        </div>
      )}

      <div className="absolute top-7 right-8 z-20 text-right pointer-events-none">
        <p className="font-mono text-[10px] tracking-[0.25em] text-[#1A1A1A]/35">調和の場</p>
        <p className="font-serif text-sm text-[#1A1A1A]/50 mt-1">{mode === 'Drift' ? '漂流' : mode === 'Gravity' ? '引力' : '浸食'} / {isPlaying ? '動作中' : '静止'}</p>
        {fieldStats.materials > 0 && (
          <div className="mt-5 space-y-1 text-[#1A1A1A]/35">
            <p className="font-mono text-[9px] tracking-[0.15em]">FIELD / {String(fieldStats.materials).padStart(2, '0')} 素材</p>
            <p className="font-mono text-[9px] tracking-[0.15em]">重心 {String(fieldStats.balance).padStart(2, '0')}　まとまり {String(fieldStats.coherence).padStart(2, '0')}</p>
          </div>
        )}
      </div>
      {fusionStage !== 'idle' && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-center">
          <p className="font-serif text-lg text-[#1A1A1A]">{fusionStage === 'materialize' ? '素材が目を覚ましています' : fusionStage === 'align' ? '画像を整列しています' : fusionStage === 'blend' ? 'ピクセルを融合しています' : '一枚の像へ収束しました'}</p>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#1A1A1A]/45 mt-2">{fusionStage === 'materialize' ? '01 / 素材の呼吸' : fusionStage === 'align' ? '01 / 整列' : fusionStage === 'blend' ? '02 / 融合' : '03 / 収束'}</p>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full relative z-10">
        <canvas ref={canvasRef} />
      </div>
    </main>
  );
}
