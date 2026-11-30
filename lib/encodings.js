const buffer = require('#buffer')
const errors = require('./errors')
const { isHighSurrogate, isLowSurrogate, hexValue, base64Value } = require('./chars')

const utf8 = {
  name: 'utf-8',
  buffer: 'utf8',
  bom: true,
  maxBytesPerUnit: 3,
  readLength: readUTF8,
  completeLength: completeUTF8
}

const utf16le = {
  name: 'utf-16le',
  buffer: 'utf16le',
  bom: true,
  maxBytesPerUnit: 2,
  readLength: readUTF16LE,
  completeLength: completeUTF16LE
}

const latin1 = singleByte('latin1')
const ascii = singleByte('ascii')

const base64 = groups('base64')
const base64url = groups('base64url')

const hex = {
  name: 'hex',
  buffer: 'hex',
  bom: false,
  maxBytesPerUnit: 1 / 2,
  readLength: (input, length) => readGroups(input, length, 'hex', 2, 1, isHex),
  completeLength: (bytes) => bytes.length
}

const encodings = Object.assign(Object.create(null), {
  'utf-8': utf8,
  utf8,
  'unicode-1-1-utf-8': utf8,
  unicode11utf8: utf8,
  unicode20utf8: utf8,
  'x-unicode20utf8': utf8,

  'utf-16le': utf16le,
  utf16le,
  'utf-16': utf16le,
  ucs2: utf16le,
  'ucs-2': utf16le,
  csunicode: utf16le,
  'iso-10646-ucs-2': utf16le,
  unicode: utf16le,
  unicodefeff: utf16le,

  latin1,
  binary: latin1,
  ascii,

  base64,
  base64url,
  hex
})

// https://encoding.spec.whatwg.org/#concept-encoding-get
exports.getEncoding = function getEncoding(label) {
  const encoding = encodings[`${label}`.trim().toLowerCase()]

  if (encoding === undefined) {
    throw errors.INVALID_LABEL(`The label '${label}' is not a valid encoding`)
  }

  return encoding
}

function singleByte(name) {
  return {
    name,
    buffer: name,
    bom: false,
    maxBytesPerUnit: 1,
    readLength: (input, length) => Math.min(input.length, length),
    completeLength: (bytes) => bytes.length
  }
}

function groups(name) {
  return {
    name,
    buffer: name,
    bom: false,
    maxBytesPerUnit: 3 / 4,
    readLength: (input, length) => readGroups(input, length, name, 4, 3, isBase64),
    completeLength: (bytes) => bytes.length - (bytes.length % 3)
  }
}

function readUTF8(input, length) {
  let written = 0
  let i = 0

  while (i < input.length) {
    const code = input.charCodeAt(i)

    let units = 1
    let bytes = 1

    if (code >= 0x80) {
      if (code < 0x800) {
        bytes = 2
      } else if (isHighSurrogate(code) && isLowSurrogate(input.charCodeAt(i + 1))) {
        units = 2
        bytes = 4
      } else {
        bytes = 3
      }
    }

    if (written + bytes > length) break

    written += bytes
    i += units
  }

  return i
}

function readUTF16LE(input, length) {
  let i = Math.min(input.length, length >> 1)

  if (i < input.length && i > 0 && isHighSurrogate(input.charCodeAt(i - 1))) i--

  return i
}

function readGroups(input, length, encoding, size, bytes, isSignificant) {
  if (buffer.encode(input, encoding).byteLength <= length) return input.length

  const limit = Math.floor(length / bytes) * size

  let count = 0

  for (let i = 0; i < input.length; i++) {
    if (!isSignificant(input.charCodeAt(i))) continue
    if (count === limit) return i

    count++
  }

  return input.length
}

function isHex(code) {
  return hexValue(code) !== -1
}

function isBase64(code) {
  return base64Value(code) !== -1
}

function completeUTF8(bytes) {
  for (let i = bytes.length - 1; i >= 0 && i >= bytes.length - 3; i--) {
    const byte = bytes[i]

    if ((byte & 0xc0) === 0x80) continue

    const length = byte >= 0xf0 ? 4 : byte >= 0xe0 ? 3 : byte >= 0xc0 ? 2 : 1

    return bytes.length - i < length ? i : bytes.length
  }

  return bytes.length
}

function completeUTF16LE(bytes) {
  let end = bytes.length - (bytes.length % 2)

  if (end >= 2 && isHighSurrogate(bytes[end - 2] | (bytes[end - 1] << 8))) end -= 2

  return end
}
