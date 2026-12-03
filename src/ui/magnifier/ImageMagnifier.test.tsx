import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { createStore, setLanguage, type EngineStore } from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import {
  EXPERT_AREAS,
  OFFICER_AREAS,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
  hitAt,
  toPhotoPoint,
  type HitRect,
  type PhotoPoint,
} from './hitAreas';
import { ImageMagnifier, useMagnifier } from './ImageMagnifier';

function newStore(language: 'VI' | 'EN'): EngineStore {
  const store = createStore(freshEngineForTest());
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  return store;
}

/** The owning screen: a tab number as the reset key, the magnifier and a recording click handler. */
function Screen({
  store,
  tab,
  onPhotoClick,
}: {
  store: EngineStore;
  tab: number;
  onPhotoClick?: (point: PhotoPoint) => void;
}) {
  const magnifier = useMagnifier(tab);
  return (
    <ImageMagnifier store={store} magnifier={magnifier} onPhotoClick={onPhotoClick}>
      <div data-testid="photo-content">photo</div>
    </ImageMagnifier>
  );
}

const button = () => screen.getByTestId('magnifier-button');
const photo = () => screen.getByTestId('magnifier-photo');
const hint = () => screen.getByTestId('magnifier-hint').textContent;
const pressed = () => button().getAttribute('aria-pressed');
const pressM = (init: KeyboardEventInit = {}) =>
  act(() => {
    fireEvent.keyDown(window, { code: 'KeyM', key: 'm', ...init });
  });

/** jsdom lays nothing out, so give the photo a box: its top-left at (10, 20), shown at `scale` of its size. */
function layOut(scale = 1) {
  vi.spyOn(photo(), 'getBoundingClientRect').mockReturnValue({
    left: 10,
    top: 20,
    width: PHOTO_WIDTH * scale,
    height: PHOTO_HEIGHT * scale,
    right: 10 + PHOTO_WIDTH * scale,
    bottom: 20 + PHOTO_HEIGHT * scale,
    x: 10,
    y: 20,
    toJSON: () => ({}),
  });
}
const moveTo = (x: number, y: number) => fireEvent.pointerMove(photo(), { clientX: 10 + x, clientY: 20 + y });

describe('useMagnifier and the on/off rules (R28.2-R28.8, D-12)', () => {
  test('starts off on mount (R28.8)', () => {
    render(<Screen store={newStore('EN')} tab={1} />);
    expect(pressed()).toBe('false');
    expect(screen.queryByTestId('magnifier-lens')).toBeNull();
  });

  test('the button turns it on and a second click turns it off', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    fireEvent.click(button());
    expect(pressed()).toBe('true');
    fireEvent.click(button());
    expect(pressed()).toBe('false');
  });

  test('M turns it on and M again turns it off', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    pressM();
    expect(pressed()).toBe('true');
    pressM();
    expect(pressed()).toBe('false');
  });

  test('a button click and M share one flag', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    fireEvent.click(button());
    pressM();
    expect(pressed()).toBe('false');
  });

  test('a changed reset key (tab or thread switch) turns it off', () => {
    const store = newStore('EN');
    const { rerender } = render(<Screen store={store} tab={2} />);
    pressM();
    expect(pressed()).toBe('true');
    rerender(<Screen store={store} tab={1} />);
    expect(pressed()).toBe('false');
    // It stays off on the way back and can be turned on again.
    rerender(<Screen store={store} tab={2} />);
    expect(pressed()).toBe('false');
    pressM();
    expect(pressed()).toBe('true');
  });

  test('a rerender with the same reset key keeps it on', () => {
    const store = newStore('EN');
    const { rerender } = render(<Screen store={store} tab={2} />);
    pressM();
    rerender(<Screen store={store} tab={2} />);
    expect(pressed()).toBe('true');
  });

  test('closing the screen turns it off: a reopened screen starts off (R28.4, R28.8)', () => {
    const store = newStore('EN');
    const first = render(<Screen store={store} tab={2} />);
    pressM();
    expect(pressed()).toBe('true');
    first.unmount();
    render(<Screen store={store} tab={2} />);
    expect(pressed()).toBe('false');
    expect(screen.queryByTestId('magnifier-lens')).toBeNull();
  });

  test('turnOff() turns it off and does nothing when it is already off', () => {
    let handle!: ReturnType<typeof useMagnifier>;
    function Probe() {
      handle = useMagnifier('a');
      return <span data-testid="probe">{String(handle.active)}</span>;
    }
    render(<Probe />);
    act(() => handle.turnOff());
    expect(screen.getByTestId('probe').textContent).toBe('false');
    act(() => handle.toggle());
    expect(screen.getByTestId('probe').textContent).toBe('true');
    act(() => handle.turnOff());
    expect(screen.getByTestId('probe').textContent).toBe('false');
  });
});

