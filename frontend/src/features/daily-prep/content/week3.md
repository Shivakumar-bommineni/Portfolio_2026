# next-rendering | Next.js | SSR, SSG, ISR and client rendering
- **CSR:** the browser builds the page. Good for private dashboards.
- **SSR:** the server builds it for every request. Good for personal or always fresh pages.
- **SSG:** built once at build time. Fastest, good for blogs and marketing.
- **ISR:** static, but rebuilt after some time or on demand.

```jsx
// App Router: rebuilt at most once a minute (without Cache Components)
export const revalidate = 60;
export default async function Page() {
  const res = await fetch('https://api.example.com/jobs');
  const jobs = await res.json();
  return <JobList jobs={jobs} />;
}
```
? What is the difference between SSR, SSG and ISR?
SSR builds the HTML for each request: fresh but slower. SSG builds it once: fastest, but it can get old. ISR serves the static page and rebuilds it after a set time or when you ask.
? What is hydration, and what causes a hydration error?
The server sends HTML, then React in the browser attaches events to it. An error appears when the first browser render differs from the server HTML, for example with `Date.now()`, `Math.random()` or reading `window` while rendering.
? Why choose Next.js over plain React?
You get server rendering, routing, code splitting, image optimisation and API routes in one framework. It helps with SEO and first load. For a private dashboard, plain React with Vite may be simpler.
? How does server rendering help SEO?
Search engines and link previews get full HTML straight away instead of an almost empty page. Next.js also makes it easy to set the title and description for each page.
! Valid parentheses | Easy
Check that every bracket is closed in the right order. Use a stack: push opening brackets, and compare when one closes.
> A client asks for a job portal. Explain which rendering you choose for the job list, job page and dashboard.

# next-components | Next.js | Server and client components
In the App Router every component is a **server component** by default. It can read data directly, and its code is not sent to the browser. Add `'use client'` only where you need state, effects or events.

```jsx
// page.jsx (server)
export default async function Page() {
  const user = await getUser();
  return <><h1>{user.name}</h1><LikeButton id={user.id} /></>;
}
// LikeButton.jsx
'use client';
export default function LikeButton({ id }) {
  const [on, setOn] = useState(false);
  return <button onClick={() => setOn(!on)}>{on ? 'Liked' : 'Like'}</button>;
}
```

Props from server to client must be serialisable: plain data, not normal functions.
? What is the difference between server and client components?
Server components run on the server, can read the database, and add no JavaScript to the page, but have no state or events. Client components can be interactive. They are also pre-rendered on the server for the first load.
? Does "use client" mean the component only runs in the browser?
No. It is still rendered to HTML on the server for the first load, then hydrated. It marks where browser JavaScript starts, so everything it imports is included too.
? How do you keep the browser bundle small in Next.js?
Keep pages as server components and move only the interactive part into a small client component. Use `next/dynamic` for heavy parts, and pass server components as `children` to client ones.
? What are Server Actions?
Functions marked `'use server'` that a form or client component can call without writing an API route. They are public endpoints, so always check the login and the input inside them.
! Min stack | Medium
Build a stack with `push`, `pop`, `top` and `getMin`, all in constant time. Hint: store the lowest value so far next to each item.
> Explain server components to someone who knows only plain React.

# next-api | Next.js | Route handlers, caching and middleware
A `route.js` file answers HTTP requests:

```js
// app/api/tasks/route.js
export async function POST(request) {
  const user = await requireUser(request);
  if (!user) return Response.json({ message: 'Sign in first' }, { status: 401 });
  const { title } = await request.json();
  if (!title?.trim()) return Response.json({ message: 'Title is required' }, { status: 400 });
  return Response.json(await createTask(user.id, title), { status: 201 });
}
```

After changing data, tell Next.js which page is old: `revalidatePath('/tasks')`.

**New:** in Next.js 16 `middleware` was renamed to `proxy`, and caching is chosen with `'use cache'`.
? How do you create an API in Next.js?
In the App Router, a `route.js` file exports functions named after HTTP methods, such as `GET` and `POST`. In the older Pages Router it is a file in `pages/api` with one handler. Check the user and the input in both.
? What is middleware used for? What should not go there?
It runs before a request reaches a page: redirects, language choice, a quick login check. Do not make it the only security check, and avoid slow database work there. Check permission again where the data is read.
? When do you use a separate Express backend with Next.js?
When several clients share the API, or you need long jobs, WebSockets or a separate release cycle. Route handlers are enough for a small app used by one site.
? How do you refresh cached data after an update?
Call `revalidatePath` or `revalidateTag` after the change. In the browser, `router.refresh()` loads the server components again without losing client state.
! Maximum sum of k items in a row | Easy
Given numbers and `k`, find the largest sum of `k` neighbours in one loop. Hint: add the new number and subtract the one that left the window.
> Walk through what happens when a user submits a form in a Next.js app, including errors.

# next-performance | Next.js | Performance and Core Web Vitals
- **LCP** (largest content shows): good at 2.5 s or less
- **INP** (reaction to clicks): good at 200 ms or less
- **CLS** (page jumping): good at 0.1 or less

What usually helps: `next/image` with a size, `next/font`, less JavaScript, caching, and streaming slow parts.

```jsx
<Suspense fallback={<Skeleton />}>
  <SlowReport />   {/* the rest of the page shows first */}
</Suspense>
```
? What are Core Web Vitals?
Three measures of real user experience: LCP for loading, INP for reaction to input, and CLS for layout jumps. Google uses them as one ranking signal.
? How does next/image help?
It serves the right size and a modern format, loads images lazily, and keeps their space so the page does not jump. Mark the main image at the top so that it loads early.
? What is code splitting?
Sending only the JavaScript a page needs. Next.js does it for each route. `React.lazy` or `next/dynamic` does it for heavy parts such as charts or editors.
? What does Suspense do?
It shows a fallback while something inside is loading. With server rendering the page can be sent in pieces, so a slow part does not hold back the rest.
! Daily temperatures | Medium
For each day find how many days until a warmer one. Hint: keep a stack of days still waiting for a warmer day.
> Explain how you would make a slow page faster, step by step, starting with measuring.

# css-responsive | CSS | Layout and responsive design
- **Flexbox:** one direction, such as a menu or a row of buttons
- **Grid:** rows and columns together, such as cards or page layout

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 1rem; /* responsive without a media query */
}
```

Start with the phone layout, then add `min-width` media queries. Use `rem` for text so it follows the user's settings.
? When do you use Flexbox and when Grid?
Flexbox for items in one line, where their content decides the size. Grid when you plan rows and columns together. They work well together: Grid for the page, Flexbox inside the parts.
? Explain the box model.
Content, padding, border, margin. By default `width` covers only the content. With `box-sizing: border-box` it includes padding and border, which is easier to work with.
? How does CSS specificity work?
Inline styles win over ids, ids over classes, attributes and pseudo-classes, and those over elements. If equal, the later rule wins. `!important` jumps ahead, so avoid it. Layers let you control the order better.
? What is the difference between relative, absolute, fixed and sticky?
`relative` moves an element from its normal place. `absolute` is placed inside the nearest positioned parent. `fixed` normally stays in the window. `sticky` scrolls normally, then sticks at a set point inside its parent.
! Longest repeating character replacement | Medium
With at most `k` changes, find the longest run of one letter. Sliding window: window size minus the count of the most common letter must not be more than `k`.
> Explain how you made one real screen work on phone, tablet and desktop.
