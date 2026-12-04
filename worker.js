import {onRequest as votes} from './functions/api/glosy.js';
import {onRequest as submission} from './functions/api/zgloszenie.js';

export default {
  fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    const context = {request, env, waitUntil: promise => ctx.waitUntil(promise)};

    switch (path) {
      case '/api/glosy':
        return votes(context);
      case '/api/zgloszenie':
        return submission(context);
      default:
        return env.ASSETS.fetch(request);
    }
  }
};
