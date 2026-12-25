# sql-joins | SQL | Joins, grouping and subqueries
```sql
SELECT d.name, COUNT(e.id) AS people
FROM departments d
LEFT JOIN employees e ON e.department_id = d.id
WHERE d.active
GROUP BY d.id, d.name
HAVING COUNT(e.id) > 5
ORDER BY people DESC;
```

- `INNER JOIN`: only rows that match on both sides
- `LEFT JOIN`: all rows from the left, `NULL` where nothing matches
- `WHERE` filters rows before grouping; `HAVING` filters groups after it
? What is the difference between INNER JOIN and LEFT JOIN?
INNER JOIN returns only matching pairs. LEFT JOIN returns every row of the left table, with NULLs when there is no match. Use it for questions such as "all departments, also the empty ones".
? What is the difference between WHERE and HAVING?
WHERE filters single rows before `GROUP BY` and cannot use `COUNT` or `SUM`. HAVING filters groups afterwards and can.
? How do you find duplicate emails?
`SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1`. To stop them, add a unique index, perhaps on `LOWER(email)`.
? What is the difference between UNION and UNION ALL?
UNION removes duplicate rows, which costs extra work. UNION ALL keeps everything and is faster. Use UNION ALL when duplicates are impossible or wanted.
! SQL: second highest salary | Easy
Write it with a subquery, then with `DENSE_RANK()`. What should it return when all salaries are equal? Then find employees who earn more than their manager.
> Explain joins to a non-technical person using two real lists, such as employees and departments.

# sql-indexes | SQL | Indexes and slow queries
An **index** is a sorted structure (usually a B-tree) that finds rows without reading the whole table. It makes reading faster, and writing a little slower.

```sql
CREATE INDEX idx_apps_job_date ON applications (job_id, created_at DESC);
EXPLAIN ANALYZE
SELECT * FROM applications WHERE job_id = 7 ORDER BY created_at DESC LIMIT 20;
```

An index on `(job_id, created_at)` helps searches by `job_id`, or by both. It usually does not help a search by `created_at` alone.
? What is an index, and why not index every column?
It is a sorted copy of some columns that points to the rows. Each one takes space and must be updated on every write. Index the columns you filter, join and sort by.
? A query is slow. What do you do?
Run `EXPLAIN ANALYZE`. Look for a full scan of a big table, wrong row estimates and slow sorts. Then add a fitting index, select fewer columns, fix N+1 queries, or change the query.
? What is the N+1 problem?
One query loads a list, then one more runs for each item: 1 + N. Fix it with a join, `WHERE id = ANY(...)`, or eager loading in the ORM.
? Why might the database ignore your index?
The table is small, the filter matches most rows, a function is used on the column (`LOWER(email)` needs its own index), or the search starts with a wildcard (`LIKE '%abc'`).
! Maximum depth of a binary tree | Easy
Recursion: 1 plus the larger depth of the two sides. Then do it level by level with a queue.
> Tell the story of a slow query or page you fixed. If you have none, explain how you would find one.

# sql-transactions | SQL | Transactions, keys and design
A **transaction** makes several changes succeed or fail together.

```sql
BEGIN;
UPDATE accounts SET balance = balance - 500 WHERE id = 1 AND balance >= 500; -- check that 1 row changed
UPDATE accounts SET balance = balance + 500 WHERE id = 2;
COMMIT; -- or ROLLBACK
```

**ACID:** all or nothing, rules stay true, transactions do not disturb each other, saved data survives a crash.

**Normalisation:** store each fact once. Copy data on purpose only when reading speed needs it.
? What is ACID?
Atomicity: all or nothing. Consistency: the rules stay true. Isolation: transactions running together do not disturb each other. Durability: committed data survives a crash.
? What is normalisation?
Splitting data so each fact is stored once. 1NF: single values. 2NF: every column depends on the whole key. 3NF: columns do not depend on other non-key columns. It avoids conflicting copies.
? What are isolation levels?
They set how much transactions see of each other: Read Uncommitted, Read Committed (default in PostgreSQL and SQL Server), Repeatable Read (default in MySQL InnoDB), Serializable. Higher is safer, but causes more waiting or retries.
? How do you stop two people booking the same slot?
Put a unique constraint on the slot, so the second insert fails, and handle that error. Or lock the row with `SELECT ... FOR UPDATE` in a transaction. Checking first in code alone is not enough.
! Is it a valid binary search tree? | Medium
Pass the allowed minimum and maximum down the tree. Checking only parent and child is the usual mistake.
> Design the tables for leave requests: employees, leave types, balances and approvals.

# postgres | SQL | PostgreSQL in practice
```sql
-- Insert, or update when it already exists
INSERT INTO settings (user_id, theme) VALUES ($1, $2)
ON CONFLICT (user_id) DO UPDATE SET theme = EXCLUDED.theme
RETURNING *;

-- Latest application of every candidate
SELECT * FROM (
  SELECT a.*, ROW_NUMBER() OVER (PARTITION BY candidate_id ORDER BY created_at DESC) AS n
  FROM applications a
) t WHERE n = 1;
```

Good to know: `JSONB` for flexible fields, `TIMESTAMPTZ` for times, connection pools, `VACUUM`.

**New in PostgreSQL 19:** `REPACK` rebuilds a table to free space.
? What is a window function?
It calculates over related rows without joining them into one row, unlike GROUP BY. `ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)` numbers the people in each department.
? When do you use JSONB?
For fields that differ between rows, such as form answers or settings. It can be indexed with GIN. Use normal columns for data you often filter, join or must keep valid.
? Why use a connection pool?
Opening a connection is slow, and each one costs the server memory. A pool keeps some open and shares them. Set a limit, and always release a client after use.
? What are the differences between PostgreSQL, MySQL and SQL Server?
All are relational. PostgreSQL is open source with rich types such as JSONB and arrays. MySQL is open source and very common in web hosting. SQL Server is from Microsoft, uses T-SQL and fits well with .NET.
! SQL: top 3 salaries in each department | Medium
Use `DENSE_RANK()` in a CTE and filter on it. Then write a running total with `SUM(...) OVER (ORDER BY ...)`.
> Explain why you chose PostgreSQL or SQL Server in a project, with one feature you used.

# mongodb | MongoDB | Documents, indexes and aggregation
MongoDB stores documents that look like JSON. **Embed** data you read together; **reference** data that grows without limit or is shared.

```js
db.applications.aggregate([
  { $match: { jobId: 7 } },
  { $group: { _id: '$stage', total: { $sum: 1 } } },
  { $sort: { total: -1 } }
]);
```

One document can be at most 16 MB. Changing one document is atomic. Transactions over several documents exist, but design so you rarely need them.
? When would you choose MongoDB over SQL?
When records have different shapes, are read as a whole, and change often, such as catalogues or logs. Choose SQL for many relations, reports and strict rules, such as payroll.
? When do you embed and when do you reference?
Embed small data that belongs to the parent and is read with it, such as an address. Reference data that is shared, large or growing, such as comments on a popular post.
? What is the aggregation pipeline?
A list of steps that documents pass through: `$match`, `$group`, `$lookup` (a join), `$sort`, `$project`. Put `$match` first so it can use an index and leave less work for later steps.
? What does Mongoose add?
Schemas, checks, default values, hooks and `populate` for references. Use `.lean()` for read-only queries: it returns plain objects and is faster.
! Lowest common ancestor in a binary search tree | Medium
If both values are smaller go left, if both are larger go right, otherwise you have found it.
> Explain SQL and NoSQL with your ATS as the example: which data suits which?
