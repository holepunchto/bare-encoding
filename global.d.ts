import * as encoding from '.'

/** The type of the `TextEncoder` class, used to type the global `TextEncoder` constructor. */
type TextEncoderConstructor = typeof encoding.TextEncoder
/** The type of the `TextDecoder` class, used to type the global `TextDecoder` constructor. */
type TextDecoderConstructor = typeof encoding.TextDecoder

declare global {
  /** WHATWG `TextEncoder`, extended to encode to every supported encoding. */
  type TextEncoder = encoding.TextEncoder
  /** WHATWG `TextDecoder`. Decodes bytes to strings using the encoding given at construction. */
  type TextDecoder = encoding.TextDecoder

  const TextEncoder: TextEncoderConstructor
  const TextDecoder: TextDecoderConstructor
}
