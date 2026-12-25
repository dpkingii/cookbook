import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const started = vi.fn();
const resumed = vi.fn(async () => {});
const vibrate = vi.fn();
let state = "running";

const param = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
const node = { frequency: param, gain: param, type: "", connect: (to: unknown) => to, start: started, stop() {} };

class FakeAudio {
  currentTime = 0;
  destination = {};
  get state() {
    return state;
  }
  resume = resumed;
  createOscillator = () => node;
  createGain = () => node;
}

let sound: typeof import("./chime");

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal("AudioContext", FakeAudio);
  vi.stubGlobal("navigator", { vibrate });
  state = "running";
  sound = await import("./chime");
});
afterEach(() => void vi.unstubAllGlobals());

describe("chime", () => {
  it("vibrates even when nothing has let it play sound yet", () => {
    sound.chime();
    expect(vibrate).toHaveBeenCalledOnce();
    expect(started).not.toHaveBeenCalled();
  });

  it("plays once unlocked", () => {
    sound.unlockAudio();
    sound.chime();
    expect(started).toHaveBeenCalledTimes(3);
    expect(resumed).not.toHaveBeenCalled();
  });

  it.each(["suspended", "interrupted"])("wakes audio that is %s, on a tap and when a timer ends", (asleep) => {
    state = asleep;
    sound.unlockAudio();
    expect(resumed).toHaveBeenCalledTimes(1);
    sound.chime();
    expect(resumed).toHaveBeenCalledTimes(2);
  });
});
