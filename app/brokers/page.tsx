import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { type BrokersDataset, BrokersTool } from '@/components/tools/BrokersTool';
import data from '@/data/brokers.json';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('brokers');

export default function Page() {
  return (
    <ToolPage slug="brokers">
      <BrokersTool data={data as unknown as BrokersDataset} />
    </ToolPage>
  );
}
