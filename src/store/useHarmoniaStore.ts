import { create } from 'zustand';

export type Mode = 'Drift' | 'Gravity' | 'Erosion';
export type MaterialStyle = 'LINE' | 'PAPER' | 'HALFTONE' | 'COLORFIELD' | 'PENCIL' | 'WOODBLOCK';
export type FusionMode = 'preserve' | 'gather';
export type TargetScope = 'selected' | 'all';

export interface SelectedObjectState {
  size: number;
  angle: number;
  opacity: number;
}

interface HarmoniaState {
  mode: Mode;
  isPlaying: boolean;
  isProcessing: boolean;
  isBusy: boolean;
  setMode: (mode: Mode) => void;
  togglePlay: () => void;
  setIsProcessing: (processing: boolean) => void;
  setIsBusy: (busy: boolean) => void;
  textureTags: string[];
  selectedTexture: string;
  setSelectedTexture: (texture: string) => void;
  materialStyle: MaterialStyle;
  setMaterialStyle: (style: MaterialStyle) => void;
  fusionMode: FusionMode;
  fusionStrength: number;
  setFusionMode: (mode: FusionMode) => void;
  setFusionStrength: (strength: number) => void;
  targetScope: TargetScope;
  setTargetScope: (scope: TargetScope) => void;
  selectedObject: SelectedObjectState | null;
  setSelectedObject: (selectedObject: SelectedObjectState | null) => void;
}

export const useHarmoniaStore = create<HarmoniaState>((set) => ({
  mode: 'Drift',
  isPlaying: false,
  isProcessing: false,
  isBusy: false,
  setMode: (mode) => set({ mode }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setIsProcessing: (isProcessing) => set({ isProcessing }),
  setIsBusy: (isBusy) => set({ isBusy }),
  textureTags: ['水面', 'インク', '霧', '砂', '光', 'ガラス', '織物', '金属', '夜'],
  selectedTexture: '水面',
  setSelectedTexture: (selectedTexture) => set({ selectedTexture }),
  materialStyle: 'LINE',
  setMaterialStyle: (materialStyle) => set({ materialStyle }),
  fusionMode: 'preserve',
  fusionStrength: 38,
  setFusionMode: (fusionMode) => set({ fusionMode }),
  setFusionStrength: (fusionStrength) => set({ fusionStrength }),
  targetScope: 'selected',
  setTargetScope: (targetScope) => set({ targetScope }),
  selectedObject: null,
  setSelectedObject: (selectedObject) => set({ selectedObject }),
}));
