import { localDate } from './dates';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export interface Ctx { userId: string; today: string; body: any; params: Record<string, string>; query: Record<string, string> }

const reply = (statusCode: number, body: unknown) => ({
  statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
});

/** Routes API Gateway HTTP API events. CORS and JWT verification are done by API Gateway. */
export function router(routes: Record<string, (c: Ctx) => Promise<unknown>>) {
  return async (event: any) => {
    try {
      const userId = event.requestContext?.authorizer?.jwt?.claims?.sub;
      if (!userId) throw new HttpError(401, 'Sign in required');
      const route = routes[event.routeKey];
      if (!route) throw new HttpError(404, 'Not found');
      let body: any = {};
      if (event.body) {
        try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body); }
        catch { throw new HttpError(400, 'Body must be JSON'); }
      }
      const q = event.queryStringParameters ?? {};
      return reply(200, await route({ userId, body: body ?? {}, params: event.pathParameters ?? {}, query: q, today: localDate(q.tz ?? 'UTC') }));
    } catch (e: any) {
      if (e instanceof HttpError) return reply(e.status, { message: e.message });
      console.error(e);
      return reply(500, { message: 'Something went wrong. Check the CloudWatch logs.' });
    }
  };
}

export function id(v: unknown): string {
  if (typeof v !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(v)) throw new HttpError(400, 'Invalid id');
  return v;
}
