# AGENTS.md — Guidelines for SolidJS + Vite + TypeScript Development

## 1. Project Overview & Tech Stack
- **Framework:** SolidJS with Vite and TypeScript (strict mode)
- **Mapping:** Leaflet.js
- **Backend / Database:** Supabase (Auth, Postgres, Realtime)
- **Path Aliases:** `@/*` resolves to `./src/*`

---

## 2. SolidJS Reactivity Rules (CRITICAL)

### Rule 1: Components Execute ONCE
- Solid component functions do NOT re-render on state changes. The function body runs once during initialization.
- NEVER write derived state as bare expressions in the component body.
  - ❌ `const fullName = user().first + ' ' + user().last;`
  - ✅ `const fullName = () => user().first + ' ' + user().last;` or `createMemo(() => ...)`

### Rule 2: NEVER Destructure Props
- Destructuring `props` strips away the reactive proxy getters.
  - ❌ `function Component({ title, active }: Props)`
  - ❌ `const { title } = props;`
  - ✅ `props.title`
  - ✅ `const [local, others] = splitProps(props, ['title']);`
  - ✅ `const merged = mergeProps({ defaultCount: 0 }, props);`

### Rule 3: Use Solid Control Flow Primitives (NO `.map()` or Ternaries in JSX)
- ❌ `{items().map(item => <Item {...item} />)}`
- ✅ `<For each={items()}>{(item, index) => <Item item={item} index={index} />}</For>` (keyed by item reference)
- ✅ `<Index each={items()}>{(item, index) => <Item item={item} index={index} />}</Index>` (keyed by index, for primitives)
- ❌ `{isOpen() ? <Modal /> : null}`
- ✅ `<Show when={isOpen()} fallback={<Placeholder />}> <Modal /> </Show>`
- ✅ `<Switch fallback={<NotFound />}> <Match when={status() === 'loading'}><Spinner /></Match> </Switch>`

### Rule 4: Signals vs Memos vs Stores
- **`createSignal`:** For independent primitive state.
- **Derived functions (`() => val()`):** For lightweight calculations.
- **`createMemo`:** For expensive computations, list filtering, or caching referential equality.
- **`createStore`:** For complex nested objects, arrays, and collections.
  - Path syntax: `setStore('users', index, 'status', 'online')`
  - Mutation helper: `setStore(produce(s => { s.count++; }))`
  - Reconcile external payloads: `setStore('items', reconcile(apiData, { key: 'id' }))`

### Rule 5: DOM Refs
- Declare variable: `let elementRef: HTMLDivElement | undefined;`
- Bind in JSX: `<div ref={elementRef} />`
- Access inside `onMount(() => { ... })`. Never use React hooks (`useRef`, `myRef.current`).

---

## 3. Strict Code Commenting Rules

- **Zero Obvious / Trivial Comments:** Strictly eliminate code noise. Code must be self-explanatory through naming and structure.
  - ❌ `// Import statements`
  - ❌ `// Component state`
  - ❌ `// Handle button click`
  - ❌ `// Return JSX`
  - ❌ `// Map over items`
- **Permitted Comments (Only when strictly non-obvious):**
  - Complex mathematical, telemetry, or coordinate conversion logic.
  - Workarounds for browser, WebGL, or third-party library quirks (e.g. Leaflet container size invalidations).
  - Justification for non-obvious reactive tracking choices (e.g. `untrack` or custom `reconcile` options).

---

## 4. Leaflet Integration Standards
1. Instantiate Leaflet only inside `onMount` after DOM ref attachment.
2. Always call `map.remove()` inside `onCleanup` to prevent container re-initialization errors.
3. Keep marker layers inside an `L.layerGroup()`; update markers via `createEffect` rather than recreating the map.
4. Import Leaflet CSS: `import 'leaflet/dist/leaflet.css';`.

---

## 5. Supabase Integration Standards
1. Use a typed singleton client from `@/lib/supabase`.
2. Clean up real-time subscriptions and auth listeners in `onCleanup`.
3. Use `createResource` for initial queries and `reconcile` for streaming real-time updates into stores.
4. Provide graceful offline/fallback states when API keys are not yet configured.

---

## 6. Pre-Commit Quality Checklist
- [ ] Are all props accessed as `props.x` without destructuring?
- [ ] Are loops written with `<For>` or `<Index>` instead of `.map()`?
- [ ] Are conditionals written with `<Show>` or `<Switch>` instead of ternary expressions?
- [ ] Are Leaflet maps, event listeners, and Supabase channels cleaned up in `onCleanup`?
- [ ] Is TypeScript in strict mode without unjustified `any` types?
- [ ] Are all unnecessary and obvious comments stripped?
