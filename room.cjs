/* Equator Run · Optional room server
Copyright (c) 2011 Einar Otto Stangvik <einaros@gmail.com>
Copyright (c) 2013 Arnout Kazemier and contributors
Copyright (c) 2016 Luigi Pinca and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod2) => function __require() {
  return mod2 || (0, cb[__getOwnPropNames(cb)[0]])((mod2 = { exports: {} }).exports, mod2), mod2.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod2, isNodeMode, target) => (target = mod2 != null ? __create(__getProtoOf(mod2)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod2 || !mod2.__esModule ? __defProp(target, "default", { value: mod2, enumerable: true }) : target,
  mod2
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: Symbol("kIsForOnEventAttribute"),
      kListener: Symbol("kListener"),
      kStatusCode: Symbol("status-code"),
      kWebSocket: Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { websocketMask, websocketUnmask } = require("http");
    var {
      types: { isAnyArrayBuffer }
    } = require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset2 = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset2);
        offset2 += buf.length;
      }
      if (offset2 < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset2);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset2 = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset2);
        offset2 += buf.length;
      }
      if (offset2 < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset2);
      }
      return target;
    }
    function _mask(source, mask, output, offset2, length2) {
      for (let i = 0; i < length2; i++) {
        output[offset2 + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module2.exports.mask = function(source, mask, output, offset2, length2) {
        if (length2 < 24) _mask(source, mask, output, offset2, length2);
        else websocketMask(source, mask, output, offset2, length2);
      };
      module2.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset2, length2) {
          if (length2 < 48) _mask(source, mask, output, offset2, length2);
          else bufferUtil.mask(source, mask, output, offset2, length2);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e2) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = Symbol("kDone");
    var kRun = Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = Symbol("permessage-deflate");
    var kTotalLength = Symbol("total-length");
    var kCallback = Symbol("callback");
    var kBuffers = Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e2) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n2) {
        this._bufferedBytes -= n2;
        const head = this._buffers[this._headIndex];
        if (n2 === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n2);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n2 < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n2,
            head.length - n2
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n2);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n2));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n2);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n2);
        } else {
          dst = Buffer.allocUnsafe(n2);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset2 = dst.length - n2;
          if (n2 >= buf.length) {
            dst.set(buf, offset2);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n2), offset2);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n2,
              buf.length - n2
            );
          }
          n2 -= buf.length;
        } while (n2 > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var {
      types: { isUint8Array }
    } = require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset2 = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset2 = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset2 += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset2 += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset2 : offset2);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset2 - 4] = mask[0];
        target[offset2 - 3] = mask[1];
        target[offset2 - 2] = mask[2];
        target[offset2 - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset2, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length2 = Buffer.byteLength(data);
          if (length2 > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length2);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module2.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = Symbol("kCode");
    var kData = Symbol("kData");
    var kError = Symbol("kError");
    var kMessage = Symbol("kMessage");
    var kReason = Symbol("kReason");
    var kTarget = Symbol("kTarget");
    var kType = Symbol("kType");
    var kWasClean = Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https = require("https");
    var http = require("http");
    var net = require("net");
    var querystring = require("querystring");
    var tls = require("tls");
    var { randomBytes: randomBytes2, createHash } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL } = require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes2(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location2 = res.headers.location;
        const statusCode = res.statusCode;
        if (location2 && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL(location2, address);
          } catch (e2) {
            const err = new SyntaxError(`Invalid URL: ${location2}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length2 = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length2;
        else websocket._bufferedAmount += length2;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http = require("http");
    var { Duplex } = require("stream");
    var { createHash } = require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server2 = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server2.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version2 = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version2 !== "13" && version2 !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version2 === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module2.exports = WebSocketServer2;
    function addListeners(server2, map) {
      for (const event of Object.keys(map)) server2.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server2.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server2) {
      server2._state = CLOSED;
      server2.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h2) => `${h2}: ${headers[h2]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server2, req, socket, code, message, headers) {
      if (server2.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server2.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// server/host.ts
var import_node_fs = require("node:fs");
var import_node_crypto = require("node:crypto");
var import_node_http = require("node:http");
var import_node_os = require("node:os");
var import_node_path = require("node:path");

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// src/math.ts
var TAU = Math.PI * 2;
var { sin, cos, abs, min, max, hypot, atan2, sqrt, floor, round } = Math;
var clamp = (n2, a = 0, b = 1) => min(b, max(a, n2));
var lerp = (a, b, f) => a + (b - a) * f;
var smooth = (a, b, n2) => {
  const u = clamp((n2 - a) / (b - a));
  return u * u * (3 - 2 * u);
};
var wrap = (n2) => n2 - Math.floor((n2 + Math.PI) / TAU) * TAU;
var mod = (n2, d) => (n2 % d + d) % d;
var at = (x2, z) => ({ x: x2, z });
var mix = (a, b, t) => at(lerp(a.x, b.x, t), lerp(a.z, b.z, t));
var dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
var dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
var heading = (a, b) => atan2(b.x - a.x, a.z - b.z);
var offset = (p, yaw, front = 0, right2 = 0) => at(p.x + sin(yaw) * front + cos(yaw) * right2, p.z - cos(yaw) * front + sin(yaw) * right2);
function project(p, a, b) {
  const x2 = b.x - a.x, z = b.z - a.z;
  return clamp(((p.x - a.x) * x2 + (p.z - a.z) * z) / (x2 * x2 + z * z || 1));
}
function polyLength(ps) {
  let d = 0;
  for (let i = 1; i < ps.length; i++) d += dist(ps[i - 1], ps[i]);
  return d;
}
function along(ps, s2) {
  for (let i = 1; i < ps.length; i++) {
    const d = dist(ps[i - 1], ps[i]);
    if (s2 <= d) return mix(ps[i - 1], ps[i], s2 / (d || 1));
    s2 -= d;
  }
  return ps[ps.length - 1];
}
var RNG = class {
  constructor(seed = 1) {
    this.seed = seed;
  }
  next() {
    let x2 = this.seed | 0;
    x2 ^= x2 << 13;
    x2 ^= x2 >>> 17;
    x2 ^= x2 << 5;
    this.seed = x2;
    return (x2 >>> 0) / 4294967296;
  }
  range(a, b) {
    return a + this.next() * (b - a);
  }
  int(n2) {
    return floor(this.next() * n2);
  }
  pick(a) {
    return a[this.int(a.length)];
  }
  chance(p) {
    return this.next() < p;
  }
};

// src/finish.ts
var validFinish = (v) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 2048;

// src/link.ts
var calls = ["赤隼", "海燕", "云豹", "鲸鲨", "金鸢", "青鹭", "白鹳", "黑鳍"];
var version = 2;
var carTypes = ["car", "foot", "boat", "heli"];
function packet(p, kit = p.kit ?? 0, dance = p.dance ?? 0) {
  const state = { x: p.x, y: p.y, z: p.z, yaw: wrap(p.yaw), mode: p.mode, model: p.model, color: p.color, speed: p.speed };
  if (p.mode === "car" && (p.model === 9 || p.model === 10 || p.model === 11)) {
    state.roll = p.roll || 0;
    state.pitch = p.pitch || 0;
    state.wheelie = p.wheelie || 0;
  }
  if (p.mode === "car" && (p.model < 8 || p.model === 12)) {
    if (p.finish) state.finish = p.finish;
    if (p.dents?.some((x2) => x2 > 0)) state.dents = p.dents.map((v) => Math.round(v * 63) / 63);
    if (kit) state.kit = kit;
  }
  if (p.mode === "foot") {
    state.kit = kit;
    state.step = wrap(p.step || 0);
    state.duck = p.duck || 0;
    state.swim = p.swim || 0;
    state.air = !!p.air;
    if (dance) state.dance = dance;
  }
  return state;
}
function validState(v) {
  return v && carTypes.includes(v.mode) && Number.isInteger(v.model) && v.model >= 0 && v.model < 13 && Number.isInteger(v.color) && v.color >= 0 && v.color < 12 && [v.roll, v.pitch, v.wheelie].every((n2) => n2 === void 0 || typeof n2 === "number" && Number.isFinite(n2) && Math.abs(n2) <= 1) && (v.kit === void 0 || Number.isInteger(v.kit) && v.kit >= 0 && v.kit < 8) && (v.air === void 0 || typeof v.air === "boolean") && (v.step === void 0 || Number.isFinite(v.step) && Math.abs(v.step) <= 3.142) && (v.dance === void 0 || Number.isInteger(v.dance) && v.dance >= 0 && v.dance <= 3) && (v.finish === void 0 || validFinish(v.finish)) && (v.dents === void 0 || Array.isArray(v.dents) && v.dents.length === 4 && [0, 1, 2, 3].every((i) => Number.isFinite(v.dents[i]) && v.dents[i] >= 0 && v.dents[i] <= 1)) && [v.swim, v.duck].every((n2) => n2 === void 0 || Number.isFinite(n2) && n2 >= 0 && n2 <= 1) && [v.x, v.y, v.z, v.yaw, v.speed].every((n2) => typeof n2 === "number" && Number.isFinite(n2)) && v.x > -1600 && v.x < 2760 && v.z > -1500 && v.z < 2460 && v.y >= -3 && v.y <= 400 && Math.abs(v.speed) < 150;
}

// src/amberPlan.ts
var amber = { x: 922.5, z: -377.5 };
var amberPlot = (p) => abs(p.x - amber.x) <= 81.5 && abs(p.z - amber.z) <= 71.5;
var inAmber = (p, r2 = 0) => abs(p.x - amber.x) < 65 + r2 && abs(p.z - amber.z) < 35 + r2;
var amAt = (u, v) => at(amber.x + u, amber.z + v);
var stepRise = 6.4;
var apron = 0.215;
var landing = 8.6;
var run = 5.85;
var well = 45.3;
var beltWidth = 2.36;
var amY = (level) => apron + level * stepRise;
var amLevel = (y) => clamp(Math.round((y - apron) / stepRise), 0, 2);
var amPose = (u, v, level = 0, yaw = 0) => ({ ...amAt(u, v), y: amY(level), yaw });
var levels = [0, 1, 2];
var ends = [-1, 1];
var mainDoor = amPose(0, 48.75);
var amStreet = amPose(-10.75, 66.4, 0, 0.214);
var cube = amPose(0, 15.87);
var bridgeWidth = 3.63;
var posts = [-41, -14, 14, 41];
var frontEdge = 22.82;
var frontDepth = 35 - frontEdge;
var doorway = 7.22;
var unitSpan = (65 - doorway) / 6;
var shopU = (i) => (i < 0 ? -1 : 1) * (doorway + unitSpan * (abs(i) - 0.5));
var faces = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
var belts = [-34, -24, 24, 34].map((u) => ({ u, base: abs(u) === 34 ? 0 : 1, dz: abs(u) === 34 ? -1 : 1 }));
var stairY = (b, v) => amY(b.base) + stepRise * clamp(0.5 + v * b.dz / (run * 2));
function onBelt(p, y) {
  const v = p.z - amber.z, u = p.x - amber.x;
  if (abs(v) > landing + 0.44 || abs(u) > 37 || abs(u) < 21) return;
  for (const b of belts) {
    if (abs(u - b.u) > beltWidth || y < stairY(b, v) - 0.94 || y > stairY(b, v) + 5.28) continue;
    return b;
  }
}
function amberFloor(p, y = 0) {
  if (!inAmber(p)) return apron;
  if (y > terraceY - 2.52 && onTerrace(p)) return terraceY;
  const v = p.z - amber.z, a = abs(p.x - amber.x);
  if (abs(v) < landing && a < well && a > bridgeWidth) {
    const bank = onBelt(p, y);
    if (bank) return stairY(bank, v);
    return apron;
  }
  return amY(amLevel(y));
}
var slabs = [];
var rails = [];
for (const s2 of ends) {
  slabs.push({ u: 0, v: s2 * (35 + landing) * 0.5, w: 130, d: 35 - landing });
  slabs.push({ u: s2 * (65 + well) * 0.5, v: 0, w: 65 - well, d: landing * 2 });
}
slabs.push({ u: 0, v: 0, w: 2 * bridgeWidth, d: 2 * landing });
for (const l of [1, 2]) for (const s2 of ends) {
  for (const bound of [well, bridgeWidth]) rails.push({ u: bound * s2, v: 0, w: 0.154, d: landing * 2, l });
  for (const j of ends) {
    let left2 = bridgeWidth;
    for (const b of [belts[2], belts[3]]) {
      if (l !== b.base + (b.dz === j ? 1 : 0)) continue;
      const right2 = b.u - beltWidth;
      rails.push({ u: s2 * (left2 + right2) / 2, v: j * landing, w: right2 - left2, d: 0.154, l });
      left2 = b.u + beltWidth;
    }
    rails.push({ u: s2 * (left2 + well) / 2, v: j * landing, w: well - left2, d: 0.154, l });
  }
}
var openUnits = [
  { l: 0, s: 1, i: -2, kind: "cafe" },
  { l: 0, s: -1, i: 4, kind: "camera" },
  { l: 1, s: -1, i: -1, kind: "watch" },
  { l: 2, s: 1, i: 1, kind: "synth" }
];
var openShop = (l, s2, i) => openUnits.find((o) => o.l === l && o.s === s2 && o.i === i);
var counters = openUnits.map((o) => ({
  ...o,
  u: shopU(o.i) + (o.i < 0 ? -1 : 1) * 0.81,
  v: o.s * 29.3,
  w: 5.94,
  d: 1.32,
  visit: amPose(shopU(o.i), o.s * 27.34, o.l, o.s > 0 ? Math.PI : 0)
}));
var liftZ = 16.62;
var tierPitch = 3.58;
var tierCount = 12;
var plinth = amY(3) + 0.913;
var tierZ = (k) => 34.34 - 4.108 * k;
var tierY = (k) => plinth + tierPitch * k;
var terraceY = tierY(tierCount) + 0.405;
var roofNorth = -32.58;
var roofSouth = -13.534;
var terraceZ = (roofNorth + roofSouth) * 0.5;
var onTerrace = (p) => abs(p.x - amber.x) < 57.25 && p.z > amber.z + roofNorth - 0.25 && p.z < amber.z + roofSouth + 0.25;
var gardens = [-44.6, -33.45, -22.3, -11.15, 11.15, 22.3, 33.45, 44.6];
var roofBeds = gardens.flatMap((x2) => ends.map((s2) => ({ u: x2, v: terraceZ + s2 * 5.505, w: 5.748, d: 1.641 })));
var bollards = [];
for (const j of ends) {
  for (let i = -4; i <= 4; i++) bollards.push({ u: 1.622 * i, v: j * 35.44, w: 0.208, d: 0.208 });
  for (let i = -3; i <= 3; i++) bollards.push({ u: j * 65.414, v: 1.751 * i, w: 0.208, d: 0.208 });
}
var doorGap = 6.12;
var tables = [];
for (const u of [-37.7, -29.45, -21.2, -10.754]) for (const v of [11.77, 18.97]) tables.push({ u, v, w: 2.66, d: 2.47 });
var boxes = [];
for (const j of ends) for (const u of [8.76, 18.46, 40.136]) boxes.push({ u: u * j, v: -18.91, w: 4.64, d: 1.86 });
var coachBays = [-50.46, -35.3, -20.14, 20.14, 35.3, 50.46];
var buses = coachBays.map((u, n2) => ({ u, v: -53.643, w: 2.684, d: 12.081, n: n2 }));
var palmPlanters = [];
var postsAtKerb = [];
var gardenSeats = [];
for (const s2 of ends) {
  for (const i of [14.45, 30.63, 46.81, 63]) {
    palmPlanters.push({ u: s2 * i, v: 45.634, w: 5.21, d: 3.287 });
    gardenSeats.push({ u: s2 * i, v: 48.016, w: 3.718, d: 1.246 });
  }
  for (const n2 of [-1, 1]) for (const v of [21.53, 40.391, 59.251]) palmPlanters.push({ u: 73.84 * s2, v: v * n2, w: 4.056, d: 5.484 });
  for (const u of [22.28, 35.093, 49.109, 66.24]) palmPlanters.push({ u: s2 * u, v: 67.033, w: 5.551, d: 3.487 });
  for (const i of [1, 2, 3, 4]) postsAtKerb.push({ u: (11.773 + (i - 1) * 15.13) * s2, v: -45.833, w: 0.61, d: 0.61 });
}
var terminalSeats = coachBays.map((u) => ({ u, v: -43.326, w: 4.007, d: 1.313 }));
var monoliths = [{ u: -55.913, v: 64.428, w: 3.416, d: 3.172 }, { u: 56.144, v: -65.166, w: 3.467, d: 3.172 }];
var pickup = { u: 26.73, v: 51.772, w: 15.879, d: 2.163 };
var highStools = [];
for (const s2 of ends) for (const i of [0, 1, 2, 3]) {
  highStools.push({ u: s2 * (17.393 + 12.289 * i), v: 37.604, w: 2.421, d: 2.246 });
}
function amberSolids(add3) {
  const wall2 = (u, v, w4, d, h2, bottom = 0) => add3(amber.x + u, amber.z + v, w4, d, h2, bottom || void 0);
  const rect = (a, lo, hi) => wall2(a.u, a.v, a.w, a.d, hi, lo);
  for (const b of bollards) rect(b, 0, 1.38);
  for (const t of tables) rect(t, 0, 1.24);
  for (const t of boxes) rect(t, 0, 2.016);
  for (const s2 of ends) {
    for (const u of posts) wall2(u, s2 * 10.46, 0.954, 0.954, amY(3));
    wall2(s2 * 54.42, -liftZ, 5.34, 4.23, amY(3));
    for (const edge of ends) {
      wall2(s2 * 64.791, edge * (35 + doorGap) * 0.5, 0.418, 35 - doorGap, amY(3));
      wall2(s2 * doorway, edge * (35 + frontEdge) * 0.5, 0.342, frontDepth, amY(3));
    }
    wall2(s2 * 64.791, 0, 0.418, 2 * doorGap, amY(3), amY(1) - 0.41);
    wall2(0, s2 * 34.794, doorway * 2, 0.412, amY(3), amY(1) - 0.41);
    for (const l of levels) {
      const y = amY(l), hi = amY(l + 1) - 0.05;
      for (const i of faces) {
        const u = shopU(i), width2 = unitSpan, low = y < 1 ? 0 : y - 0.114;
        if (!openShop(l, s2, i)) {
          wall2(u, s2 * (35 + frontEdge) * 0.5, width2, frontDepth, hi, low);
          continue;
        }
        wall2(u, s2 * 33.287, width2, 3.426, hi, low);
        for (const j of ends) {
          wall2(u + j * (width2 * 0.5 - 0.168), s2 * 27.33, 0.336, 9.02, hi, low);
          const depth2 = openShop(l, s2, i)?.kind === "synth" ? 1.818 : 0.971;
          wall2(u + j * (width2 * 0.5 - depth2 / 2), s2 * 27.287, depth2, 6.942, y + (depth2 > 1 ? 2.07 : 3.53), low);
        }
      }
    }
  }
  for (const t of counters) rect(t, amY(t.l) - 0.163, amY(t.l) + 1.176);
  wall2(shopU(1) - 1.942, 24.826, 1.041, 1.847, amY(2) + 1.841, amY(2) - 0.162);
  for (const l of [1, 2]) for (const plate of slabs) rect(plate, amY(l) - 0.446, amY(l) - 0.06);
  for (const r2 of rails) rect(r2, amY(r2.l) - 0.46, amY(r2.l) + 2.014);
  for (const b of belts) {
    const span = landing / 7;
    for (let i = -7; i < 7; i++) {
      const v = (i + 0.5) * span, y = stairY(b, v - b.dz * span * 0.5), top = stairY(b, v + b.dz * span * 0.5);
      for (const x2 of [-beltWidth, 0, beltWidth]) wall2(b.u + x2, v, 0.165, span + 8e-3, top + 1.964, y - 0.483);
      if (y > amY(b.base) + 0.1) wall2(b.u, v, 2 * beltWidth, span + 8e-3, y - 0.316, y - 0.493);
    }
  }
  wall2(0, 0, 130, 70, amY(3) + 0.34, amY(3) - 0.581);
  for (let k = 0; k < tierCount; k++) {
    const v = tierZ(k), y = tierY(k);
    wall2(0, v - 10.55, 110.27, 22.124, k === tierCount - 1 ? terraceY - 0.067 : y + tierPitch + 0.18, y - 0.911);
  }
  wall2(0, terraceZ, 113.15, roofSouth - roofNorth, terraceY - 0.09, terraceY - 1.921);
  for (const s2 of ends) {
    wall2(s2 * 60.66, terraceZ, 9.39, 16.944, terraceY + 5.36, amY(3) - 0.658);
    wall2(s2 * 55.477, terraceZ, 1.364, roofSouth - roofNorth, terraceY + 2.337, terraceY - 0.435);
  }
  for (const v of [roofSouth, roofNorth]) wall2(0, v, 112, 0.21, terraceY + 2.32, terraceY - 0.345);
  for (const s2 of ends) {
    for (const edge of ends) {
      wall2(s2 * 65.725, edge * (35 + doorGap) * 0.5, 1.93, 35 - doorGap, amY(3));
      wall2(s2 * 8.418, edge * 38.503, 2.501, 6.876, amY(3));
      wall2(s2 * (doorway + 65) / 2, edge * 35.21, 65 - doorway, 0.655, amY(3));
      wall2(s2 * (doorway + 65) / 2, edge * 37.863, 65 - doorway, 6.146, 6.448, 4.994);
    }
    wall2(0, s2 * 40.426, 15.234, 9.115, 9.016, 7.314);
  }
  for (const a of buses) {
    rect(a, 0, 3.922);
    wall2(a.u - 2.48, -45.476, 1.831, 0.49, 1.074);
  }
  for (const a of palmPlanters) rect(a, 0, 1.436);
  for (const a of [...gardenSeats, ...terminalSeats]) rect(a, 0, 1.032);
  for (const a of highStools) rect(a, 0, 1.23);
  for (const a of postsAtKerb) rect(a, 0, 6.268);
  for (const a of monoliths) rect(a, 0, 14.336);
  for (const s2 of ends) wall2(pickup.u + s2 * 6.617, pickup.v, 0.383, 0.384, 4.092);
  for (const p of roofBeds) rect(p, terraceY - 0.16, terraceY + 1.884);
}

// src/riverPlan.ts
var reed = { x: -89.5, z: -200 };
var riverBlock = (p) => p.x === -87.5 && p.z === -200;
var basin = { west: -106, east: -73, north: -256, south: -144 };
var quayTop = 0.2175;
var deckSpan = 24.08;
var pierZ = -193;
var pierHalf = 3.97;
var bridges = [
  { z: -223, wide: 3.273, lift: 2.437, color: 15027504, title: "朱桥" },
  { z: -164, wide: 3.912, lift: 2.21, color: 2523003, title: "青桥" }
];
var insideQuay = (p, extra = 0) => abs(p.x + 87.5) <= 77.44 + extra && abs(p.z + 200) <= 79.945 + extra;
var overReed = (x2, z) => x2 > basin.west && x2 < basin.east && z > basin.north && z < basin.south;
var onReedBridge = (x2, z, r2 = 0) => abs(x2 - reed.x) < deckSpan + r2 && bridges.some((b) => abs(z - b.z) <= b.wide + r2);
var onReedPier = (x2, z, r2 = 0) => abs(z - pierZ) < pierHalf + r2 && x2 > -110.43 - r2 && x2 < -102.826 + r2;
var reedWater = (x2, z) => overReed(x2, z) && !onReedBridge(x2, z) && !onReedPier(x2, z);
function bridgeY(i, x2) {
  const u = clamp((x2 - reed.x) / deckSpan, -1, 1);
  return quayTop + bridges[i].lift * (1 - u * u) ** 2;
}
function jettyY(x2) {
  return quayTop - smooth(-110.42, -105.382, x2) * 0.967;
}
function riverFloor(p) {
  if (onReedPier(p.x, p.z)) return jettyY(p.x);
  if (abs(p.x - reed.x) < deckSpan) {
    for (const [i, b] of bridges.entries())
      if (abs(p.z - b.z) <= b.wide + 0.07) return bridgeY(i, p.x);
  }
  return quayTop;
}
var ticketDesk = { x: -108.94, z: pierZ, y: jettyY(-108.94), yaw: 1.571 };
var photoWindow = { x: -32.423, y: 1.617, z: -251.198 };
var starPhoto = { x: -36.486, y: quayTop, z: photoWindow.z, yaw: Math.PI * 0.5 };
var west = [
  ["金桔糖水", "GOLDEN LIME", 16756307],
  ["船匠铺", "RIVER WORKS", 14122609],
  ["安南咖啡", "AN NAM KOPI", 9227218],
  ["晴雨书房", "THE ALMANAC", 15773008],
  ["水手裁缝", "OLD SAILOR", 8632483],
  ["花港茶室", "PORT TEA", 16362632],
  ["回音电器", "ECHO RADIO", 8436182],
  ["千层饼家", "KUEH LAPIS", 16044676]
];
var east = [
  ["日出唱片", "SUN UP", 11355708],
  ["河口冰室", "MELT", 15386500],
  ["夜鸟", "NIGHTJAR", 1601651],
  ["水巷饭庄", "RED GINGER", 12998718],
  ["芭蕉船", "PLANTAIN", 7975833],
  ["云吞面", "AH BEE", 13802332],
  ["蓝鹊画廊", "BLUE MAGPIE", 4220814],
  ["南洋影记", "KAMERA", 11094083],
  ["桥畔锅庄", "HOT POT", 15179363],
  ["茶与酒", "TEA & TONIC", 3704193]
];
var inner = [
  ["开花电台", "BLOOM", 3633011],
  ["星海照相", "STAR PHOTO", 14653789],
  ["一七茶寮", "TEA 17", 10769728],
  ["老街五金", "HARDWARE", 4290452],
  ["梅山腊味", "PLUM HILL", 11813426],
  ["雨棚下", "DRY SEASON", 10589549],
  ["青叶", "TWO LEAVES", 3764324],
  ["香料码头", "SPICE CO.", 13265998],
  ["烟火工场", "NEON LAB", 1342341],
  ["闪光灯", "FLASH", 12075596]
];
var godowns = [];
var run2 = (zone, x2, w4, z02, z12, start, n2) => {
  const data = [west, east, inner][zone], step = (z12 - z02) / n2;
  for (let i = 0; i < n2; i++) {
    const place2 = start + i, [sign, trade, tone] = data[place2], side = zone === 1 ? -1 : 1;
    const h2 = (zone === 0 ? [11.45, 11.45, 11.45, 14.84, 14.84, 11.264, 11.264, 11.264] : zone === 1 ? [12.25, 12.25, 12.25, 11.83, 11.83, 11.83, 11.83, 10.92, 10.92, 10.92] : [14.48, 14.48, 14.48, 11.672, 11.672, 11.672, 11.672, 13.849, 13.849, 13.849])[place2];
    godowns.push({
      x: x2,
      z: z02 + step * (i + 0.5),
      w: w4,
      d: step - 0.024,
      h: h2,
      place: place2,
      zone,
      side,
      face: side * Math.PI * 0.5,
      bay: godowns.length,
      front: x2 + side * w4 * 0.5,
      sign,
      trade,
      tone
    });
  }
};
run2(0, -134.572, 26.744, -260.3, -230.3, 0, 3);
run2(0, -134.572, 26.744, -216.2, -200.2, 3, 2);
run2(0, -134.572, 26.744, -156.4, -128.2, 5, 3);
for (const zone of [1, 2]) {
  const x2 = zone === 1 ? -55.488 : -24.72, w4 = zone === 1 ? 15.1 : 14.621;
  run2(zone, x2, w4, -266.2, -230.61, 0, 3);
  run2(zone, x2, w4, -215.6, -171.87, 3, 4);
  run2(zone, x2, w4, -156.25, -127.23, 7, 3);
}
var tavern = { x: -134.6, z: -184.14, w: 26.74, d: 27.58 };
var mansion = { x: reed.x, z: -267.351, w: 40.423, d: 13.116 };
var deskSpot = { x: -109.785, z: -200.465 };
var tables2 = [];
for (const z of [-247.323, -236.698, -208.44, -152.33]) tables2.push(at(-113.884, z));
for (const z of [-249.356, -239.012, -208.23, -199.219, -183.742, -175.38, -149.252]) tables2.push(at(-68.162, z));
var umbrellas = [-252.432, -235.36, -217.13, -198.078, -179.064, -160.395, -141.823];
var tents = umbrellas.map((z, i) => ({ x: i % 2 ? -45.172 : -34.76, z }));
var boatPoles = [-253.7, -239.4, -229, -216.8, -206.11, -180.21, -169.96, -157.16, -148.81];
var planters = [
  [-118.011, -260.692],
  [-118.189, -230.811],
  [-118.243, -212.532],
  [-118.016, -201.336],
  [-118.042, -174.828],
  [-118.91, -154.009],
  [-118.496, -129.228],
  [-112.559, -256.072],
  [-113.273, -143.037],
  [-67.31, -255.823],
  [-67.211, -233.447],
  [-67.583, -213.876],
  [-67.006, -174.173],
  [-67.146, -154.071],
  [-45.871, -245.688],
  [-34.42, -238.679],
  [-45.893, -213.951],
  [-35.149, -207.042],
  [-45.722, -173.417],
  [-34.432, -169.481],
  [-45.66, -151.622],
  [-34.995, -133.519]
];
var atHouse = (u, d) => at(tavern.x - d, tavern.z + u);
var clubFacing = Math.PI * 0.5;
var deckHost = { ...atHouse(0.037, 8.641), yaw: clubFacing, y: 1.072 };
var clubNeedle = { ...atHouse(-9.313, -9.271), yaw: clubFacing, y: quayTop };
var clubDance = { ...atHouse(-0.21, -2.519), yaw: -clubFacing, y: quayTop };
var clubBar = { ...atHouse(7.983, 2.73), yaw: Math.PI, y: quayTop };
var clubCorner = { ...atHouse(-6.886, -1.736), yaw: 0.068, y: quayTop };
var clubDeck = { ...atHouse(0, 5.919), yaw: -clubFacing, y: quayTop };
var tablePods = [-6.668, -1.197, 4.274];
var boothU = -10.781;
var anchorSeats = [[-10.38, 8.895], [10.38, 8.895], [10.911, -8.845]];
function houseFurniture(add3) {
  const vol = (u, d, w4, len, h2, clearance) => add3(tavern.x - d, tavern.z + u, len, w4, h2, clearance);
  vol(0, 10.151, 15.12, 5.425, 1.062);
  vol(0, 7.656, 5.995, 1.442, 2.237);
  for (const s2 of [-1, 1]) {
    vol(s2 * 6.237, 7.382, 1.962, 1.623, 4.182);
    vol(s2 * 4.732, -12.384, 0.798, 0.786, 5.981);
    vol(s2 * 3.383, -14.98, 0.487, 0.458, 1.466);
  }
  vol(9.911, 1.394, 1.327, 11.576, 1.468);
  vol(12.31, 1.477, 1.214, 10.427, 4.263);
  for (const d of tablePods) {
    vol(boothU, d, 1.511, 3.761, 1.502);
    vol(boothU + 2.37, d, 1.526, 2.182, 1.083);
  }
  vol(-9.313, -10.702, 7.641, 1.195, 1.284);
  for (const [u, d] of anchorSeats) vol(u, d, 2.631, 2.743, 1.412);
}
function riverSolids(add3) {
  houseFurniture(add3);
  add3(photoWindow.x + 0.19, photoWindow.z, 0.471, 3.958, 3.06);
  for (const q of godowns) {
    add3(q.x, q.z, q.w, q.d, q.h + 2.12);
    const turn4 = q.zone === 1 ? 1 : -1;
    add3(q.front - 1.158 * turn4, q.z, 2.35, q.d, q.h, 4.117);
    if (q.zone === 0) for (const s2 of [-1, 1]) add3(q.front + 2.206, q.z + s2 * (q.d * 0.5 - 0.284), 0.394, 0.371, 4.22);
  }
  add3(mansion.x, mansion.z, mansion.w, mansion.d, 14.977);
  for (const x2 of [-16.91, -12.352, 12.352, 16.91]) add3(reed.x + x2, -259.8, 0.544, 0.519, 5.383);
  add3(tavern.x, tavern.z, tavern.w, tavern.d, 15.711, 6.37);
  add3(tavern.x - tavern.w * 0.5 + 0.36, tavern.z, 0.737, tavern.d, 7.16);
  for (const k of [-1, 1]) {
    add3(tavern.x, tavern.z + k * (tavern.d * 0.5 - 0.32), tavern.w, 0.662, 7.9);
    const dz = tavern.d * 0.5 - 2.651;
    add3(tavern.x + tavern.w * 0.5 - 0.34, tavern.z + k * (2.651 + dz * 0.5), 0.683, dz, 7.9);
  }
  for (const p of tents) add3(p.x, p.z, 0.75, 0.75, 11.61);
  for (const [x2, z] of [[-40.5, -267.407], [-39.54, -126.458]]) for (const s2 of [-1, 1]) add3(x2 + s2 * 6.298, z, 0.324, 0.324, 6.299);
  for (const p of tables2) add3(p.x, p.z, 2.433, 2.433, 1.42);
  for (const [x2, z] of planters) add3(x2, z, 1.054, 1.054, 1.178);
  for (const z of boatPoles) for (const x2 of [basin.west - 0.356, basin.east + 0.356]) add3(x2, z, 0.363, 0.363, 4.96);
  for (const s2 of [-1, 1]) {
    const x2 = reed.x + s2 * 16.575;
    let z = basin.north;
    for (const [at3, r2] of [[bridges[0].z, bridges[0].wide], [pierZ, s2 < 0 ? pierHalf : -1], [bridges[1].z, bridges[1].wide]]) {
      if (r2 < 0) continue;
      const d = at3 - r2 - z;
      add3(x2, z + d * 0.5, 0.326, d + 0.247, 1.45);
      z = at3 + r2;
    }
    add3(x2, (z + basin.south) * 0.5, 0.326, basin.south - z + 0.189, 1.45);
    add3(reed.x, reed.z + s2 * 56.142, 33.353, 0.356, 1.41);
    for (const b of bridges) add3(reed.x, b.z + s2 * (b.wide - 0.091), deckSpan * 2, 0.312, b.lift + quayTop + 1.32);
    add3(-106.659, pierZ + s2 * (pierHalf - 0.061), 7.486, 0.258, 1.66);
  }
  add3(-102.919, pierZ, 0.311, pierHalf * 2.017, 0.57);
  for (const s2 of [-1, 1]) {
    add3(deskSpot.x + s2 * 0.941, deskSpot.z, 0.288, 3.282, 3.416);
    add3(deskSpot.x, deskSpot.z + s2 * 1.47, 1.901, 0.339, 3.416);
  }
  add3(deskSpot.x, deskSpot.z, 2.113, 3.257, 3.478, 2.926);
}

// src/firePlot.ts
var station = { x: -612.5, z: 626 };
var garageFloor = 0.224;
var swift = { x: station.x - 8.18, z: station.z + 5.61, y: garageFloor, yaw: Math.PI };
var fleetBays = [
  { u: -17.022, z: 5.218, w: 2.53, d: 8.4, h: 3.54 },
  { u: 8.18, z: 6.212, w: 2.155, d: 6.604, h: 2.85 },
  { u: 17.022, z: 5.828, w: 2.144, d: 5.987, h: 2.773 }
];
var watchDesk = { x: station.x - 0.82, z: station.z + 15.872, y: garageFloor, yaw: -0.875 };
var atBay = (p) => abs(p.x - station.x) < 42 && p.z > 609.5 && p.z <= 660;
function fireVolumes(add3) {
  const { x: x2, z } = station;
  for (const b of fleetBays) add3(x2 + b.u, z + b.z, b.w, b.d, garageFloor + b.h);
  add3(x2, z, 44.25, 24.56, 16.24, 5.22);
  for (const s2 of [-1, 1]) {
    add3(x2 + s2 * 29.76, z, 15.42, 25, 15.24);
    add3(x2 + s2 * 3.79, z, 1.36, 24.5, 7.53);
    add3(x2 + s2 * 21.48, z, 1.51, 24.5, 7.53);
    add3(x2 + s2 * 12.62, z + 11.667, 1.46, 1.19, 7.53);
    add3(x2 + s2 * 12.62, z - 11.75, 17.82, 1.23, 7.53);
  }
  for (const u of [-17.022, -8.18, 8.18, 17.022]) {
    for (const s2 of [-1, 1]) add3(x2 + u + 2.959 * s2, z + 12.62, 0.187, 0.187, 1.728);
    add3(x2 + u, z - 10.716, 7.866, 1.562, 3.432);
  }
  for (const s2 of [-1, 1]) {
    add3(x2 + s2 * 29.76, z + 13.427, 0.964, 0.56, 1.483);
    add3(x2 + s2 * 2.883, z + 0.92, 0.642, 3.177, 2.463);
  }
  add3(x2 - 29.76, z + 5.24, 10.24, 10.24, 33.75, 14.25);
  add3(x2 - 29.76, z + 5.24, 0.435, 0.435, 36.861, 33.5);
}

// src/katong.ts
var avenues = [1554, 1740, 1934, 2122, 2320];
var crossings = [-318, -110, 78, 275, 461, 642];
var eastX = 1502;
var limitX = 2390;
var koonZ = 176.5;
var koonSeng = { x: 1759.3, z: koonZ + 2.981, yaw: 1.254 };
var eastSpan = (u, north3) => smooth(0.032, 0.46, Math.min(u, 1 - u)) * (north3 ? 14.72 : 8.15);
function eastStreets(link2) {
  for (const [z, kind] of [[-110, 6], [275, 7]]) link2(at(1020, z), at(1554, z), kind);
  for (let i = 0; i < avenues.length; i++) for (let j = 0; j < crossings.length; j++) {
    const x2 = avenues[i], z = crossings[j];
    if (i) link2(at(avenues[i - 1], z), at(x2, z), 0);
    if (j) link2(at(x2, crossings[j - 1]), at(x2, z), 0);
  }
}
var precincts = [];
for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
  const l = avenues[i] + 10, r2 = avenues[i + 1] - 10, t = crossings[j] + 10, b = crossings[j + 1] - 10;
  precincts.push({ l, r: r2, t, b, i, j, n: j * 4 + i, w: r2 - l, d: b - t, x: (l + r2) * 0.5, z: (b + t) * 0.5 });
}
var sunrise = [];
var edgeSteps = (limitX - eastX) / 3;
for (let i = 0; i <= edgeSteps; i++) {
  const x2 = eastX + i * 3, u = x2 - eastX, v = limitX - x2;
  const k = smooth(0, 33, u) * smooth(0, 51, v);
  const north3 = lerp(-147, -376 + 11 * sin(u * 0.018) - 14 * sin(u * 7e-3), k);
  const beach = lerp(343, 725 + 14 * sin(u * 0.016) + 7 * sin(u * 0.028), k);
  const shore2 = beach + (40.4 + 6 * sin(x2 * 0.03) + 8 * sin(u * 0.011)) * k;
  sunrise.push([x2, north3, beach, shore2]);
}
function shoreAt(x2, i) {
  const t = clamp((x2 - eastX) / 3, 0, edgeSteps);
  const j = Math.min(edgeSteps - 1, Math.floor(t));
  return lerp(sunrise[j][i], sunrise[j + 1][i], t - j);
}
var seawall = (x2) => shoreAt(x2, 1);
var lawn = (x2) => shoreAt(x2, 2);
var surf = (x2) => shoreAt(x2, 3);
var inEast = (x2, z) => x2 >= eastX && x2 <= limitX && z >= seawall(x2) && z <= surf(x2);
function eastSurface(p) {
  if (p.z < 657) return 0.14;
  const z = lawn(p.x), end = surf(p.x);
  return 0.14 - 1.867 * clamp((p.z - z) / Math.max(0.1, end - z));
}

// src/marinePark.ts
var cycleZ = (x2) => 673 + sin((x2 - 1715) * 0.0227) * 6.264 + sin((x2 - 1911) * 0.0448) * 2.842;
var walkZ = (x2) => cycleZ(x2) + 7.127 + 2.19 * cos(0.037 * x2);
var beachApproaches = [1554, 1740, 1934, 2122, 2320];
var protect = (x2, d = 5.742) => beachApproaches.some((q) => abs(q - x2) < d);
var shelters = [1593, 1832, 2044, 2257].map((x2) => ({ x: x2, z: lawn(x2) - 1.238 }));
var bicycleCorner = { x: 1915, z: 657.264, yaw: Math.PI };
var clubGate = { x: bicycleCorner.x, z: bicycleCorner.z + 7.144, y: 0.14, yaw: 0 };
var grills = [1643, 1784, 1983, 2157, 2277].map((x2) => ({ x: x2, z: lawn(x2) - 10.57 }));
var shadeCloth = [3517358, 16544069, 16501560, 3237043, 15615580];
var beachSpots = Array.from({ length: 52 }, (_, i) => {
  const x2 = 1571 + i * 14.637 + 0.962 * sin(i * 1.182);
  const z = lerp(lawn(x2), surf(x2), 0.257 + 0.151 * sin(i * 1.721));
  return { x: x2, z, y: eastSurface({ x: x2, z }), yaw: Math.PI + 0.24 * sin(i * 3.778), ink: shadeCloth[(i + 2) % 5], i };
}).filter((a) => !protect(a.x, 6.54) && !shelters.some((q) => abs(a.x - q.x) < 11));
var trailLights = Array.from({ length: 40 }, (_, i) => {
  const x2 = 1563 + i * 19.214;
  return { x: x2, z: cycleZ(x2) - 4.298 };
}).filter((q) => !protect(q.x, 4.872) && abs(q.x - bicycleCorner.x) > 12);
var parkSeats = Array.from({ length: 26 }, (_, i) => {
  const x2 = 1577 + i * 28.338;
  return { x: x2, z: walkZ(x2) + 3.416, yaw: Math.PI, shade: false, seed: 689551 + i * 7321 };
}).filter((q) => !protect(q.x, 4.47) && grills.every((b) => dist2(b, q) > 50));
var coastalTrees = (() => {
  const g = new RNG(7123456);
  const all = [];
  for (let row = 0; row < 4; row++) {
    const increments = row === 0 ? 10 : row === 1 ? 12 : row === 2 ? 16 : 9;
    for (let x2 = 1548 + g.next() * increments; x2 < 2329; x2 += g.range(0.64, 1.516) * increments) {
      const strand = row === 3;
      const z = row === 0 ? g.range(654.743, 659.163) : row === 1 ? cycleZ(x2) - 5.261 : row === 2 ? walkZ(x2) + g.range(4.763, 8.873) : lawn(x2) - g.range(1.147, 6.772);
      const p = at(x2, z);
      if (protect(x2) || z <= 653.542 || abs(cycleZ(x2) - z) < 4.531 || abs(walkZ(x2) - z) < 3.16 || abs(bicycleCorner.x - x2) < 15 && row < 2) continue;
      if (shelters.some((v) => dist2(v, p) < 7.4 ** 2) || grills.some((v) => dist2(v, p) < 9.638 ** 2) || trailLights.some((v) => dist2(v, p) < 3.15 ** 2)) continue;
      if (parkSeats.some((v) => dist2(v, p) < 3 ** 2) || all.some((v) => dist2(v, p) < 4.298 ** 2)) continue;
      const fan = g.chance(strand ? 0.936 : row === 0 ? 0.321 : 0.5);
      all.push({ ...p, fan, strand, h: g.range(fan ? 7.752 : 10.411, fan ? 14.71 : 18.221), seed: g.int(2143641) });
    }
  }
  return all;
})();
var rackSides = [1, -1];
function beachVolumes(place2) {
  const { x: x2, z } = bicycleCorner;
  place2(x2, z + 0.594, 19.823, 6.117, 4.251, 3.08);
  place2(x2, z - 2.086, 18.174, 0.18, 3.316);
  place2(x2, z + 0.755, 7.483, 1.041, 1.312);
  for (const j of rackSides) {
    place2(x2 + j * 6.95, z + 0.06, 4.298, 3.714, 3.631);
    place2(x2 + j * 8.84, z + 3.08, 0.244, 0.247, 3.459);
    place2(x2 + j * 6.199, z + 3.4, 4.342, 1.872, 1.201);
    place2(x2 + j * 9.874, z + 2.928, 1.337, 1.102, 1.329);
    place2(x2 + j * 3.369, z - 1.526, 1.942, 0.673, 2.261);
    place2(x2 + j * 3.83, z - 0.897, 0.138, 0.138, 3.313);
  }
  for (const a of coastalTrees) {
    const d = a.fan ? 0.378 : a.h * 0.066;
    place2(a.x, a.z, d, d, a.h * 0.39);
  }
  for (const a of beachSpots) {
    place2(a.x, a.z, 0.177, 0.177, 3.341);
    for (let s2 of [-1, 1]) place2(a.x + s2 * 1.016, a.z, 0.897, 1.793, 0.899 + a.y);
  }
  for (const q of shelters) place2(q.x, q.z, 4.32, 4.456, 5.345);
  for (const q of trailLights) place2(q.x, q.z, 0.253, 0.253, 6.475);
  for (const q of parkSeats) place2(q.x, q.z, 2.469, 0.797, 1.168);
  for (const q of grills) {
    place2(q.x, q.z, 2.531, 1.953, 1.173);
    for (const s2 of [-1, 1]) place2(q.x + 4.961 * s2, q.z, 1.466, 0.931, 1.265);
  }
}

// src/pearlPlan.ts
var slots = [-13.564, -4.693, 4.693, 13.564];
var seats = Array.from({ length: 5 }, (_, row) => -15.326 - row * 1.453);
var archEnds = [10.42, 18.19];
var trussLines = [-10.14, -1.96, 5.264, 13.321];
var blocks = slots.flatMap((x2, h2) => seats.map((z, row) => ({ x: x2, z, h: h2, row })));
function stageVolumes(q) {
  q(0, 0.834, 21.14, 23.18, 1.64);
  q(0, 6.189, 21.055, 13.209, 11.615);
  q(0, -2.132, 18.77, 3.724, 10.22);
  q(0, 2.05, 37.559, 25.316, 14.73, 9.77);
  q(0, -8.861, 22.14, 4.589, 14.71, 9.263);
  q(0, -10.743, 18.36, 0.551, 2.07);
  for (const s2 of [-1, 1]) {
    q(9.535 * s2, -7.644, 2.298, 6.344, 11.488);
    q(s2 * 14.306, 12.737, 7.667, 0.762, 9.913);
    q(s2 * 14.284, 7.856, 5.147, 1.779, 2.278);
    q(s2 * 14.237, 3.475, 4.899, 0.961, 1.61);
    q(s2 * 14.316, -4.771, 1.913, 1.932, 2.433);
    q(s2 * 11.85, -10.026, 2.362, 2.271, 4.217);
    for (const x2 of archEnds) for (const z of trussLines) q(x2 * s2, z, 0.562, 0.562, 10.135);
    q(s2 * 18.21, -20.37, 0.284, 0.284, 6.21);
    q(s2 * 18.21, -13.7, 0.284, 0.284, 6.21);
    q(s2 * 17.591, -25.966, 2.671, 1.642, 2.45);
    q(s2 * 14.081, -26.283, 0.91, 0.91, 1.177);
  }
  for (const p of blocks) q(p.x, p.z, 5.352, 0.581, 1.017);
}

// src/bathPlan.ts
var laneWidth = 2.5;
var length = 25;
var lanes = 6;
var depth = length / 2;
var width = laneWidth * lanes;
var laneX = (i) => (i - (lanes - 1) / 2) * laneWidth;
var swimmers = Array.from({ length: lanes }, (_, i) => laneX(i));
var startBlock = depth + 0.574;
var surround = 0.217;
var shadeRow = [-11.91, -4.012, 4.012, 11.91];
var bathScroll = [-16, -8, -3.819, 3.819, 8, 16];
var terraceSeats = [-9.784, 0, 9.784];
var deckPalms = [-17.34, -8.46, 0, 8.46, 17.34];
var ladderAt = [-9.427, 9.427];
var signalZ = [-7.5, 7.5];
function withinDeck(p, c) {
  return abs(p.x - c.x) < 21.524 && abs(p.z - c.z) < 25.517;
}
function bathVolumes(q) {
  q(0, -22.08, 33.68, 6.808, 5.164);
  q(0, -18.933, 34.746, 7.101, 5.061, 3.458);
  q(0, -19.579, 14.119, 7.372, 7.224, 4.823);
  q(0, -16.738, 6.281, 1.46, 1.259);
  for (const x2 of bathScroll) q(x2, -15.828, 0.507, 0.518, 3.853);
  for (const sign of [-1, 1]) {
    q(sign * 21.05, 0, 0.182, 49.629, 1.147);
    for (const end of [-1, 1]) q(11.3 * sign, 24.814 * end, 19.71, 0.154, 1.237);
    for (const z of deckPalms) q(19.173 * sign, z, 1.34, 1.34, 5.837);
    for (const z of signalZ) q(8.119 * sign, z, 0.243, 0.233, 3.722);
    for (const z of ladderAt) for (const j of [-1, 1]) q(sign * 7.768, z + 0.361 * j, 0.672, 0.118, 1.12);
    for (const x2 of [1.486, 3.871]) q(x2 * sign, 20.457, 0.361, 0.361, 4.278);
    q(2.669 * sign, 20.429, 2.66, 0.718, 1.32);
    q(sign * 10.872, 20.331, 9.748, 1.267, 0.718);
    for (const z of [-13.09, 13.09]) q(9.119 * sign, z, 0.336, 0.364, 4.673);
  }
  q(0, 20.429, 8.908, 2.93, 4.852, 3.465);
  for (const x2 of swimmers) q(x2, startBlock, 0.751, 0.782, 1.083);
  for (const z of shadeRow) {
    q(13.538, z, 0.284, 0.306, 2.936);
    for (const j of [-1, 1]) q(13.261, z + j * 1.277, 2.38, 0.834, 1.304);
  }
  for (const z of terraceSeats) {
    q(-13.473, z, 5.538, 7.046, 1.656);
    for (const side of [-1, 1]) q(-16.262, z + side * 3.159, 0.33, 0.33, 4.319);
    q(-13.54, z, 6.187, 7.371, 4.787, 3.736);
  }
}

// src/nightMenu.ts
var tableRow = [-29, -20.8, -12.6, -4.4, 4.4, 12.6, 20.8, 29];
var truss = [-38.27, -25.65, -15.141, 0, 15.141, 25.65, 38.27];
var columns = [-46.264, -22.451, -9.621, 9.621, 22.451, 46.264];
function marketVolumes(q) {
  q(0, 0, 97, 83, 15.487, 7.24);
  for (const x2 of columns) for (const z of truss) q(x2, z, 0.496, 0.516, 7.47);
  for (const z of tableRow) for (const s2 of [-1, 1]) {
    const x2 = s2 * 14.237;
    q(x2 + s2 * 0.779, z, 2.951, 7.652, 4.26);
    q(x2 - s2 * 1.992, z, 0.889, 7.636, 1.314);
    q(x2, z, 5.202, 7.677, 4.413, 2.863);
    q(4.2 * s2, z, 2.168, 2.162, 1.307);
  }
  for (const x2 of [-36.112, 36.112]) for (const z of [-27.62, -16.413, -5.107, 5.107, 16.413, 27.62]) {
    q(x2, z, 5.497, 8.768, 4.51);
  }
}

// src/townPlan.ts
var town = precincts.map((p) => ({ p, flats: [], centres: [], strips: [], squares: [] }));
var lineAt = (a, x2, z) => ({ x: a.x + x2 * cos(a.yaw) - z * sin(a.yaw), z: a.z + z * cos(a.yaw) + x2 * sin(a.yaw) });
function extent(q) {
  const side = abs(sin(q.yaw)) > 0.5;
  return { x: q.x, z: q.z, w: side ? q.d : q.w, d: side ? q.w : q.d };
}
var pitch = { slab: 3.24, condo: 3.54, hotel: 3.69, atelier: 3.54, quay: 3.659, tower: 4.1, villa: 3.66, workshop: 4.86 };
var skirt = { slab: 4.54, condo: 4.73, hotel: 6.8, atelier: 4.51, quay: 5.179, tower: 6.78, villa: 0.432, workshop: 0.335 };
var plinth2 = (kind) => skirt[kind];
var arcadeDepth = 18.26;
var arcadeRoof = 3.71;
var shopStart = 3.913;
var arcadeShelter = [];
var turn = Math.PI / 2;
function design(a) {
  const { p } = a;
  const from = (x2, z) => ({ x: p.l + x2, z: p.t + z });
  const flat = (kind, x2, z, w4, d, storeys, dir = 0, slot = 0) => {
    const id = p.n * 40 + a.flats.length;
    a.flats.push({ ...from(x2, z), yaw: dir * turn, kind, w: w4, d, h: skirt[kind] + pitch[kind] * storeys, id, storeys, slot });
  };
  const special = (kind, x2, z, w4, d, h2, dir = 0) => {
    a.centres.push({ ...from(x2, z), yaw: dir * turn, kind, w: w4, d, h: h2, id: p.n });
  };
  const row = (side, l, r2, count, theme, trade, deck2 = 1) => {
    const t = (l + r2) * 0.5, o = 6.452;
    const x2 = side % 2 === 0 ? t : side === 1 ? p.w - o : o;
    const z = side % 2 === 1 ? t : side === 2 ? p.d - o : o;
    const strip = { ...from(x2, z), yaw: side * turn, w: r2 - l, d: arcadeDepth, count, theme, trade, deck: deck2, id: p.n * 10 + a.strips.length };
    const q = lineAt(strip, 0, arcadeDepth * 0.5 - 0.32);
    const { w: w4, d } = extent({ ...strip, w: strip.w + 0.058, d: arcadeDepth + 0.712 });
    arcadeShelter.push([q.x - w4 * 0.5, q.z - d * 0.5, q.x + w4 * 0.5, q.z + d * 0.5]);
    a.strips.push(strip);
  };
  const plaza2 = (x2, z, w4, d, park = true) => a.squares.push({ ...from(x2, z), w: w4, d, park });
  switch (p.n) {
    case 0:
      flat("slab", 32, 54, 76, 24, 13, 3, 3);
      flat("slab", 90, 24, 78, 21, 16, 0, 3);
      flat("slab", 88, 86, 71, 23, 11, 2, 3);
      flat("atelier", 38, 151, 51, 32, 5, 3, 1);
      plaza2(104, 143, 54, 62);
      row(1, 10, 88, 9, 1, 6);
      row(1, 96, 177, 9, 3, 12);
      break;
    case 1:
      flat("tower", 68, 48, 47, 52, 32, 0, 3);
      flat("tower", 132, 95, 42, 54, 26, 1, 2);
      flat("hotel", 66, 138, 49, 41, 17, 2, 1);
      plaza2(73, 94, 67, 30);
      plaza2(136, 152, 47, 43);
      row(3, 7, 101, 10, 3, 21, 2);
      row(3, 106, 181, 8, 0, 14);
      row(1, 7, 54, 5, 2, 5, 2);
      break;
    case 2:
      flat("slab", 53, 31, 68, 24, 11, 0, 0);
      flat("slab", 53, 146, 68, 24, 11, 2, 0);
      flat("slab", 135, 62, 74, 24, 15, 1, 0);
      plaza2(58, 84, 94, 71);
      special("court", 58, 83, 32, 23, 3.52);
      flat("condo", 137, 147, 37, 35, 14, 1, 1);
      break;
    case 3:
      flat("workshop", 37, 45, 51, 62, 2, 3, 1);
      flat("workshop", 117, 29, 86, 30, 3, 0, 2);
      flat("workshop", 139, 100, 40, 54, 2, 1, 0);
      flat("workshop", 53, 132, 70, 30, 1, 2, 2);
      plaza2(93, 100, 148, 158, false);
      break;
    case 4:
      special("pasar", 67, 77, 97, 83, 13.75, 3);
      row(1, 6, 161, 17, 2, 5);
      row(2, 5, 116, 12, 4, 3);
      plaza2(71, 76, 126, 128, false);
      break;
    case 5:
      row(3, 7, 161, 17, 1, 8);
      row(1, 6, 79, 8, 0, 18, 2);
      row(1, 84, 161, 8, 2, 12);
      row(2, 32, 142, 12, 3, 5, 2);
      special("stage", 84, 47, 45, 32, 15.34, 2);
      plaza2(85, 80, 101, 112);
      break;
    case 6:
      flat("condo", 45, 37, 52, 42, 18, 3, 0);
      flat("condo", 45, 103, 45, 36, 15, 3, 0);
      flat("condo", 127, 37, 49, 48, 20, 1, 2);
      plaza2(122, 101, 62, 61);
      row(2, 8, 78, 7, 1, 7);
      row(2, 89, 162, 8, 3, 14);
      break;
    case 7:
      flat("hotel", 46, 34, 62, 41, 18, 0, 4);
      flat("quay", 130, 69, 87, 46, 10, 1, 2);
      flat("workshop", 68, 132, 83, 33, 2, 2, 0);
      plaza2(67, 78, 51, 31);
      break;
    case 8:
      special("rivoli", 132, 88.5, 49.4, 44, 25.55, 1);
      row(1, 5, 59, 6, 1, 21, 2);
      row(1, 119, 172, 6, 3, 0);
      row(0, 13, 130, 12, 2, 2);
      row(2, 12, 126, 12, 0, 14);
      flat("slab", 27, 87, 93, 24, 13, 3, 1);
      flat("atelier", 80, 61, 38, 36, 5, 1, 1);
      flat("atelier", 80, 118, 38, 36, 6, 1, 1);
      plaza2(83, 89, 51, 25);
      break;
    case 9:
      for (const shift of [0, 94]) {
        row(0, shift + 6, shift + 73, 7, shift ? 0 : 2, shift ? 7 : 1);
        row(2, shift + 6, shift + 73, 7, shift ? 4 : 1, shift ? 14 : 8);
        plaza2(shift + 39, 40.5, 68, 22);
        plaza2(shift + 39, 136.6, 68, 22);
      }
      break;
    case 10:
      special("peony", 34, 88.5, 52, 35, 12.8, 3);
      row(3, 7, 57, 5, 1, 0);
      row(3, 120, 171, 5, 2, 16);
      row(2, 36, 160, 13, 4, 4);
      flat("slab", 83, 28, 78, 27, 8, 0, 4);
      flat("slab", 140, 83, 86, 22, 10, 1, 4);
      special("court", 90, 97, 34, 21, 3.52);
      plaza2(88, 89, 56, 71);
      break;
    case 11:
      flat("slab", 31, 61, 94, 27, 18, 3, 3);
      flat("slab", 106, 26, 84, 26, 17, 0, 3);
      flat("slab", 140, 101, 84, 23, 17, 1, 1);
      flat("workshop", 81, 119, 61, 41, 4, 2, 1);
      plaza2(85, 72, 55, 31);
      break;
    case 12:
      special("garage", 129, 28, 44, 33, 9.8, 1);
      row(1, 55, 158, 11, 0, 2);
      row(2, 11, 127, 12, 2, 10);
      flat("hotel", 38, 39, 41, 44, 15, 3, 0);
      flat("slab", 73, 97, 94, 22, 10, 2, 2);
      plaza2(93, 46, 42, 59);
      break;
    case 13:
      row(3, 6, 159, 16, 0, 21);
      row(0, 32, 162, 14, 4, 15);
      row(2, 29, 162, 14, 3, 13, 2);
      flat("atelier", 118, 76, 66, 49, 6, 1, 0);
      plaza2(61, 93, 41, 82);
      break;
    case 14:
      flat("quay", 81, 90, 123, 92, 5, 2, 1);
      flat("condo", 34, 21, 45, 24, 16, 0, 3);
      flat("condo", 111, 21, 52, 23, 16, 0, 3);
      break;
    case 15:
      flat("condo", 43, 42, 47, 48, 18, 3, 2);
      flat("condo", 132, 42, 47, 48, 17, 1, 2);
      flat("condo", 36, 124, 33, 43, 12, 2, 1);
      flat("condo", 141, 124, 33, 43, 12, 2, 1);
      special("baths", 87, 115, 43, 51, 7.25);
      plaza2(86, 111, 62, 83);
      break;
    case 16:
      flat("slab", 88, 26, 109, 26, 10, 0, 4);
      flat("slab", 25, 91, 76, 21, 8, 3, 4);
      flat("atelier", 122, 89, 60, 27, 5, 2, 2);
      plaza2(72, 100, 51, 92);
      special("pavilion", 66, 99, 21, 23, 8.86, 2);
      break;
    case 17:
      row(0, 7, 82, 8, 3, 12);
      row(0, 96, 168, 8, 4, 18);
      for (let i = 0; i < 5; i++) {
        flat("villa", 23 + i * 32, 65 + i % 2 * 3, 18.3, 25, 3, 0, i % 3);
        flat("villa", 23 + i * 32, 128 - i % 2 * 4, 18.3, 24, 3, 2, (i + 1) % 3);
      }
      plaza2(86, 94, 138, 18);
      break;
    case 18:
      flat("hotel", 38, 58, 42, 64, 13, 3, 1);
      flat("hotel", 127, 58, 42, 64, 12, 1, 1);
      plaza2(83, 70, 40, 126);
      row(2, 13, 157, 15, 2, 8);
      break;
    case 19:
      plaza2(86, 79, 152, 139);
      special("pavilion", 61, 67, 28, 27, 10.58, 2);
      special("court", 127, 107, 34, 23, 3.52);
      break;
  }
}
for (const a of town) design(a);
var rivoli = town[8].centres[0];
var peony = town[10].centres[0];
var garageEast = town[12].centres[0];
var garageBays = [-14.993, -5.119, 5.119, 14.993];
var scooterStands = [
  { x: 8.096, z: -13.861, angle: 0.913, lift: 0.19, color: 0 },
  { x: -8.083, z: -13.821, angle: -0.932, lift: 0.19, color: 1 },
  { x: 11.823, z: -8.116, angle: 0.357, lift: 0.663, color: 9 },
  { x: -11.873, z: -8.016, angle: -0.426, lift: 0.663, color: 2 },
  { x: 6.718, z: -3.621, angle: 0.39, lift: 0.231, color: 8 },
  { x: -6.631, z: -3.684, angle: -0.591, lift: 0.231, color: 7 }
];
var studioDesk = { ...lineAt(garageEast, 0, -6.571), yaw: garageEast.yaw + Math.PI, y: 0.14 };
var courtsEast = town.flatMap((q) => q.centres.filter((c) => c.kind === "court"));
var courtShift = 9.754;
var shuttleDoors = courtsEast.map((a) => ({ ...lineAt(a, 3.511, 7.921), y: 0.196, yaw: -0.493 }));
var baths = town[15].centres[0];
var bathDoor = { x: baths.x, y: 0.22, z: baths.z + 22.391, yaw: 0 };
var lodges = [town[16].centres[0], town[19].centres[0]];
var shellDoors = lodges.map((a) => ({ x: a.x, y: 0.196, z: a.z + 2.751, yaw: 0 }));
function lodgePlan(c) {
  const modern = c.id === 19, r2 = modern ? 10.49 : 7.783, step = Math.PI / 4;
  const columns2 = Array.from({ length: 8 }, (_, i) => {
    const ang = (i + 0.5) * step;
    return { x: sin(ang) * r2, z: cos(ang) * r2, ang };
  });
  const seats4 = [];
  for (const x2 of [-1, 1]) for (const z of [-1, 1]) {
    seats4.push({ x: x2 * (modern ? 6.571 : 4.756), z: z * (modern ? 6.513 : 4.709), yaw: x2 === z ? x2 > 0 ? -step : Math.PI - step : x2 > 0 ? -3 * step : step });
  }
  return { modern, r: r2, columns: columns2, seats: seats4 };
}
var stageEast = town[5].centres[0];
var pasar = town[4].centres[0];
var films = ["JADE TIDE", "RED LINE", "MALAM"];
var screenings = films.map((title, i) => ({ ...lineAt(rivoli, (i - 1) * 6.727, -11.34), yaw: rivoli.yaw + Math.PI, y: 0.169, title, id: i }));
var publicLobby = { ...lineAt(rivoli, 0, -21.49), yaw: rivoli.yaw + Math.PI, y: 0.169 };
var galleryPosters = films.map((name, i) => ({ name, id: i, x: (i - 1) * 6.727 }));
function underCanopy(c, x2, z, w4, d) {
  const p = lineAt(c, x2, z);
  const b = extent({ ...c, w: w4, d });
  arcadeShelter.push([p.x - b.w * 0.5, p.z - b.d * 0.5, p.x + b.w * 0.5, p.z + b.d * 0.5]);
}
for (const q of lodges) {
  const r2 = lodgePlan(q).r;
  underCanopy(q, 0, 0, r2 * 1.579, r2 * 1.579);
}
underCanopy(stageEast, 0, 1.644, 37.628, 26.538);
underCanopy(baths, 0, 20.429, 8.873, 3.049);
underCanopy(baths, 0, -18.943, 34.764, 7.072);
for (const z of terraceSeats) underCanopy(baths, -13.471, z, 6.122, 7.285);
underCanopy(rivoli, 0, -16.45, 34.705, 18.177);
underCanopy(peony, 0, 0, 51.987, 34.134);
underCanopy(pasar, 0, 0, 97.631, 83.327);
underCanopy(garageEast, 0, -9.253, 44, 18.46);
var peonyCourtyard = { ...lineAt(peony, 0, -20.65), yaw: peony.yaw + Math.PI, y: 0.14 };
var peonyInlay = { ...lineAt(peony, 0, -2.422), yaw: peony.yaw + Math.PI, y: 0.14 };
function arcadeHeight(s2) {
  return 4.431 + 3.822 * s2.deck;
}
var postPitch = (s2) => s2.w / s2.count;
function arcadeDoors(s2) {
  const step = postPitch(s2);
  return Array.from({ length: s2.count + 1 }, (_, k) => (k - s2.count * 0.5) * step + (k === 0 ? 0.192 : k === s2.count ? -0.192 : 0));
}
function partyFront(s2) {
  return lineAt(s2, 0, s2.d * 0.5);
}
function location(a, place2) {
  const swap = abs(sin(a.yaw)) > 0.5;
  return (x2, z, w4, d, h2, y) => {
    const p = lineAt(a, x2, z);
    place2(p.x, p.z, swap ? d : w4, swap ? w4 : d, h2, y);
  };
}
function supports(a) {
  const steps2 = Math.max(2, Math.ceil(a.w / 12.811));
  const pairs = [];
  for (let k = 0; k <= steps2; k++) for (const f of [-1, 1]) {
    pairs.push({ x: (a.w - 2.37) * (k / steps2 - 0.5), z: f * (a.d / 2 - 1.44) });
  }
  return pairs;
}
function townVolumes(place2) {
  for (const a of town) {
    for (const f of a.flats) {
      const q = location(f, place2);
      if (f.kind === "slab") {
        q(0, 0, f.w, f.d, f.h + 1.5, plinth2(f.kind));
        q(0, 0, 10.7, 7.25, 5);
        for (const p of supports(f)) q(p.x, p.z, 0.794, 0.794, 4.69);
      } else {
        q(0, 0, f.w, f.d, f.h + 1.28);
      }
    }
    for (const s2 of a.strips) {
      const q = location(s2, place2);
      q(0, (shopStart + s2.d) * 0.5, s2.w, s2.d - shopStart, arcadeHeight(s2) + 1.163);
      q(0, shopStart * 0.5, s2.w, shopStart, arcadeHeight(s2), arcadeRoof);
      for (const x2 of arcadeDoors(s2)) q(x2, 0.315, 0.439, 0.576, 4.21);
    }
    for (const c of a.centres) landmarkVolumes(c, place2);
  }
}
function landmarkVolumes(c, place2) {
  const q = location(c, place2), { w: w4, d, h: h2 } = c;
  if (c.kind === "stage") return stageVolumes(q);
  if (c.kind === "baths") return bathVolumes(q);
  if (c.kind === "pavilion") {
    const { modern, r: r2, columns: columns2, seats: seats4 } = lodgePlan(c);
    q(0, 0, r2 * 1.578, r2 * 1.578, h2, modern ? 5.652 : 4.516);
    for (const a of columns2) q(a.x, a.z, 0.817, 0.817, 5.875);
    for (const a of seats4) for (const j of [-1, 0, 1]) {
      q(a.x + j * cos(a.yaw) * 0.687, a.z + j * sin(a.yaw) * 0.687, 0.832, 0.832, 1.261);
    }
    q(0, 0, 2.21, 1.131, 1.121);
    for (const s2 of [-1, 1]) q(0, s2 * 1.034, 0.629, 0.598, 0.72);
    return;
  }
  if (c.kind === "court") {
    for (const u of [-courtShift, 0, courtShift]) {
      q(u, 0, 6.252, 0.073, 1.783);
      for (const s2 of [-1, 1]) {
        q(u + s2 * 3.092, 0, 0.237, 0.424, 1.851);
        q(u, 9.044 * s2, 7.977, 0.173, 1.679);
      }
    }
    for (const j of [-1, 1]) for (const s2 of [-1, 1]) {
      q(j * 4.881, 3.852 * s2, 0.824, 2.752, 1.141);
      q(j * 14.579, s2 * 7.866, 0.431, 0.431, 7.531);
    }
    q(-4.861, 0, 0.879, 1.161, 2.921);
    return;
  }
  if (c.kind === "garage") {
    q(0, 8.247, w4, 16.511, 9.81);
    q(0, -9.084, w4, 18.172, 9.77, 5.217);
    for (const s2 of [-1, 1]) {
      q(s2 * 18.573, -7.936, 6.855, 15.919, 7.817);
      q(s2 * 10.064, -0.637, 8.716, 1.381, 2.39);
      q(s2 * 20.074, -16.863, 2.184, 1.948, 1.389);
    }
    for (const x2 of garageBays) q(x2, -15.582, 0.63, 0.663, 5.417);
    q(0, -4.269, 6.212, 1.365, 1.342);
    for (const a of scooterStands) {
      const side = a.lift <= 0.22;
      q(a.x, a.z, side ? 2.911 : 2.623, side ? 2.91 : 3.091, 1.812 + a.lift);
    }
    return;
  }
  if (c.kind === "pasar") return marketVolumes(q);
  if (c.kind === "peony") {
    q(0, 9.394, 49.641, 16.212, 13.81);
    q(0, -7.714, w4, 18.233, 12.667, 5.382);
    q(0, 0.421, 3.88, 1.29, 1.424);
    for (const s2 of [-1, 1]) {
      q(s2 * 17.231, -6.623, 15.642, 16.638, 10.91);
      q(s2 * 6.546, -8.411, 5.777, 1.38, 5.602);
      for (const x2 of [3.479, 9.363, 17.771, 24.003]) q(x2 * s2, -15.516, 0.788, 0.814, 6.624);
      q(s2 * 5.43, -3.223, 3.564, 1.738, 1.212);
      q(s2 * 3.48, 0.638, 2.126, 1.27, 5.141);
      q(s2 * 2.778, -24.441, 0.626, 0.638, 4.847);
      q(s2 * 12.182, -24.443, 18.297, 0.471, 1.554);
      q(s2 * 14.336, -21.218, 14.776, 4.793, 1.042);
      q(s2 * 4.684, -18.063, 0.891, 0.896, 1.249);
      q(s2 * 24.104, -16.202, 0.691, 15.672, 1.159);
    }
    return;
  }
  if (c.kind === "rivoli") {
    q(0, 7.103, w4, 29.794, 16.98);
    q(0, -12.975, 34.26, 10.397, 18.77, 5.125);
    q(0, -8.128, 21.376, 0.998, 5.01);
    q(0, -21.813, 31.2, 7.513, 6.531, 4.721);
    q(0, -17.82, 4.51, 3.867, 26.697, 15.271);
    for (const i of [-1, 1]) {
      q(i * 19.062, -11.014, 11.264, 9.296, 17.225);
      q(i * 17.92, -16.156, 11.114, 6.426, 16.772);
      q(i * 17.92, -17.277, 8.881, 7.936, 16.772);
      q(i * 18.249, -21.622, 6.174, 1.845, 15.27);
      q(i * 11.572, -12.203, 3.667, 7.28, 4.7);
      q(i * 9.174, -19.317, 0.747, 0.76, 5.024);
      q(i * 11.467, -16.933, 0.852, 0.837, 1.478);
    }
    return;
  }
  q(0, 0, w4, d, h2);
}

// src/eastGroves.ts
var bedGap = 4.843;
function design2(a) {
  const { p } = a, r2 = new RNG(1443781 + p.n * 58379);
  const trees3 = [], chairs = [], paths = [];
  const lots3 = [...a.flats, ...a.centres, ...a.strips.map((q) => ({ ...q, ...partyFront(q) }))].map(extent);
  const doorways = a.strips.flatMap((q) => Array.from({ length: q.count }, (_, i) => lineAt(q, (i + 0.5 - q.count / 2) * q.w / q.count, -1.653)));
  const clear = (q, d) => {
    const { x: x2, z } = q;
    if (p.n === 9 && (abs(z - koonZ) < 37 || abs(x2 - 1837) < 5.46 + d)) return false;
    if (p.n === 8 && x2 > rivoli.x + 14 && abs(z - rivoli.z) < 29) return false;
    if (p.n === 10 && x2 < peony.x + 21 && abs(z - peony.z) < 27.45) return false;
    if (p.n === 12 && x2 > garageEast.x && abs(z - garageEast.z) < 24.8) return false;
    if (p.n === 4 && (abs(z - pasar.z) < 8.17 || abs(x2 - pasar.x) < 8.17)) return false;
    if (p.n === 4 && x2 < 1577 && z >= -56 && z < -21) return false;
    if (p.n === 4 && z > 64 && abs(x2 - 1665) < 21) return false;
    if (p.n === 5 && abs(x2 - 1834) < 28 && z < 14 && z > -86) return false;
    if (p.n === 13 && x2 < 1768 && abs(z - 312) < 13.6) return false;
    for (const v of lots3) {
      if (abs(v.x - x2) < v.w * 0.5 + d && abs(v.z - z) < v.d * 0.5 + d) return false;
    }
    return !doorways.some((v) => dist2(q, v) < (1.51 + d) ** 2);
  };
  function tree(q, yaw, kerb, palm, h2) {
    if (!clear(q, kerb ? 0.813 : 2.07) || trees3.some((b) => dist2(b, q) < (kerb ? 7.26 : 6.403) ** 2)) return;
    trees3.push({ ...q, yaw, kerb, palm, h: h2, seed: r2.int(9713697), hedge: kerb && r2.chance(0.481) });
  }
  function seat(q, yaw, shade = false) {
    if (min(q.x - p.l, p.r - q.x, q.z - p.t, p.b - q.z) < 5.51) return;
    if (!clear(q, 2.415) || trees3.some((b) => dist2(q, b) < 3.37 ** 2) || chairs.some((b) => dist2(q, b) < 6.671 ** 2)) return;
    chairs.push({ ...q, yaw, shade, seed: r2.int(1773701) });
  }
  for (let k = 0; k < 4; k++) {
    const zSide = k % 2 === 1, length2 = zSide ? p.d : p.w, yaw = k * Math.PI * 0.5;
    const q = { ...p, yaw }, front = (zSide ? p.w : p.d) / 2 - bedGap;
    const f = (u, d = 0) => lineAt(q, u, -front + d);
    const gap = r2.range(13.414, 18.923);
    for (let s2 = -length2 * 0.5 + r2.range(7.933, 14.887); s2 < length2 * 0.5 - 8.632; s2 += gap) {
      if (p.n === 3 && r2.chance(0.36)) continue;
      const q2 = f(s2), near = a.strips.find((b) => abs(yaw - b.yaw) < 0.05 && (zSide ? abs(q2.z - b.z) : abs(q2.x - b.x)) < b.w * 0.5 + 1.5);
      const palm = r2.chance(near ? 0.487 : p.j >= 3 ? 0.418 : 0.161);
      const full = near ? r2.range(8.2, 10.274) : r2.range(10.624, 15.42);
      if (near) {
        const delta = zSide ? q2.z - near.z : q2.x - near.x, pitch2 = near.w / near.count;
        const snap = pitch2 * (Math.round(delta / pitch2 + near.count / 2) - near.count / 2);
        if (abs(snap - delta) < 5.371) tree(zSide ? at(q2.x, near.z + snap) : at(near.x + snap, q2.z), yaw, true, palm, full);
      } else {
        tree(q2, yaw, true, palm, full);
        if (r2.chance(0.272)) seat(f(s2 + gap * 0.397, 1.739), yaw);
      }
    }
  }
  for (const b of a.squares) {
    if (!b.park) continue;
    const n2 = floor((b.w + b.d) / 13.2);
    const cut = (x2, z, w4, d) => {
      if (w4 > 1 && d > 1) paths.push({ x: x2, z, w: w4, d, park: true });
    };
    const c = a.centres.find((q) => abs(q.x - b.x) < b.w * 0.5 && abs(q.z - b.z) < b.d * 0.5);
    if (c) {
      const y = extent(c), v = 2.4;
      const left2 = b.x - b.w / 2, right2 = b.x + b.w / 2, up = b.z - b.d / 2, down2 = b.z + b.d / 2;
      const u = y.x - y.w / 2, l = y.x + y.w / 2, top = y.z - y.d / 2, end = y.z + y.d / 2;
      cut((left2 + u) / 2, y.z, u - left2, v);
      cut((right2 + l) / 2, y.z, right2 - l, v);
      cut(y.x, (up + top) / 2, v, top - up);
      cut(y.x, (down2 + end) / 2, v, down2 - end);
    } else {
      cut(b.x, b.z, b.w, 1.93);
      cut(b.x, b.z, 2.291, b.d);
    }
    for (let j = 0; j < n2 * 2; j++) {
      const x2 = r2.range(-0.493, 0.493) * b.w, z = r2.range(-0.493, 0.493) * b.d;
      const q = at(b.x + x2, b.z + z);
      if (q.x < p.l + 6 || q.x > p.r - 6 || q.z < p.t + 6 || q.z > p.b - 6) continue;
      if (paths.some((v) => abs(v.x - q.x) < v.w * 0.5 + 1.461 && abs(v.z - q.z) < v.d * 0.5 + 1.461)) continue;
      const side = abs(x2) < abs(z) ? z > 0 ? 0 : Math.PI : x2 > 0 ? -Math.PI / 2 : Math.PI / 2;
      if (j % 5 === 3) seat(q, side, j % 3 === 0);
      else tree(q, side, false, r2.chance(p.j === 4 ? 0.601 : 0.313), r2.range(8.9, 16.492));
    }
  }
  return { trees: trees3.filter((a2) => chairs.every((b) => dist2(a2, b) > 3.38 ** 2)), chairs, paths };
}
var greeneryPlan = town.map(design2);
function gardenVolumes(place2) {
  for (const { trees: trees3, chairs } of greeneryPlan) {
    for (const a of trees3) {
      const d = a.palm ? 0.383 : min(1.141, a.h * 0.067);
      place2(a.x, a.z, d, d, a.h * 0.415);
    }
    for (const a of chairs) {
      const q = abs(sin(a.yaw)) > 0.5;
      place2(a.x, a.z, q ? 0.796 : 2.485, q ? 2.485 : 0.796, 1.143);
      if (a.shade) place2(a.x, a.z, q ? 1.967 : 3.812, q ? 3.812 : 1.967, 3.241, 2.672);
    }
  }
}

// src/eastLots.ts
var point = (a, x2, z) => ({
  x: a.x + x2 * cos(a.yaw) - z * sin(a.yaw),
  z: a.z + z * cos(a.yaw) + x2 * sin(a.yaw)
});
function volumes(a, place2) {
  const swap = abs(sin(a.yaw)) > 0.5;
  return (x2, z, w4, d, h2, y) => {
    const p = point(a, x2, z);
    place2(p.x, p.z, swap ? d : w4, swap ? w4 : d, h2, y);
  };
}
var gate = 7.32;
var verandah = 9.68;
var threshold = 0.582;
var alleyX = 1837;
var terraces = [];
var w = 7.25;
for (const s2 of [1, -1]) for (let col = 0; col < 20; col++) {
  const n2 = col * 2 + (s2 > 0 ? 1 : 2), row = Number(s2 < 0) * 2 + Number(col >= 10);
  const x2 = 1760 + w * (col + 0.5) + (col >= 10 ? 9 : 0);
  const face = [12.31, 12.96, 12.77, 11.83][row];
  const z = koonZ + s2 * face;
  const open = [6, 13, 18, 23, 28, 39].includes(n2);
  terraces.push({ x: x2, z, n: n2, s: s2, col, row, w, d: 20.87, yaw: s2 < 0 ? Math.PI : 0, open, face });
}
function terraceAt(p) {
  const t = abs(p.z - koonZ);
  if (t < gate - 0.4 || t > 35 || p.x < 1760 || p.x > 1914 || abs(p.x - alleyX) < 4.5) return;
  const s2 = p.z > koonZ ? 0 : 20;
  return terraces[s2 + clamp(Math.floor((p.x - 1760 - (p.x > alleyX ? 9 : 0)) / w), 0, 19)];
}
var awnings = [0, 1, 2, 3].map((i) => {
  const house = terraces[i * 10];
  const x2 = house.x - house.w / 2;
  return [x2, koonZ + (house.s > 0 ? 9.34 : -34), x2 + 10 * house.w, koonZ + (house.s > 0 ? 34 : -9.34)];
});
awnings.push(...arcadeShelter);
awnings.push([bicycleCorner.x - 9.934, bicycleCorner.z - 2.45, bicycleCorner.x + 9.934, bicycleCorner.z + 3.648]);
for (const q of greeneryPlan) for (const a of q.chairs) {
  if (!a.shade) continue;
  const w4 = abs(sin(a.yaw)) > 0.5 ? 0.983 : 1.906, d = w4 === 0.983 ? 1.906 : 0.983;
  awnings.push([a.x - w4, a.z - d, a.x + w4, a.z + d]);
}
var gardenTrees = [
  [1755.071, -1, 11.35],
  [1774.533, 1, 9.748],
  [1789.215, -1, 10.37],
  [1817.975, 1, 10.47],
  [1825.464, -1, 9.25],
  [1848.499, 1, 11.11],
  [1862.946, -1, 10.13],
  [1884.958, 1, 10.923],
  [1899.763, -1, 9.241],
  [1917.644, 1, 10.37]
].map(([x2, s2, h2]) => ({ x: x2, z: koonZ + s2 * 5.539, h: h2, s: s2 }));
var overnight = [
  [1765.77, -1, 2, 1],
  [1783.011, -1, 9, 1],
  [1800.234, 1, 9, 2],
  [1823.352, 1, 7, 3],
  [1854.243, -1, 4, 6],
  [1866.016, -1, 9, 4],
  [1888.311, 1, 1, 7],
  [1908.965, -1, 9, 0]
].map(([x2, s2, model, color]) => ({ x: x2, z: koonZ + s2 * (model === 9 ? 3.757 : 3.188), y: 0.029, yaw: -s2 * Math.PI * 0.5 + (model === 9 ? 0.151 : 0), model, color }));
var mid = precincts[9];
var laneCentre = { x: alleyX, z: koonZ };
var ends2 = [{ x: 1740, z: koonZ }, { x: 1934, z: koonZ }, { x: alleyX, z: 78 }, { x: alleyX, z: 275 }];
function lanePoint(p) {
  if (p.x < mid.l || p.x > mid.r || p.z < mid.t || p.z > mid.b) return;
  const home = terraceAt(p);
  if (home && abs(p.z - koonZ) < home.face + (home.open ? 7.68 : 0.08)) {
    return { x: home.x, z: koonZ };
  }
  if (abs(p.z - koonZ) < 7.51) return { x: p.x, z: koonZ };
  if (abs(p.x - alleyX) < 4.47) return { x: alleyX, z: p.z };
}
function link(a, b) {
  return a.x === b.x || a.z === b.z ? [a, b] : [a, laneCentre, b];
}
function throughLane(p, q, route) {
  const a = lanePoint(p), b = lanePoint(q);
  if (!a && !b) return;
  const clean = (qs) => qs.filter((v, i) => !i || dist2(v, qs[i - 1]) > 1);
  if (a && b) return clean([p, ...link(a, b), q]);
  const via = a || b, origin = a ? q : p;
  let best = Infinity, points = [];
  for (const end of ends2) {
    const road = route(origin, end);
    const tail = link(end, via);
    const cost = polyLength(road) + polyLength(tail);
    if (cost < best) {
      best = cost;
      points = clean([...road, ...tail, a ? p : q]);
    }
  }
  return a ? points.reverse() : points;
}
function koonLane(p, margin = 0) {
  if (p.z < mid.t || p.z > mid.b || p.x < mid.l || p.x > mid.r) return false;
  return abs(p.z - koonZ) < 4.53 + margin || abs(p.x - alleyX) < 3.41 + margin;
}
function eastFloor(p) {
  if (p.x > 2170 && withinDeck(p, baths)) return surround;
  if (koonLane(p)) return 0.023;
  const a = terraceAt(p);
  if (!a) return;
  const d = abs(p.z - koonZ);
  if (d >= verandah) return threshold;
  if (d >= verandah - 0.42) return 0.436;
  if (d >= verandah - 0.84) return 0.292;
}
function eastVolumes(place2) {
  townVolumes(place2);
  gardenVolumes(place2);
  beachVolumes(place2);
  for (const q of gardenTrees) place2(q.x, q.z, 0.584, 0.594, q.h * 0.43);
  for (const a of terraces) {
    const { w: w4, d, face } = a, s2 = gate - face, q = volumes(a, place2);
    if (a.open) {
      q(0, (d + 7.62) * 0.5, w4, d - 7.62, 9.99);
      q(0, 3.81, w4, 7.62, 9.99, 3.88);
      for (const j of [-1, 1]) {
        q((w4 * 0.5 - 0.094) * j, 3.865, 0.186, 7.75, 4.21);
        q((w4 + 1.92) * 0.25 * j, 0.017, (w4 - 1.92) * 0.5, 0.268, 4.21);
        q(2.733 * j, 2.113, 1.19, 3.23, 1.76);
      }
      q(0, 6.034, 3.262, 1.044, 1.68);
    } else q(0, d * 0.5 - 0.066, w4, d + 0.132, 9.99);
    q(0, (verandah - face) * 0.5, w4, face - verandah, 9.19, 3.79);
    for (const k of [-1, 1]) {
      q(k * (w4 * 0.5 - 0.211), verandah - face + 0.152, 0.418, 0.41, 3.94);
      q(k * (w4 + 2.19) * 0.25, s2, (w4 - 2.19) * 0.5, 0.29, 1.432);
      q(k * 1.179, s2, 0.312, 0.38, 1.614);
      q(k * (w4 * 0.5 - 0.081), s2 * 0.5, 0.152, -s2, 0.914);
    }
    q(-2.68, s2 + 0.855, 0.556, 0.586, 1.136);
    if (a.n % 3 !== 1) q(2.39, s2 + 1.59, 0.776, 0.79, 1.239);
  }
}

// src/star.ts
var contours = [
  [-678, 1556, 1556],
  [-661, 1504, 1613],
  [-642, 1497, 1624],
  [-627, 1436, 1707],
  [-589, 1400, 1735],
  [-557, 1344, 1789],
  [-495, 1316, 1836],
  [-466, 1263, 1840],
  [-401, 1206, 1855],
  [-372, 1240, 1929],
  [-326, 1235, 1964],
  [-264, 1265, 1940],
  [-214, 1241, 1908],
  [-160, 1264, 1900],
  [-109, 1274, 1901],
  [-69, 1322, 1912],
  [-25, 1343, 1949],
  [16, 1345, 1987],
  [49, 1345, 1973],
  [73, 1335, 1943],
  [117, 1296, 1910],
  [163, 1234, 1896],
  [203, 1239, 1892],
  [251, 1255, 1900],
  [293, 1295, 1921],
  [322, 1294, 1944],
  [352, 1289, 1994],
  [382, 1312, 2029],
  [409, 1322, 2015],
  [449, 1357, 1954],
  [487, 1334, 1937],
  [528, 1303, 1906],
  [559, 1282, 1894],
  [627, 1283, 1877],
  [676, 1263, 1881],
  [706, 1282, 1890],
  [737, 1312, 1933],
  [772, 1366, 1943],
  [820, 1381, 1899],
  [848, 1435, 1812],
  [888, 1441, 1745],
  [900, 1486, 1723],
  [945, 1506, 1697],
  [975, 1544, 1643],
  [993, 1594, 1594]
];
var first = contours[0][0];
var last = contours[contours.length - 1][0];
var contourX = contours.flatMap(([x2], i) => {
  if (!i) return [x2];
  const start = contours[i - 1][0], n2 = Math.ceil((x2 - start) / 6);
  return Array.from({ length: n2 }, (_, j) => lerp(start, x2, (j + 1) / n2));
});
function sample(x2, k) {
  let lo = 0, hi = contours.length - 1;
  while (hi > lo + 1) {
    const middle = lo + hi >> 1;
    if (x2 < contours[middle][0]) hi = middle;
    else lo = middle;
  }
  const a = contours[lo], b = contours[hi];
  return lerp(a[k], b[k], clamp((x2 - a[0]) / (b[0] - a[0])));
}
var north = (x2) => sample(x2, 1);
var south = (x2) => sample(x2, 2);
function onStar(x2, z) {
  return z >= 1206 && z <= 2029 && x2 >= first && x2 <= last && z >= north(x2) && z <= south(x2);
}
var islandDocks = [
  { name: "棕榈湾码头", land: at(22, 1353), sea: at(22, 1325), yaw: 0 },
  { name: "月贝码头", land: at(194, 1885), sea: at(194, 1913), yaw: Math.PI }
];
var capePad = at(900, 1600);
var starStart = { x: 612.56, z: 884, y: 0, yaw: Math.PI };
var starGate = { x: 610, z: 1440 };
var west2 = -420;
var east2 = 690;
var centre = 1585;
var radius = 145;
var drives = [west2, -215, 15, 280, 610, east2];
var lanes2 = [-215, 15, 280, 610];
var bendPoint = (s2, t) => at((s2 < 0 ? west2 : east2) + s2 * radius * sin(t * Math.PI), centre - radius * cos(t * Math.PI));
var spanY = (z) => 14.36 * smooth(877, 1206, z) * (1 - smooth(1206, 1413, z));
var overlap = (x2, z) => abs(x2 - 610) < 35 && z > 935 && z < 1103;
var hillocks = [
  [-397, 1331, 149, 90, 46.4],
  [-319, 1346, 113, 66, 20.3],
  [-407, 1589, 98, 104, 24],
  [-341, 1553, 81, 64, 17.5],
  [-97, 1587, 77, 64, 11.06],
  [681, 1577, 44, 77, 3.4],
  [749, 1592, 46, 67, 4.3]
];
var summit = 55.4;
var stationX = -397;
function highGround(x2, z) {
  let h2 = 0;
  for (let i = 0; i < hillocks.length; i++) {
    const a = hillocks[i];
    if (abs(x2 - a[0]) >= a[2] || abs(z - a[1]) >= a[3]) continue;
    const r2 = ((x2 - a[0]) / a[2]) ** 2 + ((z - a[1]) / a[3]) ** 2;
    if (r2 < 1) h2 += a[4] * smooth(1, 0.066, r2);
  }
  const k = max(abs(x2 - stationX) / 43, abs(z - 1331) / 26);
  const shoulder = min(h2, summit - 9.74 * smooth(1.02, 1.68, k));
  return k < 1.89 ? lerp(summit, shoulder, smooth(1, 1.89, k)) : h2;
}
function beachLine(x2) {
  return min(south(x2) - 25, 1781 + 9 * sin(0.027 * x2) + 5 * cos(0.047 * x2));
}
function shoreGround(x2, z) {
  const n2 = north(x2), s2 = south(x2);
  const pier = 1 - smooth(4.9, 12, abs(x2 - 194));
  if (n2 === s2) return -1.73;
  const near = smooth(0, min(22, (s2 - n2) * 0.4), min(z - n2, x2 - first, last - x2));
  const depth2 = s2 - z, grade = max(20, s2 - beachLine(x2));
  const t = clamp(depth2 / grade);
  const slope = lerp(-1.73, 0.14, 0.6 * smooth(0, 0.71, t) + 0.4 * t);
  const dock = lerp(-1.73, -0.07, smooth(0, 1.1, depth2)) + 0.21 * smooth(0, 0.63, t);
  const low = lerp(slope, dock, pier);
  const relief = highGround(x2, z);
  return -1.73 + (1.73 + low + relief) * near;
}
function starLand(x2, z) {
  if (z < 1446 && (abs(x2 - 22) < 10 || abs(x2 - 610) < 14)) return 0.14;
  return shoreGround(x2, z);
}

// src/jetty.ts
var skiPort = { x: -519, z: 1795.56, yaw: Math.PI };
var landingY = -0.261;
var slip = 1801.2;
var terminal = 1835.6;
var tip = 1842.4;
var dockWidth = 2.74;
var headWidth = 13.7;
var hutEast = { x: -507.36, z: 1799.15, w: 11.5, d: 7.48, h: 4.266 };
var hutWest = { x: -530.66, z: 1788.64, w: 10.77, d: 6.9, h: 4.96 };
var berth = (x2, z, r2 = 0) => z > slip - r2 && z < tip + r2 && abs(x2 - skiPort.x) < (z >= terminal - r2 ? headWidth : dockWidth) + r2;
var pierLevel = (z) => landingY - 0.224 * clamp((slip + 3.91 - z) / 3.91);
var parkedSki = [-9.3, -4.2, 4.2, 9.3].map((dx, i) => ({ x: skiPort.x + dx, z: 1844.78, y: -1.586, yaw: Math.PI + (i % 2 ? -0.216 : 0.197) }));
function clubSpace(p, clearance) {
  if (p.x < -560 || p.x > -470 || p.z < 1762 || p.z > 1861) return false;
  const within = (x2, z, w4, d) => abs(x2 - p.x) < w4 + clearance && abs(z - p.z) < d + clearance;
  return within(-519, 1818, 21, 39) || within(-519, 1788, 6.66, 16) || within(-531, 1787, 8.3, 7.21);
}
function pierVolumes(f) {
  const x2 = skiPort.x, m = (terminal + slip) * 0.5;
  for (const q of [hutEast, hutWest]) f(q.x, q.z, q.w, q.d, q.h);
  for (const s2 of [-1, 1]) {
    f(x2 + s2 * 3.71, 1804.37, 0.619, 0.91, 5.819);
    f(x2 + s2 * (dockWidth - 0.069), m, 0.209, terminal - slip, 0.973);
    f(x2 + s2 * (headWidth - 0.087), (terminal + tip) / 2, 0.234, tip - terminal, 1.044);
    f(x2 + s2 * (headWidth + dockWidth) / 2, terminal + 0.08, headWidth - dockWidth, 0.23, 1.07);
    f(x2 + s2 * 8.774, 1840.76, 1.776, 0.596, 1.07);
    f(x2 + s2 * 5.245, 1823, 2.7, 5.584, 1.28);
  }
  f(x2, tip - 0.147, headWidth * 2, 0.283, 1.04);
  f(-538.51, 1785.24, 3.5, 4.8, 3.9);
  for (const s2 of [-1, 1]) f(-500.711 + s2 * 2.735, 1784.76, 2.73, 1.681, 1.327);
  for (const q of parkedSki) f(q.x, q.z, 1.422, 3.53, -0.481);
  for (const [x3, z] of racks) f(x3, z, 2.357, 0.671, starLand(x3, z) + 2.984);
}
var clubPalms = [[-539, 1794], [-534, 1798], [-525.9, 1803], [-514.12, 1789], [-510.11, 1810], [-496.7, 1804], [-503, 1787], [-532.2, 1778]];
var racks = [[-510.89, 1793.691], [-530.82, 1793.09], [-526.872, 1793.22]];

// src/terraces.ts
var reef = { x: 446, z: 1505.82, y: 64.618, w: 56.24, d: 20.66 };
var lantern = { x: 911, z: 1532, y: 42.174, r: 9.663, core: 4.224 };
var terraceLifts = [
  { x: 469, z: 1530.31, top: { x: 466, z: 1497.23, y: reef.y, yaw: Math.PI + 0.631 }, deck: "crescent", name: "星潮酒店 · 珊瑚天池", id: 4 },
  { x: 900, z: 1532, top: { x: 903.743, z: 1532, y: lantern.y, yaw: 0 }, deck: "beacon", name: "东岬灯塔 · 观海环廊", id: 5 }
];
var roofTrees = [-1, 1].flatMap((s2) => [at(reef.x + s2 * 35, 1494.26), at(reef.x + s2 * 44, 1507.45)]);
var motorPool = [-1, 1].flatMap((s2, i) => Array.from({ length: 6 }, (_, j) => ({
  x: 446 + s2 * (43 + 3.826 * j),
  z: 1540.3 + j * 0.862,
  y: 0.167,
  yaw: Math.PI - 0.201 * s2,
  model: [[1, 4, -1, 5, 9, 2], [7, 2, 3, -1, 0, 1]][i][j],
  color: [[0, 7, 2, 10, 6, 8], [2, 5, 4, 0, 3, 11]][i][j]
})));
var poolCabana = { x: 466, z: 1492.36, w: 9.716, d: 4.884 };

// src/wingRoutes.ts
var runways = [
  { x: -361.84, y: summit + 0.14, z: 1353.21, yaw: 2.94 },
  { x: 446, y: reef.y, z: 1523.41, yaw: Math.PI },
  { x: 917.31, y: lantern.y, z: 1536.916, yaw: 1.892 }
];
var lines = [
  [
    [-352, 64, 1403, 14],
    [-336, 58, 1463, 15],
    [-326, 57, 1532, 14, 5],
    [-313, 58, 1601, 13],
    [-299, 49, 1670, 14],
    [-282, 38, 1737, 13],
    [-271, 27, 1797, 12],
    [-266, 10, 1845, 10]
  ],
  [
    [446, 69, 1579, 14],
    [462, 62, 1646, 13],
    [502, 53, 1708, 13],
    [538, 39, 1766, 12],
    [590, 31, 1814, 13, 6],
    [652, 38, 1835, 12],
    [707, 33, 1869, 12],
    [771, 26, 1879, 12, 5],
    [810, 28, 1837, 11],
    [813, 11.9, 1789, 10]
  ],
  [
    [973, 50, 1556, 13],
    [1029, 43, 1587, 12],
    [1094, 36, 1627, 14, 10],
    [1155, 51, 1662, 14, 9],
    [1212, 65, 1695, 14],
    [1276, 56, 1734, 13],
    [1301, 48, 1802, 12],
    [1265, 40, 1861, 13, 7],
    [1186, 46, 1904, 13],
    [1095, 36, 1925, 14, 8],
    [995, 49, 1964, 14],
    [903, 36, 2004, 12],
    [813, 25, 1981, 12],
    [762, 13, 1945, 10]
  ]
];
var sandbars = [[-266, 1882], [804, 1748], [735, 1890]];
var finals = sandbars.map(([x2, z], i) => ({ x: x2, z, y: starLand(x2, z), r: [17.2, 15.8, 15.4][i] }));
var tracks = lines.map((row, id) => row.map(([x2, y, z, r2, up = 0], i) => {
  const before = i === 0 ? runways[id] : { x: row[i - 1][0], z: row[i - 1][2] };
  const next = i === row.length - 1 ? finals[id] : { x: row[i + 1][0], z: row[i + 1][2] };
  return { x: x2, y, z, r: r2, up, yaw: heading(before, next) };
}));
function inAirPath(p, radius2, high2) {
  for (const q of finals) if (dist2(p, q) < (radius2 + q.r + 2.56) ** 2) return true;
  for (const [i, list] of tracks.entries()) {
    const route = [runways[i], ...list, finals[i]];
    for (let j = 1; j < route.length; j++) {
      const a = route[j - 1], b = route[j];
      if (a.y > high2 + 7 && b.y > high2 + 7) continue;
      const t = project(p, a, b);
      if (lerp(a.y, b.y, t) > high2 + 6) continue;
      if (dist2(p, mix(a, b, t)) < (radius2 + 10.4) ** 2) return true;
    }
  }
  return false;
}

// src/paths.ts
var westEnd = -408;
var eastEnd = 792;
function promenadeZ(x2) {
  return 1796 + sin(x2 * 0.017) * 3.73 + cos(x2 * 0.033) * 1.57;
}
var pathSurface = (p) => p.x >= westEnd && p.x <= eastEnd && p.z > 1786 && abs(p.z - promenadeZ(p.x)) < 3.58;
var chime = { x: -423.38, z: 1350.1, y: 55.564 };
var gazers = [
  { x: -369, z: 1309, yaw: 0.277 },
  { x: -358.52, z: 1317, yaw: 1.277 },
  { x: -427, z: 1309, yaw: -0.755 },
  { x: 923, z: 1527.8, yaw: 0.268 },
  { x: 924, z: 1535.4, yaw: 2.119 }
];
var perch = [
  ...[-432, -419, -378, -363].map((x2) => ({ x: x2, z: 1310, yaw: 0 })),
  ...[1314, 1322, 1342, 1350].map((z) => ({ x: -433, z, yaw: -Math.PI / 2 })),
  ...[858, 875, 888].map((x2) => ({ x: x2, z: 1537, yaw: Math.PI })),
  ...[1554, 1568, 1576].map((z) => ({ x: 896.4, z, yaw: Math.PI / 2 })),
  ...Array.from({ length: 34 }, (_, i) => ({ x: westEnd + 25 + i * 35.29 })).filter((p) => ![-397, -129, 75, 123, 194, 340, 584, 697].some((x2) => abs(p.x - x2) < 12)).map(({ x: x2 }) => ({ x: x2, z: promenadeZ(x2) - 2.743, yaw: Math.PI }))
];
var shorePoles = Array.from({ length: 60 }, (_, i) => westEnd + 6 + i * 20).filter((x2) => abs(x2 - 194) > 7 && abs(x2 + 397) > 9).map((x2) => ({ x: x2, z: promenadeZ(x2) + 3.146 }));
var shelters2 = [{ x: -425, z: 1332 }, { x: -371, z: 1317.94 }, { x: 875, z: 1516.7 }, { x: 887, z: 1566.43 }];
function parkObstacles(add3) {
  for (const s2 of [-1, 1]) {
    add3(chime.x + 2.19 * s2, chime.z, 0.573, 0.623, chime.y + 5.761);
    add3(-375.9 + 1.931 * s2, 1326.244, 0.173, 0.195, 58.85);
  }
  add3(chime.x, chime.z, 0.594, 0.625, chime.y + 4.195);
  add3(-375.9, 1326.244, 4.41, 0.171, 58.874, 56.617);
  for (const a of gazers) add3(a.x, a.z, 0.372, 0.372, starLand(a.x, a.z) + 1.786);
  for (const p of perch) {
    const across2 = abs(sin(p.yaw)) > 0.5;
    add3(p.x, p.z, across2 ? 0.689 : 2.32, across2 ? 2.32 : 0.689, starLand(p.x, p.z) + 1.113);
  }
  for (const p of shorePoles) add3(p.x, p.z, 0.167, 0.167, starLand(p.x, p.z) + 3.997);
  for (const p of shelters2) {
    const y = starLand(p.x, p.z);
    for (const s2 of [-1, 1]) for (const t of [-1, 1]) add3(p.x + s2 * 3.06, p.z + t * 2.83, 0.336, 0.336, y + 4.81);
    add3(p.x, p.z, 8.23, 7.86, y + 5.75, y + 3.389);
  }
  for (const t of [-1, 1]) {
    add3(-397 + 25 * t, 1307.864, 29.863, 0.132, 56.766);
    add3(-436.05, 1331 + 13.47 * t, 0.132, 20.144, 56.766);
    add3(-356.848, 1331 + 13.47 * t, 0.132, 20.144, 56.766);
  }
  add3(-423.84, 1354.1, 23.815, 0.132, 56.766);
  add3(-371.386, 1354.1, 8.423, 0.132, 56.766);
}
function lookoutClear(p, canopy) {
  for (const q of gazers) {
    const dx = p.x - q.x, dz = p.z - q.z;
    const ahead = sin(q.yaw) * dx - cos(q.yaw) * dz;
    if (ahead <= -1 || ahead > 91) continue;
    const cross = abs(dx * cos(q.yaw) + dz * sin(q.yaw));
    if (cross > canopy + Math.max(ahead * 0.208, 2)) continue;
    if (starLand(p.x, p.z) + Math.max(2, canopy * 2.25) > starLand(q.x, q.z) - 0.14 - ahead * 0.084) return false;
  }
  return true;
}
function promenadeClear(p, r2) {
  if (p.z > 1768 && p.x > westEnd - 4 && p.x < eastEnd + 4 && abs(p.z - promenadeZ(p.x)) < r2 + 4.81) return false;
  if (p.z < 1813 && p.z > 1742 && abs(p.x + 385) < 7) return false;
  if (p.z < 1383 && abs(p.x + 397) < 45 && abs(p.z - 1331) < 28) return false;
  if (p.x > 833 && p.z > 1506 && p.z < 1550 && p.x < 932) return false;
  if (p.x > 880 && p.x < 913 && p.z > 1548 && p.z < 1611) return false;
  return true;
}

// src/cable.ts
var ridge = summit + 0.14;
var cabins = [
  { name: "港湾城", en: "Harbour", z: 874, y: 0.14, tip: "环岛高架上方，看晚高峰的车灯汇成一条河。" },
  { name: "雨铃山", en: "Rain Bell", z: 1331, y: ridge, tip: "下车往东上露台。天气好的时候能看见整个海湾。" },
  { name: "月贝滩", en: "Moon Shell", z: 1766, y: 0.14, tip: "南边就是海。沿着木栈道向东，到水上俱乐部。" }
];
var cableDoor = (id) => ({ x: stationX + 12.26, z: cabins[id].z, y: cabins[id].y, yaw: -Math.PI / 2 });
var cableMap = cabins.map((a, i) => ({ ...cableDoor(i), name: "云带缆车 · " + a.name }));
var hanger = 3.34;
var ports = [
  [[875, 0.46], [954, 42], [1111, 73], [1238, 78], [1324, ridge + 0.32]],
  [[1338, ridge + 0.32], [1403, 81], [1576, 74], [1675, 43], [1765, 0.46]]
];
var spans = ports.map((row, line) => row.map(([z, y], i) => ({
  z,
  y,
  i,
  line,
  x: stationX,
  base: z < 884 ? 0.14 : z < 1206 ? -1.73 : starLand(stationX, z)
})));
var waitTime = 6.4;
var travelTime = 38.6;
var halfPeriod = waitTime + travelTime;
var cabinCount = 10;
var interval = halfPeriod * 2 / cabinCount;
function ropeVolumes(add3) {
  for (const span of spans) for (const a of span.slice(1, -1)) {
    add3(a.x, a.z, 2.98, 3.51, a.y + hanger + 1.23);
    add3(a.x, a.z, 12.03, 2.11, a.y + hanger + 1.33, a.y + hanger - 0.76);
  }
  for (const [i, s2] of cabins.entries()) {
    const size2 = i === 1 ? 25.4 : 15.4;
    for (const side of [-1, 1]) {
      add3(stationX + side * 11.22, s2.z, 5.55, size2, s2.y + 6.7, s2.y + 5.86);
      for (const k of [-1, 1]) add3(stationX + side * 9.93, s2.z + k * (size2 * 0.5 - 1.12), 0.61, 0.74, s2.y + 6.51);
      add3(stationX + side * 11.73, s2.z + size2 * 0.5 - 2.32, 2.61, 1.29, s2.y + 2.53);
    }
    for (const z of i === 1 ? [1324, 1338] : [i ? 1765 : 875]) {
      add3(stationX, z, 12.421, 3.93, s2.y + 0.259);
      add3(stationX, z, 13.288, 0.791, s2.y + 4.454, s2.y + 3.74);
    }
  }
}

// src/isle.ts
function place(x2, z, yaw, name, en, tip2, tag) {
  return { x: x2, z, y: starLand(x2, z), yaw, name, en, tip: tip2, tag };
}
var visits = [
  ...cabins.map((s2, i) => ({ ...cableDoor(i), name: s2.name, en: s2.en, tag: "云带缆车 0" + (i + 1), tip: s2.tip })),
  { ...starStart, name: "星沙大桥", en: "Star Sand Bridge", tag: "驾车 · 585 m", tip: "跟着白色车道线穿过高架桥底。第二道拱门后，减速左转去灯塔，右转去码头。" },
  place(123, south(123) - 21, 2.66, "月贝海水浴场", "Moon Shell Beach", "穿过浅滩就能游泳，白色浮标是深水线。逆着海浪往回游，能走回沙滩。", "游泳 · 观潮"),
  place(143, 1466, 2.84, "海星街市", "Starfish Market", "沿着彩色店屋往里走。中庭边可以坐一会儿，街的另一头是白沙滩。", "骑楼 · 喷泉"),
  place(453, 1667, -0.143, "星潮酒店", "Oria Hotel", "向北穿过花园大道，大堂东侧有电梯，直达屋顶的珊瑚天池。", "空中花园"),
  place(871, 1529, 1.017, "东岬灯塔", "East Point", "往东走到塔下的电梯。黎明前登上环廊，等海上第一束晨光。", "日出 · 远眺"),
  place(65, 1394, -0.836, "棕榈湾", "Palm Quay", "顺着甲板往西，码头有一艘快艇。海峡对面，夜航的灯刚亮起来。", "码头 · 快艇"),
  place(-119, 1794, 2.543, "望海俱乐部", "The Lido", "棕榈树下的彩色遮阳伞。太阳落山时，沿着沙滩往西走。", "午后 · 海风")
];
var postcardStops = [0, 1, 2, 4, 5, 6, 7, 8, 9];
var fullBook = (1 << postcardStops.length) - 1;
var locations = [[0, -370, 874], [1, -370, 1331], [2, -370, 1766], [4, 130, south(123) - 12], [5, 148, 1481], [6, 460, 1654], [7, 885, 1520], [8, 52, 1387], [9, -109, 1807]];
var mailboxes = locations.map(([id, x2, z]) => {
  const a = visits[id], y = id === 0 ? 0.14 : starLand(x2, z);
  return { x: x2, z, y, id, yaw: Math.atan2(a.x - x2, z - a.z), name: a.name };
});

// src/isleLots.ts
var lights = lantern;
var plaza = { x: 147.5, z: 1586 };
var court = { x: 446, z: 1573, w: 51, d: 22 };
var resorts = [
  { x: 446, z: 1504, h: 15, span: 141, depth: 33, curve: 54, s: 1, name: 113 },
  { x: 184, z: 1347, h: 8, span: 81, depth: 34, curve: 24, s: 1, name: 114 },
  { x: 393, z: 1389, h: 6, span: 78, depth: 21, curve: 18, s: -1, name: 114 }
];
var resortAxis = (id, u) => at(
  resorts[id].x + u * resorts[id].span,
  resorts[id].z + resorts[id].s * resorts[id].curve * u * u
);
var shopfronts = [];
for (const side of [-1, 1]) for (const end of [-1, 1]) for (let j = 0; j < 6; j++) {
  const k = j + (end + 1) * 3 + (side + 1) * 6, seed = k * 2161 + 71;
  shopfronts.push({ x: 147.5 + end * (31 + 13.42 * j), z: 1585 + side * 101, yaw: side === 1 ? Math.PI : 0, store: (k * 5 + 2) % 12, style: (j * 3 + 2 * side + 1 + 7) % 7, seed, floors: j === 0 || j === 5 ? 3 : 2 });
}
for (const s2 of [-1, 1]) for (let j = 0; j < 9; j++) {
  const k = 24 + j + (s2 + 1) * 5;
  shopfronts.push({ x: 147.5 + 100 * s2, z: 1585 + 13.42 * (j - 4), yaw: s2 * Math.PI / 2, store: k * 7 % 12, seed: k * 757 + 3, style: (j + 2 + s2 * 2) % 7, floors: j % 4 ? 2 : 3 });
}
var stands = [];
for (const x2 of [92, 203]) for (const z of [1530, 1567, 1604, 1641]) stands.push(at(x2, z));
var palmsAtPool = Array.from({ length: 20 }, (_, j) => {
  const a = TAU * (j + 0.5) / 20;
  return at(court.x + 79 * cos(a) - (j === 12 ? 9.985 : 0), court.z + 35 * sin(a) + (j === 12 ? 3.1 : 0));
});
var lots = [];
var add = (x2, z, w4, d, h2, floor2) => lots.push({ x: x2, z, w: w4, d, h: h2, floor: floor2 });
for (const q of shopfronts) {
  const side = abs(sin(q.yaw)) > 0.55;
  const put = (x2, z, w4, d, h2, under) => {
    const p = offset(q, q.yaw, -z, x2);
    add(p.x, p.z, side ? d : w4, side ? w4 : d, h2, under);
  };
  put(0, 0, 13.41, 14.28, 4.29);
  put(0, 0, 13.41, 21.92, 1.3 + q.floors * 3.83, 4.21);
  for (const s2 of [-1, 1]) for (const t of [-1, 1]) put(6.43 * s2, 10.49 * t, 0.603, 0.719, 4.61);
}
for (const p of stands) add(p.x, p.z, 4.74, 8.8, 5.15);
function circularLot(p, r2, h2, n2 = 12) {
  for (let i = 0; i < n2; i++) {
    const a = (i + 0.5) * Math.PI / (2 * n2);
    add(p.x, p.z, 2 * r2 * cos(a), 2 * r2 * sin(a), h2);
  }
}
circularLot(plaza, 9.906, 1.219);
circularLot(plaza, 2.281, 10.33, 4);
for (const p of stands) for (const s2 of [-1, 1]) for (const d of [11, 17, 23]) {
  add(p.x + Math.sign(plaza.x - p.x) * d, p.z + s2 * 6.1, 1.19, 1.19, 1.178);
}
for (const [i, b] of resorts.entries()) {
  const n2 = i ? 15 : 25;
  for (let j = 0; j < n2; j++) {
    const k = (j + 0.5) * 2 / n2 - 1, q = resortAxis(i, k), h2 = 7.59 + 3.74 * Math.round((1 - 0.469 * k * k) * b.h);
    add(q.x, q.z, b.span * 2 / n2 + 0.13, b.depth + 3.53, h2, abs(k) < 0.147 ? 6.2 : void 0);
  }
}
circularLot(lantern, 6.716, 28.97, 7);
circularLot(lantern, 4.16, 55.31, 9);
add(lantern.x, lantern.z, 19.36, 19.36, lantern.y, 40.381);
for (let i = -11; i <= 11; i++) {
  const t = i / 11.5;
  add(reef.x + reef.w * t, reef.z, reef.w / 11.5 + 0.09, reef.d * 2 * Math.sqrt(1 - t * t), reef.y, reef.y - 3.18);
}
add(poolCabana.x, poolCabana.z, poolCabana.w, poolCabana.d, reef.y + 4.53, reef.y);
add(469, 1522.92, 9.94, 4.749, 6.521);
for (const s2 of [-1, 1]) {
  add(court.x + s2 * 28, court.z, 23.41, 3.016, 1.91);
  for (const z of [1471, 1537, 1614, 1631, 1647, 1661, 1679, 1695]) {
    add(court.x + s2 * 10.56, z, 0.193, 0.193, z === 1647 || z === 1537 ? 1.789 : 5.511);
  }
}
var shacks = [
  [-129, 1771, 32, 23, 8, 117],
  [74, 1765, 26, 17, 6, 116],
  [221, 1762, 28, 15, 8, 123],
  [697, 1769, 31, 24, 9, 122],
  [83, 1389, 26, 21, 7, 121],
  [-61, 1391, 23, 18, 7, 120],
  [-331, 1761, 23, 17, 7, 119],
  [341, 1769, 31, 18, 9, 117],
  [487, 1767, 28, 16, 7, 118],
  [583, 1764, 22, 18, 7, 122],
  [-502, 1512, 16, 17, 7, 118]
];
for (const [x2, z, w4, d, h2] of shacks) add(x2, z, w4, d, h2);
var islets = [
  [-166, 1536, 25, 32, 12],
  [-44, 1536, 25, 32, 13],
  [-165, 1633, 26, 34, 12],
  [-46, 1633, 26, 34, 14],
  [-113, 1486, 25, 35, 16],
  [-84, 1486, 24, 35, 13],
  [-112, 1685, 35, 31, 14],
  [-74, 1685, 33, 31, 16],
  [-245, 1494, 18, 27, 9],
  [-245, 1537, 18, 27, 8],
  [-245, 1580, 18, 27, 9],
  [-245, 1623, 18, 27, 8],
  [-245, 1666, 18, 27, 9],
  [-180, 1367, 29, 27, 9],
  [-140, 1367, 32, 27, 10],
  [-104, 1367, 22, 27, 9],
  [653, 1490, 32, 27, 11],
  [653, 1534, 32, 28, 9],
  [653, 1649, 32, 28, 9],
  [653, 1692, 32, 27, 11],
  [715, 1490, 29, 27, 13],
  [755, 1507, 29, 27, 12],
  [717, 1680, 29, 27, 13],
  [757, 1663, 29, 27, 12],
  [515, 1371, 35, 31, 12],
  [544, 1371, 20, 30, 13],
  [677, 1358, 35, 31, 11],
  [725, 1367, 41, 25, 10]
];
function housePad(x2, z, w4, d) {
  let high2 = 0.14;
  for (let u = -1; u <= 1; u += 0.333333) for (let v = -1; v <= 1; v += 0.333333) {
    high2 = max(high2, starLand(x2 + w4 * u * 0.5, z + d * v * 0.5));
  }
  return high2 + 0.316;
}
var riser = 0.191;
var tread = 0.287;
var porch = 1.233;
var steps = [];
for (const [id, [x2, z, w4, d, h2]] of islets.entries()) {
  const y = housePad(x2, z, w4, d);
  add(x2, z, w4, d, h2 + y);
  for (const side of [-1, 1]) {
    const edge = z + side * d * 0.5;
    let n2 = 1;
    for (; n2 < 64; n2++) {
      if (y - riser * n2 <= starLand(x2, edge + side * (porch + n2 * tread))) break;
    }
    const length2 = porch + n2 * tread;
    const foot = starLand(x2, edge + side * length2);
    steps.push({ x: x2, z: edge, y, side, n: n2, id, foot, length: length2 });
    if (n2 > 3) for (const k of [-1, 1]) {
      for (let j = 0; j < Math.ceil(length2 / 1.44); j++) {
        const start = j * 1.44, span = min(1.44, length2 - start);
        const high2 = y - (y - foot) * clamp((start - porch) / (n2 * tread));
        add(x2 + 1.647 * k, edge + side * (start + span * 0.5), 0.146, span, high2 + 1.082);
      }
    }
  }
}
function porchHeight(p, base) {
  if (p.z < 1320 || p.z > 1721) return base;
  for (const a of steps) {
    if (abs(p.x - a.x) > 1.72) continue;
    const t = (p.z - a.z) * a.side;
    if (t >= 0 && t < a.length) return max(base, a.y - (a.y - a.foot) * clamp((t - porch) / (a.n * tread)));
  }
  return base;
}
var baths2 = [
  { x: 390, z: 1634, w: 58, d: 37 },
  { x: 510, z: 1634, w: 58, d: 37 },
  { x: -97, z: 1586, w: 43, d: 28 }
];
for (const a of baths2) {
  const h2 = starLand(a.x, a.z);
  add(a.x, a.z, a.w, a.d, h2 + 1.182);
}
var beachHuts = [-305, -185, 17, 231, 369, 557, 721];
for (const x2 of beachHuts) add(x2, south(x2) - 54, 4.21, 5.33, 5.836);
var keepAway = [...terraceLifts, ...visits, ...mailboxes, ...islandDocks.map((d) => d.land)];
var capClear = (p) => dist2(p, capePad) < 21 ** 2 || dist2(p, lights) < 15 ** 2;
var forbidden = (a, x2, z, gap) => abs(x2 - a.x) < a.w * 0.5 + gap && abs(z - a.z) < a.d * 0.5 + gap;
function empty(x2, z, gap = 1) {
  return onStar(x2, z) && !capClear({ x: x2, z }) && !lots.some((b) => forbidden(b, x2, z, gap)) && !keepAway.some((p) => abs(p.x - x2) < gap + 4.1 && abs(p.z - z) < gap + 4.1) && !(abs(x2 - stationX) < 23 && (abs(z - 1331) < 18 || abs(z - 1766) < 13)) && abs(x2 - 194) > (z > 1800 ? 12 : 0);
}
var parasols = [];
var random = new RNG(69965);
for (let j = 0; j < 2; j++) for (let u = -398; u < 799; u += random.range(13, 19)) {
  const x2 = u + random.range(-1.7, 1.7), s2 = south(x2);
  const z = s2 - (j ? random.range(56, 67) : random.range(26, 34));
  if (s2 < 1848 || !empty(x2, z, 5) || random.chance(0.32) || abs(s2 - south(x2 + 3)) > 3.1) continue;
  const yaw = Math.PI + random.range(-0.644, 0.644), id = parasols.length;
  const style = (Math.floor((x2 + 510) / 129) + j + (id % 3 === 0 ? 2 : 0)) % 7;
  parasols.push({ x: x2, z, y: starLand(x2, z), yaw, style, size: random.range(0.864, 1.175), id });
}
var gardens2 = [];
var trees = /* @__PURE__ */ new Map();
var cell = (x2, z) => Math.floor(x2 / 10) * 2048 + Math.floor(z / 10);
function plant(x2, z, type = "coconut", size2 = 1, spacing = 3) {
  if (!empty(x2, z, type === "forest" ? 2.4 : 1.37) || abs(x2 - stationX) < 11.5 && z < 1785) return;
  if (abs(x2 - 446) < 12.36 && z >= 1417.5 && z < 1756) return;
  if (abs(x2 - 610) < 14 && z < 1440 || abs(x2 - 22) < 12 && z < 1360) return;
  if (z > 1778 && parasols.some((q) => dist2(q, { x: x2, z }) < 34)) return;
  if (z > 1745 && z < 1756 && x2 < east2 && x2 > west2) return;
  if (x2 > west2 && x2 < east2 && z > 1422 && z < 1748 && (abs(z - 1440) < 18 || abs(z - 1730) < 18 || lanes2.some((n2) => abs(x2 - n2) < 18))) return;
  if (x2 < west2 || x2 > east2) {
    const d = hypot(x2 - clamp(x2, west2, east2), z - centre);
    if (abs(d - radius) < (type === "stone" ? 24 : 19)) return;
  }
  if (z > 1802 && abs(z - (south(x2) - 16)) < 4.9) return;
  const p = { x: x2, z, y: starLand(x2, z), angle: random.range(0, TAU), size: size2, type, seed: random.int(5e4) };
  const k = cell(x2, z);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const where2 = trees.get(k + i * 2048 + j);
    if (where2?.some((b) => dist2(b, p) < spacing * spacing)) return;
  }
  if (!trees.has(k)) trees.set(k, []);
  trees.get(k).push(p);
  gardens2.push(p);
}
for (const p of palmsAtPool) plant(p.x, p.z, "coconut", 1.34);
for (const s2 of [-1, 1]) for (const z of [1471, 1616, 1629, 1641, 1658, 1674, 1694]) {
  const x2 = 446 + s2 * 18.447;
  plant(x2, z, "coconut", random.range(1.09, 1.31));
}
for (const z of [1418, 1462, 1708, 1756.5]) for (let x2 = -410; x2 < 691; x2 += 15.85) {
  if (z > 1726 && abs(x2 + 389) < 36 || abs(x2 - 447) < 13 && z === 1708 || abs(x2 - 147) < 16 && z === 1462) continue;
  plant(x2, z, random.chance(0.24) ? "fan" : "coconut", random.range(0.847, 1.341));
}
for (const d of lanes2) for (const s2 of [-1, 1]) for (let z = 1467; z < 1714; z += 16.5) {
  if (abs(z - 1586) < 14) continue;
  plant(d + 20.8 * s2, z, random.chance(0.134) ? "forest" : "coconut", random.range(0.926, 1.245));
}
for (let k = 0; k < 37; k++) {
  const a = (k + 0.5) * Math.PI / 37;
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const r2 = radius + side * 22.4;
    plant((end < 0 ? west2 : east2) + r2 * end * sin(a), centre - r2 * cos(a), random.chance(0.27) ? "forest" : "coconut", random.range(0.89, 1.4));
  }
}
for (let j = 0; j < 2; j++) for (let x2 = -539; x2 < 850; x2 += random.range(5, 12)) {
  const z = beachLine(x2) + random.range(2, 39) + j * 3.72;
  if (abs(x2 - 125) < 8 || abs(x2 - 465) < 13 || abs(x2 + 393) < 6 || x2 < -400 && z > south(x2) - 26) continue;
  plant(x2, z, random.chance(0.16) ? "fan" : "coconut", random.range(0.614, 1.236), 6.5);
}
for (const x2 of [-413, -340, -287, -39, 14, 72, 207, 263, 382, 421, 491, 626, 717, 760]) {
  const z = lerpShore(x2);
  for (let k = 0; k < 5; k++) plant(x2 + random.range(-8, 8), z + random.range(-7, 7), "coconut", random.range(0.74, 1.26), 3.5);
}
function lerpShore(x2) {
  return beachLine(x2) * 0.41 + south(x2) * 0.59;
}
for (let i = 0; i < 1238; i++) {
  const x2 = random.range(-642, 932), z = north(x2) + random.range(4, 123);
  if (z > 1420 || x2 > -282 && abs(x2 - 25) < 95 || abs(z - 1331) < 36 && abs(x2 + 397) < 59) continue;
  if (z > north(x2) + 22 && x2 > -302 && random.chance(0.59)) continue;
  plant(x2, z, random.chance(0.76) ? "forest" : "coconut", random.range(0.68, 1.72), 9.93);
}
for (const [x2, z, w4, d] of [[-393, 1585, 334, 244], [-217, 1338, 161, 133], [747, 1585, 173, 181], [-99, 1585, 161, 117], [880, 1594, 164, 232], [-604, 1571, 88, 295], [-428, 1764, 142, 72], [660, 1358, 110, 117]]) {
  for (let j = 0; j < 155; j++) {
    const u = x2 + random.range(-w4 / 2, w4 / 2), v = z + random.range(-d / 2, d / 2);
    if (u > 846 && u < 900 && abs(v - 1532) < 17 || abs(u - 713) < 8 && abs(v - 1585) < 86) continue;
    plant(u, v, random.chance(0.672) ? "forest" : random.chance(0.27) ? "fan" : "coconut", random.range(0.639, 1.534), 9.41);
  }
}
for (let x2 = -636; x2 < 944; x2 += random.range(4, 11)) {
  const z = north(x2) + random.range(0.94, 6.7);
  if (abs(x2 - 610) > 28 && abs(x2 - 22) > 83) plant(x2, z, "stone", random.range(0.7, 2.2), 3.6);
}
for (const x02 of [-505, -433, -343, 13, 372, 785, 850]) for (let i = 0; i < 21; i++) {
  const x2 = x02 + random.range(-24, 24);
  plant(x2, south(x2) - random.range(2, 36), "stone", random.range(0.91, 2.635), 4.1);
}
for (let i = 0; i < 436; i++) {
  const x2 = random.range(-536, -244), z = random.range(1244, 1420);
  if (abs(z - 1331) < 33 && abs(x2 + 397) < 48 || abs(x2 + 397) < 13 || z < north(x2) + 7) continue;
  plant(x2, z, random.chance(0.81) ? "forest" : "stone", random.range(0.831, 1.427), 8.21);
}
var courtTrees = [];
for (const s2 of [-1, 1]) {
  for (const t of [-1, 1]) {
    for (const i of [0, 1, 2, 3]) {
      courtTrees.push(at(147.5 + s2 * (29.4 + i * 16.7), 1585 + t * 77.85));
      courtTrees.push(at(147.5 + s2 * (18.2 + i * 23.166), 1585 + t * 120.56));
    }
    courtTrees.push(at(147.5 + s2 * 26.361, 1585 + t * 51));
  }
  for (const i of [-3, -2, -1, 0, 1, 2, 3]) courtTrees.push(at(147.5 + s2 * 71.03, 1585 + 19.67 * i));
}
for (const p of courtTrees) {
  plant(p.x, p.z, "coconut", random.range(0.787, 1.337), 4.8);
  circularLot(p, 2.327, 0.82, 4);
}
for (let j = gardens2.length - 1; j >= 0; j--) {
  const p = gardens2[j];
  const crown = p.size * (p.type === "stone" ? 2 : p.type === "forest" ? 8 : 6);
  if (clubSpace(p, crown * 0.67) || inAirPath(p, crown, p.y + p.size * (p.type === "forest" ? 14 : p.type === "stone" ? 2 : 11)) || !lookoutClear(p, crown) || !promenadeClear(p, p.type === "stone" ? p.size * 1.82 : 0.8)) gardens2.splice(j, 1);
}
for (let j = parasols.length - 1; j >= 0; j--) {
  const p = parasols[j];
  if (clubSpace(p, 3.15) || inAirPath(p, 3.19, p.y + 3.12)) parasols.splice(j, 1);
}
for (const [i, [x2, z]] of clubPalms.entries()) {
  gardens2.push({ x: x2, z, y: starLand(x2, z), type: "coconut", seed: 6891 + 1027 * i, angle: i * 1.683 + 0.764, size: 0.833 + 0.097 * (i % 5) });
}
function resortVolumes(f) {
  parkObstacles(f);
  pierVolumes(f);
  for (const a of lots) f(a.x, a.z, a.w, a.d, a.h, a.floor);
  for (const p of gardens2) {
    const tree = p.type !== "stone", r2 = tree ? (p.type === "forest" ? 0.838 : 0.452) * p.size : p.size * 2.735;
    f(p.x, p.z, r2, r2, p.y + p.size * (tree ? 7.31 : 1.7));
  }
  for (const p of parasols) f(p.x, p.z, 0.188, 0.188, p.y + 3.126);
}

