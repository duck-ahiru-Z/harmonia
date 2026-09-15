import { SidebarLeft } from '@/components/SidebarLeft';
import { BottomPanel } from '@/components/BottomPanel';
import dynamic from 'next/dynamic';

const CanvasArea = dynamic(() => import('@/components/CanvasArea').then(mod => mod.CanvasArea), {
  ssr: false,
});

export default function Home() {
  return (
    <div className="flex h-screen w-full flex-col">
      <div className="flex flex-1 overflow-hidden">
        <SidebarLeft />
        <CanvasArea />
      </div>
      <BottomPanel />
    </div>
  );
}
