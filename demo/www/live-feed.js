// Asks SpaceAPI for the states of the real hackerspaces, as long as the page is visible.

const SERVER = "https://api.spaceapi.io/"; // One answer with all hackerspaces of the world, about 290 kB
const POLL_PAUSE_MS = 5 * 60 * 1000;
const FIRST_RETRY_PAUSE_MS = 10000; // Each next pause is twice as long, up to the normal pause
const TIMEOUT_MS = 20000;

export class LiveFeed {
  /**
   * @param {(states: Map<string, boolean | undefined>) => void} onStates gets for each hackerspace, by its
   *   name in lower case, whether it is open. Undefined means that the hackerspace does not know
   * @param {() => void} onLost called when the server does not answer. The feed keeps trying
   */
  constructor(onStates, onLost) {
    this.onStates = onStates;
    this.onLost = onLost;
    this.retryPause = FIRST_RETRY_PAUSE_MS;
    this.nextPoll = 0;
    this.stopped = new AbortController();
    document.addEventListener("visibilitychange", () => this.schedule(), { signal: this.stopped.signal });
    this.schedule();
  }

  /** Waits for the next poll. A hidden page does not poll. */
  schedule() {
    clearTimeout(this.timer);
    if (document.hidden || this.isPolling) return;
    this.timer = setTimeout(() => this.poll(), Math.max(0, this.nextPoll - Date.now()));
  }

  async poll() {
    this.isPolling = true;
    let pause = POLL_PAUSE_MS;
    try {
      const signal = AbortSignal.any([this.stopped.signal, AbortSignal.timeout(TIMEOUT_MS)]);
      const response = await fetch(SERVER, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const spaces = await response.json();
      this.onStates(new Map(spaces.map(({ data }) => [data?.space?.toLowerCase(), data?.state?.open ?? undefined])));
      this.retryPause = FIRST_RETRY_PAUSE_MS;
    } catch (error) {
      if (this.stopped.signal.aborted) return;
      console.warn("Cannot read the live states", error);
      pause = this.retryPause;
      this.retryPause = Math.min(this.retryPause * 2, POLL_PAUSE_MS);
      this.onLost();
    }
    this.isPolling = false;
    this.nextPoll = Date.now() + pause;
    this.schedule();
  }

  close() {
    this.stopped.abort();
    clearTimeout(this.timer);
  }
}
