'use client';

import { useRef, type ChangeEvent } from 'react';
import { useHarmoniaStore } from '../store/useHarmoniaStore';

export function BottomPanel() {
  const uploadRef = useRef<HTMLInputElement>(null);
  const {
    textureTags,
    isProcessing,
    isBusy,
    setIsProcessing,
    setIsBusy,
    isPlaying,
    togglePlay,
    materialStyle,
    setMaterialStyle,
    selectedTexture,
    setSelectedTexture,
    fusionMode,
    fusionStrength,
    setFusionMode,
    setFusionStrength,
    targetScope,
    setTargetScope,
    selectedObject,
  } = useHarmoniaStore();

  const materialStyles = [
    { id: 'LINE', label: '線画', english: 'LINE' },
    { id: 'PAPER', label: '紙化', english: 'PAPER' },
    { id: 'HALFTONE', label: '網点', english: 'HALFTONE' },
    { id: 'COLORFIELD', label: '色面', english: 'COLOR' },
    { id: 'PENCIL', label: '鉛筆', english: 'PENCIL' },
    { id: 'WOODBLOCK', label: '木版', english: 'WOOD' },
  ] as const;

  const handleHarmonize = () => {
    if (isProcessing) return;
    
    // Set processing state
    setIsProcessing(true);
    
    // Dispatch event to clear canvas and show placeholder (CanvasArea will listen to this)
    window.dispatchEvent(new Event('trigger-harmonize'));

    setTimeout(() => {
      setIsProcessing(false);
    }, 3000);
  };

  const handleMaterialize = () => {
    if (isProcessing || isBusy) return;
    setIsBusy(true);
    window.dispatchEvent(new CustomEvent('trigger-materialize', { detail: { scope: targetScope } }));
    window.setTimeout(() => setIsBusy(false), 1700);
  };

  const handleFusion = () => {
    if (isProcessing || isBusy) return;
    setIsBusy(true);
    window.dispatchEvent(new CustomEvent('trigger-fusion', {
      detail: { strength: fusionMode === 'preserve' ? 0 : fusionStrength / 100, scope: targetScope },
    }));
    window.setTimeout(() => setIsBusy(false), 2600);
  };

  const handleCompose = () => {
    if (isProcessing || isBusy) return;
    setIsBusy(true);
    // Composition is a scene-level gesture: it intentionally arranges the
    // whole field, while material and texture actions still honor the scope.
    window.dispatchEvent(new CustomEvent('trigger-compose', { detail: { scope: 'all' } }));
    window.setTimeout(() => setIsBusy(false), 1700);
  };

  const handleDemo = () => {
    if (isProcessing || isBusy) return;
    setIsBusy(true);
    window.dispatchEvent(new Event('trigger-demo'));
  };

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) window.dispatchEvent(new CustomEvent('trigger-upload', { detail: { file } }));
    event.target.value = '';
  };

  const handleExport = () => {
    if (disabled) return;
    window.dispatchEvent(new Event('trigger-export'));
  };

  const handlePiece = (index: number) => {
    if (isProcessing || isBusy) return;
    setIsBusy(true);
    window.dispatchEvent(new CustomEvent('trigger-piece', { detail: { index } }));
  };

  const updateSelected = (detail: { size?: number; angle?: number; opacity?: number }) => {
    if (!selectedObject || disabled) return;
    window.dispatchEvent(new CustomEvent('transform-selection', { detail }));
  };

  const handleUndo = () => {
    if (disabled) return;
    window.dispatchEvent(new Event('trigger-undo'));
  };

  const handleClear = () => {
    if (disabled) return;
    window.dispatchEvent(new Event('trigger-clear'));
  };

  const handleTexture = (texture: string) => {
    if (disabled) return;
    setSelectedTexture(texture);
    window.dispatchEvent(new CustomEvent('trigger-texture', { detail: { texture, scope: targetScope } }));
  };

  const disabled = isProcessing || isBusy;

  return (
    <footer className="min-h-36 max-h-[44vh] overflow-y-auto max-w-full border-t border-[#1A1A1A] grid grid-cols-1 xl:grid-cols-[1fr_auto] gap-5 xl:gap-8 px-6 xl:px-8 py-5 xl:py-6 bg-[#F9F9F9] shrink-0">
      <div className="min-w-0 flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 xl:gap-5">
          <div className="mr-2 shrink-0">
            <p className="font-mono text-[10px] text-[#1A1A1A]/45 tracking-[0.2em]">01 / 画像の翻訳</p>
            <h2 className="font-serif text-lg text-[#1A1A1A] mt-1">素材をつくる</h2>
            <p className="font-serif text-xs text-[#1A1A1A]/50 mt-1 whitespace-nowrap">画像を線・紙・版の表情へ</p>
          </div>
          {materialStyles.map((style) => (
            <button
              key={style.id}
              onClick={() => setMaterialStyle(style.id)}
              disabled={disabled}
              className={`font-mono text-[11px] px-3 py-2 border border-[#1A1A1A] rounded-none whitespace-nowrap transition-colors ${materialStyle === style.id ? 'bg-[#1A1A1A] text-[#F9F9F9]' : 'text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#F9F9F9]'}`}
            >
              {style.label} <span className="opacity-50">/ {style.english}</span>
            </button>
          ))}
          <span className="h-7 border-l border-[#1A1A1A]/20 mx-1" />
          <button onClick={() => uploadRef.current?.click()} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A] rounded-none whitespace-nowrap hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            画像を追加
          </button>
          <input ref={uploadRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <button onClick={handleDemo} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A]/50 rounded-none whitespace-nowrap hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            サンプル生成
          </button>
          <button onClick={handleMaterialize} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A] rounded-none whitespace-nowrap hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            この表情にする
          </button>
          <button onClick={handleCompose} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A] rounded-none whitespace-nowrap hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            構図を編む
          </button>
          <button onClick={handleFusion} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A] rounded-none whitespace-nowrap hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            選択素材を融合
          </button>
          <button onClick={handleUndo} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A]/50 rounded-none hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            もどす
          </button>
          <button onClick={handleClear} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A]/50 rounded-none hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            全消去
          </button>
          <button onClick={handleExport} disabled={disabled} className="font-mono text-[11px] px-3 py-2 border border-[#1A1A1A]/50 rounded-none whitespace-nowrap hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-50">
            作品を書き出す
          </button>
          <div className="flex items-center gap-2 border-l border-[#1A1A1A]/20 pl-3">
            <span className="font-mono text-[10px] text-[#1A1A1A]/50">対象</span>
            <button onClick={() => setTargetScope('selected')} disabled={disabled} className={`font-mono text-[10px] px-2 py-2 border border-[#1A1A1A] rounded-none ${targetScope === 'selected' ? 'bg-[#1A1A1A] text-[#F9F9F9]' : 'hover:bg-[#1A1A1A] hover:text-[#F9F9F9]'}`}>選択だけ</button>
            <button onClick={() => setTargetScope('all')} disabled={disabled} className={`font-mono text-[10px] px-2 py-2 border border-[#1A1A1A] rounded-none ${targetScope === 'all' ? 'bg-[#1A1A1A] text-[#F9F9F9]' : 'hover:bg-[#1A1A1A] hover:text-[#F9F9F9]'}`}>すべて</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 xl:gap-5 items-center border-t border-[#1A1A1A]/20 pt-3">
          <div className="mr-2 shrink-0">
            <h2 className="font-mono text-[10px] text-[#1A1A1A]/50 tracking-[0.2em]">02 / 質感</h2>
            <p className="font-serif text-xs text-[#1A1A1A]/50 mt-1 whitespace-nowrap">選んだ素材に気配を重ねる</p>
          </div>
        {textureTags.map(tag => (
          <button
            key={tag}
            onClick={() => handleTexture(tag)}
            disabled={disabled}
            className={`font-serif text-lg border-b px-1 pb-1 transition-colors disabled:opacity-40 ${selectedTexture === tag ? 'border-[#1A1A1A] text-[#1A1A1A]' : 'border-transparent text-[#1A1A1A]/45 hover:text-[#1A1A1A]'}`}
          >
            {tag}
          </button>
        ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 xl:gap-4 border-t border-[#1A1A1A]/20 pt-3">
          <div className="mr-2 shrink-0">
            <p className="font-mono text-[10px] text-[#1A1A1A]/45 tracking-[0.2em]">03 / 素材棚</p>
            <p className="font-serif text-sm mt-1">ピースをひとつ足す</p>
          </div>
          {['円環', '波紋', '格子', '葉', '螺旋', '目', '弧', '星', '結び', '雲'].map((piece, index) => (
            <button key={piece} onClick={() => handlePiece(index)} disabled={disabled} className="font-serif text-base px-3 py-2 border border-[#1A1A1A]/50 rounded-none hover:bg-[#1A1A1A] hover:text-[#F9F9F9] disabled:opacity-40">
              {piece}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 xl:gap-5 border-t border-[#1A1A1A]/20 pt-3">
          <div className="mr-2 shrink-0">
            <p className="font-mono text-[10px] text-[#1A1A1A]/45 tracking-[0.2em]">選択した素材</p>
            <p className="font-serif text-sm mt-1">大きさ・向き・透明度</p>
          </div>
          <label className="font-mono text-[10px] text-[#1A1A1A]/60">大きさ
            <input type="range" min="40" max="180" value={selectedObject?.size ?? 100} onChange={(event) => updateSelected({ size: Number(event.target.value) })} disabled={!selectedObject || disabled} className="ml-2 w-20 accent-[#1A1A1A]" />
            <span className="ml-1">{selectedObject?.size ?? '—'}%</span>
          </label>
          <label className="font-mono text-[10px] text-[#1A1A1A]/60">回転
            <input type="range" min="-180" max="180" value={selectedObject?.angle ?? 0} onChange={(event) => updateSelected({ angle: Number(event.target.value) })} disabled={!selectedObject || disabled} className="ml-2 w-20 accent-[#1A1A1A]" />
            <span className="ml-1">{selectedObject?.angle ?? '—'}°</span>
          </label>
          <label className="font-mono text-[10px] text-[#1A1A1A]/60">透明度
            <input type="range" min="10" max="100" value={selectedObject?.opacity ?? 100} onChange={(event) => updateSelected({ opacity: Number(event.target.value) })} disabled={!selectedObject || disabled} className="ml-2 w-20 accent-[#1A1A1A]" />
            <span className="ml-1">{selectedObject?.opacity ?? '—'}%</span>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3 xl:gap-5 border-t border-[#1A1A1A]/20 pt-3">
          <div className="mr-2 shrink-0">
            <p className="font-mono text-[10px] text-[#1A1A1A]/45 tracking-[0.2em]">04 / 融合</p>
            <p className="font-serif text-sm mt-1">重なり方を選ぶ</p>
            <p className="font-serif text-xs text-[#1A1A1A]/50 mt-1 whitespace-nowrap">選択素材だけを一枚の像へ</p>
          </div>
          <button
            onClick={() => setFusionMode('preserve')}
            disabled={disabled}
            className={`font-mono text-[11px] px-3 py-2 border border-[#1A1A1A] rounded-none ${fusionMode === 'preserve' ? 'bg-[#1A1A1A] text-[#F9F9F9]' : 'hover:bg-[#1A1A1A] hover:text-[#F9F9F9]'}`}
          >
            配置を保つ
          </button>
          <button
            onClick={() => setFusionMode('gather')}
            disabled={disabled}
            className={`font-mono text-[11px] px-3 py-2 border border-[#1A1A1A] rounded-none ${fusionMode === 'gather' ? 'bg-[#1A1A1A] text-[#F9F9F9]' : 'hover:bg-[#1A1A1A] hover:text-[#F9F9F9]'}`}
          >
            中央へ寄せる
          </button>
          <label className="flex items-center gap-3 font-mono text-[10px] text-[#1A1A1A]/60">
            寄せる強さ
            <input
              type="range"
              min="0"
              max="100"
              value={fusionStrength}
              onChange={(event) => setFusionStrength(Number(event.target.value))}
              disabled={disabled || fusionMode === 'preserve'}
              className="w-24 accent-[#1A1A1A]"
            />
            <span className="w-8 text-right">{fusionStrength}%</span>
          </label>
          <span className="font-serif text-sm text-[#1A1A1A]/55">画像を置き、カーソルで場を動かします</span>
        </div>
      </div>
      
      <div className="flex items-center justify-end gap-4 border-t xl:border-t-0 border-[#1A1A1A]/20 pt-4 xl:pt-0">
        <button 
          onClick={togglePlay}
          disabled={disabled}
          className="font-mono text-xs px-5 py-3 border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#F9F9F9] transition-colors rounded-none disabled:opacity-50"
        >
          {isPlaying ? '[ 停止 ]' : '[ 再生 ]'}
        </button>
        
        <button
          onClick={handleHarmonize}
          disabled={disabled}
          className="font-mono text-xs px-6 py-3 bg-[#1A1A1A] text-[#F9F9F9] border border-[#1A1A1A] hover:bg-[#F9F9F9] hover:text-[#1A1A1A] transition-colors disabled:opacity-50 rounded-none"
        >
          最終調和
        </button>
      </div>
    </footer>
  );
}