describe('the M key (R28.2)', () => {
  test('matches the physical key, ignores other keys, repeats and modified presses', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyN', key: 'm' });
    });
    expect(pressed()).toBe('false');
    pressM({ repeat: true });
    pressM({ ctrlKey: true });
    pressM({ altKey: true });
    pressM({ metaKey: true });
    expect(pressed()).toBe('false');
    // A layout where the key labelled "M" is elsewhere still works by code.
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyM', key: 'ь' });
    });
    expect(pressed()).toBe('true');
  });

  test('the listener exists only while the button is shown', () => {
    const toggle = vi.fn();
    const store = newStore('EN');
    const view = render(
      <ImageMagnifier store={store} magnifier={{ active: false, toggle }}>
        <i />
      </ImageMagnifier>,
    );
    pressM();
    expect(toggle).toHaveBeenCalledTimes(1);
    view.unmount();
    pressM();
    expect(toggle).toHaveBeenCalledTimes(1);
  });
});

describe('what the player sees (R28.1, R28.3, R28.5, R28.6)', () => {
  test('off: the button is labelled with M, unpressed; the turn-on line shows; the cursor is normal', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    expect(button().textContent).toBe(`${uiEn[UI_KEYS.magnifierButton]} M`);
    expect(pressed()).toBe('false');
    expect(hint()).toBe(uiEn[UI_KEYS.magnifierTurnOn]);
    expect(photo().style.cursor).toBe('auto');
  });

  test('on: the button is pressed; the click prompt shows; the cursor is hidden over the photo', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    pressM();
    expect(pressed()).toBe('true');
    expect(hint()).toBe(uiEn[UI_KEYS.magnifierClickPrompt]);
    expect(hint()).toBe('Click a suspicious spot');
    expect(photo().style.cursor).toBe('none');
  });

  test('the same lines in Vietnamese', () => {
    render(<Screen store={newStore('VI')} tab={2} />);
    expect(button().textContent).toBe(`${uiVi[UI_KEYS.magnifierButton]} M`);
    expect(hint()).toBe(uiVi[UI_KEYS.magnifierTurnOn]);
    pressM();
    expect(hint()).toBe(uiVi[UI_KEYS.magnifierClickPrompt]);
  });

  test('on: a round lens follows the pointer and shows an enlarged copy of the photo', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    layOut();
    pressM();
    expect(screen.queryByTestId('magnifier-lens')).toBeNull();
    moveTo(200, 100);
    const lens = screen.getByTestId('magnifier-lens');
    expect(lens.getAttribute('aria-label')).toBe(uiEn[UI_KEYS.magnifierLens]);
    expect(lens.style.borderRadius).toBe('50%');
    expect(lens.style.left).toBe('140px');
    expect(lens.style.top).toBe('40px');
    // The photo is drawn once in the photo and once, aria-hidden and enlarged, in the lens.
    expect(screen.getAllByTestId('photo-content')).toHaveLength(2);
    const copy = lens.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(copy.style.transform).toContain('scale(2.5)');
    moveTo(300, 150);
    expect(screen.getByTestId('magnifier-lens').style.left).toBe('240px');
  });

  test('off: no lens, however the pointer moves; turning off hides it and restores the cursor (R28.5)', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    layOut();
    moveTo(50, 50);
    expect(screen.queryByTestId('magnifier-lens')).toBeNull();
    pressM();
    moveTo(50, 50);
    expect(screen.getByTestId('magnifier-lens')).toBeTruthy();
    pressM();
    expect(screen.queryByTestId('magnifier-lens')).toBeNull();
    expect(photo().style.cursor).toBe('auto');
    expect(pressed()).toBe('false');
    expect(screen.getAllByTestId('photo-content')).toHaveLength(1);
  });

  test('the lens goes when the pointer leaves the photo', () => {
    render(<Screen store={newStore('EN')} tab={2} />);
    layOut();
    pressM();
    moveTo(50, 50);
    fireEvent.pointerLeave(photo());
    expect(screen.queryByTestId('magnifier-lens')).toBeNull();
  });

  test('toolbarStart renders in the same toolbar before the button', () => {
    const store = newStore('EN');
    render(
      <ImageMagnifier
        store={store}
        magnifier={{ active: false, toggle: () => undefined }}
        toolbarStart={<button type="button">Check</button>}
      >
        <i />
      </ImageMagnifier>,
    );
    const toolbar = button().parentElement as HTMLElement;
    expect(Array.from(toolbar.children).map((c) => c.textContent)).toEqual([
      'Check',
      `${uiEn[UI_KEYS.magnifierButton]} M`,
    ]);
  });
});