// src/roadstead.ts
var fleet = [
  { x: 1210, z: 1709, yaw: 0.681, k: 1.414, hull: 1661012, trim: 14069107, sail: 16772308, band: 11677985 },
  { x: 1169, z: 1766, yaw: 0.427, k: 0.876, hull: 2696241, trim: 13942689, sail: 16755794, band: 12141105 },
  { x: 1292, z: 1661, yaw: 0.863, k: 1.133, hull: 7420710, trim: 15445345, sail: 15045972, band: 9520177 }
];
function anchored(add3) {
  for (const a of fleet) {
    for (let i = -4; i <= 4; i++) {
      const p = offset(a, a.yaw, i * 4.154 * a.k);
      const w4 = a.k * (abs(i) > 3 ? 5.531 : 7.47);
      add3(p.x, p.z, w4, w4, a.k * 6.844);
    }
    for (const z of [7.11, -7.167]) {
      const p = offset(a, a.yaw, z * a.k);
      add3(p.x, p.z, a.k * 4.147, a.k * 5.834, a.k * 35.771, 3.466);
      const s2 = offset(a, a.yaw, (z - 4.47) * a.k, -1.524 * a.k);
      add3(s2.x, s2.z, a.k * 8.543, a.k * 9.136, a.k * 27.624, 6.217);
    }
  }
}

