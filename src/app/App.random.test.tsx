import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotePlayer } from '../platform/audio/NotePlayer';
import { playbackStatus, renderFullPage } from '../test/renderApp';
import { App } from './App';

afterEach(() => vi.restoreAllMocks());

const heading = (name: string) => screen.getByRole('heading', { name });

/** Random draws step 1–11 semitones up from the root: 0 is one, 0.99 eleven. */
function nextRandom(value: number) {
  vi.spyOn(Math, 'random').mockReturnValue(value);
}

describe('random root', () => {
  it('shuffles the root from the circle and keeps the scale', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(
      screen.getByRole('button', { name: 'C major pentatonic' }),
    );
    await user.click(screen.getByRole('radio', { name: 'Natural minor' }));
    await user.click(screen.getByRole('button', { name: 'Done' }));

    const shuffle = screen.getByRole('button', { name: 'Random root' });
    expect(shuffle).toHaveAttribute('aria-keyshortcuts', 'R');
    expect(shuffle).toHaveAttribute('title', 'Random root (R)');
    nextRandom(0);
    await user.click(shuffle);
    expect(heading('C# natural minor')).toBeInTheDocument();
    nextRandom(0.99);
    await user.click(shuffle);
    expect(heading('C natural minor')).toBeInTheDocument();
    expect(shuffle).toHaveFocus();
  });

  it('shuffles with R in both views, stopping playback, but not while typing', async () => {
    const play = vi
      .spyOn(NotePlayer.prototype, 'play')
      .mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderFullPage();
    await user.click(screen.getByRole('button', { name: /Play ascending/ }));
    expect(play).toHaveBeenCalledOnce();
    expect(playbackStatus()).toHaveTextContent('Playing');

    nextRandom(0.5);
    await user.keyboard('r');
    expect(heading('F# major pentatonic')).toBeInTheDocument();
    expect(screen.getByLabelText('Root note')).toHaveValue('6');
    expect(playbackStatus()).toHaveTextContent('Ready to play');

    await user.click(screen.getByRole('button', { name: 'Enter zen mode' }));
    nextRandom(0);
    await user.keyboard('{Shift>}R{/Shift}');
    expect(heading('G major pentatonic')).toBeInTheDocument();

    await user.click(
      screen.getByRole('spinbutton', { name: 'Metronome tempo' }),
    );
    await user.keyboard('r');
    expect(heading('G major pentatonic')).toBeInTheDocument();
  });

  it('saves the shuffled root', async () => {
    const user = userEvent.setup();
    const app = render(<App />);
    nextRandom(0.99);
    await user.click(screen.getByRole('button', { name: 'Random root' }));
    app.unmount();
    render(<App />);
    expect(heading('B major pentatonic')).toBeInTheDocument();
  });
});
