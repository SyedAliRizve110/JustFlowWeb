import { CelebrationsCard } from '@/features/home/components/CelebrationsCard';
import { TodayAttendanceWidget } from '@/features/home/components/TodayAttendanceWidget';
import { UpcomingHolidaysCard } from '@/features/home/components/UpcomingHolidaysCard';
import { WhoIsOutTodayCard } from '@/features/home/components/WhoIsOutTodayCard';
import { MediaFeedList } from '@/features/media-feed/components/MediaFeedList';
import { useAuth } from '@/shared/auth/AuthContext';
import { PageHeader } from '@/shared/ui';

export function HomePage() {
  const { user } = useAuth();

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.fullName?.split(' ')[0] || 'there'}`}
        subtitle="Your daily attendance, team updates, and company feed."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Mobile Priority Stack: Attendance & Team widgets above Feed; Desktop: Sticky Independent Right Rail */}
        <div className="order-1 space-y-5 lg:order-2 lg:col-span-4 lg:sticky lg:top-[76px] lg:self-start lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:pr-1">
          <TodayAttendanceWidget />
          <WhoIsOutTodayCard />
          <CelebrationsCard />
          <UpcomingHolidaysCard />
        </div>

        <div className="order-2 lg:order-1 lg:col-span-8">
          <MediaFeedList />
        </div>
      </div>
    </div>
  );
}