// src/food.ts
var stalls = [
  {
    x: -499,
    z: -10,
    yaw: -Math.PI / 2,
    name: "牛车水美食街",
    sign: 120,
    dish: "鲜虾叻沙",
    english: "PRAWN LAKSA",
    district: "牛车水",
    price: 7,
    steps: ["烫粉", "浇汤", "铺虾", "撒叶"],
    orders: ["少汤", "加虾", "双份粉", "特辣"],
    greeting: "晚市到了！汤要趁热，粉别烫过头。",
    accent: 15092266,
    tile: 6
  },
  {
    x: 306.75,
    z: -616,
    yaw: 0,
    name: "Roti House",
    sign: 102,
    dish: "印度煎饼",
    english: "ROTI PRATA",
    district: "小印度",
    price: 4,
    steps: ["抛饼", "刷油", "翻面", "咖喱"],
    orders: ["原味", "双层", "脆边", "浓咖喱"],
    greeting: "接住面团，手腕一翻。隔壁金铺订了二十份。",
    accent: 12797082,
    tile: 6
  },
  {
    x: -612.5,
    z: -801,
    yaw: 0,
    name: "宝莲茶室",
    sign: 64,
    dish: "咖椰吐司与咖啡",
    english: "KAYA TOAST & KOPI",
    district: "大巴窑",
    price: 5,
    steps: ["烤面包", "抹咖椰", "拉咖啡", "加炼奶"],
    orders: ["少甜", "双份咖椰", "厚片", "浓咖啡"],
    greeting: "组屋里的第一盏灯，永远是咖啡档的。",
    accent: 3516044,
    tile: 0
  },
  {
    x: -612.5,
    z: 485,
    yaw: 0,
    name: "阿林鸡饭",
    sign: 89,
    dish: "海南鸡饭",
    english: "CHICKEN RICE",
    district: "莱佛士坊",
    price: 6,
    steps: ["盛饭", "斩鸡", "切瓜", "辣酱"],
    orders: ["小份", "加鸡", "加饭", "多辣"],
    greeting: "开夜班车的人都是熟客。辣椒酱可不能少。",
    accent: 4356779,
    tile: 1
  },
  {
    x: 961,
    z: -129,
    yaw: Math.PI,
    name: "花园市集",
    sign: 127,
    dish: "椰糖煎蕊",
    english: "PANDAN CENDOL",
    district: "滨海花园",
    price: 4,
    steps: ["刨冰", "淋椰浆", "加煎蕊", "椰糖"],
    orders: ["少糖", "双份煎蕊", "多冰", "浓椰浆"],
    greeting: "刨冰化得快，赶在最后一班观光车前出杯。",
    accent: 2334104,
    tile: 2
  },
  {
    x: 923,
    z: 295,
    yaw: 0,
    name: "海风夜市",
    sign: 123,
    dish: "炭烤沙爹",
    english: "CHARCOAL SATAY",
    district: "东海岸",
    price: 9,
    steps: ["串肉", "烤炙", "刷蜜", "蘸酱"],
    orders: ["原味", "蜜汁", "双份", "多酱"],
    greeting: "把扇子给你，今天的海风刚好适合生炭。",
    accent: 15304241,
    tile: 6
  }
];
var counter = (a) => offset(a, a.yaw, -5.1);
var stallNear = (p, r2 = 8.4) => stalls.findIndex((q) => dist2(q, p) < r2 * r2);

