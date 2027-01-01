import config from "@payload-config";
import {
  REST_DELETE,
  REST_GET,
  REST_OPTIONS,
  REST_PATCH,
  REST_POST,
  REST_PUT,
} from "@payloadcms/next/routes";
import { isInvented, plainPicture } from "@/cms/photo-copies";
import { withinLimit } from "@/cms/request-size";

type Handler = ReturnType<typeof REST_POST>;

const limited =
  (handler: Handler): Handler =>
  async (request, args) => {
    const checked = await withinLimit(request);
    return checked instanceof Response ? checked : handler(checked, args);
  };
const get = REST_GET(config);

export const GET: Handler = async (request, args) =>
  isInvented(request) ? new Response(null, { status: 404 }) : plainPicture(request, await get(request, args));
export const POST = limited(REST_POST(config));
export const DELETE = limited(REST_DELETE(config));
export const PATCH = limited(REST_PATCH(config));
export const PUT = limited(REST_PUT(config));
export const OPTIONS = REST_OPTIONS(config);
