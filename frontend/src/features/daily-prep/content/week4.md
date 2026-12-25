# node-core | Node.js | Event loop, streams and scaling
Your JavaScript in Node runs on one main thread, but waiting for the network, files and the database does not block it. Heavy calculations **do** block everybody.

```js
import { pipeline } from 'node:stream/promises';
import { createReadStream } from 'node:fs';
// Sends a large file in small pieces instead of loading it all into memory
await pipeline(createReadStream('report.csv'), res);
```

Heavy work goes to `worker_threads` or a job queue. More processes (cluster, containers) use more CPU cores.
? Node.js is single-threaded. How does it handle many users?
Requests mostly wait for the database or network. Node starts that work, serves others, and continues when the answer arrives. The operating system and a small thread pool do the waiting. CPU-heavy code is the weak point.
? What are streams and when do you use them?
They process data in pieces, so memory stays low: large files, uploads, CSV exports. `pipeline` connects them, handles errors and slows the reader when the writer is busy (backpressure).
? What is the difference between setImmediate, process.nextTick and setTimeout?
`nextTick` runs right after the current operation, before promise callbacks in normal CommonJS code. `setImmediate` runs in the check phase, after I/O. `setTimeout(fn, 0)` runs in the timers phase after at least about 1 ms.
? What is the difference between CommonJS and ES modules?
CommonJS uses `require` and `module.exports` and loads at run time. ES modules use `import` and `export`, can be analysed before running (unused code can be removed), and allow top-level `await`.
! Reverse a linked list | Easy
Go through the list once and turn each `next` around. Keep three variables: previous, current, next. Then try it with recursion.
> Explain why Node suits an API like your ATS, and when you would not choose it.

# express-api | Node.js | Express and REST design
Express passes each request through **middleware** in order. Each one answers or calls `next()`.

```js
app.use(express.json({ limit: '100kb' }));
app.get('/api/jobs/:id', authenticate, async (req, res, next) => {
  try {
    const job = await jobs.find(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    res.json(job);
  } catch (err) { next(err); }
});
app.use((err, req, res, next) => res.status(500).json({ message: 'Something went wrong' })); // last, 4 arguments
```

**Status codes:** 200 OK, 201 created, 400 bad input, 401 not signed in, 403 not allowed, 404 not found, 409 conflict, 429 too many, 500 server error.
? What is middleware in Express?
A function with `req`, `res` and `next`. It can change the request, send an answer or pass it on. Order matters. Typical uses: body parsing, login checks, logging. Error middleware has four arguments and goes last.
? What makes a good REST API?
Nouns for addresses (`/jobs/12/applications`), HTTP methods for actions, correct status codes, one error format, checked input, paging for lists, and versions when you must break something.
? What is the difference between PUT and PATCH? What is idempotent?
PUT replaces the whole item; PATCH changes part of it. Idempotent means repeating the request has the same effect as doing it once. GET, PUT and DELETE are; POST is not.
? How do you do paging for a large table?
`LIMIT` and `OFFSET` are simple but slow on far pages and can skip rows when data changes. Cursor paging (`WHERE id < last ORDER BY id DESC LIMIT 20`) stays fast. Always set a maximum page size.
! Detect a cycle in a linked list | Easy
Use a slow and a fast pointer. If they meet, there is a cycle. Then find the middle of a list the same way.
> Design the API for job applications out loud: addresses, methods, status codes and errors.

# auth-jwt | Security | Login, JWT and refresh tokens
A **JWT** has a header, a payload and a signature. Anyone can read the payload, so put no secrets in it. The signature only proves that it was not changed.

- Access token: short life, about 15 minutes
- Refresh token: longer, stored hashed on the server, replaced each time it is used

