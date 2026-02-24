import { DashboardProvider } from '@/context/DashboardContext';
import TopBar from '@/components/TopBar';
import MapView from '@/features/map/MapView';
import LayerPanel from '@/features/layers/LayerPanel';
import CountyDetailPanel from '@/features/county-detail/CountyDetailPanel';
import TimeSlider from '@/features/time-slider/TimeSlider';
import InsightsPanel from '@/features/insights/InsightsPanel';
import CountyComparePanel from '@/features/county-compare/CountyComparePanel';
import ChatPanel from '@/features/chat/ChatPanel';
import { useUrlState } from '@/hooks/useUrlState';

const UrlStateSync = () => {
  useUrlState();
  return null;
};

const Index = () => {
  return (
    <DashboardProvider>
      <UrlStateSync />
      <div className="relative w-screen h-screen overflow-hidden bg-background">
        <TopBar />
        <div className="absolute inset-0 pt-14 pb-12">
          <MapView />
        </div>
        <LayerPanel />
        <InsightsPanel />
        <ChatPanel />
        <CountyComparePanel />
        <CountyDetailPanel />
        <TimeSlider />
      </div>
    </DashboardProvider>
  );
};

export default Index;