// src/airfield.ts
var hall = at(712, -550);
var hallPiers = Array.from({ length: 28 }, (_, i) => {
  const a = (i + 0.5) * TAU / 28;
  return { ...offset(hall, a, 60), yaw: a };
});
var hallShops = Array.from({ length: 22 }, (_, i) => {
  const yaw = (i - 10.5) * TAU / 28 - Math.PI * 0.5;
  return { ...offset(hall, yaw, 52.6), yaw };
}).filter((p) => Math.abs(p.x - hall.x) > 7.1 && Math.abs(p.z - hall.z) > 7);
var flowerBeds = Array.from({ length: 12 }, (_, i) => {
  const a = (i + 0.5) * TAU / 12;
  return { ...offset(hall, a, i % 2 ? 22 : 31), yaw: a };
});
var entrances = [at(790, -586), at(790, -514)];
var jetStand = at(655, -699);
function airportVolumes(put) {
  for (let i = -8; i <= 8; i++) put(hall.x + i * 0.989, hall.z, 1, 2 * Math.sqrt(8.34 ** 2 - (i * 0.989) ** 2), 1.21);
  put(hall.x, hall.z, 8, 8, 27);
  put(hall.x, hall.z, 119, 119, 34, 22);
  for (const p of hallPiers) put(p.x, p.z, 1.02, 1.02, 11.7);
  for (const p of flowerBeds) put(p.x, p.z, 5.8, 5.8, 2.34);
  for (const p of hallShops) {
    for (let j = -1; j <= 1; j++) {
      const q = offset(p, p.yaw, 0, j * 3.95);
      put(q.x, q.z, 6.1, 6.1, 9.65);
    }
  }
  for (const p of entrances) {
    put(p.x, p.z, 28, 44, 13);
    for (const z of [-14, 0, 14]) put(p.x + 17.8, p.z + z, 0.56, 0.56, 6.6);
  }
  put(jetStand.x, jetStand.z, 4.4, 31, 9.5);
  put(jetStand.x, jetStand.z, 29, 5.4, 3);
  put(874, -539, 19, 19, 66);
  put(914, -585, 23, 48, 9);
  put(872, -778, 45, 24, 11);
}

