import { NeonDashGame } from '@/components/neon-dash-game';
import { ScreenWithAds } from '@/components/screen-with-ads';
import { useLanguage } from '@/contexts/language-context';

export default function HomeScreen() {
  const { language } = useLanguage();

  return (
    <ScreenWithAds>
      <NeonDashGame key={language} />
    </ScreenWithAds>
  );
}

