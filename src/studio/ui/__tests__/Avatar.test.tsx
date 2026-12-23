import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { Avatar, ownPicture } from '../Avatar';

it('takes the grey figure of the server for no picture', () => {
  expect(ownPicture('https://www.gravatar.com/avatar?d=mp')).toBeUndefined();
  expect(ownPicture('https://www.gravatar.com/avatar/205e460b479e2e5b48aec07710c08d50?d=mp')).toBe('https://www.gravatar.com/avatar/205e460b479e2e5b48aec07710c08d50?d=mp');
  expect(ownPicture(null)).toBeUndefined();
});

it('writes the first letter without a picture, or when it cannot load', () => {
  const { container, rerender } = render(<Avatar name="mia" />);
  expect(container).toHaveTextContent('M');
  rerender(<Avatar name="mia" src="https://media.example/mia.png" />);
  const picture = container.querySelector('img')!;
  expect(container).not.toHaveTextContent('M');
  fireEvent.error(picture);
  expect(container).toHaveTextContent('M');
});
