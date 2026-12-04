// Minimal typing for the Dopame module this app uses. The real declarations live in the
// Dopame SDK (@acde/api); the client carries its own copy so `tsc` works without the SDK on
// the machine that builds the web bundle.
declare module 'acde:actions' {
  export interface ActionCall {
    readonly signal?: AbortSignal;
    progress(done: number, text?: string): void;
  }

  export type ActionHandlerResult =
    | { ok: true; output?: unknown }
    | { error: { code: string; message: string } };

  export interface AcdeActions {
    handle<A = Record<string, unknown>>(
      name: string,
      handler: (args: A, call: ActionCall) => ActionHandlerResult | Promise<ActionHandlerResult>
    ): () => boolean;
  }

  const actions: AcdeActions;
  export { actions, actions as default };
}
