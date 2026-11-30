# bare-encoding

WHATWG text encoding interfaces for JavaScript.

```
npm i bare-encoding
```

## Usage

```js
const { TextEncoder, TextDecoder } = require('bare-encoding')
```

## Encodings

Besides UTF-8, `TextEncoder` and `TextDecoder` support the encodings of `Buffer`: `utf16le` (also `ucs2` and the WHATWG `utf-16le` labels), `latin1` (also `binary`), `ascii`, `base64`, `base64url` and `hex`. The `encoding` property gives the WHATWG name where the WHATWG Encoding Standard has the encoding, so `utf-8` and `utf-16le`, and the `Buffer` name otherwise.

This goes beyond the WHATWG Encoding Standard in two ways:

- `TextEncoder` takes a label, as `TextDecoder` does, where the WHATWG `TextEncoder` only encodes UTF-8.
- `latin1`, `binary` and `ascii` mean what they mean for `Buffer`, rather than `windows-1252` as in the WHATWG Encoding Standard. The two differ for the bytes 0x80 to 0x9F.

```js
new TextEncoder('hex').encode('cafe') // <Buffer ca fe>

const decoder = new TextDecoder('base64')

decoder.decode(Buffer.from('ab'), { stream: true }) // ''
decoder.decode(Buffer.from('c')) // 'YWJj'
```

## API

See the [`bare-encoding` reference](https://docs.pears.com/reference/bare/modules/bare-encoding).

## License

Apache-2.0
