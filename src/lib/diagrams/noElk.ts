/**
 * Stands in for elkjs, which Mermaid loads only for its optional "elk" layout (0.154.0). elkjs is EPL-2.0 or GPL-3.0, and the
 * Companion carries nothing under a copyleft licence, so vite.config.ts points Mermaid's import here and it never enters the build.
 * A diagram that asks for that layout fails in words, and Diagram.svelte shows its source instead.
 */
export default class NoElk {
  layout(): Promise<never> {
    return Promise.reject(
      new Error(
        'The "elk" layout is not carried by the Companion; take the layout line out to draw this diagram.',
      ),
    );
  }
}
