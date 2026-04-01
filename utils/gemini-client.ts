// Embedded EventEmitter to avoid external dependency
class EventEmitter {
    private events: { [key: string]: Function[] } = {};

    on(event: string, listener: Function) {
        if (!this.events[event]) this.events[event] = [];
        this.events[event].push(listener);
        return this;
    }

    off(event: string, listener: Function) {
        if (!this.events[event]) return this;
        this.events[event] = this.events[event].filter(l => l !== listener);
        return this;
    }

    emit(event: string, ...args: any[]) {
        if (!this.events[event]) return false;
        this.events[event].forEach(listener => listener(...args));
        return true;
    }
}


export class Unstable_GeminiWebSocketClient extends EventEmitter {
    private ws: WebSocket | null = null;
    private apiKey: string;
    private model: string;
    private url: string;

    constructor(options: { apiKey: string, model: string }) {
        super();
        this.apiKey = options.apiKey;
        this.model = options.model;

        const host = "generativelanguage.googleapis.com";
        const uri = `wss://${host}/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${this.apiKey}`;
        this.url = uri;

        this.connect();
    }

    private connect() {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
            console.log("WebSocket Connected");
            this.emit('open');
        };

        this.ws.onmessage = async (event) => {
            if (event.data instanceof Blob) {
                // Handle audio blob if needed, though usually Gemini sends JSON text or binary blobs with specific structure
                const arrayBuffer = await event.data.arrayBuffer();
                this.emit('audio', arrayBuffer);
            } else {
                try {
                    const str = event.data.toString();
                    const data = JSON.parse(str);

                    // Route different types of messages
                    // Note: Gemini V1Alpha standard might send different wrapper blobs
                    // For now, assuming standard JSON response for text/control
                    this.emit('content', data);

                    if (data.serverContent?.modelTurn?.parts) {
                        // Check for audio in parts
                        const parts = data.serverContent.modelTurn.parts;
                        for (const part of parts) {
                            if (part.inlineData && part.inlineData.mimeType.startsWith('audio/')) {
                                const audioData = part.inlineData.data;
                                const binaryString = atob(audioData);
                                const len = binaryString.length;
                                const bytes = new Uint8Array(len);
                                for (let i = 0; i < len; i++) {
                                    bytes[i] = binaryString.charCodeAt(i);
                                }
                                this.emit('audio', bytes.buffer);
                            }
                        }
                    }

                } catch (e) {
                    // Sometimes it is raw binary audio
                    if (event.data instanceof ArrayBuffer) {
                        this.emit('audio', event.data);
                    }
                }
            }
        };

        this.ws.onerror = (err) => {
            console.error("WebSocket Error:", err);
            this.emit('error', err);
        };

        this.ws.onclose = () => {
            console.log("WebSocket Closed");
            this.emit('close');
        };
    }

    sendJSON(data: any) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
        }
    }

    sendRealtimeInput(chunks: any | any[]) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

        let parts = Array.isArray(chunks) ? chunks : [chunks];

        // Check if we are sending audio media (base64)
        const isMedia = parts.some(p => p.media);

        if (isMedia) {
            // Realtime streaming audio format
            const mediaChunks = parts.filter(p => p.media).map(p => ({
                mime_type: p.media.mimeType,
                data: p.media.data
            }));

            this.ws.send(JSON.stringify({
                realtime_input: {
                    media_chunks: mediaChunks
                }
            }));
        } else {
            // Text turn input
            this.ws.send(JSON.stringify({
                client_content: {
                    turns: [{
                        role: "user",
                        parts: parts
                    }],
                    turn_complete: true
                }
            }));
        }
    }

    close() {
        if (this.ws) {
            this.ws.close();
        }
    }
}
