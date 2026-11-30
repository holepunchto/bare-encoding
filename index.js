const buffer = require('#buffer')
const { getEncoding } = require('./lib/encodings')

// https://encoding.spec.whatwg.org/#interface-textencoder
exports.TextEncoder = class TextEncoder {
  // The label is an extension, as the WHATWG TextEncoder only encodes UTF-8.
  constructor(label = 'utf-8') {
    this._encoding = getEncoding(label)
  }

  // https://encoding.spec.whatwg.org/#dom-textencoder-encoding
  get encoding() {
    return this._encoding.name
  }

  // https://encoding.spec.whatwg.org/#dom-textencoder-encode
  encode(input = '') {
    return buffer.encode(`${input}`, this._encoding.buffer)
  }

  // https://encoding.spec.whatwg.org/#dom-textencoder-encodeinto
  encodeInto(input, destination) {
    input = `${input}`
    destination = toBytes(destination)

    const encoding = this._encoding
    const length = destination.byteLength

    const read =
      Math.floor(input.length * encoding.maxBytesPerUnit) <= length
        ? input.length
        : encoding.readLength(input, length)

    const written = buffer.encodeInto(input.slice(0, read), destination, encoding.buffer)

    return { read, written }
  }
}

// https://encoding.spec.whatwg.org/#interface-textdecoder
exports.TextDecoder = class TextDecoder {
  constructor(label = 'utf-8', options = {}) {
    this._encoding = getEncoding(label)
    this._ignoreBOM = options.ignoreBOM === true
    this._bomSeen = false
    this._pending = null
  }

  // https://encoding.spec.whatwg.org/#dom-textdecoder-encoding
  get encoding() {
    return this._encoding.name
  }

  // https://encoding.spec.whatwg.org/#dom-textdecoder-ignorebom
  get ignoreBOM() {
    return this._ignoreBOM
  }

  // https://encoding.spec.whatwg.org/#dom-textdecoder-decode
  decode(input, options = {}) {
    const stream = options.stream === true
    const encoding = this._encoding

    let bytes = toBytes(input)

    if (this._pending !== null) {
      bytes = concat(this._pending, bytes)
      this._pending = null
    }

    const end = stream ? encoding.completeLength(bytes) : bytes.byteLength

    if (end < bytes.byteLength) {
      // Copied, as the input may be a Buffer, whose slice() does not copy.
      this._pending = new Uint8Array(bytes.subarray(end))
      bytes = bytes.subarray(0, end)
    }

    let result = buffer.decode(bytes, encoding.buffer)

    // https://encoding.spec.whatwg.org/#concept-td-serialize
    if (!this._bomSeen && result.length > 0) {
      this._bomSeen = true

      if (!this._ignoreBOM && encoding.bom && result.charCodeAt(0) === 0xfeff) {
        result = result.slice(1)
      }
    }

    if (!stream) this._bomSeen = false

    return result
  }
}

function toBytes(input) {
  if (input instanceof Uint8Array) return input

  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
  }

  return new Uint8Array(input)
}

function concat(a, b) {
  const result = new Uint8Array(a.byteLength + b.byteLength)

  result.set(a)
  result.set(b, a.byteLength)

  return result
}
