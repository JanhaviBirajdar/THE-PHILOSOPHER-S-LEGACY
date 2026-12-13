import { SpellId } from '../game-state/types';

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  crouch: boolean;
  jumpQueued: boolean;
  interactQueued: boolean;
  castQueued: boolean;
  // Analog mobile joystick vector (-1..1)
  joyX: number;
  joyY: number;
  // Camera look accumulator (radians)
  lookDeltaX: number;
  lookDeltaY: number;
  zoomDelta: number;
}

type ActionCallback = () => void;
type SpellKeyCallback = (index: number) => void;

class InputManager {
  public state: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    crouch: false,
    jumpQueued: false,
    interactQueued: false,
    castQueued: false,
    joyX: 0,
    joyY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
    zoomDelta: 0,
  };

  private isPointerDown = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private dragDistance = 0;
  private attached = false;

  private uiCallbacks: {
    onToggleInventory?: ActionCallback;
    onToggleJournal?: ActionCallback;
    onToggleMap?: ActionCallback;
    onTogglePause?: ActionCallback;
    onToggleSpellWheel?: ActionCallback;
    onSpellKey?: SpellKeyCallback;
    onAdvanceDialogue?: ActionCallback;
  } = {};

  public setUICallbacks(cbs: typeof this.uiCallbacks): void {
    this.uiCallbacks = cbs;
  }

  public attach(): () => void {
    if (this.attached) return () => {};
    this.attached = true;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const code = e.code;
      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          this.state.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.state.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.state.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.state.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.state.sprint = true;
          break;
        case 'KeyC':
          this.state.crouch = !this.state.crouch;
          break;
        case 'Space':
          if (!e.repeat) {
            this.state.jumpQueued = true;
            this.uiCallbacks.onAdvanceDialogue?.();
          }
          break;
        case 'KeyE':
          if (!e.repeat) this.state.interactQueued = true;
          break;
        case 'KeyF':
          if (!e.repeat) this.state.castQueued = true;
          break;
        case 'KeyQ':
          if (!e.repeat) this.uiCallbacks.onToggleSpellWheel?.();
          break;
        case 'Tab':
          e.preventDefault();
          if (!e.repeat) this.uiCallbacks.onToggleInventory?.();
          break;
        case 'KeyJ':
          if (!e.repeat) this.uiCallbacks.onToggleJournal?.();
          break;
        case 'KeyM':
          if (!e.repeat) this.uiCallbacks.onToggleMap?.();
          break;
        case 'Escape':
          if (!e.repeat) this.uiCallbacks.onTogglePause?.();
          break;
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
        case 'Digit5':
        case 'Digit6': {
          const idx = Number(code.replace('Digit', '')) - 1;
          this.uiCallbacks.onSpellKey?.(idx);
          break;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.state.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.state.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.state.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.state.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.state.sprint = false;
          break;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-ui-interactive="true"]')) return;
      if (e.button === 0 || e.button === 2) {
        this.isPointerDown = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.dragDistance = 0;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement) {
        this.state.lookDeltaX += e.movementX * 0.0024;
        this.state.lookDeltaY += e.movementY * 0.0022;
        return;
      }
      if (!this.isPointerDown) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.dragDistance += Math.hypot(dx, dy);
      this.state.lookDeltaX += dx * 0.0042;
      this.state.lookDeltaY += dy * 0.0036;
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0 && this.isPointerDown && this.dragDistance < 5) {
        const target = e.target as HTMLElement | null;
        if (!target?.closest('[data-ui-interactive="true"]')) {
          this.state.castQueued = true;
        }
      }
      this.isPointerDown = false;
    };

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-ui-interactive="true"]')) return;
      this.state.zoomDelta += e.deltaY * 0.004;
    };

    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-ui-interactive="true"]')) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('contextmenu', onContextMenu);

    return () => {
      this.attached = false;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }

  public setMobileJoystick(x: number, y: number): void {
    this.state.joyX = x;
    this.state.joyY = y;
  }

  public setMobileSprint(active: boolean): void {
    this.state.sprint = active;
  }

  public triggerJump(): void {
    this.state.jumpQueued = true;
  }

  public triggerInteract(): void {
    this.state.interactQueued = true;
  }

  public triggerCast(): void {
    this.state.castQueued = true;
  }

  public consumeLookDelta(): { x: number; y: number; zoom: number } {
    const out = {
      x: this.state.lookDeltaX,
      y: this.state.lookDeltaY,
      zoom: this.state.zoomDelta,
    };
    this.state.lookDeltaX = 0;
    this.state.lookDeltaY = 0;
    this.state.zoomDelta = 0;
    return out;
  }

  public resetMovement(): void {
    this.state.forward = false;
    this.state.backward = false;
    this.state.left = false;
    this.state.right = false;
    this.state.sprint = false;
    this.state.joyX = 0;
    this.state.joyY = 0;
  }
}

export const inputManager = new InputManager();

export const SPELL_ORDER: SpellId[] = ['lumis', 'kinetis', 'reparo', 'aegis', 'ventus', 'accio'];
