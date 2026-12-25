// The stream only invalidates a snapshot. Never derive a position from a partial event.
export async function readEvents(
  reader: { read(): Promise<{ done: boolean; value?: Uint8Array }> },
  refresh: () => void,
) {
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() ?? "";
    if (buffer.length > 65536) throw new Error("Invalid event stream");
    for (const frame of frames) {
      if (/^event: *(queue|stats)\r?$/m.test(frame)) refresh();
    }
  }
}