// src/streets.ts
var crosswalks = [-573, -224];
function orchardFront(p, side) {
  return p.x < 0 && abs(p.z + 465) < 65 && side === (p.z < -465 ? 2 : 0);
}

// src/wardrobe.ts
function look(name, en, price, top, hair, colors, notes) {
  return { name, en, price, top, hair, swatch: [...colors.slice(0, 6), 2432295, 14852469, 10895679, colors[6]], notes };
}
var collection = [
  look("赤道日落", "Equator Sunset", 0, 0, 1, [1079167, 16772556, 16741931, 1385781, 2634052, 15787471, 4612725], "林岚的第一件飞行夹克。袖口还留着电台旧队服的条纹。"),
  look("夜班信使", "Night Courier", 0, 0, 3, [2630461, 5785989, 6815709, 1974323, 2433077, 14537952, 5651046], "夜跑专用的反光织带，搭配高马尾和轻便鞋。"),
  look("加东假日", "Katong Holiday", 460, 2, 6, [15230282, 15787465, 8836018, 9126955, 13346423, 16183264, 16766331], "棉麻印花衫、卡其长裤和编织遮阳帽，适合海边散步。"),
  look("霓虹球场", "Voltage", 680, 4, 5, [5589160, 2301254, 15071066, 1580088, 3419752, 12706115, 9072618], "亮色球衣与运动腕带。球场里的灯一亮，就该你上场了。"),
  look("雨季", "Monsoon", 920, 3, 4, [16753696, 1585741, 10024429, 1520714, 1584958, 15655883, 16742216], "姜黄色防风衣，雨幕里的青色滚边像一束穿过巷子的灯。"),
  look("珊顿道", "Shenton After Six", 1250, 7, 7, [2303285, 16774365, 13793626, 1053470, 2106161, 2630700, 5325653], "双排扣西装，铜色金属配件。六点以后不用再系领带。"),
  look("南洋玉兰", "White Magnolia", 1680, 6, 2, [607050, 1861991, 16764018, 2503744, 15983034, 1654080, 15095376], "玉兰纹短褂、立领和手工盘扣，灵感来自牛车水老店的窗花。"),
  look("最后一班", "Last Express", 2130, 0, 8, [10690873, 3545905, 16762741, 2366514, 2367015, 16115931, 6832219], "枣红刺绣、金色旭日和复古耳机。为夜间快车的乘客准备。")
];

// src/atelier.ts
var shop = { x: -257.48, z: -436.87 };
var runway = { x: shop.x, z: shop.z + 1.871, y: 0.183, yaw: 0 };
var outside = { x: shop.x, z: shop.z - 13.064, y: 0.156, yaw: Math.PI };
var mirrorZ = shop.z + 6.681;
var mirrorX = shop.x + 1.32;
var nearBoutique = (p) => abs(p.x - shop.x) < 7.77 && abs(p.z - shop.z) < 7.42;
function shopVolumes(add3) {
  const { x: x2, z } = shop;
  add3(x2, z, 16.91, 15.715, 7.316, 5.52);
  add3(x2, z + 7.519, 16.78, 0.411, 5.57);
  add3(x2 + 1.32, z + 7.13, 5.11, 0.97, 3.86);
  add3(x2 + 4.763, z + 3.989, 3.53, 1.323, 1.4);
  for (const k of [-1, 1]) {
    add3(x2 + 8.108 * k, z, 0.453, 15.232, 5.87);
    add3(x2 + 5.007 * k, z - 7.211, 6.511, 0.412, 5.566);
    add3(x2 + 5.555 * k, z - 5.932, 5.18, 2.589, 0.522);
    add3(x2 + 7.526 * k, z, 1.359, 7.797, 2.743);
    add3(x2 + 4.638 * k, z - 0.771, 1.596, 3.96, 1.676);
  }
  add3(x2 - 5.682, z + 5.918, 4.35, 2.608, 3.73);
}

// src/guild.ts
var guild = at(-435, -10);
var gateCorners = [-65, 45];
var stallPitch = 11.36;
var bays = [-24, -16, -8, 8, 16, 24];
var galleryLine = [-28, -21, -14, -7, 7, 14, 21, 28];
function guildSolids() {
  const result = [];
  const put = (...box2) => result.push(box2);
  put(0, -44, 63, 39, 14, 7.35);
  put(0, -44, 53, 32, 22, 13);
  put(0, -44, 42, 26, 29.4, 21.7);
  put(0, -44, 32, 21, 38, 28.9);
  put(0, -60.14, 51.2, 0.73, 8.8);
  put(0, -53.2, 14.5, 5.47, 3.6);
  for (const k of [-1, 1]) {
    put(k * 25.33, -44, 0.83, 32.59, 9.5);
    put(k * 42.86, -33.57, 0.83, 60.91, 5.6);
    put(k * 42.86, 26.26, 0.83, 46.64, 5.6);
    put(k * 42.86, 0, 1.89, 7.22, 6.8, 5.29);
    put(k * 25.09, 49, 35.58, 0.83, 5.62);
    put(k * 25.09, -64, 35.58, 0.83, 5.62);
    put(k * 35.45, 0, 9.23, 63.65, 8.64, 5.49);
    for (const z of galleryLine) for (const a of [32.3, 38.55]) put(k * a, z, 0.614, 0.614, 5.83);
    for (const i of [-1, 1]) {
      put(8.87 * k, 49 + 2.8 * i, 0.99, 0.99, 8.7);
      put(3.84 * k, 49 + 2.8 * i, 0.92, 0.92, 8.7);
      put(k * 35.5, i * 41.53, 9.78, 9.76, 15.28);
    }
    for (const x2 of bays) put(x2, -44 + k * 13.4, 1.02, 1.02, 7.92);
    for (const z of [-18, 18]) put(k * 19.36, z, 1.47, 1.47, 4.61);
  }
  put(0, 49, 24.7, 10.3, 13.1, 6.64);
  return result;
}
function guildVolumes(put) {
  for (const [x2, z, w4, d, h2, c] of guildSolids()) put(x2 + guild.x, z + guild.z, w4, d, h2, c);
  for (const z of gateCorners) {
    for (const k of [-1, 1]) put(-520 + k * 11.542, z, 1.42, 1.42, 9.45);
    put(-520, z, 25.64, 3.44, 11.45, 6.64);
  }
}

// src/quay.ts
var sentinel = { x: -143.67, z: 4.71, y: 0.153, yaw: 1.126 };
var nozzle = { ...offset(sentinel, sentinel.yaw, 3.688), y: 8.659 };
var westEnd2 = -72;
var eastEnd2 = 73;
var showSpot = { x: -131.56, y: 0.184, z: 48.5, yaw: 1.503 };
var anchor = at(-47, 42);
var sightline = heading(showSpot, anchor);
var marquee = at(-159.73, 51.4);
var citrus = at(-151.62, -44.54);
var tea = at(-151.62, -57.2);
var kiosks = [citrus, tea, at(-153.52, 132.51), at(-153.52, 146.71), at(-153.52, 160.91)];
var trees2 = [-68, -35, -19, 3, 25, 40, 64, 114, 140, 168, 188, 207].map((z, i) => at(i > 6 ? -161.9 : -161.69, z));
var cafes = Array.from({ length: 6 }, (_, i) => at(-151.83, 177 + i * 6.35));
var seats2 = [-60, -46, -31, -10, 15, 33, 57, 122, 154, 176, 202].map((z) => at(-162.48, z));
function quayEdge(z) {
  if (z <= westEnd2 || z >= eastEnd2) return -148;
  const crest = (cz, w4, size2) => w4 * Math.sqrt(max(0, 1 - ((z - cz) / size2) ** 2));
  const ledge = 6.16 * smooth(-72, -46, z) * (1 - smooth(62, 73, z));
  return -148 + max(ledge, crest(5, 19.61, 25.31), crest(47, 24.28, 22.09));
}
function quayVolumes(add3) {
  for (let i = -5; i <= 5; i++) {
    const x2 = i * 1.105;
    add3(sentinel.x + x2, sentinel.z, 1.146, Math.sqrt(6.33 ** 2 - x2 * x2) * 2, i >= -3 && i <= 4 ? 11.904 : 2);
  }
  add3(marquee.x, marquee.z, 0.98, 3.65, 3.119);
  for (const a of kiosks) add3(a.x, a.z, 3.2, 6.98, 3.763);
  for (const a of trees2) add3(a.x, a.z, 1.33, 1.33, 8.3);
  for (const a of seats2) add3(a.x, a.z, 0.82, 2.6, 0.877);
  for (const a of cafes) add3(a.x, a.z, 2.886, 2.834, 2.798);
}

// src/residents.ts
var serviceBox = at(-662.62, -770.34);
var dragon = at(-645.5, -731.15);
var dragonHead = at(dragon.x - 6.72, dragon.z);
var underTrees = [
  at(dragon.x - 4.1, dragon.z + 9.165),
  at(dragon.x + 6.33, dragon.z + 9.165),
  at(dragon.x + 8.05, dragon.z - 13.067),
  at(dragon.x - 8.35, dragon.z - 14.03)
];
var linkSpan = 61.54;
var linkColumns = Array.from({ length: 8 }, (_, i) => 7.79 * (i - 3.5));
function neighbourTables(b) {
  const seed = 1210397 + b.unit * 917;
  return [
    { x: b.x - 12.85, z: b.z + (b.unit % 2 === 0 ? 2.85 : -3.134), seed, yaw: 0 },
    { x: b.x + b.w * 0.372, z: b.z - 3.14, seed: seed + 227, yaw: Math.PI * 0.5 }
  ];
}
function commonCourt(b) {
  if (b.park || b.zone !== "estate") return;
  const dragonPark = b.x === -612.5;
  const link2 = b.x + b.w * 0.28 - 4.78;
  const garden = b.x + b.w * 0.28 + 13.2;
  const west4 = b.x - b.w * 0.28 - 13.13;
  return { link: link2, garden, west: west4, dragonPark };
}
function neighbourhoodVolumes(blocks2, buildings, add3) {
  add3(serviceBox.x, serviceBox.z, 1.115, 0.779, 2.232);
  for (const b of buildings) {
    if (b.style !== "hdb" || b.z > -635) continue;
    for (const t of neighbourTables(b)) {
      add3(t.x, t.z, 1.09, 1.09, 0.982);
      for (let i = 0; i < 4; i++) {
        const q = offset(t, t.yaw + Math.PI * 0.5 * i, 0.978);
        add3(q.x, q.z, 0.396, 0.407, 0.598);
      }
    }
    const west4 = b.x - 21.25;
    add3(west4, b.z, 4.18, 0.907, 2.286);
    for (const side of [-1, 1]) {
      add3(b.x + 3.57, b.z + side * 9.03, 3.34, 0.166, 2.726);
      for (const s2 of [-1, 1]) add3(b.x + s2 * b.w * 0.337, b.z + side * 13.692, 6.12, 1.52, 0.925);
    }
  }
  for (const b of blocks2) {
    const c = commonCourt(b);
    if (!c) continue;
    const { link: link2, garden, west: west4, dragonPark } = c;
    add3(link2, b.z, 4.764, linkSpan, 3.73, 3.117);
    for (const i of linkColumns) {
      for (const dx of [-1.78, 1.78]) add3(link2 + dx, b.z + i, 0.19, 0.19, 3.4);
    }
    for (const x2 of [garden, west4]) {
      const zs = dragonPark && x2 === west4 ? [16.8] : [-15.7, 15.7];
      for (const dz of zs) {
        add3(x2, b.z + dz, 9.12, 8.12, 0.618);
        add3(x2, b.z + dz, 0.77, 0.757, 6.855);
      }
    }
    for (const s2 of [-1, 1]) add3(b.x - 18.81, b.z + s2 * 14.271, 4.174, 1.148, 1.932);
  }
  add3(dragon.x + 10.03, dragon.z + 2.078, 1.404, 0.123, 1.797);
  add3(dragonHead.x, dragonHead.z, 3.392, 2.346, 4.875);
  add3(dragonHead.x - 0.26, dragonHead.z - 3.464, 1.873, 4.847, 1.96);
  add3(dragonHead.x - 0.26, dragonHead.z - 6.671, 1.723, 1.721, 0.887);
  add3(dragon.x + 0.833, dragon.z, 11.74, 1.738, 4.353);
  add3(dragon.x + 8.021, dragon.z, 3.761, 1.56, 2.694);
  add3(dragon.x - 4.771, dragon.z - 1.981, 0.343, 0.343, 2.603);
  for (const q of underTrees) {
    add3(q.x, q.z, 0.684, 0.689, 5.4);
    add3(q.x, q.z, 5.511, 2.287, 0.64);
  }
}

// src/streetLife.ts
var kitchens = [];
var dining = [];
for (const [i, s2] of stalls.entries()) {
  const q = counter(s2), yaw = s2.yaw;
  kitchens.push({ ...q, yaw, id: i, seed: 35421 + i * 673 });
  if (!i) {
    for (const k of [-3, -2, -1, 1, 2, 3]) {
      const dz = k * stallPitch;
      kitchens.push({ ...q, z: q.z + dz, yaw, id: (k + 6) % 6, seed: 34241 + 433 * k });
      dining.push({ x: s2.x - 1.9, z: s2.z + dz, yaw: 0, seed: 72161 + k * 331, cover: true });
      dining.push({ x: s2.x - 1.9, z: s2.z + dz + 3.96 * Math.sign(k), yaw: 0, seed: 77513 + k * 331, cover: false });
    }
  } else if (i !== 1) for (const j of [-1, 1]) {
    dining.push({ ...offset(q, yaw, 5.3, j * 3.17), yaw, seed: 12933 + i * 1037 + j * 132, cover: true });
  }
}
for (const [i, a] of cafes.entries()) dining.push({ ...a, yaw: 0, seed: 1051 + i * 157, cover: true, quay: true });
var pi = Math.PI;
var waterfront = seats2.map((p, i) => ({ ...p, yaw: pi * 0.5, seed: 14517 + i * 137, cover: false }));

// src/line.ts
var r = 23.8;
var half = Math.PI / 2;
var x0 = -907.44;
var x1 = 1027.44;
var z0 = -472.44;
var z1 = -102.56;
var w2 = x1 - x0 - 2 * r;
var h = z1 - z0 - 2 * r;
var bend = r * half;
var east3 = w2 + bend;
var south2 = east3 + h + bend;
var west3 = south2 + w2 + bend;
var lapLength = west3 + h + bend;
var leg = (s2, length2, x2, z, yaw, curve = false) => ({ s: s2, length: length2, x: x2, z, y: 0, yaw, curve });
var pieces = [
  leg(0, w2, x0 + r, z0, half),
  leg(w2, bend, x1 - r, z0, half, true),
  leg(east3, h, x1, z0 + r, Math.PI),
  leg(east3 + h, bend, x1, z1 - r, Math.PI, true),
  leg(south2, w2, x1 - r, z1, -half),
  leg(south2 + w2, bend, x0 + r, z1, -half, true),
  leg(west3, h, x0, z1 - r, 0),
  leg(west3 + h, bend, x0, z0 + r, 0, true)
];
function linePose(s2) {
  const d = mod(s2, lapLength), p = pieces.find((a) => a.s + a.length > d) || pieces[0];
  const u = d - p.s;
  if (!p.curve) return { ...offset(p, p.yaw, u), yaw: p.yaw, y: 0 };
  const yaw = p.yaw + u / r;
  return { ...offset(p, p.yaw, r * sin(u / r), r * (1 - cos(u / r))), yaw, y: 0 };
}
var toProgress = (p, i) => {
  const a = pieces[i], dx = p.x - a.x, dz = p.z - a.z;
  return a.s + clamp(sin(a.yaw) * dx - cos(a.yaw) * dz, 0, a.length);
};
function stop(leg2, x2, z, name, label, plate) {
  const s2 = toProgress(at(x2, z), leg2), q = linePose(s2);
  const platform = offset(q, q.yaw, 0, -5.653), wait = offset(q, q.yaw, 4.16, -4.312);
  return { ...q, s: s2, name, label, plate, platform, wait };
}
var stops = [
  stop(0, -838, 0, "乌节西", "ORCHARD WEST", 0),
  stop(0, -609, 0, "史各士路口", "SCOTTS RD", 12),
  stop(0, -279, 0, "乌节商廊", "ORCHARD GALLERIA", 0),
  stop(0, 92, 0, "小印度", "LITTLE INDIA", 1),
  stop(0, 506, 0, "惹兰勿刹", "JALAN BESAR", 22),
  stop(0, 741, 0, "樟宜穹顶", "CHANGI DOME", 8),
  stop(2, 0, -191, "花园市集", "BAY GARDENS", 17),
  stop(4, 699, 0, "擎天树", "SUPERTREE WALK", 17),
  stop(4, 326, 0, "海湾舫", "BAYFRONT", 4),
  stop(4, -84, 0, "滨海艺术区", "ESPLANADE", 4),
  stop(4, -435, 0, "牛车水", "CHINATOWN", 13),
  stop(4, -807, 0, "克拉码头", "CLARKE QUAY", 13)
];
function atPlatform(p, margin = 0) {
  return stops.some((a) => {
    if (dist2(p, a.platform) > (10 + margin) ** 2) return false;
    const x2 = p.x - a.platform.x, z = p.z - a.platform.z;
    return abs(x2 * sin(a.yaw) - z * cos(a.yaw)) < 7.55 + margin && abs(x2 * cos(a.yaw) + z * sin(a.yaw)) < 2.17 + margin;
  });
}
function platformVolumes(put) {
  for (const stop2 of stops) {
    const { platform: q, yaw } = stop2, side = abs(cos(yaw)) < 0.5;
    const piece = (f, l, w4, d, height2, clearance) => {
      const p = offset(q, yaw, f, -l);
      put(p.x, p.z, side ? w4 : d, side ? d : w4, height2, clearance);
    };
    piece(0, 0, 12.51, 3.63, 3.79, 3.06);
    piece(0, 1.24, 11.62, 0.13, 3.3);
    piece(-4.61, 0.31, 0.32, 2.19, 3.24);
    piece(-0.31, 0.558, 4.88, 0.59, 1.12);
    piece(5.42, -0.733, 0.214, 0.216, 3.19);
  }
}
var linePoints = Array.from({ length: Math.ceil(lapLength / 5) + 1 }, (_, i) => linePose(min(lapLength, i * 5)));

// src/decks.ts
var roofY = 181.21;
var walkY = 19.21;
var roof = { x: 356, z: -192, w: 185, d: 39.7 };
var supertrees = [at(655, -161), at(724, -224), at(768, -165), at(692, -185), at(753, -247), at(865, -183), at(956, -225)];
var crowns = [38, 46, 36, 55, 40, 49, 39];
var order = [0, 3, 1, 4, 2, 5, 6];
var bridges2 = order.slice(1).map((to, i) => {
  const a = supertrees[order[i]], b = supertrees[to], yaw = heading(a, b);
  const n2 = Math.ceil(dist(a, b) / 3.36);
  return Array.from({ length: n2 + 1 }, (_, j) => offset(mix(a, b, j / n2), yaw, 0, [4.4, -2.6, -2.7, -7.9, 8.4, 10.3][i] * sin(j / n2 * Math.PI)));
});
var footways = [
  ...bridges2.map((path, i) => ({ path, y: walkY, n: i < 3 ? 3 : i === 3 ? 5 : 7 })),
  { path: [at(228, -194.7), at(349, -194.7), at(378, -189.1), at(395, -177)], y: roofY, n: 12 },
  { path: [at(226, -165.6), at(303, -163.4), at(366, -163.7)], y: roofY, n: 8 },
  { path: [at(363, -209), at(385, -207), at(412, -201), at(427, -199)], y: roofY, n: 7 }
].map((a, i) => ({ ...a, span: polyLength(a.path) - (i < bridges2.length ? 14.27 : 3), start: i < bridges2.length ? 7.135 : 1.5 }));
var ribs = bridges2.flatMap((path) => path.slice(1).map((b, i) => ({ a: path[i], b })));
var lifts = [
  { x: 342, z: -143.1, top: { x: 342, z: -195.8, yaw: Math.PI, y: roofY }, deck: "roof", name: "云舟 · 天际泳池", id: 0 },
  ...[0, 4, 6].map((k, i) => {
    const { x: x2, z } = supertrees[k];
    return { x: x2 - 8.7, z, top: { x: x2 - 6.96, z: z + 0.32, yaw: [2.86, 2.58, 2.95][i], y: walkY }, deck: "garden", name: ["树冠步道 · 西门", "树冠步道 · 兰花台", "树冠步道 · 东门"][i], id: i + 1 };
  }),
  ...terraceLifts
];
var palms = [217, 238, 260, 282, 303, 324, 360, 379, 426, 453, 484, 507].map((x2, i) => at(x2, i % 2 ? -212 : -205));
var seats3 = Array.from({ length: 10 }, (_, i) => at(239 + 12.45 * i, -188.32));
var club = at(451, -192);
var boxes2 = [...seats3.map((p) => ({ ...p, w: 5.2, d: 3.35 })), { x: 342, z: -204, w: 12, d: 5 }];
function deckVolumes(add3) {
  add3(342, -151.8, 12, 5, 5.62);
  for (let i = 0; i < 32; i++) {
    const x2 = (i + 0.5) / 16 - 1;
    add3(roof.x + x2 * roof.w, roof.z, roof.w / 16, roof.d * 2 * Math.sqrt(1 - x2 * x2), roofY, 169);
  }
  add3(342, -204, 12, 5, roofY + 5.62, roofY - 0.1);
  add3(club.x, club.z, 31, 31, roofY + 6, roofY - 0.1);
  for (const q of supertrees) add3(q.x, q.z, 15, 15, walkY + 0.06, walkY - 1.06);
  for (const { a, b } of ribs) {
    const p = mix(a, b, 0.5);
    add3(p.x, p.z, abs(b.x - a.x) + 3.5, abs(b.z - a.z) + 3.5, walkY + 0.06, walkY - 0.69);
  }
}

// src/crown.ts
function profileOf(h2, seed) {
  const kind = seed % 7;
  const high2 = h2 > 136;
  const shell = h2 * [0.233, 0.28, 0.138, 0.067, 0.16, 0.206, 0.088][kind];
  const mast = high2 && kind === 0 ? 29 : high2 && kind === 6 ? 13 : 0;
  return { kind, high: high2, shell, mast, top: h2 + shell + mast };
}

// src/lotus.ts
var lotus = at(43, -48);
var collectionWall = Array.from({ length: 16 }, (_, i) => {
  const angle2 = (i + 1) / 17 * TAU;
  return { ...offset(lotus, angle2, 14.438), yaw: angle2 };
});
function galleryLand(x2, z) {
  return (x2 - lotus.x) ** 2 + (z - lotus.z) ** 2 < 26.42 ** 2 || abs(x2 - lotus.x) < 6.76 && z >= -83 && z < -65;
}
function galleryVolumes(add3) {
  for (let i = -14; i <= 14; i++) add3(43 + i, -48, 1.12, Math.sqrt(14.822 ** 2 - i * i) * 2, 19);
  for (let i = -8; i <= 8; i++) add3(43 + i * 3.3, -48, 3.39, 2 * Math.sqrt(27.42 ** 2 - (i * 3.3) ** 2), 29, 10.7);
}
var craneRows = [352, 544, 737];
var berth2 = { x: -987, z: craneRows[1] + 13.175 * 3 };
function dockVolumes(add3) {
  add3(berth2.x, berth2.z - 4, 31.529, 188, 18.742);
  add3(berth2.x, berth2.z - 80, 30.952, 21.084, 23.351);
  for (const z of craneRows) {
    for (const sign of [-1, 1]) for (const s2 of [-1, 1]) add3(-931 + sign * 15, z + s2 * 12, 3.56, 4.4, 41.5);
    add3(-956, z, 119, 12, 54, 41);
    add3(-922, z, 6.8, 9, 79, 52);
  }
}

