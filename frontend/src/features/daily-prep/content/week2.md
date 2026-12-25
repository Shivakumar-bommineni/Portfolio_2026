# ts-basics | TypeScript | Types, interfaces and narrowing
TypeScript checks types while you write. The types are removed when the code is built, so data from an API still has to be checked at run time.

```ts
type Status = 'todo' | 'done';
interface Task { id: string; title: string; status: Status; due?: Date }

function label(x: string | number) {
  if (typeof x === 'number') return x.toFixed(2); // narrowed to number
  return x.toUpperCase();                          // narrowed to string
}
```

Prefer `unknown` to `any`: it makes you check the value before you use it.
? What is the difference between type and interface?
Both describe objects. An `interface` can be extended and declared again to add to it. A `type` can also describe unions, tuples and mapped types. Many teams use `interface` for objects and `type` for everything else. Being consistent matters most.
? What is the difference between any, unknown and never?
`any` switches checking off. `unknown` accepts everything, but you must check it before use. `never` means a value that cannot exist, such as the result of a function that always throws.
? What is type narrowing?
TypeScript learns a more exact type from your checks: `typeof`, `instanceof`, `in`, `===`, or your own type guard such as `x is User`.
? What is a discriminated union?
A union where every member has one common field with a fixed value, such as `{ state: 'loading' } | { state: 'ok', data: T }`. Checking `state` tells TypeScript which fields exist. It suits API and reducer states.
! Valid anagram | Easy
Return true if two strings use the same letters the same number of times. Write it in TypeScript. Hint: count letters in a Map, or in an object typed `Record<string, number>`.
> Explain what TypeScript gave you in a real project, and one thing it cannot protect you from.

# ts-generics | TypeScript | Generics and utility types
A **generic** lets one function work with many types and still remember which one it got.

```ts
function first<T>(items: T[]): T | undefined { return items[0]; }

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>; // a promise to the compiler, not a real check
}
```

Useful helpers: `Partial<T>`, `Pick<T, K>`, `Omit<T, K>`, `Record<K, V>`, `ReturnType<F>`.
? What are generics and why use them?
They are type parameters. The same function or component works with different types without losing type information, unlike `any`. `useState<User | null>(null)` is an everyday example.
? What does keyof do?
It gives a union of an object type's keys. `function get<T, K extends keyof T>(obj: T, key: K): T[K]` only accepts real keys and returns the right type for that key.
? When do you use Partial, Pick and Omit?
`Partial<User>` for updates where every field is optional. `Pick<User, 'id' | 'name'>` for a small part. `Omit<User, 'password'>` for what you may send to the client.
? How do you type data that comes from an API?
Write a type for it, and also check it at run time with a schema library such as Zod. A type alone does not check the real answer, so a changed API could still break the app.
! Typed pluck(items, key) | Medium
`pluck(users, 'name')` returns `string[]`, and `pluck(users, 'wrong')` must be a compile error. Then solve "contains duplicate" with a Set.
> Explain generics with one example, without using the word "generic" in your first sentence.

# react-hooks | React | Components, state and hooks
React calls your component again when its state changes, then updates only the parts of the page that differ.

```jsx
function Search() {
  const [text, setText] = useState('');
  const [items, setItems] = useState([]);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(text)}`, { signal: ctrl.signal })
      .then((r) => r.json()).then(setItems)
      .catch((e) => { if (e.name !== 'AbortError') console.error(e); });
    return () => ctrl.abort(); // cancel the old request
  }, [text]);
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}
```

**Rules of hooks:** call them at the top level, and only from components or other hooks.
? What is useEffect for, and when should you not use it?
It connects a component to something outside React: requests, subscriptions, timers. Do not use it to calculate values from props or state (do that while rendering) or to react to a click (do that in the handler).
? Why does useEffect need a cleanup function?
It runs before the effect runs again and when the component is removed. It stops timers, subscriptions and old requests. Without it you get memory leaks, or an old answer replacing a newer one.
? What is the difference between useRef and useState?
Changing state renders the component again. Changing `ref.current` does not. Use a ref for DOM elements, timer ids and values that are not shown on the page.
? Why should you write setCount(c => c + 1) sometimes?
State in a handler is a snapshot. Calling `setCount(count + 1)` twice adds only 1. The function form gets the latest value, so calling it twice adds 2.
! Best time to buy and sell stock | Easy
One loop: remember the lowest price so far and the best profit so far. Then build a `useDebounce(value, delay)` hook.
> Explain the life of a component, from first render to removal, using hooks.

# react-rendering | React | Rendering, keys and performance
A component renders when its state changes, its parent renders, or a context it reads changes. A render is not the same as a page update: React compares the results and changes only what differs.

```jsx
const visible = useMemo(() => items.filter((i) => i.name.includes(q)), [items, q]);
const onPick = useCallback((id) => setPicked(id), []);
const Row = memo(function Row({ item, onPick }) { /* … */ });
```

Measure first with the React Profiler. For long lists show only the visible rows. Split pages with `lazy`.

**New:** the React Compiler can add this memoisation for you at build time.
? Why do lists need keys, and why is the index a poor key?
Keys tell React which item is which between renders. With the index, removing or sorting items gives an item the wrong state, for example text typed into the wrong row. Use a stable id.
? What is the difference between useMemo, useCallback and memo?
`useMemo` remembers a calculated value. `useCallback` remembers a function. `memo` skips rendering a component when its props are the same. They help only when the work is slow or a memoised child needs stable props.
? A page feels slow. What do you do?
Measure with the Profiler and the Network tab. Typical fixes: move state closer to where it is used, show long lists in parts, avoid new objects in props, load pages lazily, cache requests, and make images smaller.
? What is the virtual DOM?
A light description of the page in JavaScript objects. React compares the new one with the old one (reconciliation) and makes only the needed changes to the real DOM.
! Longest substring without repeating characters | Medium
Use a sliding window: move the right side forward, and when a letter repeats, move the left side past its last position. Return the longest length.
> Tell a story about something slow you made faster: what you measured, changed and gained.

# react-state | React | Forms, Context and Redux
Keep state as low as possible. Lift it up only when two components share it.

- **Local state:** one component
- **Context:** rarely changing values, such as theme or user
- **Redux Toolkit:** large shared state with many updates
- **Server data:** a query library handles caching and reloading

```js
const cart = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    added(state, action) { state.items.push(action.payload); } // safe: Immer makes a copy
  },
});
```
? What is the difference between Context and Redux?
Context passes a value down without props, and every component that reads it renders when it changes. Redux is a store with actions, reducers, middleware and dev tools, and components can listen to small parts. Context suits theme or user; Redux suits complex shared state.
? Explain the Redux data flow.
A component dispatches an action. The reducer takes the old state and the action and returns new state. The store saves it, and components whose selected part changed render again. Async work goes in thunks or RTK Query.
? What is a controlled component?
An input whose value comes from React state, with `onChange` updating it. React always knows the value, so checking it is easy. An uncontrolled input keeps its own value, and you read it with a ref.
? How do you avoid prop drilling?
First try passing components as `children`. If many levels need the value, use Context or a store. Do not put everything in global state: it makes the code harder to follow.
! Three sum | Medium
Find all unique triples that add up to zero. Sort first, then use two pointers for each number and skip equal neighbours.
> Explain how you managed state in your HRMIS or ATS project, and what you would do differently now.
