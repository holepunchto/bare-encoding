const test = require('brittle')
const { TextEncoder, TextDecoder } = require('.')
const portable = require('./lib/buffer/portable')

const encodings = ['utf-8', 'utf-16le', 'latin1', 'ascii', 'base64', 'base64url', 'hex']

const bufferEncodings = {
  'utf-8': 'utf8',
  'utf-16le': 'utf16le',
  latin1: 'latin1',
  ascii: 'ascii',
  base64: 'base64',
  base64url: 'base64url',
  hex: 'hex'
}

test('TextEncoder', (t) => {
  const str = 'Hello \u{1f604}'

  const enc = new TextEncoder()

  t.is(enc.encoding, 'utf-8')
  t.alike(enc.encode(str), Buffer.from(str))

  const buf = Buffer.alloc(Buffer.byteLength(str))

  t.alike(enc.encodeInto(str, buf), {
    read: 8,
    written: buf.byteLength
  })

  t.alike(buf, Buffer.from(str))
})

test('TextDecoder', (t) => {
  const str = 'Hello \u{1f604}'
  const buf = Buffer.from(str)

  const dec = new TextDecoder()

  t.is(dec.encoding, 'utf-8')
  t.is(dec.decode(buf), str)

  t.is(dec.decode(buf.subarray(0, 7), { stream: true }), 'Hello ')
  t.is(dec.decode(buf.subarray(7), { stream: true }), '\u{1f604}')
})

test('labels name their encoding', (t) => {
  const labels = {
    'utf-8': ['utf-8', 'utf8', 'UTF8', ' Unicode-1-1-UTF-8 ', 'x-unicode20utf8'],
    'utf-16le': ['utf-16le', 'utf16le', 'utf-16', 'ucs2', 'ucs-2', 'unicode'],
    latin1: ['latin1', 'binary', 'LATIN1'],
    ascii: ['ascii'],
    base64: ['base64'],
    base64url: ['base64url'],
    hex: ['hex', 'HEX']
  }

  for (const [encoding, aliases] of Object.entries(labels)) {
    for (const label of aliases) {
      t.is(new TextEncoder(label).encoding, encoding, label)
      t.is(new TextDecoder(label).encoding, encoding, label)
    }
  }
})

test('unknown labels throw', (t) => {
  for (const label of ['windows-1252', 'utf-32', 'constructor', '']) {
    t.exception(() => new TextEncoder(label), /INVALID_LABEL/)
    t.exception(() => new TextDecoder(label), /INVALID_LABEL/)
  }
})

test('every encoding encodes and decodes as Buffer does', (t) => {
  const random = prng(1)

  for (const encoding of encodings) {
    const bufferEncoding = bufferEncodings[encoding]

    for (let i = 0; i < 100; i++) {
      const bytes = randomBytes(random, 64)
      const string = Buffer.from(bytes).toString(bufferEncoding)

      t.is(new TextDecoder(encoding, { ignoreBOM: true }).decode(bytes), string)

      const input =
        encoding.startsWith('base64') || encoding === 'hex' ? string : randomString(random, 32)

      t.alike(
        Buffer.from(new TextEncoder(encoding).encode(input)),
        Buffer.from(input, bufferEncoding)
      )
    }
  }
})

test('streaming decodes as decoding all of the input at once', (t) => {
  const random = prng(2)

  for (const encoding of encodings) {
    for (let i = 0; i < 200; i++) {
      const bytes = randomBytes(random, 64)
      const decoder = new TextDecoder(encoding, { ignoreBOM: true })

      let result = ''

      for (let start = 0; start < bytes.length;) {
        const end = start + Math.floor(random() * 6)

        result += decoder.decode(bytes.subarray(start, end), { stream: true })
        start = end
      }

      result += decoder.decode()

      t.is(result, Buffer.from(bytes).toString(bufferEncodings[encoding]), encoding)
    }
  }
})

test('streaming does not split a character', (t) => {
  const utf8 = new TextDecoder('utf-8')
  const emoji = Buffer.from('\u{1f600}')

  t.is(utf8.decode(emoji.subarray(0, 1), { stream: true }), '')
  t.is(utf8.decode(emoji.subarray(1, 3), { stream: true }), '')
  t.is(utf8.decode(emoji.subarray(3), { stream: true }), '\u{1f600}')

  const utf16 = new TextDecoder('utf-16le')
  const pair = Buffer.from('\u{1f600}', 'utf16le')

  t.is(utf16.decode(pair.subarray(0, 1), { stream: true }), '')
  t.is(utf16.decode(pair.subarray(1, 2), { stream: true }), '')
  t.is(utf16.decode(pair.subarray(2), { stream: true }), '\u{1f600}')

  const base64 = new TextDecoder('base64')

  t.is(base64.decode(Buffer.from('ab'), { stream: true }), '')
  t.is(base64.decode(Buffer.from('c'), { stream: true }), 'YWJj')
  t.is(base64.decode(Buffer.from('d')), 'ZA==')
})

