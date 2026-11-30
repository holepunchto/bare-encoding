const HEX = '0123456789abcdef'
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

// Both alphabets are accepted when encoding, as Buffer does.
const BASE64_VALUES = new Int8Array(128).fill(-1)

for (let i = 0; i < 64; i++) {
  BASE64_VALUES[BASE64.charCodeAt(i)] = i
  BASE64_VALUES[BASE64URL.charCodeAt(i)] = i
}

exports.HEX = HEX
exports.BASE64 = BASE64
exports.BASE64URL = BASE64URL

exports.isHighSurrogate = function isHighSurrogate(code) {
  return code >= 0xd800 && code <= 0xdbff
}

exports.isLowSurrogate = function isLowSurrogate(code) {
  return code >= 0xdc00 && code <= 0xdfff
}

exports.hexValue = function hexValue(code) {
  if (code >= 0x30 && code <= 0x39) return code - 0x30
  if (code >= 0x61 && code <= 0x66) return code - 0x57
  if (code >= 0x41 && code <= 0x46) return code - 0x37
  return -1
}

exports.base64Value = function base64Value(code) {
  return code < 128 ? BASE64_VALUES[code] : -1
}
