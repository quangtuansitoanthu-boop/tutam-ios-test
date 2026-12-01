import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createRosaryWater } from '../../../src/lib/browser/rosary-water';

function createFakeGl() {
  return {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    ARRAY_BUFFER: 5,
    STATIC_DRAW: 6,
    FLOAT: 7,
    TEXTURE_2D: 8,
    TEXTURE_MIN_FILTER: 9,
    TEXTURE_MAG_FILTER: 10,
    TEXTURE_WRAP_S: 11,
    TEXTURE_WRAP_T: 12,
    LINEAR: 13,
    CLAMP_TO_EDGE: 14,
    RGBA: 15,
    UNSIGNED_BYTE: 16,
    COLOR_BUFFER_BIT: 17,
    TRIANGLES: 18,
    createProgram: vi.fn(() => ({})),
    createBuffer: vi.fn(() => ({})),
    createTexture: vi.fn(() => ({})),
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    useProgram: vi.fn(),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    getAttribLocation: vi.fn(() => 0),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    bindTexture: vi.fn(),
    texParameteri: vi.fn(),
    getUniformLocation: vi.fn(() => ({})),
    texImage2D: vi.fn(),
    texSubImage2D: vi.fn(),
    uniform2f: vi.fn(),
    uniform4fv: vi.fn(),
    viewport: vi.fn(),
    drawArrays: vi.fn(),
    finish: vi.fn(),
    clear: vi.fn(),
    deleteShader: vi.fn(),
    deleteBuffer: vi.fn(),
    deleteTexture: vi.fn(),
    deleteProgram: vi.fn()
  };
}

function createFake2dContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    transform: vi.fn(),
    drawImage: vi.fn(),
    fillStyle: '',
    globalAlpha: 1,
    filter: ''
  };
}

describe('rosary-water performance optimizations', () => {
  let pendingFrame: FrameRequestCallback | null;
  let gl: ReturnType<typeof createFakeGl>;
  let area: HTMLElement;
  let canvas: HTMLCanvasElement;
  let getBoundingClientRectSpy: ReturnType<typeof vi.fn>;
  let mutationCallback: MutationCallback | null;

  beforeEach(() => {
    pendingFrame = null;
    mutationCallback = null;
    gl = createFakeGl();
    const ctx2d = createFake2dContext();

    getBoundingClientRectSpy = vi.fn(() => ({
      left: 10,
      top: 20,
      width: 300,
      height: 400,
      right: 310,
      bottom: 420,
      x: 10,
      y: 20,
      toJSON: () => ({})
    }));

    const areaListeners = new Map<string, Set<EventListener>>();
    area = {
      clientWidth: 300,
      clientHeight: 400,
      classList: { contains: () => false },
      getBoundingClientRect: getBoundingClientRectSpy,
      closest: () => null,
      querySelectorAll: () => [],
      addEventListener: (type: string, fn: EventListener) => {
        if (!areaListeners.has(type)) areaListeners.set(type, new Set());
        areaListeners.get(type)!.add(fn);
      },
      removeEventListener: (type: string, fn: EventListener) => {
        areaListeners.get(type)?.delete(fn);
      },
      dispatchEvent: (event: Event) => {
        areaListeners.get(event.type)?.forEach((fn) => fn(event));
        return true;
      }
    } as unknown as HTMLElement;

    canvas = {
      width: 0,
      height: 0,
      dataset: {},
      getContext: vi.fn((type: string) => (type === 'webgl' ? gl : null)),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    } as unknown as HTMLCanvasElement;

    const sourceCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ctx2d)
    };

    const docElement = {
      dataset: {} as Record<string, string>
    };

    vi.stubGlobal('document', {
      hidden: false,
      documentElement: docElement,
      createElement: vi.fn(() => sourceCanvas),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    });

    vi.stubGlobal('window', {
      devicePixelRatio: 1,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    });

    vi.stubGlobal('performance', { now: () => 100 });
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      pendingFrame = cb;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('getComputedStyle', vi.fn(() => ({
      getPropertyValue: () => '#ffffff',
      backgroundImage: 'none'
    })));
    vi.stubGlobal('MutationObserver', class {
      constructor(cb: MutationCallback) {
        mutationCallback = cb;
      }
      observe = vi.fn();
      disconnect = vi.fn();
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('caches area bounds instead of calling getBoundingClientRect on every draw or pointermove', () => {
    const water = createRosaryWater(area, canvas);
    water.setEnabled(true);

    area.dispatchEvent(Object.assign(new Event('pointerdown'), {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      clientX: 20,
      clientY: 30
    }));

    const callsAfterDown = getBoundingClientRectSpy.mock.calls.length;
    expect(callsAfterDown).toBe(1);

    pendingFrame?.(116);
    expect(getBoundingClientRectSpy.mock.calls.length).toBe(1);

    area.dispatchEvent(Object.assign(new Event('pointermove'), {
      pointerId: 1,
      clientX: 40,
      clientY: 50
    }));
    area.dispatchEvent(Object.assign(new Event('pointermove'), {
      pointerId: 1,
      clientX: 60,
      clientY: 70
    }));
    pendingFrame?.(132);

    expect(getBoundingClientRectSpy.mock.calls.length).toBe(1);
    water.destroy();
  });

  it('skips wave creation and clears canvas when data-performance is efficient', () => {
    (document.documentElement as { dataset: Record<string, string> }).dataset.performance = 'efficient';
    const water = createRosaryWater(area, canvas);
    water.setEnabled(true);

    water.pulse();
    expect(pendingFrame).toBeNull();
    expect(canvas.dataset.waterActive).toBe('false');

    (document.documentElement as { dataset: Record<string, string> }).dataset.performance = '';
    mutationCallback?.([], {} as MutationObserver);
    water.pulse();
    expect(pendingFrame).not.toBeNull();

    water.destroy();
  });
});