```js
const ok = await bcrypt.compare(password, user.password_hash);
if (!ok) return res.status(401).json({ message: 'Invalid email or password' });
const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '15m' });
res.cookie('access_token', token, { httpOnly: true, secure: true, sameSite: 'lax' });
```
? How does JWT login work?
The server checks the password and signs a token with the user id. The browser sends it with each request, and the server checks the signature and expiry. No session lookup is needed, but cancelling a token early is harder.
? Why use refresh tokens?
Access tokens stay short, so a stolen one is useful only briefly. The refresh token gets new ones without another login. It is stored on the server, so it can be cancelled, and changing it at each use helps detect theft.
? How do you store passwords?
Never as plain text. Use a slow hash made for passwords, such as bcrypt or Argon2, with a salt per user. SHA-256 alone is too fast, so guessing is cheap. Also limit login attempts.
? What is the difference between authentication and authorization?
Authentication: who are you? Authorization: what may you do? Failing the first gives 401, failing the second gives 403.
! Merge two sorted lists | Easy
Use a dummy start node and always attach the smaller one. Write it with a loop, then with recursion.
> Draw and explain your login flow, including what happens when the access token expires.

# auth-rbac | Security | Roles, OTP and common attacks
**RBAC** gives permissions to roles and roles to users. Check it on the server for every request; hiding a button is not security.

```js
const can = (permission) => (req, res, next) =>
  req.user.permissions.includes(permission) ? next() : res.status(403).json({ message: 'Not allowed' });
app.delete('/api/users/:id', authenticate, can('users.delete'), removeUser);
```

- **SQL injection:** use parameters: `query('… WHERE id = $1', [id])`
- **XSS:** escape output, avoid `dangerouslySetInnerHTML`
- **CSRF:** `SameSite` cookies, CSRF token
- **IDOR:** also check that the record belongs to this user
? How would you design role-based access?
Tables for users, roles, permissions and the links between them. Code checks a permission (`leave.approve`), not a role name, so roles can change without new code. Check on the server and log important changes.
? How do you prevent SQL injection?
Use parameterised queries or an ORM, so input is never part of the SQL text. For things that cannot be parameters, such as a sort column, allow only names from a fixed list.
? What is the difference between XSS and CSRF?
XSS runs an attacker's script inside your page. CSRF makes the user's browser send a request they did not want, using their cookies. Escaping and CSP help against XSS; `SameSite` and tokens help against CSRF.
? How do you build a safe OTP login?
A random code, stored hashed, valid for about 5 minutes, used once, with few attempts and limited sending. Do not say whether the phone number exists.
! Climbing stairs | Easy
You can climb 1 or 2 steps. How many ways are there to reach step n? Write it with recursion, then memoise it, then use a simple loop.
> Explain access control in your HRMIS: who could see what, and how the server checked it.

# realtime | Node.js | WebSockets, SignalR and background jobs
HTTP: the client asks, the server answers. A **WebSocket** stays open, so both sides can send at any time.

- **Socket.IO** (Node) and **SignalR** (.NET) add reconnecting, groups and fallbacks.
- **Server-Sent Events:** simple one-way updates from the server.

```js
io.use((socket, next) => verify(socket.handshake.auth.token) ? next() : next(new Error('Unauthorised')));
io.on('connection', (socket) => socket.join(`user:${socket.userId}`));
io.to(`user:${id}`).emit('notification', { title: 'New application' });
```

With several servers, a shared adapter such as Redis passes messages between them.
? What is the difference between WebSocket, polling and Server-Sent Events?
Polling asks again and again: simple but wasteful. SSE is one-way from server to browser. WebSocket goes both ways and suits chat or live editing.
? What is SignalR?
A .NET library for real-time messages. Server classes called hubs can call functions in the browser. It uses WebSockets when possible, then falls back to SSE or long polling.
? How do you send a message to only one user?
Check the user when they connect and put the connection in a group named after the user id. Send to that group. This also reaches the user on several devices.
? How do you run slow work such as sending emails?
Save the request, put a job in a queue (for example BullMQ with Redis) and answer at once. A worker does the job and tries again if it fails. Make jobs safe to run twice.
! Remove the nth node from the end | Medium
Move the first pointer n steps ahead, then move both until the first reaches the end. A dummy node makes removing the head easy.
> Explain how live notifications work in one of your projects, including what happens when the connection drops.
