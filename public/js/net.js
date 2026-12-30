// ============================================================================
// DEAD FRONTIER: FAIRVIEW HOLDOUT — WebSocket Multiplayer & Market Client
// ============================================================================

class NetworkClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.playerId = null;
    this.onlineCount = 1;
    this.handlers = {};
    this.reconnectTimer = null;
  }

  on(type, fn) {
    this.handlers[type] = fn;
  }

  connect(helloPayload) {
    this.helloPayload = helloPayload;
    if (location.protocol === "file:") {
      console.warn("Running from file:// — multiplayer server offline, using local simulation mode.");
      return;
    }

    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${proto}//${location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch (e) {
      console.warn("WebSocket connection failed, falling back to local mode:", e);
      return;
    }

    this.ws.onopen = () => {
      this.connected = true;
      if (this.handlers["status"]) this.handlers["status"](true);
      this.send({ type: "hello", ...this.helloPayload });
    };

    this.ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "welcome") {
          this.playerId = msg.playerId;
          this.onlineCount = msg.onlineCount || 1;
        }
        if (msg.onlineCount !== undefined) {
          this.onlineCount = msg.onlineCount;
        }
        const h = this.handlers[msg.type];
        if (h) h(msg);
      } catch (err) {
        console.error("WS parse error", err);
      }
    };

    this.ws.onclose = () => {
      this.connected = false;
      if (this.handlers["status"]) this.handlers["status"](false);
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => {
        if (this.helloPayload) this.connect(this.helloPayload);
      }, 3000);
    };

    this.ws.onerror = () => {
      // handled in onclose
    };
  }

  send(obj) {
    if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }
}

window.DF_NET = new NetworkClient();
