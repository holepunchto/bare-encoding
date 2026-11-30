exports.encode = function encode(string, encoding) {
  return Buffer.from(string, encoding)
}

// Bare throws on malformed base64 and hex input where Node writes what it can.
exports.encodeInto = function encodeInto(string, bytes, encoding) {
  return toBuffer(bytes).write(string, encoding)
}

exports.decode = function decode(bytes, encoding) {
  return toBuffer(bytes).toString(encoding)
}

function toBuffer(bytes) {
  if (Buffer.isBuffer(bytes)) return bytes

  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
}
