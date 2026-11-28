import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotePlayer } from '../platform/audio/NotePlayer';
import { writeStored } from '../platform/storage/local';
import { SETTINGS_KEY } from '../platform/storage/settings';
import { playbackStatus, renderFullPage } from '../test/renderApp';
import { App } from './App';

afterEach(() => vi.restoreAllMocks());

const heading = (name: string) => screen.getByRole('heading', { name });
const picker = () => screen.getByRole('dialog', { name: 'Choose a scale' });

/**
 * Random picks run through every scale in list order, then every root, less
 * the current pair. From C major pentatonic with any scale allowed, the 47
 * choices start at C# major pentatonic and end at B natural minor.
 */
function nextRandom(value: number) {
  vi.spyOn(Math, 'random').mockReturnValue(value);
}

describe('random scale', () => {
  it('picks a different root and scale from the circle', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const random = screen.getByRole('button', { name: 'Random scale' });
    expect(random).toHaveAttribute('aria-keyshortcuts', 'R');
    expect(random).toHaveAttribute('title', 'Random scale (R)');

    nextRandom(0);
    await user.click(random);
    expect(heading('C# major pentatonic')).toBeInTheDocument();
    nextRandom(0.999);
    await user.click(random);
    expect(heading('B natural minor')).toBeInTheDocument();
    expect(container.querySelector('.practice-space')).toHaveAttribute(
      'data-quality',
      'minor',
    );
    expect(random).toHaveFocus();
  });

  it('limits picks to the group chosen in the picker and saves it', async () => {
    const user = userEvent.setup();
    const app = render(<App />);
    await user.click(
      screen.getByRole('button', { name: 'C major pentatonic' }),
    );
    expect(within(picker()).getByRole('radio', { name: 'Any' })).toBeChecked();

    await user.click(
      within(picker()).getByRole('radio', { name: 'Pentatonic' }),
    );
    // Of 23 pentatonic choices, the twelfth is the first minor one.
    nextRandom(0.5);
    await user.click(
      within(picker()).getByRole('button', {
        name: 'Random pentatonic scale',
      }),
    );
    expect(heading('C minor pentatonic')).toBeInTheDocument();
    // The picker stays open and shows the new choice.
    expect(within(picker()).getByRole('radio', { name: 'C' })).toBeChecked();
    expect(
      within(picker()).getByRole('radio', { name: 'Minor pentatonic' }),
    ).toBeChecked();

    await user.click(
      within(picker()).getByRole('radio', { name: 'Seven-note' }),
    );
    nextRandom(0);
    await user.click(
      within(picker()).getByRole('button', {
        name: 'Random seven-note scale',
      }),
    );
    expect(heading('C major')).toBeInTheDocument();

    app.unmount();
    render(<App />);
    expect(
      screen.getByRole('button', { name: 'Random seven-note scale' }),
    ).toHaveAttribute('title', 'Random seven-note scale (R)');
  });

  it('picks with R in both views, stopping playback, but not while typing', async () => {
    const play = vi
      .spyOn(NotePlayer.prototype, 'play')
      .mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderFullPage();
    await user.click(screen.getByRole('button', { name: /Play ascending/ }));
    expect(play).toHaveBeenCalledOnce();
    expect(playbackStatus()).toHaveTextContent('Playing');

    nextRandom(0);
    await user.keyboard('r');
    expect(heading('C# major pentatonic')).toBeInTheDocument();
    expect(playbackStatus()).toHaveTextContent('Ready to play');

    await user.click(screen.getByRole('button', { name: 'Enter zen mode' }));
    nextRandom(0.999);
    await user.keyboard('{Shift>}R{/Shift}');
    expect(heading('B natural minor')).toBeInTheDocument();

    await user.click(
      screen.getByRole('spinbutton', { name: 'Metronome tempo' }),
    );
    await user.keyboard('r');
    expect(heading('B natural minor')).toBeInTheDocument();
  });

  it('defaults to any scale for settings saved before random picks existed', () => {
    writeStored(SETTINGS_KEY, {
      root: 2,
      scaleId: 'major',
      tempo: 90,
      volume: 80,
      view: 'zen',
    });
    render(<App />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Random scale' }),
    ).toBeInTheDocument();
  });

  it('treats an unknown saved group as unreadable settings', () => {
    writeStored(SETTINGS_KEY, {
      root: 2,
      scaleId: 'major',
      tempo: 90,
      randomFrom: 'blues',
      view: 'zen',
    });
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Default settings are in use',
    );
  });
});
