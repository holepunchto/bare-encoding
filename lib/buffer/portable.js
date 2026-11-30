const {
  HEX,
  BASE64,
  BASE64URL,
  isHighSurrogate,
  isLowSurrogate,
  hexValue,
  base64Value
} = require('../chars')

exports.encode = function encode(string, encoding) {
  const bytes = new Uint8Array(maxLength(string, encoding))

  return bytes.subarray(0, exports.encodeInto(string, bytes, encoding))
}

exports.encodeInto = function encodeInto(string, bytes, encoding) {
  switch (encoding) {
    case 'utf8':
      return encodeUTF8(string, bytes)
    case 'utf16le':
      return encodeUTF16LE(string, bytes)
    case 'latin1':
    case 'ascii':
      return encodeLatin1(string, bytes)
    case 'base64':
    case 'base64url':
      return encodeBase64(string, bytes)
    case 'hex':
      return encodeHex(string, bytes)
  }
}

exports.decode = function decode(bytes, encoding) {
  switch (encoding) {
    case 'utf8':
      return decodeUTF8(bytes)
    case 'utf16le':
      return decodeUTF16LE(bytes)
    case 'latin1':
      return fromCharCodes(bytes)
    case 'ascii':
      return fromCharCodes(bytes.map((byte) => byte & 0x7f))
    case 'base64':
      return decodeBase64(bytes, BASE64, true)
    case 'base64url':
      return decodeBase64(bytes, BASE64URL, false)
    case 'hex':
      return decodeHex(bytes)
  }
}

function maxLength(string, encoding) {
  switch (encoding) {
    case 'utf8':
      return string.length * 3
    case 'utf16le':
      return string.length * 2
    case 'latin1':
    case 'ascii':
      return string.length
    case 'base64':
    case 'base64url':
      return Math.floor((string.length * 3) / 4)
    case 'hex':
      return string.length >> 1
  }
}

function encodeUTF8(string, bytes) {
  let n = 0

  for (let i = 0; i < string.length; i++) {
    let code = string.charCodeAt(i)

    if (isHighSurrogate(code) && isLowSurrogate(string.charCodeAt(i + 1))) {
      code = 0x10000 + ((code - 0xd800) << 10) + (string.charCodeAt(++i) - 0xdc00)
    } else if (isHighSurrogate(code) || isLowSurrogate(code)) {
      code = 0xfffd
    }

    if (code < 0x80) {
      bytes[n++] = code
    } else if (code < 0x800) {
      bytes[n++] = 0xc0 | (code >> 6)
      bytes[n++] = 0x80 | (code & 0x3f)
    } else if (code < 0x10000) {
      bytes[n++] = 0xe0 | (code >> 12)
      bytes[n++] = 0x80 | ((code >> 6) & 0x3f)
      bytes[n++] = 0x80 | (code & 0x3f)
    } else {
      bytes[n++] = 0xf0 | (code >> 18)
      bytes[n++] = 0x80 | ((code >> 12) & 0x3f)
      bytes[n++] = 0x80 | ((code >> 6) & 0x3f)
      bytes[n++] = 0x80 | (code & 0x3f)
    }
  }

  return n
}

