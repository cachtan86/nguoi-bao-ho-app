import { envFrom, handle } from './core.ts'

Deno.serve((req) => handle(req, envFrom((k) => Deno.env.get(k))))