// src/flowerLane.ts
var arches = [
  { x: 400, z: -608, yaw: 0, style: 1, label: 82 },
  { x: 400, z: -491, yaw: 0, style: 0, label: 80 },
  { x: 400, z: -426, yaw: 0, style: 1, label: 81 },
  { x: 400, z: -318, yaw: 0, style: 0, label: 83 },
  { x: 27, z: -465, yaw: Math.PI / 2, style: 0, label: 80 },
  { x: 575, z: -465, yaw: Math.PI / 2, style: 1, label: 82 }
];
var standDepth = 12.13;
function bazaar(p) {
  return abs(p.x - 400) < 36 && p.z > -607 && p.z < -316 || abs(p.z + 465) < 36 && p.x > 19 && p.x < 585;
}
function displayStand(b) {
  if (!bazaar(b) || b.style !== "shophouse") return null;
  const yaw = b.side * Math.PI / 2, side = b.side % 2 === 1;
  const face = offset(b, yaw, standDepth, -3.81);
  if (stallNear(face, 9) >= 0 || atPlatform(face, 5)) return null;
  return { ...face, w: side ? 1.15 : 3.75, d: side ? 3.75 : 1.15 };
}
function festiveVolumes(buildings, put) {
  for (const a of arches) {
    const cross = a.yaw !== 0;
    for (const s2 of [-1, 1]) {
      const f = offset(a, a.yaw, 0, s2 * 12.67);
      put(f.x, f.z, 1.45, 1.45, 11.2);
    }
    put(a.x, a.z, cross ? 1.03 : 25.4, cross ? 25.4 : 1.03, 11.1, 6.38);
    put(a.x, a.z, cross ? 1 : 6.7, cross ? 6.7 : 1, 15.73, 10.26);
  }
  for (const b of buildings) {
    const q = displayStand(b);
    if (q) put(q.x, q.z, q.w, q.d, 1.69);
  }
}

// src/rail.ts
var halfGauge = 2.26;
var dwell = 7.7;
var depots = [-915, 991];
var plans = [
  ["牛车水", "Chinatown", -520, 0],
  ["滨海湾", "Marina Bay", 200, 0],
  ["樟宜", "Changi", 825, 0],
  ["丹戎巴葛", "Tanjong Pagar", -520, 1],
  ["花柏山", "Mount Faber", -832, 1],
  ["东海岸", "East Coast", 825, 1],
  ["克拉码头", "Clarke Quay", -175, 0],
  ["海湾花园", "Bay Gardens", 610, 0],
  ["珊顿道", "Shenton Way", -175, 1],
  ["马林百列", "Marine Parade", 400, 1]
];
var railOrder = [[0, 6, 1, 7, 2], [4, 3, 8, 9, 5]];
var stations = plans.map(([name, english, cx, line], id) => {
  const code = (line ? "C" : "E") + "0" + (1 + railOrder[line].indexOf(id));
  const cz = line ? 670 : -290;
  return { name, english, code, cx, cz, line, id, x: cx + 19.38, z: cz + 12.854 };
});
var exits = stations.flatMap((p) => [-1, 1].map((side) => ({ side, x: p.cx + 24.13, z: p.cz + side * 13.137, id: p.id })));
function railFixtures(add3) {
  for (const p of exits) add3(p.x, p.z, 4.31, 3.23, 20.87);
  for (const { cx, cz } of stations) {
    add3(cx, cz, 72.4, 20.89, 22.411, 11.48);
    for (const s2 of [-1, 1]) add3(cx + 24.22, cz + s2 * 11.616, 10, 4.82, 20.231, 13.321);
  }
  for (const z of [-290, 670]) add3(48, z, 2014, 8.95, 18.86, 13.47);
}
function plan(id) {
  const line = id >> 1, dir = id % 2 === 0 ? 1 : -1;
  const order2 = railOrder[line].slice();
  if (dir < 0) order2.reverse();
  const xs = order2.map((i) => stations[i].cx);
  if (dir === 1) {
    xs.unshift(depots[0]);
    xs.push(depots[1]);
  } else {
    xs.unshift(depots[1]);
    xs.push(depots[0]);
  }
  let start = 0;
  const legs = xs.slice(1).map((b, i) => {
    const a = xs[i], d = abs(a - b), accel = 3.1, peak2 = min(25.55, Math.sqrt(d * accel));
    const ramp = peak2 / accel, arrive = start + d / peak2 + ramp;
    const leg2 = { a, b, start, arrive, accel, peak: peak2, ramp };
    start = arrive + dwell;
    return leg2;
  });
  const z = (line ? 670 : -290) - dir * halfGauge;
  return { id, dir, line, phase: [3, 11, 17, 6][id], order: order2, legs, end: legs.at(-1).arrive, z };
}
var services = [0, 1, 2, 3].map(plan);

// src/serviceLots.ts
var serviceLots = [
  { x: 30, road: 465, side: 1, name: "滨海湾" },
  { x: -612.5, road: -110, side: 1, name: "牛车水" },
  { x: 871, road: -465, side: -1, name: "樟宜" },
  { x: -312, road: 855, side: 1, name: "南岸" }
].map((a, i) => ({ ...a, id: i, z: a.road + a.side * 16.04, yaw: a.side === 1 ? 0 : Math.PI }));
var garages = serviceLots.map((a) => at(a.x, a.road + a.side * 8.52));
function serviceVolumes(add3) {
  for (const a of serviceLots) {
    const world = (x2, z, w4, d, h2, clearance) => add3(a.x + x2, a.z + z * a.side, w4, d, h2, clearance);
    for (const s2 of [-1, 1]) {
      world(s2 * 5.48, 5.55, 0.75, 11.21, 5.09);
      world(s2 * 5.17, 0.11, 1.31, 0.48, 4.33);
      world(s2 * 4.82, 6.07, 0.82, 6.64, 2.96);
      world(s2 * 3.65, 5.432, 0.62, 0.59, 4.193);
    }
    world(0, 10.24, 11.55, 1.66, 4.61);
    world(0, 5.22, 11.87, 11.96, 6.73, 4.26);
  }
}

// src/gelam.ts
var axis = 717.5;
var masjid = at(axis, -415.25);
var lanes3 = [axis - 45.5, axis, axis + 45.5];
function generate() {
  const lots3 = [];
  const r2 = new RNG(23145);
  for (let side = -1; side <= 1; side += 2) {
    let row2 = function(id, u, end, from, to, n2, base, order2) {
      const yaw = (u < end ? -1 : 1) * side * Math.PI / 2;
      const stride = (to - from) / n2;
      for (let i = 0; i < n2; i++) {
        const seed = r2.int(999999), h2 = base + seed % 3 * 0.36;
        const face = at(axis + side * u, from + (i + 0.5) * stride);
        const index = lots3.filter((p) => p.row === id + j).length;
        lots3.push({ ...face, w: stride - 0.047, d: Math.abs(end - u) - 0.033, yaw, seed, h: h2, row: id + j, index, id: lots3.length, goods: order2[index % order2.length] });
      }
    };
    var row = row2;
    const j = side === 1 ? 1 : 0;
    for (const [z02, z12, n2] of [[-376, -349, 3], [-341, -309, 4]]) {
      row2(0, 10.65, 25.25, z02, z12, n2, j ? 9.87 : 10.02, j ? [4, 1, 3, 4, 0, 1, 2] : [0, 2, 4, 5, 1, 3, 4]);
      row2(2, 40.78, 25.25, z02, z12, n2, 8.85, j ? [0, 3, 1, 2, 0, 1, 2] : [5, 3, 4, 5, 0, 4, 3]);
      row2(4, 50.22, 69.39, z02, z12, n2, 9.56, j ? [1, 2, 0, 4, 3, 1, 0] : [4, 5, 1, 0, 5, 3, 4]);
      row2(6, 88.31, 69.39, z02, z12, n2, 12.65, j ? [0, 5, 0, 2, 3, 4, 1] : [1, 4, 5, 2, 4, 0, 3]);
    }
    row2(8, 50.22, 69.39, -445, -392, 6, 10.1, j ? [4, 0, 3, 1, 2, 4] : [1, 3, 0, 4, 5, 1]);
    row2(10, 88.31, 69.39, -445, -392, 6, 11.96, j ? [2, 4, 0, 1, 5, 0] : [0, 1, 3, 0, 4, 2]);
  }
  return lots3;
}
var lots2 = generate();
var inset = 3.18;
var shopLevel = 4.18;
function shopNav(b, d, dx = 0) {
  return offset(b, b.yaw, -d, dx);
}
var palmSites = [-1, 1].flatMap((s2) => [
  at(axis + 8.22 * s2, -382.68),
  at(axis + 16.81 * s2, -385.05),
  at(axis + 28.77 * s2, -385.84),
  at(axis + 36.92 * s2, -393.22),
  at(axis + 36.92 * s2, -409.38),
  at(axis + 36.92 * s2, -429.45),
  ...[-316.77, -333.29, -353.24, -368.77].map((z) => at(axis + 6.57 * s2, z))
]);
var gelamArt = [
  { x: axis - 33.01, z: -308.95, yaw: Math.PI, piece: 0 },
  { x: axis + 33.01, z: -341.055, yaw: 0, piece: 1 },
  { x: axis - 59.8, z: -348.95, yaw: Math.PI, piece: 2 },
  { x: axis + 59.8, z: -391.92, yaw: Math.PI, piece: 3 }
];
var gelamTables = [
  at(axis - 6.824, -362.8),
  at(axis + 6.824, -360.51),
  at(axis - 6.824, -325.74),
  at(axis + 6.824, -323.18),
  at(axis - 23.82, -380.25),
  at(axis + 23.82, -380.25),
  at(lanes3[0] - 2.819, -368.86),
  at(lanes3[0] + 2.82, -350.96),
  at(lanes3[0] - 2.79, -315.41),
  at(lanes3[2] + 2.82, -359.11),
  at(lanes3[2] - 2.813, -331.42)
];
function gelamVolumes(put) {
  for (const b of lots2) {
    const back = shopNav(b, (b.d + inset) * 0.5);
    put(back.x, back.z, b.d - inset, b.w, b.h + 0.32);
    const center2 = shopNav(b, inset * 0.5);
    put(center2.x, center2.z, inset + 0.2, b.w, b.h + 0.32, shopLevel);
    for (const s2 of [-1, 1]) {
      const strip = shopNav(b, inset * 0.5, (b.w / 2 - 0.69) * s2);
      put(strip.x, strip.z, inset, 1.38, shopLevel);
    }
    const counter2 = shopNav(b, inset - 0.4, -0.21);
    put(counter2.x, counter2.z, 0.821, b.w - 2.54, 1.1);
    if (b.row < 2) {
      const a = offset(b, b.yaw, 1.62, b.w / 2);
      put(a.x, a.z, 0.43, 0.43, 4.7);
    }
  }
  for (const p of palmSites) put(p.x, p.z, 1.24, 1.24, 6.7);
  for (const p of gelamTables) put(p.x, p.z, 1.821, 1.821, 1.35);
  put(axis, masjid.z, 52.42, 43, 19.9);
  put(axis, masjid.z, 28.86, 28.86, 43, 18.6);
  put(axis, masjid.z, 4.81, 4.81, 50, 42);
  put(axis, -393.72, 14.2, 8.19, 22.9);
  for (const dx of [-1, 1]) {
    put(axis + dx * 17, -393.37, 10.15, 5.35, 14.76);
    for (const dz of [-1, 1]) put(axis + dx * 24.86, masjid.z + dz * 20, 6.47, 6.47, 37.26);
  }
}

// src/training.ts
var bay = (x2, z, yaw = 0) => ({ x: x2, z, yaw });
var turn2 = Math.PI / 2;
var lessons = [
  { title: "晨班第一辆", task: "直行入库", car: 0, reverse: false, end: bay(323.21, 519.686), parts: [[23.72, 0]], width: 4.26, length: 7.872, par: 11 },
  { title: "后视镜", task: "直线倒车", car: 5, reverse: true, end: bay(355.302, 616.113), parts: [[21.32, 0]], width: 4.077, length: 7.56, par: 12 },
  { title: "斜角来客", task: "左转 45°", car: 2, reverse: false, end: bay(298.182, 519.118, -turn2 * 0.5), parts: [[9.87, 0], [5.856, -turn2 * 0.5], [6.77, 0]], width: 3.873, length: 7.082, par: 14 },
  { title: "最后的车位", task: "倒车右转", car: 4, reverse: true, end: bay(325.271, 615.381), parts: [[5.71, 0], [9.995, -turn2], [7.41, 0]], width: 3.912, length: 7.44, par: 15 },
  { title: "回头路", task: "掉头入库", car: 3, reverse: false, end: bay(345.74, 544.876, Math.PI), parts: [[7.575, 0], [19.351, -Math.PI], [7.71, 0]], width: 4.032, length: 7.573, par: 19 },
  { title: "双折线", task: "倒车侧方停", car: 0, reverse: true, end: bay(303.259, 608.167), parts: [[4.931, 0], [5.321, -1.14], [5.321, 1.14], [0.121, 0]], width: 3.833, length: 7.115, par: 16 },
  { title: "倒库交货", task: "倒车左转", car: 7, reverse: true, end: bay(300.772, 568.021, turn2), parts: [[6.567, 0], [11.391, turn2], [8.042, 0]], width: 4.041, length: 7.604, par: 18 },
  { title: "双层收班", task: "长轴距入位", car: 8, reverse: false, end: bay(351.467, 569.32, turn2), parts: [[6.3, 0], [19.635, turn2], [13.421, 0]], width: 4.877, length: 16.457, par: 24 }
];
function plan2(lesson) {
  const points = [];
  const sign = lesson.reverse ? -1 : 1;
  const total = lesson.parts.reduce((q, a) => q + a[0], 0);
  let p = { ...lesson.end, curvature: 0, s: total };
  points.push(p);
  for (let i = lesson.parts.length - 1; i >= 0; i--) {
    const [length2, rotation] = lesson.parts[i], n2 = Math.ceil(length2 / 0.122);
    const da = rotation / n2, ds = length2 / n2;
    for (let j = 0; j < n2; j++) {
      const yaw = p.yaw - da;
      p = { ...offset(p, yaw + da * 0.5, -sign * ds), yaw: wrap(yaw), s: max(0, p.s - ds), curvature: sign * rotation / length2 };
      points.push(p);
    }
  }
  return points.reverse();
}
var lines2 = lessons.map(plan2);
var boundaries = lessons.flatMap((a, i) => {
  if (i === 7 || i === 6) return [];
  const p = a.end;
  const models = [4, 5, 2, 1, 7, 0];
  const d = i === 5 ? 8.648 : 4.552;
  return [-1, 1].map((q) => ({
    ...offset(p, p.yaw, i === 5 ? d * q : 0, i === 5 ? 0 : d * q),
    yaw: p.yaw,
    model: models[(2 * i + (q + 1) / 2) % models.length],
    lesson: i
  }));
});

// src/spiral.ts
var bayPark = at(300, 567.5);
var center = at(256, bayPark.z);
var inner2 = 14.21;
var outer = 29.83;
var left = 282.45;
var right = 370.86;
var north2 = 506.5;
var south3 = 628.5;
var apron2 = 0.188;
var storey = 6.8;
var levels2 = 4;
var slab = 0.47;
var centreX = (left + right) * 0.5;
var halfGap = Math.sqrt(outer ** 2 - (left - center.x) ** 2);
var decks = [0, 1, 2, 3];
var floorY = (level) => apron2 + level * storey;
var levelOf = (y) => clamp(Math.round((y - apron2) / storey), 0, levels2 - 1);
var openSide = (p) => p.x > left && p.x < right && p.z > north2 && p.z < south3;
var angle = (p) => mod(atan2(center.z - p.z, p.x - center.x), TAU);
var inGrounds = (p) => abs(p.x - 300) < 79.956 && abs(p.z - bayPark.z) < 80.195;
var onHelix = (p) => p.x < left && abs(p.x - center.x) < outer && abs(p.z - center.z) < outer && dist2(p, center) < outer * outer && dist2(p, center) > inner2 ** 2;
var localPose = (x2, z, yaw, level = 0) => ({ x: x2, y: floorY(level), z, yaw });
var entrance = localPose(385.5, bayPark.z, -Math.PI / 2);
var entranceFoot = localPose(378.914, 558.832, -1.52);
var booth = at(368.88, 554.069);
var porters = at(348.23, 608.32);
var lift = at(295.17, 611.31);
var joinAngle = 0.552;
var ease = 0.227;
function arcHeight(a) {
  const q = mod(a, TAU), s2 = q > Math.PI ? TAU - q : q;
  const k = max(0, s2 - joinAngle), blend = k < ease ? k * k / (2 * ease) : k - 0.5 * ease;
  const t = blend / (TAU - joinAngle * 2 - ease);
  return q > Math.PI ? 1 - t : t;
}
function rise(p, prior) {
  const t = arcHeight(angle(p)), n2 = Math.round((prior - apron2) / storey - t);
  return floorY(clamp(n2 + t, 0, 3));
}
function levelSurface(p, y = 0) {
  if (!inGrounds(p)) return;
  if (openSide(p)) return floorY(levelOf(y));
  if (onHelix(p)) return rise(p, y);
  return apron2;
}
var fittings = [];
var box = (kind, x2, z, w4, d, h2, y = apron2) => fittings.push({ kind, x: x2, z, w: w4, d, h: h2, y });
var market = [
  { x: 297.76, z: 512.668, name: "老港沙爹", color: 11282206 },
  { x: 309.13, z: 512.668, name: "南岸冰室", color: 2715753 },
  { x: 320.51, z: 512.668, name: "潮州鱼丸", color: 13392167 },
  { x: 331.92, z: 512.668, name: "美玲果汁", color: 2512776 }
];
var marketRows = [521.773, 528.325];
var clubs = [295.41, 313.42, 332.37, 350.47];
var pillarsX = [288.052, 309.842, 340.723, 363.731];
var pillarsZ = [510.912, 536.427, 553.776, 581.224, 598.57, 624.087];
var curb = 0.328;
var wallHeight = 1.28;
var gapX = 325.7;
var northX = 352.212;
var gapWidth = 10.9;
var entranceWidth = 11.768;
var entryX = (side) => side < 0 ? northX : gapX;
var border = (value, a, b, x2, y) => {
  const u = (a + b) * 0.5, d = b - a;
  if (d > 0) box("rail", x2 ? value : u, x2 ? u : value, x2 ? curb : d, x2 ? d : curb, wallHeight, y);
};
for (const n2 of decks) {
  const y = floorY(n2);
  if (n2 === 0) {
    for (const z of [north2, south3]) {
      const x2 = entryX(z - bayPark.z);
      border(z, left, x2 - gapWidth, false, y);
      border(z, x2 + gapWidth, right, false, y);
    }
    border(right, north2, bayPark.z - entranceWidth, true, y);
    border(right, bayPark.z + entranceWidth, south3, true, y);
  } else {
    for (const z of [north2, south3]) border(z, left, right, false, y);
    border(right, north2, south3, true, y);
  }
  border(left, north2, bayPark.z - halfGap, true, y);
  border(left, bayPark.z + halfGap, south3, true, y);
}
for (const n2 of [0, 3]) {
  const z = bayPark.z + (n2 === 0 ? 1 : -1) * 12.497;
  border(z, center.x + 6.52, left + 0.056, false, floorY(n2));
}
var shaft = floorY(3) + 4.17;
box("lift", lift.x, lift.z, 7.67, 8.029, shaft - apron2);
for (const x2 of pillarsX) for (const z of pillarsZ) {
  box("column", x2, z, 1.01, 1.024, floorY(3) - apron2);
}
box("office", booth.x, booth.z, 5.672, 6.481, 3.329);
for (const { x: x2, z } of market) {
  box("stall", x2, z, 9.08, 6.034, 3.35);
  for (const z2 of marketRows) for (const s2 of [-1, 1]) box("planter", x2 + s2 * 2.73, z2, 2.534, 2.332, 1.127);
}
box("room", 348.23, 615.781, 17.96, 8.42, 3.712);
for (const z of [532.17, 604.59]) box("planter", 379.273, z, 3.879, 35.439, 1.19);
for (const x2 of [244.861, 258.76, 272.54]) {
  for (const z of [512.69, 622.31]) box("planter", x2, z, 10.842, 8.937, 1.11);
}
var salonModels = [0, 9, 2, 1, 4, 3, 5, 7];
var showroom = salonModels.map((model, i) => ({
  ...localPose(clubs[i % 4], i < 4 ? 543.859 : 591.183, (i < 4 ? Math.PI : 0) + (i % 2 ? 0.233 : -0.233), 1),
  model
}));
var stage = at(326.254, 514.407);
var deckCars = [0, 3, 4, 2, 1, 9].map((model, i) => ({
  ...localPose(296.288 + i % 3 * 24.242, i < 3 ? 545.147 : 589.467, (i < 3 ? Math.PI : 0) + 0.632, 3),
  model
}));
for (const p of showroom) box("block", p.x, p.z, 3.673, 5.756, 2.049, p.y);
for (const p of deckCars) box("block", p.x, p.z, 4.402, 5.421, 1.884, p.y);
box("block", stage.x, stage.z, 30.463, 10.172, 2.678, floorY(3));
for (const p of boundaries) {
  const h2 = p.model === 7 || p.model === 1 ? 2.53 : p.model === 2 ? 2.041 : 2.31;
  for (const a of [-1, 0, 1]) {
    const q = offset(p, p.yaw, (h2 - 0.957) * a);
    box("block", q.x, q.z, 1.961, 1.914, 1.598, floorY(2));
  }
}
function spiralVolumes(add3) {
  for (const a of fittings) add3(a.x, a.z, a.w, a.d, a.h + a.y, a.y < 0.5 ? void 0 : a.y);
  for (let n2 = 1; n2 < 4; n2++) add3(centreX, bayPark.z, right - left, south3 - north2, floorY(n2) - 0.045, floorY(n2) - slab);
  add3(center.x, center.z, 17.245, 17.245, 23.761);
}
function towerHit(p, r2, y) {
  if (!inGrounds(p)) return false;
  const d = dist(p, center);
  if (y < floorY(3) + 3 && d < inner2 + r2) return true;
  if (p.x < left && abs(d - outer) < r2 + 0.137 && y < 23) return true;
  if (p.x < left && d < outer && y < rise(p, y) - 1.554) return true;
  return false;
}

// src/apartment.ts
var building105 = { x: -655.34, z: -770.34, w: 58.14, d: 24 };
var high = 61.106;
var insideHeight = 3.337;
var liftX = building105.w * 0.234;
var where = (p) => at(p.x + building105.x, p.z + building105.z);
var point2 = (x2, z, yaw = 0) => ({ ...where(at(x2, z)), y: high, yaw });
var fromLobby = { ...point2(liftX, 5.973), y: 0.184 };
var fromRoof = point2(liftX, 6.505, -1.374);
var walls = [];
var across = (z, a, b, window = false) => walls.push({ x: (a + b) * 0.5, z, w: b - a, d: 0.166, window });
var down = (x2, a, b, window = false) => walls.push({ x: x2, z: (a + b) * 0.5, w: 0.166, d: b - a, window });
var horizontal = (z, ends3) => {
  for (let i = 1; i < ends3.length; i++) across(z, ends3[i - 1], ends3[i], i % 2 === 0);
};
var vertical = (x2, ends3) => {
  for (let i = 1; i < ends3.length; i++) down(x2, ends3[i - 1], ends3[i], i % 2 === 0);
};
horizontal(-5.75, [-10.74, -8.71, -6.56, -3.36, -1.26, 1.236, 3.74, 5.33]);
horizontal(9.35, [-10.74, -9.89, -5.463, -3.471]);
horizontal(9.35, [0.431, 1.54, 4.472, 5.33]);
vertical(-10.65, [-5.75, -4.955, -2.29, 9.35]);
vertical(5.25, [-5.75, -2.75, -0.43, 3.142]);
vertical(5.25, [5.541, 6.242, 8.743, 9.35]);
down(-4.783, -5.75, 1.37);
down(0.136, -5.75, -0.193);
across(1.37, -10.65, -6.87);
across(1.37, -5.22, -4.78);
var fixtures = [];
var add2 = (tag, x2, z, w4, d, h2) => fixtures.push({ x: x2, z, w: w4, d, h: h2, tag });
for (const w4 of walls) add2("wall", w4.x, w4.z, w4.w, w4.d, insideHeight);
add2("lift", liftX, 0, 7.98, 8.36, 3.02);
add2("bed", -7.591, -3.601, 2.49, 3.311, 1.18);
for (const s2 of [-1, 1]) add2("night", -7.591 + s2 * 1.787, -4.714, 0.82, 0.762, 1.072);
add2("closet", -10.105, -0.447, 0.935, 3.103, 2.462);
add2("dresser", -5.226, -2.399, 0.736, 1.861, 1.244);
add2("desk", -2.359, -4.963, 3.533, 1.234, 0.899);
add2("chair", -2.106, -3.799, 0.784, 0.766, 1.215);
add2("records", -4.337, -2.568, 0.576, 2.922, 2.247);
add2("shelf", -0.221, -1.817, 0.596, 3.094, 2.069);
add2("fridge", 4.336, -4.999, 1.29, 1.146, 2.27);
add2("sink", 2.031, -5.176, 3.36, 0.943, 1.062);
add2("bench", 4.681, -2.147, 0.89, 4.379, 1.058);
add2("island", 1.883, -0.577, 2.406, 1.255, 1.035);
for (const s2 of [-1, 1]) add2("stool", 1.883 + s2 * 0.646, 0.474, 0.478, 0.478, 0.893);
add2("tv", -10.087, 5.367, 0.851, 4.219, 0.846);
add2("vinyl", -8.588, 1.914, 2.715, 0.819, 0.916);
add2("table", -7.657, 5.441, 1.064, 2.215, 0.464);
add2("sofa", -5.259, 5.555, 1.505, 4.237, 1.071);
add2("lamp", -5.416, 8.239, 0.552, 0.516, 1.911);
add2("hifi", -9.683, 8.288, 1.139, 0.917, 1.733);
add2("kitchenTable", 2.617, 6.843, 1.833, 1.587, 0.819);
for (const s2 of [-1, 1]) add2("diner", 2.611 + s2 * 1.11, 6.826, 0.588, 0.632, 1.062);
add2("cushion", -0.741, 8.397, 1.077, 0.786, 0.277);
add2("hall", 4.806, 1.544, 0.653, 2.433, 1.015);
add2("shoeRack", 5.838, 1.667, 0.669, 2.455, 1.184);
add2("scope", -7.823, 11.197, 0.682, 0.669, 1.61);
add2("pot", -10.418, 10.235, 0.729, 0.741, 1.958);
add2("pot", 4.673, 10.254, 0.732, 0.732, 1.881);
add2("pot", 0.176, 6.481, 0.583, 0.598, 1.438);
add2("garden", -15.439, 3.751, 2.021, 6.824, 0.792);
add2("garden", -19.772, 3.751, 2.021, 6.824, 0.792);
add2("herbs", -24.013, 3.75, 2.033, 6.826, 0.777);
add2("shed", -24.966, -7.655, 5.481, 5.556, 2.78);
add2("couch", -18.745, -4.61, 3.779, 0.982, 1.054);
add2("birdbath", -13.13, -6.04, 1.26, 1.26, 1.41);
for (const x2 of [-9, -2.5, 4]) add2("solar", x2, -9.408, 5.801, 3.271, 1.397);
for (const z of [-6.16, 2.287, 8.68]) add2("tree", 26.317, z, 2.447, 2.384, 3.544);
add2("counter", 20.42, -3.167, 1.233, 3.283, 1.174);
add2("outside", 22.572, 4.485, 2.446, 2.596, 1.055);
add2("daybed", 14, 10.976, 4.919, 1.267, 0.861);
for (const x2 of [18.848, 24.172]) for (const z of [0.451, 8.356]) add2("pergola", x2, z, 0.169, 0.174, 3.43);
for (const x2 of [-26, -20, -14, 7.574, 20.75]) add2("box", x2, 11.297, 4.434, 0.789, 1.23);
for (const z of [-1.62, 8.775]) add2("box", -28.429, z, 0.785, 4.453, 1.164);
var halfW = 92;
var halfD = 39;
var n = 2 * halfW + 1;
var size = n * (halfD * 2 + 1);
var directions = [1, -1, n, -n];
var spot = (id, name, x2, z, yaw, reach = 1.694) => ({ id, name, x: x2, z, yaw, reach });
var w3 = -Math.PI * 0.5;
var e = -w3;
var s = Math.PI;
var places = [
  spot("lift", "电梯下楼", liftX, 5.434, 0, 1.883),
  spot("salon", "给家换装", 3.704, 1.74, e),
  spot("desk", "墙上的照片", -3.293, -3.291, 0.396, 1.359),
  spot("cabinet", "纪念柜", -1.511, -1.442, e, 1.441),
  spot("kitchen", "泡杯咖啡", 2.671, -1.978, s),
  spot("wardrobe", "打开衣柜", -8.431, -0.253, w3, 1.438),
  spot("bed", "睡到几点", -6.353, -0.868, -0.68, 1.411),
  spot("vinyl", "唱片机", -8.588, 3.206, 0, 1.286),
  spot("couch", "坐下来", -6.463, 4.187, 1.729, 1.32),
  spot("cat", "橘猫 · 柑仔", -1.421, 7.477, 2.624, 1.412),
  spot("scope", "阳台望远镜", -7.841, 10.271, s, 1.347),
  spot("garden", "天台菜圃", -17.612, 3.721, e, 2.297),
  spot("bench", "屋顶晚风", 14.412, 9.55, s, 1.627),
  spot("toy", "逗猫棒", -14.456, -2.487, w3, 1.945)
];
function studioVolumes(add3) {
  const { x: x2, z, w: w4, d } = building105;
  add3(x2, z, w4, d, high + 1.16, high - 0.825);
  add3(x2 - 2.7, z + 1.8, 16.972, 16.242, high + 3.845, high);
  add3(x2 + liftX, z, 8.18, 8.51, high + 2.91, high);
  add3(x2 + 21.51, z + 4.41, 6.11, 8.63, high + 3.68, high);
  add3(x2 + 26.32, z, 2.61, 18.1, high + 3.6, high);
  add3(x2 - 24.966, z - 7.655, 5.882, 5.938, high + 2.944, high);
  for (const xOff of [-9, -2.5, 4]) add3(x2 + xOff, z - 9.408, 5.81, 3.28, high + 1.397, high);
}