// https://encoding.spec.whatwg.org/#utf-8-decoder
function decodeUTF8(bytes) {
  const units = new Uint16Array(bytes.length)

  let n = 0

  let codePoint = 0
  let bytesSeen = 0
  let bytesNeeded = 0
  let lowerBoundary = 0x80
  let upperBoundary = 0xbf

  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i]

    if (bytesNeeded === 0) {
      if (byte <= 0x7f) {
        units[n++] = byte
      } else if (byte >= 0xc2 && byte <= 0xdf) {
        bytesNeeded = 1
        codePoint = byte & 0x1f
      } else if (byte >= 0xe0 && byte <= 0xef) {
        if (byte === 0xe0) lowerBoundary = 0xa0
        else if (byte === 0xed) upperBoundary = 0x9f
        bytesNeeded = 2
        codePoint = byte & 0xf
      } else if (byte >= 0xf0 && byte <= 0xf4) {
        if (byte === 0xf0) lowerBoundary = 0x90
        else if (byte === 0xf4) upperBoundary = 0x8f
        bytesNeeded = 3
        codePoint = byte & 0x7
      } else {
        units[n++] = 0xfffd
      }

      continue
    }

    if (byte < lowerBoundary || byte > upperBoundary) {
      codePoint = bytesNeeded = bytesSeen = 0
      lowerBoundary = 0x80
      upperBoundary = 0xbf
      units[n++] = 0xfffd
      i--
      continue
    }

    lowerBoundary = 0x80
    upperBoundary = 0xbf
    codePoint = (codePoint << 6) | (byte & 0x3f)

    if (++bytesSeen !== bytesNeeded) continue

    if (codePoint >= 0x10000) {
      codePoint -= 0x10000
      units[n++] = 0xd800 + (codePoint >> 10)
      units[n++] = 0xdc00 + (codePoint & 0x3ff)
    } else {
      units[n++] = codePoint
    }

    codePoint = bytesNeeded = bytesSeen = 0
  }

  if (bytesNeeded !== 0) units[n++] = 0xfffd

  return fromCharCodes(units.subarray(0, n))
}

function encodeUTF16LE(string, bytes) {
  for (let i = 0; i < string.length; i++) {
    const code = string.charCodeAt(i)

    bytes[i * 2] = code & 0xff
    bytes[i * 2 + 1] = code >> 8
  }

  return string.length * 2
}

function decodeUTF16LE(bytes) {
  const units = new Uint16Array(bytes.length >> 1)

  for (let i = 0; i < units.length; i++) units[i] = bytes[i * 2] | (bytes[i * 2 + 1] << 8)

  return fromCharCodes(units)
}

function encodeLatin1(string, bytes) {
  for (let i = 0; i < string.length; i++) bytes[i] = string.charCodeAt(i) & 0xff

  return string.length
}

function encodeBase64(string, bytes) {
  let n = 0
  let bits = 0
  let count = 0

  for (let i = 0; i < string.length; i++) {
    const code = string.charCodeAt(i)

    if (code === 0x3d) break

    const value = base64Value(code)

    if (value === -1) continue

    bits = (bits << 6) | value
    count += 6

    if (count >= 8) {
      count -= 8
      bytes[n++] = (bits >> count) & 0xff
    }
  }

  return n
}

function decodeBase64(bytes, alphabet, padding) {
  let result = ''
  let i = 0

  for (; i + 2 < bytes.length; i += 3) {
    const bits = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]

    result +=
      alphabet[bits >> 18] +
      alphabet[(bits >> 12) & 0x3f] +
      alphabet[(bits >> 6) & 0x3f] +
      alphabet[bits & 0x3f]
  }

  const remaining = bytes.length - i

  if (remaining > 0) {
    const bits = (bytes[i] << 16) | (remaining === 2 ? bytes[i + 1] << 8 : 0)

    result += alphabet[bits >> 18] + alphabet[(bits >> 12) & 0x3f]
    if (remaining === 2) result += alphabet[(bits >> 6) & 0x3f]
    if (padding) result += '='.repeat(3 - remaining)
  }

  return result
}

function encodeHex(string, bytes) {
  let n = 0

  for (let i = 0; i + 1 < string.length; i += 2) {
    const high = hexValue(string.charCodeAt(i))
    const low = hexValue(string.charCodeAt(i + 1))

    if (high === -1 || low === -1) break

    bytes[n++] = (high << 4) | low
  }

  return n
}

function decodeHex(bytes) {
  let result = ''

  for (let i = 0; i < bytes.length; i++) result += HEX[bytes[i] >> 4] + HEX[bytes[i] & 0xf]

  return result
}

function fromCharCodes(units) {
  let result = ''

  for (let i = 0; i < units.length; i += 0x1000) {
    result += String.fromCharCode.apply(null, units.subarray(i, i + 0x1000))
  }

  return result
}
