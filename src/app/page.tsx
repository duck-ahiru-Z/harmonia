import { SidebarLeft } from '@/components/SidebarLeft';
import { BottomPanel } from '@/components/BottomPanel';
import { CanvasAreaLoader } from '@/components/CanvasAreaLoader';

export default function Home() {
  return (
    <div className="flex h-screen w-full flex-col">
      <div className="flex flex-1 overflow-hidden">
        <SidebarLeft />
        <CanvasAreaLoader />
      </div>
      <BottomPanel />
    </div>
  );
}
