import {
  ActivityIcon,
  BookOpenIcon,
  CalendarDaysIcon,
  ChartPieIcon,
  CoinsIcon,
  EyeIcon,
  FileTextIcon,
  FunnelIcon,
  GaugeIcon,
  LayersIcon,
  type LucideIcon,
  PercentIcon,
  ScaleIcon,
  TrendingDownIcon,
} from 'lucide-react';
import type { MarketToolDef } from '@/lib/tools';

export const TOOL_ICONS: Readonly<Record<MarketToolDef['icon'], LucideIcon>> = {
  gauge: GaugeIcon,
  activity: ActivityIcon,
  calendar: CalendarDaysIcon,
  filter: FunnelIcon,
  eye: EyeIcon,
  scale: ScaleIcon,
  percent: PercentIcon,
  layers: LayersIcon,
  'trending-down': TrendingDownIcon,
  'pie-chart': ChartPieIcon,
  coins: CoinsIcon,
  'file-text': FileTextIcon,
  'book-open': BookOpenIcon,
};