// src/roofs.ts
var roofRise = (l) => l.row >= 6 ? 1.16 : 1.73;
var peak = (l) => l.d * 0.51;
var roofEnd = (l, front) => front ? -0.456 : l.d + 0.071;
var ridges = Array.from({ length: 12 }, (_, row) => {
  const l = lots2.find((a) => a.row === row);
  return l.x - sin(l.yaw) * peak(l);
});
var terraces2 = lots2.map((l) => {
  const dir = -sin(l.yaw), u = l.x + dir * roofEnd(l, true), v = l.x + dir * roofEnd(l, false);
  return { l, dir, lo: min(u, v), hi: max(u, v), left: l.z - l.w / 2 - 0.024, right: l.z + l.w / 2 + 0.024 };
});
var voidLevel = -100;
function tiles(x2, z) {
  let top = voidLevel;
  for (const q of terraces2) {
    if (x2 < q.lo || x2 > q.hi || z < q.left || z > q.right) continue;
    const a = q.l, m = peak(a), u = (x2 - a.x) * q.dir, end = roofEnd(a, u < m);
    const k = 1 - (u - m) / (end - m);
    const y = a.h + (abs(u - m) < 0.162 ? roofRise(a) + 0.112 : lerp(0.06, roofRise(a), k));
    top = max(top, y);
  }
  return top;
}
var boards = [];
var deck = (a, b, y, y1, w4, launch = false) => {
  boards.push({ ...a, x1: b.x, z1: b.z, w: w4, y, y1, yaw: heading(a, b), length: Math.sqrt(dist2(a, b)), launch });
};
var x = ridges;
function spring(p, end, w4 = 3.42) {
  const y = tiles(p.x, p.z);
  if (y < 0) throw Error("Takeoff is not attached to a roof");
  deck(p, end, y + 0.084, y + 0.903, w4, true);
}
for (const i of [0, 1, 4, 5, 6, 7]) {
  spring(at(x[i], -337.5), at(x[i], -343.001));
  spring(at(x[i], -352.6), at(x[i], -346.999));
}
for (const i of [6, 7]) {
  spring(at(x[i], -394.82), at(x[i], -390.01), 4.21);
  spring(at(x[i], -373.2), at(x[i], -377.99), 4.21);
  const y = 14.388;
  deck(at(x[i], -388.22), at(x[i], -379.78), y, y, 4.12);
}
for (const axis2 of [672, 763]) for (const s2 of [-1, 1]) {
  spring(at(axis2 + s2 * 8.371, -362.51), at(axis2 + s2 * 2.581, -362.51), 3.65);
}
for (const z of [-315.32, -363.43, -436.81]) {
  for (const s2 of [-1, 1]) {
    const start = 717.5 + s2 * 62.51, end = 717.5 + s2 * 75.94;
    deck(at(start, z), at(end, z), tiles(start, z) + 0.143, tiles(end, z) + 0.38, 3.841);
  }
}
deck(at(746.95, -362.52), at(741.41, -362.52), tiles(746.95, -362.52) + 0.053, tiles(741.41, -362.52) + 0.071, 4.952);
deck(at(687.94, -362.52), at(693.18, -362.52), tiles(687.94, -362.52) + 0.079, tiles(693.18, -362.52) + 0.083, 4.952);
for (const side of [1, -1]) {
  const a = at(717.5 + side * 29.76, -314.31), b = at(717.5 + side * 23.77, -314.31);
  deck(a, b, tiles(a.x, a.z) + 0.079, tiles(b.x, b.z) + 0.083, 3.62);
}
function boardProgress(b, x2, z) {
  const dx = x2 - b.x, dz = z - b.z;
  if (abs(dx) > b.length + b.w || abs(dz) > b.length + b.w) return -1;
  const u = (b.x1 - b.x) / b.length, v = (b.z1 - b.z) / b.length;
  if (abs(dx * v - dz * u) > b.w / 2) return -1;
  const f = (dx * u + dz * v) / b.length;
  return f >= -1e-5 && f <= 1.00001 ? clamp(f) : -1;
}
function surface(x2, z) {
  let y = tiles(x2, z);
  for (const b of boards) {
    const k = boardProgress(b, x2, z);
    if (k >= 0) y = max(y, lerp(b.y, b.y1, k));
  }
  return y;
}
var fixtures2 = [];
function prop(x2, z, bar = false, w4 = 4.55, d = 1.19, h2 = 1.034) {
  const y = surface(x2, z);
  if (y < 0) throw Error("Equipment off the roof");
  fixtures2.push({ x: x2, z, y, w: w4, d, h: h2, bar });
}
prop(x[0], -326.55);
prop(x[0], -360.68, true);
prop(x[1], -325.67, true);
prop(x[4], -325.151, true);
prop(x[4], -360.45);
prop(x[6], -333.88);
prop(x[6], -358.5, true);
prop(x[8], -416.03);
prop(x[10], -423.11, true);
prop(x[10], -409.37);
prop(x[9], -413.3, true);
prop(x[9], -429.23);
prop(x[11], -421.6, true);
prop(x[11], -405.2);
prop(x[7], -330.9, true);
prop(x[5], -320.13);
prop(x[2], -328.46);
prop(x[3], -354.35);
prop(742.15, -362.52, false, 1.13, 4.614, 0.97);
prop(692.19, -362.52, true, 1.13, 4.75);
var anchor2 = (i, z) => ({ x: x[i], y: surface(x[i], z), z });
var cables = [
  { a: anchor2(0, -370.48), b: anchor2(1, -370.48), name: "布索拉街" },
  { a: anchor2(4, -370.01), b: anchor2(8, -398.04), name: "染坊后巷" },
  { a: anchor2(9, -398.04), b: anchor2(5, -370.01), name: "金线巷" },
  { a: anchor2(2, -318.1), b: anchor2(4, -316.21), name: "哈芝巷" },
  { a: anchor2(3, -318.1), b: anchor2(5, -314.21), name: "阿拉伯街" }
];
var cableY = 4.519;
function wire(a, b, t) {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) + cableY - 4 * t * (1 - t) * 1.489, z: lerp(a.z, b.z, t) };
}
var stairs = [
  { x: x[0], z: -306.775, y: 0.19, yaw: 0, landing: anchor2(0, -311.348) },
  { x: x[5], z: -306.775, y: 0.19, yaw: 0, landing: anchor2(5, -311.84) },
  { x: x[4], z: -306.775, y: 0.19, yaw: 0, landing: anchor2(4, -311.84) }
];
function roofVolumes(add3) {
  for (const q of stairs) {
    add3(q.x, q.z - 0.469, 1.054, 0.122, q.landing.y + 1.58);
    for (const s2 of [-1, 1]) add3(q.x + s2 * 1.068, q.z - 0.696, 0.189, 0.184, q.landing.y);
    add3(q.x, q.z - 1.731, 2.36, 2.368, q.landing.y, q.landing.y - 0.29);
  }
  for (const { a, b } of cables) {
    for (const q of [a, b]) add3(q.x, q.z, 3.94, 1.63, q.y + cableY + 1.27, q.y + 0.025);
    for (let i = 0; i < 9; i++) {
      const q = wire(a, b, (i + 0.5) / 9);
      add3(q.x, q.z, abs(a.x - b.x) / 9 + 0.103, abs(a.z - b.z) / 9 + 0.103, q.y + 0.237, q.y - 0.258);
    }
  }
  for (const q of fixtures2) add3(q.x, q.z, q.w, q.d, q.y + (q.bar ? 2.353 : q.h), q.y - 0.042);
  for (const q of boards) if (!q.launch && q.y === q.y1) add3(q.x, (q.z + q.z1) * 0.5, q.w, q.length, q.y + 1.33, q.y - 2.36);
}
var roofCards = [
  { ...anchor2(2, -313.21), title: "蓝染", message: "哈芝巷的第一家染坊，一把伞撑起三代人的雨天。" },
  { ...anchor2(1, -332.01), title: "制香", message: "调香师说，檀香的尾调要等到关店以后。" },
  { ...anchor2(3, -370.64), title: "候鸟", message: "我爬上来寻找一只风筝，等到了一队飞过海峡的雁。" },
  { ...anchor2(5, -331.9), title: "锦缎", message: "金线穿过布梭时，窗外的夕阳也落进织机。" },
  { ...anchor2(7, -314.76), title: "星图", message: "旧航海图上，一粒红点在季风里发亮。" },
  { ...anchor2(10, -440.19), title: "锡壶", message: "午后的第一壶奶茶，从空中划出一道弧线。" },
  { ...anchor2(9, -440.15), title: "风向", message: "北风送来飞机的声音，海风带着码头的汽笛。" },
  { ...anchor2(11, -399.24), title: "天线", message: "八张录音卡拼在一起，听见整条街在唱歌。" }
];
var roofCount = roofCards.length;
var gate2 = (i, z, line) => ({ ...anchor2(i, z), line });
var rooftopRoutes = [
  { title: "随风漫游", sub: "随时爬楼 · 收集八张街区录音卡", name: "FREE ROAM", from: stairs[0].landing, limit: 0, gold: 0, pay: 0, gates: [] },
  {
    title: "黄昏急件",
    sub: "翻过风箱，跳过后巷，沿滑索抵达街对面",
    name: "LAST LIGHT",
    from: anchor2(0, -311.43),
    limit: 85,
    gold: 16.85,
    pay: 880,
    gates: [gate2(0, -319.4), gate2(0, -333.32), gate2(0, -354.44), gate2(0, -370.48, 0), gate2(1, -356.16), gate2(1, -335.83), gate2(1, -312.03)]
  },
  {
    title: "高空换带",
    sub: "横越北巷，借检修平台完成两次连续起跳",
    name: "SPLICE",
    from: anchor2(4, -312.71),
    limit: 119,
    gold: 30.34,
    pay: 1620,
    gates: [
      gate2(4, -332.13),
      gate2(4, -354.27),
      gate2(4, -370.01, 1),
      gate2(8, -405.1),
      gate2(8, -436.81),
      gate2(10, -436.81),
      gate2(10, -414.68),
      gate2(10, -396.85),
      { x: x[6], z: -384, y: 14.388 },
      gate2(6, -370.66),
      gate2(6, -354.32),
      gate2(6, -337.12),
      gate2(6, -312.4)
    ]
  },
  {
    title: "穿城广播",
    sub: "从阿拉伯街出发，跨过三条长街，逆向滑过星空",
    name: "AIRWAVES",
    from: anchor2(11, -440.8),
    limit: 145,
    gold: 33.76,
    pay: 2050,
    gates: [
      gate2(11, -436.81),
      gate2(9, -436.81),
      gate2(9, -422.1),
      gate2(9, -398.04, 2),
      gate2(5, -362.51),
      gate2(3, -362.51),
      gate2(1, -362.51),
      gate2(1, -370.48, 0),
      gate2(0, -362.51),
      gate2(2, -362.51),
      gate2(4, -362.51),
      gate2(6, -363.43),
      gate2(6, -354.941),
      gate2(6, -336.8),
      gate2(6, -312.41)
    ]
  }
];

// src/liner.ts
var berth3 = at(-175, 947);
var decks2 = [6.34, 12.34, 18.34];
var landing2 = { x: berth3.x, z: 876, y: 0.14, yaw: Math.PI };
var shipPoint = (u, v) => at(berth3.x + u, berth3.z + v);
var position = (u, v, floor2 = 0, yaw = 0) => ({ ...shipPoint(u, v), y: decks2[floor2], yaw });
var aftBoat = position(-85.22, 14.84, 0, 2.81);
var skiff = { ...shipPoint(-86.52, 27.18), y: -1.65, yaw: -Math.PI * 0.518 };
var flightPad = position(-71.11, 0, 1, Math.PI * 0.5);
var flightDoor = position(-68.33, 2.56, 1, Math.PI * 0.25);
var skyPool = position(69.63, 0, 1);
var fittings2 = [];
function fit(style, x2, z, floor2, w4, d, h2) {
  fittings2.push({ style, x: x2, z, floor: floor2, w: w4, d, h: h2 });
}
for (const s2 of [-1, 1]) {
  for (const x2 of [81.821, 88.891]) fit("winch", x2, 6.335 * s2, 0, 3.12, 3.219, 1.547);
  for (const x2 of [-86.45, 76.47, 91.431]) fit("bitt", x2, 9.374 * s2, 0, 2.523, 1.241, 0.911);
  for (const x2 of [-77.333, 72.16]) fit("brace", x2, 12.96 * s2, 0, 1.036, 1.231, 5.84);
  for (const x2 of [-54, 54]) fit("brace", x2, 6.54 * s2, 1, 1.127, 0.651, 5.81);
  for (const x2 of [64.669, 67.748, 72.11, 75.184]) {
    fit("lazy", x2, 12.164 * s2, 1, 1.113, 3.123, 0.827);
  }
  for (const x2 of [66.139, 73.643]) fit("parasol", x2, 12.79 * s2, 1, 0.551, 0.551, 3.014);
  for (const k of [-1, 1]) {
    for (const x2 of [26.382, 41.561, 60.27]) fit("ring", x2 * k, s2 * 20.97, 0, 1.389, 0.361, 1.819);
    for (const x2 of [21.564, 54.13]) fit("plant", x2 * k, s2 * 3.537, 0, 1.269, 1.294, 1.56);
    for (const x2 of [20.833, 61.269]) fit("plant", x2 * k, s2 * 7.087, 1, 1.474, 1.496, 1.666);
    fit("plant", 15.592 * k, 7.15 * s2, 2, 1.571, 1.571, 1.7);
    fit("plant", 10.702 * k, 11.729 * s2, 1, 1.186, 1.21, 1.16);
  }
  for (const x2 of [-79.941, 76.771]) fit("sofa", x2, s2 * 5.392, 0, 4.681, 1.546, 1.089);
}
fit("spar", 100.173, 0, 0, 0.601, 0.601, 14.85);
fit("spar", -92.478, 0, 0, 0.601, 0.601, 13.71);
var gang = { start: 884, end: 925.49, w: 9.826 };
var terminal2 = [-1, 1].flatMap((s2) => [
  { u: s2 * 5.904, z: 882.19, w: 0.865, d: 1.23, h: 7.23, kind: "arch" },
  { u: s2 * 8.92, z: 875.78, w: 4.36, d: 2.85, h: 3.71, kind: "desk" },
  { u: s2 * 15.547, z: 875.78, w: 3.84, d: 3.84, h: 1, kind: "tree" },
  { u: s2 * 25.832, z: 875.78, w: 3.84, d: 3.84, h: 1, kind: "tree" },
  { u: s2 * 34.225, z: 875.78, w: 3.84, d: 3.84, h: 1, kind: "tree" },
  { u: s2 * 20.821, z: 875.78, w: 4.67, d: 1.75, h: 1.14, kind: "seat" },
  { u: s2 * 29.964, z: 875.78, w: 3.5, d: 1.75, h: 1.14, kind: "seat" },
  { u: s2 * 10.281, z: 882.469, w: 0.636, d: 0.632, h: 9.13, kind: "banner" },
  { u: s2 * 21.32, z: 882.469, w: 0.636, d: 0.632, h: 9.13, kind: "banner" },
  { u: s2 * 32.244, z: 882.469, w: 0.636, d: 0.632, h: 9.13, kind: "banner" }
]);
var gangHeight = (z) => lerp(0.14, decks2[0], clamp((z - gang.start) / (gang.end - gang.start)));
var hull = [
  [-94.6, 10.94],
  [-93.74, 14.33],
  [-91.31, 17.79],
  [-87.41, 20.13],
  [-81.02, 21.351],
  [-69, 21.6],
  [-24, 21.6],
  [20, 21.6],
  [58, 21.6],
  [70, 21.06],
  [78, 19.54],
  [83.6, 18.018],
  [89, 15.6],
  [94.85, 12.376],
  [99, 8.98],
  [102.84, 4.21],
  [105.4, 0.38]
];
function beam(u) {
  if (u < hull[0][0]) return -1;
  for (let i = 1; i < hull.length; i++) {
    const [x2, w4] = hull[i];
    if (x2 >= u) {
      const [a, r2] = hull[i - 1];
      return lerp(r2, w4, (u - a) / (x2 - a));
    }
  }
  return -1;
}
var opening = { w: 20.56, d: 8.48 };
var stairA = { from: 7.06, to: opening.w, z: 0, width: 5.44 };
var stairB = { from: 27.32, to: 40.82, z: 10.69, width: 3.64 };
var flights = [];
for (const s2 of [-1, 1]) {
  flights.push({ ...stairA, level: 0, sign: s2 });
  for (const t of [-1, 1]) flights.push({ ...stairB, z: stairB.z * t, level: 1, sign: s2 });
}
var widthB = (u) => abs(u) <= 83 ? min(18.45, beam(u) - 1.112, 18.45 - 0.261 * max(0, abs(u) - 72)) : 0;
var widthC = (u) => u >= -58.5 && u <= 64.5 ? min(14.31, 14.31 - 0.33 * max(0, u - 58, -u - 52)) : 0;
var deckWidth = (u, k) => k === 0 ? beam(u) : k === 1 ? widthB(u) : widthC(u);
var plates = [];
for (const [k, breaks] of [
  hull.map(([u]) => u),
  [-83, -72, -opening.w, opening.w, 72, 83],
  [-58.5, -52, -stairB.to, -stairB.from, stairB.from, stairB.to, 58, 64.5]
].entries()) {
  for (let i = 1; i < breaks.length; i++) {
    const a = breaks[i - 1], b = breaks[i], u = abs(a + b) * 0.5;
    let inner3 = k === 1 && u < opening.w ? opening.d : 0;
    if (k === 2 && u > stairB.from && u < stairB.to) {
      const p = stairB.z - stairB.width * 0.5;
      plates.push({ k, a, b, inner: inner3, m: p, n: p });
      inner3 = p + stairB.width;
    }
    plates.push({ k, a, b, inner: inner3, m: deckWidth(a, k), n: deckWidth(b, k) });
  }
}
var partitions = [];
var registry = [[], [], []];
function wall(floor2, x2, z, w4, d, finish, h2 = 5.66) {
  const part = { x: x2, z, w: w4, d, floor: floor2, h: h2, finish, id: partitions.length };
  partitions.push(part);
  registry[floor2].push(part);
  return part;
}
var doors = [];
function entrance2(floor2, x2, z, length2, turn4, width2, finish) {
  const d = (length2 - width2) / 2, u = (length2 + width2) / 4;
  for (const s2 of [-1, 1]) {
    if (turn4) wall(floor2, x2, z + s2 * u, 0.23, d, finish);
    else wall(floor2, x2 + s2 * u, z, d, 0.23, finish);
  }
  doors.push({ x: x2, z, turn: turn4, width: width2, floor: floor2, height: floor2 === 0 && length2 > 30 ? 4.77 : 3.72 });
}
for (const s2 of [-1, 1]) {
  entrance2(0, 0, s2 * 12.65, 49.92, false, 8.62, "window");
  for (const u of [-51.47, -33.79, 33.79, 51.47]) {
    const a = abs(u) < 40;
    entrance2(0, u, 3.81 * s2, 17.68, false, 4.16, a ? "teak" : "cabin");
    if (a) entrance2(0, u, 12.65 * s2, 17.68, false, 4.47, "window");
    else wall(0, u, 12.65 * s2, 17.68, 0.24, "cabin");
  }
  for (const u of [-60.31, -42.63, -24.95, 24.95, 42.63, 60.31]) wall(0, u, 8.23 * s2, 0.23, 8.84, "teak");
  for (const u of [-49, -32.76, 32.76, 49]) entrance2(1, u, 6.79 * s2, 16.24, false, 4.31, "window");
  entrance2(1, 0, 12.65 * s2, 49.36, false, 6.23, "window");
  entrance2(2, 0, s2 * 8.71, 27.33, false, 7.85, "window");
  entrance2(2, 53.04, s2 * 8.813, 15.38, false, 3.76, "window");
}
for (const side of [-1, 1]) {
  for (const u of [24.64, 40.88, 57.12]) entrance2(1, side * u, 0, 13.58, true, 5.13, "teak");
  entrance2(2, side * 13.665, 0, 17.42, true, 5.97, "window");
}
entrance2(2, 45.35, 0, 17.63, true, 5.32, "panel");
wall(2, 60.73, 0, 0.36, 17.63, "window");
var stacks = [-40.32, -23.73];
for (const x2 of stacks) wall(2, x2, 0, 8.04, 8.31, "lacquer", 2.24);
var pilasters = [-1, 1].flatMap((sign) => [-20.54, -5, 5, 20.54].map((x2) => ({ x: x2, z: 8.46 * sign })));
for (const p of pilasters) wall(0, p.x, p.z, 0.631, 0.631, "brass", 11.71);
var booths = [-1, 1].flatMap((s2) => [0.5, 1.5, 2.5, 3.5].map((i) => ({ x: (i - 2) * 9.18, z: 10.75 * s2 })));
for (const b of booths) wall(0, b.x, b.z, 5.87, 1.954, "velvet", 1.264);
for (const side of [-1, 1]) {
  wall(0, 64.41, 5.73 * side, 2.395, 5.451, "suede", 1.25);
  wall(0, -67.82, side * 6.19, 1.833, 6.65, "screen", 1.23);
  for (const u of [-51.45, -33.82, 33.82, 51.45]) {
    const x2 = u + (u < 0 ? -5.47 : 5.47);
    wall(0, x2, side * 8.23, 2.36, 5.88, "suede", 1.054);
  }
  for (const u of [-49, -32.76, 32.76, 49]) for (const dir of [-1, 1]) {
    wall(1, u + dir * 4.93, side * 4.81, 4.44, 2.08, "velvet", 1.12);
  }
  for (const s2 of [-1, 1]) wall(2, s2 * 8.12, side * 5.97, 6.71, 1.83, "velvet", 1.36);
  wall(2, 58.32, side * 4.81, 1.34, 4.39, "screen", 1.281);
}
function shipVolumes(add3) {
  for (const p of terminal2) add3(berth3.x + p.u, p.z, p.w, p.d, p.h);
  for (const p of fittings2) add3(berth3.x + p.x, berth3.z + p.z, p.w, p.d, p.h + decks2[p.floor], decks2[p.floor] - 0.08);
  add3(berth3.x, 882.19, 13.26, 1.51, 7.231, 5.024);
  add3(aftBoat.x, berth3.z + 22.149, 2.023, 0.27, decks2[0] + 0.14);
  add3(aftBoat.x, berth3.z + 22.621, 6.913, 3.366, -0.41);
  for (let i = 1; i < hull.length; i++) {
    const [a, m] = hull[i - 1], [b, n2] = hull[i];
    add3(berth3.x + (a + b) * 0.5, berth3.z, b - a + 4e-3, n2 + m, decks2[0] - 0.19);
  }
  for (const f of partitions) if (f.h > 0) {
    const base = decks2[f.floor];
    add3(berth3.x + f.x, berth3.z + f.z, f.w, f.d, base + f.h, base - 0.11);
  }
  for (const u of stacks) add3(berth3.x + u, berth3.z, 8.61, 8.31, decks2[2] + 13.2, decks2[2] - 0.3);
  add3(berth3.x + 52.86, berth3.z, 18.76, 23.82, decks2[2] + 6.19, decks2[2] + 5.54);
  add3(berth3.x + 49, berth3.z, 1.75, 1.92, decks2[2] + 23.4, decks2[2] + 5.96);
  add3(berth3.x, berth3.z, 27.1, 17.74, decks2[2] + 12.9, decks2[2] + 5.45);
  for (const { a, b, inner: inner3, m, n: n2, k } of plates) if (k) {
    const w4 = (m + n2) * 0.5;
    if (inner3 === 0) add3(berth3.x + (a + b) * 0.5, berth3.z, b - a, 2 * w4, decks2[k], decks2[k] - 0.29);
    else for (const s2 of [-1, 1]) add3(berth3.x + (a + b) * 0.5, berth3.z + s2 * (w4 + inner3) * 0.5, b - a, w4 - inner3, decks2[k], decks2[k] - 0.29);
  }
  for (let i = 0; i < 10; i++) {
    const f = gang.start + (i + 0.5) * (gang.end - gang.start) / 10;
    add3(berth3.x, f, gang.w, (gang.end - gang.start) / 10 + 4e-3, gangHeight(f) + 0.012);
  }
  for (const u of [-4.28, -2.583, -0.86, 0.86, 2.583, 4.28]) add3(berth3.x + u, gang.start - 2.38, 0.24, 0.24, 0.93);
}

// src/habitats.ts
function site(id, kind, name, en, place2, hint, x2, y, z, yaw, distance, floor2, eye, span, hour, call, tasks) {
  const at3 = { x: x2, y, z, yaw }, visitor = { ...offset(at3, yaw, -distance), y: floor2, yaw };
  return { id, kind, name, en, place: place2, hint, at: at3, visitor, eye, span, hour, call, tasks };
}
var shore = -1.73;
var pi2 = Math.PI;
var sites = [
  site(
    0,
    "otter",
    "滑毛水獭",
    "SMOOTH-COATED OTTER",
    "浮尔顿 · 石滩",
    "鱼尾狮北边的弧形栏杆，等一圈涟漪。",
    -136.38,
    -1.389,
    -31,
    pi2 / 2,
    6.22,
    0.17,
    1.734,
    1.204,
    18.31,
    ["暮哨", "浪花里的银鱼"],
    ["拍下岩石上站起放哨的水獭", "等它游回来，拍到嘴里的鱼"]
  ),
  site(
    1,
    "cat",
    "三花猫",
    "CALICO CAT",
    "牛车水 · 美食街",
    "收起的空筐上，有一位巡街的老熟客。",
    -499.53,
    0.223,
    -28.81,
    pi2 + 0.314,
    4.414,
    0.223,
    0.784,
    1.056,
    17.76,
    ["伸个懒腰", "扑蝶"],
    ["前爪贴下时按快门", "等前爪伸向蝴蝶，抓住腾空的一刻"]
  ),
  site(
    2,
    "hornbill",
    "冠斑犀鸟",
    "ORIENTAL PIED HORNBILL",
    "东海岸 · 榕树下",
    "沿着野餐道，在榕树的横枝上找一抹亮黄。",
    926.89,
    0.202,
    370,
    pi2,
    6.82,
    0.14,
    1.31,
    1.501,
    16.46,
    ["衔果", "穿林"],
    ["让红果和鸟喙一起入镜", "拍到双翼展开、从枝头跃出的时刻"]
  ),
  site(
    3,
    "rooster",
    "红原鸡",
    "RED JUNGLEFOWL",
    "大巴窑 · 晒场",
    "组屋外的清晨，灌木下有一队毛团。",
    -300.74,
    0.166,
    -657,
    0,
    5.65,
    0.14,
    0.688,
    1.271,
    7.56,
    ["叫早", "散步课"],
    ["等公鸡仰起头来啼鸣", "拍到小鸡们紧跟成一队"]
  ),
  site(
    4,
    "kingfisher",
    "白胸翡翠",
    "WHITE-THROATED KINGFISHER",
    "莲花展馆 · 北岸",
    "找一根旧木桩，蓝色闪电会从上面飞出去。",
    111,
    shore,
    -77.826,
    pi2,
    6.136,
    0.14,
    1.417,
    0.896,
    9.13,
    ["俯冲", "出水"],
    ["在双翅收拢前拍下俯冲", "带着小鱼离开水面时按快门"]
  ),
  site(
    5,
    "monitor",
    "圆鼻巨蜥",
    "WATER MONITOR",
    "滨海花园 · 蕨谷",
    "让镜头贴近地面，等尾巴划过落叶。",
    916,
    0.171,
    -24,
    0,
    6.52,
    0.14,
    0.706,
    1.893,
    16.87,
    ["吐信", "晒背"],
    ["等分叉的舌尖探出来", "拍到它爬上倒木、抬头晒太阳"]
  )
];
function localSpot(h2, right2, y, ahead, angle2 = 0) {
  return { ...offset(h2.at, h2.at.yaw, ahead, right2), y: h2.at.y + y, yaw: h2.at.yaw + angle2 };
}
function wildVolumes(add3) {
  const place2 = (id, right2, forward, width2, depth2, high2) => {
    const p = localSpot(sites[id], right2, 0, forward);
    add3(p.x, p.z, width2, depth2, p.y + high2);
  };
  place2(1, 0.14, 0.536, 1.438, 1.376, 0.69);
  place2(1, 0.939, 0.486, 0.47, 0.473, 0.36);
  place2(2, -2.51, 0.71, 0.799, 0.783, 4.677);
  place2(5, 0.28, 0.372, 0.716, 0.483, 0.23);
  place2(5, 0.891, -0.097, 0.804, 0.658, 0.246);
}

