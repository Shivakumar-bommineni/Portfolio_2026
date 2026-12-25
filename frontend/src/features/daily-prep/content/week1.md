# js-closures | JavaScript | Scope, hoisting and closures
A **closure** is a function together with the variables that were around it when it was created. It keeps using those variables even after the outer function has finished.

`let` and `const` live inside the nearest `{ }` block. `var` lives in the whole function.

```js
function counter() {
  let count = 0;              // private: only the inner function can reach it
  return () => ++count;
}
const next = counter();
next(); // 1
next(); // 2
```

**Where you use it:** event handlers, `debounce`, React hooks, private data.
? What is a closure? Give a real use.
A closure is a function that remembers the variables from where it was created. Real uses: `debounce`, private counters, and React event handlers that read state. Each call of the outer function creates its own separate variables.
? What is the difference between var, let and const?
`var` is function-scoped and can be declared again. `let` and `const` are block-scoped and cannot be used before their line. `const` cannot be reassigned, but an object inside it can still be changed.
? What is hoisting?
JavaScript sets up declarations before it runs the code. Function declarations can be called before their line. `var` exists early with the value `undefined`. `let` and `const` are also hoisted, but reading them early throws a ReferenceError. That period is called the temporal dead zone.
? What does this print: for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))?
It prints 3, 3, 3. All three callbacks share one `var i`, and the loop has finished before they run. With `let` each round gets its own `i`, so it prints 0, 1, 2.
! Write debounce(fn, delay) | Medium
Return a function that calls `fn` only after `delay` ms without a new call. Keep `this` and the arguments. Hint: store the timer id in a closure and clear it on every call.
> Explain closures to a junior developer in 90 seconds, with one example from your own project.

# js-this | JavaScript | this, prototypes and classes
The value of `this` depends on **how a function is called**, not where it is written.

- `obj.method()`: `this` is `obj`
- `fn()`: `undefined` in strict mode
- `new Fn()`: the new object
- `call`, `apply`, `bind`: you choose it
- Arrow functions have no own `this`; they use the one from outside.

```js
const user = {
  name: 'Asha',
  later() { setTimeout(() => console.log(this.name), 100); } // arrow keeps `this`
};
user.later(); // Asha
```

Objects look up missing properties on their **prototype**. `class` is a cleaner way to write the same thing.
? How is the value of this decided?
By the call. As a method it is the object before the dot. With `new` it is the new object. With `call`, `apply` or `bind` it is what you pass. A plain call gives `undefined` in strict mode. Arrow functions take it from the surrounding code.
? What is the difference between call, apply and bind?
`call` runs the function now with separate arguments. `apply` runs it now with an array of arguments. `bind` does not run it: it returns a new function with `this` fixed.
? What is prototypal inheritance?
Every object has a link to another object, its prototype. When a property is missing, JavaScript looks for it there, then on the next prototype, until it reaches `null`. This is how all arrays share methods such as `map`.
? When should you not use an arrow function?
As an object method that needs `this`, as a constructor (it cannot be used with `new`), and when you need `arguments`, because arrow functions do not have their own.
! Write your own Function.prototype.bind | Medium
`myBind(context, ...args)` returns a function that calls the original with that context and joins both argument lists. Hint: use `apply` inside a closure.
> Explain the rules of `this`, then say why arrow functions are popular in React code.

# js-async | JavaScript | Promises, async/await and the event loop
JavaScript runs one piece of code at a time. Slow work such as network calls and timers is handled outside, and callbacks wait in queues.

