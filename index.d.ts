import Buffer from 'bare-buffer'

/**
 * The canonical name of a supported encoding. The WHATWG name is used where the WHATWG Encoding
 * Standard has the encoding, and the `Buffer` name otherwise.
 */
export type Encoding = 'utf-8' | 'utf-16le' | 'latin1' | 'ascii' | 'base64' | 'base64url' | 'hex'

/**
 * WHATWG `TextEncoder`, extended to encode to every supported encoding rather than only UTF-8.
 */
export interface TextEncoder {
  /** The canonical name of the encoding, `'utf-8'` by default. */
  readonly encoding: Encoding

  /**
   * Encode `input` and return the result as a `Buffer`.
   * @param input - The string to encode.
   */
  encode(input?: string): Buffer
  /**
   * Encode `input` into `destination`. Only whole characters are written, or whole groups for
   * `'base64'`, `'base64url'` and `'hex'`. Returns the number of UTF-16 units of `input` read and
   * the number of bytes written.
   * @param input - The string to encode.
   * @param destination - The buffer to write the bytes into.
   */
  encodeInto(
    input: string,
    destination: ArrayBufferView | ArrayBuffer | SharedArrayBuffer
  ): { read: number; written: number }
}

export class TextEncoder {
  /**
   * Create a `TextEncoder` for `label`. The WHATWG `TextEncoder` takes no label and only encodes
   * UTF-8; accepting a label is an extension.
   * @param label - The encoding label (default `'utf-8'`). Accepted labels are the WHATWG labels of
   * `'utf-8'` and `'utf-16le'`, and the `Buffer` encodings `'utf8'`, `'utf16le'`, `'ucs2'`,
   * `'latin1'`, `'binary'`, `'ascii'`, `'base64'`, `'base64url'` and `'hex'`. `'latin1'`,
   * `'binary'` and `'ascii'` mean what they mean for `Buffer`, not `'windows-1252'` as in the
   * WHATWG Encoding Standard.
   * @throws {INVALID_LABEL} `label` is not a supported encoding.
   */
  constructor(label?: string)
}

export interface TextDecoder {
  /** The canonical name of the encoding this decoder was constructed with. */
  readonly encoding: Encoding

  /** Whether a byte order mark at the start of the input is kept. */
  readonly ignoreBOM: boolean

  /**
   * Decode `input` to a string. If `options.stream` is `true`, holds back the bytes of a character
   * that is incomplete at the end of `input`, or of an incomplete group for `'base64'` and
   * `'base64url'`, for the next call instead of including it in the result. A call without
   * `options.stream` ends the stream and decodes what was held back.
   * @param input - The bytes to decode.
   * @param options - Options; set `stream: true` when `input` is a chunk of a larger stream.
   */
  decode(
    input?: ArrayBufferView | ArrayBuffer | SharedArrayBuffer,
    options?: { stream?: boolean }
  ): string
}

export class TextDecoder {
  /**
   * Create a `TextDecoder` for `label`.
   * @param label - The encoding label (default `'utf-8'`). Accepted labels are the same as for
   * `TextEncoder`.
   * @param options - Options; set `ignoreBOM: true` to keep a byte order mark at the start of
   * `'utf-8'` and `'utf-16le'` input, which is removed by default.
   * @throws {INVALID_LABEL} `label` is not a supported encoding.
   */
  constructor(label?: string, options?: { ignoreBOM?: boolean })
}