// src/world.ts
var X = [-900, -705, -520, -350, -175, 0, 200, 400, 610, 825, 1020];
var Z = [-820, -635, -465, -290, -110, 90, 275, 465, 670, 855];
var BAY = { left: -148, right: 583, top: -83, bottom: 438 };
var island = { left: -929, right: 1049, top: -849, bottom: 884 };
var ROAD = 10;
var SIDE = 16;
var CROSS_A = at(-175, 275);
var CROSS_B = at(200, -110);
var docks = [
  { name: "浮尔顿码头", land: at(-158, 90), sea: at(-130, 90), yaw: Math.PI / 2 },
  { name: "金沙码头", land: at(400, -93), sea: at(400, -65), yaw: Math.PI },
  { name: "海堤码头", land: at(598, 275), sea: at(564, 275), yaw: -Math.PI / 2 },
  { name: "南岸码头", land: at(200, 449), sea: at(200, 420), yaw: 0 },
  { name: "樟宜游艇会", land: at(1035, -290), sea: at(1066, -290), yaw: Math.PI / 2 },
  { name: "西港渡口", land: at(-914, 670), sea: at(-947, 670), yaw: -Math.PI / 2 },
  ...islandDocks
];
var helipads = [at(934, -723), at(-810, 763), at(512, 758), capePad];
var ramps = [
  { x: 513, z: 470, yaw: Math.PI / 2 },
  { x: -895, z: -390, yaw: 0 },
  { x: 829, z: -220, yaw: Math.PI },
  { x: -355, z: 38, yaw: 0 },
  { x: 30, z: -815, yaw: Math.PI / 2 },
  { x: -784, z: 666, yaw: -Math.PI / 2 }
];
var trapSites = [at(-705, 382), at(200, -576), at(944, 465), at(-110, -290), at(610, 164), at(-520, 790)];
function district(x2, z) {
  if (x2 >= eastX && inEast(x2, z)) return z < 269 && x2 < 2003 ? "joo" : "katong";
  if (z >= 1206 && onStar(x2, z)) return "star";
  if (x2 < island.left || x2 > island.right || z < island.top || z > island.bottom) return "causeway";
  if (z < -465 && x2 >= 610) return "airport";
  if (z < -290 && x2 >= 610 && x2 <= 829) return "gelam";
  if (z < -290 && x2 > 829) return "beach";
  if (z > 274 && x2 < -705) return "port";
  if (x2 >= 610 && z >= -290 && z < 90) return "gardens";
  if (x2 > 610 && z >= 90 || x2 > 200 && z >= 465) return "coast";
  if (x2 < -175 && z > 275 || z > 465 && x2 <= 200) return "cbd";
  if (x2 < -175 && z > -290) return "chinatown";
  if (z < -635) return "estate";
  if (x2 > 0 && z < -290) return "india";
  if (z < -290) return "orchard";
  return "bay";
}
function water(x2, z) {
  if (reedWater(x2, z)) return true;
  if (x2 >= eastX && inEast(x2, z)) return false;
  if (z >= 1206) return !onStar(x2, z);
  return x2 < island.left || x2 > island.right || z < island.top || z > island.bottom || x2 > BAY.left && x2 < BAY.right && z > BAY.top && z < BAY.bottom && !galleryLand(x2, z) && (x2 >= -123 || x2 > quayEdge(z)) || x2 >= BAY.right && z > 122 && z < 245;
}
function height(e2, t) {
  const u = lerp(e2.from, e2.to, t);
  if (e2.kind === 1) return 10.8 * sin(Math.PI * u) ** 2;
  if (e2.kind === 2) return 13 * smooth(0, 0.12, min(u, 1 - u)) + 3 * sin(TAU * u) ** 2;
  if (e2.kind === 6 || e2.kind === 7) return eastSpan(t, e2.kind === 6);
  if (e2.kind === 4) return spanY(lerp(e2.a.z, e2.b.z, t));
  if (e2.kind === 3) return 5.4 * sin(Math.PI * u) ** 2 * smooth(10, 24, e2.length * min(u, 1 - u));
  return 0;
}
function cubic(a, b, c, d, t) {
  const p = mix(a, b, t), q = mix(b, c, t), r2 = mix(c, d, t);
  return mix(mix(p, q, t), mix(q, r2, t), t);
}
var RoadNetwork = class {
  nodes = [];
  edges = [];
  bridge;
  curves = [];
  costs = [];
  next = [];
  grid = /* @__PURE__ */ new Map();
  node(p) {
    let n2 = this.nodes.find((n3) => dist2(p, n3) < 0.01);
    if (!n2) {
      n2 = { ...p, id: this.nodes.length, links: [], signal: false };
      this.nodes.push(n2);
    }
    return n2;
  }
  edge(a, b, kind = 0, from = 0, to = 1) {
    const e2 = { a: this.node(a), b: this.node(b), length: dist(a, b), yaw: heading(a, b), kind, from, to };
    this.edges.push(e2);
    e2.a.links.push(e2);
    e2.b.links.push(e2);
    fillGrid(this.grid, min(a.x, b.x) - 20, min(a.z, b.z) - 20, max(a.x, b.x) + 20, max(a.z, b.z) + 20, e2);
    return e2;
  }
  curve(points) {
    const pts = [points[0]];
    for (let i = 0; i < points.length - 1; i += 3) for (let j = 1; j <= 24; j++) pts.push(cubic(points[i], points[i + 1], points[i + 2], points[i + 3], j / 24));
    let len = 0;
    const ds = pts.map((p, i) => {
      if (i) len += dist(p, pts[i - 1]);
      return len;
    });
    const curve = [];
    for (let i = 1; i < pts.length; i++) curve.push(this.edge(pts[i - 1], pts[i], 2, ds[i - 1] / len, ds[i] / len));
    this.curves.push(curve);
  }
  constructor() {
    for (let i = 0; i < X.length; i++) for (let j = 0; j < Z.length; j++) {
      const x2 = X[i], z = Z[j], p = at(x2, z);
      if (i && !(z > -110 && z < 465 && x2 > -175 && x2 <= 610)) this.edge(at(X[i - 1], z), p);
      if (j && !(x2 > -175 && x2 < 610 && z > -110 && z <= 465)) this.edge(at(x2, Z[j - 1]), p, x2 >= 610 && z === 275 ? 3 : 0);
    }
    this.bridge = this.edge(CROSS_A, CROSS_B, 1);
    this.curve([at(-520, 855), at(-520, 1130), at(-130, 1080), at(205, 1e3), at(576, 910), at(834, 1170), at(1115, 881), at(1259, 732), at(1190, 465), at(1020, 465)]);
    this.curve([at(-900, 465), at(-1200, 465), at(-1070, 108), at(-1110, -225), at(-1150, -560), at(-1180, -1010), at(-726, -1010), at(-425, -1010), at(-350, -956), at(-350, -820)]);
    this.curve([at(200, -820), at(200, -1108), at(588, -915), at(900, -1024), at(1210, -1132), at(1356, -290), at(1020, -290)]);
    this.edge(at(610, 855), starGate, 4);
    for (const z of [starGate.z, 1730]) for (let i = 1; i < drives.length; i++) this.edge(at(drives[i - 1], z), at(drives[i], z));
    for (const x2 of lanes2) this.edge(at(x2, starGate.z), at(x2, 1730));
    for (const s2 of [-1, 1]) for (let j = 0; j < 14; j++) this.edge(bendPoint(s2, j / 14), bendPoint(s2, (j + 1) / 14), 5, j / 14, (j + 1) / 14);
    eastStreets((a, b, k) => this.edge(a, b, k));
    for (const n2 of this.nodes) n2.signal = n2.links.length >= 3 && !n2.links.some((e2) => e2.kind === 1 || e2.kind === 2);
    const m = this.nodes.length;
    for (let i = 0; i < m; i++) {
      this.costs[i] = new Array(m).fill(Infinity);
      this.next[i] = new Array(m).fill(-1);
      this.costs[i][i] = 0;
    }
    for (const e2 of this.edges) {
      const i = e2.a.id, j = e2.b.id;
      this.costs[i][j] = this.costs[j][i] = e2.length;
      this.next[i][j] = j;
      this.next[j][i] = i;
    }
    for (let k = 0; k < m; k++) for (let i = 0; i < m; i++) {
      const row = this.costs[i], via = this.costs[k], d = row[k];
      if (!isFinite(d)) continue;
      for (let j = 0; j < m; j++) if (row[j] > d + via[j]) {
        row[j] = d + via[j];
        this.next[i][j] = this.next[i][k];
      }
    }
  }
  near(p) {
    return this.grid.get(cell2(p.x, p.z)) || [];
  }
  nearest(p, local = false) {
    let d = Infinity, t = 0, e2 = this.edges[0];
    const arr = local ? this.near(p) : this.edges;
    const level = overlap(p.x, p.z) ? p.y : void 0;
    for (const a of arr) {
      const u = project(p, a.a, a.b), x2 = lerp(a.a.x, a.b.x, u), z = lerp(a.a.z, a.b.z, u);
      const dd = (p.x - x2) ** 2 + (p.z - z) ** 2;
      if (dd < d) {
        if (level !== void 0 && level < 24 && dd < 40 ** 2 && (a.kind === 2 && level < 9.7 && abs(p.x - 610) < 14.1 || a.kind === 4 && level >= 9.7 && p.z > 979 && p.z < 1061)) continue;
        d = dd;
        t = u;
        e2 = a;
      }
    }
    return { e: e2, t, p: mix(e2.a, e2.b, t), d: Math.sqrt(d), y: height(e2, t) };
  }
  route(p, q) {
    if (p.x >= eastX || q.x >= eastX) {
      const side = throughLane(p, q, (v, u) => this.trunkRoute(v, u));
      if (side) return side;
    }
    return this.trunkRoute(p, q);
  }
  trunkRoute(p, q) {
    const a = this.nearest(p), b = this.nearest(q);
    const ps = [p, a.p];
    if (a.e !== b.e) {
      let best = Infinity, start = a.e.a, end = b.e.a;
      for (const s2 of [a.e.a, a.e.b]) for (const t of [b.e.a, b.e.b]) {
        const d = dist(a.p, s2) + this.costs[s2.id][t.id] + dist(t, b.p);
        if (d < best) {
          start = s2;
          end = t;
          best = d;
        }
      }
      ps.push(start);
      for (let i = 0; i < this.nodes.length && start !== end; i++) {
        start = this.nodes[this.next[start.id][end.id]];
        if (!start) break;
        ps.push(start);
      }
    }
    ps.push(b.p, q);
    return ps.filter((p2, i) => !i || dist2(p2, ps[i - 1]) > 1);
  }
};
function cell2(x2, z) {
  return floor(x2 / 64) * 256 + floor(z / 64);
}
function fillGrid(grid, x12, z12, x2, z2, value) {
  for (let x3 = floor(x12 / 64); x3 <= floor(x2 / 64); x3++) for (let z = floor(z12 / 64); z <= floor(z2 / 64); z++) {
    const key = x3 * 256 + z;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(value);
  }
}
var hotelX = [250, 342, 458];
var wheel = at(724, 4);
var liftCenter = (b) => at(b.x + b.w * 0.234, b.z);
function pillars(b) {
  const points = [];
  for (const k of [-1, 1]) for (let i = 0; i <= 6; i++) points.push(at(b.x + (b.w - 1.47) * (i / 6 - 0.5), b.z + k * (b.d / 2 - 0.72)));
  return points;
}
var World = class {
  road = new RoadNetwork();
  restingEngine;
  blocks = [];
  buildings = [];
  grid = /* @__PURE__ */ new Map();
  units = 0;
  seed = new RNG(61683);
  building(x2, z, w4, d, h2, style, side = 0) {
    const b = { x: x2, z, w: w4, d, h: h2, style, side, seed: this.seed.int(1e7) + 1 };
    if (x2 > -159 && x2 < -16 && z > -274 && z < -126 || amberPlot(b)) return;
    if (style === "hdb") {
      b.clearance = 4.1;
      b.unit = this.units++;
      const core = liftCenter(b);
      this.fixture(core.x, core.z, 7.2, 7.5, 5);
      for (const p of pillars(b)) this.fixture(p.x, p.z, 0.79, 0.79, 4.23);
    } else if (style === "glass" || style === "hotel" || style === "mall") {
      this.fixture(x2, z, w4 + 0.89, d + 0.89, 6.13);
      if (h2 > 71 && district(x2, z) === "cbd") {
        const roof2 = profileOf(h2, b.seed);
        this.fixture(x2, z, w4 * 0.84, d * 0.84, h2 + roof2.shell, h2 - 0.7);
        if (roof2.mast) this.fixture(x2, z, 1.528, 1.528, roof2.top, h2 + roof2.shell - 1.02);
      }
      const s2 = z < -465 ? 1 : -1;
      if (orchardFront(b, s2 === 1 ? 2 : 0)) this.fixture(x2, z + s2 * d * 0.5, w4 + 0.44, 1.69, 13.2);
    }
    this.buildings.push(b);
    fillGrid(this.grid, x2 - w4 / 2 - 7, z - d / 2 - 7, x2 + w4 / 2 + 7, z + d / 2 + 7, b);
  }
  fixture(x2, z, w4, d, h2, clearance) {
    const b = { x: x2, z, w: w4, d, h: h2, style: "landmark", seed: 0, side: 0, clearance };
    fillGrid(this.grid, x2 - w4 / 2 - 7, z - d / 2 - 7, x2 + w4 / 2 + 7, z + d / 2 + 7, b);
    return b;
  }
  constructor() {
    const rng = this.seed;
    for (let i = 1; i < X.length; i++) for (let j = 1; j < Z.length; j++) {
      const x2 = (X[i - 1] + X[i]) / 2, z = (Z[j - 1] + Z[j]) / 2, w4 = X[i] - X[i - 1] - SIDE * 2, d = Z[j] - Z[j - 1] - SIDE * 2;
      if (water(x2, z) && !riverBlock({ x: x2, z })) continue;
      const zone = district(x2, z);
      const special = j === 4 && i >= 6 || j === 5 && i === 9 || helipads.some((p) => abs(p.x - x2) < w4 / 2 && abs(p.z - z) < d / 2);
      const park = special || zone === "gardens" || zone === "coast" && rng.chance(0.45) || zone === "airport" || rng.chance(0.065);
      const block = { x: x2, z, w: w4, d, zone, park, seed: rng.int(9e6) + 1 };
      this.blocks.push(block);
      if (park) continue;
      if (zone === "gelam") {
        for (let i2 = 0; i2 < 2 * (12 * 2 + 5 * 2 + 1); i2++) rng.next();
        continue;
      }
      if (zone === "chinatown" || zone === "india" || zone === "beach") {
        for (const side of [0, 1, 2, 3]) {
          const turn4 = side % 2 === 1, span = turn4 ? d - 53 : w4 - 6, n2 = Math.floor(span / 13), step = span / n2;
          for (let k = 0; k < n2; k++) {
            if (k === floor(n2 / 2) && n2 > 5) continue;
            const p = offset(block, side * Math.PI / 2, (turn4 ? w4 : d) / 2 - 13, (k + 0.5) * step - span / 2);
            this.building(p.x, p.z, turn4 ? 20 : step - 0.15, turn4 ? step - 0.15 : 20, 10 + 3.6 * rng.int(3), "shophouse", side);
          }
        }
        this.building(x2, z, w4 * 0.37, d * 0.34, rng.range(10, 30), "mall");
      } else if (zone === "port") {
        for (let r2 = -2; r2 <= 2; r2++) for (let c = -2; c <= 2; c++) {
          if (rng.chance(0.18)) continue;
          this.building(x2 + r2 * 24, z + c * 25, 15, 13, rng.range(4, 14), "container");
        }
      } else if (zone === "estate" || zone === "coast") {
        for (const dx of [-1, 1]) for (const dz of [-1, 1])
          this.building(x2 + dx * w4 * 0.28, z + dz * d * 0.28, w4 * 0.38, 24, 31 + rng.int(10) * 3.3, "hdb");
      } else {
        const tall = zone === "cbd", medium = zone === "orchard";
        for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
          const bw = rng.range(0.27, 0.43) * w4, bd = rng.range(0.26, 0.42) * d;
          let h2 = tall ? rng.range(55, 203) : medium ? rng.range(24, 108) : rng.range(28, 136);
          if (rng.chance(0.24)) h2 = rng.range(13, 29);
          if (i === 5 && j === 7 && dx === 1 && dz === 1) h2 = 244;
          this.building(x2 + dx * w4 * 0.26, z + dz * d * 0.26, bw, bd, h2, h2 < 31 ? "mall" : rng.chance(0.65) ? "glass" : "hotel");
        }
      }
    }
    for (const x2 of hotelX) this.building(x2, -192, 75, 61, 173, "landmark");
    supertrees.forEach((p, i) => this.building(p.x, p.z, 8, 8, crowns[i], "landmark"));
    deckVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    this.building(wheel.x, wheel.z, 58, 15, 12, "landmark");
    galleryVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    quayVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    railFixtures((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    shopVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    dockVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    for (const z of [-689, -760]) this.building(727, z, 96, 49, 18, "shed");
    airportVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    platformVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    festiveVolumes(this.buildings, (x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    guildVolumes((x2, z, w4, d, h2, clearance) => this.fixture(x2, z, w4, d, h2, clearance));
    for (const x2 of crosswalks) this.fixture(x2, -465, 7.82, 62.5, 14.91, 8.44);
    this.building(875, -538, 20, 20, 64, "landmark");
    for (const stall of stalls) {
      const q = counter(stall), side = abs(cos(stall.yaw)) < 0.5;
      this.building(q.x, q.z, side ? 4.5 : 8.74, side ? 8.74 : 4.5, 4.5, "landmark");
    }
    for (const i of [-3, -2, -1, 1, 2, 3]) {
      this.building(-493.9, -10 + i * stallPitch, 4.5, 8.74, 4.5, "landmark");
    }
    for (const q of dining) if (!q.quay) this.fixture(q.x, q.z, 2.084, 2.084, 1.192);
    serviceVolumes(this.fixture.bind(this));
    gelamVolumes(this.fixture.bind(this));
    spiralVolumes(this.fixture.bind(this));
    ropeVolumes(this.fixture.bind(this));
    anchored(this.fixture.bind(this));
    resortVolumes(this.fixture.bind(this));
    for (const p of mailboxes) this.fixture(p.x, p.z, 1.01, 1.01, p.y + 2.168);
    studioVolumes(this.fixture.bind(this));
    roofVolumes(this.fixture.bind(this));
    shipVolumes(this.fixture.bind(this));
    wildVolumes(this.fixture.bind(this));
    neighbourhoodVolumes(this.blocks, this.buildings, this.fixture.bind(this));
    eastVolumes(this.fixture.bind(this));
    fireVolumes(this.fixture.bind(this));
    riverSolids(this.fixture.bind(this));
    amberSolids(this.fixture.bind(this));
    this.restingEngine = this.fixture(swift.x, swift.z, 2.6, 10.03, 4.59);
  }
  near(p) {
    return this.grid.get(cell2(p.x, p.z)) || [];
  }
  inside(p, r2 = 1, y = 0) {
    return towerHit(p, r2, y) || this.near(p).some((b) => b.h > y && (!b.clearance || y + 1.94 > b.clearance) && abs(b.x - p.x) < b.w * 0.5 + r2 && abs(b.z - p.z) < b.d * 0.5 + r2);
  }
  canStand(p, r2 = 0.6) {
    return (!water(p.x, p.z) || berth(p.x, p.z) || this.road.nearest(p, true).d < ROAD - r2) && !this.inside(p, r2);
  }
  ground(p, y) {
    const deck2 = levelSurface(p, y ?? p.y);
    if (deck2 !== void 0) return deck2;
    if (p.x > 626 && p.x < 809 && p.z > -449 && p.z < -306) return 0.19;
    if (nearBoutique(p)) return 0.183;
    if (atBay(p)) return garageFloor;
    if (insideQuay(p)) return riverFloor(p);
    if (amberPlot(p)) return amberFloor(p, y ?? p.y);
    if (abs(p.x + 499) < 10 && abs(p.z + 10) < 39.5) return 0.223;
    if (p.x > -164.8 && p.x < -148 && (abs(p.z) < 75 || abs(p.z - 160) < 56)) return 0.173;
    const a = this.road.nearest(y !== void 0 && overlap(p.x, p.z) ? { x: p.x, z: p.z, y } : p, true);
    if (a.d < ROAD + 1 && a.e.kind) return a.y;
    if (p.x >= eastX && inEast(p.x, p.z)) return a.d < ROAD ? 0 : eastFloor(p) ?? eastSurface(p);
    if (p.z > 1800 && berth(p.x, p.z)) return pierLevel(p.z);
    if (p.z >= 1206 && a.d > ROAD && onStar(p.x, p.z)) return pathSurface(p) ? starLand(p.x, p.z) + 0.054 : porchHeight(p, starLand(p.x, p.z));
    return a.d > ROAD && !water(p.x, p.z) ? 0.14 : 0;
  }
};
function roadPose(e2, t, forward = true, lane = 2.55) {
  const yaw = forward ? e2.yaw : e2.yaw + Math.PI;
  const u = forward ? t : 1 - t;
  return { ...offset(mix(e2.a, e2.b, u), yaw, 0, -lane), yaw, y: height(e2, u) };
}
var spawn = (w4) => roadPose(w4.road.bridge, 0.092, true, 2.58);

// src/content.ts
function goal(x2, z, text, voice, extra = {}) {
  return { x: x2, z, text, voice, radius: 21, ...extra };
}
var chapters = [
  { name: "跨湾暗号", title: "THE CROSSING", pay: 640, summary: "电台的最后一次直播，少了一卷关键录音。", stages: [
    goal(128, -36, "穿过跨湾大桥", [2, "岚，听得到吗？过桥来金沙。我有一条比今晚的头条还值钱的录音。"], { mode: "car", radius: 24 }),
    goal(200, -110, "驶到桥头，准备右转", [0, "听得到。前面岔路这么多，我该往哪边走？"], { radius: 25 }),
    goal(380, -110, "沿海湾开到金沙码头", [2, "右转，沿着三座塔走。有人买断了全城电台，午夜一到，我们就得闭嘴。"]),
    goal(610, -205, "抵达超级树丛入口", [1, "车给你加满了。来花园接收频道，把方向盘上的加速键也试试。"], { radius: 23 })
  ] },
  { name: "骑楼下的声音", title: "SIDE B", pay: 950, summary: "在牛车水的旧唱片铺门前，找出藏在磁带里的秘密。", stages: [
    goal(610, -290, "沿地铁高架向西走", [1, "原带还在牛车水。你顺着高架走，列车到哪儿，你就到哪儿。"]),
    goal(-520, -290, "到牛车水站，向南转", [2, "记得那个总放老歌的咖啡摊吗？老板把带子藏在了街对面。"]),
    goal(-520, -45, "在路边停车，按 F 下车", [0, "看到信号灯了。你先留在频道里，我步行过去找。"], { radius: 28 }),
    goal(-533, -26, "步行到骑楼下取回母带", [1, "青色的磁带，就在西边人行道。下车后拖动鼠标看四周。"], { radius: 4.5, mode: "foot", trigger: "foot" }),
    goal(-350, 90, "上车，把录音送往东街", [3, "你手里是明晚拆掉夜市的合约。把它交给我，我付双倍。"], { mode: "car" })
  ] },
  { name: "七十二秒", title: "HOT DELIVERY", pay: 1250, summary: "赶在巡逻队封路前，把副本交给码头的船长。", stages: [
    goal(-175, 90, "在浮尔顿码头接头", [0, "我只收跑腿费。米娅，准备好第二台录音机。"]),
    goal(-175, 465, "沿西岸向南，驶过桥头", [2, "七十二秒后封路。沿岸往南开，穿过两条街就转东。"], { seconds: 72, mode: "car", rain: true }),
    goal(0, 465, "绕过南岸车库", [1, "路上开始积水了。转弯前收油，直路再用氮气。"], { mode: "car" }),
    goal(200, 465, "冲到南岸码头", [2, "我能听见你引擎的声音。对，就是前面那块蓝牌。"], { mode: "car" })
  ] },
  { name: "顶着季风", title: "AGAINST THE TIDE", pay: 1400, summary: "驾驶快艇穿过海湾，从另一头接入地下广播。", stages: [
    goal(200, 449, "靠近南岸码头，按 E 登艇", [1, "快艇钥匙插着呢。按 E 就能开走，手刹可以让船减速。"], { radius: 20, trigger: "launch" }),
    goal(322, 321, "驾驶快艇穿过第一道浮标", [2, "他们在找你的车。海湾上只有我们和闪电。"], { mode: "boat", radius: 29 }),
    goal(494, 183, "向东北绕过浮标", [0, "水上还真有条捷径。录音机可千万别进水。"], { mode: "boat", radius: 30 }),
    goal(339, 31, "贴着金沙外湾向西", [1, "到了三座塔跟前别靠岸，往左转。"], { mode: "boat", radius: 30 }),
    goal(553, 270, "驶入海堤码头，按 E 靠岸", [2, "海堤有人接应。录音我已经复制了三份。"], { mode: "boat", radius: 35, trigger: "dock" })
  ] },
  { name: "蓝灯消失前", title: "LOST SIGNAL", pay: 1700, summary: "从东海岸突围。拉开距离或借楼群摆脱追踪。", stages: [
    goal(825, 275, "取车后向东，上东海岸大道", [1, "我在码头留了车。要是没找到，按 R 把车叫过来。"], { mode: "car" }),
    goal(1020, 465, "甩开追车，抵达环岛高架入口", [3, "我知道你在哪个路口。今晚的巡逻线全都改过了。"], { heat: 2, radius: 26 }),
    goal(610, 670, "让追兵失去视线，等通缉消退", [1, "拐几个弯，或在高架上提速。拉开距离后等蓝灯熄灭。"], { trigger: "escape" }),
    goal(825, -465, "前往樟宜空港", [2, "信号断了，他们找不到你了。去空港，哈米认识一位飞行员。"])
  ] },
  { name: "云上中继", title: "ABOVE THE STATIC", pay: 2100, summary: "飞越城市，在高空采集三个广播中继信号。", stages: [
    goal(934, -723, "前往 H 停机坪，按 E 登机", [1, "今天你就是飞行员。空格爬升，X 下降。先在原地升高，再往前飞。"], { trigger: "lift", radius: 23 }),
    goal(830, -388, "飞到空港上空，升至 100 m 以上", [0, "下面的街灯一盏盏亮起来了。第一个信号就在前面。"], { mode: "heli", altitude: 100, radius: 72 }),
    goal(698, -174, "从超级树上方掠过", [2, "保持一百米以上，穿过花园上空。监听器亮绿了！"], { mode: "heli", altitude: 100, radius: 72 }),
    goal(698, 329, "接入东海岸信号", [1, "让摩天轮留在你右边。接下来去南面的停机坪。"], { mode: "heli", altitude: 110, radius: 72 }),
    goal(512, 758, "飞抵南方 H 坪，降低高度后按 F", [2, "三路信号都在线。对准 H 降落，按 F 离机，我把车送过来。"], { trigger: "land", radius: 36 })
  ] },
  { name: "沿海长夜", title: "THE LONG WAY HOME", pay: 2600, summary: "穿过跨海高架，为电台争取最后一段播出时间。", stages: [
    goal(825, 670, "回到车上，到东海岸集合", [1, "凌晨最后一场地下赛。用你的车引开他们，我来保障电台的供电。"], { mode: "car" }),
    goal(1020, 465, "驶向东侧高架入口", [2, "这条路从海上兜回市区。给你两分半，不要错过任何一道门。"], { mode: "car", seconds: 150 }),
    goal(1191, 649, "沿海上弯道行驶", [0, "城市像在海上漂浮一样。等今晚结束，你要给我点一首歌。"], { mode: "car", radius: 38 }),
    goal(806, 1022, "沿高架向西穿过灯塔", [2, "好，第一首给你，第二首给夜市的所有摊主。"], { mode: "car", radius: 38 }),
    goal(205, 1e3, "保持在海上高架", [1, "直道了，能冲多快冲多快。"], { mode: "car", radius: 42 }),
    goal(-520, 855, "从高架驶回南港", [2, "能听到吗？夜市已经有人把音箱搬到街上了。"], { mode: "car", radius: 30 })
  ] },
  { name: "日出之前", title: "ON THE AIR", pay: 3200, summary: "最后一程。录音该由谁保管，由你决定。", stages: [
    goal(-520, 465, "沿地铁线向北回城", [3, "听众想听的是歌，不是合约。你还来得及选另一条路。"], { mode: "car" }),
    goal(-175, 275, "把巡逻车引开，开向跨湾大桥", [2, "最后一段路，岚。海湾码头的发射机在等你。"], { heat: 3, mode: "car" }),
    goal(200, -110, "最后一次穿越大桥", [0, "这里是林岚。现在，全城都能听见了吗？"], { radius: 28, mode: "car" }),
    goal(400, -103, "抵达金沙发射台，选择录音归属", [3, "把带子给我，钱足够买下一家铺子。或者，按下那个红色的直播按钮。"], { trigger: "choice", radius: 24 })
  ] }
];
var tapes = [
  [-180, 345, "桥下的雨"],
  [398, -118, "三座塔"],
  [611, 45, "摩天轮"],
  [-529, -67, "咖啡摊"],
  [-708, 80, "红灯笼"],
  [-355, 596, "末班列车"],
  [62, -293, "月台"],
  [180, 470, "潮汐表"],
  [932, -813, "起飞前"],
  [-826, 668, "盐与铁"],
  [832, 328, "东岸风"],
  [-173, -676, "组屋窗边"],
  [-624, -464, "百货商场"],
  [401, -530, "花环"],
  [971, 855, "凌晨三点"],
  [-900, -403, "西堤"],
  [-522, 754, "车库旧事"],
  [16, 95, "水下频道"]
].map(([x2, z, name], id) => ({ x: Number(x2), z: Number(z), name: String(name), id, sea: id === 17 }));
function courses(world) {
  const curves = world.road.curves.map((path) => [path[0].a, ...path.map((e2) => e2.b)]);
  const sample2 = (points, n2) => Array.from({ length: n2 }, (_, i) => along(points, polyLength(points) * (i + 1) / n2));
  return [
    {
      name: "金沙冲刺",
      title: "BAY SPRINT",
      start: at(-175, 275),
      yaw: world.road.bridge.yaw,
      points: [at(112, -20), at(200, -110), at(610, -110), at(610, 275), at(610, 465), at(200, 465), at(-175, 465), at(-175, 275)],
      par: 108,
      reward: 900,
      description: "跨过双拱大桥，沿滨海湾顺时针跑一圈。"
    },
    {
      name: "南港长弯",
      title: "SOUTHERN SWEEP",
      start: at(-520, 855),
      yaw: Math.PI,
      points: [...sample2(curves[0], 10), at(610, 465), at(610, 855), at(-520, 855)],
      par: 164,
      reward: 1450,
      description: "在海上高架寻找最佳入弯点。长直道适合全力冲刺。"
    },
    {
      name: "西岸闪电",
      title: "WESTERN FLASH",
      start: at(-900, 465),
      yaw: -Math.PI / 2,
      points: [...sample2(curves[1], 11), at(200, -820), ...sample2(curves[2], 9), at(610, -290), at(-900, -290), at(-900, 465)],
      par: 275,
      reward: 2200,
      description: "两条跨海公路，一次全城耐力测试。"
    }
  ];
}
var taxiStops = [
  { name: "牛车水夜市", ...at(-520, -58) },
  { name: "金沙酒店", ...at(343, -110) },
  { name: "滨海花园", ...at(610, -223) },
  { name: "樟宜航站楼", ...at(825, -555) },
  { name: "南港码头", ...at(-832, 465) },
  { name: "小印度花街", ...at(400, -549) },
  { name: "组屋区", ...at(-660, -820) },
  { name: "乌节路商城", ...at(-195, -465) },
  { name: "海湾摩天轮", ...at(729, 90) },
  { name: "东海岸公园", ...at(902, 670) },
  { name: "莱佛士坊", ...at(-350, 562) },
  { name: "赤道电台", ...at(0, 465) }
];

// server/room.ts
var Room = class {
  constructor(w4 = new World()) {
    this.w = w4;
    this.courses = courses(w4);
  }
  people = /* @__PURE__ */ new Map();
  race = null;
  courses;
  deadline = 0;
  raceNumber = 0;
  get size() {
    return this.people.size;
  }
  enter() {
    for (let i = 0; i < calls.length; i++) if (!this.people.has(i)) {
      this.people.set(i, { ...spawn(this.w), id: i, emote: 0, model: 0, color: 0, mode: "car", speed: 0 });
      return i;
    }
    return -1;
  }
  disconnect(id, now) {
    this.message(id, { type: "leave" }, now);
    this.people.delete(id);
    if (!this.people.size) this.race = null;
  }
  message(id, body, now) {
    let m = this.people.get(id);
    if (!m || !body || typeof body !== "object") return;
    if (body.type === "pose") {
      if (!validState(body.state)) return;
      m = { id, emote: m.emote, ...packet(body.state) };
      this.people.set(id, m);
    }
    if (body.type === "wave") m.emote = 2.55;
    if (body.type === "host" && Number.isInteger(body.track) && this.courses[body.track] && (!this.race || this.race.phase === "ended")) {
      this.race = { id: ++this.raceNumber, track: body.track, phase: "forming", owner: id, remaining: 75, players: [{ id, gate: 0, time: 0, out: false }] };
      this.deadline = now + 75e3;
      return;
    }
    const r2 = this.race;
    if (!r2) return;
    const player = r2.players.find((a) => a.id === id);
    if (body.type === "join" && r2.phase === "forming" && !player) r2.players.push({ id, gate: 0, time: 0, out: false });
    if (body.type === "leave" && player) {
      if (r2.phase === "forming") {
        r2.players = r2.players.filter((a) => a !== player);
        if (!r2.players.length) {
          this.race = null;
          return;
        }
        r2.owner = r2.players[0].id;
      } else if (!player.time) player.out = true;
    }
    if (body.type === "cancel" && r2.phase === "forming" && r2.owner === id) this.race = null;
    if (body.type === "start" && r2.phase === "forming" && r2.owner === id && r2.players.length >= 2) {
      r2.phase = "countdown";
      this.deadline = now + 5500;
    }
    if (body.type === "pose" && player && !player.time && !player.out && r2.phase === "live" && m.mode === "car") {
      const points = this.courses[r2.track].points, q = points[player.gate];
      if (q && dist(m, q) <= 26 && Math.abs(m.y - this.w.ground(q)) < 5) {
        player.gate++;
        if (player.gate === points.length) player.time = Math.max(1e-3, (now - this.deadline) / 1e3);
      }
    }
  }
  tick(now) {
    for (const m of this.people.values()) m.emote = Math.max(0, m.emote - 1 / 15);
    const r2 = this.race;
    if (r2) {
      if (r2.phase === "countdown" && now >= this.deadline) r2.phase = "live";
      if (r2.phase === "live" && (now - this.deadline > 55e4 || r2.players.every((a) => a.time || a.out))) {
        r2.phase = "ended";
        this.deadline = now + 45e3;
      }
      if ((r2.phase === "forming" || r2.phase === "ended") && now >= this.deadline) this.race = null;
      r2.remaining = (this.deadline - now) * 1e-3;
    }
    return { type: "world", states: Array.from(this.people.values()), race: this.race };
  }
};

// server/host.ts
var lan = process.argv.includes("--lan");
var port = Number(process.env.EQUATOR_PORT || 4175);
var roomPath = "/room/" + (0, import_node_crypto.randomBytes)(12).toString("hex");
var game = (0, import_node_fs.readFileSync)((0, import_node_path.join)(__dirname, "index.html"));
var room = new Room();
var hosts = lan ? Object.values((0, import_node_os.networkInterfaces)()).flatMap((a) => a || []).filter((a) => !a.internal && a.family === "IPv4" && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)).map((a) => a.address) : [];
var urls = [...hosts, "127.0.0.1"].map((ip) => "http://" + ip + ":" + port);
var server = (0, import_node_http.createServer)((req, res) => {
  const name = (req.url || "").split("?")[0];
  if (req.method !== "GET" || name !== roomPath) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Length": game.length, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" });
  res.end(game);
});
var hub = new import_websocket_server.default({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
server.on("upgrade", (req, socket, head) => {
  if (req.url !== roomPath + "/live" || room.size >= 8 || !req.headers.origin || req.headers.origin !== "http://" + req.headers.host) {
    socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }
  hub.handleUpgrade(req, socket, head, (ws) => hub.emit("connection", ws, req));
});
hub.on("connection", (ws) => {
  const id = room.enter();
  if (id < 0) {
    ws.close(1013);
    return;
  }
  let start = Date.now(), last2 = start, n2 = 0;
  ws.send(JSON.stringify({ type: "welcome", version, id, invite: urls[0] + roomPath }));
  ws.on("message", (data) => {
    const now = Date.now();
    if (now - start > 1e3) {
      start = now;
      n2 = 0;
    }
    if (++n2 > 70) {
      ws.close(1008);
      return;
    }
    last2 = now;
    try {
      room.message(id, JSON.parse(data.toString()), now);
    } catch {
      ws.close(1007);
    }
  });
  const check = setInterval(() => {
    if (Date.now() - last2 > 45e3) ws.terminate();
  }, 12e3);
  ws.on("error", () => ws.terminate());
  ws.on("close", () => {
    clearInterval(check);
    room.disconnect(id, Date.now());
    console.log("房间人数　" + room.size + " / 8");
  });
  console.log("房间人数　" + room.size + " / 8");
});
var tick = setInterval(() => {
  if (!room.size) return;
  const data = JSON.stringify(room.tick(Date.now()));
  for (const client of hub.clients) if (client.readyState === import_websocket.default.OPEN && client.bufferedAmount < 6e4) client.send(data);
}, 1e3 / 15);
server.on("error", (e2) => {
  console.error("无法启动房间。请确认端口 " + port + " 可用。", e2.message);
  clearInterval(tick);
  process.exitCode = 1;
});
server.listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
  console.log("\n  赤道夜航 / EQUATOR RUN   ·   " + (lan ? "同一局域网" : "本机试玩") + "   ·   2–8 人\n");
  console.log("  本机入口　" + urls.at(-1) + roomPath);
  for (const url of urls.slice(0, -1)) console.log("  好友入口　" + url + roomPath);
  if (lan && !hosts.length) console.log("  没有检测到私有 IPv4 地址。请确认已接入受信任的局域网。");
  console.log("\n  进入游戏后按 L，发起或加入比赛。\n  仅将好友入口分享给同一可信网络中要邀请的同学。\n  关闭此窗口或按 Ctrl+C 即可关闭房间。\n");
});
