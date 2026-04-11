export function negotiateMimeType(): string {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export function createRecorder(stream: MediaStream, mimeType: string): MediaRecorder {
  return new MediaRecorder(stream, mimeType ? { mimeType } : {});
}

export function stopAndCollect(recorder: MediaRecorder): Promise<Blob> {
  return new Promise((resolve) => {
    const chunks: Blob[] = [];
    const originalHandler = recorder.ondataavailable;

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
      if (originalHandler) originalHandler.call(recorder, e);
    };

    recorder.onstop = () => {
      const mimeType = recorder.mimeType || 'audio/webm';
      resolve(new Blob(chunks, { type: mimeType }));
    };

    if (recorder.state === 'recording') {
      recorder.stop();
    } else {
      resolve(new Blob([], { type: recorder.mimeType || 'audio/webm' }));
    }
  });
}