Order: **current code, then all microtasks (promises), then one task (timers, events)**.

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('D');
// A D C B
```

```js
// One after the other is slow. Together is faster:
const [user, orders] = await Promise.all([getUser(), getOrders()]);
```
? Explain the event loop.
The call stack runs the current code. When it is empty, all microtasks run (promise callbacks), then one task from the task queue (timers, events). Then it repeats. So a resolved promise runs before `setTimeout(..., 0)`.
? What is the difference between Promise.all, allSettled, race and any?
`all` waits for every promise and fails on the first failure. `allSettled` waits for all and reports each result. `race` finishes with the first one that settles, good or bad. `any` finishes with the first success.
? How do you handle errors with async/await?
Use `try/catch` around the `await`. Without it the async function returns a rejected promise, which the caller must handle. With `fetch`, also check `res.ok`, because a 404 or 500 does not reject.
? Why does await inside forEach not work as expected?
`forEach` ignores the promises returned by its callback, so the code after it runs at once. Use `for...of` to go one by one, or `await Promise.all(items.map(...))` to run them together.
! Write your own Promise.all | Medium
Take an array and return a promise with all results in the original order. Reject on the first error. An empty array resolves with `[]`. Hint: count finished items, do not use the result length.
> Explain what happens in the browser from clicking "Save" to seeing "Saved", using the event loop.

# js-arrays | JavaScript | Arrays, objects and immutability
Primitives (string, number, boolean) are copied by value. Objects and arrays are shared by **reference**.

```js
const a = { tags: ['x'] };
const b = { ...a };        // shallow copy: b.tags is the SAME array
b.tags.push('y');          // a.tags changes too
const c = structuredClone(a); // deep copy
```

- `map` returns a new array of the same length, `filter` keeps some items, `reduce` builds one result.
- These change the original: `sort`, `reverse`, `splice`, `push`.
- React and Redux need new objects, because they compare references.
? What is the difference between a shallow copy and a deep copy?
A shallow copy (`{...obj}`, `slice`) copies only the first level, so nested objects are still shared. A deep copy copies everything, for example with `structuredClone`. `JSON.parse(JSON.stringify())` loses dates, `undefined` and functions.
? What is the difference between == and ===?
`===` compares type and value. `==` converts types first, so `'5' == 5` is true. Use `===`. A common exception is `value == null`, which checks for both `null` and `undefined`.
? What is the difference between null and undefined?
`undefined` means no value was given: a missing property or argument. `null` is set on purpose to mean "empty". `typeof null` is `'object'`, which is an old bug in the language.
? How does reduce work? Give an example.
It goes through the array and carries a result along: `items.reduce((sum, x) => sum + x.price, 0)`. The second argument is the start value. Always give it, because an empty array without it throws an error.
! Group items: groupBy(array, key) | Easy
`groupBy([{role:'admin'},{role:'user'},{role:'admin'}], 'role')` returns an object with one array per role. Then find the most common word in a sentence the same way.
> Explain why React state must not be changed directly, using references.

# js-browser | JavaScript | Browser: DOM events, storage and requests
Events travel down to the element and then **bubble** up. One listener on a parent can serve many children. This is **event delegation**.

```js
list.addEventListener('click', (e) => {
  const item = e.target.closest('li');
  if (item) select(item.dataset.id);
});
```

**How long each one lives:**

- `localStorage`: until deleted, not sent
- `sessionStorage`: until the tab closes, not sent
- Cookie: until it expires, sent with every request

An `httpOnly` cookie cannot be read by JavaScript, so it is safer for login tokens.
? What is event delegation and why use it?
You put one listener on a parent and use `event.target` to see which child was clicked. It needs less memory and also works for items added later.
? What is CORS?
The browser blocks a page from reading answers from another origin unless that server allows it with headers such as `Access-Control-Allow-Origin`. For some requests the browser first sends an `OPTIONS` preflight. It is a browser rule, so Postman is not affected.
? What is the difference between debounce and throttle?
Debounce waits until calls stop, for example a search box. Throttle runs at most once in each period, for example a scroll handler.
? Where would you store a login token and why?
In an `httpOnly`, `Secure` cookie, because scripts cannot read it if there is an XSS bug. Cookies need CSRF protection, such as `SameSite` or a CSRF token. `localStorage` is simpler, but any injected script can read it.
! Two sum | Easy
Given numbers and a target, return the positions of the two numbers that add up to it. Do it in one loop. Hint: store each number and its position in a Map.
> Describe how you kept users logged in safely in one of your projects.
