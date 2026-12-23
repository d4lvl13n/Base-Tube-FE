import React from 'react';
import { FileUp } from 'lucide-react';
import { plan as copy } from '../../../../studio/copy/plan';
import { SourceAsk } from '../../../../studio/plan/SourceAsk';
import { useYouTubeConnect } from '../../../../studio/plan/useYouTubeConnect';
import { Button, YouTubeLogo } from '../../../../studio/ui';

interface AnalyticsSourceCTAsProps {
  /** Opens the import of a YouTube Studio file. */
  onUpload: () => void;
  /** `reauth`: the connection existed and ended. */
  variant?: 'no_analytics' | 'reauth';
  className?: string;
}

/**
 * The two ways to add private numbers. They carry equal weight on purpose: someone who does
 * not want to connect an account is not a second-class user.
 */
export const AnalyticsSourceCTAs: React.FC<AnalyticsSourceCTAsProps> = ({ onUpload, variant = 'no_analytics', className }) => {
  const { start, starting, error } = useYouTubeConnect();
  const { source } = copy;
  return (
    <SourceAsk text={variant === 'reauth' ? source.expired : source.ask} info={source.info} error={error} className={className}>
      <Button loading={starting} onClick={start}>{variant === 'reauth' ? source.reconnect : source.connect} <YouTubeLogo /></Button>
      <Button onClick={onUpload}><FileUp aria-hidden="true" />{source.file}</Button>
    </SourceAsk>
  );
};

export default AnalyticsSourceCTAs;
