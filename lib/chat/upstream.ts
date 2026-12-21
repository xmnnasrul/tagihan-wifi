import { request as httpRequest, type RequestOptions } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';

interface UpstreamRequestInit {
  method: string;
  headers: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

// The validated address is returned by the lookup, so the connection cannot be
// re-resolved to another address between the check and the connect (DNS rebinding).
function pinnedLookup(address: string) {
  const family = isIP(address);
  return (
    _hostname: string,
    options: unknown,
    callback: unknown,
  ) => {
    const cb = (typeof options === 'function' ? options : callback) as (
      error: Error | null,
      result: string | Array<{ address: string; family: number }>,
      fam?: number,
    ) => void;
    const wantsAll = typeof options === 'object' && options !== null
      && (options as { all?: boolean }).all === true;
    if (wantsAll) cb(null, [{ address, family }]);
    else cb(null, address, family);
  };
}

export function requestPinnedUpstream(
  endpoint: string,
  init: UpstreamRequestInit,
  pinnedAddress: string | null,
): Promise<Response> {
  const url = new URL(endpoint);
  const requestFn = url.protocol === 'https:' ? httpsRequest : httpRequest;
  const requestOptions = {
    method: init.method,
    headers: init.headers,
    signal: init.signal,
    ...(pinnedAddress ? { lookup: pinnedLookup(pinnedAddress) } : {}),
  } as RequestOptions;

  return new Promise<Response>((resolve, reject) => {
    const request = requestFn(url, requestOptions, (upstream) => {
      const headers = new Headers();
      for (const [name, value] of Object.entries(upstream.headers)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) value.forEach((entry) => headers.append(name, entry));
        else headers.set(name, String(value));
      }

      let hasBody = true;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          upstream.on('data', (chunk: Buffer) => {
            controller.enqueue(new Uint8Array(chunk));
            if ((controller.desiredSize ?? 1) <= 0) upstream.pause();
          });
          upstream.on('end', () => controller.close());
          upstream.on('error', (error) => {
            hasBody = false;
            controller.error(error);
          });
        },
        pull() {
          upstream.resume();
        },
        cancel() {
          upstream.destroy();
        },
      });

      resolve(new Response(hasBody ? body : null, {
        status: upstream.statusCode ?? 502,
        statusText: upstream.statusMessage,
        headers,
      }));
    });
    request.on('error', reject);
    if (init.body) request.write(init.body);
    request.end();
  });
}