test('the end of a stream decodes what was held back', (t) => {
  const utf8 = new TextDecoder('utf-8')

  t.is(utf8.decode(Buffer.from([0xf0, 0x9f]), { stream: true }), '')
  t.is(utf8.decode(), '\ufffd')

  const utf16 = new TextDecoder('utf-16le')

  t.is(utf16.decode(Buffer.from([0x41, 0x00, 0x3d, 0xd8]), { stream: true }), 'A')
  t.is(utf16.decode(), '\ud83d')
})

test('a byte order mark is removed unless ignoreBOM is set', (t) => {
  for (const encoding of ['utf-8', 'utf-16le']) {
    const bytes = Buffer.from('\ufeffab', bufferEncodings[encoding])

    t.is(new TextDecoder(encoding).decode(bytes), 'ab', encoding)
    t.is(new TextDecoder(encoding, { ignoreBOM: true }).decode(bytes), '\ufeffab', encoding)
  }
})

test('a byte order mark is only removed at the start of a stream', (t) => {
  const bytes = Buffer.from('\ufeffa\ufeff')
  const decoder = new TextDecoder()

  t.is(decoder.decode(bytes.subarray(0, 1), { stream: true }), '')
  t.is(decoder.decode(bytes.subarray(1), { stream: true }), 'a\ufeff')
  t.is(decoder.decode(bytes.subarray(0, 4)), '\ufeffa')
  t.is(decoder.decode(bytes.subarray(0, 4)), 'a', 'a new stream starts after the end of one')
})

test('a byte order mark is kept for encodings without one', (t) => {
  t.is(new TextDecoder('latin1').decode(Buffer.from([0xfe, 0xff])), '\u00fe\u00ff')
})

test('encodeInto writes only whole characters', (t) => {
  const cases = [
    ['utf-8', 'a\u{1f600}b', 3, { read: 1, written: 1 }],
    ['utf-8', 'a\u{1f600}b', 5, { read: 3, written: 5 }],
    ['utf-8', '\u00e9\u20ac', 4, { read: 1, written: 2 }],
    ['utf-16le', 'a\u{1f600}', 5, { read: 1, written: 2 }],
    ['utf-16le', 'a\u{1f600}', 6, { read: 3, written: 6 }],
    ['latin1', 'abc', 2, { read: 2, written: 2 }],
    ['hex', 'abcdef', 2, { read: 4, written: 2 }],
    ['base64', 'YWJjZGVm', 5, { read: 4, written: 3 }],
    ['base64', 'YWJjZA==', 3, { read: 4, written: 3 }],
    ['base64', 'YWJjZA==', 4, { read: 8, written: 4 }]
  ]

  for (const [encoding, input, length, expected] of cases) {
    const destination = new Uint8Array(length)
    const result = new TextEncoder(encoding).encodeInto(input, destination)

    t.alike(result, expected, `${encoding} ${JSON.stringify(input)} into ${length}`)
    t.alike(
      Buffer.from(destination.subarray(0, result.written)),
      Buffer.from(input.slice(0, result.read), bufferEncodings[encoding]),
      'writes the bytes of what was read'
    )
  }
})

test('encodings without Buffer match Buffer', (t) => {
  const random = prng(3)

  for (const encoding of Object.values(bufferEncodings)) {
    for (let i = 0; i < 200; i++) {
      const bytes = randomBytes(random, 64)

      t.is(portable.decode(bytes, encoding), Buffer.from(bytes).toString(encoding))

      const input =
        encoding.startsWith('base64') || encoding === 'hex'
          ? Buffer.from(bytes).toString(encoding)
          : randomString(random, 32)

      t.alike(Buffer.from(portable.encode(input, encoding)), Buffer.from(input, encoding))
    }
  }
})

function prng(seed) {
  return function random() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
}

function randomBytes(random, max) {
  const bytes = new Uint8Array(Math.floor(random() * max))

  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = random() < 0.3 ? 0xc0 + Math.floor(random() * 64) : Math.floor(random() * 256)
  }

  return bytes
}

function randomString(random, max) {
  let string = ''

  for (let i = Math.floor(random() * max); i > 0; i--) {
    const kind = random()

    if (kind < 0.4) string += String.fromCharCode(0x20 + Math.floor(random() * 0x5f))
    else if (kind < 0.6) string += String.fromCharCode(0x80 + Math.floor(random() * 0x780))
    else if (kind < 0.75) string += String.fromCharCode(0x800 + Math.floor(random() * 0xd000))
    else if (kind < 0.9) string += String.fromCodePoint(0x10000 + Math.floor(random() * 0xfffff))
    else string += String.fromCharCode(0xd800 + Math.floor(random() * 0x800))
  }

  return string
}