describe('clicks on the photo (R17.6, R17.7, R28.7)', () => {
  test('off: onPhotoClick is not called, even on an anomaly', () => {
    const store = newStore('EN');
    const onPhotoClick = vi.fn();
    render(<Screen store={store} tab={2} onPhotoClick={onPhotoClick} />);
    layOut();
    const rect = EXPERT_AREAS.SIX_FINGER;
    fireEvent.click(photo(), { clientX: 10 + rect.x + 5, clientY: 20 + rect.y + 5 });
    expect(onPhotoClick).not.toHaveBeenCalled();
  });

  test('on: onPhotoClick gets the point in photo-local coordinates, and the magnifier dispatches nothing itself', () => {
    const store = newStore('EN');
    const before = store.getState();
    const onPhotoClick = vi.fn<(point: PhotoPoint) => void>();
    render(<Screen store={store} tab={2} onPhotoClick={onPhotoClick} />);
    layOut();
    pressM();
    const rect = EXPERT_AREAS.SIX_FINGER;
    fireEvent.click(photo(), { clientX: 10 + rect.x + 5, clientY: 20 + rect.y + 5 });
    expect(onPhotoClick).toHaveBeenCalledTimes(1);
    const point = onPhotoClick.mock.calls[0]![0];
    expect(point).toEqual({ x: rect.x + 5, y: rect.y + 5 });
    expect(hitAt('EXPERT', point.x, point.y)).toBe('SIX_FINGER');
    expect(store.getState()).toBe(before);
  });

  test('a photo shown at half size still maps the click to photo-local coordinates', () => {
    const onPhotoClick = vi.fn<(point: PhotoPoint) => void>();
    render(<Screen store={newStore('EN')} tab={2} onPhotoClick={onPhotoClick} />);
    layOut(0.5);
    pressM();
    const rect = EXPERT_AREAS.CERT_TEXT;
    fireEvent.click(photo(), { clientX: 10 + (rect.x + 10) / 2, clientY: 20 + (rect.y + 10) / 2 });
    expect(onPhotoClick.mock.calls[0]![0]).toEqual({ x: rect.x + 10, y: rect.y + 10 });
  });

  test('after turning off, a click on an anomaly gives nothing again', () => {
    const onPhotoClick = vi.fn();
    render(<Screen store={newStore('EN')} tab={2} onPhotoClick={onPhotoClick} />);
    layOut();
    pressM();
    pressM();
    fireEvent.click(photo(), { clientX: 10 + 320, clientY: 20 + 240 });
    expect(onPhotoClick).not.toHaveBeenCalled();
  });
});

