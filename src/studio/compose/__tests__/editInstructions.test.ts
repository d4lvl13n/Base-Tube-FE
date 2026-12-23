import { preciseEditInstruction, readEditInstruction, REMOVE_TEXT_INSTRUCTION } from '../editInstructions';

it('gives the creator their own words back', () => {
  expect(readEditInstruction(REMOVE_TEXT_INSTRUCTION)).toEqual({ target: 'headline', words: '' });
  expect(readEditInstruction('Replace the headline with exactly "SAY \\"NO\\"". Keep the rest.')).toEqual({ target: 'headline', words: 'SAY "NO"' });
  // The fixes of an audit were not written in the editor.
  expect(readEditInstruction('More contrast\nPreserve: the face.')).toBeNull();
  const written = preciseEditInstruction('background', 'A beach\nat sunset');
  expect(readEditInstruction(written)).toEqual({ target: 'background', words: 'A beach\nat sunset' });
});
