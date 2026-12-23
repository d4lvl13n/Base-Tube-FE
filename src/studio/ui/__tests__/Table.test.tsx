import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Table, type TableColumn } from '../Table';

interface Item { id: string; name: string; sales: number }
const ROWS: Item[] = [{ id: 'a', name: 'First', sales: 3 }, { id: 'b', name: 'Second', sales: 12 }];
const pause = jest.fn();
const COLUMNS: TableColumn<Item>[] = [
  { key: 'name', header: 'Name', cell: (row) => row.name },
  { key: 'sales', header: 'Sales', align: 'end', sortable: true, cell: (row) => row.sales },
  { key: 'actions', header: 'Actions', hideHeader: true, cell: (row) => <button type="button" onClick={() => pause(row.id)}>Pause {row.name}</button> },
];
const Here = () => <p data-testid="here">{useLocation().pathname}</p>;
const show = (props: Partial<React.ComponentProps<typeof Table<Item>>> = {}) => render(
  <MemoryRouter initialEntries={['/list']}>
    <Here />
    <Routes><Route path="*" element={<Table label="Items" columns={COLUMNS} rows={ROWS} rowKey={(row) => row.id} {...props} />} /></Routes>
  </MemoryRouter>,
);
beforeEach(() => jest.clearAllMocks());

it('opens a row from its link or from anywhere on the row', () => {
  show({ to: (row) => `/item/${row.id}` });
  expect(screen.getByRole('link', { name: 'First' })).toHaveAttribute('href', '/item/a');
  fireEvent.click(screen.getByText('12'));
  expect(screen.getByTestId('here')).toHaveTextContent('/item/b');
});

it('a button in a row does its own work and does not open the row', () => {
  const onOpen = jest.fn();
  show({ onOpen });
  fireEvent.click(screen.getByRole('button', { name: 'Pause First' }));
  expect(pause).toHaveBeenCalledWith('a');
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Second' }));
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(onOpen).toHaveBeenCalledWith(ROWS[1]);
});

it('says how it is sorted, and asks for another order', () => {
  const onSort = jest.fn();
  show({ sort: { by: 'sales', direction: 'desc' }, onSort });
  const header = screen.getByRole('columnheader', { name: 'Sales' });
  expect(header).toHaveAttribute('aria-sort', 'descending');
  fireEvent.click(within(header).getByRole('button'));
  expect(onSort).toHaveBeenCalledWith('sales');
  expect(within(screen.getByRole('columnheader', { name: 'Name' })).queryByRole('button')).not.toBeInTheDocument();
});

it('holds the place of its rows while they load', () => {
  show({ rows: [], loading: 4 });
  expect(screen.getByRole('table', { name: 'Items' })).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText('First')).not.toBeInTheDocument();
});
