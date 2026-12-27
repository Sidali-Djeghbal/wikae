// `node:stream` in the browser build: `sendFile` turns a stream into a web ReadableStream, and
// the fs shim already returns one.
export const Readable = {
  toWeb<T>(stream: ReadableStream<T>): ReadableStream<T> {
    return stream;
  },
};
export default { Readable };
