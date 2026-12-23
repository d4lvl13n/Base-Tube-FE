import React from 'react';
import { hubMonetization } from '../../copy/hubMonetization';
import { PageArea } from '../../shell/AppFrame';
import { Page, PageHeader, Panel } from '../../ui';
import { SimulatorFields } from './SimulatorFields';
import { SimulatorResult } from './SimulatorResult';
import { useSimulation } from './useSimulation';

/** What a pass could earn, before creating it. */
export default function SimulatorPage() {
  const simulation = useSimulation();
  return (
    <PageArea>
      <Page width="medium">
        <PageHeader title={hubMonetization.simulator.title} />
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SimulatorFields simulation={simulation} />
          <Panel className="lg:sticky lg:top-6"><SimulatorResult simulation={simulation} /></Panel>
        </div>
      </Page>
    </PageArea>
  );
}
