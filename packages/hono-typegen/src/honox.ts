import type { Context, Hono as HonoType } from 'hono'
import type { CreateHandlersInterface } from 'hono/factory'
import type {
  AddParam,
  Env,
  ExtractHandlerResponse,
  H,
  HandlerResponse,
  Input,
  IntersectNonAnyTypes,
  Schema,
  ToSchema,
} from 'hono/types'
export { generateHonoxTypes, honoxTypegen, watchHonoxTypes } from './lib/honox/generate.js'

export type HonoxMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS' | 'PATCH'

export interface GenerateHonoxTypesOptions {
  projectRoot?: string
  routesDir?: string
  outDir?: string
  packageName?: string
}

export interface GeneratedHonoxRoute {
  file: string
  directory: string
  path: string
  inheritedMiddleware: string[]
}

export interface GenerateHonoxTypesResult {
  outDir: string
  routeCount: number
  routes: GeneratedHonoxRoute[]
}

export interface WatchHonoxTypesResult extends GenerateHonoxTypesResult {
  close: () => Promise<void>
}

export type NormalizeHandlers<T> = T extends readonly unknown[]
  ? T
  : T extends (...args: any[]) => any
    ? [T]
    : []

export type ExtractDefaultHandlers<Module> = Module extends {
  default: infer Value
}
  ? NormalizeHandlers<Value>
  : []

export type ExtractHonoxMethodHandlers<
  Module,
  Method extends HonoxMethod,
> = Method extends 'GET'
  ? ExtractDefaultHandlers<Module>
  : Module extends { [K in Method]: infer Value }
    ? NormalizeHandlers<Value>
    : []

export type FlattenMiddlewareModules<Modules extends readonly unknown[]> =
  Modules extends readonly [infer First, ...infer Rest]
    ? [...ExtractDefaultHandlers<First>, ...FlattenMiddlewareModules<Rest>]
    : []

type EnvOfHandler<T> = T extends H<infer E, any, any, any> ? E : {}
type InputOfHandler<T> = T extends H<any, any, infer I, any> ? I : {}

export type AccumulatedEnv<
  Handlers extends readonly unknown[],
  BaseEnv extends Env = {},
> = Handlers extends readonly [infer First, ...infer Rest]
  ? AccumulatedEnv<Rest, IntersectNonAnyTypes<[BaseEnv, EnvOfHandler<First>]>>
  : BaseEnv

export type AccumulatedInput<
  Handlers extends readonly unknown[],
  BaseInput extends Input = {},
> = Handlers extends readonly [infer First, ...infer Rest]
  ? AccumulatedInput<Rest, BaseInput & InputOfHandler<First>>
  : BaseInput

type Last<Items extends readonly unknown[]> = Items extends readonly [infer First, ...infer Rest]
  ? Rest extends readonly []
    ? First
    : Last<Rest>
  : never

type ParamRecord<Path extends string> = AddParam<{}, Path> extends {
  param: infer Params
}
  ? Params
  : {}

export type ParamsOfPath<Path extends string> = ParamRecord<Path>

export type ObservedResponse<Handlers extends readonly unknown[]> =
  ExtractHandlerResponse<Last<Handlers>>

export type HandlerResponses<Handlers extends readonly unknown[]> =
  Handlers extends readonly [infer First, ...infer Rest]
    ? ExtractHandlerResponse<First> | HandlerResponses<Rest>
    : never

export type ObservedContext<
  Path extends string,
  Handlers extends readonly unknown[],
  BaseEnv extends Env = {},
  BaseInput extends Input = {},
> = Context<AccumulatedEnv<Handlers, BaseEnv>, Path, AccumulatedInput<Handlers, BaseInput>>

export type ContextFor<
  Path extends string,
  Handlers extends readonly unknown[],
  BaseEnv extends Env = {},
  BaseInput extends Input = {},
> = Context<AccumulatedEnv<Handlers, BaseEnv>, Path, AccumulatedInput<Handlers, BaseInput>>

export type HandleFor<
  Path extends string,
  Handlers extends readonly unknown[],
  BaseEnv extends Env = {},
  BaseInput extends Input = {},
  R extends HandlerResponse<any> = HandlerResponses<Handlers>,
> = H<AccumulatedEnv<Handlers, BaseEnv>, Path, AccumulatedInput<Handlers, BaseInput>, R>

export type SchemaForMethod<
  Method extends string,
  Path extends string,
  Handlers extends readonly unknown[],
> = Handlers extends readonly []
  ? {}
  : ToSchema<Method, Path, AccumulatedInput<Handlers>, HandlerResponses<Handlers>>

export type CreateRouteFor<
  Path extends string,
  BaseEnv extends Env = {},
> = CreateHandlersInterface<BaseEnv, Path>

export type AppTypeFor<
  AppEnv extends Env = {},
  AppSchema extends Schema = {},
  BasePath extends string = '/',
> = HonoType<AppEnv, AppSchema, BasePath>
