# system-basics | System Design | How to answer a design question
Use the same steps each time:

1. **Ask:** who uses it, how many, and what matters most?
2. **Estimate:** requests per second, data size
3. **API and data:** main endpoints and tables
4. **Draw:** client, load balancer, app servers, cache, database, queue
5. **Go deeper:** the slowest or most risky part
6. **Trade-offs:** what you gave up and why

Start simple. One server and one database is a fine first answer. Add a part only when you can say which problem it solves.
? What is the difference between vertical and horizontal scaling?
Vertical: a bigger machine. Simple, but it has a limit and is one point of failure. Horizontal: more machines behind a load balancer. The app must then be stateless, with sessions and files kept elsewhere.
? What is caching and what can go wrong?
Keeping ready answers in fast storage, such as Redis, a CDN or the browser. The hard part is old data. Use an expiry time and clear the cache when data changes. Never share private data between users.
? What does a load balancer do?
It spreads requests over several servers, stops sending to broken ones, and often handles HTTPS. Methods: round robin, least connections.
? Monolith or microservices?
A monolith is one app: simple to build, test and release. Microservices let teams release and scale alone, but add network errors, monitoring and data problems. For a small team, start with a well-organised monolith.
! Design and code a rate limiter | Medium
Allow 10 requests a minute per user. Write a fixed window with a Map, then explain the weakness at the window edge and how a sliding window fixes it.
> Design a URL shortener in 5 minutes using the six steps.

# system-ats | System Design | Design your own projects at scale
Interviewers often ask about the projects on your resume, so prepare a design for each.

**ATS example**
- Resume upload: the browser sends the file straight to storage with a signed URL
- Reading the resume: a background job, so the user does not wait
- Search: database full-text search first, a search engine later
- Stages: a history table, so you know who moved a candidate and when
- Emails: a queue with retries
? How would you design file uploads?
The server checks permission, type and size, and returns a short-lived signed URL. The browser uploads straight to storage such as S3. The database keeps only the key. Scan files, and use signed URLs for downloads too.
? How would you serve several companies from one app (multi-tenant)?
Simplest: one database with a `tenant_id` on every table and in every query, helped by row-level security. A database per tenant separates more but costs more to run. The usual risk is one query that forgets the tenant.
? How do you make an API safe to retry?
The client sends an idempotency key. The server saves the key with the result, and a second request with the same key gets the first answer again. This is important for payments and applications.
? What would you monitor in production?
Error rate, response time (p95), traffic, CPU, memory and database connections. Plus logs with a request id, error tracking, and alerts for things that need action.
! LRU cache | Medium
`get` and `put` in constant time with a size limit; remove the item not used for the longest time. In JavaScript a Map keeps insertion order, so delete and set again on each use.
> Explain the design of your ATS or LMS: the main parts, the hardest problem and what you would change for 100 times more users.

# cloud | Cloud | AWS, Docker and deployment
- **S3:** files. Private by default; share with signed URLs.
- **EC2:** a virtual server. **Lambda:** code that runs on demand. **RDS:** managed SQL database.
- **IAM:** who may do what. Give only the permissions that are needed.

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["node", "src/server.js"]
```

**CI/CD:** every push runs tests, builds, then deploys. Secrets live in environment settings, never in Git.
? What is S3 and how do you keep files private?
Object storage: files with a key inside a bucket. Block public access, give the app a role with few permissions, and hand out pre-signed URLs that expire after a few minutes.
? What is the difference between an image and a container?
An image is the ready package: code, runtime and settings. A container is a running copy of it. Containers share the host's kernel, so they start faster and are lighter than virtual machines.
? What is CI/CD?
Continuous integration: every change is built and tested automatically. Continuous delivery keeps it ready to release, and continuous deployment releases it automatically. Small releases are easier to fix or undo.
? A release broke production. What do you do?
Go back to the last good version first, tell the team, then find the cause in logs and changes. Fix it with a test, release again, and write down what will prevent it next time.
! Number of islands | Medium
Count groups of connected land cells in a grid. When you find land, mark the whole island with a depth-first search.
> Explain how your code gets from your laptop to users, step by step.

# testing | Testing | Tests, debugging and Git
- **Unit:** one function. Fast, many of them.
- **Integration:** parts together, such as an API with a database.
- **End to end:** a real browser. Slow, for the main paths only.

```jsx
test('shows an error when the email is missing', async () => {
  render(<LoginForm />);
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
  expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
});
```

Test what the user sees, not how the component works inside.
? What is the difference between unit, integration and end-to-end tests?
Unit tests check one piece alone. Integration tests check pieces working together. End-to-end tests use the whole app in a browser. Have many fast ones and few slow ones.
? What is mocking, and what is the risk?
Replacing a real part, such as a payment API, with a fake one so tests are fast and stable. The risk: the fake differs from the real thing, so tests pass while production fails.
? What is the difference between git merge and git rebase?
Merge joins two branches and keeps the full history with a merge commit. Rebase moves your commits on top of another branch for a straight history, but rewrites them. Do not rebase commits that others already use.
? How do you find a difficult bug?
Make it happen reliably, read the exact error, then narrow it down: logs, breakpoints, `git bisect`. Change one thing at a time. When fixed, add a test so it cannot return.
! Merge intervals | Medium
Sort by start. If the next one begins before the current one ends, extend it, otherwise start a new one. Write three tests for it, including an empty list.
> Tell the story of the hardest bug you fixed: signs, search, cause, fix and lesson.

# behavioural | Interview | Your story, projects and questions
Use **STAR** for every story: **S**ituation, **T**ask, **A**ction, **R**esult. Spend most of the time on what **you** did, and use real numbers only.

Prepare five stories: a project you are proud of, a hard bug, a disagreement, a mistake, and something you learned fast.

**Introduction (60 seconds):** who you are now, what you have built, your strengths, and why this job.

**Ask them:** What would I work on in the first three months? How do you review code? What does good work look like here?
? Tell me about yourself.
Present, past, future. Your current role and main skills, then one or two projects and their result, then why this job fits. About one minute. Do not read out your resume.
? Why do you want to change jobs?
Talk about what you want next: larger systems, more ownership, a certain product. Stay honest and positive, and do not complain about your current company.
? Tell me about a disagreement in a team.
Pick a real, small, technical one. Say how you listened, compared both options with facts, agreed on one and supported it. End with the result and what you learned.
? What is your expected salary?
Research the range for the role, your experience and city first. Give a range you would really accept, say it depends on the whole offer, and ask what they have planned for the role.
! Mock round: 45 minutes | Medium
Pick one easy and one medium problem you have not solved before. Speak your thoughts aloud, ask questions first, and test your code by hand.
> Record your 60-second introduction. Listen to it once, fix one thing, record it again.
