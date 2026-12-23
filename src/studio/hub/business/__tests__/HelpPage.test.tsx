import React from 'react';
import { screen } from '@testing-library/react';
import { getBusinessOverview } from '../../../../api/creatorBusiness';
import HelpPage from '../HelpPage';
import { BROKEN, overview, showPage } from '../testing/setup';

jest.mock('../../nav', () => ({ PASSES_OPEN: true }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), getBusinessOverview: jest.fn() }));
const read = getBusinessOverview as jest.Mock;
const PATH = '/creator-hub/business/help';

it('explains each number with the API’s own sentence, in the words of the screens', async () => {
  read.mockResolvedValue(overview({ definitions: { buyer: 'A buyer is a person who paid this week.' } }));
  showPage(PATH, <HelpPage />, `${PATH}?period=90d`);
  expect(await screen.findByText('A customer is a person who paid this week.')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'How numbers are counted' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Business' })).toHaveAttribute('href', '/creator-hub/business?period=90d');
});

it('explains them all the same when the API does not answer', async () => {
  read.mockRejectedValue(BROKEN);
  const { container } = showPage(PATH, <HelpPage />);
  expect(await screen.findByRole('heading', { level: 2, name: 'Earnings' })).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(container.textContent).not.toMatch(/\bbuyer/i);
});
