// @bun
var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  if (mod && typeof mod === "object" || typeof mod === "function") {
    for (let key of __getOwnPropNames(mod))
      if (!__hasOwnProp.call(to, key))
        __defProp(to, key, {
          get: __accessProp.bind(mod, key),
          enumerable: true
        });
  }
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};
var __esm = (fn, res, err) => () => {
  if (fn)
    try {
      res = fn(fn = 0);
    } catch (e) {
      err = [e];
    }
  if (err)
    throw err[0];
  return res;
};

// src/database/client.ts
import { Database } from "bun:sqlite";
import { join } from "path";
var db;
var init_client = __esm(() => {
  db = new Database(join(import.meta.dir, "db.sqlite"), {
    create: true
  });
  db.run(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
`);
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/http-exception.js
var HTTPException;
var init_http_exception = __esm(() => {
  HTTPException = class extends Error {
    res;
    status;
    constructor(status = 500, options) {
      super(options?.message, { cause: options?.cause });
      this.res = options?.res;
      this.status = status;
    }
    getResponse() {
      if (this.res)
        return new Response(this.res.body, {
          status: this.status,
          headers: this.res.headers
        });
      return new Response(this.message, { status: this.status });
    }
  };
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT;
var init_constants = __esm(() => {
  GET_MATCH_RESULT = Symbol();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/utils/crypto.js
var init_crypto = () => {};

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/utils/buffer.js
var bufferToFormData = (arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
};
var init_buffer = __esm(() => {
  init_crypto();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/utils/body.js
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData)
    return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request))
    request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData)
    return convertFormDataToBodyData(formData, options);
  return {};
}
function convertFormDataToBodyData(formData, options) {
  const form = Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]")))
      form[key] = value;
    else
      handleParsingAllValues(form, key, value);
  });
  if (options.dot)
    Object.entries(form).forEach(([key, value]) => {
      if (key.includes(".")) {
        handleParsingNestedValues(form, key, value, nestingState);
        delete form[key];
      }
    });
  return form;
}
var MAX_NESTED_OBJECTS = 1e4, isRawRequest = (request) => ("headers" in request), parseBody = async (request, options = Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded")
    return parseFormData(request, {
      all,
      dot
    });
  return {};
}, handleParsingAllValues = (form, key, value) => {
  if (form[key] !== undefined) {
    if (Array.isArray(form[key]))
      form[key].push(value);
    else
      form[key] = [form[key], value];
  } else if (!key.endsWith("[]"))
    form[key] = value;
  else
    form[key] = [value];
}, handleParsingNestedValues = (form, key, value, state) => {
  if (/(?:^|\.)(?:__proto__|constructor\.prototype)\./.test(key))
    return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33)
    throwNestingLimitExceeded();
  keys.forEach((key, index) => {
    if (index === keys.length - 1)
      nestedForm[key] = value;
    else {
      if (!nestedForm[key] || typeof nestedForm[key] !== "object" || Array.isArray(nestedForm[key]) || nestedForm[key] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS)
          throwNestingLimitExceeded();
        nestedForm[key] = Object.create(null);
      }
      nestedForm = nestedForm[key];
    }
  });
}, throwNestingLimitExceeded = () => {
  throw new Error("Nesting limit exceeded");
};
var init_body = __esm(() => {
  init_buffer();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/utils/url.js
var splitPath = (path) => {
  const paths = path.split("/");
  if (paths[0] === "")
    paths.shift();
  return paths;
}, splitRoutingPath = (routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, extractGroupsFromPath = (path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match, index) => {
    const mark = `@${index}`;
    groups.push([mark, match]);
    return mark;
  });
  return {
    groups,
    path
  };
}, replaceGroupMarks = (paths, groups) => {
  for (let i = groups.length - 1;i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1;j >= 0; j--)
      if (paths[j].includes(mark)) {
        paths[j] = paths[j].replace(mark, groups[i][1]);
        break;
      }
  }
  return paths;
}, patternCache, getPattern = (label, next) => {
  if (label === "*")
    return "*";
  const match = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match[2])
        patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
          cacheKey,
          match[1],
          new RegExp(`^(?:${match[2]})(?=/${next})`)
        ] : [
          label,
          match[1],
          new RegExp(`^(?:${match[2]})$`)
        ];
      else
        patternCache[cacheKey] = [
          label,
          match[1],
          true
        ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, tryDecode = (str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match) => {
      try {
        return decoder(match);
      } catch {
        return match;
      }
    });
  }
}, decodeURIWithPreservedPercent = (value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value), getPath = (request) => {
  const url = request.url;
  const start = url.charCodeAt(0) === 47 ? 0 : url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (;i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? undefined : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      const decoded = tryDecode(path, decodeURIWithPreservedPercent);
      if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
        const rewritten = new URL("http://localhost");
        rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
        if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded)
          return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
      }
      return decoded;
    } else if (charCode === 63 || charCode === 35)
      break;
  }
  return url.slice(start, i);
}, getPathNoStrict = (request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, mergePath = (base, sub, ...rest) => {
  if (rest.length)
    sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, checkOptionalParameter = (path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":"))
    return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment))
      basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "")
          results.push("/");
        else
          results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else
        basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, tryDecodeURIComponent = (str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str, _decodeURI = (value) => {
  if (value.indexOf("+") !== -1)
    value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, _getQueryParam = (url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1)
    url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex = queryIndex;
    if (keyIndex === -1)
      return;
    if (!url.startsWith(key, keyIndex + 1))
      keyIndex = url.indexOf(`&${key}`, keyIndex + 1);
    while (keyIndex !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex)))
          break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? undefined : endIndex));
        }
        return "";
      }
      keyIndex = url.indexOf(`&${key}`, keyIndex + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded)
      return;
  }
  const results = Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1)
      valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? undefined : nextKeyIndex : valueIndex);
    if (encoded)
      name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "")
      continue;
    let value;
    if (valueIndex === -1)
      value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? undefined : nextKeyIndex);
      if (encoded)
        value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name])))
        results[name] = [];
      results[name].push(value);
    } else
      results[name] ??= value;
  }
  return key ? results[key] : results;
}, getQueryParam, getQueryParams = (url, key) => {
  return _getQueryParam(url, key, true);
}, decodeURIComponent_;
var init_url = __esm(() => {
  patternCache = {};
  getQueryParam = _getQueryParam;
  decodeURIComponent_ = decodeURIComponent;
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/request.js
var HonoRequest;
var init_request = __esm(() => {
  init_http_exception();
  init_constants();
  init_body();
  init_url();
  HonoRequest = class {
    raw;
    #validatedData;
    #matchResult;
    routeIndex = 0;
    path;
    bodyCache = {};
    constructor(request, path = "/", matchResult = [[]]) {
      this.raw = request;
      this.path = path;
      this.#matchResult = matchResult;
    }
    param(key) {
      return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
    }
    #getDecodedParam(key) {
      const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
      const param = this.#getParamValue(paramKey);
      return param && tryDecodeURIComponent(param);
    }
    #getAllDecodedParams() {
      const decoded = {};
      const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
      for (const key of keys) {
        const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
        if (value !== undefined)
          decoded[key] = tryDecodeURIComponent(value);
      }
      return decoded;
    }
    #getParamValue(paramKey) {
      return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
    }
    query(key) {
      return getQueryParam(this.url, key);
    }
    queries(key) {
      return getQueryParams(this.url, key);
    }
    header(name) {
      if (name)
        return this.raw.headers.get(name) ?? undefined;
      const headerData = Object.create(null);
      this.raw.headers.forEach((value, key) => {
        headerData[key] = value;
      });
      return headerData;
    }
    async parseBody(options) {
      return parseBody(this, options);
    }
    #cachedBody = (key) => {
      const { bodyCache, raw } = this;
      const cachedBody = bodyCache[key];
      if (cachedBody)
        return cachedBody;
      for (const anyCachedKey in bodyCache)
        return bodyCache[anyCachedKey].then((body) => {
          if (anyCachedKey === "json")
            body = JSON.stringify(body);
          const contentType = anyCachedKey === "formData" ? undefined : raw.headers.get("content-type");
          return new Response(body, { headers: contentType ? { "Content-Type": contentType } : undefined })[key]();
        });
      return bodyCache[key] = raw[key]();
    };
    json() {
      return this.#cachedBody("text").then((text) => JSON.parse(text));
    }
    text() {
      return this.#cachedBody("text");
    }
    arrayBuffer() {
      return this.#cachedBody("arrayBuffer");
    }
    bytes() {
      return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
    }
    blob() {
      return this.#cachedBody("blob");
    }
    formData() {
      return this.#cachedBody("formData");
    }
    addValidatedData(target, data) {
      (this.#validatedData ??= {})[target] = data;
    }
    valid(target) {
      return this.#validatedData?.[target];
    }
    get url() {
      return this.raw.url;
    }
    get method() {
      return this.raw.method;
    }
    get [GET_MATCH_RESULT]() {
      return this.#matchResult;
    }
    get matchedRoutes() {
      return this.#matchResult[0].map(([[, route]]) => route);
    }
    get routePath() {
      return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
    }
  };
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase, raw = (value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, resolveCallback = async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise))
      str = str.toString();
    if (str instanceof Promise)
      str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length)
    return Promise.resolve(str);
  if (buffer)
    buffer[0] += str;
  else
    buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str) => resolveCallback(str, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks)
    return raw(await resStr, callbacks);
  else
    return resStr;
};
var init_html = __esm(() => {
  HtmlEscapedCallbackPhase = {
    Stringify: 1,
    BeforeStream: 2,
    Stream: 3
  };
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8", setDefaultContentType = (contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, createResponseInstance = (body, init) => new Response(body, init), Context = class {
  #rawRequest;
  #req;
  env = {};
  #var;
  finalized = false;
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx)
      return this.#executionCtx;
    else
      throw Error("This context has no FetchEvent");
  }
  get executionCtx() {
    if (this.#executionCtx)
      return this.#executionCtx;
    else
      throw Error("This context has no ExecutionContext");
  }
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers });
  }
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type")
          continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies)
            _res.headers.append("set-cookie", cookie);
        } else
          _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  setLayout = (layout) => this.#layout = layout;
  getLayout = () => this.#layout;
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
  header = (name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed)
      this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers;
    if (value === undefined)
      headers.delete(name);
    else if (options?.append)
      headers.append(name, value);
    else
      headers.set(name, value);
  };
  status = (status) => {
    this.#status = status;
  };
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map;
    this.#var.set(key, value);
  };
  get = (key) => {
    return this.#var ? this.#var.get(key) : undefined;
  };
  get var() {
    if (!this.#var)
      return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers;
      for (const [key, value] of new Headers(arg.headers))
        if (key === "set-cookie")
          responseHeaders.append(key, value);
        else
          responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers)
          if (++count > 1 || typeof headers[k] !== "string") {
            responseHeaders = new Headers;
            break;
          }
      }
      if (responseHeaders)
        for (const k in headers) {
          const v = headers[k];
          if (typeof v === "string")
            responseHeaders.set(k, v);
          else {
            responseHeaders.delete(k);
            for (const v2 of v)
              responseHeaders.append(k, v2);
          }
        }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = (...args) => this.#newResponse(...args);
  body = (data, arg, headers) => this.#newResponse(data, arg, headers);
  text = (text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
  };
  json = (object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  };
  html = (html, arg, headers) => {
    const res = (html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers));
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  };
  redirect = (location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  };
  notFound = () => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  };
};
var init_context = __esm(() => {
  init_request();
  init_html();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/compose.js
var compose = (middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index)
        throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else
        handler = i === middleware.length && next || undefined;
      if (handler)
        try {
          res = await handler(context, () => dispatch(i + 1));
        } catch (err) {
          if (err instanceof Error && onError) {
            context.error = err;
            res = await onError(err, context);
            isError = true;
          } else
            throw err;
        }
      else if (context.finalized === false && onNotFound)
        res = await onNotFound(context);
      if (res && (context.finalized === false || isError))
        context.res = res;
      return context;
    }
  };
};
var init_compose = () => {};

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/helper/route/index.js
var matchedRoutes = (c) => c.req[GET_MATCH_RESULT][0].map(([[, route]]) => route), routePath = (c, index) => matchedRoutes(c).at(index ?? c.req.routeIndex)?.path ?? "";
var init_route = __esm(() => {
  init_constants();
  init_url();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router.js
var METHODS, MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.", UnsupportedPathError;
var init_router = __esm(() => {
  METHODS = [
    "get",
    "post",
    "put",
    "delete",
    "options",
    "patch",
    "query"
  ];
  UnsupportedPathError = class extends Error {
  };
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";
var init_constants2 = () => {};

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/utils/mount.js
var countTrailingSlashes = (path) => {
  let index = path.length;
  while (index > 0 && path.charCodeAt(index - 1) === 47)
    index--;
  return path.length - index;
}, getPathPrefixLength = (c, pathPrefix, routePath) => {
  if (!/[:*]/.test(pathPrefix))
    return pathPrefix.length;
  const path = c.req.path;
  const matchResult = c.req[GET_MATCH_RESULT];
  const paramNames = /* @__PURE__ */ new Set;
  let length = 0;
  for (const part of splitRoutingPath(pathPrefix)) {
    if (part[0] === ":" && part.endsWith("}?"))
      throw new Error(`mount(): Optional regular expression parameters are not supported in "${routePath}".`);
    const pattern = getPattern(part);
    if (pattern && pattern !== "*") {
      const name = pattern[1];
      if (paramNames.has(name))
        throw new Error(`mount(): Duplicate path parameter "${name}" in "${routePath}".`);
      paramNames.add(name);
    }
    if (pattern && pattern !== "*" && pattern[2] !== true) {
      const value = matchResult.length === 2 ? matchResult[1][matchResult[0][c.req.routeIndex][1][pattern[1]]] : matchResult[0][c.req.routeIndex][1][pattern[1]];
      length += value.length + 1;
    } else if (pattern || part.endsWith("*")) {
      const end = path.indexOf("/", length + 1);
      length = end === -1 ? path.length : end;
    } else
      length += part.length + 1;
  }
  return length;
}, createMountedRequest = (c, pathPrefix, routePath) => {
  if (/[^/]\*$/.test(routePath))
    throw new Error(`mount(): Wildcard must follow "/" in "${routePath}".`);
  const prefixLength = getPathPrefixLength(c, pathPrefix, routePath);
  const path = c.req.path.slice(prefixLength) || "/";
  if (prefixLength > c.req.path.length || path[0] !== "/" || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(path))
    throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawUrl = c.req.raw.url;
  if (/^[^/?#]*\/\/[^/?#\\]*[?#\\]/.test(rawUrl))
    throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawPathEnd = rawUrl.search(/[?#]/);
  const rawTrailingSlashes = countTrailingSlashes(rawPathEnd === -1 ? rawUrl : rawUrl.slice(0, rawPathEnd));
  if (rawTrailingSlashes > 1 && countTrailingSlashes(c.req.path) === rawTrailingSlashes - 1)
    throw new HTTPException(400, { message: "Invalid mounted path" });
  const url = new URL(rawUrl);
  url.pathname = path.replace(/[\\\t\n\r]/g, encodeURIComponent);
  if (path.includes("%")) {
    let decoded;
    try {
      decoded = decodeURI(path);
    } catch {}
    if (decoded === undefined) {
      if (tryDecode(url.pathname, (value) => decodeURI(value.replace(/%25/g, "%2525"))) !== path)
        throw new HTTPException(400, { message: "Invalid mounted path" });
    }
  }
  return new Request(url, c.req.raw);
};
var init_mount = __esm(() => {
  init_http_exception();
  init_constants();
  init_url();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/hono-base.js
var notFoundHandler = (c) => {
  return c.text("404 Not Found", 404);
}, errorHandler = (err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, Hono = class Hono {
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string")
          this.#path = args1;
        else
          this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers)
            this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string")
        this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  route(path, app) {
    const subApp = this.basePath(path);
    app.routes.map((r) => {
      let handler;
      if (app.errorHandler === errorHandler)
        handler = r.handler;
      else {
        handler = async (c, next) => (await compose([], app.errorHandler)(c, () => r.handler(c, next))).res;
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  onError = (handler) => {
    this.errorHandler = handler;
    return this;
  };
  notFound = (handler) => {
    this.#notFoundHandler = handler;
    return this;
  };
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function")
        optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false)
          replaceRequest = (request) => request;
        else
          replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options = optionHandler(c);
      return Array.isArray(options) ? options : [options];
    } : (c) => {
      let executionContext = undefined;
      try {
        executionContext = c.executionCtx;
      } catch {}
      return [c.env, executionContext];
    };
    const defaultReplaceRequest = (c) => {
      const mountedRoutePath = routePath(c);
      return createMountedRequest(c, mountedRoutePath.replace(/\/?\*$/, ""), mountedRoutePath);
    };
    const handler = async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res)
        return res;
      await next();
    };
    this.#addRoute("ALL", mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== undefined ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error)
      return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD")
      return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized)
          throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request)
      return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  };
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, undefined, event.request.method));
    });
  };
};
var init_hono_base = __esm(() => {
  init_compose();
  init_url();
  init_context();
  init_route();
  init_router();
  init_constants2();
  init_mount();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/utils.js
var createNullObject = () => Object.create(null);
var init_utils = () => {};

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/reg-exp-router/matcher.js
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match = (method, path) => {
    const matcher = matchers[method] || matchers["ALL"];
    const staticMatch = matcher[2][path];
    if (staticMatch)
      return staticMatch;
    const match = path.match(matcher[0]);
    if (!match)
      return [[], emptyParam];
    const index = match.indexOf("", 1);
    return [matcher[1][index], match];
  };
  this.match = match;
  return match(method, path);
}
var emptyParam;
var init_matcher = __esm(() => {
  init_router();
  emptyParam = [];
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/reg-exp-router/node.js
function compareKey(a, b) {
  if (a.length === 1)
    return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1)
    return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)")
    return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)")
    return -1;
  if (a === "[^/]+")
    return 1;
  else if (b === "[^/]+")
    return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
var LABEL_REG_EXP_STR = "[^/]+", ONLY_WILDCARD_REG_EXP_STR = "[^]*", TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)", PATH_ERROR, regExpMetaChars, Node = class Node {
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, keys) {
    let node = this;
    for (let i = 0, len = tokens.length;i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (new RegExp(regexpStr).test(""))
            throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr))
            throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr))
            throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && regexpStr !== "(?:|/[^]*)") {
            for (const k in node.#children)
              if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && k !== "(?:|/[^]*)")
                throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node;
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children)
            if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)")
              throw PATH_ERROR;
          nextNode = node.#children[token] = new Node;
        }
      }
      node = nextNode;
    }
    if (node.#index !== undefined)
      throw PATH_ERROR;
    node.#index = index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1)
      strList.unshift(`#${this.#index}`);
    if (strList.length === 0)
      return "";
    if (strList.length === 1)
      return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};
var init_node = __esm(() => {
  init_utils();
  PATH_ERROR = Symbol();
  regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
  #context = { varIndex: 0 };
  #root = new Node;
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0;; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced)
        break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1;i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1;j >= 0; j--)
        if (tokens[j].indexOf(mark) !== -1) {
          tokens[j] = tokens[j].replace(mark, groups[i][1]);
          break;
        }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "")
      return [
        /^$/,
        [],
        []
      ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== undefined) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== undefined) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};
var init_trie = __esm(() => {
  init_utils();
  init_node();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0;i < last; i++)
    if (wildcard[i] !== target[i])
      return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
var RegExpRouter = class {
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers)
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie;
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths)
        this.#insertPath(method, p);
    }
    if (path === "/*")
      path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path of paths)
      for (const m of methods) {
        if (!tries[m].paths[path])
          this.#insertPath(m, path);
        handlers[m].push([handler, path]);
      }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers))
      matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = undefined;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index, , keys] = trie.paths[path];
      const indexes = [...own[path]];
      for (const p of wildcards)
        if (p !== path && covers(trie.paths[p][2], keys))
          indexes.push(...own[p]);
      const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index === -1) {
        const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else
        handlerData[index] = data;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};
var init_router2 = __esm(() => {
  init_url();
  init_router();
  init_utils();
  init_matcher();
  init_node();
  init_trie();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes)
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes)
      throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (;i < len; i++) {
      const router = routers[i];
      try {
        for (let i = 0, len = routes.length;i < len; i++)
          router.add(...routes[i]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError)
          continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = undefined;
      break;
    }
    if (i === len)
      throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1)
      throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};
var init_router3 = __esm(() => {
  init_router();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/trie-router/node.js
var emptyParams, order = 0, Node2 = class Node {
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set;
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === undefined && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node;
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam)
        possibleKeys.add(pattern[1]);
    }
    const methodMap = createNullObject();
    methodMap[method] = {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    };
    curNode.#methods.push(methodMap);
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length;i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i = 0, len = handlerSet.possibleKeys.length;i < len; i++) {
          const key = handlerSet.possibleKeys[i];
          handlerSet.params[key] = params?.[key] && !i ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0;i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length;j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"])
              this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else
            tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true)
            continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0;p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name))
                params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"])
                this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name))
              params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"])
                this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1])
      handlerSets.sort((a, b) => {
        return a.score - b.score;
      });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};
var init_node2 = __esm(() => {
  init_url();
  init_router();
  init_utils();
  emptyParams = createNullObject();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  name = "TrieRouter";
  #node = new Node2;
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path])
      this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};
var init_router4 = __esm(() => {
  init_url();
  init_node2();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/router/trie-router/index.js
var init_trie_router = __esm(() => {
  init_router4();
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/hono.js
var Hono2;
var init_hono = __esm(() => {
  init_hono_base();
  init_router2();
  init_router3();
  init_router4();
  init_trie_router();
  Hono2 = class extends Hono {
    constructor(options = {}) {
      super(options);
      this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter, new TrieRouter] });
    }
  };
});

// ../../node_modules/.bun/hono@4.13.23/node_modules/hono/dist/index.js
var init_dist = __esm(() => {
  init_context();
  init_hono();
});

// src/repositories/osm/summary.ts
function getSummary(osm_type, osm_id) {
  const params = [
    osm_type,
    osm_id,
    osm_type,
    osm_id,
    osm_type,
    osm_id,
    osm_type,
    osm_id
  ];
  const summary = getSummaryStatement.get(...params);
  return Response.json({
    subject: { type: osm_type, id: osm_id },
    rating: {
      average: summary.ratings_average,
      count: summary.ratings_count
    },
    bookmarks: {
      count: summary.bookmarks_count
    },
    comments: {
      count: summary.comments_count
    },
    ticks: {
      count: summary.ticks_count
    }
  });
}
var getSummaryStatement;
var init_summary = __esm(() => {
  init_client();
  getSummaryStatement = db.prepare(`
  WITH
    ranked_ratings AS (
      SELECT
        rating,
        author,
        ROW_NUMBER() OVER (
          PARTITION BY author
          ORDER BY created_at DESC, uri DESC
        ) AS position
      FROM ratings
      WHERE osm_type = ? AND osm_id = ?
    ),
    effective_ratings AS (
      SELECT rating, author
      FROM ranked_ratings
      WHERE position = 1
    ),
    rating_stats AS (
      SELECT AVG(rating) AS average, COUNT(*) AS count
      FROM effective_ratings
    ),
    bookmark_stats AS (
      SELECT COUNT(*) AS count
      FROM bookmarks
      WHERE osm_type = ? AND osm_id = ?
    ),
    comment_stats AS (
      SELECT COUNT(*) AS count
      FROM comments
      WHERE osm_type = ? AND osm_id = ?
    ),
    tick_stats AS (
      SELECT COUNT(*) AS count
      FROM ticks
      WHERE osm_type = ? AND osm_id = ?
    )
  SELECT
    rating_stats.average AS ratings_average,
    rating_stats.count AS ratings_count,
    bookmark_stats.count AS bookmarks_count,
    comment_stats.count AS comments_count,
    tick_stats.count AS ticks_count
  FROM rating_stats, bookmark_stats, comment_stats, tick_stats;
`);
});

// src/api/routes/osm/summary.ts
var ratings, summary_default;
var init_summary2 = __esm(() => {
  init_dist();
  init_summary();
  ratings = new Hono2;
  ratings.get("/osm/:osm_type/:osm_id", async (c) => {
    const { osm_type, osm_id } = c.req.param();
    return getSummary(osm_type, parseInt(osm_id));
  });
  summary_default = ratings;
});

// ../common/src/helpers.ts
function getAtUriRecordCreatedAt(uri) {
  const parts = uri.split("/");
  const [scheme, separator, authority, collection, rkey] = parts;
  if (parts.length !== 5 || scheme !== "at:" || separator !== "" || !authority || !collection || !rkey || !/^[2-7][234567abcdefghijklmnopqrstuvwxyz]{12}$/.test(rkey)) {
    return;
  }
  const alphabet = "234567abcdefghijklmnopqrstuvwxyz";
  let tid = 0n;
  for (const char of rkey) {
    tid = tid * 32n + BigInt(alphabet.indexOf(char));
  }
  const timestampMs = Number((tid >> 10n) / 1000n);
  const date = new Date(timestampMs);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

// ../common/src/overpass.ts
var init_overpass = () => {};

// ../common/src/atproto/types.ts
var ATTEMPT_STYLES;
var init_types = __esm(() => {
  ATTEMPT_STYLES = new Set(["hangdog", "bailed"]);
});
// ../common/src/atproto/recovery.ts
var init_recovery = () => {};

// ../common/src/atproto/index.ts
var init_atproto = __esm(() => {
  init_types();
  init_recovery();
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/abort.js
function throwIfAborted(signal) {
  if (!signal)
    return;
  if (typeof signal.throwIfAborted === "function") {
    signal.throwIfAborted();
    return;
  }
  if (signal.aborted)
    throw getAbortReason(signal);
}
function getAbortReason(signal) {
  if ("reason" in signal)
    return signal.reason;
  return buildAbortReason();
}
function buildAbortReason(message = "Aborted", name = "AbortError") {
  if (typeof DOMException !== "function") {
    return Object.assign(new Error(message), { name });
  }
  return new DOMException(message, name);
}

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/headers.js
async function buildXrpcRequestHeaders({ service, labelers, appLabelers, headers: headersInit }) {
  const headers = new Headers(typeof headersInit === "function" ? await headersInit() : headersInit);
  if (service !== undefined) {
    if (service === null) {
      headers.delete("atproto-proxy");
    } else {
      headers.set("atproto-proxy", service);
    }
  }
  const combinedLabelers = new Set;
  if (appLabelers) {
    for (const labeler of appLabelers) {
      combinedLabelers.add(`${labeler};redact`);
    }
  }
  if (labelers) {
    for (const labeler of labelers) {
      combinedLabelers.add(labeler);
    }
  }
  if (labelers !== null) {
    const headersLabelers = headers.get("atproto-accept-labelers");
    if (headersLabelers) {
      for (const labeler of headersLabelers.split(",").map(trim).filter(Boolean)) {
        if (labeler)
          combinedLabelers.add(labeler);
      }
    }
  }
  if (combinedLabelers.size > 0) {
    headers.set("atproto-accept-labelers", Array.from(combinedLabelers).join(", "));
  } else {
    headers.delete("atproto-accept-labelers");
  }
  return headers;
}
function mergeHeaders(defaultHeaders, requestHeaders) {
  const result = new Headers(defaultHeaders);
  if (!requestHeaders)
    return result;
  const overrides = requestHeaders instanceof Headers ? requestHeaders : new Headers(requestHeaders);
  for (const [key, value] of overrides.entries()) {
    result.set(key, value);
  }
  return result;
}
function trim(value) {
  return value.trim();
}

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/agent.js
function isAgent(value) {
  return typeof value === "object" && value !== null && "fetchHandler" in value && typeof value.fetchHandler === "function" && (!("did" in value) || value.did === undefined || typeof value.did === "string") && (!("websocketHandler" in value) || value.websocketHandler === undefined || typeof value.websocketHandler === "function");
}
function buildAgent(options) {
  if (typeof options === "function") {
    return { did: undefined, fetchHandler: options };
  }
  const config = typeof options === "string" || options instanceof URL ? { did: undefined, service: options } : options;
  if ("fetchHandler" in config) {
    if (isAgent(config))
      return config;
    throw new TypeError("fetchHandler must not be provided when using AgentConfig");
  }
  const { did, service, fetch: fetch2 = globalThis.fetch, headers: defaultHeaders, websocket } = config;
  if (typeof fetch2 !== "function") {
    throw new TypeError("fetch() is not available in this environment");
  }
  return {
    get did() {
      return did;
    },
    async fetchHandler(path, init) {
      const headers = defaultHeaders != null && init.headers != null ? mergeHeaders(defaultHeaders, init.headers) : defaultHeaders || init.headers;
      return fetch2(new URL(path, service), headers !== init.headers ? { ...init, headers } : init);
    },
    websocketHandler: websocket ? function(path, options) {
      const headers = defaultHeaders != null && options.headers != null ? mergeHeaders(defaultHeaders, options.headers) : defaultHeaders || options.headers;
      return websocket(async () => toWebSocketUrl(await path(), service), {
        ...options,
        headers
      });
    } : undefined
  };
}
function toWebSocketUrl(path, service) {
  const url = new URL(path, service);
  switch (url.protocol) {
    case "https:":
      url.protocol = "wss:";
      return url;
    case "http:":
      url.protocol = "ws:";
      return url;
    case "wss:":
    case "ws:":
      return url;
    default:
      throw new TypeError(`Unsupported protocol "${url.protocol}" for an XRPC subscription`);
  }
}
var init_agent = () => {};

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/polyfill.js
var init_polyfill = __esm(() => {
  Symbol.dispose ??= Symbol.for("nodejs.dispose");
  Symbol.asyncDispose ??= Symbol.for("nodejs.asyncDispose");
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/bytes.js
function equals(aa, bb) {
  if (aa === bb) {
    return true;
  }
  if (aa.byteLength !== bb.byteLength) {
    return false;
  }
  for (let ii = 0;ii < aa.byteLength; ii++) {
    if (aa[ii] !== bb[ii]) {
      return false;
    }
  }
  return true;
}
function coerce(o) {
  if (o instanceof Uint8Array && o.constructor.name === "Uint8Array") {
    return o;
  }
  if (o instanceof ArrayBuffer) {
    return new Uint8Array(o);
  }
  if (ArrayBuffer.isView(o)) {
    return new Uint8Array(o.buffer, o.byteOffset, o.byteLength);
  }
  throw new Error("Unknown type, must be binary type");
}
var empty;
var init_bytes = __esm(() => {
  empty = new Uint8Array(0);
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/vendor/base-x.js
function base(ALPHABET, name) {
  if (ALPHABET.length >= 255) {
    throw new TypeError("Alphabet too long");
  }
  var BASE_MAP = new Uint8Array(256);
  for (var j = 0;j < BASE_MAP.length; j++) {
    BASE_MAP[j] = 255;
  }
  for (var i = 0;i < ALPHABET.length; i++) {
    var x = ALPHABET.charAt(i);
    var xc = x.charCodeAt(0);
    if (BASE_MAP[xc] !== 255) {
      throw new TypeError(x + " is ambiguous");
    }
    BASE_MAP[xc] = i;
  }
  var BASE = ALPHABET.length;
  var LEADER = ALPHABET.charAt(0);
  var FACTOR = Math.log(BASE) / Math.log(256);
  var iFACTOR = Math.log(256) / Math.log(BASE);
  function encode(source) {
    if (source instanceof Uint8Array)
      ;
    else if (ArrayBuffer.isView(source)) {
      source = new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
    } else if (Array.isArray(source)) {
      source = Uint8Array.from(source);
    }
    if (!(source instanceof Uint8Array)) {
      throw new TypeError("Expected Uint8Array");
    }
    if (source.length === 0) {
      return "";
    }
    var zeroes = 0;
    var length = 0;
    var pbegin = 0;
    var pend = source.length;
    while (pbegin !== pend && source[pbegin] === 0) {
      pbegin++;
      zeroes++;
    }
    var size = (pend - pbegin) * iFACTOR + 1 >>> 0;
    var b58 = new Uint8Array(size);
    while (pbegin !== pend) {
      var carry = source[pbegin];
      var i = 0;
      for (var it1 = size - 1;(carry !== 0 || i < length) && it1 !== -1; it1--, i++) {
        carry += 256 * b58[it1] >>> 0;
        b58[it1] = carry % BASE >>> 0;
        carry = carry / BASE >>> 0;
      }
      if (carry !== 0) {
        throw new Error("Non-zero carry");
      }
      length = i;
      pbegin++;
    }
    var it2 = size - length;
    while (it2 !== size && b58[it2] === 0) {
      it2++;
    }
    var str = LEADER.repeat(zeroes);
    for (;it2 < size; ++it2) {
      str += ALPHABET.charAt(b58[it2]);
    }
    return str;
  }
  function decodeUnsafe(source) {
    if (typeof source !== "string") {
      throw new TypeError("Expected String");
    }
    if (source.length === 0) {
      return new Uint8Array;
    }
    var psz = 0;
    if (source[psz] === " ") {
      return;
    }
    var zeroes = 0;
    var length = 0;
    while (source[psz] === LEADER) {
      zeroes++;
      psz++;
    }
    var size = (source.length - psz) * FACTOR + 1 >>> 0;
    var b256 = new Uint8Array(size);
    while (source[psz]) {
      var carry = BASE_MAP[source.charCodeAt(psz)];
      if (carry === 255) {
        return;
      }
      var i = 0;
      for (var it3 = size - 1;(carry !== 0 || i < length) && it3 !== -1; it3--, i++) {
        carry += BASE * b256[it3] >>> 0;
        b256[it3] = carry % 256 >>> 0;
        carry = carry / 256 >>> 0;
      }
      if (carry !== 0) {
        throw new Error("Non-zero carry");
      }
      length = i;
      psz++;
    }
    if (source[psz] === " ") {
      return;
    }
    var it4 = size - length;
    while (it4 !== size && b256[it4] === 0) {
      it4++;
    }
    var vch = new Uint8Array(zeroes + (size - it4));
    var j = zeroes;
    while (it4 !== size) {
      vch[j++] = b256[it4++];
    }
    return vch;
  }
  function decode(string) {
    var buffer = decodeUnsafe(string);
    if (buffer) {
      return buffer;
    }
    throw new Error(`Non-${name} character`);
  }
  return {
    encode,
    decodeUnsafe,
    decode
  };
}
var src, _brrp__multiformats_scope_baseX, base_x_default;
var init_base_x = __esm(() => {
  src = base;
  _brrp__multiformats_scope_baseX = src;
  base_x_default = _brrp__multiformats_scope_baseX;
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/bases/base.js
class Encoder {
  name;
  prefix;
  baseEncode;
  constructor(name, prefix, baseEncode) {
    this.name = name;
    this.prefix = prefix;
    this.baseEncode = baseEncode;
  }
  encode(bytes) {
    if (bytes instanceof Uint8Array) {
      return `${this.prefix}${this.baseEncode(bytes)}`;
    } else {
      throw Error("Unknown type, must be binary type");
    }
  }
}

class Decoder {
  name;
  prefix;
  baseDecode;
  prefixCodePoint;
  constructor(name, prefix, baseDecode) {
    this.name = name;
    this.prefix = prefix;
    const prefixCodePoint = prefix.codePointAt(0);
    if (prefixCodePoint === undefined) {
      throw new Error("Invalid prefix character");
    }
    this.prefixCodePoint = prefixCodePoint;
    this.baseDecode = baseDecode;
  }
  decode(text) {
    if (typeof text === "string") {
      if (text.codePointAt(0) !== this.prefixCodePoint) {
        throw Error(`Unable to decode multibase string ${JSON.stringify(text)}, ${this.name} decoder only supports inputs prefixed with ${this.prefix}`);
      }
      return this.baseDecode(text.slice(this.prefix.length));
    } else {
      throw Error("Can only multibase decode strings");
    }
  }
  or(decoder) {
    return or(this, decoder);
  }
}

class ComposedDecoder {
  decoders;
  constructor(decoders) {
    this.decoders = decoders;
  }
  or(decoder) {
    return or(this, decoder);
  }
  decode(input) {
    const prefix = input[0];
    const decoder = this.decoders[prefix];
    if (decoder != null) {
      return decoder.decode(input);
    } else {
      throw RangeError(`Unable to decode multibase string ${JSON.stringify(input)}, only inputs prefixed with ${Object.keys(this.decoders)} are supported`);
    }
  }
}
function or(left, right) {
  return new ComposedDecoder({
    ...left.decoders ?? { [left.prefix]: left },
    ...right.decoders ?? { [right.prefix]: right }
  });
}

class Codec {
  name;
  prefix;
  baseEncode;
  baseDecode;
  encoder;
  decoder;
  constructor(name, prefix, baseEncode, baseDecode) {
    this.name = name;
    this.prefix = prefix;
    this.baseEncode = baseEncode;
    this.baseDecode = baseDecode;
    this.encoder = new Encoder(name, prefix, baseEncode);
    this.decoder = new Decoder(name, prefix, baseDecode);
  }
  encode(input) {
    return this.encoder.encode(input);
  }
  decode(input) {
    return this.decoder.decode(input);
  }
}
function from({ name, prefix, encode, decode }) {
  return new Codec(name, prefix, encode, decode);
}
function baseX({ name, prefix, alphabet }) {
  const { encode, decode } = base_x_default(alphabet, name);
  return from({
    prefix,
    name,
    encode,
    decode: (text) => coerce(decode(text))
  });
}
function decode(string, alphabetIdx, bitsPerChar, name) {
  let end = string.length;
  while (string[end - 1] === "=") {
    --end;
  }
  const out = new Uint8Array(end * bitsPerChar / 8 | 0);
  let bits = 0;
  let buffer = 0;
  let written = 0;
  for (let i = 0;i < end; ++i) {
    const value = alphabetIdx[string[i]];
    if (value === undefined) {
      throw new SyntaxError(`Non-${name} character`);
    }
    buffer = buffer << bitsPerChar | value;
    bits += bitsPerChar;
    if (bits >= 8) {
      bits -= 8;
      out[written++] = 255 & buffer >> bits;
    }
  }
  if (bits >= bitsPerChar || (255 & buffer << 8 - bits) !== 0) {
    throw new SyntaxError("Unexpected end of data");
  }
  return out;
}
function encode(data, alphabet, bitsPerChar) {
  const pad = alphabet[alphabet.length - 1] === "=";
  const mask = (1 << bitsPerChar) - 1;
  let out = "";
  let bits = 0;
  let buffer = 0;
  for (let i = 0;i < data.length; ++i) {
    buffer = buffer << 8 | data[i];
    bits += 8;
    while (bits > bitsPerChar) {
      bits -= bitsPerChar;
      out += alphabet[mask & buffer >> bits];
    }
  }
  if (bits !== 0) {
    out += alphabet[mask & buffer << bitsPerChar - bits];
  }
  if (pad) {
    while ((out.length * bitsPerChar & 7) !== 0) {
      out += "=";
    }
  }
  return out;
}
function createAlphabetIdx(alphabet) {
  const alphabetIdx = {};
  for (let i = 0;i < alphabet.length; ++i) {
    alphabetIdx[alphabet[i]] = i;
  }
  return alphabetIdx;
}
function rfc4648({ name, prefix, bitsPerChar, alphabet }) {
  const alphabetIdx = createAlphabetIdx(alphabet);
  return from({
    prefix,
    name,
    encode(input) {
      return encode(input, alphabet, bitsPerChar);
    },
    decode(input) {
      return decode(input, alphabetIdx, bitsPerChar, name);
    }
  });
}
var init_base = __esm(() => {
  init_bytes();
  init_base_x();
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/bases/base32.js
var base32, base32upper, base32pad, base32padupper, base32hex, base32hexupper, base32hexpad, base32hexpadupper, base32z;
var init_base32 = __esm(() => {
  init_base();
  base32 = rfc4648({
    prefix: "b",
    name: "base32",
    alphabet: "abcdefghijklmnopqrstuvwxyz234567",
    bitsPerChar: 5
  });
  base32upper = rfc4648({
    prefix: "B",
    name: "base32upper",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",
    bitsPerChar: 5
  });
  base32pad = rfc4648({
    prefix: "c",
    name: "base32pad",
    alphabet: "abcdefghijklmnopqrstuvwxyz234567=",
    bitsPerChar: 5
  });
  base32padupper = rfc4648({
    prefix: "C",
    name: "base32padupper",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567=",
    bitsPerChar: 5
  });
  base32hex = rfc4648({
    prefix: "v",
    name: "base32hex",
    alphabet: "0123456789abcdefghijklmnopqrstuv",
    bitsPerChar: 5
  });
  base32hexupper = rfc4648({
    prefix: "V",
    name: "base32hexupper",
    alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV",
    bitsPerChar: 5
  });
  base32hexpad = rfc4648({
    prefix: "t",
    name: "base32hexpad",
    alphabet: "0123456789abcdefghijklmnopqrstuv=",
    bitsPerChar: 5
  });
  base32hexpadupper = rfc4648({
    prefix: "T",
    name: "base32hexpadupper",
    alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV=",
    bitsPerChar: 5
  });
  base32z = rfc4648({
    prefix: "h",
    name: "base32z",
    alphabet: "ybndrfg8ejkmcpqxot1uwisza345h769",
    bitsPerChar: 5
  });
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/bases/base36.js
var base36, base36upper;
var init_base36 = __esm(() => {
  init_base();
  base36 = baseX({
    prefix: "k",
    name: "base36",
    alphabet: "0123456789abcdefghijklmnopqrstuvwxyz"
  });
  base36upper = baseX({
    prefix: "K",
    name: "base36upper",
    alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
  });
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/bases/base58.js
var base58btc, base58flickr;
var init_base58 = __esm(() => {
  init_base();
  base58btc = baseX({
    name: "base58btc",
    prefix: "z",
    alphabet: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
  });
  base58flickr = baseX({
    name: "base58flickr",
    prefix: "Z",
    alphabet: "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"
  });
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/vendor/varint.js
function encode2(num, out, offset) {
  out = out || [];
  offset = offset || 0;
  var oldOffset = offset;
  while (num >= INT) {
    out[offset++] = num & 255 | MSB;
    num /= 128;
  }
  while (num & MSBALL) {
    out[offset++] = num & 255 | MSB;
    num >>>= 7;
  }
  out[offset] = num | 0;
  encode2.bytes = offset - oldOffset + 1;
  return out;
}
function read(buf, offset) {
  var res = 0, offset = offset || 0, shift = 0, counter = offset, b, l = buf.length;
  do {
    if (counter >= l) {
      read.bytes = 0;
      throw new RangeError("Could not decode varint");
    }
    b = buf[counter++];
    res += shift < 28 ? (b & REST$1) << shift : (b & REST$1) * Math.pow(2, shift);
    shift += 7;
  } while (b >= MSB$1);
  read.bytes = counter - offset;
  return res;
}
var encode_1, MSB = 128, REST = 127, MSBALL, INT, decode2, MSB$1 = 128, REST$1 = 127, N1, N2, N3, N4, N5, N6, N7, N8, N9, length = function(value) {
  return value < N1 ? 1 : value < N2 ? 2 : value < N3 ? 3 : value < N4 ? 4 : value < N5 ? 5 : value < N6 ? 6 : value < N7 ? 7 : value < N8 ? 8 : value < N9 ? 9 : 10;
}, varint, _brrp_varint, varint_default;
var init_varint = __esm(() => {
  encode_1 = encode2;
  MSBALL = ~REST;
  INT = Math.pow(2, 31);
  decode2 = read;
  N1 = Math.pow(2, 7);
  N2 = Math.pow(2, 14);
  N3 = Math.pow(2, 21);
  N4 = Math.pow(2, 28);
  N5 = Math.pow(2, 35);
  N6 = Math.pow(2, 42);
  N7 = Math.pow(2, 49);
  N8 = Math.pow(2, 56);
  N9 = Math.pow(2, 63);
  varint = {
    encode: encode_1,
    decode: decode2,
    encodingLength: length
  };
  _brrp_varint = varint;
  varint_default = _brrp_varint;
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/varint.js
function decode3(data, offset = 0) {
  const code = varint_default.decode(data, offset);
  return [code, varint_default.decode.bytes];
}
function encodeTo(int, target, offset = 0) {
  varint_default.encode(int, target, offset);
  return target;
}
function encodingLength(int) {
  return varint_default.encodingLength(int);
}
var init_varint2 = __esm(() => {
  init_varint();
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/hashes/digest.js
function create(code, digest) {
  const size = digest.byteLength;
  const sizeOffset = encodingLength(code);
  const digestOffset = sizeOffset + encodingLength(size);
  const bytes = new Uint8Array(digestOffset + size);
  encodeTo(code, bytes, 0);
  encodeTo(size, bytes, sizeOffset);
  bytes.set(digest, digestOffset);
  return new Digest(code, size, digest, bytes);
}
function decode4(multihash) {
  const bytes = coerce(multihash);
  const [code, sizeOffset] = decode3(bytes);
  const [size, digestOffset] = decode3(bytes.subarray(sizeOffset));
  const digest = bytes.subarray(sizeOffset + digestOffset);
  if (digest.byteLength !== size) {
    throw new Error("Incorrect length");
  }
  return new Digest(code, size, digest, bytes);
}
function equals2(a, b) {
  if (a === b) {
    return true;
  } else {
    const data = b;
    return a.code === data.code && a.size === data.size && data.bytes instanceof Uint8Array && equals(a.bytes, data.bytes);
  }
}

class Digest {
  code;
  size;
  digest;
  bytes;
  constructor(code, size, digest, bytes) {
    this.code = code;
    this.size = size;
    this.digest = digest;
    this.bytes = bytes;
  }
}
var init_digest = __esm(() => {
  init_bytes();
  init_varint2();
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/link/interface.js
var init_interface = () => {};

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/cid.js
function format(link, base) {
  const { bytes, version } = link;
  switch (version) {
    case 0:
      return toStringV0(bytes, baseCache(link), base ?? base58btc.encoder);
    default:
      return toStringV1(bytes, baseCache(link), base ?? base32.encoder);
  }
}
function baseCache(cid) {
  const baseCache = cache.get(cid);
  if (baseCache == null) {
    const baseCache = new Map;
    cache.set(cid, baseCache);
    return baseCache;
  }
  return baseCache;
}
function parseCIDtoBytes(source, base) {
  switch (source[0]) {
    case "Q": {
      const decoder = base ?? base58btc;
      return [
        base58btc.prefix,
        decoder.decode(`${base58btc.prefix}${source}`)
      ];
    }
    case base58btc.prefix: {
      const decoder = base ?? base58btc;
      return [base58btc.prefix, decoder.decode(source)];
    }
    case base32.prefix: {
      const decoder = base ?? base32;
      return [base32.prefix, decoder.decode(source)];
    }
    case base36.prefix: {
      const decoder = base ?? base36;
      return [base36.prefix, decoder.decode(source)];
    }
    default: {
      if (base == null) {
        throw Error("To parse non base32, base36 or base58btc encoded CID multibase decoder must be provided");
      }
      return [source[0], base.decode(source)];
    }
  }
}
function toStringV0(bytes, cache, base) {
  const { prefix } = base;
  if (prefix !== base58btc.prefix) {
    throw Error(`Cannot string encode V0 in ${base.name} encoding`);
  }
  const cid = cache.get(prefix);
  if (cid == null) {
    const cid = base.encode(bytes).slice(1);
    cache.set(prefix, cid);
    return cid;
  } else {
    return cid;
  }
}
function toStringV1(bytes, cache, base) {
  const { prefix } = base;
  const cid = cache.get(prefix);
  if (cid == null) {
    const cid = base.encode(bytes);
    cache.set(prefix, cid);
    return cid;
  } else {
    return cid;
  }
}
function encodeCID(version, code, multihash) {
  const codeOffset = encodingLength(version);
  const hashOffset = codeOffset + encodingLength(code);
  const bytes = new Uint8Array(hashOffset + multihash.byteLength);
  encodeTo(version, bytes, 0);
  encodeTo(code, bytes, codeOffset);
  bytes.set(multihash, hashOffset);
  return bytes;
}
var cache, CID, DAG_PB_CODE = 112, SHA_256_CODE = 18, cidSymbol;
var init_cid = __esm(() => {
  init_base32();
  init_base36();
  init_base58();
  init_bytes();
  init_digest();
  init_varint2();
  init_interface();
  cache = new WeakMap;
  CID = class CID {
    code;
    version;
    multihash;
    bytes;
    "/";
    constructor(version, code, multihash, bytes) {
      this.code = code;
      this.version = version;
      this.multihash = multihash;
      this.bytes = bytes;
      this["/"] = bytes;
    }
    get asCID() {
      return this;
    }
    get byteOffset() {
      return this.bytes.byteOffset;
    }
    get byteLength() {
      return this.bytes.byteLength;
    }
    toV0() {
      switch (this.version) {
        case 0: {
          return this;
        }
        case 1: {
          const { code, multihash } = this;
          if (code !== DAG_PB_CODE) {
            throw new Error("Cannot convert a non dag-pb CID to CIDv0");
          }
          if (multihash.code !== SHA_256_CODE) {
            throw new Error("Cannot convert non sha2-256 multihash CID to CIDv0");
          }
          return CID.createV0(multihash);
        }
        default: {
          throw Error(`Can not convert CID version ${this.version} to version 0. This is a bug please report`);
        }
      }
    }
    toV1() {
      switch (this.version) {
        case 0: {
          const { code, digest } = this.multihash;
          const multihash = create(code, digest);
          return CID.createV1(this.code, multihash);
        }
        case 1: {
          return this;
        }
        default: {
          throw Error(`Can not convert CID version ${this.version} to version 1. This is a bug please report`);
        }
      }
    }
    equals(other) {
      return CID.equals(this, other);
    }
    static equals(self, other) {
      const unknown = other;
      return unknown != null && self.code === unknown.code && self.version === unknown.version && equals2(self.multihash, unknown.multihash);
    }
    toString(base) {
      return format(this, base);
    }
    toJSON() {
      return { "/": format(this) };
    }
    link() {
      return this;
    }
    [Symbol.toStringTag] = "CID";
    [Symbol.for("nodejs.util.inspect.custom")]() {
      return `CID(${this.toString()})`;
    }
    static asCID(input) {
      if (input == null) {
        return null;
      }
      const value = input;
      if (value instanceof CID) {
        return value;
      } else if (value["/"] != null && value["/"] === value.bytes || value.asCID === value) {
        const { version, code, multihash, bytes } = value;
        return new CID(version, code, multihash, bytes ?? encodeCID(version, code, multihash.bytes));
      } else if (value[cidSymbol] === true) {
        const { version, multihash, code } = value;
        const digest = decode4(multihash);
        return CID.create(version, code, digest);
      } else {
        return null;
      }
    }
    static create(version, code, digest) {
      if (typeof code !== "number") {
        throw new Error("String codecs are no longer supported");
      }
      if (!(digest.bytes instanceof Uint8Array)) {
        throw new Error("Invalid digest");
      }
      switch (version) {
        case 0: {
          if (code !== DAG_PB_CODE) {
            throw new Error(`Version 0 CID must use dag-pb (code: ${DAG_PB_CODE}) block encoding`);
          } else {
            return new CID(version, code, digest, digest.bytes);
          }
        }
        case 1: {
          const bytes = encodeCID(version, code, digest.bytes);
          return new CID(version, code, digest, bytes);
        }
        default: {
          throw new Error("Invalid version");
        }
      }
    }
    static createV0(digest) {
      return CID.create(0, DAG_PB_CODE, digest);
    }
    static createV1(code, digest) {
      return CID.create(1, code, digest);
    }
    static decode(bytes) {
      const [cid, remainder] = CID.decodeFirst(bytes);
      if (remainder.length !== 0) {
        throw new Error("Incorrect length");
      }
      return cid;
    }
    static decodeFirst(bytes) {
      const specs = CID.inspectBytes(bytes);
      const prefixSize = specs.size - specs.multihashSize;
      const multihashBytes = coerce(bytes.subarray(prefixSize, prefixSize + specs.multihashSize));
      if (multihashBytes.byteLength !== specs.multihashSize) {
        throw new Error("Incorrect length");
      }
      const digestBytes = multihashBytes.subarray(specs.multihashSize - specs.digestSize);
      const digest = new Digest(specs.multihashCode, specs.digestSize, digestBytes, multihashBytes);
      const cid = specs.version === 0 ? CID.createV0(digest) : CID.createV1(specs.codec, digest);
      return [cid, bytes.subarray(specs.size)];
    }
    static inspectBytes(initialBytes) {
      let offset = 0;
      const next = () => {
        const [i, length] = decode3(initialBytes.subarray(offset));
        offset += length;
        return i;
      };
      let version = next();
      let codec = DAG_PB_CODE;
      if (version === 18) {
        version = 0;
        offset = 0;
      } else {
        codec = next();
      }
      if (version !== 0 && version !== 1) {
        throw new RangeError(`Invalid CID version ${version}`);
      }
      const prefixSize = offset;
      const multihashCode = next();
      const digestSize = next();
      const size = offset + digestSize;
      const multihashSize = size - prefixSize;
      return { version, codec, multihashCode, digestSize, multihashSize, size };
    }
    static parse(source, base) {
      const [prefix, bytes] = parseCIDtoBytes(source, base);
      const cid = CID.decode(bytes);
      if (cid.version === 0 && source[0] !== "Q") {
        throw Error("Version 0 CID string must not include multibase prefix");
      }
      baseCache(cid).set(prefix, source);
      return cid;
    }
  };
  cidSymbol = Symbol.for("@ipld/js-cid/CID");
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/hashes/hasher.js
function from2({ name, code, encode, minDigestLength, maxDigestLength }) {
  return new Hasher(name, code, encode, minDigestLength, maxDigestLength);
}

class Hasher {
  name;
  code;
  encode;
  minDigestLength;
  maxDigestLength;
  constructor(name, code, encode, minDigestLength, maxDigestLength) {
    this.name = name;
    this.code = code;
    this.encode = encode;
    this.minDigestLength = minDigestLength ?? DEFAULT_MIN_DIGEST_LENGTH;
    this.maxDigestLength = maxDigestLength;
  }
  digest(input, options) {
    if (options?.truncate != null) {
      if (options.truncate < this.minDigestLength) {
        throw new Error(`Invalid truncate option, must be greater than or equal to ${this.minDigestLength}`);
      }
      if (this.maxDigestLength != null && options.truncate > this.maxDigestLength) {
        throw new Error(`Invalid truncate option, must be less than or equal to ${this.maxDigestLength}`);
      }
    }
    if (input instanceof Uint8Array) {
      const result = this.encode(input);
      if (result instanceof Uint8Array) {
        return createDigest(result, this.code, options?.truncate);
      }
      return result.then((digest) => createDigest(digest, this.code, options?.truncate));
    } else {
      throw Error("Unknown type, must be binary type");
    }
  }
}
function createDigest(digest, code, truncate) {
  if (truncate != null && truncate !== digest.byteLength) {
    if (truncate > digest.byteLength) {
      throw new Error(`Invalid truncate option, must be less than or equal to ${digest.byteLength}`);
    }
    digest = digest.subarray(0, truncate);
  }
  return create(code, digest);
}
var DEFAULT_MIN_DIGEST_LENGTH = 20;
var init_hasher = __esm(() => {
  init_digest();
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/hashes/sha2.js
import crypto2 from "crypto";
var sha2562, sha512;
var init_sha2 = __esm(() => {
  init_bytes();
  init_hasher();
  sha2562 = from2({
    name: "sha2-256",
    code: 18,
    encode: (input) => coerce(crypto2.createHash("sha256").update(input).digest())
  });
  sha512 = from2({
    name: "sha2-512",
    code: 19,
    encode: (input) => coerce(crypto2.createHash("sha512").update(input).digest())
  });
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/lib/util.js
function isUint8(val) {
  return Number.isInteger(val) && val >= 0 && val < 256;
}

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/object.js
function isObject(input) {
  return input != null && typeof input === "object";
}
function isPlainObject(input) {
  return isObject(input) && isPlainProto(input);
}
function isPlainProto(input) {
  const proto = Object.getPrototypeOf(input);
  if (proto === null)
    return true;
  return (proto === ObjectProto || Object.getPrototypeOf(proto) === null) && ObjectToString.call(input) === "[object Object]";
}
var ObjectProto, ObjectToString;
var init_object = __esm(() => {
  ObjectProto = Object.prototype;
  ObjectToString = Object.prototype.toString;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/lib/nodejs-buffer.js
var BUFFER, useBuffer, NodeJSBuffer, isNodeJSBuffer;
var init_nodejs_buffer = __esm(() => {
  BUFFER = /* @__PURE__ */ (() => "Bu" + "f".repeat(2) + "er")();
  useBuffer = globalThis.process != null && !globalThis.process.browser && typeof globalThis[BUFFER] === "function" && typeof globalThis[BUFFER].isBuffer === "function";
  NodeJSBuffer = useBuffer ? globalThis[BUFFER] : null;
  isNodeJSBuffer = NodeJSBuffer ? NodeJSBuffer.isBuffer : (_) => false;
});

// ../../node_modules/.bun/multiformats@13.4.2/node_modules/multiformats/dist/src/bases/base64.js
var base64, base64pad, base64url, base64urlpad;
var init_base64 = __esm(() => {
  init_base();
  base64 = rfc4648({
    prefix: "m",
    name: "base64",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    bitsPerChar: 6
  });
  base64pad = rfc4648({
    prefix: "M",
    name: "base64pad",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
    bitsPerChar: 6
  });
  base64url = rfc4648({
    prefix: "u",
    name: "base64url",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
    bitsPerChar: 6
  });
  base64urlpad = rfc4648({
    prefix: "U",
    name: "base64urlpad",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=",
    bitsPerChar: 6
  });
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/uint8array-from-base64.js
function fromBase64Ponyfill(b64, alphabet = "base64") {
  const isPadded = b64.endsWith("=");
  const base = alphabet === "base64url" ? isPadded ? base64urlpad : base64url : isPadded ? base64pad : base64;
  const bytes = base.decoder.decode(`${base.prefix}${b64}`);
  verifyBase64ForBytes(b64, bytes);
  return bytes;
}
function verifyBase64ForBytes(b64, bytes) {
  const paddingCount = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  const trimmedLength = b64.length - paddingCount;
  const expectedByteLength = Math.floor(trimmedLength * 3 / 4);
  if (bytes.length !== expectedByteLength) {
    throw new Error("Invalid base64 string");
  }
  const expectedB64Length = bytes.length / 3 * 4;
  const expectedPaddingCount = expectedB64Length % 4 === 0 ? 0 : 4 - expectedB64Length % 4;
  const expectedFullB64Length = expectedB64Length + expectedPaddingCount;
  if (b64.length > expectedFullB64Length) {
    throw new Error("Invalid base64 string");
  }
  for (let i = Math.ceil(expectedB64Length);i < b64.length - paddingCount; i++) {
    const code = b64.charCodeAt(i);
    if (!(code >= 65 && code <= 90) && !(code >= 97 && code <= 122) && !(code >= 48 && code <= 57) && code !== 43 && code !== 47) {
      throw new Error("Invalid base64 string");
    }
  }
}
var Buffer, fromBase64Native, fromBase64Node;
var init_uint8array_from_base64 = __esm(() => {
  init_base64();
  init_nodejs_buffer();
  Buffer = NodeJSBuffer;
  fromBase64Native = typeof Uint8Array.fromBase64 === "function" ? function fromBase64Native(b64, alphabet = "base64") {
    return Uint8Array.fromBase64(b64, {
      alphabet,
      lastChunkHandling: "loose"
    });
  } : null;
  fromBase64Node = Buffer ? function fromBase64Node(b64, alphabet = "base64") {
    const bytes = Buffer.from(b64, alphabet);
    verifyBase64ForBytes(b64, bytes);
    return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  } : null;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/uint8array-to-base64.js
function toBase64Ponyfill(bytes, alphabet = "base64") {
  const codec = alphabet === "base64url" ? base64url : base64;
  return codec.encoder.encode(bytes).slice(codec.prefix.length);
}
var Buffer2, toBase64Native, toBase64Node;
var init_uint8array_to_base64 = __esm(() => {
  init_base64();
  init_nodejs_buffer();
  Buffer2 = NodeJSBuffer;
  toBase64Native = typeof Uint8Array.prototype.toBase64 === "function" ? function toBase64Native(bytes, alphabet = "base64") {
    return bytes.toBase64({ alphabet, omitPadding: true });
  } : null;
  toBase64Node = Buffer2 ? function toBase64Node(bytes, alphabet = "base64") {
    const buffer = bytes instanceof Buffer2 ? bytes : Buffer2.from(bytes);
    const b64 = buffer.toString(alphabet);
    return b64.charCodeAt(b64.length - 1) === 61 ? b64.charCodeAt(b64.length - 2) === 61 ? b64.slice(0, -2) : b64.slice(0, -1) : b64;
  } : null;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/uint8array.js
function ui8Equals(a, b) {
  if (a.byteLength !== b.byteLength) {
    return false;
  }
  for (let i = 0;i < a.byteLength; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}
var toBase64, fromBase64;
var init_uint8array = __esm(() => {
  init_uint8array_from_base64();
  init_uint8array_to_base64();
  toBase64 = toBase64Native ?? toBase64Node ?? toBase64Ponyfill;
  fromBase64 = fromBase64Native ?? fromBase64Node ?? fromBase64Ponyfill;
  if (toBase64 === toBase64Ponyfill || fromBase64 === fromBase64Ponyfill) {}
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/cid.js
function isRawCid(cid) {
  return cid.version === 1 && cid.code === RAW_DATA_CODEC;
}
function isDaslCid(cid) {
  return cid.version === 1 && (cid.code === RAW_DATA_CODEC || cid.code === CBOR_DATA_CODEC) && cid.multihash.code === SHA256_HASH_CODE && cid.multihash.digest.byteLength === 32;
}
function isCborCid(cid) {
  return cid.code === CBOR_DATA_CODEC && isDaslCid(cid);
}
function checkCid(cid, options) {
  switch (options?.flavor) {
    case undefined:
      return true;
    case "cbor":
      return isCborCid(cid);
    case "dasl":
      return isDaslCid(cid);
    case "raw":
      return isRawCid(cid);
    default:
      throw new TypeError(`Unknown CID flavor: ${options?.flavor}`);
  }
}
function isCid(value, options) {
  return isCidImplementation(value) && checkCid(value, options);
}
function ifCid(value, options) {
  if (isCid(value, options))
    return value;
  return null;
}
function asCid(value, options) {
  if (isCid(value, options))
    return value;
  throw new Error(`Invalid ${options?.flavor ? `${options.flavor} CID` : "CID"} "${value}"`);
}
function decodeCid(cidBytes, options) {
  const cid = CID.decode(cidBytes);
  return asCid(cid, options);
}
function parseCid(input, options) {
  if (input.length > MAX_CID_STRING_LENGTH) {
    throw new Error(`CID string too long (${input.length} > ${MAX_CID_STRING_LENGTH})`);
  }
  const cid = CID.parse(input);
  return asCid(cid, options);
}
function validateCidString(input, options) {
  return parseCidSafe(input, options)?.toString() === input;
}
function parseCidSafe(input, options) {
  try {
    return parseCid(input, options);
  } catch {
    return null;
  }
}
function createCid(code, multihashCode, digest) {
  const cid = CID.createV1(code, create(multihashCode, digest));
  return cid;
}
function isCidImplementation(value) {
  if (CID.asCID(value)) {
    return value.bytes != null;
  } else {
    try {
      if (!isObject(value))
        return false;
      const val = value;
      if (val.version !== 0 && val.version !== 1)
        return false;
      if (!isUint8(val.code))
        return false;
      if (!isObject(val.multihash))
        return false;
      const mh = val.multihash;
      if (!isUint8(mh.code))
        return false;
      if (!(mh.digest instanceof Uint8Array))
        return false;
      if (!(val.bytes instanceof Uint8Array))
        return false;
      if (val.bytes[0] !== val.version)
        return false;
      if (val.bytes[1] !== val.code)
        return false;
      if (val.bytes[2] !== mh.code)
        return false;
      if (val.bytes[3] !== mh.digest.length)
        return false;
      if (val.bytes.length !== 4 + mh.digest.length)
        return false;
      if (!ui8Equals(val.bytes.subarray(4), mh.digest))
        return false;
      if (typeof val.equals !== "function")
        return false;
      if (val.equals(val) !== true)
        return false;
      return true;
    } catch {
      return false;
    }
  }
}
var CBOR_DATA_CODEC = 113, RAW_DATA_CODEC = 85, SHA256_HASH_CODE, SHA512_HASH_CODE, MAX_CID_STRING_LENGTH = 128;
var init_cid2 = __esm(() => {
  init_cid();
  init_digest();
  init_sha2();
  init_object();
  init_uint8array();
  SHA256_HASH_CODE = sha2562.code;
  SHA512_HASH_CODE = sha512.code;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/blob.js
function getBlobSize(blob) {
  if ("$type" in blob && blob.size >= 0)
    return blob.size;
  return;
}
function isTypedBlobRef(input, options) {
  if (!isPlainObject(input)) {
    return false;
  }
  if (input?.$type !== "blob") {
    return false;
  }
  const { mimeType, size, ref } = input;
  if (typeof mimeType !== "string" || !mimeType.includes("/")) {
    return false;
  }
  if (size === -1 && options?.strict === false) {} else if (!isSafeInteger(size) || size < 0) {
    return false;
  }
  if (typeof ref !== "object" || ref === null) {
    return false;
  }
  for (const key in input) {
    if (key !== "$type" && key !== "mimeType" && key !== "ref" && key !== "size") {
      return false;
    }
  }
  const cid = ifCid(ref, options?.strict === false ? undefined : STRICT_CID_CHECK_OPTIONS);
  if (!cid) {
    return false;
  }
  return true;
}
function isLegacyBlobRef(input, options) {
  if (!isPlainObject(input)) {
    return false;
  }
  const { cid, mimeType } = input;
  if (typeof cid !== "string") {
    return false;
  }
  if (typeof mimeType !== "string" || mimeType.length === 0) {
    return false;
  }
  for (const key in input) {
    if (key !== "cid" && key !== "mimeType") {
      return false;
    }
  }
  if (!validateCidString(cid, options?.strict === false ? undefined : STRICT_CID_CHECK_OPTIONS)) {
    return false;
  }
  return true;
}
var STRICT_CID_CHECK_OPTIONS, isSafeInteger;
var init_blob = __esm(() => {
  init_cid2();
  init_object();
  STRICT_CID_CHECK_OPTIONS = { flavor: "raw" };
  isSafeInteger = Number.isSafeInteger;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/lex-equals.js
var init_lex_equals = () => {};

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/lex-error.js
var LexError;
var init_lex_error = __esm(() => {
  LexError = class LexError extends Error {
    constructor(error, message, options) {
      super(message, options);
      this.error = error;
      this.name = "LexError";
    }
    toString() {
      return `${this.name}: [${this.error}] ${this.message}`;
    }
    toJSON() {
      const { error, message } = this;
      return { error, message: message || undefined };
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/lex.js
function isLexScalar(value) {
  switch (typeof value) {
    case "object":
      return value === null || value instanceof Uint8Array || isCid(value);
    case "string":
    case "boolean":
      return true;
    case "number":
      if (Number.isInteger(value))
        return true;
    default:
      return false;
  }
}
var init_lex = __esm(() => {
  init_cid2();
});

// ../../node_modules/.bun/unicode-segmenter@0.14.5/node_modules/unicode-segmenter/core.js
function decodeUnicodeData(data, cats = "") {
  let buf = [], nums = data.split(",").map((s) => s ? parseInt(s, 36) : 0), n = 0;
  for (let i = 0;i < nums.length; i++)
    i % 2 ? buf.push([n, n + nums[i], cats ? parseInt(cats[i >> 1], 36) : 0]) : n = nums[i];
  return buf;
}
function findUnicodeRangeIndex(cp, ranges, lo = 0, hi = ranges.length - 1) {
  while (lo <= hi) {
    let mid = lo + hi >>> 1, range = ranges[mid];
    if (cp < range[0])
      hi = mid - 1;
    else if (cp > range[1])
      lo = mid + 1;
    else
      return mid;
  }
  return -1;
}

// ../../node_modules/.bun/unicode-segmenter@0.14.5/node_modules/unicode-segmenter/_grapheme_data.js
var grapheme_ranges;
var init__grapheme_data = __esm(() => {
  grapheme_ranges = decodeUnicodeData(",9,a,,b,1,d,,e,h,3j,w,4p,,4t,,4u,,lc,33,w3,6,13l,18,14v,,14x,1,150,1,153,,16o,5,174,a,17g,,18r,k,19s,,1cm,6,1ct,,1cv,5,1d3,1,1d6,3,1e7,,1e9,,1f4,q,1ie,a,1kb,8,1kt,,1li,3,1ln,8,1lx,2,1m1,4,1nd,2,1ow,1,1p3,8,1qi,n,1r6,,1r7,v,1s3,,1tm,,1tn,,1to,,1tq,2,1tt,7,1u1,3,1u5,,1u6,1,1u9,6,1uq,1,1vl,,1vm,1,1x8,,1xa,,1xb,1,1xd,3,1xj,1,1xn,1,1xp,,1xz,,1ya,1,1z2,,1z5,1,1z7,,20s,,20u,2,20x,1,213,1,217,2,21d,,228,1,22d,,22p,1,22r,,24c,,24e,2,24h,4,24n,1,24p,,24r,1,24t,,25e,1,262,5,269,,26a,1,27w,,27y,1,280,,281,3,287,1,28b,1,28d,,28l,2,28y,1,29u,,2bi,,2bj,,2bk,,2bl,1,2bq,2,2bu,2,2bx,,2c7,,2dc,,2dd,2,2dg,,2f0,,2f2,2,2f5,3,2fa,2,2fe,3,2fp,1,2g2,1,2gx,,2gy,1,2ik,,2im,,2in,1,2ip,,2iq,,2ir,1,2iu,2,2iy,3,2j9,1,2jm,1,2k3,,2kg,1,2ki,1,2m3,1,2m6,,2m7,1,2m9,3,2me,2,2mi,2,2ml,,2mm,,2mv,,2n6,1,2o1,,2o2,1,2q2,,2q7,,2q8,1,2qa,2,2qe,,2qg,6,2qn,,2r6,1,2sx,,2sz,,2t0,6,2tj,7,2wh,,2wj,,2wk,8,2x4,6,2zc,1,305,,307,,309,,30e,1,31t,d,327,,328,4,32e,1,32l,a,32x,z,346,,371,3,375,,376,5,37d,1,37f,1,37h,1,386,1,388,1,38e,2,38x,3,39e,,39g,,39h,1,39p,,3a5,,3cw,2n,3fk,1z,3hk,2f,3tp,2,4k2,3,4ky,2,4lu,1,4mq,1,4ok,1,4om,,4on,6,4ou,7,4p2,,4p3,1,4p5,a,4pp,,4qz,2,4r2,,4r3,,4ud,1,4vd,,4yo,2,4yr,3,4yv,1,4yx,2,4z4,1,4z6,,4z7,5,4zd,2,55j,1,55l,1,55n,,579,,57a,,57b,,57c,6,57k,,57m,,57p,7,57x,5,583,9,58f,,59s,u,5c0,3,5c4,,5dg,9,5dq,3,5du,2,5ez,8,5fk,1,5fm,,5gh,,5gi,3,5gm,1,5go,5,5ie,,5if,,5ig,1,5ii,2,5il,,5im,,5in,4,5k4,7,5kc,7,5kk,1,5km,1,5ow,2,5p0,c,5pd,,5pe,6,5pp,,5pw,,5pz,,5q0,1,5vk,1r,6bv,,6bw,,6bx,,6by,1,6co,6,6d8,,6dl,,6e8,f,6hc,w,6jm,,6k9,,6ms,5,6nd,1,6xm,1,6y0,,70o,,72n,,73d,a,73s,2,79e,,7fu,1,7g6,,7gg,,7i3,3,7i8,5,7if,b,7is,35,7m8,39,7pk,a,7pw,,7py,,7q5,,7q9,,7qg,,7qr,1,7r8,,7rb,,7rg,,7ri,,7rn,2,7rr,,7s3,4,7th,2,7tt,,7u8,,7un,,850,1,8hx,2,8ij,1,8k0,,8k5,,8vj,2,8zj,,928,v,wvj,3,wvo,9,wwu,1,wz4,1,x6q,,x6u,,x6z,,x7n,1,x7p,1,x7r,,x7w,,xa8,1,xbo,f,xc4,1,xcw,h,xdr,,xeu,7,xfr,a,xg2,,xg3,,xgg,s,xhc,2,xhf,,xir,,xis,1,xiu,3,xiy,1,xj0,1,xj2,1,xj4,,xk5,,xm1,5,xm7,1,xm9,1,xmb,1,xmd,1,xmr,,xn0,,xn1,,xoc,,xps,,xpu,2,xpz,1,xq6,1,xq9,,xrf,,xrg,1,xri,1,xrp,,xrq,,xyb,1,xyd,,xye,1,xyg,,xyh,1,xyk,,xyl,,1e68,f,1e74,f,1edb,,1ehq,1,1ek0,b,1eyl,,1f4w,,1f92,4,1gjl,2,1gjp,1,1gjw,3,1gl4,2,1glb,,1gpx,1,1h5w,3,1h7t,4,1hgr,1,1hj0,3,1hl2,a,1hmq,3,1hq8,,1hq9,,1hqa,,1hrs,e,1htc,,1htf,1,1htr,2,1htu,,1hv4,2,1hv7,3,1hvb,1,1hvd,1,1hvh,,1hvm,,1hvx,,1hxc,2,1hyf,4,1hyk,,1hyl,7,1hz9,1,1i0j,,1i0w,1,1i0y,,1i2b,2,1i2e,8,1i2n,,1i2o,,1i2q,1,1i2x,3,1i32,,1i33,,1i5o,2,1i5r,2,1i5u,1,1i5w,3,1i66,,1i69,,1ian,,1iao,2,1iar,7,1ibk,1,1ibm,1,1id7,1,1ida,,1idb,,1idc,,1idd,3,1idj,1,1idn,1,1idp,,1idz,,1iea,1,1iee,6,1ieo,4,1igo,,1igp,1,1igr,5,1igy,,1ih1,,1ih3,2,1ih6,,1ih8,1,1iha,2,1ihd,,1ihe,,1iht,1,1ik5,2,1ik8,7,1ikg,1,1iki,2,1ikl,,1ikm,,1ila,,1ink,,1inl,1,1inn,5,1int,,1inu,,1inv,1,1inx,,1iny,,1inz,1,1io1,,1io2,1,1iun,,1iuo,1,1iuq,3,1iuw,3,1iv0,1,1iv2,,1iv3,1,1ivw,1,1iy8,2,1iyb,7,1iyj,1,1iyl,,1iym,,1iyn,1,1j1n,,1j1o,,1j1p,,1j1q,1,1j1s,7,1j4t,,1j4u,,1j4v,,1j4y,3,1j52,,1j53,4,1jcc,2,1jcf,8,1jco,,1jcp,1,1jjk,,1jjl,4,1jjr,1,1jjv,3,1jjz,,1jk0,,1jk1,,1jk2,,1jk3,,1jo1,2,1jo4,3,1joa,1,1joc,3,1jog,,1jok,,1jpd,9,1jqr,5,1jqx,,1jqy,,1jqz,3,1jrb,,1jrl,5,1jrr,1,1jrt,2,1jt0,5,1jt6,c,1jtj,,1jtk,1,1k4v,,1k4w,6,1k54,5,1k5a,,1k5b,,1k7m,l,1k89,,1k8a,6,1k8h,,1k8i,1,1k8k,,1k8l,1,1kc1,5,1kca,,1kcc,1,1kcf,6,1kcm,,1kcn,,1kei,4,1keo,1,1ker,1,1ket,,1keu,,1kev,,1koj,1,1kol,1,1kow,1,1koy,,1koz,,1kqc,1,1kqe,4,1kqm,1,1kqo,2,1kre,,1ovk,f,1ow0,,1ow7,e,1xr2,b,1xre,2,1xrh,2,1zow,4,1zqo,6,206b,,206f,3,20jz,,20k1,1i,20lr,3,20o4,,20og,1,2ftp,1,2fts,3,2jgg,19,2jhs,m,2jxh,4,2jxp,5,2jxv,7,2jy3,7,2jyd,6,2jze,3,2k3m,2,2lmo,1i,2lob,1d,2lpx,,2lqc,,2lqz,4,2lr5,e,2mtc,6,2mtk,g,2mu3,6,2mub,1,2mue,4,2mxb,,2n1s,6,2nce,,2ne4,3,2nsc,3,2nzi,1,2ok0,6,2on8,6,2pz4,73,2q6l,2,2q7j,,2q98,5,2q9q,1,2qa6,,2qa9,9,2qb1,1k,2qcm,p,2qdd,e,2qe2,,2qen,,2qeq,8,2qf0,3,2qfd,c1,2qrf,4,2qrk,8t,2r0m,7d,2r9c,3j,2rg4,b,2rit,16,2rkc,3,2rm0,7,2rmi,5,2rns,7,2rou,29,2rrg,1a,2rss,9,2rt3,c8,2scg,sd,jny8,v,jnz4,2n,jo1s,3j,jo5c,6n,joc0,2rz", "262122424333333393233393339333333333393393b3b3b3b3b333b33b3bb33333b3b3333333b3b33bb3333b33b3bb33333b3bbb333b333b33333b3b3b3b3333b3b33b3bb39333b33b33b3b3b333b333333b3b333333b33b3b3333b3335dc333333b3b3b33323333b3bb3b33b3b3b3333b3333b3b333bb3b33b3b3b3b3b333b333b3323e2244234444444444444444444444444444444444444444443333333333b3b3bb33333b353b3b3b3b333b3b333b333333b3bb3b3b3bb333232333333333333333b3b3333bb3b393933b3b33bb3b393b3b3b3333b33b33b3bbb33b333b3333bb3933b3b3b333b3b3b3b3b33b3b3b33b3b3b33b3b33b33b3b3b33bb39b9b3b33b3b33b9333b393b3b33b33b3b3b3333393b3b3b33b39bb3b332333b333dd3b33332333323333333333333333333333344444444a44444434444444444444423232");
});

// ../../node_modules/.bun/unicode-segmenter@0.14.5/node_modules/unicode-segmenter/_incb_data.js
var consonant_ranges;
var init__incb_data = __esm(() => {
  consonant_ranges = decodeUnicodeData("1sl,10,1ug,7,1vc,7,1w5,j,1wq,6,1wy,,1x2,3,1y4,1,1y7,,1yo,1,239,j,23u,6,242,1,245,4,261,,26t,j,27e,6,27m,1,27p,4,28s,1,28v,,29d,,2dx,j,2ei,f,2fs,2,2l1,11");
});

// ../../node_modules/.bun/unicode-segmenter@0.14.5/node_modules/unicode-segmenter/grapheme.js
function* graphemeSegments(input) {
  let cp = input.codePointAt(0);
  if (cp == null)
    return;
  let cursor = cp <= BMP_MAX ? 1 : 2;
  let len = input.length;
  let catBefore = cat(cp);
  let catAfter = 0;
  let risCount = 0;
  let emoji = false;
  let consonant = false;
  let linker = false;
  let index = 0;
  let _catBegin = catBefore;
  let _hd = cp;
  while (cursor < len) {
    cp = input.codePointAt(cursor);
    catAfter = cat(cp);
    let boundary = true;
    if (catBefore === 1) {
      boundary = catAfter !== 6;
    } else if (catBefore === 2 || catBefore === 6) {
      boundary = true;
    } else if (catAfter === 1 || catAfter === 2 || catAfter === 6) {
      boundary = true;
    } else if (catAfter === 3 || catAfter === 14 || catAfter === 11) {
      boundary = false;
    } else if (catBefore === 9) {
      boundary = false;
    } else if (catBefore === 14 && catAfter === 4) {
      boundary = !emoji;
    } else if (catBefore === 10 && catAfter === 10) {
      boundary = risCount++ % 2 === 1;
    } else if (catBefore === 5) {
      boundary = !(catAfter === 5 || catAfter === 13 || catAfter === 7 || catAfter === 8);
    } else if ((catBefore === 7 || catBefore === 13) && (catAfter === 13 || catAfter === 12)) {
      boundary = false;
    } else if ((catBefore === 8 || catBefore === 12) && catAfter === 12) {
      boundary = false;
    } else if (catAfter === 0 && consonant && linker && isIndicConjunctConsonant(cp)) {
      boundary = false;
    }
    if (boundary) {
      yield {
        segment: input.slice(index, cursor),
        index,
        input,
        _hd,
        _catBegin,
        _catEnd: catBefore
      };
      emoji = false;
      risCount = 0;
      index = cursor;
      _catBegin = catAfter;
      _hd = cp;
    } else {
      if (catAfter === 14 && (catBefore === 3 || catBefore === 4)) {
        emoji = true;
      } else if (cp >= 2325) {
        if (!consonant && catBefore === 0) {
          consonant = isIndicConjunctConsonant(_hd);
        }
        if (consonant && catAfter === 3) {
          linker = linker || cp === 2381 || cp === 2509 || cp === 2637 || cp === 2765 || cp === 2893 || cp === 3149 || cp === 3405;
        } else {
          linker = false;
        }
      }
    }
    cursor += cp <= BMP_MAX ? 1 : 2;
    catBefore = catAfter;
  }
  if (index < len) {
    yield {
      segment: input.slice(index),
      index,
      input,
      _hd,
      _catBegin,
      _catEnd: catBefore
    };
  }
}
function countGraphemes(text) {
  let count = 0;
  for (let _ of graphemeSegments(text))
    count += 1;
  return count;
}
function cat(cp) {
  if (cp < SEG0_MIN) {
    if (cp >= 32)
      return 0;
    if (cp === 10)
      return 6;
    if (cp === 13)
      return 1;
    return 2;
  }
  if (cp <= SEG0_MAX) {
    let byte = SEG0[cp - SEG0_MIN >> 1];
    return cp & 1 ? byte >> 4 : byte & 15;
  }
  if (cp < SEG1_MIN) {
    if (cp < 12336)
      return cp >= 12330 ? 3 : 0;
    if (cp < 12443) {
      if (cp === 12336 || cp === 12349)
        return 4;
      return cp >= 12441 ? 3 : 0;
    }
    if (cp === 12951 || cp === 12953)
      return 4;
    return 0;
  }
  if (cp <= SEG1_MAX) {
    let byte = SEG1[cp - SEG1_MIN >> 1];
    return cp & 1 ? byte >> 4 : byte & 15;
  }
  if (cp <= 55203) {
    return (cp - 44032) % 28 === 0 ? 7 : 8;
  }
  if (cp <= 55295) {
    if (cp <= 55238)
      return cp >= 55216 ? 13 : 0;
    return cp >= 55243 ? 12 : 0;
  }
  if (cp < 65024) {
    return cp === 64286 ? 3 : 0;
  }
  let idx = findUnicodeRangeIndex(cp, grapheme_ranges, SEG_CURSOR);
  return idx < 0 ? 0 : grapheme_ranges[idx][2];
}
function isIndicConjunctConsonant(cp) {
  return findUnicodeRangeIndex(cp, consonant_ranges) >= 0;
}
var BMP_MAX = 65535, SEG0, SEG0_MIN = 128, SEG0_MAX = 12287, SEG1, SEG1_MIN = 40960, SEG1_MAX = 44031, SEG_CURSOR;
var init_grapheme = __esm(() => {
  init__grapheme_data();
  init__incb_data();
  SEG0 = new Uint8Array(6080);
  SEG1 = new Uint8Array(1536);
  SEG_CURSOR = (() => {
    let cursor = 0;
    while (true) {
      let [start, end, cat] = grapheme_ranges[cursor];
      if (start > SEG1_MAX)
        break;
      cursor++;
      if (end < SEG0_MIN || start > SEG0_MAX && end < SEG1_MIN)
        continue;
      for (let cp = start;cp <= end; cp++) {
        let seg, idx = 0;
        if (cp <= SEG0_MAX) {
          seg = SEG0;
          idx = cp - SEG0_MIN >> 1;
        } else {
          seg = SEG1;
          idx = cp - SEG1_MIN >> 1;
        }
        seg[idx] = cp & 1 ? seg[idx] & 15 | cat << 4 : seg[idx] & 240 | cat;
      }
    }
    return cursor;
  })();
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/utf8-grapheme-len.js
function graphemeLenPonyfill(str) {
  return countGraphemes(str);
}
var segmenter, graphemeLenNative;
var init_utf8_grapheme_len = __esm(() => {
  init_grapheme();
  segmenter = "Segmenter" in Intl && typeof Intl.Segmenter === "function" ? /* @__PURE__ */ new Intl.Segmenter : null;
  graphemeLenNative = segmenter ? function graphemeLenNative(str) {
    let length = 0;
    for (const _ of segmenter.segment(str))
      length++;
    return length;
  } : null;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/utf8-len.js
function utf8LenCompute(string) {
  let len = string.length;
  let code;
  for (let i = 0;i < string.length; i += 1) {
    code = string.charCodeAt(i);
    if (code <= 127) {} else if (code <= 2047) {
      len += 1;
    } else {
      len += 2;
      if (code >= 55296 && code <= 56319) {
        code = string.charCodeAt(i + 1);
        if (code >= 56320 && code <= 57343) {
          i++;
        }
      }
    }
  }
  return len;
}
var utf8LenNode;
var init_utf8_len = __esm(() => {
  init_nodejs_buffer();
  utf8LenNode = NodeJSBuffer ? function utf8LenNode(string) {
    return NodeJSBuffer.byteLength(string, "utf8");
  } : null;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/utf8-well-formed.js
function isWellFormedPonyfill(str) {
  for (let i = 0;i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 55296 || code > 57343)
      continue;
    if (code <= 56319) {
      const next = str.charCodeAt(i + 1);
      if (next >= 56320 && next <= 57343) {
        i++;
        continue;
      }
    }
    return false;
  }
  return true;
}
var loneSurrogate, isWellFormedRegExp;
var init_utf8_well_formed = __esm(() => {
  loneSurrogate = /* @__PURE__ */ (() => {
    try {
      return new RegExp("\\p{Cs}", "u");
    } catch {
      return null;
    }
  })();
  isWellFormedRegExp = loneSurrogate ? function isWellFormedRegExp(str) {
    return !loneSurrogate.test(str);
  } : null;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/utf8.js
var graphemeLen, utf8Len, isWellFormedString;
var init_utf8 = __esm(() => {
  init_utf8_grapheme_len();
  init_utf8_len();
  init_utf8_well_formed();
  graphemeLen = graphemeLenNative ?? graphemeLenPonyfill;
  if (graphemeLen === graphemeLenPonyfill) {}
  utf8Len = utf8LenNode ?? utf8LenCompute;
  isWellFormedString = isWellFormedRegExp ?? isWellFormedPonyfill;
});

// ../../node_modules/.bun/@atproto+lex-data@0.1.11/node_modules/@atproto/lex-data/dist/index.js
var init_dist2 = __esm(() => {
  init_blob();
  init_cid2();
  init_lex_equals();
  init_lex_error();
  init_lex();
  init_object();
  init_uint8array();
  init_utf8();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/$type.js
function $type(nsid, hash) {
  return hash === "main" ? nsid : `${nsid}#${hash}`;
}
function $typed(value, $type) {
  return value.$type === $type ? value : { ...value, $type };
}

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/did.js
function ensureValidDidRegex(input) {
  if (!DID_REGEX.test(input)) {
    throw new InvalidDidError("DID didn't validate via regex");
  }
  if (input.length > 2048) {
    throw new InvalidDidError("DID is too long (2048 chars max)");
  }
}
function isValidDid(input) {
  return typeof input === "string" && input.length <= 2048 && DID_REGEX.test(input);
}
var DID_REGEX, InvalidDidError;
var init_did = __esm(() => {
  DID_REGEX = /^did:[a-z]+:[a-zA-Z0-9._:%-]*[a-zA-Z0-9._-]$/;
  InvalidDidError = class InvalidDidError extends Error {
  };
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/handle.js
function ensureValidHandleRegex(input) {
  if (input.length > 253) {
    throw new InvalidHandleError("Handle is too long (253 chars max)");
  }
  if (!HANDLE_REGEX.test(input)) {
    throw new InvalidHandleError("Handle didn't validate via regex");
  }
}
function isValidHandle(input) {
  return typeof input === "string" && input.length <= 253 && HANDLE_REGEX.test(input);
}
var HANDLE_REGEX, InvalidHandleError;
var init_handle = __esm(() => {
  HANDLE_REGEX = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
  InvalidHandleError = class InvalidHandleError extends Error {
  };
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/at-identifier.js
function assertAtIdentifierString(input) {
  try {
    if (!input || typeof input !== "string") {
      throw new TypeError("Identifier must be a non-empty string");
    } else if (input.startsWith("did:")) {
      ensureValidDidRegex(input);
    } else {
      ensureValidHandleRegex(input);
    }
  } catch (cause) {
    throw new InvalidHandleError("Invalid DID or handle", { cause });
  }
}
function isAtIdentifierString(input) {
  if (!input || typeof input !== "string") {
    return false;
  } else if (input.startsWith("did:")) {
    return isValidDid(input);
  } else {
    return isValidHandle(input);
  }
}
var init_at_identifier = __esm(() => {
  init_did();
  init_handle();
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/lib/result.js
function success(value) {
  return { success: true, value };
}
function failure(message) {
  return { success: false, message };
}

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/nsid.js
function isValidNsid(input) {
  return typeof input === "string" && validateNsidRegex(input).success;
}
function validateNsidRegex(value) {
  if (value.length > 253 + 1 + 63) {
    return failure("NSID is too long (317 chars max)");
  }
  if (value.length < 5 || !/^[a-zA-Z](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?:\.[a-zA-Z](?:[a-zA-Z0-9]{0,62})?)$/.test(value)) {
    return failure("NSID didn't validate via regex");
  }
  return success(value);
}
var init_nsid = () => {};

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/recordkey.js
function isValidRecordKey(input) {
  return typeof input === "string" && input.length >= RECORD_KEY_MIN_LENGTH && input.length <= RECORD_KEY_MAX_LENGTH && RECORD_KEY_REGEX.test(input) && !RECORD_KEY_INVALID_VALUES.has(input);
}
var RECORD_KEY_MAX_LENGTH = 512, RECORD_KEY_MIN_LENGTH = 1, RECORD_KEY_INVALID_VALUES, RECORD_KEY_REGEX;
var init_recordkey = __esm(() => {
  RECORD_KEY_INVALID_VALUES = new Set([".", ".."]);
  RECORD_KEY_REGEX = /^[a-zA-Z0-9_~.:-]{1,512}$/;
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/aturi_validation.js
function isAtUriString(input, options) {
  return parseAtUriString(input, options).success;
}
function parseAtUriString(input, options) {
  if (typeof input !== "string") {
    return failure("ATURI must be a string");
  }
  if (input.length > 8192) {
    return failure("ATURI exceeds maximum length");
  }
  const invalidChar = input.match(INVALID_CHAR_REGEXP);
  if (invalidChar) {
    return failure("Disallowed characters in ATURI (ASCII)");
  }
  const match = input.match(AT_URI_REGEXP);
  const groups = match?.groups;
  if (!groups) {
    if (options?.detailed) {
      if (!input.startsWith("at://")) {
        return failure('ATURI must start with "at://"');
      }
      if (input.includes(" ")) {
        return failure("ATURI can not contain spaces");
      }
      if (input.includes("//", 5)) {
        return failure("ATURI can not have empty path segments");
      }
      const pathStart = input.indexOf("/", 5);
      if (pathStart !== -1) {
        const fragmentIndex = input.indexOf("#");
        const pathEnd = fragmentIndex !== -1 ? fragmentIndex : input.length;
        const secondSlash = input.indexOf("/", pathStart + 1);
        if (secondSlash !== -1 && secondSlash !== pathEnd - 1) {
          return failure("ATURI can not have more than two path segments");
        }
      }
    }
    return failure("ATURI does not match expected format");
  }
  if (!isAtIdentifierString(groups.authority)) {
    return failure("ATURI has invalid authority");
  }
  if (groups.collection != null && !isValidNsid(groups.collection)) {
    return failure("ATURI has invalid collection");
  }
  if (groups.hash != null) {
    const result = parseJsonPointer(groups.hash, options);
    if (result.success) {
      groups.hash = result.value;
    } else {
      return failure(`ATURI has invalid fragment (${result.message})`);
    }
  }
  if (options?.strict !== false) {
    if (groups.trailingSlash != null) {
      return failure("ATURI can not have a trailing slash");
    }
    if (groups.query != null) {
      return failure("ATURI query part is not allowed");
    }
    if (groups.rkey != null && !isValidRecordKey(groups.rkey)) {
      return failure("ATURI has invalid record key");
    }
  }
  return success(groups);
}
function parseJsonPointer(value, options) {
  if (!BASIC_JSON_POINTER_REGEXP.test(value)) {
    return failure("Invalid JSON pointer");
  }
  const result = parsePercentEncoding(value);
  if (!result.success && options?.strict === false) {
    return success(value);
  }
  return result;
}
function parsePercentEncoding(value) {
  try {
    return success(decodeURIComponent(value));
  } catch {
    return failure("Invalid percent-encoding");
  }
}
var INVALID_CHAR_REGEXP, AT_URI_REGEXP, BASIC_JSON_POINTER_REGEXP;
var init_aturi_validation = __esm(() => {
  init_at_identifier();
  init_nsid();
  init_recordkey();
  INVALID_CHAR_REGEXP = /[^a-zA-Z0-9._~:@!$&'()*+,;=%/\\[\]#?-]/;
  AT_URI_REGEXP = /^(?<uri>at:\/\/(?<authority>[^/?#\s]+)(?:\/(?<collection>[^/?#\s]+)(?:\/(?<rkey>[^/?#\s]+))?)?(?<trailingSlash>\/)?)(?:\?(?<query>[^#\s]*))?(?:#(?<hash>[^\s]*))?$/;
  BASIC_JSON_POINTER_REGEXP = /^\/[a-zA-Z0-9._~:@!$&')(*+,;=%[\]/-]*$/;
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/aturi.js
var init_aturi = __esm(() => {
  init_at_identifier();
  init_did();
  init_nsid();
  init_recordkey();
  init_aturi_validation();
});

// ../../node_modules/.bun/iso-datestring-validator@2.2.2/node_modules/iso-datestring-validator/dist/index.js
var require_dist = __commonJS(function(exports) {
  (() => {
    var e = { d: (t, r) => {
      for (var n in r)
        e.o(r, n) && !e.o(t, n) && Object.defineProperty(t, n, { enumerable: true, get: r[n] });
    }, o: (e, t) => Object.prototype.hasOwnProperty.call(e, t), r: (e) => {
      typeof Symbol != "undefined" && Symbol.toStringTag && Object.defineProperty(e, Symbol.toStringTag, { value: "Module" }), Object.defineProperty(e, "__esModule", { value: true });
    } }, t = {};
    function r(e, t) {
      return t === undefined && (t = "-"), new RegExp("^(?!0{4}" + t + "0{2}" + t + "0{2})((?=[0-9]{4}" + t + "(((0[^2])|1[0-2])|02(?=" + t + "(([0-1][0-9])|2[0-8])))" + t + "[0-9]{2})|(?=((([13579][26])|([2468][048])|(0[48]))0{2})|([0-9]{2}((((0|[2468])[48])|[2468][048])|([13579][26])))" + t + "02" + t + "29))([0-9]{4})" + t + "(?!((0[469])|11)" + t + "31)((0[1,3-9]|1[0-2])|(02(?!" + t + "3)))" + t + "(0[1-9]|[1-2][0-9]|3[0-1])$").test(e);
    }
    function n(e) {
      var t = /\D/.exec(e);
      return t ? t[0] : "";
    }
    function i(e, t, r) {
      t === undefined && (t = ":"), r === undefined && (r = false);
      var i = new RegExp("^([0-1]|2(?=([0-3])|4" + t + "00))[0-9]" + t + "[0-5][0-9](" + t + "([0-5]|6(?=0))[0-9])?(.[0-9]{1,9})?$");
      if (!r || !/[Z+\-]/.test(e))
        return i.test(e);
      if (/Z$/.test(e))
        return i.test(e.replace("Z", ""));
      var o = e.includes("+"), a = e.split(/[+-]/), u = a[0], d = a[1];
      return i.test(u) && function(e, t, r) {
        return r === undefined && (r = ":"), new RegExp(t ? "^(0(?!(2" + r + "4)|0" + r + "3)|1(?=([0-1]|2(?=" + r + "[04])|[34](?=" + r + "0))))([03469](?=" + r + "[03])|[17](?=" + r + "0)|2(?=" + r + "[04])|5(?=" + r + "[034])|8(?=" + r + "[04]))" + r + "([03](?=0)|4(?=5))[05]$" : "^(0(?=[^0])|1(?=[0-2]))([39](?=" + r + "[03])|[0-24-8](?=" + r + "00))" + r + "[03]0$").test(e);
      }(d, o, n(d));
    }
    function o(e) {
      var t = e.split("T"), o = t[0], a = t[1], u = r(o, n(o));
      if (!a)
        return false;
      var d, s = (d = a.match(/([^Z+\-\d])(?=\d+\1)/), Array.isArray(d) ? d[0] : "");
      return u && i(a, s, true);
    }
    function a(e, t) {
      return t === undefined && (t = "-"), new RegExp("^[0-9]{4}" + t + "(0(?=[^0])|1(?=[0-2]))[0-9]$").test(e);
    }
    e.r(t), e.d(t, { isValidDate: () => r, isValidISODateString: () => o, isValidTime: () => i, isValidYearMonth: () => a });
    var u = exports;
    for (var d in t)
      u[d] = t[d];
    t.__esModule && Object.defineProperty(u, "__esModule", { value: true });
  })();
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/datetime.js
function isDatetimeString(input) {
  return parseString(input).success;
}
function isDatetimeStringLenient(input) {
  if (typeof input !== "string")
    return false;
  if (isDatetimeString(input))
    return true;
  try {
    return isValidISODateString(input);
  } catch {
    return false;
  }
}
function parseString(input) {
  if (typeof input !== "string") {
    return failure2("datetime must be a string");
  }
  if (input.length > 64) {
    return failure2("datetime is too long (64 chars max)");
  }
  if (input.endsWith("-00:00")) {
    return failure2('datetime can not use "-00:00" for UTC timezone');
  }
  if (!DATETIME_REGEX.test(input)) {
    return failure2("datetime is not in a valid format (must match RFC 3339 & ISO 8601 with 'Z' or \xB1hh:mm timezone)");
  }
  const date = new Date(input);
  return parseDate(date);
}
function parseDate(date) {
  const fullYear = date.getUTCFullYear();
  if (Number.isNaN(fullYear)) {
    return failure2("datetime did not parse as ISO 8601");
  }
  if (fullYear < 0) {
    return failure2("datetime normalized to a negative time");
  }
  if (fullYear > 9999) {
    return failure2("datetime year is too far in the future");
  }
  return success2(date);
}
var isoDatestringValidator, isValidISODateString, failure2 = (m) => ({ success: false, message: m }), success2 = (v) => ({ success: true, value: v }), DATETIME_REGEX;
var init_datetime = __esm(() => {
  isoDatestringValidator = __toESM(require_dist(), 1);
  ({ isValidISODateString } = ((m) => m.default ?? m)(isoDatestringValidator));
  DATETIME_REGEX = /^(?<full_year>[0-9]{4})-(?<date_month>0[1-9]|1[012])-(?<date_mday>[0-2][0-9]|3[01])T(?<time_hour>[0-1][0-9]|2[0-3]):(?<time_minute>[0-5][0-9]):(?<time_second>[0-5][0-9]|60)(?<time_secfrac>\.[0-9]+)?(?<time_offset>Z|(?<time_numoffset>[+-](?:[0-1][0-9]|2[0-3]):[0-5][0-9]))$/;
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/language.js
function hasStrictPrimarySubtag(groups) {
  const language = groups.language;
  if (!language)
    return true;
  const primary = language.split("-")[0];
  return /^[a-z]{2,3}$/.test(primary);
}
function matchValidLanguage(input) {
  const parsed = input.match(BCP47_REGEXP);
  if (!parsed?.groups)
    return null;
  if (hasDuplicateVariantOrSingleton(input, parsed.groups))
    return null;
  return parsed;
}
function hasDuplicateVariantOrSingleton(input, groups) {
  if (groups.grandfathered || groups.privateUseB)
    return false;
  const subtags = input.split("-");
  let i = 1;
  if (subtags[0].length === 2 || subtags[0].length === 3) {
    let count = 0;
    while (count < 3 && i < subtags.length && /^[A-Za-z]{3}$/.test(subtags[i])) {
      i++;
      count++;
    }
  }
  if (i < subtags.length && /^[A-Za-z]{4}$/.test(subtags[i]))
    i++;
  if (i < subtags.length && /^([A-Za-z]{2}|[0-9]{3})$/.test(subtags[i]))
    i++;
  const seenVariants = new Set;
  while (i < subtags.length && /^([A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/.test(subtags[i])) {
    const key = subtags[i].toLowerCase();
    if (seenVariants.has(key))
      return true;
    seenVariants.add(key);
    i++;
  }
  const seenSingletons = new Set;
  while (i < subtags.length && /^[0-9A-WYZa-wyz]$/.test(subtags[i])) {
    const singleton = subtags[i].toLowerCase();
    if (seenSingletons.has(singleton))
      return true;
    seenSingletons.add(singleton);
    i++;
    while (i < subtags.length && /^[A-Za-z0-9]{2,8}$/.test(subtags[i]))
      i++;
  }
  return false;
}
function parseLanguageString(input) {
  const parsed = matchValidLanguage(input);
  if (!parsed?.groups)
    return null;
  const { groups } = parsed;
  if (!hasStrictPrimarySubtag(groups))
    return null;
  return {
    grandfathered: groups.grandfathered,
    language: groups.language,
    extlang: groups.extlang,
    script: groups.script,
    region: groups.region,
    variant: groups.variant,
    extension: groups.extension,
    privateUse: groups.privateUseA || groups.privateUseB
  };
}
function isValidLanguage(input) {
  return BCP47_REGEXP.test(input);
}
var BCP47_REGEXP;
var init_language = __esm(() => {
  BCP47_REGEXP = /^((?<grandfathered>(en-GB-oed|i-ami|i-bnn|i-default|i-enochian|i-hak|i-klingon|i-lux|i-mingo|i-navajo|i-pwn|i-tao|i-tay|i-tsu|sgn-BE-FR|sgn-BE-NL|sgn-CH-DE)|(art-lojban|cel-gaulish|no-bok|no-nyn|zh-guoyu|zh-hakka|zh-min|zh-min-nan|zh-xiang))|((?<language>([A-Za-z]{2,3}(-(?<extlang>[A-Za-z]{3}(-[A-Za-z]{3}){0,2}))?)|[A-Za-z]{4}|[A-Za-z]{5,8})(-(?<script>[A-Za-z]{4}))?(-(?<region>[A-Za-z]{2}|[0-9]{3}))?(-(?<variant>[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3}))*(-(?<extension>[0-9A-WY-Za-wy-z](-[A-Za-z0-9]{2,8})+))*(-(?<privateUseA>[xX](-[A-Za-z0-9]{1,8})+))?)|(?<privateUseB>[xX](-[A-Za-z0-9]{1,8})+))$/;
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/tid.js
function isValidTid(input) {
  return typeof input === "string" && input.length === TID_LENGTH && TID_REGEX.test(input);
}
var TID_LENGTH = 13, TID_REGEX;
var init_tid = __esm(() => {
  TID_REGEX = /^[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$/;
});

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/uri.js
function isValidUri(input) {
  return typeof input === "string" && /^[A-Za-z][A-Za-z0-9+.-]*:(?:\/\/)?[^\s/][^\s]*$/.test(input);
}

// ../../node_modules/.bun/@atproto+syntax@0.7.9/node_modules/@atproto/syntax/dist/index.js
var init_dist3 = __esm(() => {
  init_at_identifier();
  init_aturi();
  init_datetime();
  init_did();
  init_handle();
  init_nsid();
  init_language();
  init_recordkey();
  init_tid();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/record-key.js
var init_record_key = __esm(() => {
  init_dist3();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/result.js
var init_result = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/util/lazy-property.js
function lazyProperty(obj, key, value) {
  Object.defineProperty(obj, key, {
    value,
    writable: false,
    enumerable: false,
    configurable: true
  });
  return value;
}

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/util/array-agg.js
function arrayAgg(arr, cmp, agg) {
  if (arr.length === 0)
    return [];
  const groups = [[arr[0]]];
  const skipped = Array(arr.length);
  outer:
    for (let i = 1;i < arr.length; i++) {
      if (skipped[i])
        continue;
      const item = arr[i];
      for (let j = 0;j < groups.length; j++) {
        if (cmp(item, groups[j][0])) {
          groups[j].push(item);
          skipped[i] = true;
          continue outer;
        }
      }
      groups.push([item]);
    }
  return groups.map(agg);
}

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/validation-issue.js
class Issue {
  constructor(code, path, input) {
    this.code = code;
    this.path = path;
    this.input = input;
  }
  toString() {
    return `${this.message}${stringifyPath(this.path)}`;
  }
  toJSON() {
    return {
      code: this.code,
      path: this.path,
      message: this.message
    };
  }
}
function stringifyExpectedType(expected) {
  if (expected === "$typed") {
    return 'an object which includes the "$type" property';
  }
  return expected;
}
function stringifyPath(path) {
  return ` at ${buildJsonPath(path)}`;
}
function buildJsonPath(path) {
  return `$${path.map(toJsonPathSegment).join("")}`;
}
function toJsonPathSegment(segment) {
  if (typeof segment === "number" || typeof segment === "symbol") {
    return `[${String(segment)}]`;
  } else if (/^[a-zA-Z_$][a-zA-Z0-9_]*$/.test(segment)) {
    return `.${segment}`;
  } else {
    return `[${JSON.stringify(segment)}]`;
  }
}
function oneOf(arr) {
  if (arr.length === 0)
    return "";
  if (arr.length === 1)
    return arr[0];
  return `one of ${arr.slice(0, -1).join(", ")} or ${arr.at(-1)}`;
}
function stringifyValue(value) {
  switch (typeof value) {
    case "bigint":
      return `${value}n`;
    case "number":
    case "boolean":
      return String(value);
    case "string":
      return JSON.stringify(value.length < STRING_PREVIEW_MAX_LENGTH ? value : `${value.slice(0, STRING_PREVIEW_MAX_LENGTH - STRING_PREVIEW_TRUNCATED_SUFFIX.length)}${STRING_PREVIEW_TRUNCATED_SUFFIX}`);
    case "object":
      if (value === null)
        return "null";
      if (Array.isArray(value)) {
        return `[${stringifyArray(value, stringifyValue)}]`;
      }
      if (isPlainObject(value)) {
        return `{${stringifyArray(Object.entries(value), stringifyObjectEntry)}}`;
      }
      if (ifCid(value))
        return "cid";
      if (isLegacyBlobRef(value))
        return "legacy-blob";
      if (value instanceof Date)
        return "date";
      if (value instanceof RegExp)
        return "regexp";
      if (value instanceof Map)
        return "map";
      if (value instanceof Set)
        return "set";
      return "object";
    default:
      return typeof value;
  }
}
function stringifyObjectEntry([key, _value]) {
  return `${JSON.stringify(key)}: ...`;
}
function stringifyArray(arr, fn, n = 2) {
  return arr.slice(0, n).map(fn).join(", ") + (arr.length > n ? ", ..." : "");
}
var STRING_PREVIEW_MAX_LENGTH = 256, STRING_PREVIEW_TRUNCATED_SUFFIX = "\u2026", IssueCustom, IssueInvalidFormat, IssueInvalidType, IssueInvalidValue, IssueRequiredKey, IssueTooBig, IssueTooSmall;
var init_validation_issue = __esm(() => {
  init_dist2();
  IssueCustom = class IssueCustom extends Issue {
    constructor(path, input, message) {
      super("custom", path, input);
      this.path = path;
      this.input = input;
      this.message = message;
    }
  };
  IssueInvalidFormat = class IssueInvalidFormat extends Issue {
    constructor(path, input, format, detail) {
      super("invalid_format", path, input);
      this.format = format;
      this.detail = detail;
    }
    get message() {
      return `Invalid ${this.formatDescription}${this.detail ? ` (${this.detail}, ` : " ("}got ${stringifyValue(this.input)})`;
    }
    get formatDescription() {
      switch (this.format) {
        case "at-identifier":
          return `AT identifier`;
        case "did":
          return `DID`;
        case "nsid":
          return `NSID`;
        case "cid":
          return `CID string`;
        case "tid":
          return `TID string`;
        case "record-key":
          return `record key`;
        default:
          return this.format;
      }
    }
    toJSON() {
      return {
        ...super.toJSON(),
        format: this.format
      };
    }
  };
  IssueInvalidType = class IssueInvalidType extends Issue {
    constructor(path, input, expected) {
      super("invalid_type", path, input);
      this.expected = expected;
    }
    get message() {
      return `Expected ${oneOf(this.expected.map(stringifyExpectedType))} value type (got ${stringifyValue(this.input)})`;
    }
    toJSON() {
      return {
        ...super.toJSON(),
        expected: this.expected
      };
    }
  };
  IssueInvalidValue = class IssueInvalidValue extends Issue {
    constructor(path, input, values) {
      super("invalid_value", path, input);
      this.values = values;
    }
    get message() {
      return `Expected ${oneOf(this.values.map(stringifyValue))} (got ${stringifyValue(this.input)})`;
    }
    toJSON() {
      return {
        ...super.toJSON(),
        values: this.values
      };
    }
  };
  IssueRequiredKey = class IssueRequiredKey extends Issue {
    constructor(path, input, key) {
      super("required_key", path, input);
      this.key = key;
    }
    get message() {
      return `Missing required key "${String(this.key)}"`;
    }
    toJSON() {
      return {
        ...super.toJSON(),
        key: this.key
      };
    }
  };
  IssueTooBig = class IssueTooBig extends Issue {
    constructor(path, input, maximum, type, actual) {
      super("too_big", path, input);
      this.maximum = maximum;
      this.type = type;
      this.actual = actual;
    }
    get message() {
      return `${this.type} too big (maximum ${this.maximum}, got ${this.actual})`;
    }
    toJSON() {
      return {
        ...super.toJSON(),
        type: this.type,
        maximum: this.maximum
      };
    }
  };
  IssueTooSmall = class IssueTooSmall extends Issue {
    constructor(path, input, minimum, type, actual) {
      super("too_small", path, input);
      this.minimum = minimum;
      this.type = type;
      this.actual = actual;
    }
    get message() {
      return `${this.type} too small (minimum ${this.minimum}, got ${this.actual})`;
    }
    toJSON() {
      return {
        ...super.toJSON(),
        type: this.type,
        minimum: this.minimum
      };
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/validation-error.js
function aggregateIssues(issues) {
  if (issues.length <= 1)
    return issues;
  if (issues.length === 2 && issues[0].code !== issues[1].code)
    return issues;
  return [
    ...arrayAgg(issues.filter((issue) => issue instanceof IssueInvalidType), (a, b) => comparePropertyPaths(a.path, b.path), (issues) => new IssueInvalidType(issues[0].path, issues[0].input, Array.from(new Set(issues.flatMap((iss) => iss.expected))))),
    ...arrayAgg(issues.filter((issue) => issue instanceof IssueInvalidValue), (a, b) => comparePropertyPaths(a.path, b.path), (issues) => new IssueInvalidValue(issues[0].path, issues[0].input, Array.from(new Set(issues.flatMap((iss) => iss.values))))),
    ...issues.filter((issue) => !(issue instanceof IssueInvalidType) && !(issue instanceof IssueInvalidValue))
  ];
}
function comparePropertyPaths(a, b) {
  if (a.length !== b.length)
    return false;
  for (let i = 0;i < a.length; i++) {
    if (a[i] !== b[i])
      return false;
  }
  return true;
}
var LexValidationError;
var init_validation_error = __esm(() => {
  init_dist2();
  init_validation_issue();
  LexValidationError = class LexValidationError extends LexError {
    constructor(issues, options) {
      const issuesAgg = aggregateIssues(issues);
      super("InvalidRequest", issuesAgg.join(", "), options);
      this.name = "LexValidationError";
      this.success = false;
      this.issues = issuesAgg;
    }
    get reason() {
      return this;
    }
    toJSON() {
      return {
        ...super.toJSON(),
        issues: this.issues.map((issue) => issue.toJSON())
      };
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/validator.js
class ValidationContext {
  static validate(input, validator, options) {
    const context = new ValidationContext({
      path: options?.path ?? [],
      mode: options?.mode ?? "validate",
      strict: options?.strict ?? true
    });
    return context.validate(input, validator);
  }
  constructor(options) {
    this.issues = [];
    this.currentPath = Array.from(options.path);
    this.options = options;
  }
  get path() {
    return Array.from(this.currentPath);
  }
  concatPath(path) {
    if (path == null)
      return this.path;
    return this.currentPath.concat(path);
  }
  validate(input, validator) {
    const result = validator.validateInContext(input, this);
    if (result.success) {
      if (this.issues.length > 0) {
        return new LexValidationError(Array.from(this.issues));
      }
      if (this.options.mode !== "parse" && !Object.is(result.value, input)) {
        return this.issueInvalidValue(input, [result.value]);
      }
    }
    return result;
  }
  validateChild(input, key, validator) {
    this.currentPath.push(key);
    try {
      return this.validate(input[key], validator);
    } finally {
      this.currentPath.length--;
    }
  }
  addIssue(issue) {
    this.issues.push(issue);
  }
  success(value) {
    return { success: true, value };
  }
  issue(issue) {
    return new LexValidationError([...this.issues, issue]);
  }
  issueInvalidValue(input, values) {
    return this.issue(new IssueInvalidValue(this.path, input, values));
  }
  issueInvalidType(input, expected) {
    return this.issue(new IssueInvalidType(this.path, input, expected));
  }
  issueUnexpectedType(input, expected) {
    return this.issueInvalidType(input, [expected]);
  }
  issueRequiredKey(input, key) {
    return this.issue(new IssueRequiredKey(this.path, input, key));
  }
  issueInvalidFormat(input, format, msg) {
    return this.issue(new IssueInvalidFormat(this.path, input, format, msg));
  }
  issueTooBig(input, type, max, actual) {
    return this.issue(new IssueTooBig(this.path, input, max, type, actual));
  }
  issueTooSmall(input, type, min, actual) {
    return this.issue(new IssueTooSmall(this.path, input, min, type, actual));
  }
  issueInvalidPropertyValue(input, property, values) {
    const value = input[property];
    const path = this.concatPath(property);
    return this.issue(new IssueInvalidValue(path, value, values));
  }
  issueInvalidPropertyType(input, property, expected) {
    const value = input[property];
    const path = this.concatPath(property);
    return this.issue(new IssueInvalidType(path, value, [expected]));
  }
}
var init_validator = __esm(() => {
  init_validation_error();
  init_validation_issue();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/standard-schema.js
class StandardSchemaAdapter {
  constructor(validator) {
    this.version = 1;
    this.vendor = "@atproto/lex-schema";
    this.validator = validator;
  }
  validate(value, options) {
    return ValidationContext.validate(value, this.validator, {
      ...options?.libraryOptions,
      mode: "parse"
    });
  }
}
var init_standard_schema = __esm(() => {
  init_validator();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/schema.js
class Schema {
  get "~standard"() {
    return lazyProperty(this, "~standard", new StandardSchemaAdapter(this));
  }
  assert(input, options) {
    const result = this.safeValidate(input, options);
    if (!result.success)
      throw result.reason;
  }
  check(input, options) {
    this.assert(input, options);
  }
  cast(input, options) {
    const result = this.safeValidate(input, options);
    if (result.success)
      return result.value;
    throw result.reason;
  }
  matches(input, options) {
    const result = this.safeValidate(input, options);
    return result.success;
  }
  ifMatches(input, options) {
    return this.matches(input, options) ? input : undefined;
  }
  parse(input, options) {
    const result = this.safeParse(input, options);
    if (result.success)
      return result.value;
    throw result.reason;
  }
  safeParse(input, options) {
    return ValidationContext.validate(input, this, {
      ...options,
      mode: "parse"
    });
  }
  validate(input, options) {
    const result = this.safeValidate(input, options);
    if (result.success)
      return result.value;
    throw result.reason;
  }
  safeValidate(input, options) {
    return ValidationContext.validate(input, this, {
      ...options,
      mode: "validate"
    });
  }
  get $assert() {
    return lazyProperty(this, "$assert", this.assert.bind(this));
  }
  get $check() {
    return lazyProperty(this, "$check", this.check.bind(this));
  }
  get $cast() {
    return lazyProperty(this, "$cast", this.cast.bind(this));
  }
  get $matches() {
    return lazyProperty(this, "$matches", this.matches.bind(this));
  }
  get $ifMatches() {
    return lazyProperty(this, "$ifMatches", this.ifMatches.bind(this));
  }
  get $parse() {
    return lazyProperty(this, "$parse", this.parse.bind(this));
  }
  get $safeParse() {
    return lazyProperty(this, "$safeParse", this.safeParse.bind(this));
  }
  get $validate() {
    return lazyProperty(this, "$validate", this.validate.bind(this));
  }
  get $safeValidate() {
    return lazyProperty(this, "$safeValidate", this.safeValidate.bind(this));
  }
}
var init_schema = __esm(() => {
  init_standard_schema();
  init_validator();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/string-format.js
function isAtUriStringLenient(input) {
  return isAtUriString(input, { strict: false });
}
function isStringFormat(input, format, options) {
  const formatVerifier = stringFormatVerifiers[format];
  if (!formatVerifier)
    throw new TypeError(`Unknown string format: ${format}`);
  const check = options?.strict === false && formatVerifier.length > 1 ? formatVerifier[1] : formatVerifier[0];
  return check(input);
}
function assertStringFormat(input, format, options) {
  if (!isStringFormat(input, format, options)) {
    throw new TypeError(`Invalid string format (${format}): ${input}`);
  }
}
var isCidString = (input) => typeof input === "string" && validateCidString(input), isDidString, isHandleString, isLanguageString = (input) => typeof input === "string" && parseLanguageString(input) !== null, isLanguageStringLenient, isNsidString, isRecordKeyString, isTidString, isUriString, stringFormatVerifiers;
var init_string_format = __esm(() => {
  init_dist2();
  init_dist3();
  init_dist3();
  init_dist3();
  init_dist3();
  init_dist3();
  init_dist3();
  isDidString = isValidDid;
  isHandleString = isValidHandle;
  isLanguageStringLenient = isValidLanguage;
  isNsidString = isValidNsid;
  isRecordKeyString = isValidRecordKey;
  isTidString = isValidTid;
  isUriString = isValidUri;
  stringFormatVerifiers = /* @__PURE__ */ Object.freeze({
    __proto__: null,
    "at-identifier": [isAtIdentifierString],
    "at-uri": [isAtUriString, isAtUriStringLenient],
    cid: [isCidString],
    datetime: [isDatetimeString, isDatetimeStringLenient],
    did: [isDidString],
    handle: [isHandleString],
    language: [isLanguageString, isLanguageStringLenient],
    nsid: [isNsidString],
    "record-key": [isRecordKeyString],
    tid: [isTidString],
    uri: [isUriString]
  });
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core/types.js
var init_types2 = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/core.js
var init_core = __esm(() => {
  init_record_key();
  init_result();
  init_schema();
  init_string_format();
  init_types2();
  init_validation_error();
  init_validation_issue();
  init_validator();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/util/memoize.js
function memoizedOptions(fn) {
  let cache = null;
  return function cached(...args) {
    if (args.length > 0) {
      return fn(...args);
    }
    if (cache != null) {
      return cache.value;
    }
    const value = fn(...args);
    cache = { value };
    return value;
  };
}
function memoizedTransformer(fn) {
  let cache;
  return function cached(key, ...args) {
    if (args.length > 0)
      return fn(key, ...args);
    cache ??= new WeakMap;
    const cached = cache.get(key);
    if (cached)
      return cached;
    const result = fn(key, ...args);
    cache.set(key, result);
    return result;
  };
}

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/array.js
function arraySchema(items, options) {
  return new ArraySchema(items, options);
}
var ArraySchema, array;
var init_array = __esm(() => {
  init_core();
  ArraySchema = class ArraySchema extends Schema {
    constructor(validator, options = {}) {
      super();
      this.type = "array";
      this.validator = validator;
      this.options = options;
    }
    validateInContext(input, ctx) {
      if (!Array.isArray(input)) {
        return ctx.issueUnexpectedType(input, "array");
      }
      const { minLength, maxLength } = this.options;
      if (minLength != null && input.length < minLength) {
        return ctx.issueTooSmall(input, "array", minLength, input.length);
      }
      if (maxLength != null && input.length > maxLength) {
        return ctx.issueTooBig(input, "array", maxLength, input.length);
      }
      let copy;
      for (let i = 0;i < input.length; i++) {
        const result = ctx.validateChild(input, i, this.validator);
        if (!result.success)
          return result;
        if (result.value !== input[i]) {
          if (ctx.options.mode === "validate") {
            return ctx.issueInvalidPropertyValue(input, i, [result.value]);
          }
          copy ??= Array.from(input);
          copy[i] = result.value;
        }
      }
      return ctx.success(copy ?? input);
    }
  };
  array = /* @__PURE__ */ memoizedTransformer(arraySchema);
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/blob.js
function parseValue(input) {
  if (input?.$type !== undefined) {
    return isTypedBlobRef(input, this.options) ? input : null;
  }
  if (!this.options.strict) {
    if (isLegacyBlobRef(input, this.options))
      return input;
  }
  return null;
}
function matchesMime(mime, accepted) {
  if (accepted.includes("*/*"))
    return true;
  if (accepted.includes(mime))
    return true;
  for (const value of accepted) {
    if (value.endsWith("/*") && mime.startsWith(value.slice(0, -1))) {
      return true;
    }
  }
  return false;
}
var BlobSchema, blob2;
var init_blob2 = __esm(() => {
  init_dist2();
  init_core();
  BlobSchema = class BlobSchema extends Schema {
    constructor(options) {
      super();
      this.type = "blob";
      this.options = options;
    }
    validateInContext(input, ctx) {
      const blob = parseValue.call(ctx, input);
      if (!blob) {
        return ctx.issueUnexpectedType(input, "blob");
      }
      if (ctx.options.strict && this.options != null) {
        const { accept } = this.options;
        if (accept && !matchesMime(blob.mimeType, accept)) {
          return ctx.issueInvalidPropertyValue(blob, "mimeType", accept);
        }
        const { maxSize } = this.options;
        if (maxSize != null) {
          const size = getBlobSize(blob);
          if (size === undefined) {
            return ctx.issueInvalidPropertyType(blob, "size", "integer");
          } else if (size > maxSize) {
            return ctx.issueTooBig(blob, "blob", maxSize, size);
          }
        }
      }
      return ctx.success(blob);
    }
    matchesMime(mime) {
      const accept = this.options?.accept;
      if (!accept)
        return true;
      return matchesMime(mime, accept);
    }
  };
  blob2 = /* @__PURE__ */ memoizedOptions((options) => new BlobSchema(options));
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/boolean.js
var BooleanSchema, boolean;
var init_boolean = __esm(() => {
  init_core();
  BooleanSchema = class BooleanSchema extends Schema {
    constructor() {
      super(...arguments);
      this.type = "boolean";
    }
    validateInContext(input, ctx) {
      if (typeof input === "boolean") {
        return ctx.success(input);
      }
      return ctx.issueUnexpectedType(input, "boolean");
    }
  };
  boolean = /* @__PURE__ */ memoizedOptions(() => new BooleanSchema);
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/bytes.js
var init_bytes2 = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/cid.js
var init_cid3 = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/dict.js
function dict(key, value) {
  return new DictSchema(key, value);
}
var DictSchema;
var init_dict = __esm(() => {
  init_dist2();
  init_core();
  DictSchema = class DictSchema extends Schema {
    constructor(keySchema, valueSchema) {
      super();
      this.type = "dict";
      this.keySchema = keySchema;
      this.valueSchema = valueSchema;
    }
    validateInContext(input, ctx, options) {
      if (!isPlainObject(input)) {
        return ctx.issueUnexpectedType(input, "dict");
      }
      let copy;
      for (const key in input) {
        if (options?.ignoredKeys?.has(key))
          continue;
        const keyResult = ctx.validate(key, this.keySchema);
        if (!keyResult.success)
          return keyResult;
        if (keyResult.value !== key) {
          return ctx.issueRequiredKey(input, key);
        }
        const valueResult = ctx.validateChild(input, key, this.valueSchema);
        if (!valueResult.success)
          return valueResult;
        if (!Object.is(valueResult.value, input[key])) {
          if (ctx.options.mode === "validate") {
            return ctx.issueInvalidPropertyValue(input, key, [valueResult.value]);
          }
          copy ??= { ...input };
          copy[key] = valueResult.value;
        }
      }
      return ctx.success(copy ?? input);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/enum.js
function enumSchema(value) {
  return new EnumSchema(value);
}
var EnumSchema;
var init_enum = __esm(() => {
  init_core();
  EnumSchema = class EnumSchema extends Schema {
    constructor(values) {
      super();
      this.type = "enum";
      this.values = values;
    }
    validateInContext(input, ctx) {
      if (!this.values.includes(input)) {
        return ctx.issueInvalidValue(input, this.values);
      }
      return ctx.success(input);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/integer.js
function isInteger(input, strict) {
  return strict ? Number.isSafeInteger(input) : Number.isInteger(input);
}
var IntegerSchema, integer;
var init_integer = __esm(() => {
  init_core();
  IntegerSchema = class IntegerSchema extends Schema {
    constructor(options) {
      super();
      this.type = "integer";
      this.options = options;
    }
    validateInContext(input, ctx) {
      if (!isInteger(input, ctx.options.strict)) {
        return ctx.issueUnexpectedType(input, "integer");
      }
      if (this.options?.minimum != null && input < this.options.minimum) {
        return ctx.issueTooSmall(input, "integer", this.options.minimum, input);
      }
      if (this.options?.maximum != null && input > this.options.maximum) {
        return ctx.issueTooBig(input, "integer", this.options.maximum, input);
      }
      return ctx.success(input);
    }
  };
  integer = /* @__PURE__ */ memoizedOptions((options) => new IntegerSchema(options));
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/lex-value.js
var EXPECTED_TYPES, LexValueSchema, lexValue;
var init_lex_value = __esm(() => {
  init_dist2();
  init_core();
  EXPECTED_TYPES = Object.freeze([
    "null",
    "boolean",
    "integer",
    "string",
    "cid",
    "bytes",
    "array",
    "object"
  ]);
  LexValueSchema = class LexValueSchema extends Schema {
    constructor() {
      super(...arguments);
      this.type = "lexValue";
    }
    validateInContext(input, ctx) {
      if (isPlainObject(input)) {
        for (const key of Object.keys(input)) {
          const r = ctx.validateChild(input, key, this);
          if (!r.success)
            return r;
        }
      } else if (Array.isArray(input)) {
        for (let i = 0;i < input.length; i++) {
          const r = ctx.validateChild(input, i, this);
          if (!r.success)
            return r;
        }
      } else if (!isLexScalar(input)) {
        return ctx.issueInvalidType(input, EXPECTED_TYPES);
      }
      return ctx.success(input);
    }
  };
  lexValue = /* @__PURE__ */ memoizedOptions(() => new LexValueSchema);
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/lex-map.js
var propertyValueSchema, LexMapSchema, lexMap;
var init_lex_map = __esm(() => {
  init_dist2();
  init_core();
  init_lex_value();
  propertyValueSchema = /* @__PURE__ */ lexValue();
  LexMapSchema = class LexMapSchema extends Schema {
    constructor() {
      super(...arguments);
      this.type = "lexMap";
    }
    validateInContext(input, ctx) {
      if (!isPlainObject(input)) {
        return ctx.issueUnexpectedType(input, "object");
      }
      for (const key of Object.keys(input)) {
        const r = ctx.validateChild(input, key, propertyValueSchema);
        if (!r.success)
          return r;
      }
      return ctx.success(input);
    }
  };
  lexMap = /* @__PURE__ */ memoizedOptions(() => new LexMapSchema);
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/literal.js
function literal(value) {
  return new LiteralSchema(value);
}
var LiteralSchema;
var init_literal = __esm(() => {
  init_core();
  LiteralSchema = class LiteralSchema extends Schema {
    constructor(value) {
      super();
      this.type = "literal";
      this.value = value;
    }
    validateInContext(input, ctx) {
      if (input !== this.value) {
        return ctx.issueInvalidValue(input, [this.value]);
      }
      return ctx.success(this.value);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/never.js
var init_never = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/null.js
var init_null = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/object.js
function object2(properties) {
  return new ObjectSchema(properties);
}
var ObjectSchema;
var init_object2 = __esm(() => {
  init_dist2();
  init_core();
  ObjectSchema = class ObjectSchema extends Schema {
    constructor(shape) {
      super();
      this.type = "object";
      this.shape = shape;
    }
    get validatorsMap() {
      const map = new Map(Object.entries(this.shape));
      return lazyProperty(this, "validatorsMap", map);
    }
    validateInContext(input, ctx) {
      if (!isPlainObject(input)) {
        return ctx.issueUnexpectedType(input, "object");
      }
      let copy;
      for (const [key, propDef] of this.validatorsMap) {
        const result = ctx.validateChild(input, key, propDef);
        if (!result.success) {
          if (!(key in input)) {
            return ctx.issueRequiredKey(input, key);
          }
          return result;
        }
        if (result.value === undefined && !(key in input)) {
          continue;
        }
        if (!Object.is(result.value, input[key])) {
          if (ctx.options.mode === "validate") {
            return ctx.issueInvalidPropertyValue(input, key, [result.value]);
          }
          copy ??= { ...input };
          copy[key] = result.value;
        }
      }
      return ctx.success(copy ?? input);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/regexp.js
function regexp(pattern, message) {
  return new RegexpSchema(pattern, message);
}
var RegexpSchema;
var init_regexp = __esm(() => {
  init_core();
  RegexpSchema = class RegexpSchema extends Schema {
    constructor(pattern, message) {
      super();
      this.type = "regexp";
      this.pattern = pattern;
      this.message = message;
    }
    validateInContext(input, ctx) {
      if (typeof input !== "string") {
        return ctx.issueUnexpectedType(input, "string");
      }
      if (!this.pattern.test(input)) {
        return ctx.issueInvalidFormat(input, this.pattern.toString(), this.message);
      }
      return ctx.success(input);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/token.js
var TokenSchema;
var init_token = __esm(() => {
  init_core();
  TokenSchema = class TokenSchema extends Schema {
    constructor(value) {
      super();
      this.type = "token";
      this.value = value;
    }
    get $token() {
      return this.value;
    }
    validateInContext(input, ctx) {
      if (input === this.value) {
        return ctx.success(this.value);
      }
      if (ctx.options.mode === "parse" && input instanceof TokenSchema && input.value === this.value) {
        return ctx.success(this.value);
      }
      if (typeof input !== "string") {
        return ctx.issueUnexpectedType(input, "token");
      }
      return ctx.issueInvalidValue(input, [this.value]);
    }
    toJSON() {
      return this.value;
    }
    toString() {
      return this.value;
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/string.js
function coerceToString(input) {
  switch (typeof input) {
    case "string":
      return input;
    case "object": {
      if (input == null)
        return null;
      if (input instanceof TokenSchema) {
        return input.toString();
      }
      if (input instanceof Date) {
        if (Number.isNaN(input.getTime()))
          return null;
        return input.toISOString();
      }
      if (input instanceof URL) {
        return input.toString();
      }
      const cid = ifCid(input);
      if (cid)
        return cid.toString();
      if (input instanceof String) {
        return input.valueOf();
      }
    }
    default:
      return null;
  }
}
var StringSchema, string;
var init_string = __esm(() => {
  init_dist2();
  init_core();
  init_token();
  StringSchema = class StringSchema extends Schema {
    constructor(options) {
      super();
      this.type = "string";
      this.options = options;
    }
    validateInContext(input, ctx) {
      const str = coerceToString(input);
      if (str == null || str !== input && ctx.options.mode !== "parse") {
        return ctx.issueUnexpectedType(input, "string");
      }
      if (!isWellFormedString(str)) {
        return ctx.issue(new IssueCustom(ctx.path, str, "String contains a lone surrogate"));
      }
      let lazyUtf8Len;
      const minLength = this.options.minLength;
      if (minLength != null) {
        if ((lazyUtf8Len ??= utf8Len(str)) < minLength) {
          return ctx.issueTooSmall(str, "string", minLength, lazyUtf8Len);
        }
      }
      const maxLength = this.options.maxLength;
      if (maxLength != null) {
        if (str.length * 3 <= maxLength) {} else if ((lazyUtf8Len ??= utf8Len(str)) > maxLength) {
          return ctx.issueTooBig(str, "string", maxLength, lazyUtf8Len);
        }
      }
      let lazyGraphLen;
      const minGraphemes = this.options.minGraphemes;
      if (minGraphemes != null) {
        if (str.length < minGraphemes) {
          return ctx.issueTooSmall(str, "grapheme", minGraphemes, str.length);
        } else if ((lazyGraphLen ??= graphemeLen(str)) < minGraphemes) {
          return ctx.issueTooSmall(str, "grapheme", minGraphemes, lazyGraphLen);
        }
      }
      const maxGraphemes = this.options.maxGraphemes;
      if (maxGraphemes != null) {
        if (str.length <= maxGraphemes) {} else if ((lazyGraphLen ??= graphemeLen(str)) > maxGraphemes) {
          return ctx.issueTooBig(str, "grapheme", maxGraphemes, lazyGraphLen);
        }
      }
      const format = this.options.format;
      if (format != null && !isStringFormat(str, format, ctx.options)) {
        return ctx.issueInvalidFormat(str, format);
      }
      return ctx.success(str);
    }
  };
  string = /* @__PURE__ */ memoizedOptions((options = {}) => new StringSchema(options));
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/unknown.js
var UnknownSchema, unknown;
var init_unknown = __esm(() => {
  init_core();
  UnknownSchema = class UnknownSchema extends Schema {
    constructor() {
      super(...arguments);
      this.type = "unknown";
    }
    validateInContext(input, ctx) {
      return ctx.success(input);
    }
  };
  unknown = /* @__PURE__ */ memoizedOptions(() => new UnknownSchema);
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/custom.js
function custom(assertion, message, path) {
  return new CustomSchema(assertion, message, path);
}
var CustomSchema;
var init_custom = __esm(() => {
  init_core();
  CustomSchema = class CustomSchema extends Schema {
    constructor(assertion, message, path) {
      super();
      this.type = "custom";
      this.assertion = assertion;
      this.message = message;
      this.path = path;
    }
    validateInContext(input, ctx) {
      if (!this.assertion.call(null, input, ctx)) {
        const path = ctx.concatPath(this.path);
        return ctx.issue(new IssueCustom(path, input, this.message));
      }
      return ctx.success(input);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/discriminated-union.js
var init_discriminated_union = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/intersection.js
var init_intersection = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/nullable.js
var NullableSchema, nullable;
var init_nullable = __esm(() => {
  init_core();
  NullableSchema = class NullableSchema extends Schema {
    constructor(validator) {
      super();
      this.type = "nullable";
      this.validator = validator;
    }
    validateInContext(input, ctx) {
      if (input === null) {
        return ctx.success(null);
      }
      return ctx.validate(input, this.validator);
    }
  };
  nullable = /* @__PURE__ */ memoizedTransformer((validator) => new NullableSchema(validator));
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/optional.js
var OptionalSchema, optional;
var init_optional = __esm(() => {
  init_core();
  OptionalSchema = class OptionalSchema extends Schema {
    constructor(validator) {
      super();
      this.type = "optional";
      this.validator = validator;
    }
    validateInContext(input, ctx) {
      if (input !== undefined) {
        return ctx.validate(input, this.validator);
      }
      if (ctx.options.mode === "parse") {
        if (this.appliesDefault(ctx.options.strict)) {
          const result = ctx.validate(input, this.validator);
          if (result.success)
            return result;
        }
      }
      return ctx.success(input);
    }
    #strictAppliesDefault;
    #lenientAppliesDefault;
    appliesDefault(strict) {
      const known = strict ? this.#strictAppliesDefault : this.#lenientAppliesDefault;
      if (known !== undefined)
        return known;
      const result = ValidationContext.validate(undefined, this.validator, {
        mode: "parse",
        strict
      });
      const appliesDefault = result.success && result.value !== undefined;
      if (strict)
        this.#strictAppliesDefault = appliesDefault;
      else
        this.#lenientAppliesDefault = appliesDefault;
      return appliesDefault;
    }
  };
  optional = /* @__PURE__ */ memoizedTransformer((validator) => new OptionalSchema(validator));
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/ref.js
function ref(get) {
  return new RefSchema(get);
}
var RefSchema;
var init_ref = __esm(() => {
  init_core();
  RefSchema = class RefSchema extends Schema {
    #getter;
    constructor(getter) {
      super();
      this.type = "ref";
      this.#getter = getter;
    }
    get validator() {
      return this.#getter.call(null);
    }
    unwrap() {
      return this.validator;
    }
    validateInContext(input, ctx) {
      return ctx.validate(input, this.validator);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/refine.js
var init_refine = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/union.js
function union(validators) {
  return new UnionSchema(validators);
}
var UnionSchema;
var init_union = __esm(() => {
  init_core();
  UnionSchema = class UnionSchema extends Schema {
    constructor(validators) {
      super();
      this.type = "union";
      this.validators = validators;
    }
    validateInContext(input, ctx) {
      const issues = [];
      for (const validator of this.validators) {
        const result = ctx.validate(input, validator);
        if (result.success)
          return result;
        issues.push(...result.issues);
      }
      return new LexValidationError(issues);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/with-default.js
function withDefault(validator, defaultValue) {
  return new WithDefaultSchema(validator, defaultValue);
}
var WithDefaultSchema;
var init_with_default = __esm(() => {
  init_core();
  WithDefaultSchema = class WithDefaultSchema extends Schema {
    constructor(validator, defaultValue) {
      super();
      this.type = "withDefault";
      this.validator = validator;
      this.defaultValue = defaultValue;
    }
    validateInContext(input, ctx) {
      if (input === undefined && ctx.options.mode === "parse") {
        return ctx.validate(this.defaultValue, this.validator);
      }
      return ctx.validate(input, this.validator);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/params.js
function paramsToURLSearchParams(params) {
  const urlSearchParams = new URLSearchParams;
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const v of value) {
        urlSearchParams.append(key, String(v));
      }
    } else if (value !== undefined) {
      urlSearchParams.append(key, String(value));
    }
  }
  return urlSearchParams;
}
function coerceParam(name, param, schema, options) {
  let issue;
  if (!schema) {
    return param;
  } else if (schema instanceof StringSchema) {
    return param;
  } else if (schema instanceof IntegerSchema) {
    if (/^-?\d+$/.test(param))
      return Number(param);
    issue = new IssueInvalidType(paramPath(name, options), param, ["integer"]);
  } else if (schema instanceof BooleanSchema) {
    if (param === "true")
      return true;
    if (param === "false")
      return false;
    issue = new IssueInvalidType(paramPath(name, options), param, ["boolean"]);
  } else if (schema instanceof LiteralSchema) {
    const { value } = schema;
    if (String(value) === param)
      return value;
    issue = new IssueInvalidValue(paramPath(name, options), param, [value]);
  } else if (schema instanceof EnumSchema) {
    const { values } = schema;
    for (const value of values) {
      if (String(value) === param)
        return value;
    }
    issue = new IssueInvalidValue(paramPath(name, options), param, values);
  } else {
    throw new Error(`Unsupported schema type for param coercion: ${schema}`);
  }
  throw new LexValidationError([issue]);
}
function paramPath(key, options) {
  return options?.path ? [...options.path, key] : [key];
}
function unwrapSchema(schema) {
  while (schema instanceof OptionalSchema || schema instanceof WithDefaultSchema) {
    return unwrapSchema(schema.validator);
  }
  return schema;
}
var paramScalarSchema, paramSchema, paramsSchema, ParamsSchema, params;
var init_params = __esm(() => {
  init_dist2();
  init_core();
  init_array();
  init_boolean();
  init_dict();
  init_enum();
  init_integer();
  init_literal();
  init_optional();
  init_string();
  init_union();
  init_with_default();
  paramScalarSchema = union([
    boolean(),
    integer(),
    string()
  ]);
  paramSchema = union([
    paramScalarSchema,
    array(boolean()),
    array(integer()),
    array(string())
  ]);
  paramsSchema = dict(string(), optional(paramSchema));
  ParamsSchema = class ParamsSchema extends Schema {
    constructor(shape) {
      super();
      this.type = "params";
      this.shape = shape;
    }
    get shapeValidators() {
      const map = new Map(Object.entries(this.shape));
      return lazyProperty(this, "shapeValidators", map);
    }
    validateInContext(input, ctx) {
      if (!isPlainObject(input)) {
        return ctx.issueUnexpectedType(input, "object");
      }
      let copy;
      for (const key in input) {
        if (this.shapeValidators.has(key))
          continue;
        const result = ctx.validateChild(input, key, paramSchema);
        if (!result.success)
          return result;
        if (result.value !== input[key]) {
          if (ctx.options.mode === "validate") {
            return ctx.issueInvalidPropertyValue(input, key, [result.value]);
          }
          copy ??= { ...input };
          copy[key] = result.value;
        }
      }
      for (const [key, propDef] of this.shapeValidators) {
        const result = ctx.validateChild(input, key, propDef);
        if (!result.success) {
          if (!(key in input)) {
            return ctx.issueRequiredKey(input, key);
          }
          return result;
        }
        if (result.value === undefined && !(key in input)) {
          continue;
        }
        if (!Object.is(result.value, input[key])) {
          if (ctx.options.mode === "validate") {
            return ctx.issueInvalidPropertyValue(input, key, [result.value]);
          }
          copy ??= { ...input };
          copy[key] = result.value;
        }
      }
      return ctx.success(copy ?? input);
    }
    fromURLSearchParams(input, options) {
      const params = {};
      const iterable = typeof input === "string" ? new URLSearchParams(input) : input;
      const entries = iterable instanceof URLSearchParams ? iterable.entries() : iterable;
      for (const [name, value] of entries) {
        if (!value)
          continue;
        const validator = this.shapeValidators.get(name);
        const innerValidator = validator ? unwrapSchema(validator) : undefined;
        const expectsArray = innerValidator instanceof ArraySchema;
        const scalarValidator = expectsArray ? unwrapSchema(innerValidator.validator) : innerValidator;
        const coerced = coerceParam(name, value, scalarValidator, options);
        const currentParam = params[name];
        if (currentParam === undefined) {
          params[name] = expectsArray ? [coerced] : coerced;
        } else if (Array.isArray(currentParam)) {
          currentParam.push(coerced);
        } else {
          params[name] = [currentParam, coerced];
        }
      }
      return this.parse(params, options);
    }
    toURLSearchParams(input) {
      return paramsToURLSearchParams(this.parse(input));
    }
  };
  params = /* @__PURE__ */ memoizedOptions((properties = {}) => new ParamsSchema(properties));
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/payload.js
class Payload {
  constructor(encoding, schema) {
    if (encoding === undefined && schema !== undefined) {
      throw new TypeError("schema cannot be defined when encoding is undefined");
    }
    this.encoding = encoding;
    this.schema = schema;
  }
  matchesEncoding(contentType) {
    const { encoding } = this;
    if (encoding === undefined) {
      return true;
    } else if (contentType == null) {
      return false;
    }
    if (encoding === "*/*") {
      return true;
    }
    const mime = contentType?.split(";", 1)[0].trim();
    if (encoding.endsWith("/*")) {
      return mime.startsWith(encoding.slice(0, -1));
    }
    if (encoding.includes("*")) {
      return false;
    }
    return encoding === mime;
  }
}
function payload(encoding = undefined, validator = undefined) {
  return new Payload(encoding, validator);
}
function jsonPayload(properties) {
  return payload("application/json", object2(properties));
}
var init_payload = __esm(() => {
  init_object2();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/procedure.js
class Procedure {
  constructor(nsid, parameters, input, output, errors) {
    this.type = "procedure";
    this.nsid = nsid;
    this.parameters = parameters;
    this.input = input;
    this.output = output;
    this.errors = errors;
  }
}
function procedure(nsid, parameters, input, output, errors = undefined) {
  return new Procedure(nsid, parameters, input, output, errors);
}

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/query.js
class Query {
  constructor(nsid, parameters, output, errors) {
    this.type = "query";
    this.nsid = nsid;
    this.parameters = parameters;
    this.output = output;
    this.errors = errors;
  }
}
function query(nsid, parameters, output, errors = undefined) {
  return new Query(nsid, parameters, output, errors);
}

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/record.js
function recordKey(key) {
  if (key === "any")
    return keySchema;
  if (key === "tid")
    return tidSchema;
  if (key === "nsid")
    return nsidSchema;
  if (key.startsWith("literal:")) {
    const value = key.slice(8);
    if (value === SELF)
      return selfLiteralSchema;
    return recordKeyLiteral(value);
  }
  throw new TypeError(`Unsupported record key type: ${key}`);
}
function recordKeyLiteral(rkey) {
  if (!isRecordKeyString(rkey)) {
    throw new TypeError(`Invalid record key value: ${rkey}`);
  }
  return withDefault(literal(rkey), rkey);
}
function record(key, type, validator) {
  return new RecordSchema(key, type, validator);
}
var SELF = "self", RecordSchema, keySchema, tidSchema, nsidSchema, selfLiteralSchema;
var init_record = __esm(() => {
  init_core();
  init_custom();
  init_literal();
  init_with_default();
  RecordSchema = class RecordSchema extends Schema {
    constructor(key, $type, schema) {
      super();
      this.type = "record";
      this.key = key;
      this.$type = $type;
      this.schema = schema;
      this.keySchema = recordKey(key);
    }
    validateInContext(input, ctx) {
      const result = ctx.validate(input, this.schema);
      if (!result.success) {
        return result;
      }
      if (result.value.$type !== this.$type) {
        return ctx.issueInvalidPropertyValue(result.value, "$type", [this.$type]);
      }
      return result;
    }
    build(input) {
      return $typed(input, this.$type);
    }
    isTypeOf(value) {
      return value.$type === this.$type;
    }
    get $build() {
      return lazyProperty(this, "$build", this.build.bind(this));
    }
    get $isTypeOf() {
      return lazyProperty(this, "$isTypeOf", this.isTypeOf.bind(this));
    }
  };
  keySchema = custom(isRecordKeyString, "Invalid record-key string format");
  tidSchema = custom(isTidString, "Invalid TID string format");
  nsidSchema = custom(isNsidString, "Invalid NSID string format");
  selfLiteralSchema = recordKeyLiteral(SELF);
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/typed-object.js
function typedObject(nsid, hash, validator) {
  return new TypedObjectSchema($type(nsid, hash), validator);
}
var TypedObjectSchema;
var init_typed_object = __esm(() => {
  init_dist2();
  init_core();
  TypedObjectSchema = class TypedObjectSchema extends Schema {
    constructor($type, schema) {
      super();
      this.type = "typedObject";
      this.$type = $type;
      this.schema = schema;
    }
    validateInContext(input, ctx) {
      if (!isPlainObject(input)) {
        return ctx.issueUnexpectedType(input, "object");
      }
      if ("$type" in input && input.$type !== undefined && input.$type !== this.$type) {
        return ctx.issueInvalidPropertyValue(input, "$type", [this.$type]);
      }
      return ctx.validate(input, this.schema);
    }
    build(input) {
      return $typed(input, this.$type);
    }
    isTypeOf(value) {
      return value.$type === undefined || value.$type === this.$type;
    }
    get $build() {
      return lazyProperty(this, "$build", this.build.bind(this));
    }
    get $isTypeOf() {
      return lazyProperty(this, "$isTypeOf", this.isTypeOf.bind(this));
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/typed-ref.js
function typedRef(get) {
  return new TypedRefSchema(get);
}
var TypedRefSchema;
var init_typed_ref = __esm(() => {
  init_core();
  TypedRefSchema = class TypedRefSchema extends Schema {
    #getter;
    constructor(getter) {
      super();
      this.type = "typedRef";
      this.#getter = getter;
    }
    get validator() {
      return this.#getter.call(null);
    }
    get $type() {
      return this.validator.$type;
    }
    validateInContext(input, ctx) {
      const result = ctx.validate(input, this.validator);
      if (!result.success)
        return result;
      if (result.value.$type !== this.$type) {
        return ctx.issueInvalidPropertyValue(result.value, "$type", [this.$type]);
      }
      return result;
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema/typed-union.js
function typedUnion(refs, closed) {
  return new TypedUnionSchema(refs, closed);
}
var TypedUnionSchema;
var init_typed_union = __esm(() => {
  init_dist2();
  init_core();
  TypedUnionSchema = class TypedUnionSchema extends Schema {
    constructor(validators, closed) {
      super();
      this.type = "typedUnion";
      this.validators = validators;
      this.closed = closed;
    }
    get validatorsMap() {
      const map = new Map;
      for (const ref of this.validators)
        map.set(ref.$type, ref);
      return lazyProperty(this, "validatorsMap", map);
    }
    get $types() {
      return Array.from(this.validatorsMap.keys());
    }
    validateInContext(input, ctx) {
      if (!isPlainObject(input) || !("$type" in input)) {
        return ctx.issueUnexpectedType(input, "$typed");
      }
      const { $type } = input;
      const validator = this.validatorsMap.get($type);
      if (validator) {
        return ctx.validate(input, validator);
      }
      if (this.closed) {
        return ctx.issueInvalidPropertyValue(input, "$type", this.$types);
      }
      if (typeof $type !== "string") {
        return ctx.issueInvalidPropertyType(input, "$type", "string");
      }
      return ctx.success(input);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/schema.js
var init_schema2 = __esm(() => {
  init_array();
  init_blob2();
  init_boolean();
  init_bytes2();
  init_cid3();
  init_dict();
  init_enum();
  init_integer();
  init_lex_map();
  init_lex_value();
  init_literal();
  init_never();
  init_null();
  init_object2();
  init_regexp();
  init_string();
  init_unknown();
  init_custom();
  init_discriminated_union();
  init_intersection();
  init_nullable();
  init_optional();
  init_ref();
  init_refine();
  init_union();
  init_with_default();
  init_params();
  init_payload();
  init_record();
  init_token();
  init_typed_object();
  init_typed_ref();
  init_typed_union();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/helpers.js
function getMain(ns) {
  return "main" in ns ? ns.main : ns;
}
function atUri(authority, record, rkey) {
  switch (typeof record) {
    case "undefined": {
      assertAtIdentifierString(authority);
      return `at://${authority}`;
    }
    case "string": {
      if (!rkey) {
        throw new TypeError("Record key is required when record is a string");
      }
      assertAtIdentifierString(authority);
      assertStringFormat(record, "nsid");
      assertStringFormat(rkey, "record-key");
      return `at://${authority}/${record}/${rkey}`;
    }
    default: {
      assertAtIdentifierString(authority);
      const schema = getMain(record);
      return `at://${authority}/${schema.$type}/${schema.keySchema.parse(rkey)}`;
    }
  }
}
var lexErrorDataSchema;
var init_helpers = __esm(() => {
  init_core();
  init_schema2();
  lexErrorDataSchema = object2({
    error: regexp(/^[\w_-]+$/, "Expected ASCII constant with no whitespace"),
    message: optional(string())
  });
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/external.js
var init_external = __esm(() => {
  init_core();
  init_helpers();
  init_schema2();
});

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/walk.js
var init_walk = () => {};

// ../../node_modules/.bun/@atproto+lex-schema@0.3.2/node_modules/@atproto/lex-schema/dist/index.js
var init_dist4 = __esm(() => {
  init_external();
  init_external();
  init_walk();
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/util.js
function wait(ms, { signal } = {}) {
  return new Promise((resolve, reject) => {
    throwIfAborted(signal);
    const cleanup = () => {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);
    };
    const timeout = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      cleanup();
      reject(getAbortReason(signal));
    };
    signal?.addEventListener("abort", onAbort);
  });
}
function* walkErrorCauses(error) {
  let current = error;
  for (let depth = 0;depth < 8 && current instanceof Error; depth++) {
    yield current;
    current = current.cause;
  }
}
var init_util = () => {};

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/www-authenticate.js
function parseWWWAuthenticateHeader(header) {
  if (typeof header !== "string")
    return;
  const wwwAuthenticate = {};
  const trimmedHeader = header.trim();
  if (!trimmedHeader)
    return wwwAuthenticate;
  const parts = trimmedHeader.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  let currentParams = null;
  for (let part of parts) {
    const schemeMatch = part.trim().match(/^([^"=\s]+)(\s+.*)?$/);
    if (schemeMatch) {
      const scheme = schemeMatch[1];
      if (Object.hasOwn(wwwAuthenticate, scheme))
        return;
      const rest = schemeMatch[2]?.trim();
      if (!rest) {
        currentParams = null;
        wwwAuthenticate[scheme] = Object.create(null);
        continue;
      }
      if (!rest.includes("=")) {
        currentParams = null;
        wwwAuthenticate[scheme] = rest;
        continue;
      }
      currentParams = Object.create(null);
      wwwAuthenticate[scheme] = currentParams;
      part = rest;
    }
    if (!currentParams)
      return;
    const param = part.match(/^\s*([^"\s=]+)=(?:("[^"\\]*(?:\\.[^"\\]*)*")|([^\s,"]*))\s*$/);
    if (!param)
      return;
    const paramName = param[1];
    const paramValue = param[3] ?? param[2].slice(1, -1).replaceAll(/\\(.)/g, "$1");
    currentParams[paramName] = paramValue;
  }
  return wwwAuthenticate;
}

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/errors.js
function getStatusErrorCode(status) {
  return statusErrorCodes.get(status) ?? statusErrorCodes.get(status >= 500 ? 502 : 400);
}
function isRetryableHttpStatus(status) {
  return retryableHttpStatusCodes.has(status);
}
function isXrpcErrorPayload(payload) {
  return payload != null && payload.encoding === "application/json" && lexErrorDataSchema.matches(payload.body);
}
function isPermanentFetchFailure(cause) {
  for (const err of walkErrorCauses(cause)) {
    if (PERMANENT_FETCH_FAILURE_MESSAGES.has(err.message))
      return true;
    const code = "code" in err ? err.code : undefined;
    if (typeof code === "string" && PERMANENT_FETCH_FAILURE_CODES.has(code)) {
      return true;
    }
  }
  return false;
}
function asXrpcFailure(method, cause) {
  if (cause instanceof XrpcResponseError || cause instanceof XrpcInvalidResponseError || cause instanceof XrpcInternalError) {
    if (cause.method === method)
      return cause;
  }
  return new XrpcInternalError(method, undefined, { cause });
}
function stripHopByHopHeaders(headers) {
  const result = new Headers(headers);
  for (const name of HOP_BY_HOP_HEADERS) {
    result.delete(name);
  }
  const connection = headers.get("connection");
  if (connection) {
    for (const name of connection.split(",")) {
      result.delete(name.trim());
    }
  }
  result.delete("content-length");
  result.delete("content-encoding");
  return result;
}
function buildResponseOverviewMessage(response) {
  if (response.status < 400) {
    return `Upstream server responded with an invalid status code (${response.status})`;
  }
  return `Upstream server responded with a ${response.status} error`;
}
var STATUS_ERROR_CODES, statusErrorCodes, RETRYABLE_HTTP_STATUS_CODES, retryableHttpStatusCodes, RETRYABLE_ERROR_CODES, retryableErrorCodes, XrpcError, XrpcResponseError, XrpcAuthenticationError, XrpcInvalidResponseError, XrpcResponseValidationError, XrpcInternalError, XrpcFetchError, PERMANENT_FETCH_FAILURE_MESSAGES, PERMANENT_FETCH_FAILURE_CODES, HOP_BY_HOP_HEADERS;
var init_errors = __esm(() => {
  init_polyfill();
  init_dist2();
  init_dist4();
  init_util();
  STATUS_ERROR_CODES = [
    [400, "InvalidRequest"],
    [401, "AuthenticationRequired"],
    [403, "Forbidden"],
    [404, "XRPCNotSupported"],
    [406, "NotAcceptable"],
    [413, "PayloadTooLarge"],
    [415, "UnsupportedMediaType"],
    [429, "RateLimitExceeded"],
    [500, "InternalServerError"],
    [501, "MethodNotImplemented"],
    [502, "UpstreamFailure"],
    [503, "NotEnoughResources"],
    [504, "UpstreamTimeout"]
  ];
  statusErrorCodes = new Map(STATUS_ERROR_CODES);
  RETRYABLE_HTTP_STATUS_CODES = Object.freeze([
    408,
    425,
    429,
    500,
    502,
    503,
    504,
    522,
    524
  ]);
  retryableHttpStatusCodes = new Set(RETRYABLE_HTTP_STATUS_CODES);
  RETRYABLE_ERROR_CODES = Object.freeze(STATUS_ERROR_CODES.filter((entry) => retryableHttpStatusCodes.has(entry[0])).map(([, code]) => code));
  retryableErrorCodes = new Set(RETRYABLE_ERROR_CODES);
  XrpcError = class XrpcError extends LexError {
    constructor(method, error, message = `${error} Lexicon RPC error`, options) {
      super(error, message, options);
      this.method = method;
      this.name = "XrpcError";
      this.success = false;
    }
    matchesSchemaErrors() {
      return this.method.errors?.includes(this.error) ?? false;
    }
    [Symbol.dispose]() {}
  };
  XrpcResponseError = class XrpcResponseError extends XrpcError {
    constructor(method, response, payload, options) {
      const { error, message } = isXrpcErrorPayload(payload) ? payload.body : {
        error: getStatusErrorCode(response.status),
        message: buildResponseOverviewMessage(response)
      };
      super(method, error, message, options);
      this.response = response;
      this.payload = payload;
      this.name = "XrpcResponseError";
    }
    get reason() {
      return this;
    }
    shouldRetry() {
      return isRetryableHttpStatus(this.response.status);
    }
    toJSON() {
      const { payload } = this;
      if (isXrpcErrorPayload(payload)) {
        return payload.body;
      }
      return super.toJSON();
    }
    toDownstreamError() {
      const { status, headers } = this.response;
      return {
        status: status === 500 ? 502 : status,
        headers: stripHopByHopHeaders(headers),
        body: this.toJSON()
      };
    }
    get status() {
      return this.response.status;
    }
    get headers() {
      return this.response.headers;
    }
    get body() {
      return this.payload?.body;
    }
  };
  XrpcAuthenticationError = class XrpcAuthenticationError extends XrpcResponseError {
    constructor() {
      super(...arguments);
      this.name = "XrpcAuthenticationError";
    }
    shouldRetry() {
      return false;
    }
    #wwwAuthenticateCached;
    get wwwAuthenticate() {
      return this.#wwwAuthenticateCached ??= parseWWWAuthenticateHeader(this.response.headers.get("www-authenticate")) ?? {};
    }
  };
  XrpcInvalidResponseError = class XrpcInvalidResponseError extends XrpcError {
    constructor(method, response, payload, message = buildResponseOverviewMessage(response), options) {
      super(method, "InvalidResponse", message, options);
      this.response = response;
      this.payload = payload;
      this.name = "XrpcInvalidResponseError";
    }
    get reason() {
      return this;
    }
    shouldRetry() {
      return isRetryableHttpStatus(this.response.status);
    }
    toDownstreamError() {
      return { status: 502, body: this.toJSON() };
    }
  };
  XrpcResponseValidationError = class XrpcResponseValidationError extends XrpcInvalidResponseError {
    constructor(method, response, payload, cause) {
      super(method, response, payload, `Invalid response payload: ${cause.message}`, { cause });
      this.cause = cause;
      this.name = "XrpcResponseValidationError";
    }
  };
  XrpcInternalError = class XrpcInternalError extends XrpcError {
    constructor(method, message, options) {
      super(method, "InternalServerError", message ?? "Unable to fulfill XRPC request", options);
      this.name = "XrpcInternalError";
    }
    get reason() {
      return this;
    }
    shouldRetry() {
      return false;
    }
    toJSON() {
      return { error: this.error, message: "Internal Server Error" };
    }
    toDownstreamError() {
      return { status: 500, body: this.toJSON() };
    }
  };
  XrpcFetchError = class XrpcFetchError extends XrpcInternalError {
    constructor(method, cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      super(method, `Unexpected fetchHandler() error: ${message}`, { cause });
      this.name = "XrpcFetchError";
    }
    shouldRetry() {
      return !isPermanentFetchFailure(this.cause);
    }
    toJSON() {
      return { error: this.error, message: "Failed to perform upstream request" };
    }
    toDownstreamError() {
      return { status: 502, body: this.toJSON() };
    }
  };
  PERMANENT_FETCH_FAILURE_MESSAGES = new Set([
    "unexpected redirect",
    "redirect count exceeded",
    "bad port",
    "URL scheme must be a HTTP(S) scheme"
  ]);
  PERMANENT_FETCH_FAILURE_CODES = new Set([
    "ENOTFOUND",
    "UND_ERR_INVALID_ARG",
    "UND_ERR_NOT_SUPPORTED",
    "UND_ERR_REQ_CONTENT_LENGTH_MISMATCH",
    "UND_ERR_RES_EXCEEDED_MAX_SIZE",
    "UND_ERR_HEADERS_OVERFLOW",
    "CERT_HAS_EXPIRED",
    "CERT_NOT_YET_VALID",
    "DEPTH_ZERO_SELF_SIGNED_CERT",
    "SELF_SIGNED_CERT_IN_CHAIN",
    "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
    "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
    "ERR_TLS_CERT_ALTNAME_INVALID"
  ]);
  HOP_BY_HOP_HEADERS = new Set([
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade"
  ]);
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/record-key.js
function rkeyForCreate(ns, rkey) {
  if (rkey == null) {
    const schema = getMain(ns);
    if (schema.key === "tid")
      return;
    if (schema.key === "any")
      return;
  }
  return rkeyFor(ns, rkey);
}
function rkeyFor(ns, rkey) {
  const schema = getMain(ns);
  if (rkey != null) {
    return schema.keySchema.parse(rkey);
  }
  if (schema.key.startsWith("literal:")) {
    return schema.key.slice(8);
  }
  throw new TypeError(`An "rkey" must be provided for record key type "${schema.key}" (${schema.$type})`);
}
var init_record_key2 = __esm(() => {
  init_dist4();
});

// ../../node_modules/.bun/@atproto+lex-json@0.1.11/node_modules/@atproto/lex-json/dist/bytes.js
function parseLexBytes(input) {
  if (!input || !("$bytes" in input)) {
    return;
  }
  for (const key in input) {
    if (key !== "$bytes") {
      return;
    }
  }
  if (typeof input.$bytes !== "string") {
    return;
  }
  try {
    return fromBase64(input.$bytes);
  } catch {
    return;
  }
}
function encodeLexBytes(bytes) {
  return { $bytes: toBase64(bytes) };
}
var init_bytes3 = __esm(() => {
  init_dist2();
});

// ../../node_modules/.bun/@atproto+lex-json@0.1.11/node_modules/@atproto/lex-json/dist/json.js
var init_json = () => {};

// ../../node_modules/.bun/@atproto+lex-json@0.1.11/node_modules/@atproto/lex-json/dist/link.js
function parseLexLink(input, options) {
  if (!input || !("$link" in input)) {
    return;
  }
  for (const key in input) {
    if (key !== "$link") {
      return;
    }
  }
  const { $link } = input;
  if (typeof $link !== "string") {
    return;
  }
  if ($link.length === 0) {
    return;
  }
  if ($link.length > 2048) {
    return;
  }
  try {
    return parseCid($link, options);
  } catch {
    return;
  }
}
function encodeLexLink(cid) {
  return { $link: cid.toString() };
}
var init_link = __esm(() => {
  init_dist2();
});

// ../../node_modules/.bun/@atproto+lex-json@0.1.11/node_modules/@atproto/lex-json/dist/blob.js
function parseTypedBlobRef(input, options) {
  if (input.$type !== "blob")
    return;
  const ref = input?.ref;
  if (!ref || typeof ref !== "object")
    return;
  if ("$link" in ref) {
    const cid = parseLexLink(ref);
    if (!cid)
      return;
    const blob = { ...input, ref: cid };
    if (isTypedBlobRef(blob, options))
      return blob;
  }
  if (isTypedBlobRef(input)) {
    return input;
  }
  return;
}
var init_blob3 = __esm(() => {
  init_dist2();
  init_link();
});

// ../../node_modules/.bun/@atproto+lex-json@0.1.11/node_modules/@atproto/lex-json/dist/lex-json.js
function lexStringify(input) {
  return JSON.stringify(lexToJson(input));
}
function jsonToLex(value, options = { strict: false }) {
  switch (typeof value) {
    case "object": {
      if (value === null)
        return null;
      if (Array.isArray(value))
        return jsonArrayToLex(value, options);
      return parseSpecialJsonObject(value, options) ?? jsonObjectToLexMap(value, options);
    }
    case "number":
      if (Number.isSafeInteger(value))
        return value;
      if (options.strict === false)
        return value;
      throw new TypeError(`Invalid non-integer number: ${value}`);
    case "boolean":
    case "string":
      return value;
    default:
      throw new TypeError(`Invalid JSON value: ${typeof value}`);
  }
}
function jsonArrayToLex(input, options) {
  let copy;
  for (let i = 0;i < input.length; i++) {
    const inputItem = input[i];
    const item = jsonToLex(inputItem, options);
    if (item !== inputItem) {
      copy ??= Array.from(input);
      copy[i] = item;
    }
  }
  return copy ?? input;
}
function jsonObjectToLexMap(input, options) {
  let copy = undefined;
  for (const [key, jsonValue] of Object.entries(input)) {
    if (key === "__proto__") {
      throw new TypeError("Invalid key: __proto__");
    }
    if (jsonValue === undefined) {
      copy ??= { ...input };
      delete copy[key];
      continue;
    }
    const value = jsonToLex(jsonValue, options);
    if (value !== jsonValue) {
      copy ??= { ...input };
      copy[key] = value;
    }
  }
  return copy ?? input;
}
function lexToJson(value) {
  switch (typeof value) {
    case "object":
      if (value === null) {
        return value;
      } else if (Array.isArray(value)) {
        return lexArrayToJson(value);
      } else if (isCid(value)) {
        return encodeLexLink(value);
      } else if (ArrayBuffer.isView(value)) {
        return encodeLexBytes(value);
      } else {
        return encodeLexMap(value);
      }
    case "boolean":
    case "string":
    case "number":
      return value;
    default:
      throw new TypeError(`Invalid Lex value: ${typeof value}`);
  }
}
function lexArrayToJson(input) {
  let copy;
  for (let i = 0;i < input.length; i++) {
    const inputItem = input[i];
    const item = lexToJson(inputItem);
    if (item !== inputItem) {
      copy ??= Array.from(input);
      copy[i] = item;
    }
  }
  return copy ?? input;
}
function encodeLexMap(input) {
  let copy = undefined;
  for (const [key, lexValue] of Object.entries(input)) {
    if (key === "__proto__") {
      throw new TypeError("Invalid key: __proto__");
    }
    if (lexValue === undefined) {
      copy ??= { ...input };
      delete copy[key];
      continue;
    }
    const jsonValue = lexToJson(lexValue);
    if (jsonValue !== lexValue) {
      copy ??= { ...input };
      copy[key] = jsonValue;
    }
  }
  return copy ?? input;
}
function parseSpecialJsonObject(input, options) {
  if (input.$link !== undefined) {
    const cid = parseLexLink(input, options.strict ? STRICT_CID_CHECK_OPTIONS2 : undefined);
    if (cid)
      return cid;
    if (options.strict)
      throw new TypeError(`Invalid $link object`);
  } else if (input.$bytes !== undefined) {
    const bytes = parseLexBytes(input);
    if (bytes)
      return bytes;
    if (options.strict)
      throw new TypeError(`Invalid $bytes object`);
  } else if (input.$type !== undefined) {
    if (options.strict) {
      if (input.$type === "blob") {
        const blob = parseTypedBlobRef(input, options);
        if (blob)
          return blob;
        throw new TypeError(`Invalid blob object`);
      } else if (typeof input.$type !== "string") {
        throw new TypeError(`Invalid $type property (${typeof input.$type})`);
      } else if (input.$type.length === 0) {
        throw new TypeError(`Empty $type property`);
      }
    }
  }
  return;
}
var STRICT_CID_CHECK_OPTIONS2;
var init_lex_json = __esm(() => {
  init_dist2();
  init_blob3();
  init_bytes3();
  init_link();
  STRICT_CID_CHECK_OPTIONS2 = { flavor: "dasl" };
});

// ../../node_modules/.bun/@atproto+lex-json@0.1.11/node_modules/@atproto/lex-json/dist/index.js
var init_dist5 = __esm(() => {
  init_bytes3();
  init_json();
  init_lex_json();
  init_link();
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/types.js
function isEncodingString(contentType) {
  return contentType.includes("/");
}
var isService = (value) => {
  const hashIndex = value.indexOf("#");
  if (hashIndex < 7)
    return false;
  if (hashIndex > value.length - 3)
    return false;
  if (value.includes("#", hashIndex + 1))
    return false;
  const did = value.slice(0, hashIndex);
  return isDidString(did);
};
var init_types3 = __esm(() => {
  init_dist4();
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/response.js
function assertXrpcStreamable(method) {
  const { encoding, schema } = method.output;
  if (encoding === CONTENT_TYPE_JSON || schema) {
    throw new TypeError(`XRPC method "${method.nsid}" does not declare a binary output`);
  }
}

class XrpcResponseBase {
  get value() {
    return this;
  }
  constructor(method, status, headers, payload) {
    this.method = method;
    this.status = status;
    this.headers = headers;
    this.payload = payload;
    this.success = true;
  }
  get isParsed() {
    return this.method.output.encoding === CONTENT_TYPE_JSON;
  }
  get encoding() {
    return this.payload?.encoding;
  }
}
async function readXrpcPayload(method, response, options, stream) {
  try {
    if (stream)
      assertXrpcStreamable(method);
    if (response.status >= 400) {
      const payload = await readPayload(method, response, {
        parse: { strict: false }
      });
      if (response.status === 401) {
        throw new XrpcAuthenticationError(method, response, payload);
      }
      throw new XrpcResponseError(method, response, payload);
    }
    if (response.status < 200 || response.status >= 300) {
      throw new XrpcInvalidResponseError(method, response, undefined, `Unexpected status code ${response.status}`);
    }
    const payload = stream ? readStreamPayload(method, response) : await readPayload(method, response, {
      parse: method.output.schema || method.output.encoding === CONTENT_TYPE_JSON ? { strict: options?.strictResponseProcessing ?? true } : false
    });
    assertMethodPayloadEncoding(method, response, payload);
    if (!payload) {
      await cancelResponseBody(response, undefined, options?.onCancellationError);
      return;
    }
    if (method.output.schema && options?.validateResponse !== false) {
      const result = method.output.schema.safeParse(payload.body, {
        strict: options?.strictResponseProcessing ?? true
      });
      if (!result.success) {
        throw new XrpcResponseValidationError(method, response, payload, result.reason);
      }
      return { body: result.value, encoding: payload.encoding };
    }
    return payload;
  } catch (err) {
    await cancelResponseBody(response, err, options?.onCancellationError);
    throw err;
  }
}
function getResponseEncoding(method, response) {
  const encoding = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!encoding)
    return;
  if (!isEncodingString(encoding)) {
    const cause = new TypeError(`Invalid content-type "${encoding}" in response`);
    throw new XrpcInvalidResponseError(method, response, undefined, `Unable to parse response payload: ${cause.message}`, { cause });
  }
  return encoding;
}
function assertMethodPayloadEncoding(method, response, payload) {
  if (!method.output.matchesEncoding(payload?.encoding)) {
    throw new XrpcInvalidResponseError(method, response, payload && !isReadableStream(payload.body) ? payload : undefined, `Expected ${stringifyEncoding(method.output.encoding)} response (got ${stringifyEncoding(payload?.encoding)})`);
  }
}
async function readPayload(method, response, options) {
  try {
    const encoding = getResponseEncoding(method, response);
    if (!encoding) {
      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer.byteLength === 0)
        return;
      return {
        encoding: CONTENT_TYPE_BINARY,
        body: new Uint8Array(arrayBuffer)
      };
    }
    if (options?.parse && encoding === CONTENT_TYPE_JSON) {
      const json = await response.json();
      const body = jsonToLex(json, options.parse);
      return { encoding, body };
    }
    const arrayBuffer = await response.arrayBuffer();
    return { encoding, body: new Uint8Array(arrayBuffer) };
  } catch (cause) {
    if (cause instanceof XrpcError)
      throw cause;
    const message = "Unable to parse response payload";
    const messageDetail = cause instanceof TypeError ? cause.message : undefined;
    throw new XrpcInvalidResponseError(method, response, undefined, messageDetail ? `${message}: ${messageDetail}` : message, { cause });
  }
}
function readStreamPayload(method, response) {
  const encoding = getResponseEncoding(method, response) ?? (response.body === null || response.headers.get("content-length")?.trim() === "0" ? undefined : CONTENT_TYPE_BINARY);
  if (!encoding)
    return;
  const { body } = response;
  if (body === null) {
    const empty = new ReadableStream({ start: (c) => c.close() });
    return { encoding, body: empty };
  }
  if (isReadableStream(body))
    return { encoding, body };
  throw new XrpcInternalError(method, "Streaming response payloads is not supported by the fetch() implementation");
}
function isReadableStream(value) {
  return typeof value === "object" && value !== null && typeof value.getReader === "function" && typeof value.cancel === "function";
}
async function cancelResponseBody(response, reason, onCancellationError) {
  const { body } = response;
  if (body && !response.bodyUsed) {
    await cancelStream(body, reason, onCancellationError);
  }
}
async function cancelStream(stream, reason, onCancellationError = "propagate", ignoreFailures = false) {
  if (stream.locked || typeof stream.cancel !== "function") {
    return;
  }
  if (onCancellationError === "propagate") {
    try {
      await stream.cancel(reason);
    } catch (err) {
      if (!ignoreFailures)
        throw err;
    }
  } else {
    const errorHandler = ignoreFailures ? ignoreError : onCancellationError === "log" ? logCancellationError : onCancellationError;
    stream.cancel(reason).catch(errorHandler);
  }
}
function ignoreError() {}
function logCancellationError(err) {
  console.warn("Failed to cancel response body", err);
}
function stringifyEncoding(encoding) {
  return encoding ? `"${encoding}"` : "no payload";
}
var CONTENT_TYPE_BINARY = "application/octet-stream", CONTENT_TYPE_JSON = "application/json", XrpcResponse, XrpcStreamResponse;
var init_response = __esm(() => {
  init_polyfill();
  init_dist5();
  init_errors();
  init_types3();
  XrpcResponse = class XrpcResponse extends XrpcResponseBase {
    get body() {
      return this.payload?.body;
    }
    static async fromFetchResponse(method, response, options) {
      const payload = await readXrpcPayload(method, response, options, false);
      return new XrpcResponse(method, response.status, response.headers, payload);
    }
  };
  XrpcStreamResponse = class XrpcStreamResponse extends XrpcResponseBase {
    #response;
    #onCancellationError;
    constructor(method, response, payload, options) {
      super(method, response.status, response.headers, payload);
      this.#response = response;
      this.#onCancellationError = options?.onCancellationError;
    }
    get body() {
      return this.payload?.body;
    }
    async cancel(reason) {
      const body = this.body;
      if (body) {
        const ignoreFailures = body === this.#response.body && this.#response.bodyUsed;
        await cancelStream(body, reason, this.#onCancellationError, ignoreFailures);
      }
    }
    async[Symbol.asyncDispose]() {
      await this.cancel();
    }
    async arrayBuffer() {
      if (!this.body) {
        return;
      }
      return this.#response.arrayBuffer();
    }
    static async fromFetchResponse(method, response, options) {
      const payload = await readXrpcPayload(method, response, options, true);
      return new XrpcStreamResponse(method, response, payload, options);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/subscription-errors.js
function isRetryableSubscriptionError(error) {
  return error instanceof XrpcSubscriptionError && error.shouldRetry();
}
var XrpcSubscriptionError;
var init_subscription_errors = __esm(() => {
  init_dist2();
  XrpcSubscriptionError = class XrpcSubscriptionError extends LexError {
    constructor(method, error, message, options) {
      super(error, message, options);
      this.method = method;
      this.name = "XrpcSubscriptionError";
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/body.js
function isBlobLike(value) {
  if (value == null)
    return false;
  if (typeof value !== "object")
    return false;
  if (typeof Blob === "function" && value instanceof Blob)
    return true;
  const tag = value[Symbol.toStringTag];
  if (tag === "Blob" || tag === "File") {
    return "stream" in value && typeof value.stream === "function";
  }
  return false;
}
function isAsyncIterable(value) {
  return value != null && typeof value[Symbol.asyncIterator] === "function";
}
function asUint8ArrayArrayBuffer(bytes) {
  if (bytes.buffer instanceof ArrayBuffer) {
    return bytes;
  }
  return new Uint8Array(bytes);
}
function toReadableStream(data) {
  if ("from" in ReadableStream && typeof ReadableStream.from === "function") {
    return ReadableStream.from(data);
  }
  return toReadableStreamPonyfill(data);
}
function toReadableStreamPonyfill(data) {
  let iterator;
  return new ReadableStream({
    async pull(controller) {
      try {
        iterator ??= data[Symbol.asyncIterator]();
        const result = await iterator.next();
        if (result.done)
          controller.close();
        else
          controller.enqueue(result.value);
      } catch (err) {
        controller.error(err);
        iterator = undefined;
      }
    },
    async cancel() {
      await iterator?.return?.();
      iterator = undefined;
    }
  });
}

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/xrpc.js
async function xrpc(agentOpts, ns, options = {}) {
  const response = await xrpcSafe(agentOpts, ns, options);
  if (response.success)
    return response;
  else
    throw response;
}
async function xrpcSafe(agentOpts, ns, options = {}) {
  return xrpcRequest(agentOpts, ns, options, XrpcResponse.fromFetchResponse);
}
async function xrpcStream(agentOpts, ns, options = {}) {
  const response = await xrpcStreamSafe(agentOpts, ns, options);
  if (response.success)
    return response;
  else
    throw response;
}
async function xrpcStreamSafe(agentOpts, ns, options = {}) {
  const method = getMain(ns);
  try {
    assertXrpcStreamable(method);
  } catch (cause) {
    return asXrpcFailure(method, cause);
  }
  return xrpcRequest(agentOpts, ns, options, XrpcStreamResponse.fromFetchResponse);
}
async function xrpcRequest(agentOpts, ns, options, fromFetchResponse) {
  const method = getMain(ns);
  for (let counter = 1;; counter++) {
    throwIfAborted(options.signal);
    try {
      const agent = buildAgent(agentOpts);
      const url = await xrpcRequestUrl(method, options);
      const request = await xrpcRequestInit(method, options);
      const response = await agent.fetchHandler(url, request).catch((err) => {
        const cause = extractFetchErrorCause(err);
        throw new XrpcFetchError(method, cause);
      });
      return await fromFetchResponse(method, response, options);
    } catch (cause) {
      const failure = asXrpcFailure(method, cause);
      if (typeof ReadableStream === "function" && options.body instanceof ReadableStream || isAsyncIterable(options.body)) {
        return failure;
      }
      const waitTime = getRetryWaitTime(failure, options, counter);
      if (waitTime == null) {
        return failure;
      }
      await wait(waitTime, options);
    }
  }
}
async function xrpcRequestUrl(method, { params: paramsInput, signal, validateRequest = true }) {
  const path = `/xrpc/${method.nsid}`;
  const { parameters } = method;
  if (!parameters)
    return path;
  const paramsObject = typeof paramsInput === "function" ? await paramsInput() : paramsInput;
  if (signal)
    throwIfAborted(signal);
  const paramsParsed = validateRequest ? parameters.parse(paramsObject ?? {}) : paramsObject;
  if (!paramsParsed)
    return path;
  const queryString = paramsToURLSearchParams(paramsParsed);
  if (!queryString.size)
    return path;
  return `${path}?${queryString}`;
}
async function xrpcRequestInit(schema, options) {
  const headers = await buildXrpcRequestHeaders(options);
  throwIfAborted(options.signal);
  if (schema.output.encoding) {
    headers.set("accept", schema.output.encoding);
  }
  if (headers.has("content-type")) {
    const contentType = headers.get("content-type");
    throw new TypeError(`Unexpected content-type header (${contentType})`);
  }
  if ("input" in schema) {
    const encodingHint = options.encoding;
    const input = xrpcProcedureInput(schema, options, encodingHint);
    if (input) {
      headers.set("content-type", input.encoding);
    } else if (encodingHint != null) {
      throw new TypeError(`Unexpected encoding hint (${encodingHint})`);
    }
    return {
      duplex: "half",
      redirect: options.redirect ?? "follow",
      referrerPolicy: "strict-origin-when-cross-origin",
      mode: "cors",
      signal: options.signal,
      method: "POST",
      headers,
      body: input?.body
    };
  }
  return {
    duplex: "half",
    redirect: options.redirect ?? "follow",
    referrerPolicy: "strict-origin-when-cross-origin",
    mode: "cors",
    signal: options.signal,
    method: "GET",
    headers
  };
}
function xrpcProcedureInput(method, options, encodingHint) {
  const { input } = method;
  const { body } = options;
  if (options.validateRequest) {
    input.schema?.check(body);
  }
  if (input.encoding === "application/json") {
    if (!isLexScalar(body) && !isPlainObject(body) && !Array.isArray(body)) {
      throw new TypeError(`Expected LexValue body, got ${typeof body}`);
    }
    return buildPayload(input, lexStringify(body), encodingHint);
  }
  switch (typeof body) {
    case "undefined":
    case "string":
      return buildPayload(input, body, encodingHint);
    case "object": {
      if (body === null)
        break;
      if (ArrayBuffer.isView(body)) {
        return buildPayload(input, asUint8ArrayArrayBuffer(body), encodingHint);
      } else if (body instanceof ArrayBuffer || typeof ReadableStream === "function" && body instanceof ReadableStream) {
        return buildPayload(input, body, encodingHint);
      } else if (isAsyncIterable(body)) {
        return buildPayload(input, toReadableStream(body), encodingHint);
      } else if (isBlobLike(body)) {
        return buildPayload(input, body, encodingHint || body.type);
      }
    }
  }
  throw new TypeError(`Invalid ${typeof body} body for ${input.encoding} encoding`);
}
function buildPayload(schema, body, encodingHint) {
  if (schema.encoding === undefined) {
    if (body !== undefined) {
      throw new TypeError(`Endpoint expects no payload`);
    }
    return null;
  }
  if (body === undefined) {
    throw new TypeError(`A request body is expected but none was provided`);
  }
  const encoding = buildEncoding(schema, encodingHint);
  return { encoding, body };
}
function buildEncoding(schema, encodingHint) {
  if (!schema.encoding) {
    throw new TypeError("Unexpected payload");
  }
  if (encodingHint?.length) {
    if (!schema.matchesEncoding(encodingHint)) {
      throw new TypeError(`Cannot send a body with content-type "${encodingHint}" for "${schema.encoding}" encoding`);
    }
    return encodingHint;
  }
  if (schema.encoding === "*/*") {
    return "application/octet-stream";
  }
  if (schema.encoding.startsWith("text/")) {
    return schema.encoding.includes("*") ? "text/plain; charset=utf-8" : `${schema.encoding}; charset=utf-8`;
  }
  if (!schema.encoding.includes("*")) {
    return schema.encoding;
  }
  throw new TypeError(`Unable to determine payload encoding. Please provide a 'content-type' header matching ${schema.encoding}.`);
}
function extractFetchErrorCause(err) {
  if (err instanceof TypeError && err.message === "fetch failed" && err.cause !== undefined) {
    return err.cause;
  }
  return err;
}
function getRetryWaitTime(failure, options, counter) {
  const { retry, maxRetries = 0, minRetryTimeout = 500, maxRetryTimeout = 30000, retryTimeoutFactor = 2, retryHeaders = true } = options;
  if (counter > maxRetries) {
    return;
  }
  const shouldRetry = retry ? retry(failure, { counter }) : failure.shouldRetry();
  if (!shouldRetry) {
    return;
  }
  const waitTime = retryHeaders && failure instanceof XrpcResponseError ? getWaitTimeFromHeaders(failure.headers) : undefined;
  return Math.min(maxRetryTimeout, waitTime ?? minRetryTimeout * retryTimeoutFactor ** (counter - 1));
}
function getWaitTimeFromHeaders(headers) {
  const retryAfterHeader = headers.get("retry-after");
  if (retryAfterHeader) {
    const waitTime = /^\s*\d+\s*$/.test(retryAfterHeader) ? Number(retryAfterHeader) * 1000 : new Date(retryAfterHeader).getTime() - Date.now();
    if (waitTime > 0)
      return waitTime;
  }
  const resetsAt = headers.get("RateLimit-Reset");
  if (resetsAt) {
    const waitTime = Number(resetsAt) * 1000 - Date.now();
    if (waitTime > 0)
      return waitTime;
  }
}
var init_xrpc = __esm(() => {
  init_dist2();
  init_dist5();
  init_dist4();
  init_agent();
  init_errors();
  init_response();
  init_util();
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/index.js
var init_dist6 = __esm(() => {
  init_agent();
  init_errors();
  init_record_key2();
  init_response();
  init_subscription_errors();
  init_types3();
  init_xrpc();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/defs.defs.js
var $nsid = "com.atproto.repo.defs", commitMeta;
var init_defs_defs = __esm(() => {
  init_dist4();
  commitMeta = /* @__PURE__ */ typedObject($nsid, "commitMeta", /* @__PURE__ */ object2({ cid: /* @__PURE__ */ string({ format: "cid" }), rev: /* @__PURE__ */ string({ format: "tid" }) }));
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/applyWrites.defs.js
var $nsid2 = "com.atproto.repo.applyWrites", $params, $input, $output, main, $lxm, create2, update, delete$0, createResult, updateResult, deleteResult;
var init_applyWrites_defs = __esm(() => {
  init_dist4();
  init_defs_defs();
  $params = /* @__PURE__ */ params();
  $input = /* @__PURE__ */ jsonPayload({ repo: /* @__PURE__ */ string({ format: "at-identifier" }), validate: /* @__PURE__ */ optional(/* @__PURE__ */ boolean()), writes: /* @__PURE__ */ array(/* @__PURE__ */ typedUnion([/* @__PURE__ */ typedRef(() => create2), /* @__PURE__ */ typedRef(() => update), /* @__PURE__ */ typedRef(() => delete$0)], true)), swapCommit: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "cid" })) });
  $output = /* @__PURE__ */ jsonPayload({ commit: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => commitMeta)), results: /* @__PURE__ */ optional(/* @__PURE__ */ array(/* @__PURE__ */ typedUnion([/* @__PURE__ */ typedRef(() => createResult), /* @__PURE__ */ typedRef(() => updateResult), /* @__PURE__ */ typedRef(() => deleteResult)], true))) });
  main = /* @__PURE__ */ procedure($nsid2, $params, $input, $output, ["InvalidSwap"]);
  $lxm = $nsid2;
  create2 = /* @__PURE__ */ typedObject($nsid2, "create", /* @__PURE__ */ object2({ collection: /* @__PURE__ */ string({ format: "nsid" }), rkey: /* @__PURE__ */ optional(/* @__PURE__ */ string({ maxLength: 512, format: "record-key" })), value: /* @__PURE__ */ lexMap() }));
  update = /* @__PURE__ */ typedObject($nsid2, "update", /* @__PURE__ */ object2({ collection: /* @__PURE__ */ string({ format: "nsid" }), rkey: /* @__PURE__ */ string({ format: "record-key" }), value: /* @__PURE__ */ lexMap() }));
  delete$0 = /* @__PURE__ */ typedObject($nsid2, "delete", /* @__PURE__ */ object2({ collection: /* @__PURE__ */ string({ format: "nsid" }), rkey: /* @__PURE__ */ string({ format: "record-key" }) }));
  createResult = /* @__PURE__ */ typedObject($nsid2, "createResult", /* @__PURE__ */ object2({ uri: /* @__PURE__ */ string({ format: "at-uri" }), cid: /* @__PURE__ */ string({ format: "cid" }), validationStatus: /* @__PURE__ */ optional(/* @__PURE__ */ string()) }));
  updateResult = /* @__PURE__ */ typedObject($nsid2, "updateResult", /* @__PURE__ */ object2({ uri: /* @__PURE__ */ string({ format: "at-uri" }), cid: /* @__PURE__ */ string({ format: "cid" }), validationStatus: /* @__PURE__ */ optional(/* @__PURE__ */ string()) }));
  deleteResult = /* @__PURE__ */ typedObject($nsid2, "deleteResult", /* @__PURE__ */ object2({}));
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/applyWrites.js
var exports_applyWrites = {};
__export(exports_applyWrites, {
  $input: () => $input,
  $lxm: () => $lxm,
  $nsid: () => $nsid2,
  $output: () => $output,
  $params: () => $params,
  create: () => create2,
  createResult: () => createResult,
  default: () => main,
  delete: () => delete$0,
  deleteResult: () => deleteResult,
  main: () => main,
  update: () => update,
  updateResult: () => updateResult
});
var init_applyWrites = __esm(() => {
  init_applyWrites_defs();
  init_applyWrites_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/createRecord.defs.js
var $nsid3 = "com.atproto.repo.createRecord", $params2, $input2, $output2, main2, $lxm2;
var init_createRecord_defs = __esm(() => {
  init_dist4();
  init_defs_defs();
  $params2 = /* @__PURE__ */ params();
  $input2 = /* @__PURE__ */ jsonPayload({ repo: /* @__PURE__ */ string({ format: "at-identifier" }), collection: /* @__PURE__ */ string({ format: "nsid" }), rkey: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "record-key", maxLength: 512 })), validate: /* @__PURE__ */ optional(/* @__PURE__ */ boolean()), record: /* @__PURE__ */ lexMap(), swapCommit: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "cid" })) });
  $output2 = /* @__PURE__ */ jsonPayload({ uri: /* @__PURE__ */ string({ format: "at-uri" }), cid: /* @__PURE__ */ string({ format: "cid" }), commit: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => commitMeta)), validationStatus: /* @__PURE__ */ optional(/* @__PURE__ */ string()) });
  main2 = /* @__PURE__ */ procedure($nsid3, $params2, $input2, $output2, ["InvalidSwap"]);
  $lxm2 = $nsid3;
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/createRecord.js
var exports_createRecord = {};
__export(exports_createRecord, {
  $input: () => $input2,
  $lxm: () => $lxm2,
  $nsid: () => $nsid3,
  $output: () => $output2,
  $params: () => $params2,
  default: () => main2,
  main: () => main2
});
var init_createRecord = __esm(() => {
  init_createRecord_defs();
  init_createRecord_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/deleteRecord.defs.js
var $nsid4 = "com.atproto.repo.deleteRecord", $params3, $input3, $output3, main3, $lxm3;
var init_deleteRecord_defs = __esm(() => {
  init_dist4();
  init_defs_defs();
  $params3 = /* @__PURE__ */ params();
  $input3 = /* @__PURE__ */ jsonPayload({ repo: /* @__PURE__ */ string({ format: "at-identifier" }), collection: /* @__PURE__ */ string({ format: "nsid" }), rkey: /* @__PURE__ */ string({ format: "record-key" }), swapRecord: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "cid" })), swapCommit: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "cid" })) });
  $output3 = /* @__PURE__ */ jsonPayload({ commit: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => commitMeta)) });
  main3 = /* @__PURE__ */ procedure($nsid4, $params3, $input3, $output3, ["InvalidSwap"]);
  $lxm3 = $nsid4;
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/deleteRecord.js
var exports_deleteRecord = {};
__export(exports_deleteRecord, {
  $input: () => $input3,
  $lxm: () => $lxm3,
  $nsid: () => $nsid4,
  $output: () => $output3,
  $params: () => $params3,
  default: () => main3,
  main: () => main3
});
var init_deleteRecord = __esm(() => {
  init_deleteRecord_defs();
  init_deleteRecord_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/getRecord.defs.js
var $nsid5 = "com.atproto.repo.getRecord", $params4, $output4, main4, $lxm4;
var init_getRecord_defs = __esm(() => {
  init_dist4();
  $params4 = /* @__PURE__ */ params({ repo: /* @__PURE__ */ string({ format: "at-identifier" }), collection: /* @__PURE__ */ string({ format: "nsid" }), rkey: /* @__PURE__ */ string({ format: "record-key" }), cid: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "cid" })) });
  $output4 = /* @__PURE__ */ jsonPayload({ uri: /* @__PURE__ */ string({ format: "at-uri" }), cid: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "cid" })), value: /* @__PURE__ */ lexMap() });
  main4 = /* @__PURE__ */ query($nsid5, $params4, $output4, ["RecordNotFound"]);
  $lxm4 = $nsid5;
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/getRecord.js
var exports_getRecord = {};
__export(exports_getRecord, {
  $lxm: () => $lxm4,
  $nsid: () => $nsid5,
  $output: () => $output4,
  $params: () => $params4,
  default: () => main4,
  main: () => main4
});
var init_getRecord = __esm(() => {
  init_getRecord_defs();
  init_getRecord_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/listRecords.defs.js
var $nsid6 = "com.atproto.repo.listRecords", $params5, $output5, main5, $lxm5, record$0;
var init_listRecords_defs = __esm(() => {
  init_dist4();
  $params5 = /* @__PURE__ */ params({ repo: /* @__PURE__ */ string({ format: "at-identifier" }), collection: /* @__PURE__ */ string({ format: "nsid" }), limit: /* @__PURE__ */ optional(/* @__PURE__ */ withDefault(/* @__PURE__ */ integer({ minimum: 1, maximum: 100 }), 50)), cursor: /* @__PURE__ */ optional(/* @__PURE__ */ string()), reverse: /* @__PURE__ */ optional(/* @__PURE__ */ boolean()) });
  $output5 = /* @__PURE__ */ jsonPayload({ cursor: /* @__PURE__ */ optional(/* @__PURE__ */ string()), records: /* @__PURE__ */ array(/* @__PURE__ */ ref(() => record$0)) });
  main5 = /* @__PURE__ */ query($nsid6, $params5, $output5);
  $lxm5 = $nsid6;
  record$0 = /* @__PURE__ */ typedObject($nsid6, "record", /* @__PURE__ */ object2({ uri: /* @__PURE__ */ string({ format: "at-uri" }), cid: /* @__PURE__ */ string({ format: "cid" }), value: /* @__PURE__ */ lexMap() }));
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/listRecords.js
var exports_listRecords = {};
__export(exports_listRecords, {
  $lxm: () => $lxm5,
  $nsid: () => $nsid6,
  $output: () => $output5,
  $params: () => $params5,
  default: () => main5,
  main: () => main5,
  record: () => record$0
});
var init_listRecords = __esm(() => {
  init_listRecords_defs();
  init_listRecords_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/putRecord.defs.js
var $nsid7 = "com.atproto.repo.putRecord", $params6, $input4, $output6, main6, $lxm6;
var init_putRecord_defs = __esm(() => {
  init_dist4();
  init_defs_defs();
  $params6 = /* @__PURE__ */ params();
  $input4 = /* @__PURE__ */ jsonPayload({ repo: /* @__PURE__ */ string({ format: "at-identifier" }), collection: /* @__PURE__ */ string({ format: "nsid" }), rkey: /* @__PURE__ */ string({ format: "record-key", maxLength: 512 }), validate: /* @__PURE__ */ optional(/* @__PURE__ */ boolean()), record: /* @__PURE__ */ lexMap(), swapRecord: /* @__PURE__ */ optional(/* @__PURE__ */ nullable(/* @__PURE__ */ string({ format: "cid" }))), swapCommit: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "cid" })) });
  $output6 = /* @__PURE__ */ jsonPayload({ uri: /* @__PURE__ */ string({ format: "at-uri" }), cid: /* @__PURE__ */ string({ format: "cid" }), commit: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => commitMeta)), validationStatus: /* @__PURE__ */ optional(/* @__PURE__ */ string()) });
  main6 = /* @__PURE__ */ procedure($nsid7, $params6, $input4, $output6, ["InvalidSwap"]);
  $lxm6 = $nsid7;
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/putRecord.js
var exports_putRecord = {};
__export(exports_putRecord, {
  $input: () => $input4,
  $lxm: () => $lxm6,
  $nsid: () => $nsid7,
  $output: () => $output6,
  $params: () => $params6,
  default: () => main6,
  main: () => main6
});
var init_putRecord = __esm(() => {
  init_putRecord_defs();
  init_putRecord_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/uploadBlob.defs.js
var $nsid8 = "com.atproto.repo.uploadBlob", $params7, $input5, $output7, main7, $lxm7;
var init_uploadBlob_defs = __esm(() => {
  init_dist4();
  $params7 = /* @__PURE__ */ params();
  $input5 = /* @__PURE__ */ payload("*/*");
  $output7 = /* @__PURE__ */ jsonPayload({ blob: /* @__PURE__ */ blob2() });
  main7 = /* @__PURE__ */ procedure($nsid8, $params7, $input5, $output7);
  $lxm7 = $nsid8;
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/uploadBlob.js
var exports_uploadBlob = {};
__export(exports_uploadBlob, {
  $input: () => $input5,
  $lxm: () => $lxm7,
  $nsid: () => $nsid8,
  $output: () => $output7,
  $params: () => $params7,
  default: () => main7,
  main: () => main7
});
var init_uploadBlob = __esm(() => {
  init_uploadBlob_defs();
  init_uploadBlob_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/sync/getBlob.defs.js
var $nsid9 = "com.atproto.sync.getBlob", $params8, $output8, main8, $lxm8;
var init_getBlob_defs = __esm(() => {
  init_dist4();
  $params8 = /* @__PURE__ */ params({ did: /* @__PURE__ */ string({ format: "did" }), cid: /* @__PURE__ */ string({ format: "cid" }) });
  $output8 = /* @__PURE__ */ payload("*/*");
  main8 = /* @__PURE__ */ query($nsid9, $params8, $output8, ["BlobNotFound", "RepoNotFound", "RepoTakendown", "RepoSuspended", "RepoDeactivated"]);
  $lxm8 = $nsid9;
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/sync/getBlob.js
var exports_getBlob = {};
__export(exports_getBlob, {
  $lxm: () => $lxm8,
  $nsid: () => $nsid9,
  $output: () => $output8,
  $params: () => $params8,
  default: () => main8,
  main: () => main8
});
var init_getBlob = __esm(() => {
  init_getBlob_defs();
  init_getBlob_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/util.js
function applyDefaults(options, ...defaults) {
  const combined = { ...options };
  for (const def of defaults) {
    for (const key of Object.keys(def)) {
      if (combined[key] === undefined) {
        combined[key] = def[key];
      }
    }
  }
  return combined;
}

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo/defs.js
var exports_defs = {};
__export(exports_defs, {
  $nsid: () => $nsid,
  commitMeta: () => commitMeta
});
var init_defs = __esm(() => {
  init_defs_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/repo.js
var exports_repo = {};
__export(exports_repo, {
  applyWrites: () => exports_applyWrites,
  createRecord: () => exports_createRecord,
  defs: () => exports_defs,
  deleteRecord: () => exports_deleteRecord,
  getRecord: () => exports_getRecord,
  listRecords: () => exports_listRecords,
  putRecord: () => exports_putRecord,
  uploadBlob: () => exports_uploadBlob
});
var init_repo = __esm(() => {
  init_applyWrites();
  init_deleteRecord();
  init_getRecord();
  init_listRecords();
  init_putRecord();
  init_uploadBlob();
  init_createRecord();
  init_defs();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto/sync.js
var exports_sync = {};
__export(exports_sync, {
  getBlob: () => exports_getBlob
});
var init_sync = __esm(() => {
  init_getBlob();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com/atproto.js
var exports_atproto = {};
__export(exports_atproto, {
  repo: () => exports_repo,
  sync: () => exports_sync
});
var init_atproto2 = __esm(() => {
  init_repo();
  init_sync();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/com.js
var init_com = __esm(() => {
  init_atproto2();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/lexicons/index.js
var init_lexicons = __esm(() => {
  init_com();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/write-operation-builder.js
class WriteOperationHelper {
  constructor() {}
  create(ns, input, options = {}) {
    const schema = getMain(ns);
    const value = schema.build(input);
    return exports_atproto.repo.applyWrites.create.$build({
      collection: schema.$type,
      value,
      rkey: rkeyForCreate(schema, options?.rkey)
    });
  }
  update(ns, input, options = {}) {
    const schema = getMain(ns);
    const value = schema.build(input);
    return exports_atproto.repo.applyWrites.update.$build({
      collection: schema.$type,
      value,
      rkey: rkeyFor(schema, options?.rkey)
    });
  }
  delete(ns, options = {}) {
    const schema = getMain(ns);
    return exports_atproto.repo.applyWrites.delete.$build({
      collection: schema.$type,
      rkey: rkeyFor(schema, options?.rkey)
    });
  }
  static build(factory) {
    return Array.from(factory(new WriteOperationHelper));
  }
}
var init_write_operation_builder = __esm(() => {
  init_dist6();
  init_dist4();
  init_lexicons();
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/client.js
function processListRecord(record) {
  const result = this.safeValidate(record.value);
  if (result.success) {
    return { ...record, valid: true, value: result.value };
  } else {
    return { ...record, valid: false, error: result.reason };
  }
}
var Client;
var init_client2 = __esm(() => {
  init_dist6();
  init_dist4();
  init_applyWrites();
  init_createRecord();
  init_deleteRecord();
  init_getRecord();
  init_listRecords();
  init_putRecord();
  init_uploadBlob();
  init_getBlob();
  init_write_operation_builder();
  Client = class Client {
    static {
      this.appLabelers = [];
    }
    static configure(opts) {
      if (opts.appLabelers)
        this.appLabelers = [...opts.appLabelers];
    }
    constructor(agent, options = {}) {
      this.agent = buildAgent(agent);
      this.headers = new Headers(options.headers);
      const service = this.headers.get("atproto-proxy")?.trim();
      this.xrpcDefaults = Object.freeze({
        service: options.service === undefined && service != null && isService(service) ? service : options.service ?? null,
        labelers: new Set(options.labelers),
        appLabelers: options.appLabelers != null ? new Set(options.appLabelers) : options.appLabelers,
        validateRequest: options.validateRequest ?? false,
        redirect: options.redirect ?? "follow",
        validateResponse: options.validateResponse ?? true,
        strictResponseProcessing: options.strictResponseProcessing ?? true,
        onCancellationError: options.onCancellationError ?? "propagate"
      });
    }
    get did() {
      return this.agent.did;
    }
    get assertDid() {
      this.assertAuthenticated();
      return this.did;
    }
    get service() {
      return this.xrpcDefaults.service;
    }
    get labelers() {
      return this.xrpcDefaults.labelers;
    }
    assertAuthenticated() {
      if (!this.did)
        throw new Error("Client is not authenticated");
    }
    setLabelers(labelers = []) {
      this.clearLabelers();
      this.addLabelers(labelers);
    }
    addLabelers(labelers) {
      for (const labeler of labelers)
        this.xrpcDefaults.labelers.add(labeler);
    }
    clearLabelers() {
      this.xrpcDefaults.labelers.clear();
    }
    async xrpc(ns, options = {}) {
      return xrpc(this.agent, ns, this.buildXrpcOptions(options));
    }
    async xrpcSafe(ns, options = {}) {
      return xrpcSafe(this.agent, ns, this.buildXrpcOptions(options));
    }
    async xrpcStream(ns, options = {}) {
      return xrpcStream(this.agent, ns, this.buildXrpcOptions(options));
    }
    async xrpcStreamSafe(ns, options = {}) {
      return xrpcStreamSafe(this.agent, ns, this.buildXrpcOptions(options));
    }
    buildXrpcOptions(options) {
      const combined = applyDefaults(options, this.xrpcDefaults);
      if (combined.appLabelers === undefined) {
        combined.appLabelers = this.constructor.appLabelers;
      }
      const { headers } = options;
      combined.headers = typeof headers === "function" ? async () => mergeHeaders(this.headers, await headers()) : mergeHeaders(this.headers, headers);
      return combined;
    }
    async createRecord(record, rkey, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main2, {
        ...options,
        service,
        labelers,
        body: {
          repo: options?.repo ?? this.assertDid,
          collection: record.$type,
          record,
          rkey,
          validate: options?.validate,
          swapCommit: options?.swapCommit
        }
      });
    }
    async deleteRecord(collection, rkey, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main3, {
        ...options,
        service,
        labelers,
        body: {
          repo: options?.repo ?? this.assertDid,
          collection,
          rkey,
          swapCommit: options?.swapCommit,
          swapRecord: options?.swapRecord
        }
      });
    }
    async getRecord(collection, rkey, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main4, {
        ...options,
        service,
        labelers,
        params: {
          repo: options?.repo ?? this.assertDid,
          collection,
          rkey
        }
      });
    }
    async putRecord(record, rkey, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main6, {
        ...options,
        service,
        labelers,
        body: {
          repo: options?.repo ?? this.assertDid,
          collection: record.$type,
          rkey,
          record,
          validate: options?.validate,
          swapCommit: options?.swapCommit,
          swapRecord: options?.swapRecord
        }
      });
    }
    async listRecords(nsid, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main5, {
        ...options,
        service,
        labelers,
        params: {
          repo: options?.repo ?? this.assertDid,
          collection: nsid,
          cursor: options?.cursor,
          limit: options?.limit,
          reverse: options?.reverse
        }
      });
    }
    async applyWrites(factory, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main, {
        ...options,
        service,
        labelers,
        body: {
          repo: options?.repo ?? this.assertDid,
          writes: WriteOperationHelper.build(factory),
          validate: options?.validate,
          swapCommit: options?.swapCommit
        }
      });
    }
    async uploadBlob(body, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main7, { ...options, service, labelers, body });
    }
    async getBlob(did, cid, { service = null, labelers = null, ...options } = {}) {
      return this.xrpc(main8, {
        ...options,
        service,
        labelers,
        params: { did, cid }
      });
    }
    async getBlobStream(did, cid, { service = null, labelers = null, ...options } = {}) {
      return this.xrpcStream(main8, {
        ...options,
        service,
        labelers,
        params: { did, cid }
      });
    }
    async call(ns, arg, options = {}) {
      const method = getMain(ns);
      if (typeof method === "function") {
        return method(this, arg, options);
      }
      if (method instanceof Procedure) {
        const result = await this.xrpc(method, { ...options, body: arg });
        return result.body;
      } else if (method instanceof Query) {
        const result = await this.xrpc(method, { ...options, params: arg });
        return result.body;
      } else {
        throw new TypeError("Invalid lexicon");
      }
    }
    async create(ns, input, options = {}) {
      const schema = getMain(ns);
      const record = schema.build(input);
      if (options?.validateRequest)
        schema.validate(record);
      const rkey = rkeyForCreate(schema, options?.rkey);
      const response = await this.createRecord(record, rkey, options);
      return response.body;
    }
    async delete(ns, options = {}) {
      const schema = getMain(ns);
      const rkey = rkeyFor(schema, options.rkey);
      const response = await this.deleteRecord(schema.$type, rkey, options);
      return response.body;
    }
    async get(ns, options = {}) {
      const schema = getMain(ns);
      const rkey = rkeyFor(schema, options.rkey);
      const response = await this.getRecord(schema.$type, rkey, options);
      const value = schema.validate(response.body.value);
      return { ...response.body, value };
    }
    async put(ns, input, options = {}) {
      const schema = getMain(ns);
      const record = schema.build(input);
      if (options?.validateRequest)
        schema.validate(record);
      const rkey = rkeyFor(schema, options.rkey);
      const response = await this.putRecord(record, rkey, options);
      return response.body;
    }
    async list(ns, options) {
      const schema = getMain(ns);
      const { body } = await this.listRecords(schema.$type, options);
      const records = body.records.map(processListRecord, schema);
      return { ...body, records };
    }
    async* listAll(ns, { maxRetries = 3, ...options } = {}) {
      const schema = getMain(ns);
      do {
        throwIfAborted(options.signal);
        const { body } = await this.listRecords(schema.$type, {
          ...options,
          maxRetries
        });
        for (const record of body.records) {
          yield processListRecord.call(schema, record);
        }
        if (body.cursor && body.cursor === options.cursor) {
          return;
        }
        options.cursor = body.cursor;
      } while (options.cursor);
    }
  };
});

// ../../node_modules/.bun/@atproto+lex-client@0.7.0/node_modules/@atproto/lex-client/dist/index.js
var init_dist7 = __esm(() => {
  init_dist6();
  init_client2();
  init_write_operation_builder();
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/is.js
function is(value) {
  if (value === null) {
    return "null";
  }
  if (value === undefined) {
    return "undefined";
  }
  if (value === true || value === false) {
    return "boolean";
  }
  const typeOf = typeof value;
  if (typeOf === "string" || typeOf === "number" || typeOf === "bigint" || typeOf === "symbol") {
    return typeOf;
  }
  if (typeOf === "function") {
    return "Function";
  }
  if (Array.isArray(value)) {
    return "Array";
  }
  if (value instanceof Uint8Array) {
    return "Uint8Array";
  }
  if (value.constructor === Object) {
    return "Object";
  }
  const objectType = getObjectType(value);
  if (objectType) {
    return objectType;
  }
  return "Object";
}
function getObjectType(value) {
  const objectTypeName = Object.prototype.toString.call(value).slice(8, -1);
  if (objectTypeNames.includes(objectTypeName)) {
    return objectTypeName;
  }
  return;
}
var objectTypeNames;
var init_is = __esm(() => {
  objectTypeNames = [
    "Object",
    "RegExp",
    "Date",
    "Error",
    "Map",
    "Set",
    "WeakMap",
    "WeakSet",
    "ArrayBuffer",
    "SharedArrayBuffer",
    "DataView",
    "Promise",
    "URL",
    "HTMLElement",
    "Int8Array",
    "Uint8ClampedArray",
    "Int16Array",
    "Uint16Array",
    "Int32Array",
    "Uint32Array",
    "Float32Array",
    "Float64Array",
    "BigInt64Array",
    "BigUint64Array"
  ];
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/token.js
class Type {
  constructor(major, name, terminal) {
    this.major = major;
    this.majorEncoded = major << 5;
    this.name = name;
    this.terminal = terminal;
  }
  toString() {
    return `Type[${this.major}].${this.name}`;
  }
  compare(typ) {
    return this.major < typ.major ? -1 : this.major > typ.major ? 1 : 0;
  }
  static equals(a, b) {
    return a === b || a.major === b.major && a.name === b.name;
  }
}

class Token {
  constructor(type, value, encodedLength) {
    this.type = type;
    this.value = value;
    this.encodedLength = encodedLength;
    this.encodedBytes = undefined;
    this.byteValue = undefined;
  }
  toString() {
    return `Token[${this.type}].${this.value}`;
  }
}
var init_token2 = __esm(() => {
  Type.uint = new Type(0, "uint", true);
  Type.negint = new Type(1, "negint", true);
  Type.bytes = new Type(2, "bytes", true);
  Type.string = new Type(3, "string", true);
  Type.array = new Type(4, "array", false);
  Type.map = new Type(5, "map", false);
  Type.tag = new Type(6, "tag", false);
  Type.float = new Type(7, "float", true);
  Type.false = new Type(7, "false", true);
  Type.true = new Type(7, "true", true);
  Type.null = new Type(7, "null", true);
  Type.undefined = new Type(7, "undefined", true);
  Type.break = new Type(7, "break", true);
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/byte-utils.js
function isBuffer(buf) {
  return useBuffer2 && globalThis.Buffer.isBuffer(buf);
}
function asU8A(buf) {
  if (!(buf instanceof Uint8Array)) {
    return Uint8Array.from(buf);
  }
  return isBuffer(buf) ? new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength) : buf;
}
function compare(b1, b2) {
  if (isBuffer(b1) && isBuffer(b2)) {
    return b1.compare(b2);
  }
  for (let i = 0;i < b1.length; i++) {
    if (b1[i] === b2[i]) {
      continue;
    }
    return b1[i] < b2[i] ? -1 : 1;
  }
  return 0;
}
function utf8ToBytes(str) {
  const out = [];
  let p = 0;
  for (let i = 0;i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 128) {
      out[p++] = c;
    } else if (c < 2048) {
      out[p++] = c >> 6 | 192;
      out[p++] = c & 63 | 128;
    } else if ((c & 64512) === 55296 && i + 1 < str.length && (str.charCodeAt(i + 1) & 64512) === 56320) {
      c = 65536 + ((c & 1023) << 10) + (str.charCodeAt(++i) & 1023);
      out[p++] = c >> 18 | 240;
      out[p++] = c >> 12 & 63 | 128;
      out[p++] = c >> 6 & 63 | 128;
      out[p++] = c & 63 | 128;
    } else {
      if (c >= 55296 && c <= 57343) {
        c = 65533;
      }
      out[p++] = c >> 12 | 224;
      out[p++] = c >> 6 & 63 | 128;
      out[p++] = c & 63 | 128;
    }
  }
  return out;
}
var useBuffer2, textEncoder, FROM_STRING_THRESHOLD_BUFFER = 24, FROM_STRING_THRESHOLD_TEXTENCODER = 200, fromString, fromArray = (arr) => {
  return Uint8Array.from(arr);
}, slice, concat, alloc;
var init_byte_utils = __esm(() => {
  useBuffer2 = globalThis.process && !globalThis.process.browser && globalThis.Buffer && typeof globalThis.Buffer.isBuffer === "function";
  textEncoder = new TextEncoder;
  fromString = useBuffer2 ? (string) => {
    return string.length >= FROM_STRING_THRESHOLD_BUFFER ? globalThis.Buffer.from(string) : utf8ToBytes(string);
  } : (string) => {
    return string.length >= FROM_STRING_THRESHOLD_TEXTENCODER ? textEncoder.encode(string) : utf8ToBytes(string);
  };
  slice = useBuffer2 ? (bytes, start, end) => {
    if (isBuffer(bytes)) {
      return new Uint8Array(bytes.subarray(start, end));
    }
    return bytes.slice(start, end);
  } : (bytes, start, end) => {
    return bytes.slice(start, end);
  };
  concat = useBuffer2 ? (chunks, length) => {
    chunks = chunks.map((c) => c instanceof Uint8Array ? c : globalThis.Buffer.from(c));
    return asU8A(globalThis.Buffer.concat(chunks, length));
  } : (chunks, length) => {
    const out = new Uint8Array(length);
    let off = 0;
    for (let b of chunks) {
      if (off + b.length > out.length) {
        b = b.subarray(0, out.length - off);
      }
      out.set(b, off);
      off += b.length;
    }
    return out;
  };
  alloc = useBuffer2 ? (size) => {
    return globalThis.Buffer.allocUnsafe(size);
  } : (size) => {
    return new Uint8Array(size);
  };
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/bl.js
class Bl {
  constructor(chunkSize = defaultChunkSize) {
    this.chunkSize = chunkSize;
    this.cursor = 0;
    this.maxCursor = -1;
    this.chunks = [];
    this._initReuseChunk = null;
  }
  reset() {
    this.cursor = 0;
    this.maxCursor = -1;
    if (this.chunks.length) {
      this.chunks = [];
    }
    if (this._initReuseChunk !== null) {
      this.chunks.push(this._initReuseChunk);
      this.maxCursor = this._initReuseChunk.length - 1;
    }
  }
  push(bytes) {
    let topChunk = this.chunks[this.chunks.length - 1];
    const newMax = this.cursor + bytes.length;
    if (newMax <= this.maxCursor + 1) {
      const chunkPos = topChunk.length - (this.maxCursor - this.cursor) - 1;
      topChunk.set(bytes, chunkPos);
    } else {
      if (topChunk) {
        const chunkPos = topChunk.length - (this.maxCursor - this.cursor) - 1;
        if (chunkPos < topChunk.length) {
          this.chunks[this.chunks.length - 1] = topChunk.subarray(0, chunkPos);
          this.maxCursor = this.cursor - 1;
        }
      }
      if (bytes.length < 64 && bytes.length < this.chunkSize) {
        topChunk = alloc(this.chunkSize);
        this.chunks.push(topChunk);
        this.maxCursor += topChunk.length;
        if (this._initReuseChunk === null) {
          this._initReuseChunk = topChunk;
        }
        topChunk.set(bytes, 0);
      } else {
        this.chunks.push(bytes);
        this.maxCursor += bytes.length;
      }
    }
    this.cursor += bytes.length;
  }
  toBytes(reset = false) {
    let byts;
    if (this.chunks.length === 1) {
      const chunk = this.chunks[0];
      if (reset && this.cursor > chunk.length / 2) {
        byts = this.cursor === chunk.length ? chunk : chunk.subarray(0, this.cursor);
        this._initReuseChunk = null;
        this.chunks = [];
      } else {
        byts = slice(chunk, 0, this.cursor);
      }
    } else {
      byts = concat(this.chunks, this.cursor);
    }
    if (reset) {
      this.reset();
    }
    return byts;
  }
}

class U8Bl {
  constructor(dest) {
    this.dest = dest;
    this.cursor = 0;
    this.chunks = [dest];
  }
  reset() {
    this.cursor = 0;
  }
  push(bytes) {
    if (this.cursor + bytes.length > this.dest.length) {
      throw new Error("write out of bounds, destination buffer is too small");
    }
    this.dest.set(bytes, this.cursor);
    this.cursor += bytes.length;
  }
  toBytes(reset = false) {
    const byts = this.dest.subarray(0, this.cursor);
    if (reset) {
      this.reset();
    }
    return byts;
  }
}
var defaultChunkSize = 256;
var init_bl = __esm(() => {
  init_byte_utils();
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/common.js
function assertEnoughData(data, pos, need) {
  if (data.length - pos < need) {
    throw new Error(`${decodeErrPrefix} not enough data for type`);
  }
}
var decodeErrPrefix = "CBOR decode error:", encodeErrPrefix = "CBOR encode error:", uintMinorPrefixBytes;
var init_common = __esm(() => {
  uintMinorPrefixBytes = [];
  uintMinorPrefixBytes[23] = 1;
  uintMinorPrefixBytes[24] = 2;
  uintMinorPrefixBytes[25] = 3;
  uintMinorPrefixBytes[26] = 5;
  uintMinorPrefixBytes[27] = 9;
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/0uint.js
function readUint8(data, offset, options) {
  assertEnoughData(data, offset, 1);
  const value = data[offset];
  if (options.strict === true && value < uintBoundaries[0]) {
    throw new Error(`${decodeErrPrefix} integer encoded in more bytes than necessary (strict decode)`);
  }
  return value;
}
function readUint16(data, offset, options) {
  assertEnoughData(data, offset, 2);
  const value = data[offset] << 8 | data[offset + 1];
  if (options.strict === true && value < uintBoundaries[1]) {
    throw new Error(`${decodeErrPrefix} integer encoded in more bytes than necessary (strict decode)`);
  }
  return value;
}
function readUint32(data, offset, options) {
  assertEnoughData(data, offset, 4);
  const value = data[offset] * 16777216 + (data[offset + 1] << 16) + (data[offset + 2] << 8) + data[offset + 3];
  if (options.strict === true && value < uintBoundaries[2]) {
    throw new Error(`${decodeErrPrefix} integer encoded in more bytes than necessary (strict decode)`);
  }
  return value;
}
function readUint64(data, offset, options) {
  assertEnoughData(data, offset, 8);
  const hi = data[offset] * 16777216 + (data[offset + 1] << 16) + (data[offset + 2] << 8) + data[offset + 3];
  const lo = data[offset + 4] * 16777216 + (data[offset + 5] << 16) + (data[offset + 6] << 8) + data[offset + 7];
  const value = (BigInt(hi) << BigInt(32)) + BigInt(lo);
  if (options.strict === true && value < uintBoundaries[3]) {
    throw new Error(`${decodeErrPrefix} integer encoded in more bytes than necessary (strict decode)`);
  }
  if (value <= Number.MAX_SAFE_INTEGER) {
    return Number(value);
  }
  if (options.allowBigInt === true) {
    return value;
  }
  throw new Error(`${decodeErrPrefix} integers outside of the safe integer range are not supported`);
}
function decodeUint8(data, pos, _minor, options) {
  return new Token(Type.uint, readUint8(data, pos + 1, options), 2);
}
function decodeUint16(data, pos, _minor, options) {
  return new Token(Type.uint, readUint16(data, pos + 1, options), 3);
}
function decodeUint32(data, pos, _minor, options) {
  return new Token(Type.uint, readUint32(data, pos + 1, options), 5);
}
function decodeUint64(data, pos, _minor, options) {
  return new Token(Type.uint, readUint64(data, pos + 1, options), 9);
}
function encodeUint(writer, token) {
  return encodeUintValue(writer, 0, token.value);
}
function encodeUintValue(writer, major, uint) {
  if (uint < uintBoundaries[0]) {
    const nuint = Number(uint);
    writer.push([major | nuint]);
  } else if (uint < uintBoundaries[1]) {
    const nuint = Number(uint);
    writer.push([major | 24, nuint]);
  } else if (uint < uintBoundaries[2]) {
    const nuint = Number(uint);
    writer.push([major | 25, nuint >>> 8, nuint & 255]);
  } else if (uint < uintBoundaries[3]) {
    const nuint = Number(uint);
    writer.push([major | 26, nuint >>> 24 & 255, nuint >>> 16 & 255, nuint >>> 8 & 255, nuint & 255]);
  } else {
    const buint = BigInt(uint);
    if (buint < uintBoundaries[4]) {
      const set = [major | 27, 0, 0, 0, 0, 0, 0, 0];
      let lo = Number(buint & BigInt(4294967295));
      let hi = Number(buint >> BigInt(32) & BigInt(4294967295));
      set[8] = lo & 255;
      lo = lo >> 8;
      set[7] = lo & 255;
      lo = lo >> 8;
      set[6] = lo & 255;
      lo = lo >> 8;
      set[5] = lo & 255;
      set[4] = hi & 255;
      hi = hi >> 8;
      set[3] = hi & 255;
      hi = hi >> 8;
      set[2] = hi & 255;
      hi = hi >> 8;
      set[1] = hi & 255;
      writer.push(set);
    } else {
      throw new Error(`${decodeErrPrefix} encountered BigInt larger than allowable range`);
    }
  }
}
var uintBoundaries;
var init__0uint = __esm(() => {
  init_token2();
  init_common();
  uintBoundaries = [24, 256, 65536, 4294967296, BigInt("18446744073709551616")];
  encodeUint.encodedSize = function encodedSize(token) {
    return encodeUintValue.encodedSize(token.value);
  };
  encodeUintValue.encodedSize = function encodedSize(uint) {
    if (uint < uintBoundaries[0]) {
      return 1;
    }
    if (uint < uintBoundaries[1]) {
      return 2;
    }
    if (uint < uintBoundaries[2]) {
      return 3;
    }
    if (uint < uintBoundaries[3]) {
      return 5;
    }
    return 9;
  };
  encodeUint.compareTokens = function compareTokens(tok1, tok2) {
    return tok1.value < tok2.value ? -1 : tok1.value > tok2.value ? 1 : 0;
  };
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/1negint.js
function decodeNegint8(data, pos, _minor, options) {
  return new Token(Type.negint, -1 - readUint8(data, pos + 1, options), 2);
}
function decodeNegint16(data, pos, _minor, options) {
  return new Token(Type.negint, -1 - readUint16(data, pos + 1, options), 3);
}
function decodeNegint32(data, pos, _minor, options) {
  return new Token(Type.negint, -1 - readUint32(data, pos + 1, options), 5);
}
function decodeNegint64(data, pos, _minor, options) {
  const int = readUint64(data, pos + 1, options);
  if (typeof int !== "bigint") {
    const value = -1 - int;
    if (value >= Number.MIN_SAFE_INTEGER) {
      return new Token(Type.negint, value, 9);
    }
  }
  if (options.allowBigInt !== true) {
    throw new Error(`${decodeErrPrefix} integers outside of the safe integer range are not supported`);
  }
  return new Token(Type.negint, neg1b - BigInt(int), 9);
}
function encodeNegint(writer, token) {
  const negint = token.value;
  const unsigned = typeof negint === "bigint" ? negint * neg1b - pos1b : negint * -1 - 1;
  encodeUintValue(writer, token.type.majorEncoded, unsigned);
}
var neg1b, pos1b;
var init__1negint = __esm(() => {
  init_token2();
  init__0uint();
  init_common();
  neg1b = BigInt(-1);
  pos1b = BigInt(1);
  encodeNegint.encodedSize = function encodedSize(token) {
    const negint = token.value;
    const unsigned = typeof negint === "bigint" ? negint * neg1b - pos1b : negint * -1 - 1;
    if (unsigned < uintBoundaries[0]) {
      return 1;
    }
    if (unsigned < uintBoundaries[1]) {
      return 2;
    }
    if (unsigned < uintBoundaries[2]) {
      return 3;
    }
    if (unsigned < uintBoundaries[3]) {
      return 5;
    }
    return 9;
  };
  encodeNegint.compareTokens = function compareTokens(tok1, tok2) {
    return tok1.value < tok2.value ? 1 : tok1.value > tok2.value ? -1 : 0;
  };
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/2bytes.js
function toToken(data, pos, prefix, length) {
  assertEnoughData(data, pos, prefix + length);
  const buf = data.slice(pos + prefix, pos + prefix + length);
  return new Token(Type.bytes, buf, prefix + length);
}
function decodeBytesCompact(data, pos, minor, _options) {
  return toToken(data, pos, 1, minor);
}
function decodeBytes8(data, pos, _minor, options) {
  return toToken(data, pos, 2, readUint8(data, pos + 1, options));
}
function decodeBytes16(data, pos, _minor, options) {
  return toToken(data, pos, 3, readUint16(data, pos + 1, options));
}
function decodeBytes32(data, pos, _minor, options) {
  return toToken(data, pos, 5, readUint32(data, pos + 1, options));
}
function decodeBytes64(data, pos, _minor, options) {
  const l = readUint64(data, pos + 1, options);
  if (typeof l === "bigint") {
    throw new Error(`${decodeErrPrefix} 64-bit integer bytes lengths not supported`);
  }
  return toToken(data, pos, 9, l);
}
function tokenBytes(token) {
  if (token.encodedBytes === undefined) {
    token.encodedBytes = Type.equals(token.type, Type.string) ? fromString(token.value) : token.value;
  }
  return token.encodedBytes;
}
function encodeBytes(writer, token) {
  const bytes = tokenBytes(token);
  encodeUintValue(writer, token.type.majorEncoded, bytes.length);
  writer.push(bytes);
}
function compareBytes(b1, b2) {
  return b1.length < b2.length ? -1 : b1.length > b2.length ? 1 : compare(b1, b2);
}
var init__2bytes = __esm(() => {
  init_token2();
  init_common();
  init__0uint();
  init_byte_utils();
  encodeBytes.encodedSize = function encodedSize(token) {
    const bytes = tokenBytes(token);
    return encodeUintValue.encodedSize(bytes.length) + bytes.length;
  };
  encodeBytes.compareTokens = function compareTokens(tok1, tok2) {
    return compareBytes(tokenBytes(tok1), tokenBytes(tok2));
  };
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/3string.js
function toStr(bytes, start, end) {
  const len = end - start;
  if (len < ASCII_THRESHOLD) {
    let str = "";
    for (let i = start;i < end; i++) {
      const c = bytes[i];
      if (c & 128) {
        return textDecoder.decode(bytes.subarray(start, end));
      }
      str += String.fromCharCode(c);
    }
    return str;
  }
  return textDecoder.decode(bytes.subarray(start, end));
}
function toToken2(data, pos, prefix, length, options) {
  const totLength = prefix + length;
  assertEnoughData(data, pos, totLength);
  const tok = new Token(Type.string, toStr(data, pos + prefix, pos + totLength), totLength);
  if (options.retainStringBytes === true) {
    tok.byteValue = data.slice(pos + prefix, pos + totLength);
  }
  return tok;
}
function decodeStringCompact(data, pos, minor, options) {
  return toToken2(data, pos, 1, minor, options);
}
function decodeString8(data, pos, _minor, options) {
  return toToken2(data, pos, 2, readUint8(data, pos + 1, options), options);
}
function decodeString16(data, pos, _minor, options) {
  return toToken2(data, pos, 3, readUint16(data, pos + 1, options), options);
}
function decodeString32(data, pos, _minor, options) {
  return toToken2(data, pos, 5, readUint32(data, pos + 1, options), options);
}
function decodeString64(data, pos, _minor, options) {
  const l = readUint64(data, pos + 1, options);
  if (typeof l === "bigint") {
    throw new Error(`${decodeErrPrefix} 64-bit integer string lengths not supported`);
  }
  return toToken2(data, pos, 9, l, options);
}
var textDecoder, ASCII_THRESHOLD = 32, encodeString;
var init__3string = __esm(() => {
  init_token2();
  init_common();
  init__0uint();
  init__2bytes();
  textDecoder = new TextDecoder;
  encodeString = encodeBytes;
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/4array.js
function toToken3(_data, _pos, prefix, length) {
  return new Token(Type.array, length, prefix);
}
function decodeArrayCompact(data, pos, minor, _options) {
  return toToken3(data, pos, 1, minor);
}
function decodeArray8(data, pos, _minor, options) {
  return toToken3(data, pos, 2, readUint8(data, pos + 1, options));
}
function decodeArray16(data, pos, _minor, options) {
  return toToken3(data, pos, 3, readUint16(data, pos + 1, options));
}
function decodeArray32(data, pos, _minor, options) {
  return toToken3(data, pos, 5, readUint32(data, pos + 1, options));
}
function decodeArray64(data, pos, _minor, options) {
  const l = readUint64(data, pos + 1, options);
  if (typeof l === "bigint") {
    throw new Error(`${decodeErrPrefix} 64-bit integer array lengths not supported`);
  }
  return toToken3(data, pos, 9, l);
}
function decodeArrayIndefinite(data, pos, _minor, options) {
  if (options.allowIndefinite === false) {
    throw new Error(`${decodeErrPrefix} indefinite length items not allowed`);
  }
  return toToken3(data, pos, 1, Infinity);
}
function encodeArray(writer, token) {
  encodeUintValue(writer, Type.array.majorEncoded, token.value);
}
var init__4array = __esm(() => {
  init_token2();
  init__0uint();
  init_common();
  encodeArray.compareTokens = encodeUint.compareTokens;
  encodeArray.encodedSize = function encodedSize(token) {
    return encodeUintValue.encodedSize(token.value);
  };
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/5map.js
function toToken4(_data, _pos, prefix, length) {
  return new Token(Type.map, length, prefix);
}
function decodeMapCompact(data, pos, minor, _options) {
  return toToken4(data, pos, 1, minor);
}
function decodeMap8(data, pos, _minor, options) {
  return toToken4(data, pos, 2, readUint8(data, pos + 1, options));
}
function decodeMap16(data, pos, _minor, options) {
  return toToken4(data, pos, 3, readUint16(data, pos + 1, options));
}
function decodeMap32(data, pos, _minor, options) {
  return toToken4(data, pos, 5, readUint32(data, pos + 1, options));
}
function decodeMap64(data, pos, _minor, options) {
  const l = readUint64(data, pos + 1, options);
  if (typeof l === "bigint") {
    throw new Error(`${decodeErrPrefix} 64-bit integer map lengths not supported`);
  }
  return toToken4(data, pos, 9, l);
}
function decodeMapIndefinite(data, pos, _minor, options) {
  if (options.allowIndefinite === false) {
    throw new Error(`${decodeErrPrefix} indefinite length items not allowed`);
  }
  return toToken4(data, pos, 1, Infinity);
}
function encodeMap(writer, token) {
  encodeUintValue(writer, Type.map.majorEncoded, token.value);
}
var init__5map = __esm(() => {
  init_token2();
  init__0uint();
  init_common();
  encodeMap.compareTokens = encodeUint.compareTokens;
  encodeMap.encodedSize = function encodedSize(token) {
    return encodeUintValue.encodedSize(token.value);
  };
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/6tag.js
function decodeTagCompact(_data, _pos, minor, _options) {
  return new Token(Type.tag, minor, 1);
}
function decodeTag8(data, pos, _minor, options) {
  return new Token(Type.tag, readUint8(data, pos + 1, options), 2);
}
function decodeTag16(data, pos, _minor, options) {
  return new Token(Type.tag, readUint16(data, pos + 1, options), 3);
}
function decodeTag32(data, pos, _minor, options) {
  return new Token(Type.tag, readUint32(data, pos + 1, options), 5);
}
function decodeTag64(data, pos, _minor, options) {
  return new Token(Type.tag, readUint64(data, pos + 1, options), 9);
}
function encodeTag(writer, token) {
  encodeUintValue(writer, Type.tag.majorEncoded, token.value);
}
var init__6tag = __esm(() => {
  init_token2();
  init__0uint();
  encodeTag.compareTokens = encodeUint.compareTokens;
  encodeTag.encodedSize = function encodedSize(token) {
    return encodeUintValue.encodedSize(token.value);
  };
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/7float.js
function decodeUndefined(_data, _pos, _minor, options) {
  if (options.allowUndefined === false) {
    throw new Error(`${decodeErrPrefix} undefined values are not supported`);
  } else if (options.coerceUndefinedToNull === true) {
    return new Token(Type.null, null, 1);
  }
  return new Token(Type.undefined, undefined, 1);
}
function decodeBreak(_data, _pos, _minor, options) {
  if (options.allowIndefinite === false) {
    throw new Error(`${decodeErrPrefix} indefinite length items not allowed`);
  }
  return new Token(Type.break, undefined, 1);
}
function createToken(value, bytes, options) {
  if (options) {
    if (options.allowNaN === false && Number.isNaN(value)) {
      throw new Error(`${decodeErrPrefix} NaN values are not supported`);
    }
    if (options.allowInfinity === false && (value === Infinity || value === -Infinity)) {
      throw new Error(`${decodeErrPrefix} Infinity values are not supported`);
    }
  }
  return new Token(Type.float, value, bytes);
}
function decodeFloat16(data, pos, _minor, options) {
  return createToken(readFloat16(data, pos + 1), 3, options);
}
function decodeFloat32(data, pos, _minor, options) {
  return createToken(readFloat32(data, pos + 1), 5, options);
}
function decodeFloat64(data, pos, _minor, options) {
  return createToken(readFloat64(data, pos + 1), 9, options);
}
function encodeFloat(writer, token, options) {
  const float = token.value;
  if (float === false) {
    writer.push([Type.float.majorEncoded | MINOR_FALSE]);
  } else if (float === true) {
    writer.push([Type.float.majorEncoded | MINOR_TRUE]);
  } else if (float === null) {
    writer.push([Type.float.majorEncoded | MINOR_NULL]);
  } else if (float === undefined) {
    writer.push([Type.float.majorEncoded | MINOR_UNDEFINED]);
  } else {
    let decoded;
    let success = false;
    if (!options || options.float64 !== true) {
      encodeFloat16(float);
      decoded = readFloat16(ui8a, 1);
      if (float === decoded || Number.isNaN(float)) {
        ui8a[0] = 249;
        writer.push(ui8a.slice(0, 3));
        success = true;
      } else {
        encodeFloat32(float);
        decoded = readFloat32(ui8a, 1);
        if (float === decoded) {
          ui8a[0] = 250;
          writer.push(ui8a.slice(0, 5));
          success = true;
        }
      }
    }
    if (!success) {
      encodeFloat64(float);
      decoded = readFloat64(ui8a, 1);
      ui8a[0] = 251;
      writer.push(ui8a.slice(0, 9));
    }
  }
}
function encodeFloat16(inp) {
  if (inp === Infinity) {
    dataView.setUint16(0, 31744, false);
  } else if (inp === -Infinity) {
    dataView.setUint16(0, 64512, false);
  } else if (Number.isNaN(inp)) {
    dataView.setUint16(0, 32256, false);
  } else {
    dataView.setFloat32(0, inp);
    const valu32 = dataView.getUint32(0);
    const exponent = (valu32 & 2139095040) >> 23;
    const mantissa = valu32 & 8388607;
    if (exponent === 255) {
      dataView.setUint16(0, 31744, false);
    } else if (exponent === 0) {
      dataView.setUint16(0, (inp & 2147483648) >> 16 | mantissa >> 13, false);
    } else {
      const logicalExponent = exponent - 127;
      if (logicalExponent < -24) {
        dataView.setUint16(0, 0);
      } else if (logicalExponent < -14) {
        dataView.setUint16(0, (valu32 & 2147483648) >> 16 | 1 << 24 + logicalExponent, false);
      } else {
        dataView.setUint16(0, (valu32 & 2147483648) >> 16 | logicalExponent + 15 << 10 | mantissa >> 13, false);
      }
    }
  }
}
function readFloat16(ui8a, pos) {
  if (ui8a.length - pos < 2) {
    throw new Error(`${decodeErrPrefix} not enough data for float16`);
  }
  const half = (ui8a[pos] << 8) + ui8a[pos + 1];
  if (half === 31744) {
    return Infinity;
  }
  if (half === 64512) {
    return -Infinity;
  }
  if (half === 32256) {
    return NaN;
  }
  const exp = half >> 10 & 31;
  const mant = half & 1023;
  let val;
  if (exp === 0) {
    val = mant * 2 ** -24;
  } else if (exp !== 31) {
    val = (mant + 1024) * 2 ** (exp - 25);
  } else {
    val = mant === 0 ? Infinity : NaN;
  }
  return half & 32768 ? -val : val;
}
function encodeFloat32(inp) {
  dataView.setFloat32(0, inp, false);
}
function readFloat32(ui8a, pos) {
  if (ui8a.length - pos < 4) {
    throw new Error(`${decodeErrPrefix} not enough data for float32`);
  }
  const offset = (ui8a.byteOffset || 0) + pos;
  return new DataView(ui8a.buffer, offset, 4).getFloat32(0, false);
}
function encodeFloat64(inp) {
  dataView.setFloat64(0, inp, false);
}
function readFloat64(ui8a, pos) {
  if (ui8a.length - pos < 8) {
    throw new Error(`${decodeErrPrefix} not enough data for float64`);
  }
  const offset = (ui8a.byteOffset || 0) + pos;
  return new DataView(ui8a.buffer, offset, 8).getFloat64(0, false);
}
var MINOR_FALSE = 20, MINOR_TRUE = 21, MINOR_NULL = 22, MINOR_UNDEFINED = 23, buffer, dataView, ui8a;
var init__7float = __esm(() => {
  init_token2();
  init_common();
  init__0uint();
  encodeFloat.encodedSize = function encodedSize(token, options) {
    const float = token.value;
    if (float === false || float === true || float === null || float === undefined) {
      return 1;
    }
    if (!options || options.float64 !== true) {
      encodeFloat16(float);
      let decoded = readFloat16(ui8a, 1);
      if (float === decoded || Number.isNaN(float)) {
        return 3;
      }
      encodeFloat32(float);
      decoded = readFloat32(ui8a, 1);
      if (float === decoded) {
        return 5;
      }
    }
    return 9;
  };
  buffer = new ArrayBuffer(9);
  dataView = new DataView(buffer, 1);
  ui8a = new Uint8Array(buffer, 0);
  encodeFloat.compareTokens = encodeUint.compareTokens;
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/jump.js
function invalidMinor(data, pos, minor) {
  throw new Error(`${decodeErrPrefix} encountered invalid minor (${minor}) for major ${data[pos] >>> 5}`);
}
function errorer(msg) {
  return () => {
    throw new Error(`${decodeErrPrefix} ${msg}`);
  };
}
function quickEncodeToken(token) {
  switch (token.type) {
    case Type.false:
      return fromArray([244]);
    case Type.true:
      return fromArray([245]);
    case Type.null:
      return fromArray([246]);
    case Type.bytes:
      if (!token.value.length) {
        return fromArray([64]);
      }
      return;
    case Type.string:
      if (token.value === "") {
        return fromArray([96]);
      }
      return;
    case Type.array:
      if (token.value === 0) {
        return fromArray([128]);
      }
      return;
    case Type.map:
      if (token.value === 0) {
        return fromArray([160]);
      }
      return;
    case Type.uint:
      if (token.value < 24) {
        return fromArray([Number(token.value)]);
      }
      return;
    case Type.negint:
      if (token.value >= -24) {
        return fromArray([31 - Number(token.value)]);
      }
  }
}
var jump, quick;
var init_jump = __esm(() => {
  init_token2();
  init__0uint();
  init__1negint();
  init__2bytes();
  init__3string();
  init__4array();
  init__5map();
  init__6tag();
  init__7float();
  init_common();
  init_byte_utils();
  jump = [];
  for (let i = 0;i <= 23; i++) {
    jump[i] = invalidMinor;
  }
  jump[24] = decodeUint8;
  jump[25] = decodeUint16;
  jump[26] = decodeUint32;
  jump[27] = decodeUint64;
  jump[28] = invalidMinor;
  jump[29] = invalidMinor;
  jump[30] = invalidMinor;
  jump[31] = invalidMinor;
  for (let i = 32;i <= 55; i++) {
    jump[i] = invalidMinor;
  }
  jump[56] = decodeNegint8;
  jump[57] = decodeNegint16;
  jump[58] = decodeNegint32;
  jump[59] = decodeNegint64;
  jump[60] = invalidMinor;
  jump[61] = invalidMinor;
  jump[62] = invalidMinor;
  jump[63] = invalidMinor;
  for (let i = 64;i <= 87; i++) {
    jump[i] = decodeBytesCompact;
  }
  jump[88] = decodeBytes8;
  jump[89] = decodeBytes16;
  jump[90] = decodeBytes32;
  jump[91] = decodeBytes64;
  jump[92] = invalidMinor;
  jump[93] = invalidMinor;
  jump[94] = invalidMinor;
  jump[95] = errorer("indefinite length bytes/strings are not supported");
  for (let i = 96;i <= 119; i++) {
    jump[i] = decodeStringCompact;
  }
  jump[120] = decodeString8;
  jump[121] = decodeString16;
  jump[122] = decodeString32;
  jump[123] = decodeString64;
  jump[124] = invalidMinor;
  jump[125] = invalidMinor;
  jump[126] = invalidMinor;
  jump[127] = errorer("indefinite length bytes/strings are not supported");
  for (let i = 128;i <= 151; i++) {
    jump[i] = decodeArrayCompact;
  }
  jump[152] = decodeArray8;
  jump[153] = decodeArray16;
  jump[154] = decodeArray32;
  jump[155] = decodeArray64;
  jump[156] = invalidMinor;
  jump[157] = invalidMinor;
  jump[158] = invalidMinor;
  jump[159] = decodeArrayIndefinite;
  for (let i = 160;i <= 183; i++) {
    jump[i] = decodeMapCompact;
  }
  jump[184] = decodeMap8;
  jump[185] = decodeMap16;
  jump[186] = decodeMap32;
  jump[187] = decodeMap64;
  jump[188] = invalidMinor;
  jump[189] = invalidMinor;
  jump[190] = invalidMinor;
  jump[191] = decodeMapIndefinite;
  for (let i = 192;i <= 215; i++) {
    jump[i] = decodeTagCompact;
  }
  jump[216] = decodeTag8;
  jump[217] = decodeTag16;
  jump[218] = decodeTag32;
  jump[219] = decodeTag64;
  jump[220] = invalidMinor;
  jump[221] = invalidMinor;
  jump[222] = invalidMinor;
  jump[223] = invalidMinor;
  for (let i = 224;i <= 243; i++) {
    jump[i] = errorer("simple values are not supported");
  }
  jump[244] = invalidMinor;
  jump[245] = invalidMinor;
  jump[246] = invalidMinor;
  jump[247] = decodeUndefined;
  jump[248] = errorer("simple values are not supported");
  jump[249] = decodeFloat16;
  jump[250] = decodeFloat32;
  jump[251] = decodeFloat64;
  jump[252] = invalidMinor;
  jump[253] = invalidMinor;
  jump[254] = invalidMinor;
  jump[255] = decodeBreak;
  quick = [];
  for (let i = 0;i < 24; i++) {
    quick[i] = new Token(Type.uint, i, 1);
  }
  for (let i = -1;i >= -24; i--) {
    quick[31 - i] = new Token(Type.negint, i, 1);
  }
  quick[64] = new Token(Type.bytes, new Uint8Array(0), 1);
  quick[96] = new Token(Type.string, "", 1);
  quick[128] = new Token(Type.array, 0, 1);
  quick[160] = new Token(Type.map, 0, 1);
  quick[244] = new Token(Type.false, false, 1);
  quick[245] = new Token(Type.true, true, 1);
  quick[246] = new Token(Type.null, null, 1);
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/encode.js
function makeCborEncoders() {
  const encoders = [];
  encoders[Type.uint.major] = encodeUint;
  encoders[Type.negint.major] = encodeNegint;
  encoders[Type.bytes.major] = encodeBytes;
  encoders[Type.string.major] = encodeString;
  encoders[Type.array.major] = encodeArray;
  encoders[Type.map.major] = encodeMap;
  encoders[Type.tag.major] = encodeTag;
  encoders[Type.float.major] = encodeFloat;
  return encoders;
}

class Ref {
  constructor(obj, parent) {
    this.obj = obj;
    this.parent = parent;
  }
  includes(obj) {
    let p = this;
    do {
      if (p.obj === obj) {
        return true;
      }
    } while (p = p.parent);
    return false;
  }
  static createCheck(stack, obj) {
    if (stack && stack.includes(obj)) {
      throw new Error(`${encodeErrPrefix} object contains circular references`);
    }
    return new Ref(obj, stack);
  }
}
function objectToTokens(obj, options = {}, refStack) {
  const typ = is(obj);
  const customTypeEncoder = options && options.typeEncoders && options.typeEncoders[typ] || typeEncoders[typ];
  if (typeof customTypeEncoder === "function") {
    const tokens = customTypeEncoder(obj, typ, options, refStack);
    if (tokens != null) {
      return tokens;
    }
  }
  const typeEncoder = typeEncoders[typ];
  if (!typeEncoder) {
    throw new Error(`${encodeErrPrefix} unsupported type: ${typ}`);
  }
  return typeEncoder(obj, typ, options, refStack);
}
function sortMapEntries(entries, options) {
  if (options.mapSorter) {
    entries.sort(options.mapSorter);
  }
}
function rfc8949MapSorter(e1, e2) {
  if (e1[0] instanceof Token && e2[0] instanceof Token) {
    const t1 = e1[0];
    const t2 = e2[0];
    if (!t1._keyBytes) {
      t1._keyBytes = encodeRfc8949(t1.value);
    }
    if (!t2._keyBytes) {
      t2._keyBytes = encodeRfc8949(t2.value);
    }
    return compare(t1._keyBytes, t2._keyBytes);
  }
  throw new Error("rfc8949MapSorter: complex key types are not supported yet");
}
function encodeRfc8949(data) {
  return encodeCustom(data, cborEncoders, rfc8949EncodeOptions);
}
function tokensToEncoded(writer, tokens, encoders, options) {
  if (Array.isArray(tokens)) {
    for (const token of tokens) {
      tokensToEncoded(writer, token, encoders, options);
    }
  } else {
    encoders[tokens.type.major](writer, tokens, options);
  }
}
function encodeCustom(data, encoders, options, destination) {
  const hasDest = destination instanceof Uint8Array;
  let writeTo = hasDest ? new U8Bl(destination) : defaultWriter;
  const tokens = objectToTokens(data, options);
  if (!Array.isArray(tokens) && options.quickEncodeToken) {
    const quickBytes = options.quickEncodeToken(tokens);
    if (quickBytes) {
      if (hasDest) {
        writeTo.push(quickBytes);
        return writeTo.toBytes();
      }
      return quickBytes;
    }
    const encoder = encoders[tokens.type.major];
    if (encoder.encodedSize) {
      const size = encoder.encodedSize(tokens, options);
      if (!hasDest) {
        writeTo = new Bl(size);
      }
      encoder(writeTo, tokens, options);
      if (writeTo.chunks.length !== 1) {
        throw new Error(`Unexpected error: pre-calculated length for ${tokens} was wrong`);
      }
      return hasDest ? writeTo.toBytes() : asU8A(writeTo.chunks[0]);
    }
  }
  writeTo.reset();
  tokensToEncoded(writeTo, tokens, encoders, options);
  return writeTo.toBytes(true);
}
var rfc8949EncodeOptions, cborEncoders, defaultWriter, simpleTokens, typeEncoders, MAJOR_UINT, MAJOR_NEGINT, MAJOR_BYTES, MAJOR_STRING, MAJOR_ARRAY, SIMPLE_FALSE, SIMPLE_TRUE, SIMPLE_NULL, SIMPLE_UNDEFINED, neg1b2, pos1b2;
var init_encode = __esm(() => {
  init_is();
  init_token2();
  init_bl();
  init_common();
  init_jump();
  init_byte_utils();
  init__0uint();
  init__1negint();
  init__2bytes();
  init__3string();
  init__4array();
  init__5map();
  init__6tag();
  init__7float();
  rfc8949EncodeOptions = Object.freeze({
    float64: true,
    mapSorter: rfc8949MapSorter,
    quickEncodeToken
  });
  cborEncoders = makeCborEncoders();
  defaultWriter = new Bl;
  simpleTokens = {
    null: new Token(Type.null, null),
    undefined: new Token(Type.undefined, undefined),
    true: new Token(Type.true, true),
    false: new Token(Type.false, false),
    emptyArray: new Token(Type.array, 0),
    emptyMap: new Token(Type.map, 0)
  };
  typeEncoders = {
    number(obj, _typ, _options, _refStack) {
      if (!Number.isInteger(obj) || !Number.isSafeInteger(obj)) {
        return new Token(Type.float, obj);
      } else if (obj >= 0) {
        return new Token(Type.uint, obj);
      } else {
        return new Token(Type.negint, obj);
      }
    },
    bigint(obj, _typ, _options, _refStack) {
      if (obj >= BigInt(0)) {
        return new Token(Type.uint, obj);
      } else {
        return new Token(Type.negint, obj);
      }
    },
    Uint8Array(obj, _typ, _options, _refStack) {
      return new Token(Type.bytes, obj);
    },
    string(obj, _typ, _options, _refStack) {
      return new Token(Type.string, obj);
    },
    boolean(obj, _typ, _options, _refStack) {
      return obj ? simpleTokens.true : simpleTokens.false;
    },
    null(_obj, _typ, _options, _refStack) {
      return simpleTokens.null;
    },
    undefined(_obj, _typ, _options, _refStack) {
      return simpleTokens.undefined;
    },
    ArrayBuffer(obj, _typ, _options, _refStack) {
      return new Token(Type.bytes, new Uint8Array(obj));
    },
    DataView(obj, _typ, _options, _refStack) {
      return new Token(Type.bytes, new Uint8Array(obj.buffer, obj.byteOffset, obj.byteLength));
    },
    Array(obj, _typ, options, refStack) {
      if (!obj.length) {
        if (options.addBreakTokens === true) {
          return [simpleTokens.emptyArray, new Token(Type.break)];
        }
        return simpleTokens.emptyArray;
      }
      refStack = Ref.createCheck(refStack, obj);
      const entries = [];
      let i = 0;
      for (const e of obj) {
        entries[i++] = objectToTokens(e, options, refStack);
      }
      if (options.addBreakTokens) {
        return [new Token(Type.array, obj.length), entries, new Token(Type.break)];
      }
      return [new Token(Type.array, obj.length), entries];
    },
    Object(obj, typ, options, refStack) {
      const isMap = typ !== "Object";
      const keys = isMap ? obj.keys() : Object.keys(obj);
      const maxLength = isMap ? obj.size : keys.length;
      let entries;
      if (maxLength) {
        entries = new Array(maxLength);
        refStack = Ref.createCheck(refStack, obj);
        const skipUndefined = !isMap && options.ignoreUndefinedProperties;
        let i = 0;
        for (const key of keys) {
          const value = isMap ? obj.get(key) : obj[key];
          if (skipUndefined && value === undefined) {
            continue;
          }
          entries[i++] = [
            objectToTokens(key, options, refStack),
            objectToTokens(value, options, refStack)
          ];
        }
        if (i < maxLength) {
          entries.length = i;
        }
      }
      if (!entries?.length) {
        if (options.addBreakTokens === true) {
          return [simpleTokens.emptyMap, new Token(Type.break)];
        }
        return simpleTokens.emptyMap;
      }
      sortMapEntries(entries, options);
      if (options.addBreakTokens) {
        return [new Token(Type.map, entries.length), entries, new Token(Type.break)];
      }
      return [new Token(Type.map, entries.length), entries];
    }
  };
  typeEncoders.Map = typeEncoders.Object;
  typeEncoders.Buffer = typeEncoders.Uint8Array;
  for (const typ of "Uint8Clamped Uint16 Uint32 Int8 Int16 Int32 BigUint64 BigInt64 Float32 Float64".split(" ")) {
    typeEncoders[`${typ}Array`] = typeEncoders.DataView;
  }
  MAJOR_UINT = Type.uint.majorEncoded;
  MAJOR_NEGINT = Type.negint.majorEncoded;
  MAJOR_BYTES = Type.bytes.majorEncoded;
  MAJOR_STRING = Type.string.majorEncoded;
  MAJOR_ARRAY = Type.array.majorEncoded;
  SIMPLE_FALSE = Type.float.majorEncoded | MINOR_FALSE;
  SIMPLE_TRUE = Type.float.majorEncoded | MINOR_TRUE;
  SIMPLE_NULL = Type.float.majorEncoded | MINOR_NULL;
  SIMPLE_UNDEFINED = Type.float.majorEncoded | MINOR_UNDEFINED;
  neg1b2 = BigInt(-1);
  pos1b2 = BigInt(1);
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/lib/decode.js
class Tokeniser {
  constructor(data, options = {}) {
    this._pos = 0;
    this.data = data;
    this.options = options;
  }
  pos() {
    return this._pos;
  }
  done() {
    return this._pos >= this.data.length;
  }
  next() {
    const byt = this.data[this._pos];
    let token = quick[byt];
    if (token === undefined) {
      const decoder = jump[byt];
      if (!decoder) {
        throw new Error(`${decodeErrPrefix} no decoder for major type ${byt >>> 5} (byte 0x${byt.toString(16).padStart(2, "0")})`);
      }
      const minor = byt & 31;
      token = decoder(this.data, this._pos, minor, this.options);
    }
    this._pos += token.encodedLength;
    return token;
  }
}
function tokenToArray(token, tokeniser, options) {
  const arr = [];
  for (let i = 0;i < token.value; i++) {
    const value = tokensToObject(tokeniser, options);
    if (value === BREAK) {
      if (token.value === Infinity) {
        break;
      }
      throw new Error(`${decodeErrPrefix} got unexpected break to lengthed array`);
    }
    if (value === DONE) {
      throw new Error(`${decodeErrPrefix} found array but not enough entries (got ${i}, expected ${token.value})`);
    }
    arr[i] = value;
  }
  return arr;
}
function tokenToMap(token, tokeniser, options) {
  const useMaps = options.useMaps === true;
  const rejectDuplicateMapKeys = options.rejectDuplicateMapKeys === true;
  const obj = useMaps ? undefined : {};
  const m = useMaps ? new Map : undefined;
  for (let i = 0;i < token.value; i++) {
    const key = tokensToObject(tokeniser, options);
    if (key === BREAK) {
      if (token.value === Infinity) {
        break;
      }
      throw new Error(`${decodeErrPrefix} got unexpected break to lengthed map`);
    }
    if (key === DONE) {
      throw new Error(`${decodeErrPrefix} found map but not enough entries (got ${i} [no key], expected ${token.value})`);
    }
    if (!useMaps && typeof key !== "string") {
      throw new Error(`${decodeErrPrefix} non-string keys not supported (got ${typeof key})`);
    }
    if (rejectDuplicateMapKeys) {
      if (useMaps && m.has(key) || !useMaps && Object.hasOwn(obj, key)) {
        throw new Error(`${decodeErrPrefix} found repeat map key "${key}"`);
      }
    }
    const value = tokensToObject(tokeniser, options);
    if (value === DONE) {
      throw new Error(`${decodeErrPrefix} found map but not enough entries (got ${i} [no value], expected ${token.value})`);
    }
    if (useMaps) {
      m.set(key, value);
    } else {
      obj[key] = value;
    }
  }
  return useMaps ? m : obj;
}
function tokensToObject(tokeniser, options) {
  if (tokeniser.done()) {
    return DONE;
  }
  const token = tokeniser.next();
  if (Type.equals(token.type, Type.break)) {
    return BREAK;
  }
  if (token.type.terminal) {
    return token.value;
  }
  if (Type.equals(token.type, Type.array)) {
    return tokenToArray(token, tokeniser, options);
  }
  if (Type.equals(token.type, Type.map)) {
    return tokenToMap(token, tokeniser, options);
  }
  if (Type.equals(token.type, Type.tag)) {
    if (options.tags && typeof options.tags[token.value] === "function") {
      const tagged = tokensToObject(tokeniser, options);
      return options.tags[token.value](tagged);
    }
    throw new Error(`${decodeErrPrefix} tag not supported (${token.value})`);
  }
  throw new Error("unsupported");
}
function decodeFirst(data, options) {
  if (!(data instanceof Uint8Array)) {
    throw new Error(`${decodeErrPrefix} data to decode must be a Uint8Array`);
  }
  options = Object.assign({}, defaultDecodeOptions, options);
  const u8aData = asU8A(data);
  const tokeniser = options.tokenizer || new Tokeniser(u8aData, options);
  const decoded = tokensToObject(tokeniser, options);
  if (decoded === DONE) {
    throw new Error(`${decodeErrPrefix} did not find any content to decode`);
  }
  if (decoded === BREAK) {
    throw new Error(`${decodeErrPrefix} got unexpected break`);
  }
  return [decoded, data.subarray(tokeniser.pos())];
}
function decode5(data, options) {
  const [decoded, remainder] = decodeFirst(data, options);
  if (remainder.length > 0) {
    throw new Error(`${decodeErrPrefix} too many terminals, data makes no sense`);
  }
  return decoded;
}
var defaultDecodeOptions, DONE, BREAK;
var init_decode = __esm(() => {
  init_common();
  init_token2();
  init_jump();
  init_byte_utils();
  defaultDecodeOptions = {
    strict: false,
    allowIndefinite: true,
    allowUndefined: true,
    allowBigInt: true
  };
  DONE = Symbol.for("DONE");
  BREAK = Symbol.for("BREAK");
});

// ../../node_modules/.bun/cborg@4.5.8/node_modules/cborg/cborg.js
var init_cborg = __esm(() => {
  init_encode();
  init_decode();
  init_token2();
});

// ../../node_modules/.bun/@atproto+lex-cbor@0.1.11/node_modules/@atproto/lex-cbor/dist/encoding.js
function decode6(bytes) {
  return decode5(bytes, decodeOptions);
}
var CID_CBOR_TAG = 42, decodeOptions;
var init_encoding = __esm(() => {
  init_cborg();
  init_dist2();
  decodeOptions = {
    allowIndefinite: false,
    coerceUndefinedToNull: true,
    allowNaN: false,
    allowInfinity: false,
    allowBigInt: true,
    strict: true,
    useMaps: false,
    rejectDuplicateMapKeys: true,
    tags: /* @__PURE__ */ Object.assign([], {
      [CID_CBOR_TAG]: (bytes) => {
        if (bytes[0] !== 0) {
          throw new Error("Invalid CID for CBOR tag 42; expected leading 0x00");
        }
        const cibBytes = bytes.subarray(1);
        return decodeCid(cibBytes);
      }
    })
  };
});

// ../../node_modules/.bun/@atproto+lex-cbor@0.1.11/node_modules/@atproto/lex-cbor/dist/index.js
var init_dist8 = __esm(() => {
  init_encoding();
});

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/lib/close-codes.js
function isReconnectableClose(code) {
  return !FATAL_CLOSE_CODES.has(code);
}
var CloseCode, FATAL_CLOSE_CODES;
var init_close_codes = __esm(() => {
  (function(CloseCode) {
    CloseCode[CloseCode["Normal"] = 1000] = "Normal";
    CloseCode[CloseCode["GoingAway"] = 1001] = "GoingAway";
    CloseCode[CloseCode["ProtocolError"] = 1002] = "ProtocolError";
    CloseCode[CloseCode["UnsupportedData"] = 1003] = "UnsupportedData";
    CloseCode[CloseCode["NoStatus"] = 1005] = "NoStatus";
    CloseCode[CloseCode["Abnormal"] = 1006] = "Abnormal";
    CloseCode[CloseCode["InvalidPayload"] = 1007] = "InvalidPayload";
    CloseCode[CloseCode["Policy"] = 1008] = "Policy";
    CloseCode[CloseCode["MessageTooBig"] = 1009] = "MessageTooBig";
    CloseCode[CloseCode["MandatoryExtension"] = 1010] = "MandatoryExtension";
    CloseCode[CloseCode["InternalError"] = 1011] = "InternalError";
    CloseCode[CloseCode["TlsHandshake"] = 1015] = "TlsHandshake";
  })(CloseCode || (CloseCode = {}));
  FATAL_CLOSE_CODES = new Set([
    CloseCode.Normal,
    CloseCode.ProtocolError,
    CloseCode.UnsupportedData,
    CloseCode.InvalidPayload,
    CloseCode.MessageTooBig
  ]);
});

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/lib/errors.js
var WebSocketClientError, CloseError, SocketError, RETRYABLE_HTTP_STATUS_CODES2, UnexpectedResponseError, HeartbeatTimeoutError, IdleTimeoutError, BufferOverflowError, DataModeError;
var init_errors2 = __esm(() => {
  init_close_codes();
  WebSocketClientError = class WebSocketClientError extends Error {
    constructor(message, options) {
      super(message, options);
      this.name = this.constructor.name;
    }
    shouldRetry() {
      return false;
    }
  };
  CloseError = class CloseError extends WebSocketClientError {
    constructor(code, reason, wasClean) {
      super(`WebSocket closed (${code}): ${reason}`);
      this.code = code;
      this.reason = reason;
      this.wasClean = wasClean;
    }
    shouldRetry() {
      return isReconnectableClose(this.code);
    }
  };
  SocketError = class SocketError extends WebSocketClientError {
    constructor(cause) {
      super("WebSocket transport error", { cause });
    }
    shouldRetry() {
      return true;
    }
  };
  RETRYABLE_HTTP_STATUS_CODES2 = new Set([
    408,
    425,
    429,
    500,
    502,
    503,
    504,
    522,
    524
  ]);
  UnexpectedResponseError = class UnexpectedResponseError extends WebSocketClientError {
    constructor(status, statusText) {
      super(`Unexpected server response to the WebSocket upgrade: ${status}${statusText ? ` ${statusText}` : ""}`);
      this.status = status;
      this.statusText = statusText;
    }
    shouldRetry() {
      return RETRYABLE_HTTP_STATUS_CODES2.has(this.status);
    }
  };
  HeartbeatTimeoutError = class HeartbeatTimeoutError extends WebSocketClientError {
    constructor() {
      super("WebSocket heartbeat timed out");
    }
    shouldRetry() {
      return true;
    }
  };
  IdleTimeoutError = class IdleTimeoutError extends WebSocketClientError {
    constructor() {
      super("WebSocket idle timeout elapsed with no message");
    }
    shouldRetry() {
      return true;
    }
  };
  BufferOverflowError = class BufferOverflowError extends WebSocketClientError {
    constructor(bufferedBytes) {
      super(`WebSocket read buffer overflowed (${bufferedBytes} bytes)`);
      this.bufferedBytes = bufferedBytes;
    }
    shouldRetry() {
      return false;
    }
  };
  DataModeError = class DataModeError extends WebSocketClientError {
    constructor(expected, received) {
      super(`Expected ${expected} frame but received ${received}`);
      this.expected = expected;
      this.received = received;
    }
    shouldRetry() {
      return false;
    }
  };
});

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/lib/invoke-hook.js
function invokeHook(hook, ...args) {
  if (!hook)
    return;
  try {
    hook.call(null, ...args);
  } catch (err) {
    queueMicrotask(() => {
      throw err;
    });
  }
}

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/message-channel.js
function messageBytes(data) {
  return typeof data === "string" ? data.length * 2 : data.byteLength;
}
function closeGuard(iterator, closeSignal) {
  if (closeSignal.aborted)
    return iterator;
  const closed = new Promise((resolve) => {
    closeSignal.addEventListener("abort", () => resolve(), { once: true });
  });
  return {
    async next() {
      try {
        const result = await iterator.next();
        if (result.done)
          await closed;
        return result;
      } catch (error) {
        await closed;
        throw error;
      }
    },
    async return() {
      try {
        const result = await iterator.return?.();
        if (!result || result.done)
          await closed;
        return result ?? { value: undefined, done: true };
      } catch (error) {
        await closed;
        throw error;
      }
    },
    async throw(error) {
      try {
        if (iterator.throw) {
          await iterator.throw(error);
        } else {
          await iterator.return?.();
        }
        throw error;
      } catch (error) {
        await closed;
        throw error;
      }
    }
  };
}
function closeCodeForStop(reason) {
  return reason instanceof CloseError ? reason.code : CloseCode.Normal;
}
function createMessageChannel(options) {
  const { dataMode, backpressure, highWaterMark = 1048576, maxBufferedBytes = Infinity, idleTimeoutMs, onAbort } = options;
  const canBackpressure = backpressure != null;
  const buffer = [];
  const waiters = [];
  let bufferedBytes = 0;
  let terminal = null;
  let paused = false;
  let idleActive = true;
  let idleTimer = null;
  function clearIdleTimer() {
    if (idleTimer !== null) {
      clearInterval(idleTimer);
      idleTimer = null;
    }
  }
  function idleTick() {
    if (paused) {
      idleActive = true;
      return;
    }
    if (!idleActive) {
      const error = new IdleTimeoutError;
      fail(error);
      invokeHook(onAbort, error);
      return;
    }
    idleActive = false;
  }
  if (idleTimeoutMs != null) {
    idleTimer = setInterval(idleTick, idleTimeoutMs);
  }
  function rejectWaiters(error) {
    let waiter;
    while (waiter = waiters.shift()) {
      waiter.reject(error);
    }
  }
  function resolveWaitersDone() {
    let waiter;
    while (waiter = waiters.shift()) {
      waiter.resolve({ value: undefined, done: true });
    }
  }
  function fail(error) {
    if (terminal)
      return;
    terminal = { type: "error", error };
    clearIdleTimer();
    buffer.length = 0;
    bufferedBytes = 0;
    rejectWaiters(error);
  }
  function finish() {
    if (terminal)
      return;
    terminal = { type: "done" };
    clearIdleTimer();
    resolveWaitersDone();
  }
  function afterDrain() {
    if (paused && bufferedBytes < highWaterMark / 2) {
      paused = false;
      invokeHook(backpressure?.onResume);
    }
  }
  function push(data) {
    if (terminal)
      return;
    idleActive = true;
    const received = typeof data === "string" ? "text" : "binary";
    if (dataMode !== "auto" && dataMode !== received) {
      const error = new DataModeError(dataMode, received);
      fail(error);
      invokeHook(onAbort, error, CloseCode.UnsupportedData);
      return;
    }
    const value = data;
    const waiter = waiters.shift();
    if (waiter) {
      waiter.resolve({ value, done: false });
      return;
    }
    const bytes = messageBytes(data);
    buffer.push({ value, bytes });
    bufferedBytes += bytes;
    if (bufferedBytes > maxBufferedBytes) {
      const error = new BufferOverflowError(bufferedBytes);
      fail(error);
      invokeHook(onAbort, error);
      return;
    }
    if (canBackpressure && !paused && bufferedBytes > highWaterMark) {
      paused = true;
      invokeHook(backpressure.onPause);
    }
  }
  async function iteratorNext() {
    const item = buffer.shift();
    if (item) {
      bufferedBytes -= item.bytes;
      afterDrain();
      return { value: item.value, done: false };
    }
    if (terminal) {
      if (terminal.type === "done") {
        return { value: undefined, done: true };
      }
      throw terminal.error;
    }
    return new Promise((resolve, reject) => {
      waiters.push({ resolve, reject });
    });
  }
  async function iteratorReturn() {
    if (!terminal) {
      terminal = { type: "done" };
      clearIdleTimer();
      buffer.length = 0;
      bufferedBytes = 0;
      resolveWaitersDone();
      invokeHook(onAbort, undefined, CloseCode.Normal);
    }
    return { value: undefined, done: true };
  }
  const iterator = {
    next: iteratorNext,
    return: iteratorReturn
  };
  return {
    push,
    fail,
    finish,
    iterator
  };
}
var ABNORMAL_CLOSE_DETAIL;
var init_message_channel = __esm(() => {
  init_close_codes();
  init_errors2();
  ABNORMAL_CLOSE_DETAIL = Object.freeze({
    code: CloseCode.Abnormal,
    reason: "",
    wasClean: false
  });
});

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/transport/transport.js
var DEFAULT_HEARTBEAT_INTERVAL_MS = 1e4;

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/transport/node-transport.js
import { WebSocket } from "ws";
function createTransportImpl(options) {
  let paused = false;
  const closeController = new AbortController;
  const markClosed = () => closeController.abort();
  const channel = createMessageChannel({
    dataMode: options.dataMode,
    highWaterMark: options.highWaterMark,
    maxBufferedBytes: options.maxBufferedBytes,
    idleTimeoutMs: options.idleTimeoutMs,
    backpressure: {
      onPause: () => {
        paused = true;
        ws.pause();
      },
      onResume: () => {
        paused = false;
        ws.resume();
      }
    },
    onAbort: (error, code) => {
      if (code !== undefined) {
        ws.close(code);
      } else {
        ws.terminate();
      }
    }
  });
  const wsopts = {
    headers: options.headers ? Object.fromEntries(new Headers(options.headers)) : undefined,
    closeTimeout: CLOSE_TIMEOUT_MS
  };
  const ws = new WebSocket(options.url, options.protocols, wsopts);
  ws.binaryType = "nodebuffer";
  let open = false;
  let closeReported = false;
  function reportClose(detail) {
    if (closeReported)
      return;
    closeReported = true;
    options.onClose(detail);
  }
  let pendingError;
  function endWith(error) {
    if (pendingError)
      return;
    pendingError = { error };
    channel.fail(error);
  }
  let heartbeatAlive = true;
  let heartbeatTimer;
  function startHeartbeat() {
    const { heartbeat } = options;
    if (heartbeat === false)
      return;
    const intervalMs = heartbeat?.intervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
    heartbeatAlive = true;
    heartbeatTimer = setInterval(() => {
      if (paused) {
        heartbeatAlive = true;
        return;
      }
      if (!heartbeatAlive) {
        endWith(new HeartbeatTimeoutError);
        ws.terminate();
        return;
      }
      heartbeatAlive = false;
      ws.ping();
    }, intervalMs);
  }
  function clearHeartbeat() {
    if (heartbeatTimer !== undefined) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = undefined;
    }
  }
  const sender = {
    async send(data) {
      if (!open) {
        throw new WebSocketClientError("WebSocket is not open");
      }
      return new Promise((resolve, reject) => {
        ws.send(data, (err) => err ? reject(new SocketError(err)) : resolve());
      });
    }
  };
  ws.on("open", () => {
    open = true;
    startHeartbeat();
    options.onOpen(sender);
  });
  ws.on("pong", () => {
    heartbeatAlive = true;
  });
  ws.on("message", (data, isBinary) => {
    heartbeatAlive = true;
    if (isBinary) {
      channel.push(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
    } else {
      channel.push(data.toString("utf8"));
    }
  });
  ws.addEventListener("close", (ev) => {
    open = false;
    clearHeartbeat();
    if (pendingError) {
      reportClose(ABNORMAL_CLOSE_DETAIL);
    } else {
      channel.finish();
      reportClose({
        code: ev.code,
        reason: ev.reason,
        wasClean: ev.wasClean
      });
    }
    markClosed();
  });
  ws.on("unexpected-response", (_req, res) => {
    endWith(new UnexpectedResponseError(res.statusCode ?? 0, res.statusMessage));
    ws.terminate();
  });
  ws.on("error", (err) => {
    open = false;
    clearHeartbeat();
    endWith(new SocketError(err));
  });
  options.signal.addEventListener("abort", () => {
    open = false;
    clearHeartbeat();
    endWith(options.signal.reason);
    ws.close(closeCodeForStop(options.signal.reason));
  }, { once: true });
  const iterator = closeGuard(channel.iterator, closeController.signal);
  return {
    send: sender.send,
    [Symbol.asyncIterator]: () => iterator
  };
}
var CLOSE_TIMEOUT_MS = 1000, createTransport;
var init_node_transport = __esm(() => {
  init_errors2();
  init_message_channel();
  createTransport = createTransportImpl;
});

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/lib/reconnect-policy.js
function defaultShouldReconnect(error) {
  return error instanceof WebSocketClientError && error.shouldRetry();
}
function backoffMs(attempt, maxMs) {
  const baseSec = Math.pow(2, attempt);
  const jitterSec = Math.random() - 0.5;
  const ms = 1000 * (baseSec + jitterSec);
  return Math.min(ms, maxMs);
}
var init_reconnect_policy = __esm(() => {
  init_errors2();
});

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/websocket.js
async function* websocketFactory(url, createTransport, options = {}) {
  const { signal } = options;
  const maxMs = 1000 * (options.maxReconnectSeconds ?? 64);
  const shouldReconnect = normalizeShouldReconnect(options.shouldReconnect);
  let retries = 0;
  let firstOpen = true;
  let closeDetail;
  try {
    for (;; ) {
      signal?.throwIfAborted();
      const teardown = new AbortController;
      forwardAbort(signal, teardown);
      let opened = false;
      closeDetail = undefined;
      try {
        const resolved = typeof url === "function" ? await url() : url;
        signal?.throwIfAborted();
        const transport = createTransport({
          dataMode: options.dataMode ?? "auto",
          protocols: options.protocols,
          headers: options.headers,
          heartbeat: options.heartbeat,
          idleTimeoutMs: options.idleTimeoutMs,
          highWaterMark: options.highWaterMark,
          maxBufferedBytes: options.maxBufferedBytes,
          url: resolved,
          signal: teardown.signal,
          onOpen: (sender) => {
            retries = 0;
            opened = true;
            if (firstOpen) {
              firstOpen = false;
              invokeHook(options.onOpen);
            }
            invokeHook(options.onConnect, sender);
          },
          onClose: (detail) => {
            closeDetail = detail;
            if (opened) {
              opened = false;
              invokeHook(options.onDisconnect);
            }
          }
        });
        yield* transport;
        throw closeError(closeDetail);
      } catch (error) {
        signal?.throwIfAborted();
        const willReconnect = shouldReconnect(error, retries);
        const endedNormally = error instanceof CloseError && error.code === CloseCode.Normal;
        if (!willReconnect && endedNormally)
          return;
        if (!willReconnect) {
          invokeHook(options.onError, error);
          throw error;
        }
        invokeHook(options.onReconnect, error, { attempt: retries });
        await sleep(backoffMs(retries++, maxMs), signal);
      } finally {
        teardown.abort();
      }
    }
  } finally {
    invokeHook(options.onClose, closeDetail ?? ABNORMAL_CLOSE_DETAIL);
  }
}
function closeError(detail) {
  const { code, reason, wasClean } = detail ?? ABNORMAL_CLOSE_DETAIL;
  return new CloseError(code, reason, wasClean);
}
function normalizeShouldReconnect(option) {
  if (typeof option === "function")
    return option;
  if (option === false)
    return () => false;
  return defaultShouldReconnect;
}
function forwardAbort(source, target) {
  source?.addEventListener("abort", () => target.abort(source.reason), {
    once: true,
    signal: target.signal
  });
}
function sleep(ms, signal) {
  if (signal?.aborted)
    return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onStop);
      resolve();
    }, ms);
    const onStop = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener("abort", onStop, { once: true });
  });
}
var init_websocket = __esm(() => {
  init_close_codes();
  init_errors2();
  init_reconnect_policy();
  init_message_channel();
});

// ../../node_modules/.bun/@atproto+ws-client@0.2.2/node_modules/@atproto/ws-client/dist/index.js
function websocket(url, options = {}) {
  return websocketFactory(url, createTransport, options);
}
var init_dist9 = __esm(() => {
  init_node_transport();
  init_websocket();
  init_close_codes();
  init_errors2();
  init_reconnect_policy();
});

// ../../node_modules/.bun/@atproto+lex-rpc@0.3.0/node_modules/@atproto/lex-rpc/dist/subscription.js
function defaultSubscriptionShouldReconnect(err) {
  return defaultShouldReconnect(err) || isRetryableSubscriptionError(err);
}
function createWebSocketFactory({ shouldReconnect = defaultSubscriptionShouldReconnect, ...options } = {}) {
  return (url, { signal, headers }) => websocket(url, {
    ...options,
    shouldReconnect,
    signal,
    headers,
    dataMode: "binary"
  });
}
var defaultWebsocket;
var init_subscription = __esm(() => {
  init_dist9();
  init_subscription_errors();
  defaultWebsocket = createWebSocketFactory();
});

// ../../node_modules/.bun/@atproto+lex@0.7.0/node_modules/@atproto/lex/dist/index.js
var init_dist10 = __esm(() => {
  init_dist7();
  init_dist4();
  init_dist5();
  init_dist7();
  init_subscription();
  init_dist4();
  init_dist2();
  init_dist5();
  init_dist8();
});

// ../common/src/lexicons/org/bloknote/defs.defs.ts
var $nsid10 = "org.bloknote.defs", routeScale, boulderScale, viaFerrataScale;
var init_defs_defs2 = __esm(() => {
  init_dist10();
  routeScale = /* @__PURE__ */ string();
  boulderScale = /* @__PURE__ */ string();
  viaFerrataScale = /* @__PURE__ */ string();
});

// ../common/src/lexicons/org/bloknote/actor/settings.defs.ts
var $nsid11 = "org.bloknote.actor.settings", main9, $type3, $isTypeOf, $build, $assert, $check, $cast, $ifMatches, $matches, $parse, $safeParse, $validate, $safeValidate;
var init_settings_defs = __esm(() => {
  init_dist10();
  init_defs_defs2();
  main9 = /* @__PURE__ */ record("literal:self", $nsid11, /* @__PURE__ */ object2({ knownRouteScales: /* @__PURE__ */ optional(/* @__PURE__ */ array(/* @__PURE__ */ ref(() => routeScale), { maxLength: 20 })), knownBoulderScales: /* @__PURE__ */ optional(/* @__PURE__ */ array(/* @__PURE__ */ ref(() => boulderScale), { maxLength: 20 })), knownViaFerrataScales: /* @__PURE__ */ optional(/* @__PURE__ */ array(/* @__PURE__ */ ref(() => viaFerrataScale), { maxLength: 20 })), preferredRouteScale: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => routeScale)), preferredBoulderScale: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => boulderScale)), preferredViaFerrataScale: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => viaFerrataScale)), mode: /* @__PURE__ */ optional(/* @__PURE__ */ enumSchema(["light", "dark", "system"])), locale: /* @__PURE__ */ optional(/* @__PURE__ */ string({ maxLength: 8 })) }));
  $type3 = $nsid11;
  $isTypeOf = /* @__PURE__ */ main9.isTypeOf.bind(main9);
  $build = /* @__PURE__ */ main9.build.bind(main9);
  $assert = /* @__PURE__ */ main9.assert.bind(main9);
  $check = /* @__PURE__ */ main9.check.bind(main9);
  $cast = /* @__PURE__ */ main9.cast.bind(main9);
  $ifMatches = /* @__PURE__ */ main9.ifMatches.bind(main9);
  $matches = /* @__PURE__ */ main9.matches.bind(main9);
  $parse = /* @__PURE__ */ main9.parse.bind(main9);
  $safeParse = /* @__PURE__ */ main9.safeParse.bind(main9);
  $validate = /* @__PURE__ */ main9.validate.bind(main9);
  $safeValidate = /* @__PURE__ */ main9.safeValidate.bind(main9);
});

// ../common/src/lexicons/org/bloknote/actor/settings.ts
var exports_settings = {};
__export(exports_settings, {
  $assert: () => $assert,
  $build: () => $build,
  $cast: () => $cast,
  $check: () => $check,
  $ifMatches: () => $ifMatches,
  $isTypeOf: () => $isTypeOf,
  $matches: () => $matches,
  $nsid: () => $nsid11,
  $parse: () => $parse,
  $safeParse: () => $safeParse,
  $safeValidate: () => $safeValidate,
  $type: () => $type3,
  $validate: () => $validate,
  default: () => main9,
  main: () => main9
});
var init_settings = __esm(() => {
  init_settings_defs();
  init_settings_defs();
});

// ../common/src/lexicons/org/bloknote/actor.ts
var exports_actor = {};
__export(exports_actor, {
  settings: () => exports_settings
});
var init_actor = __esm(() => {
  init_settings();
});

// ../common/src/lexicons/org/bloknote/defs.ts
var exports_defs2 = {};
__export(exports_defs2, {
  $nsid: () => $nsid10,
  boulderScale: () => boulderScale,
  routeScale: () => routeScale,
  viaFerrataScale: () => viaFerrataScale
});
var init_defs2 = __esm(() => {
  init_defs_defs2();
});

// ../common/src/lexicons/org/bloknote/osm/defs.defs.ts
var $nsid12 = "org.bloknote.osm.defs", elementRef;
var init_defs_defs3 = __esm(() => {
  init_dist10();
  elementRef = /* @__PURE__ */ typedObject($nsid12, "elementRef", /* @__PURE__ */ object2({ type: /* @__PURE__ */ string(), id: /* @__PURE__ */ integer(), version: /* @__PURE__ */ optional(/* @__PURE__ */ integer({ minimum: 1 })) }));
});

// ../common/src/lexicons/org/bloknote/logbook/tick.defs.ts
var $nsid13 = "org.bloknote.logbook.tick", main10, $type4, $isTypeOf2, $build2, $assert2, $check2, $cast2, $ifMatches2, $matches2, $parse2, $safeParse2, $validate2, $safeValidate2, ascentOutcome, sendStyle, attemptStyle, ascentInfo;
var init_tick_defs = __esm(() => {
  init_dist10();
  init_defs_defs3();
  main10 = /* @__PURE__ */ record("tid", $nsid13, /* @__PURE__ */ object2({ subject: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => elementRef)), outcome: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => ascentOutcome)), sendStyle: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => sendStyle)), attemptStyle: /* @__PURE__ */ optional(/* @__PURE__ */ ref(() => attemptStyle)), hangs: /* @__PURE__ */ optional(/* @__PURE__ */ integer({ minimum: 1 })), ascentInfo: /* @__PURE__ */ optional(/* @__PURE__ */ array(/* @__PURE__ */ ref(() => ascentInfo))), comment: /* @__PURE__ */ optional(/* @__PURE__ */ string({ maxLength: 3000 })), name: /* @__PURE__ */ optional(/* @__PURE__ */ string({ maxLength: 300 })), grade: /* @__PURE__ */ optional(/* @__PURE__ */ string({ maxLength: 40 })), locationHint: /* @__PURE__ */ optional(/* @__PURE__ */ array(/* @__PURE__ */ string({ maxLength: 300 }), { maxLength: 50 })), climbedAt: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "datetime" })), createdAt: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "datetime" })) }));
  $type4 = $nsid13;
  $isTypeOf2 = /* @__PURE__ */ main10.isTypeOf.bind(main10);
  $build2 = /* @__PURE__ */ main10.build.bind(main10);
  $assert2 = /* @__PURE__ */ main10.assert.bind(main10);
  $check2 = /* @__PURE__ */ main10.check.bind(main10);
  $cast2 = /* @__PURE__ */ main10.cast.bind(main10);
  $ifMatches2 = /* @__PURE__ */ main10.ifMatches.bind(main10);
  $matches2 = /* @__PURE__ */ main10.matches.bind(main10);
  $parse2 = /* @__PURE__ */ main10.parse.bind(main10);
  $safeParse2 = /* @__PURE__ */ main10.safeParse.bind(main10);
  $validate2 = /* @__PURE__ */ main10.validate.bind(main10);
  $safeValidate2 = /* @__PURE__ */ main10.safeValidate.bind(main10);
  ascentOutcome = /* @__PURE__ */ string();
  sendStyle = /* @__PURE__ */ string();
  attemptStyle = /* @__PURE__ */ string();
  ascentInfo = /* @__PURE__ */ string();
});

// ../common/src/lexicons/org/bloknote/logbook/tick.ts
var exports_tick = {};
__export(exports_tick, {
  $assert: () => $assert2,
  $build: () => $build2,
  $cast: () => $cast2,
  $check: () => $check2,
  $ifMatches: () => $ifMatches2,
  $isTypeOf: () => $isTypeOf2,
  $matches: () => $matches2,
  $nsid: () => $nsid13,
  $parse: () => $parse2,
  $safeParse: () => $safeParse2,
  $safeValidate: () => $safeValidate2,
  $type: () => $type4,
  $validate: () => $validate2,
  ascentInfo: () => ascentInfo,
  ascentOutcome: () => ascentOutcome,
  attemptStyle: () => attemptStyle,
  default: () => main10,
  main: () => main10,
  sendStyle: () => sendStyle
});
var init_tick = __esm(() => {
  init_tick_defs();
  init_tick_defs();
});

// ../common/src/lexicons/org/bloknote/logbook.ts
var exports_logbook = {};
__export(exports_logbook, {
  tick: () => exports_tick
});
var init_logbook = __esm(() => {
  init_tick();
});

// ../common/src/lexicons/org/bloknote/osm/bookmark.defs.ts
var $nsid14 = "org.bloknote.osm.bookmark", main11, $type5, $isTypeOf3, $build3, $assert3, $check3, $cast3, $ifMatches3, $matches3, $parse3, $safeParse3, $validate3, $safeValidate3;
var init_bookmark_defs = __esm(() => {
  init_dist10();
  init_defs_defs3();
  main11 = /* @__PURE__ */ record("tid", $nsid14, /* @__PURE__ */ object2({ subject: /* @__PURE__ */ ref(() => elementRef), createdAt: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "datetime" })) }));
  $type5 = $nsid14;
  $isTypeOf3 = /* @__PURE__ */ main11.isTypeOf.bind(main11);
  $build3 = /* @__PURE__ */ main11.build.bind(main11);
  $assert3 = /* @__PURE__ */ main11.assert.bind(main11);
  $check3 = /* @__PURE__ */ main11.check.bind(main11);
  $cast3 = /* @__PURE__ */ main11.cast.bind(main11);
  $ifMatches3 = /* @__PURE__ */ main11.ifMatches.bind(main11);
  $matches3 = /* @__PURE__ */ main11.matches.bind(main11);
  $parse3 = /* @__PURE__ */ main11.parse.bind(main11);
  $safeParse3 = /* @__PURE__ */ main11.safeParse.bind(main11);
  $validate3 = /* @__PURE__ */ main11.validate.bind(main11);
  $safeValidate3 = /* @__PURE__ */ main11.safeValidate.bind(main11);
});

// ../common/src/lexicons/org/bloknote/osm/bookmark.ts
var exports_bookmark = {};
__export(exports_bookmark, {
  $assert: () => $assert3,
  $build: () => $build3,
  $cast: () => $cast3,
  $check: () => $check3,
  $ifMatches: () => $ifMatches3,
  $isTypeOf: () => $isTypeOf3,
  $matches: () => $matches3,
  $nsid: () => $nsid14,
  $parse: () => $parse3,
  $safeParse: () => $safeParse3,
  $safeValidate: () => $safeValidate3,
  $type: () => $type5,
  $validate: () => $validate3,
  default: () => main11,
  main: () => main11
});
var init_bookmark = __esm(() => {
  init_bookmark_defs();
  init_bookmark_defs();
});

// ../common/src/lexicons/org/bloknote/osm/comment.defs.ts
var $nsid15 = "org.bloknote.osm.comment", main12, $type6, $isTypeOf4, $build4, $assert4, $check4, $cast4, $ifMatches4, $matches4, $parse4, $safeParse4, $validate4, $safeValidate4;
var init_comment_defs = __esm(() => {
  init_dist10();
  init_defs_defs3();
  main12 = /* @__PURE__ */ record("tid", $nsid15, /* @__PURE__ */ object2({ subject: /* @__PURE__ */ ref(() => elementRef), text: /* @__PURE__ */ string({ maxLength: 1e4 }), createdAt: /* @__PURE__ */ string({ format: "datetime" }) }));
  $type6 = $nsid15;
  $isTypeOf4 = /* @__PURE__ */ main12.isTypeOf.bind(main12);
  $build4 = /* @__PURE__ */ main12.build.bind(main12);
  $assert4 = /* @__PURE__ */ main12.assert.bind(main12);
  $check4 = /* @__PURE__ */ main12.check.bind(main12);
  $cast4 = /* @__PURE__ */ main12.cast.bind(main12);
  $ifMatches4 = /* @__PURE__ */ main12.ifMatches.bind(main12);
  $matches4 = /* @__PURE__ */ main12.matches.bind(main12);
  $parse4 = /* @__PURE__ */ main12.parse.bind(main12);
  $safeParse4 = /* @__PURE__ */ main12.safeParse.bind(main12);
  $validate4 = /* @__PURE__ */ main12.validate.bind(main12);
  $safeValidate4 = /* @__PURE__ */ main12.safeValidate.bind(main12);
});

// ../common/src/lexicons/org/bloknote/osm/comment.ts
var exports_comment = {};
__export(exports_comment, {
  $assert: () => $assert4,
  $build: () => $build4,
  $cast: () => $cast4,
  $check: () => $check4,
  $ifMatches: () => $ifMatches4,
  $isTypeOf: () => $isTypeOf4,
  $matches: () => $matches4,
  $nsid: () => $nsid15,
  $parse: () => $parse4,
  $safeParse: () => $safeParse4,
  $safeValidate: () => $safeValidate4,
  $type: () => $type6,
  $validate: () => $validate4,
  default: () => main12,
  main: () => main12
});
var init_comment = __esm(() => {
  init_comment_defs();
  init_comment_defs();
});

// ../common/src/lexicons/org/bloknote/osm/defs.ts
var exports_defs3 = {};
__export(exports_defs3, {
  $nsid: () => $nsid12,
  elementRef: () => elementRef
});
var init_defs3 = __esm(() => {
  init_defs_defs3();
});

// ../common/src/lexicons/org/bloknote/osm/opinion.defs.ts
var $nsid16 = "org.bloknote.osm.opinion", main13, $type7, $isTypeOf5, $build5, $assert5, $check5, $cast5, $ifMatches5, $matches5, $parse5, $safeParse5, $validate5, $safeValidate5;
var init_opinion_defs = __esm(() => {
  init_dist10();
  init_defs_defs3();
  main13 = /* @__PURE__ */ record("tid", $nsid16, /* @__PURE__ */ object2({ subject: /* @__PURE__ */ ref(() => elementRef), field: /* @__PURE__ */ string({ maxLength: 255 }), value: /* @__PURE__ */ string({ maxLength: 256 }), createdAt: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "datetime" })) }));
  $type7 = $nsid16;
  $isTypeOf5 = /* @__PURE__ */ main13.isTypeOf.bind(main13);
  $build5 = /* @__PURE__ */ main13.build.bind(main13);
  $assert5 = /* @__PURE__ */ main13.assert.bind(main13);
  $check5 = /* @__PURE__ */ main13.check.bind(main13);
  $cast5 = /* @__PURE__ */ main13.cast.bind(main13);
  $ifMatches5 = /* @__PURE__ */ main13.ifMatches.bind(main13);
  $matches5 = /* @__PURE__ */ main13.matches.bind(main13);
  $parse5 = /* @__PURE__ */ main13.parse.bind(main13);
  $safeParse5 = /* @__PURE__ */ main13.safeParse.bind(main13);
  $validate5 = /* @__PURE__ */ main13.validate.bind(main13);
  $safeValidate5 = /* @__PURE__ */ main13.safeValidate.bind(main13);
});

// ../common/src/lexicons/org/bloknote/osm/opinion.ts
var exports_opinion = {};
__export(exports_opinion, {
  $assert: () => $assert5,
  $build: () => $build5,
  $cast: () => $cast5,
  $check: () => $check5,
  $ifMatches: () => $ifMatches5,
  $isTypeOf: () => $isTypeOf5,
  $matches: () => $matches5,
  $nsid: () => $nsid16,
  $parse: () => $parse5,
  $safeParse: () => $safeParse5,
  $safeValidate: () => $safeValidate5,
  $type: () => $type7,
  $validate: () => $validate5,
  default: () => main13,
  main: () => main13
});
var init_opinion = __esm(() => {
  init_opinion_defs();
  init_opinion_defs();
});

// ../common/src/lexicons/org/bloknote/osm/rating.defs.ts
var $nsid17 = "org.bloknote.osm.rating", main14, $type8, $isTypeOf6, $build6, $assert6, $check6, $cast6, $ifMatches6, $matches6, $parse6, $safeParse6, $validate6, $safeValidate6;
var init_rating_defs = __esm(() => {
  init_dist10();
  init_defs_defs3();
  main14 = /* @__PURE__ */ record("tid", $nsid17, /* @__PURE__ */ object2({ subject: /* @__PURE__ */ ref(() => elementRef), rating: /* @__PURE__ */ integer({ minimum: 0, maximum: 120 }), createdAt: /* @__PURE__ */ optional(/* @__PURE__ */ string({ format: "datetime" })) }));
  $type8 = $nsid17;
  $isTypeOf6 = /* @__PURE__ */ main14.isTypeOf.bind(main14);
  $build6 = /* @__PURE__ */ main14.build.bind(main14);
  $assert6 = /* @__PURE__ */ main14.assert.bind(main14);
  $check6 = /* @__PURE__ */ main14.check.bind(main14);
  $cast6 = /* @__PURE__ */ main14.cast.bind(main14);
  $ifMatches6 = /* @__PURE__ */ main14.ifMatches.bind(main14);
  $matches6 = /* @__PURE__ */ main14.matches.bind(main14);
  $parse6 = /* @__PURE__ */ main14.parse.bind(main14);
  $safeParse6 = /* @__PURE__ */ main14.safeParse.bind(main14);
  $validate6 = /* @__PURE__ */ main14.validate.bind(main14);
  $safeValidate6 = /* @__PURE__ */ main14.safeValidate.bind(main14);
});

// ../common/src/lexicons/org/bloknote/osm/rating.ts
var exports_rating = {};
__export(exports_rating, {
  $assert: () => $assert6,
  $build: () => $build6,
  $cast: () => $cast6,
  $check: () => $check6,
  $ifMatches: () => $ifMatches6,
  $isTypeOf: () => $isTypeOf6,
  $matches: () => $matches6,
  $nsid: () => $nsid17,
  $parse: () => $parse6,
  $safeParse: () => $safeParse6,
  $safeValidate: () => $safeValidate6,
  $type: () => $type8,
  $validate: () => $validate6,
  default: () => main14,
  main: () => main14
});
var init_rating = __esm(() => {
  init_rating_defs();
  init_rating_defs();
});

// ../common/src/lexicons/org/bloknote/osm.ts
var exports_osm = {};
__export(exports_osm, {
  bookmark: () => exports_bookmark,
  comment: () => exports_comment,
  defs: () => exports_defs3,
  opinion: () => exports_opinion,
  rating: () => exports_rating
});
var init_osm = __esm(() => {
  init_bookmark();
  init_comment();
  init_defs3();
  init_opinion();
  init_rating();
});

// ../common/src/lexicons/org/bloknote.ts
var exports_bloknote = {};
__export(exports_bloknote, {
  actor: () => exports_actor,
  defs: () => exports_defs2,
  logbook: () => exports_logbook,
  osm: () => exports_osm
});
var init_bloknote = __esm(() => {
  init_actor();
  init_defs2();
  init_logbook();
  init_osm();
});

// ../common/src/lexicons/org.ts
var init_org = __esm(() => {
  init_bloknote();
});

// ../common/src/lexicons/index.ts
var init_lexicons2 = __esm(() => {
  init_org();
});

// ../common/src/index.ts
var init_src = __esm(() => {
  init_overpass();
  init_atproto();
  init_lexicons2();
});

// src/repositories/osm/ratings.ts
function upsert(entry) {
  const { uri, cid, author, value } = entry;
  upsertStatement.run(uri, cid, author, value.subject.type, value.subject.id, value.rating, getAtUriRecordCreatedAt(uri) ?? null);
}
function remove(uri) {
  removeStatement.run(uri);
}
function list(osm_type, osm_id) {
  const ratings = getEffectiveRatingsStatement.all(osm_type, osm_id);
  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      ratings
    }
  });
}
var upsertStatement, removeStatement, getEffectiveRatingsStatement;
var init_ratings = __esm(() => {
  init_src();
  init_client();
  upsertStatement = db.prepare(`
  INSERT OR REPLACE INTO ratings (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    rating,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
    cid = excluded.cid,
    author = excluded.author,
    osm_type = excluded.osm_type,
    osm_id = excluded.osm_id,
    rating = excluded.rating,
    created_at = excluded.created_at,
    indexed_at = CURRENT_TIMESTAMP
`);
  removeStatement = db.prepare(`
  DELETE FROM ratings WHERE uri = ?
`);
  getEffectiveRatingsStatement = db.prepare(`
  WITH ranked_ratings AS (
    SELECT
      uri,
      cid,
      author,
      rating,
      created_at,
      ROW_NUMBER() OVER (
        PARTITION BY author
        ORDER BY created_at DESC, uri DESC
      ) AS position
    FROM ratings
    WHERE osm_type = ? AND osm_id = ?
  )
  SELECT uri, cid, author, rating, created_at as createdAt
  FROM ranked_ratings
  WHERE position = 1
  ORDER BY created_at DESC, uri DESC
`);
});

// src/api/routes/osm/ratings.ts
var ratings2, ratings_default;
var init_ratings2 = __esm(() => {
  init_dist();
  init_ratings();
  ratings2 = new Hono2;
  ratings2.get("/osm/:osm_type/:osm_id/ratings", async (c) => {
    const { osm_type, osm_id } = c.req.param();
    return list(osm_type, parseInt(osm_id));
  });
  ratings_default = ratings2;
});

// src/repositories/osm/bookmarks.ts
function upsert2(entry) {
  const { uri, cid, author, value } = entry;
  upsertStatement2.run(uri, cid, author, value.subject.type, value.subject.id, getAtUriRecordCreatedAt(uri) ?? null);
}
function remove2(uri) {
  removeStatement2.run(uri);
}
function list2(osm_type, osm_id) {
  const bookmarks = listStatement.all(osm_type, osm_id);
  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      bookmarks
    }
  });
}
var upsertStatement2, removeStatement2, listStatement;
var init_bookmarks = __esm(() => {
  init_src();
  init_client();
  upsertStatement2 = db.prepare(`
  INSERT OR REPLACE INTO bookmarks (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
  cid = excluded.cid,
  author = excluded.author,
  osm_type = excluded.osm_type,
  osm_id = excluded.osm_id,
  created_at = excluded.created_at,
  indexed_at = CURRENT_TIMESTAMP
`);
  removeStatement2 = db.prepare(`
  DELETE FROM bookmarks WHERE uri = ?
`);
  listStatement = db.prepare(`
  SELECT author, created_at as createdAt
  FROM bookmarks
  WHERE osm_type = ? AND osm_id = ?`);
});

// src/api/routes/osm/bookmarks.ts
var bookmarks, bookmarks_default;
var init_bookmarks2 = __esm(() => {
  init_dist();
  init_bookmarks();
  bookmarks = new Hono2;
  bookmarks.get("/osm/:osm_type/:osm_id/bookmarks", async (c) => {
    const { osm_type, osm_id } = c.req.param();
    return list2(osm_type, parseInt(osm_id));
  });
  bookmarks_default = bookmarks;
});

// src/repositories/osm/comments.ts
function upsert3(entry) {
  const { uri, cid, author, value } = entry;
  upsertStatement3.run(uri, cid, author, value.subject.type, value.subject.id, value.text, getAtUriRecordCreatedAt(uri) ?? null);
}
function remove3(uri) {
  removeStatement3.run(uri);
}
function list3(osm_type, osm_id) {
  const comments = listStatement2.all(osm_type, osm_id);
  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      comments
    }
  });
}
var upsertStatement3, removeStatement3, listStatement2;
var init_comments = __esm(() => {
  init_src();
  init_client();
  upsertStatement3 = db.prepare(`
  INSERT OR REPLACE INTO comments (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    text,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
  cid = excluded.cid,
  author = excluded.author,
  osm_type = excluded.osm_type,
  osm_id = excluded.osm_id,
  text = excluded.text,
  created_at = excluded.created_at,
  indexed_at = CURRENT_TIMESTAMP
`);
  removeStatement3 = db.prepare(`
  DELETE FROM comments WHERE uri = ?
`);
  listStatement2 = db.prepare(`
  SELECT text, author, created_at as createdAt
  FROM comments
  WHERE osm_type = ? AND osm_id = ?`);
});

// src/api/routes/osm/comments.ts
var comments, comments_default;
var init_comments2 = __esm(() => {
  init_dist();
  init_comments();
  comments = new Hono2;
  comments.get("/osm/:osm_type/:osm_id/comments", async (c) => {
    const { osm_type, osm_id } = c.req.param();
    return list3(osm_type, parseInt(osm_id));
  });
  comments_default = comments;
});

// src/repositories/osm/ticks.ts
function upsert4(entry) {
  const { uri, cid, author, value } = entry;
  upsertStatement4.run(uri, cid, author, value.subject?.type, value.subject?.id, value.outcome, value.sendStyle, value.attemptStyle, value.hangs, JSON.stringify(value.ascentInfo), value.comment, value.name, value.grade, JSON.stringify(value.locationHint), value.climbedAt, getAtUriRecordCreatedAt(uri) ?? null);
}
function remove4(uri) {
  removeStatement4.run(uri);
}
function list4(osm_type, osm_id) {
  const rows = listStatement3.all(osm_type, osm_id);
  const ticks = rows.map(({ ascentInfo, locationHint, ...tick }) => ({
    ...Object.fromEntries(Object.entries(tick).filter(([, value]) => value !== null)),
    ...ascentInfo && { ascentInfo: JSON.parse(ascentInfo) },
    ...locationHint && { locationHint: JSON.parse(locationHint) }
  }));
  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      ticks
    }
  });
}
var upsertStatement4, removeStatement4, listStatement3;
var init_ticks = __esm(() => {
  init_src();
  init_client();
  upsertStatement4 = db.prepare(`
  INSERT OR REPLACE INTO ticks (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    outcome,
    send_style,
    attempt_style,
    hangs,
    ascent_info,
    comment,
    name,
    grade,
    location_hint,
    climbed_at,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
  cid = excluded.cid,
  author = excluded.author,
  osm_type = excluded.osm_type,
  osm_id = excluded.osm_id,
  outcome = excluded.outcome,
  send_style = excluded.send_style,
  attempt_style = excluded.attempt_style,
  hangs = excluded.hangs,
  ascent_info = excluded.ascent_info,
  comment = excluded.comment,
  name = excluded.name,
  grade = excluded.grade,
  location_hint = excluded.location_hint,
  climbed_at = excluded.climbed_at,
  created_at = excluded.created_at,
  indexed_at = CURRENT_TIMESTAMP
`);
  removeStatement4 = db.prepare(`
  DELETE FROM ticks WHERE uri = ?
`);
  listStatement3 = db.prepare(`
  SELECT
    author,
    outcome,
    send_style AS sendStyle,
    attempt_style AS attemptStyle,
    hangs,
    ascent_info AS ascentInfo,
    comment,
    name,
    grade,
    location_hint AS locationHint,
    climbed_at AS climbedAt,
    created_at AS createdAt
  FROM ticks
  WHERE osm_type = ? AND osm_id = ?`);
});

// src/api/routes/osm/ticks.ts
var ticks, ticks_default;
var init_ticks2 = __esm(() => {
  init_dist();
  init_ticks();
  ticks = new Hono2;
  ticks.get("/osm/:osm_type/:osm_id/ticks", async (c) => {
    const { osm_type, osm_id } = c.req.param();
    return list4(osm_type, parseInt(osm_id));
  });
  ticks_default = ticks;
});

// src/api/index.ts
var app, api_default;
var init_api = __esm(() => {
  init_dist();
  init_summary2();
  init_ratings2();
  init_bookmarks2();
  init_comments2();
  init_ticks2();
  app = new Hono2().basePath("/v1");
  app.route("/", summary_default);
  app.route("/", ratings_default);
  app.route("/", bookmarks_default);
  app.route("/", comments_default);
  app.route("/", ticks_default);
  app.get("/health", (c) => {
    return c.json({ status: "ok" });
  });
  api_default = app;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/errors.js
var MalformedError, XrpcSubscriptionError2;
var init_errors3 = __esm(() => {
  init_dist10();
  MalformedError = class MalformedError extends Error {
    constructor(message, options) {
      super(message, options);
      this.name = "MalformedError";
    }
  };
  XrpcSubscriptionError2 = class XrpcSubscriptionError2 extends LexError {
    constructor(error, message) {
      super(error, message);
      this.name = "XrpcSubscriptionError";
    }
  };
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/runtime/interface.js
function boundedDecompressor(raw) {
  return {
    decompress(frame, maxDecodedBytes = MAX_DECODED_BLOCK_BYTES) {
      let out;
      try {
        out = raw(frame, maxDecodedBytes);
      } catch (err) {
        if (err.code === "ERR_BUFFER_TOO_LARGE") {
          throw new MalformedError("decompressed block exceeds size cap", {
            cause: err
          });
        }
        throw err;
      }
      if (out.length > maxDecodedBytes) {
        throw new MalformedError("decompressed block exceeds size cap");
      }
      return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
    }
  };
}
var MAX_DECODED_BLOCK_BYTES;
var init_interface2 = __esm(() => {
  init_errors3();
  MAX_DECODED_BLOCK_BYTES = 1 << 30;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/runtime/node.js
import { createHash } from "crypto";
import * as zlib from "zlib";
var decompressor, sha2563, defaultRuntime;
var init_node3 = __esm(() => {
  init_interface2();
  defaultRuntime = {
    zstdDecompressor() {
      if (decompressor)
        return decompressor;
      if (typeof zlib.zstdDecompressSync !== "function") {
        throw new Error("node:zlib lacks zstdDecompressSync (requires Node >= 22.15): supply your own zstd Decompressor");
      }
      return decompressor = boundedDecompressor((frame, maxOutputLength) => zlib.zstdDecompressSync(frame, { maxOutputLength }));
    },
    sha256() {
      return sha2563 ??= (bytes) => new Uint8Array(createHash("sha256").update(bytes).digest());
    }
  };
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/auth.js
function bearerAuth(apiKey) {
  return `Bearer ${apiKey}`;
}
function assertValidApiKey(apiKey) {
  if (apiKey.trim().length === 0) {
    throw new Error("jetstream: apiKey must be a non-empty string (got an empty or whitespace-only string)");
  }
  if (!VALID_HEADER_VALUE_CHARS.test(apiKey)) {
    throw new Error("jetstream: apiKey contains a character that is not valid in an HTTP header value (e.g. a newline, carriage return, or NUL byte) \u2014 check for a multi-line or wrapped key");
  }
}
function withBearer(f, apiKey) {
  return (input, init) => {
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    if (!headers.has("authorization")) {
      headers.set("authorization", bearerAuth(apiKey));
    }
    return f(input, { ...init, headers });
  };
}
var VALID_HEADER_VALUE_CHARS;
var init_auth = __esm(() => {
  VALID_HEADER_VALUE_CHARS = /^[\t\x20-\x7e\x80-\xff]+$/;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/segment/kind.js
function isValidKind(n) {
  return n >= SegKind.Create && n <= SegKind.CreateResync;
}
function isCommitKind(k) {
  return k === SegKind.Create || k === SegKind.Update || k === SegKind.Delete || k === SegKind.CreateResync;
}
var SegKind;
var init_kind = __esm(() => {
  SegKind = {
    Create: 1,
    Update: 2,
    Delete: 3,
    Identity: 4,
    Account: 5,
    Sync: 6,
    CreateResync: 7
  };
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/decode-event.js
function cidForRecord(payloadCbor, sha256) {
  return createCid(CBOR_DATA_CODEC, SHA256_HASH_CODE, sha256(payloadCbor)).toString();
}
function buildRawPutCommit(operation, collection, rkey, rev, recordCbor, sha256) {
  let cachedCid;
  const commit = {
    operation,
    collection,
    rkey,
    rev,
    record: recordCbor
  };
  Object.defineProperty(commit, "cid", {
    enumerable: true,
    configurable: true,
    get() {
      return cachedCid ??= cidForRecord(recordCbor, sha256);
    }
  });
  return commit;
}
function operationOf(kind) {
  if (kind === SegKind.Update)
    return "update";
  if (kind === SegKind.Delete)
    return "delete";
  return "create";
}
function microsToDatetime(us) {
  const seconds = Math.floor(us / 1e6);
  const frac = us - seconds * 1e6;
  const iso = new Date(seconds * 1000).toISOString();
  return `${iso.slice(0, 19)}.${String(frac).padStart(6, "0")}Z`;
}
function rawEventFromSegment(ev, opts) {
  const { sha256, validateWire } = opts;
  const timeUs = ev.indexedAt !== 0 ? ev.indexedAt : ev.witnessedAt;
  const base = {
    did: ev.did,
    seq: ev.seq,
    time: microsToDatetime(timeUs)
  };
  switch (ev.kind) {
    case SegKind.Create:
    case SegKind.Update:
    case SegKind.Delete:
    case SegKind.CreateResync: {
      if (validateWire) {
        const result = commitRowSchema.safeValidate(ev);
        if (!result.success) {
          throw new MalformedError(`wire validation failed (commit row, seq=${ev.seq})`, { cause: result.reason });
        }
      }
      const op = operationOf(ev.kind);
      if (op === "delete") {
        const commit = {
          operation: "delete",
          collection: ev.collection,
          rkey: ev.rkey,
          rev: ev.rev
        };
        return { ...base, kind: "commit", commit };
      }
      if (!ev.payload)
        throw new MalformedError("put commit missing payload");
      const commit = buildRawPutCommit(op, ev.collection, ev.rkey, ev.rev, ev.payload, sha256);
      return { ...base, kind: "commit", commit };
    }
    case SegKind.Identity: {
      const m = ev.payload?.length ? decode6(ev.payload) : {};
      if (validateWire) {
        validateRow(rowDidSchema, ev, "identity row");
        validatePayload(identityPayloadSchema, m, ev.seq, "identity payload");
      }
      const identity = {
        did: m.did ?? ev.did,
        handle: m.handle,
        time: m.time
      };
      return { ...base, kind: "identity", identity };
    }
    case SegKind.Account: {
      const m = ev.payload?.length ? decode6(ev.payload) : {};
      if (validateWire) {
        validateRow(rowDidSchema, ev, "account row");
        validatePayload(accountPayloadSchema, m, ev.seq, "account payload");
      }
      if (typeof m.active !== "boolean") {
        throw new MalformedError(`account event missing required field active (did=${ev.did} seq=${ev.seq})`);
      }
      const account = {
        did: m.did ?? ev.did,
        active: m.active,
        status: m.status,
        time: m.time
      };
      return { ...base, kind: "account", account };
    }
    case SegKind.Sync: {
      const m = ev.payload?.length ? decode6(ev.payload) : {};
      if (validateWire) {
        validateRow(rowDidSchema, ev, "sync row");
        validatePayload(syncPayloadSchema, m, ev.seq, "sync payload");
      }
      const sync = {
        did: m.did ?? ev.did,
        rev: m.rev ?? "",
        time: m.time
      };
      return { ...base, kind: "sync", sync };
    }
  }
}
function validateRow(schema, ev, what) {
  const result = schema.safeValidate(ev);
  if (!result.success) {
    throw new MalformedError(`wire validation failed (${what}, seq=${ev.seq})`, { cause: result.reason });
  }
}
function validatePayload(schema, payload, seq, what) {
  const result = schema.safeValidate(payload);
  if (!result.success) {
    throw new MalformedError(`wire validation failed (${what}, seq=${seq})`, {
      cause: result.reason
    });
  }
}
var commitRowSchema, rowDidSchema, identityPayloadSchema, accountPayloadSchema, syncPayloadSchema;
var init_decode_event = __esm(() => {
  init_dist10();
  init_dist8();
  init_errors3();
  init_kind();
  commitRowSchema = object2({
    did: string({ format: "did" }),
    collection: string({ format: "nsid" }),
    rkey: string({ format: "record-key" }),
    rev: string({ format: "tid" })
  });
  rowDidSchema = object2({
    did: string({ format: "did" })
  });
  identityPayloadSchema = object2({
    did: optional(string({ format: "did" })),
    handle: optional(string({ format: "handle" })),
    time: optional(string({ format: "datetime" }))
  });
  accountPayloadSchema = object2({
    did: optional(string({ format: "did" })),
    active: boolean(),
    status: optional(string()),
    time: optional(string({ format: "datetime" }))
  });
  syncPayloadSchema = object2({
    did: optional(string({ format: "did" })),
    rev: string({ format: "tid" }),
    time: optional(string({ format: "datetime" }))
  });
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/segment/read-cursor.js
class ReadCursor {
  #off = 0;
  #buf;
  #view;
  constructor(buf) {
    this.#buf = buf;
    this.#view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  bytesLeft() {
    return this.#buf.length - this.#off;
  }
  take(n) {
    if (n < 0 || this.#off + n > this.#buf.length) {
      throw new MalformedError("truncated or malformed input");
    }
    const s = this.#buf.subarray(this.#off, this.#off + n);
    this.#off += n;
    return s;
  }
  u8() {
    return this.take(1)[0];
  }
  u16le() {
    const o = this.#off;
    this.take(2);
    return this.#view.getUint16(o, true);
  }
  u32le() {
    const o = this.#off;
    this.take(4);
    return this.#view.getUint32(o, true);
  }
  u64leAsNumber() {
    const o = this.#off;
    this.take(8);
    return Number(this.#view.getBigUint64(o, true));
  }
  i64leAsNumber() {
    const o = this.#off;
    this.take(8);
    return Number(this.#view.getBigInt64(o, true));
  }
  uvarint() {
    let result = 0n;
    let shift = 0n;
    for (;; ) {
      const b = this.u8();
      if (shift === 63n && (b & 127) > 1) {
        throw new MalformedError("uvarint overflow");
      }
      result |= BigInt(b & 127) << shift;
      if ((b & 128) === 0)
        break;
      shift += 7n;
      if (shift > 63n)
        throw new MalformedError("uvarint overflow");
    }
    return Number(result);
  }
  lenBytes() {
    return this.take(this.uvarint());
  }
}
var init_read_cursor = __esm(() => {
  init_errors3();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/segment/block.js
function decodeBlock(buf, keep) {
  const c = new ReadCursor(buf);
  const n = c.u32le();
  if (n > MAX_BLOCK_EVENTS)
    throw new MalformedError("event_count too large");
  if (c.bytesLeft() < n * FIXED_PER_EVENT) {
    throw new MalformedError("block shorter than fixed columns");
  }
  if (n === 0) {
    if (c.bytesLeft() !== 0)
      throw new MalformedError("trailing bytes after empty block");
    return [];
  }
  const seqs = new Array(n);
  for (let i = 0;i < n; i++)
    seqs[i] = c.u64leAsNumber();
  const witnessedAts = new Array(n);
  for (let i = 0;i < n; i++)
    witnessedAts[i] = c.i64leAsNumber();
  const indexedAts = new Array(n);
  for (let i = 0;i < n; i++)
    indexedAts[i] = c.i64leAsNumber();
  const kinds = new Array(n);
  for (let i = 0;i < n; i++) {
    const k = c.u8();
    if (!isValidKind(k))
      throw new MalformedError(`invalid kind ${k}`);
    kinds[i] = k;
  }
  const collLen = new Array(n);
  for (let i = 0;i < n; i++)
    collLen[i] = c.u8();
  const didLen = new Array(n);
  for (let i = 0;i < n; i++)
    didLen[i] = c.u16le();
  const rkeyLen = new Array(n);
  for (let i = 0;i < n; i++)
    rkeyLen[i] = c.u8();
  const revLen = new Array(n);
  for (let i = 0;i < n; i++)
    revLen[i] = c.u8();
  const payLen = new Array(n);
  for (let i = 0;i < n; i++)
    payLen[i] = c.u32le();
  const collections = new Array(n);
  for (let i = 0;i < n; i++)
    collections[i] = td.decode(c.take(collLen[i]));
  const dids = new Array(n);
  for (let i = 0;i < n; i++)
    dids[i] = td.decode(c.take(didLen[i]));
  const kept = new Array(n);
  let keptCount = 0;
  for (let i = 0;i < n; i++) {
    kept[i] = keep ? keep(collections[i], dids[i], kinds[i], seqs[i]) : true;
    if (kept[i])
      keptCount++;
  }
  const rows = new Array(keptCount);
  let out = 0;
  const rkeys = new Array(n);
  for (let i = 0;i < n; i++) {
    const b = c.take(rkeyLen[i]);
    if (kept[i])
      rkeys[i] = td.decode(b);
  }
  const revs = new Array(n);
  for (let i = 0;i < n; i++) {
    const b = c.take(revLen[i]);
    if (kept[i])
      revs[i] = td.decode(b);
  }
  for (let i = 0;i < n; i++) {
    const pl = payLen[i];
    const b = pl > 0 ? c.take(pl) : null;
    if (!kept[i])
      continue;
    rows[out++] = {
      seq: seqs[i],
      witnessedAt: witnessedAts[i],
      indexedAt: indexedAts[i],
      kind: kinds[i],
      did: dids[i],
      collection: collections[i],
      rkey: rkeys[i],
      rev: revs[i],
      payload: b ? b.slice() : null
    };
  }
  if (c.bytesLeft() !== 0)
    throw new MalformedError("trailing bytes after block");
  return rows;
}
function decodeBlockFrame(frame, d, keep) {
  return decodeBlock(d.decompress(frame, MAX_DECODED_BLOCK_BYTES), keep);
}
var MAX_BLOCK_EVENTS, FIXED_PER_EVENT, td;
var init_block = __esm(() => {
  init_errors3();
  init_interface2();
  init_kind();
  init_read_cursor();
  MAX_BLOCK_EVENTS = 1 << 18;
  FIXED_PER_EVENT = 8 + 8 + 8 + 1 + 1 + 2 + 1 + 1 + 4;
  td = new TextDecoder;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/segment/header.js
function readSealedHeader(buf) {
  if (buf.length < RESERVED_HEADER_BYTES) {
    throw new MalformedError("segment shorter than fixed header");
  }
  const td = new TextDecoder;
  if (td.decode(buf.subarray(0, 4)) !== MAGIC) {
    throw new MalformedError("bad segment magic");
  }
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const checksum = view.getBigUint64(4, true);
  if (checksum === 0n) {
    throw new MalformedError("active (unsealed) segment: checksum field is zero");
  }
  const version = view.getUint16(12, true);
  if (version !== HEADER_VERSION) {
    throw new MalformedError(`unsupported segment version ${version}`);
  }
  return {
    version,
    blockCount: view.getUint32(14, true),
    eventCount: view.getUint32(18, true),
    footerOffset: Number(view.getBigUint64(58, true)),
    blockIndexOffset: Number(view.getBigUint64(90, true))
  };
}
var RESERVED_HEADER_BYTES = 256, MAGIC = "jss0", HEADER_VERSION = 1;
var init_header = __esm(() => {
  init_errors3();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/segment/segment-reader.js
async function* streamSegmentFrames(source) {
  const chunks = [];
  let pending = 0;
  let offset = 0;
  const iter = source[Symbol.asyncIterator]();
  const append = (chunk) => {
    chunks.push(chunk.slice());
    pending += chunk.length;
  };
  const ensure = async (n) => {
    while (pending < n) {
      const { value, done } = await iter.next();
      if (done)
        return false;
      if (value && value.length)
        append(value);
    }
    return true;
  };
  const takeBytes = (len) => {
    const out = new Uint8Array(len);
    let written = 0;
    while (written < len) {
      const head = chunks[0];
      const avail = head.length - offset;
      const take = Math.min(avail, len - written);
      out.set(head.subarray(offset, offset + take), written);
      written += take;
      offset += take;
      if (offset === head.length) {
        chunks.shift();
        offset = 0;
      }
    }
    pending -= len;
    return out;
  };
  if (!await ensure(RESERVED_HEADER_BYTES)) {
    throw new MalformedError("segment ended before header");
  }
  const headerBytes = takeBytes(RESERVED_HEADER_BYTES);
  const h = readSealedHeader(headerBytes);
  let consumed = RESERVED_HEADER_BYTES;
  let emitted = 0;
  while (consumed < h.footerOffset && emitted < h.blockCount) {
    if (!await ensure(LENGTH_PREFIX)) {
      throw new MalformedError("segment ended before frame length");
    }
    const prefix = takeBytes(LENGTH_PREFIX);
    const frameLen = Number(new DataView(prefix.buffer, prefix.byteOffset, 8).getBigUint64(0, true));
    if (frameLen < 0 || consumed + LENGTH_PREFIX + frameLen > h.footerOffset) {
      throw new MalformedError(`frame ${emitted} length ${frameLen} exceeds footer`);
    }
    if (!await ensure(frameLen)) {
      throw new MalformedError(`segment ended mid-frame ${emitted}`);
    }
    const frame = takeBytes(frameLen);
    consumed += LENGTH_PREFIX + frameLen;
    emitted++;
    yield frame;
  }
  if (emitted !== h.blockCount) {
    throw new MalformedError(`expected ${h.blockCount} frames, got ${emitted}`);
  }
}
var LENGTH_PREFIX = 8;
var init_segment_reader = __esm(() => {
  init_errors3();
  init_block();
  init_header();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/xrpc/errors.js
var DownloadError;
var init_errors4 = __esm(() => {
  DownloadError = class DownloadError extends Error {
    entry;
    status;
    constructor(message, opts) {
      super(message, opts?.cause !== undefined ? { cause: opts.cause } : undefined);
      this.name = "DownloadError";
      this.entry = opts?.entry;
      this.status = opts?.status;
    }
  };
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/xrpc/retry.js
function resolveRetry(policy) {
  return {
    maxAttempts: policy?.maxAttempts ?? Infinity,
    baseDelayMs: policy?.baseDelayMs ?? 250,
    maxDelayMs: policy?.maxDelayMs ?? 30000,
    onRetry: policy?.onRetry
  };
}
function isRetryableStatus(status) {
  return status !== undefined && RETRYABLE_HTTP_STATUS_CODES.has(status);
}
function isAbortError(err) {
  return err instanceof Error && err.name === "AbortError";
}
function statusOf(err) {
  const s = err?.status;
  return typeof s === "number" ? s : undefined;
}
function isRetryableError(err) {
  if (isAbortError(err))
    return false;
  if (err instanceof XrpcFetchError)
    return true;
  if (err instanceof XrpcResponseError)
    return err.shouldRetry();
  const status = statusOf(err);
  if (status !== undefined)
    return isRetryableStatus(status);
  return err instanceof Error;
}
function parseRetryAfter(headers) {
  const raw = headers?.get("retry-after");
  if (!raw)
    return;
  const secs = Number(raw);
  if (Number.isFinite(secs))
    return Math.max(0, secs * 1000);
  const when = Date.parse(raw);
  if (!Number.isNaN(when))
    return Math.max(0, when - Date.now());
  return;
}
function backoffDelay(attempt, policy, retryAfterMs) {
  if (retryAfterMs !== undefined)
    return Math.min(policy.maxDelayMs, retryAfterMs);
  const ceil = Math.min(policy.maxDelayMs, policy.baseDelayMs * 2 ** Math.max(0, attempt - 1));
  return Math.random() * ceil;
}
function abortableDelay(ms, signal) {
  if (signal?.aborted) {
    return Promise.reject(signal.reason ?? new Error("aborted"));
  }
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(signal?.reason ?? new Error("aborted"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
var init_retry = __esm(() => {
  init_dist10();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/xrpc/download.js
function statusOf2(err) {
  const s = err?.status;
  return typeof s === "number" ? s : undefined;
}
function agent2(host, fetchImpl) {
  return { service: host, fetch: fetchImpl };
}
async function withRetry(target, signal, retry, attemptFn) {
  const policy = resolveRetry(retry);
  let attempt = 0;
  for (;; ) {
    attempt++;
    try {
      return await attemptFn();
    } catch (err) {
      if (isAbortError(err))
        throw err;
      if (attempt >= policy.maxAttempts || !isRetryableError(err))
        throw err;
      const retryAfter = parseRetryAfter(err?.headers);
      const delayMs = backoffDelay(attempt, policy, retryAfter);
      policy.onRetry?.(err instanceof Error ? err : new Error(String(err)), {
        attempt,
        delayMs,
        target
      });
      await abortableDelay(delayMs, signal);
    }
  }
}
async function* streamSegment(host, name, fetchImpl = fetch, signal, retry) {
  const url = new URL(`/xrpc/${GET_SEGMENT_NSID}`, host);
  url.searchParams.set("name", name);
  const policy = resolveRetry(retry);
  const target = { kind: "segment", name };
  let bytesYielded = 0;
  let etag;
  let attempt = 0;
  async function notifyAndWait(err, attemptNum, headersForRetryAfter) {
    const retryAfter = parseRetryAfter(headersForRetryAfter);
    const delayMs = backoffDelay(attemptNum, policy, retryAfter);
    policy.onRetry?.(err instanceof Error ? err : new Error(String(err)), {
      attempt: attemptNum,
      delayMs,
      target
    });
    await abortableDelay(delayMs, signal);
  }
  for (;; ) {
    attempt++;
    const resuming = bytesYielded > 0;
    const headers = {};
    if (resuming) {
      headers["Range"] = `bytes=${bytesYielded}-`;
      if (etag)
        headers["If-Range"] = etag;
    }
    let res;
    try {
      res = await fetchImpl(url, {
        signal,
        headers: Object.keys(headers).length ? headers : undefined
      });
    } catch (err) {
      if (isAbortError(err))
        throw err;
      if (attempt >= policy.maxAttempts || !isRetryableError(err)) {
        throw new DownloadError(`jetstream: getSegment ${name} failed`, {
          cause: err,
          status: statusOf2(err)
        });
      }
      await notifyAndWait(err, attempt);
      continue;
    }
    if (resuming) {
      if (res.status !== 206) {
        await res.body?.cancel();
        throw new DownloadError(`jetstream: getSegment ${name} resume returned HTTP ${res.status} (not 206); cannot splice`, { status: res.status });
      }
      const contentRange = res.headers.get("content-range");
      const rangeStart = /^bytes (\d+)-/.exec(contentRange ?? "")?.[1];
      if (rangeStart === undefined || Number(rangeStart) !== bytesYielded) {
        await res.body?.cancel();
        throw new DownloadError(`jetstream: getSegment ${name} resume returned Content-Range ${JSON.stringify(contentRange)} (expected start ${bytesYielded}); cannot splice`, { status: res.status });
      }
    } else {
      if (!res.ok) {
        await res.body?.cancel();
        if (attempt >= policy.maxAttempts || !isRetryableStatus(res.status)) {
          throw new DownloadError(`jetstream: getSegment ${name} failed: HTTP ${res.status}`, { status: res.status });
        }
        await notifyAndWait(new DownloadError(`HTTP ${res.status}`, { status: res.status }), attempt, res.headers);
        continue;
      }
      etag = res.headers.get("etag") ?? undefined;
    }
    if (!res.body) {
      throw new DownloadError(`jetstream: getSegment ${name} has no body`);
    }
    const reader = res.body.getReader();
    try {
      for (;; ) {
        const { value, done } = await reader.read();
        if (done) {
          reader.releaseLock();
          return;
        }
        if (value && value.length) {
          bytesYielded += value.length;
          yield value;
        }
      }
    } catch (err) {
      reader.releaseLock();
      if (isAbortError(err))
        throw err;
      if (!etag || attempt >= policy.maxAttempts || !isRetryableError(err)) {
        throw new DownloadError(`jetstream: getSegment ${name} stream failed`, {
          cause: err
        });
      }
      await notifyAndWait(err, attempt);
      continue;
    }
  }
}
async function getBlock(host, segment, blockIndex, fetchImpl = fetch, signal, retry) {
  try {
    return await withRetry({ kind: "block", name: segment, blockIndex }, signal, retry, async () => {
      const res = await xrpc(agent2(host, fetchImpl), getBlockDef, {
        params: { segment, blockIndex },
        signal
      });
      return res.body;
    });
  } catch (err) {
    if (isAbortError(err))
      throw err;
    throw new DownloadError(`jetstream: getBlock ${segment}#${blockIndex} failed`, { cause: err, status: statusOf2(err) });
  }
}
var GET_SEGMENT_NSID = "network.bsky.jetstream.getSegment", getSegmentDef, getBlockDef;
var init_download = __esm(() => {
  init_dist10();
  init_errors4();
  init_retry();
  getSegmentDef = query(GET_SEGMENT_NSID, params({ name: string() }), payload("application/octet-stream"), ["SegmentNotFound"]);
  getBlockDef = query("network.bsky.jetstream.getBlock", params({ segment: string(), blockIndex: integer({ minimum: 0 }) }), payload("application/octet-stream"), ["SegmentNotFound", "BlockNotFound"]);
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/engine/block-source.js
async function* blockSource(opts) {
  const { host, entries, fetchImpl, signal } = opts;
  const retry = opts.retry;
  const outstandingHwm = opts.outstandingHwmBytes ?? DEFAULT_HWM;
  const tailHwm = opts.tailHwmBytes ?? DEFAULT_HWM;
  const maxBlocks = Math.max(1, opts.blockConcurrency ?? 4);
  const downloads = [];
  for (let e = 0;e < entries.length; e++) {
    const entry = entries[e];
    if (entry.mode === "segment") {
      downloads.push({ kind: "segment", entryIndex: e, entry });
    } else if (entry.mode === "blocks") {
      for (const br of entry.blocks ?? []) {
        for (let b = br.first;b <= br.last; b++) {
          downloads.push({ kind: "block", entryIndex: e, entry, blockIndex: b });
        }
      }
    } else {
      throw new MalformedError(`unknown plan entry mode ${JSON.stringify(entry.mode)} (segment ${entry.name})`);
    }
  }
  async function* framesOf(d) {
    if (d.kind === "segment") {
      yield* streamSegmentFrames(streamSegment(host, d.entry.name, fetchImpl, signal, retry));
    } else {
      yield await getBlock(host, d.entry.name, d.blockIndex, fetchImpl, signal, retry);
    }
  }

  class Prefetch {
    d;
    #buf = [];
    #bytes = 0;
    #done = false;
    #err = undefined;
    #wake = null;
    #pump;
    #limitBytes;
    constructor(d, limitBytes) {
      this.d = d;
      this.#limitBytes = limitBytes;
      this.#pump = this.#run();
    }
    #notify() {
      const w = this.#wake;
      this.#wake = null;
      if (w)
        w();
    }
    #wait() {
      return new Promise((resolve) => {
        this.#wake = resolve;
      });
    }
    async#run() {
      try {
        for await (const f of framesOf(this.d)) {
          this.#buf.push(f);
          this.#bytes += f.length;
          this.#notify();
          while (this.#bytes >= this.#limitBytes && !signal?.aborted) {
            await this.#wait();
          }
        }
      } catch (e) {
        this.#err = e;
      } finally {
        this.#done = true;
        this.#notify();
      }
    }
    async* drain() {
      for (;; ) {
        if (this.#buf.length > 0) {
          const f = this.#buf.shift();
          this.#bytes -= f.length;
          this.#notify();
          yield f;
          continue;
        }
        if (this.#done) {
          if (this.#err)
            throw this.#err;
          return;
        }
        await this.#wait();
      }
    }
    async settle() {
      try {
        for await (const _f of this.drain()) {}
      } catch {}
      await this.#pump;
    }
  }
  if (signal?.aborted)
    return;
  if (downloads.length === 0)
    return;
  const window = [];
  let next = 0;
  const countKind = (kind) => window.reduce((n, p) => p.d.kind === kind ? n + 1 : n, 0);
  const fill = () => {
    while (next < downloads.length) {
      const d = downloads[next];
      if (d.kind === "segment") {
        if (countKind("segment") >= 1)
          break;
      } else {
        if (countKind("block") >= maxBlocks)
          break;
      }
      const limit = window.length === 0 ? outstandingHwm : tailHwm;
      window.push(new Prefetch(d, limit));
      next++;
    }
  };
  const drainAll = async () => {
    while (window.length > 0) {
      const p = window.shift();
      await p.settle();
    }
  };
  fill();
  try {
    while (window.length > 0) {
      if (signal?.aborted)
        return;
      const head = window[0];
      fill();
      try {
        for await (const frame of head.drain()) {
          if (signal?.aborted)
            return;
          yield { entryIndex: head.d.entryIndex, entry: head.d.entry, frame };
        }
      } catch (err) {
        window.shift();
        throw err instanceof DownloadError && !err.entry ? new DownloadError(err.message, {
          entry: head.d.entry,
          status: err.status,
          cause: err
        }) : err;
      }
      window.shift();
      fill();
    }
  } finally {
    await drainAll();
  }
}
var DEFAULT_HWM;
var init_block_source = __esm(() => {
  init_errors3();
  init_segment_reader();
  init_download();
  init_errors4();
  DEFAULT_HWM = 32 * 1024 * 1024;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/engine/backfill-pipeline.js
async function* backfillBatches(opts) {
  for await (const chunk of blockSource({
    host: opts.host,
    entries: opts.entries,
    fetchImpl: opts.fetchImpl,
    signal: opts.signal,
    outstandingHwmBytes: opts.outstandingHwmBytes,
    tailHwmBytes: opts.tailHwmBytes,
    blockConcurrency: opts.blockConcurrency,
    retry: opts.retry
  })) {
    const rows = decodeBlockFrame(chunk.frame, opts.decompressor, opts.selector.keepRow);
    const events = [];
    let lastCursor = 0;
    for (const r of rows) {
      const ev = rawEventFromSegment(r, {
        sha256: opts.sha256,
        validateWire: opts.validateWire
      });
      events.push(ev);
      if (ev.seq > lastCursor)
        lastCursor = ev.seq;
    }
    if (events.length === 0)
      continue;
    yield { events, lastCursor };
  }
}
var init_backfill_pipeline = __esm(() => {
  init_decode_event();
  init_block();
  init_block_source();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/engine/collections.js
function isOptsFilter(f) {
  return typeof f !== "string" && "collection" in f && !("main" in f) && !("$type" in f);
}
function parseCollectionFilters(filters) {
  const nsids = [];
  const schemasByNsid = new Map;
  for (const f of filters) {
    if (typeof f === "string") {
      nsids.push(f);
      continue;
    }
    if (isOptsFilter(f)) {
      const schema = getMain(f.collection);
      nsids.push(schema.$type);
      if (f.validateRecord !== false)
        schemasByNsid.set(schema.$type, schema);
      continue;
    }
    const schema = getMain(f);
    nsids.push(schema.$type);
    schemasByNsid.set(schema.$type, schema);
  }
  return { nsids, schemasByNsid };
}
function collectionMatches(collection, filters) {
  if (filters.length === 0)
    return true;
  for (const f of filters) {
    if (f.endsWith(".*")) {
      if (collection.startsWith(f.slice(0, -1)))
        return true;
    } else if (f === collection) {
      return true;
    }
  }
  return false;
}
var init_collections = __esm(() => {
  init_dist10();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/filter-limits.js
function assertWireFilters(f) {
  if ((f.kinds?.length ?? 0) > MAX_FILTER_KINDS) {
    throw new RangeError(`kinds filter exceeds the server limit of ${MAX_FILTER_KINDS}`);
  }
  if ((f.dids?.length ?? 0) > MAX_FILTER_DIDS) {
    throw new RangeError(`dids filter exceeds the server limit of ${MAX_FILTER_DIDS}`);
  }
  if ((f.collections?.length ?? 0) > MAX_FILTER_COLLECTIONS) {
    throw new RangeError(`collections filter exceeds the server limit of ${MAX_FILTER_COLLECTIONS}`);
  }
  if (f.collections?.length && f.kinds?.length && !f.kinds.includes("commit")) {
    throw new Error("collections filter can never apply: kinds excludes 'commit' " + "(add commit to kinds, or drop the collections filter \u2014 it does not " + "constrain identity/account/sync events)");
  }
}
var MAX_FILTER_KINDS = 4, MAX_FILTER_DIDS = 1e4, MAX_FILTER_COLLECTIONS = 100;

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/xrpc/plan.js
async function planSnapshot(req, fetchImpl = fetch, signal) {
  assertWireFilters(req);
  const body = {};
  if (req.kinds?.length)
    body.kinds = req.kinds;
  if (req.dids?.length)
    body.dids = req.dids;
  if (req.collections?.length)
    body.collections = req.collections;
  if (req.afterSeq !== undefined)
    body.afterSeq = req.afterSeq;
  if (req.beforeSeq !== undefined)
    body.beforeSeq = req.beforeSeq;
  const res = await xrpc({ service: req.host, fetch: fetchImpl }, planSnapshotDef, { body, signal });
  return res.body;
}
var blockRange, segment, stats2, params3, input, output, planSnapshotDef;
var init_plan = __esm(() => {
  init_dist10();
  blockRange = object2({
    first: integer({ minimum: 0 }),
    last: integer({ minimum: 0 })
  });
  segment = object2({
    name: string(),
    index: integer({ minimum: 0 }),
    checksum: string({ minLength: 16, maxLength: 16 }),
    minSeq: integer({ minimum: 0 }),
    maxSeq: integer({ minimum: 0 }),
    mode: string(),
    blocks: optional(array(blockRange))
  });
  stats2 = object2({
    segmentsExamined: integer({ minimum: 0 }),
    segmentsMatched: integer({ minimum: 0 }),
    blocksMatched: integer({ minimum: 0 }),
    entries: integer({ minimum: 0 })
  });
  params3 = params();
  input = jsonPayload({
    kinds: optional(array(string())),
    dids: optional(array(string({ format: "did" }))),
    collections: optional(array(string())),
    afterSeq: optional(integer({ minimum: 0 })),
    beforeSeq: optional(integer({ minimum: 0 }))
  });
  output = jsonPayload({
    plannedThroughSeq: integer({ minimum: 0 }),
    sealedTipSeq: integer({ minimum: 0 }),
    segments: array(segment),
    stats: stats2
  });
  planSnapshotDef = procedure("network.bsky.jetstream.planSnapshot", params3, input, output);
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/engine/planner.js
async function* planPages(opts) {
  let cursor = opts.afterSeq ?? 0;
  let sealedTip = 0;
  let pinned = false;
  for (;; ) {
    const page = await planSnapshot({
      host: opts.host,
      kinds: opts.kinds,
      dids: opts.dids,
      collections: opts.collections,
      afterSeq: cursor,
      beforeSeq: pinned ? sealedTip : opts.beforeSeq
    }, opts.fetchImpl, opts.signal);
    if (!pinned) {
      sealedTip = opts.beforeSeq !== undefined ? Math.min(page.sealedTipSeq, opts.beforeSeq) : page.sealedTipSeq;
      pinned = true;
    }
    yield page;
    const prev = cursor;
    cursor = page.plannedThroughSeq;
    if (cursor >= sealedTip)
      return;
    if (cursor <= prev) {
      throw new Error(`jetstream: planSnapshot made no progress: afterSeq=${prev} plannedThroughSeq=${cursor} sealedTipSeq=${sealedTip}`);
    }
  }
}
var init_planner = __esm(() => {
  init_plan();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/engine/selector.js
function makeSelector(opts) {
  const didSet = opts.dids?.length ? new Set(opts.dids) : null;
  const window = opts.window;
  const keepRow = (collection, did, kind, seq) => {
    if (window) {
      if (seq <= window.afterSeq)
        return false;
      if (window.beforeSeq !== undefined && seq > window.beforeSeq)
        return false;
    }
    if (didSet && !didSet.has(did))
      return false;
    if (isCommitKind(kind) && collection !== "") {
      if (!collectionMatches(collection, opts.collections))
        return false;
    }
    return true;
  };
  return {
    keepRow,
    keep(ev) {
      return keepRow(ev.collection, ev.did, ev.kind, ev.seq);
    }
  };
}
var init_selector = __esm(() => {
  init_kind();
  init_collections();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/live/decode.js
function decodeLiveFrame(data, validateWire) {
  let parsed;
  try {
    parsed = JSON.parse(typeof data === "string" ? data : td2.decode(data));
  } catch (err) {
    throw new MalformedError("decode live frame", { cause: err });
  }
  if (parsed === null) {
    throw new MalformedError("live frame is null");
  }
  const peek = parsed;
  if (peek.$type === "error") {
    const code = String(peek.error ?? "unknown");
    const message = peek.message == null ? "" : String(peek.message);
    throw new XrpcSubscriptionError2(code, message);
  }
  if (peek.$type !== "message")
    return SKIP_FRAME;
  const payloadType = peek.payload?.$type;
  if (payloadType === INFO) {
    const name = peek.payload?.name;
    const message = peek.payload?.message;
    return {
      info: {
        name: name == null ? "unknown" : String(name),
        message: message == null ? undefined : String(message)
      }
    };
  }
  if (payloadType !== COMMIT && payloadType !== IDENTITY && payloadType !== ACCOUNT && payloadType !== SYNC) {
    return SKIP_FRAME;
  }
  if (validateWire) {
    const result = wirePayload.safeValidate(peek.payload);
    if (!result.success) {
      throw new MalformedError("wire validation failed", {
        cause: result.reason
      });
    }
  }
  const p = parsed.payload;
  const seq = p.seq;
  if (!Number.isSafeInteger(seq) || seq <= 0) {
    throw new MalformedError(`live seq is not a positive safe integer (got ${String(seq)})`);
  }
  const did = p.did;
  const time = p.time;
  const base = { did, seq, time };
  switch (p.$type) {
    case COMMIT:
      return { ...base, kind: "commit", commit: liveCommit(p) };
    case IDENTITY: {
      const identity = {
        did: p.identity.did || did,
        handle: p.identity.handle,
        time: p.identity.time
      };
      return { ...base, kind: "identity", identity };
    }
    case ACCOUNT: {
      if (typeof p.account.active !== "boolean") {
        throw new MalformedError(`live account event missing required field active (did=${did})`);
      }
      const account = {
        did: p.account.did || did,
        active: p.account.active,
        status: p.account.status,
        time: p.account.time
      };
      return { ...base, kind: "account", account };
    }
    case SYNC: {
      const sync = {
        did: p.sync.did || did,
        rev: p.sync.rev,
        time: p.sync.time
      };
      return { ...base, kind: "sync", sync };
    }
  }
}
function liveCommit(p) {
  const op = p.operation;
  if (op !== "create" && op !== "update" && op !== "delete") {
    throw new MalformedError(`unknown live commit operation ${JSON.stringify(op)}`);
  }
  if (op === "delete") {
    return {
      operation: "delete",
      collection: p.collection,
      rkey: p.rkey,
      rev: p.rev
    };
  }
  if (p.record === undefined) {
    throw new MalformedError(`live ${op} commit missing record (collection=${p.collection} rkey=${p.rkey})`);
  }
  if (p.cid === undefined) {
    throw new MalformedError(`live ${op} commit missing cid (collection=${p.collection} rkey=${p.rkey})`);
  }
  const commit = {
    operation: op,
    collection: p.collection,
    rkey: p.rkey,
    rev: p.rev,
    cid: p.cid,
    record: p.record
  };
  return commit;
}
var SKIP_FRAME, NSID = "network.bsky.jetstream.subscribeEvents", COMMIT, IDENTITY, ACCOUNT, SYNC, INFO, wireEnvelopeFields, wireCommitPayload, wireIdentityPayload, wireAccountPayload, wireSyncPayload, wirePayload, td2;
var init_decode2 = __esm(() => {
  init_dist10();
  init_errors3();
  SKIP_FRAME = Symbol("jetstream.skipFrame");
  COMMIT = `${NSID}#commit`;
  IDENTITY = `${NSID}#identity`;
  ACCOUNT = `${NSID}#account`;
  SYNC = `${NSID}#sync`;
  INFO = `${NSID}#info`;
  wireEnvelopeFields = {
    seq: integer(),
    did: string({ format: "did" }),
    time: string({ format: "datetime" })
  };
  wireCommitPayload = object2({
    ...wireEnvelopeFields,
    $type: literal(COMMIT),
    rev: string({ format: "tid" }),
    operation: union([
      literal("create"),
      literal("update"),
      literal("delete")
    ]),
    collection: string({ format: "nsid" }),
    rkey: string({ format: "record-key" }),
    cid: optional(string({ format: "cid" })),
    record: optional(unknown())
  });
  wireIdentityPayload = object2({
    ...wireEnvelopeFields,
    $type: literal(IDENTITY),
    identity: object2({
      seq: optional(integer()),
      did: string({ format: "did" }),
      handle: optional(string({ format: "handle" })),
      time: optional(string({ format: "datetime" }))
    })
  });
  wireAccountPayload = object2({
    ...wireEnvelopeFields,
    $type: literal(ACCOUNT),
    account: object2({
      seq: optional(integer()),
      did: string({ format: "did" }),
      active: boolean(),
      status: optional(string()),
      time: optional(string({ format: "datetime" }))
    })
  });
  wireSyncPayload = object2({
    ...wireEnvelopeFields,
    $type: literal(SYNC),
    sync: object2({
      seq: optional(integer()),
      did: string({ format: "did" }),
      rev: string({ format: "tid" }),
      time: optional(string({ format: "datetime" })),
      blocks: optional(unknown())
    })
  });
  wirePayload = union([
    wireCommitPayload,
    wireIdentityPayload,
    wireAccountPayload,
    wireSyncPayload
  ]);
  td2 = new TextDecoder;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/live/decode-v1.js
function decodeLiveFrameV1(data, validateWire) {
  const text = typeof data === "string" ? data : td3.decode(data);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new MalformedError("decode v1 live frame", { cause: err });
  }
  const peek = parsed;
  if (peek.error) {
    throw new MalformedError(`v1 live error frame: ${peek.error}: ${peek.message ?? ""}`);
  }
  if (peek.kind !== "commit" && peek.kind !== "identity" && peek.kind !== "account") {
    return SKIP_FRAME;
  }
  if (validateWire) {
    const result = wireV1Frame.safeValidate(parsed);
    if (!result.success) {
      throw new MalformedError("wire validation failed", {
        cause: result.reason
      });
    }
  }
  const f = parsed;
  const seq = f.time_us;
  if (!Number.isSafeInteger(seq)) {
    throw new MalformedError(`v1 time_us is not a safe integer (got ${String(seq)})`);
  }
  const did = f.did;
  const base = { did, seq, timeUs: seq };
  switch (f.kind) {
    case "commit": {
      const c = f.commit;
      if (!c)
        throw new MalformedError(`v1 commit frame missing payload (seq=${seq})`);
      const op = c.operation;
      if (op !== "create" && op !== "update" && op !== "delete")
        throw new MalformedError(`v1 commit unknown operation (seq=${seq})`);
      if (op === "delete") {
        return {
          ...base,
          kind: "commit",
          commit: {
            operation: "delete",
            collection: c.collection,
            rkey: c.rkey,
            rev: c.rev
          }
        };
      }
      if (c.record === undefined || !c.cid) {
        throw new MalformedError(`v1 ${op} commit missing record/cid (collection=${c.collection} rkey=${c.rkey})`);
      }
      return {
        ...base,
        kind: "commit",
        commit: {
          operation: op,
          collection: c.collection,
          rkey: c.rkey,
          rev: c.rev,
          cid: c.cid,
          record: c.record
        }
      };
    }
    case "identity": {
      if (!f.identity)
        throw new MalformedError(`v1 identity frame missing payload (seq=${seq})`);
      const identity = {
        did: f.identity.did || did,
        handle: f.identity.handle,
        time: f.identity.time
      };
      return { ...base, kind: "identity", identity };
    }
    case "account": {
      if (!f.account)
        throw new MalformedError(`v1 account frame missing payload (seq=${seq})`);
      if (typeof f.account.active !== "boolean") {
        throw new MalformedError(`v1 account event missing required field active (did=${did})`);
      }
      const account = {
        did: f.account.did || did,
        active: f.account.active,
        status: f.account.status,
        time: f.account.time
      };
      return { ...base, kind: "account", account };
    }
  }
}
var wireV1Envelope, wireV1CommitFrame, wireV1IdentityFrame, wireV1AccountFrame, wireV1Frame, td3;
var init_decode_v1 = __esm(() => {
  init_dist10();
  init_errors3();
  init_decode2();
  wireV1Envelope = {
    did: string({ format: "did" }),
    time_us: integer()
  };
  wireV1CommitFrame = object2({
    ...wireV1Envelope,
    kind: literal("commit"),
    commit: union([
      object2({
        operation: union([literal("create"), literal("update")]),
        collection: string({ format: "nsid" }),
        rkey: string({ format: "record-key" }),
        rev: string({ format: "tid" }),
        cid: string({ format: "cid" }),
        record: unknown()
      }),
      object2({
        operation: literal("delete"),
        collection: string({ format: "nsid" }),
        rkey: string({ format: "record-key" }),
        rev: string({ format: "tid" })
      })
    ])
  });
  wireV1IdentityFrame = object2({
    ...wireV1Envelope,
    kind: literal("identity"),
    identity: object2({
      did: string({ format: "did" }),
      handle: optional(string({ format: "handle" })),
      time: optional(string({ format: "datetime" }))
    })
  });
  wireV1AccountFrame = object2({
    ...wireV1Envelope,
    kind: literal("account"),
    account: object2({
      did: string({ format: "did" }),
      active: boolean(),
      status: optional(string()),
      time: optional(string({ format: "datetime" }))
    })
  });
  wireV1Frame = union([
    wireV1CommitFrame,
    wireV1IdentityFrame,
    wireV1AccountFrame
  ]);
  td3 = new TextDecoder;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/live/transport.js
function handshakeRejectionStatus(error) {
  if (!(error instanceof SocketError))
    return;
  const cause = error.cause;
  if (!(cause instanceof Error))
    return;
  const match = HANDSHAKE_REJECTION_RE.exec(cause.message);
  return match ? Number(match[1]) : undefined;
}
function jetstreamShouldReconnect(error) {
  const status = handshakeRejectionStatus(error);
  if (status !== undefined) {
    if (status >= 400 && status < 500)
      return false;
    if (status >= 500)
      return true;
  }
  return error instanceof CloseError && error.code === CloseCode.Normal || defaultShouldReconnect(error);
}
function resolveWebsocketOptions(options = {}) {
  const { idleTimeoutMs = 60000, shouldReconnect = jetstreamShouldReconnect, ...rest } = options;
  if (Number.isNaN(idleTimeoutMs)) {
    throw new RangeError("idleTimeoutMs must be > 0; use false to disable idle detection");
  }
  if (idleTimeoutMs !== false && idleTimeoutMs <= 0) {
    throw new RangeError("idleTimeoutMs must be > 0; use false to disable idle detection");
  }
  return {
    ...rest,
    shouldReconnect,
    idleTimeoutMs: idleTimeoutMs === false ? undefined : idleTimeoutMs,
    dataMode: "text"
  };
}
function mergeHeaders2(base, extra) {
  if (!extra)
    return base;
  if (!base)
    return extra;
  const merged = new Headers(base);
  for (const [name, value] of new Headers(extra))
    merged.set(name, value);
  return merged;
}
function websocketTransport(options) {
  const resolved = resolveWebsocketOptions(options);
  return {
    stream(getUrl, signal, opts) {
      return websocket(getUrl, {
        ...resolved,
        signal,
        headers: mergeHeaders2(resolved.headers, opts?.headers)
      });
    }
  };
}
var HANDSHAKE_REJECTION_RE;
var init_transport = __esm(() => {
  init_dist9();
  HANDSHAKE_REJECTION_RE = /Unexpected server response: (\d{3})/;
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/live/source.js
function wsScheme(host) {
  const u = new URL(host);
  if (u.protocol === "http:")
    u.protocol = "ws:";
  else if (u.protocol === "https:")
    u.protocol = "wss:";
  return u.origin;
}
async function* liveEvents(opts) {
  const version = opts.version ?? 2;
  if (version === 1 && opts.kinds?.length) {
    throw new Error("jetstream v1 does not support the kinds filter (v1 /subscribe has no equivalent parameter)");
  }
  if (version === 2)
    assertWireFilters(opts);
  const decode = version === 1 ? decodeLiveFrameV1 : decodeLiveFrame;
  const origin = wsScheme(opts.host);
  const transport = opts.transport ?? websocketTransport();
  const signal = opts.signal ?? new AbortController().signal;
  const isTimestampDomainFloor = version === 2 && opts.dedupFloor !== undefined && opts.dedupFloor >= V2_CURSOR_SEQ_MAX_THRESHOLD;
  let lastSeq = isTimestampDomainFloor ? undefined : opts.dedupFloor;
  const getUrl = () => {
    const u = new URL(version === 1 ? "/subscribe" : `/xrpc/${V2_NSID}`, origin);
    const wire = lastSeq ?? opts.cursor;
    if (wire !== undefined)
      u.searchParams.set("cursor", String(wire));
    if (version === 1) {
      for (const c of opts.collections ?? [])
        u.searchParams.append("wantedCollections", c);
      for (const d of opts.dids ?? [])
        u.searchParams.append("wantedDids", d);
    } else {
      for (const c of opts.collections ?? [])
        u.searchParams.append("collections", c);
      for (const d of opts.dids ?? [])
        u.searchParams.append("dids", d);
      for (const k of opts.kinds ?? [])
        u.searchParams.append("kinds", k);
    }
    return u.toString();
  };
  const transportOpts = opts.headers ? { headers: opts.headers } : undefined;
  for await (const chunk of transport.stream(getUrl, signal, transportOpts)) {
    let ev;
    try {
      ev = decode(chunk, opts.validateWire);
    } catch (err) {
      if (opts.validateWire)
        throw err;
      opts.onError?.(err instanceof Error ? err : new Error(String(err)));
      continue;
    }
    if (ev === SKIP_FRAME)
      continue;
    if ("info" in ev) {
      opts.onInfo?.(ev.info);
      continue;
    }
    if (lastSeq !== undefined && ev.seq <= lastSeq)
      continue;
    lastSeq = ev.seq;
    yield ev;
  }
}
var V2_NSID = "network.bsky.jetstream.subscribeEvents", V2_CURSOR_SEQ_MAX_THRESHOLD = 1000000000000000;
var init_source = __esm(() => {
  init_decode_v1();
  init_decode2();
  init_transport();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/live/cutover.js
function isCursorTooOld(err) {
  if (!(err instanceof Error))
    return false;
  if (err.message.includes(CURSOR_TOO_OLD))
    return true;
  return handshakeRejectionStatus(err) === 400;
}
async function* cutoverReplay(ctx) {
  if (ctx.signal?.aborted)
    return;
  const maxReplans = ctx.maxReplans ?? 50;
  let resume = ctx.afterSeq ?? 0;
  let replans = 0;
  const window = { afterSeq: resume, beforeSeq: ctx.beforeSeq };
  const selector = makeSelector({
    dids: ctx.dids,
    collections: ctx.nsids,
    window
  });
  const kindsFilter = ctx.kinds && ctx.kinds.length > 0 ? new Set(ctx.kinds) : undefined;
  for (;; ) {
    let sealedTip;
    let snapshotResume = resume;
    let lastEmitted = resume;
    for (;; ) {
      window.afterSeq = snapshotResume;
      try {
        for await (const page of planPages({
          host: ctx.host,
          kinds: ctx.kinds,
          dids: ctx.dids,
          collections: ctx.nsids,
          afterSeq: snapshotResume,
          beforeSeq: ctx.beforeSeq,
          fetchImpl: ctx.fetchImpl,
          signal: ctx.signal
        })) {
          sealedTip = page.sealedTipSeq;
          for await (const batch of backfillBatches({
            host: ctx.host,
            entries: page.segments,
            selector,
            outstandingHwmBytes: ctx.outstandingHwmBytes,
            tailHwmBytes: ctx.tailHwmBytes,
            blockConcurrency: ctx.blockConcurrency,
            fetchImpl: ctx.fetchImpl,
            decompressor: ctx.decompressor,
            sha256: ctx.sha256,
            signal: ctx.signal,
            retry: ctx.retry,
            validateWire: ctx.validateWire
          })) {
            if (batch.lastCursor > lastEmitted)
              lastEmitted = batch.lastCursor;
            yield kindsFilter ? {
              events: batch.events.filter((e) => kindsFilter.has(e.kind)),
              lastCursor: batch.lastCursor
            } : batch;
          }
        }
        break;
      } catch (err) {
        if (ctx.signal?.aborted)
          return;
        if (!(err instanceof DownloadError))
          throw err;
        ctx.onError?.(err);
        const prev = snapshotResume;
        snapshotResume = Math.max(lastEmitted, snapshotResume);
        replans++;
        if (replans > maxReplans) {
          throw new Error(`jetstream: replay re-plan made no progress (resume=${snapshotResume} prev=${prev} cycles=${replans})`, { cause: err });
        }
      }
    }
    const cutover = Math.max(sealedTip ?? 0, resume);
    const dedupFloor = cutover === 0 ? undefined : cutover;
    let lastDelivered;
    try {
      for await (const ev of liveEvents({
        host: ctx.host,
        collections: ctx.nsids,
        dids: ctx.dids,
        kinds: ctx.kinds,
        cursor: cutover,
        dedupFloor,
        transport: ctx.transport,
        headers: ctx.headers,
        signal: ctx.signal,
        onError: ctx.onError,
        onInfo: ctx.onInfo,
        validateWire: ctx.validateWire
      })) {
        lastDelivered = ev.seq;
        yield { events: [ev], lastCursor: ev.seq };
      }
      return;
    } catch (err) {
      if (!isCursorTooOld(err))
        throw err;
      const prevResume = resume;
      resume = Math.max(lastDelivered ?? cutover, cutover);
      replans++;
      if (replans > maxReplans || resume <= prevResume) {
        throw new Error(`jetstream: replay re-plan made no progress (resume=${resume} prev=${prevResume} cycles=${replans})`, { cause: err });
      }
    }
  }
}
var CURSOR_TOO_OLD = "cursor too old";
var init_cutover = __esm(() => {
  init_backfill_pipeline();
  init_planner();
  init_selector();
  init_errors4();
  init_source();
  init_transport();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/live/pipeline.js
async function* rawBatchStream(host, opts, version, validateWire) {
  const { nsids } = parseCollectionFilters(opts.collections ?? []);
  const start = await opts.cursor?.load();
  const common = {
    host,
    collections: nsids,
    dids: opts.dids,
    kinds: opts.kinds,
    cursor: start,
    dedupFloor: start,
    transport: opts.liveTransport,
    headers: opts.headers,
    signal: opts.signal,
    onError: opts.onError,
    onInfo: opts.onInfo,
    validateWire
  };
  const events = version === 1 ? liveEvents({ ...common, version: 1 }) : liveEvents({ ...common, version: 2 });
  for await (const ev of events) {
    yield { events: [ev], lastCursor: ev.seq };
  }
}
var init_pipeline = __esm(() => {
  init_collections();
  init_source();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/execute/commit-tracker.js
class CommitTracker {
  store;
  tracked = [];
  doneSet = new Set;
  mark;
  savePromise;
  constructor(store) {
    this.store = store;
  }
  track(seq) {
    this.tracked.push(seq);
  }
  done(seq) {
    this.doneSet.add(seq);
    let cursor = 0;
    while (cursor < this.tracked.length && this.doneSet.has(this.tracked[cursor])) {
      this.mark = this.tracked[cursor];
      this.doneSet.delete(this.tracked[cursor]);
      cursor++;
    }
    if (cursor > 0) {
      this.tracked.splice(0, cursor);
    }
    this.scheduleSave();
  }
  watermark() {
    return this.mark ?? 0;
  }
  async flush() {
    if (!this.store)
      return;
    this.scheduleSave();
    await this.savePromise;
  }
  scheduleSave() {
    if (!this.store || this.mark === undefined)
      return;
    if (!this.savePromise) {
      this.savePromise = this.runSaveLoop();
    }
  }
  async runSaveLoop() {
    try {
      let saved;
      do {
        saved = this.mark;
        await this.store.save(saved);
      } while (saved !== this.mark);
    } finally {
      this.savePromise = undefined;
    }
  }
}

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/run-tracker.js
function trackedStream(src, store) {
  const tracker = new CommitTracker(store);
  async function* gen() {
    for await (const batch of src) {
      for (const e of batch.events)
        tracker.track(e.seq);
      yield batch;
    }
  }
  const ack = (evt) => {
    tracker.done(evt.seq);
  };
  return { stream: gen(), ack, flush: () => tracker.flush() };
}
var init_run_tracker = () => {};

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/runner.js
class JetstreamRunner {
  #jetstream;
  #consumer;
  constructor(jetstream, consumer) {
    this.#jetstream = jetstream;
    this.#consumer = consumer;
  }
  async live(opts = {}) {
    const src = this.#jetstream.liveRawBatches({
      ...opts,
      collections: this.#consumer.collections,
      dids: this.#consumer.dids,
      kinds: this.#consumer.kinds
    });
    await this.#drive(src, opts);
  }
  async snapshot(opts = {}) {
    const src = this.#jetstream.snapshotRawBatches({
      ...opts,
      collections: this.#consumer.collections,
      dids: this.#consumer.dids,
      kinds: this.#consumer.kinds
    });
    await this.#drive(src, opts);
  }
  async replay(opts = {}) {
    const src = this.#jetstream.replayRawBatches({
      ...opts,
      collections: this.#consumer.collections,
      dids: this.#consumer.dids,
      kinds: this.#consumer.kinds
    });
    await this.#drive(src, opts);
  }
  async#drive(src, opts) {
    const ts = trackedStream(src, opts.cursor);
    try {
      await this.#consumer.run(ts.stream, { ack: ts.ack, signal: opts.signal });
    } finally {
      await ts.flush();
    }
  }
}
var init_runner = __esm(() => {
  init_run_tracker();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/raw-record.js
function isTypedLexMapShallow(v) {
  if (typeof v !== "object" || v === null)
    return false;
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null)
    return false;
  const t = v.$type;
  return typeof t === "string" && t.length > 0;
}
function parseRawRecord(record, opts) {
  let lex;
  try {
    lex = record instanceof Uint8Array ? decode6(record) : jsonToLex(record, { strict: opts?.strict === true });
  } catch (err) {
    throw new MalformedError("parse raw record", { cause: err });
  }
  if (!isTypedLexMapShallow(lex)) {
    const got = lex === null ? "null" : Array.isArray(lex) ? "array" : typeof lex;
    throw new MalformedError(`record is not a $type'd object (got ${got})`);
  }
  return lex;
}
var init_raw_record = __esm(() => {
  init_dist10();
  init_dist8();
  init_errors3();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/decode-typed.js
function typedEventFromRaw(raw, schemasByNsid, opts) {
  if (raw.kind !== "commit")
    return raw;
  if (raw.commit.operation === "delete") {
    return { ...raw, commit: raw.commit };
  }
  const rawCommit = raw.commit;
  const { collection, rkey, rev, operation } = rawCommit;
  let record;
  let validationError;
  try {
    record = parseRawRecord(rawCommit.record, opts);
  } catch (err) {
    validationError = err instanceof Error ? err : new Error(String(err));
  }
  const schema = schemasByNsid.get(collection);
  if (schema && validationError === undefined) {
    const result = schema.safeValidate(record);
    if (result.success) {
      record = result.value;
    } else {
      validationError = new Error(`record validation failed for ${collection}`, { cause: result.reason });
    }
  }
  const commit = {
    operation,
    collection,
    rkey,
    rev,
    record,
    ...validationError ? { validationError } : {}
  };
  Object.defineProperty(commit, "cid", {
    enumerable: true,
    configurable: true,
    get() {
      return rawCommit.cid;
    }
  });
  return { ...raw, commit };
}
var init_decode_typed = __esm(() => {
  init_raw_record();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/shape.js
async function* shape(src, flags, schemasByNsid, onError) {
  const raw = flags.raw === true;
  for await (const batch of src) {
    if (raw) {
      for (const e of batch.events)
        yield e;
    } else {
      for (const e of batch.events) {
        const t = typedEventFromRaw(e, schemasByNsid, {
          strict: flags.validateWire === true
        });
        if (skipInvalid(t, schemasByNsid, onError))
          continue;
        yield t;
      }
    }
  }
}
function skipInvalid(t, schemasByNsid, onError) {
  if (t.kind !== "commit" || t.commit.operation === "delete")
    return false;
  if (t.commit.validationError === undefined)
    return false;
  if (t.commit.record && !schemasByNsid.has(t.commit.collection))
    return false;
  onError?.(new RecordValidationError({
    did: t.did,
    collection: t.commit.collection,
    rkey: t.commit.rkey,
    seq: t.seq,
    cause: t.commit.validationError
  }));
  return true;
}
var RecordValidationError;
var init_shape = __esm(() => {
  init_decode_typed();
  RecordValidationError = class RecordValidationError extends Error {
    did;
    collection;
    rkey;
    seq;
    constructor(opts) {
      super(`record validation failed for ${opts.collection} (at://${opts.did}/${opts.collection}/${opts.rkey} seq=${opts.seq})`, { cause: opts.cause });
      this.name = "RecordValidationError";
      this.did = opts.did;
      this.collection = opts.collection;
      this.rkey = opts.rkey;
      this.seq = opts.seq;
    }
  };
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/jetstream.js
class Jetstream {
  service;
  opts;
  constructor(service) {
    const opts = typeof service === "string" ? { service } : service;
    if (opts.apiKey !== undefined)
      assertValidApiKey(opts.apiKey);
    this.service = opts.service;
    this.opts = opts;
  }
  #resolveFetch() {
    const base = this.opts.fetchImpl ?? fetch;
    return this.opts.apiKey ? withBearer(base, this.opts.apiKey) : base;
  }
  #authHeaders() {
    return this.opts.apiKey ? { authorization: bearerAuth(this.opts.apiKey) } : undefined;
  }
  #snapshotHwm() {
    const budget = this.opts.snapshotBufferBytes ?? 64 * 1024 * 1024;
    if (!(budget > 0)) {
      throw new RangeError("snapshotBufferBytes must be > 0");
    }
    const half = Math.ceil(budget / 2);
    return { outstandingHwmBytes: half, tailHwmBytes: half };
  }
  live(opts = {}) {
    const { schemasByNsid } = parseCollectionFilters(opts.collections ?? []);
    return shape(this.liveRawBatches(opts), { ...opts, validateWire: this.opts.validateWire }, schemasByNsid, opts.onError);
  }
  snapshot(opts = {}) {
    const { schemasByNsid } = parseCollectionFilters(opts.collections ?? []);
    return shape(this.snapshotRawBatches(opts), { ...opts, validateWire: this.opts.validateWire }, schemasByNsid, opts.onError);
  }
  replay(opts = {}) {
    const { schemasByNsid } = parseCollectionFilters(opts.collections ?? []);
    return shape(this.replayRawBatches(opts), { ...opts, validateWire: this.opts.validateWire }, schemasByNsid, opts.onError);
  }
  runner(consumer) {
    return new JetstreamRunner(this, consumer);
  }
  async* replayRawBatches(opts) {
    const { nsids } = parseCollectionFilters(opts.collections ?? []);
    const afterSeq = opts.afterSeq ?? await opts.cursor?.load();
    yield* cutoverReplay({
      host: this.service,
      nsids,
      dids: opts.dids,
      kinds: opts.kinds,
      afterSeq,
      beforeSeq: opts.beforeSeq,
      ...this.#snapshotHwm(),
      blockConcurrency: this.opts.blockConcurrency,
      fetchImpl: this.#resolveFetch(),
      decompressor: this.opts.decompressor ?? defaultRuntime.zstdDecompressor(),
      sha256: this.opts.sha256 ?? defaultRuntime.sha256(),
      transport: opts.liveTransport,
      headers: this.#authHeaders(),
      signal: opts.signal,
      onError: opts.onError,
      onInfo: opts.onInfo,
      maxReplans: opts.maxReplans,
      retry: this.opts.retry,
      validateWire: this.opts.validateWire
    });
  }
  liveRawBatches(opts) {
    return rawBatchStream(this.service, { ...opts, headers: this.#authHeaders() }, 2, this.opts.validateWire);
  }
  async* snapshotRawBatches(opts) {
    const host = this.service;
    const signal = opts.signal;
    if (signal?.aborted)
      return;
    const fetchImpl = this.#resolveFetch();
    const decompressor = this.opts.decompressor ?? defaultRuntime.zstdDecompressor();
    const sha256 = this.opts.sha256 ?? defaultRuntime.sha256();
    const { nsids } = parseCollectionFilters(opts.collections ?? []);
    const maxReplans = opts.maxReplans ?? 50;
    const kindsFilter = opts.kinds && opts.kinds.length > 0 ? new Set(opts.kinds) : undefined;
    let resume = opts.afterSeq ?? await opts.cursor?.load() ?? 0;
    let lastEmitted = resume;
    let replans = 0;
    const window = { afterSeq: resume, beforeSeq: opts.beforeSeq };
    const selector = makeSelector({
      dids: opts.dids,
      collections: nsids,
      window
    });
    for (;; ) {
      if (signal?.aborted)
        return;
      try {
        for await (const page of planPages({
          host,
          kinds: opts.kinds,
          dids: opts.dids,
          collections: nsids,
          afterSeq: resume,
          beforeSeq: opts.beforeSeq,
          fetchImpl,
          signal
        })) {
          for await (const batch of backfillBatches({
            host,
            entries: page.segments,
            selector,
            ...this.#snapshotHwm(),
            blockConcurrency: this.opts.blockConcurrency,
            fetchImpl,
            decompressor,
            sha256,
            signal,
            retry: this.opts.retry,
            validateWire: this.opts.validateWire
          })) {
            if (batch.lastCursor > lastEmitted)
              lastEmitted = batch.lastCursor;
            yield kindsFilter ? {
              events: batch.events.filter((e) => kindsFilter.has(e.kind)),
              lastCursor: batch.lastCursor
            } : batch;
          }
        }
        return;
      } catch (err) {
        if (signal?.aborted)
          return;
        if (!(err instanceof DownloadError))
          throw err;
        opts.onError?.(err);
        const prevResume = resume;
        resume = Math.max(lastEmitted, resume);
        window.afterSeq = resume;
        replans++;
        if (replans > maxReplans) {
          throw new Error(`jetstream: snapshot re-plan made no progress (resume=${resume} prev=${prevResume} cycles=${replans})`, { cause: err });
        }
      }
    }
  }
}
var init_jetstream = __esm(() => {
  init_node3();
  init_auth();
  init_backfill_pipeline();
  init_collections();
  init_planner();
  init_selector();
  init_cutover();
  init_pipeline();
  init_runner();
  init_shape();
  init_errors4();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/jetstream-v1.js
var init_jetstream_v1 = __esm(() => {
  init_collections();
  init_pipeline();
  init_shape();
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/narrow.js
var init_narrow = () => {};
// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/event.js
function eventUri(ev) {
  if (ev.kind === "commit" && ev.commit) {
    return `at://${ev.did}/${ev.commit.collection}/${ev.commit.rkey}`;
  }
  return ev.did;
}

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/lex-indexer.js
function lazyUri(self, did, commit) {
  const cache = self;
  return cache[kUri] ??= atUri(did, commit.collection, commit.rkey);
}

class LexIndexer {
  concurrency;
  #keyOf;
  #collections = new Map;
  #identityHandler;
  #accountHandler;
  #syncHandler;
  #validationErrorHandler;
  constructor(opts = {}) {
    this.concurrency = opts.concurrency ?? 16;
    this.#keyOf = opts.keyOf;
  }
  get collections() {
    return [...this.#collections.keys()];
  }
  get kinds() {
    const kinds = [];
    if (this.#collections.size > 0)
      kinds.push("commit");
    if (this.#identityHandler)
      kinds.push("identity");
    if (this.#accountHandler)
      kinds.push("account");
    if (this.#syncHandler)
      kinds.push("sync");
    return kinds.length > 0 ? kinds : undefined;
  }
  commit(collectionOrOpts, maybeHandlers) {
    const isOptsForm = typeof collectionOrOpts === "object" && collectionOrOpts !== null && "collection" in collectionOrOpts && "handlers" in collectionOrOpts;
    const collection = isOptsForm ? collectionOrOpts.collection : collectionOrOpts;
    const handlers = isOptsForm ? collectionOrOpts.handlers : maybeHandlers;
    const validateRecord = isOptsForm ? collectionOrOpts.validateRecord ?? true : true;
    const resolved = getMain(collection);
    this.#collections.set(resolved.$type, {
      schema: resolved,
      validateRecord,
      put: handlers.put,
      del: handlers.del
    });
    return this;
  }
  identity(fn) {
    this.#identityHandler = fn;
    return this;
  }
  account(fn) {
    this.#accountHandler = fn;
    return this;
  }
  sync(fn) {
    this.#syncHandler = fn;
    return this;
  }
  onValidationError(fn) {
    this.#validationErrorHandler = fn;
    return this;
  }
  async run(stream, ctx) {
    const concurrency = Math.max(1, this.concurrency);
    const keyOf = this.#keyOf ?? ((evt) => eventUri(evt));
    const schemasByNsid = new Map;
    for (const [nsid, h] of this.#collections) {
      if (h.validateRecord)
        schemasByNsid.set(nsid, h.schema);
    }
    const runAbort = new AbortController;
    const onSeamAbort = () => runAbort.abort();
    if (ctx.signal) {
      if (ctx.signal.aborted)
        runAbort.abort();
      else
        ctx.signal.addEventListener("abort", onSeamAbort, { once: true });
    }
    const hctx = { signal: runAbort.signal };
    const keyTails = new Map;
    let inFlight = 0;
    let stopped = false;
    let firstError;
    const slotWaiters = [];
    const releaseSlot = () => {
      inFlight--;
      const w = slotWaiters.shift();
      if (w)
        w();
    };
    const acquireSlot = () => {
      if (inFlight < concurrency) {
        inFlight++;
        return;
      }
      return new Promise((res) => slotWaiters.push(res)).then(() => {
        inFlight++;
      });
    };
    const handle = (evt) => {
      if (evt.kind === "identity") {
        if (this.#identityHandler) {
          return this.#identityHandler({
            did: evt.identity.did,
            handle: evt.identity.handle,
            time: evt.identity.time,
            seq: evt.seq
          }, hctx);
        }
        return;
      }
      if (evt.kind === "account") {
        if (this.#accountHandler) {
          return this.#accountHandler({
            did: evt.account.did,
            active: evt.account.active,
            status: evt.account.status,
            time: evt.account.time,
            seq: evt.seq
          }, hctx);
        }
        return;
      }
      if (evt.kind === "sync") {
        if (this.#syncHandler) {
          return this.#syncHandler({
            did: evt.sync.did,
            rev: evt.sync.rev,
            time: evt.sync.time,
            seq: evt.seq
          }, hctx);
        }
        return;
      }
      if (evt.kind !== "commit")
        return;
      const handlers = this.#collections.get(evt.commit.collection);
      if (!handlers)
        return;
      if (evt.commit.operation === "delete") {
        if (handlers.del) {
          const did = evt.did;
          const c = evt.commit;
          return handlers.del({
            did,
            seq: evt.seq,
            operation: "delete",
            collection: c.collection,
            rkey: c.rkey,
            rev: c.rev,
            get uri() {
              return lazyUri(this, did, c);
            }
          }, hctx);
        }
        return;
      }
      const typed = typedEventFromRaw(evt, schemasByNsid);
      if (typed.kind !== "commit" || typed.commit.operation === "delete")
        return;
      if (typed.commit.validationError !== undefined) {
        if (this.#validationErrorHandler) {
          const did = typed.did;
          const tc = typed.commit;
          const error = typed.commit.validationError;
          const errEvt = {
            did,
            seq: typed.seq,
            operation: tc.operation,
            collection: tc.collection,
            rkey: tc.rkey,
            rev: tc.rev,
            get uri() {
              return lazyUri(this, did, tc);
            },
            get cid() {
              return tc.cid;
            },
            error
          };
          return this.#validationErrorHandler(errEvt, hctx);
        }
        return;
      }
      if (handlers.put) {
        const did = typed.did;
        const tc = typed.commit;
        const putEvt = {
          did,
          seq: typed.seq,
          operation: tc.operation,
          collection: tc.collection,
          rkey: tc.rkey,
          rev: tc.rev,
          get uri() {
            return lazyUri(this, did, tc);
          },
          get cid() {
            return tc.cid;
          },
          record: tc.record
        };
        return handlers.put(putEvt, hctx);
      }
      return;
    };
    const settle = (evt, err, skipAck = false) => {
      if (err === undefined) {
        if (!skipAck)
          ctx.ack(evt);
      } else {
        const e = err instanceof Error ? err : new Error(String(err));
        if (!firstError)
          firstError = e;
        stopped = true;
      }
      releaseSlot();
    };
    const dispatch = (evt) => {
      const key = keyOf(evt);
      const prev = keyTails.get(key);
      if (prev === undefined) {
        if (stopped) {
          settle(evt, undefined, true);
          return;
        }
        let result;
        try {
          result = handle(evt);
        } catch (err) {
          settle(evt, err);
          return;
        }
        if (!isThenable(result)) {
          settle(evt, undefined);
          return;
        }
        const run = Promise.resolve(result).then(() => settle(evt, undefined), (err) => settle(evt, err));
        keyTails.set(key, run);
        run.finally(() => {
          if (keyTails.get(key) === run)
            keyTails.delete(key);
        });
        return;
      }
      const run = prev.catch(() => {}).then(() => {
        if (stopped) {
          settle(evt, undefined, true);
          return;
        }
        let result;
        try {
          result = handle(evt);
        } catch (err) {
          settle(evt, err);
          return;
        }
        if (!isThenable(result)) {
          settle(evt, undefined);
          return;
        }
        return Promise.resolve(result).then(() => settle(evt, undefined), (err) => settle(evt, err));
      });
      keyTails.set(key, run);
      run.finally(() => {
        if (keyTails.get(key) === run)
          keyTails.delete(key);
      });
    };
    try {
      outer:
        for await (const batch of stream) {
          for (const evt of batch.events) {
            if (stopped)
              break outer;
            const p = acquireSlot();
            if (p)
              await p;
            if (stopped) {
              releaseSlot();
              break outer;
            }
            dispatch(evt);
          }
        }
      await Promise.allSettled([...keyTails.values()]);
      if (firstError)
        throw firstError;
    } finally {
      if (ctx.signal)
        ctx.signal.removeEventListener("abort", onSeamAbort);
      runAbort.abort();
    }
  }
}
var isThenable = (v) => v !== null && (typeof v === "object" || typeof v === "function") && typeof v.then === "function", kUri;
var init_lex_indexer = __esm(() => {
  init_dist10();
  init_decode_typed();
  kUri = Symbol("jetstream.uri");
});

// ../../node_modules/.bun/@bsky+jetstream@1.0.0+1dc09afb7a705e51/node_modules/@bsky/jetstream/dist/index.js
var init_dist11 = __esm(() => {
  init_jetstream();
  init_jetstream_v1();
  init_decode_typed();
  init_narrow();
  init_raw_record();
  init_transport();
  init_lex_indexer();
  init_runner();
  init_errors3();
  init_shape();
  init_errors4();
});

// src/database/cursor-store.ts
function createSqliteCursorStore(name = "default") {
  const select = db.query(`SELECT seq
     FROM jetstream_cursors
     WHERE name = ?`);
  const upsert = db.query(`INSERT INTO jetstream_cursors (name, seq)
     VALUES (?, ?)
     ON CONFLICT(name) DO UPDATE SET
       seq = excluded.seq,
       updated_at = CURRENT_TIMESTAMP`);
  return {
    async load() {
      const row = select.get(name);
      return row?.seq;
    },
    async save(seq) {
      upsert.run(name, seq);
    }
  };
}
var init_cursor_store = __esm(() => {
  init_client();
});

// src/ingestion/indexer.ts
async function startIndexer() {
  const js = new Jetstream({
    service: process.env.JETSTREAM_URL,
    apiKey: process.env.JETSTREAM_API_KEY
  });
  const indexer = new LexIndexer().commit(exports_bloknote.osm.rating, {
    put: async (event) => {
      await upsert({
        uri: event.uri,
        cid: event.cid,
        author: event.did,
        value: event.record
      });
    },
    del: async (event) => {
      await remove(event.uri);
    }
  }).commit(exports_bloknote.osm.comment, {
    put: async (event) => {
      await upsert3({
        uri: event.uri,
        cid: event.cid,
        author: event.did,
        value: event.record
      });
    },
    del: async (event) => {
      await remove3(event.uri);
    }
  }).commit(exports_bloknote.osm.bookmark, {
    put: async (event) => {
      await upsert2({
        uri: event.uri,
        cid: event.cid,
        author: event.did,
        value: event.record
      });
    },
    del: async (event) => {
      await remove2(event.uri);
    }
  }).commit(exports_bloknote.logbook.tick, {
    put: async (event) => {
      await upsert4({
        uri: event.uri,
        cid: event.cid,
        author: event.did,
        value: event.record
      });
    },
    del: async (event) => {
      await remove4(event.uri);
    }
  });
  const cursor = createSqliteCursorStore(process.env.CURSOR_STORE_ID);
  await js.runner(indexer).replay({ afterSeq: 0, cursor });
}
var init_indexer = __esm(() => {
  init_dist11();
  init_src();
  init_cursor_store();
  init_ratings();
  init_comments();
  init_bookmarks();
  init_ticks();
});

// src/index.ts
var {serve } = globalThis.Bun;

// src/database/migrate.ts
init_client();
import { readdir, readFile } from "fs/promises";
import { join as join2 } from "path";
async function migrate() {
  db.run(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);
  const migrationsDirectory = join2(import.meta.dir, "./migrations");
  const migrations = (await readdir(migrationsDirectory)).filter((file) => file.endsWith(".sql")).sort();
  for (const migration of migrations) {
    const applied = db.query("SELECT name FROM schema_migrations WHERE name = ?").get(migration);
    if (applied)
      continue;
    const sql = await readFile(join2(migrationsDirectory, migration), "utf8");
    const transaction = db.transaction(() => {
      db.exec(sql);
      db.query("INSERT INTO schema_migrations (name) VALUES (?)").run(migration);
    });
    transaction();
    console.log(`Applied migration: ${migration}`);
  }
}

// src/index.ts
async function main15() {
  await migrate();
  await Promise.resolve().then(() => init_api());
  await Promise.resolve().then(() => init_indexer());
  serve({
    fetch: api_default.fetch,
    port: 3000
  });
  console.log("API listening on http://localhost:3000/v1/health");
  startIndexer().catch((error) => {
    console.error("Indexer crashed:", error);
    process.exitCode = 1;
  });
}
main15().catch(console.error);