const inside = (rect: HitRect) => [
  [rect.x, rect.y],
  [rect.x + rect.width - 1, rect.y],
  [rect.x, rect.y + rect.height - 1],
  [rect.x + rect.width - 1, rect.y + rect.height - 1],
  [rect.x + rect.width / 2, rect.y + rect.height / 2],
] as const;
const outside = (rect: HitRect) => [
  [rect.x - 1, rect.y + 1],
  [rect.x + 1, rect.y - 1],
  [rect.x + rect.width, rect.y + 1],
  [rect.x + 1, rect.y + rect.height],
] as const;
const overlap = (a: HitRect, b: HitRect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('hitAt', () => {
  test.each(Object.entries(EXPERT_AREAS))('EXPERT %s: hit inside, miss outside', (id, rect) => {
    for (const [x, y] of inside(rect)) expect(hitAt('EXPERT', x, y)).toBe(id);
    for (const [x, y] of outside(rect)) expect(hitAt('EXPERT', x, y)).not.toBe(id);
  });

  test.each(Object.entries(OFFICER_AREAS))('OFFICER %s: hit inside, miss outside', (id, rect) => {
    for (const [x, y] of inside(rect)) expect(hitAt('OFFICER', x, y)).toBe(id);
    for (const [x, y] of outside(rect)) expect(hitAt('OFFICER', x, y)).not.toBe(id);
  });

  test('the photo area outside every rectangle gives null (R17.7)', () => {
    expect(hitAt('EXPERT', 0, 0)).toBeNull();
    expect(hitAt('EXPERT', 460, 340)).toBeNull();
    expect(hitAt('EXPERT', 240, 40)).toBeNull();
    expect(hitAt('OFFICER', 0, 0)).toBeNull();
    expect(hitAt('OFFICER', 460, 20)).toBeNull();
    expect(hitAt('OFFICER', 400, 200)).toBeNull();
  });

  test('a point outside the photo gives null', () => {
    expect(hitAt('EXPERT', -5, -5)).toBeNull();
    expect(hitAt('EXPERT', PHOTO_WIDTH + 5, PHOTO_HEIGHT + 5)).toBeNull();
    expect(hitAt('OFFICER', -1, 300)).toBeNull();
  });

  test('the two photos do not share a hit: a finding point on the expert photo is not a hit', () => {
    const { x, y } = OFFICER_AREAS.INSIGNIA;
    expect(hitAt('OFFICER', x + 1, y + 1)).toBe('INSIGNIA');
    expect(hitAt('EXPERT', x + 1, y + 1)).toBeNull();
  });

  test.each([
    ['EXPERT', EXPERT_AREAS],
    ['OFFICER', OFFICER_AREAS],
  ] as const)('%s rectangles lie inside the photo and do not overlap', (_name, areas) => {
    const rects = Object.values(areas) as HitRect[];
    for (const r of rects) {
      expect(r.width).toBeGreaterThan(0);
      expect(r.height).toBeGreaterThan(0);
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(PHOTO_WIDTH);
      expect(r.y + r.height).toBeLessThanOrEqual(PHOTO_HEIGHT);
    }
    rects.forEach((a, i) => rects.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });

  test('the laptop has two areas and the phone three, named as the Engine names them', () => {
    expect(Object.keys(EXPERT_AREAS).sort()).toEqual(['CERT_TEXT', 'SIX_FINGER']);
    expect(Object.keys(OFFICER_AREAS).sort()).toEqual(['ACCOUNT', 'INSIGNIA', 'NAMEPLATE']);
  });
});

describe('toPhotoPoint', () => {
  test('maps a client position through the photo box to photo-local coordinates', () => {
    const box = { left: 100, top: 50, width: PHOTO_WIDTH / 2, height: PHOTO_HEIGHT / 2 };
    expect(toPhotoPoint(box, 100, 50)).toEqual({ x: 0, y: 0 });
    expect(toPhotoPoint(box, 150, 80)).toEqual({ x: 100, y: 60 });
  });

  test('a box with no area gives null', () => {
    expect(toPhotoPoint({ left: 0, top: 0, width: 0, height: 0 }, 5, 5)).toBeNull();
    expect(toPhotoPoint({ left: 0, top: 0, width: 10, height: 0 }, 5, 5)).toBeNull();
  });
});
