# Architecture overview

PinBot is one Rust program that serves everything: the API, live
updates, background jobs, the review proxy, and the files for the
dashboard and widget. It keeps its data in PostgreSQL and its
screenshots and uploads in file storage.

This is the planned architecture. See
[ADR-001](../adr/001-tech-stack.md) for why it's built this way.

```mermaid
flowchart LR
  subgraph browser["In the browser"]
    widget["Widget<br/>(on the client's website)"]
    dash["Dashboard<br/>(board, tickets, review canvas)"]
  end

  subgraph pinbot["PinBot: one Rust binary"]
    api["API"]
    live["Live updates"]
    jobs["Background jobs"]
    proxy["Review proxy"]
  end

  pg[("PostgreSQL")]
  files[("File storage<br/>disk or S3")]
  smtp["Email server"]
  sites["Client websites"]

  widget -->|"feedback and screenshots"| api
  dash -->|"reads and changes"| api
  live -->|"WebSocket"| dash
  dash -->|"loads pages to review"| proxy
  proxy -->|"fetches pages"| sites

  api --> pg
  api --> files
  jobs --> pg
  jobs -->|"notification emails"| smtp
  pg -->|"LISTEN / NOTIFY"| live
```

## The parts

- **Widget:** a small script on the client's website. It lets anyone
  pin feedback to the page, and sends it with a screenshot to the API.
- **Dashboard:** where the team works: the board, ticket details,
  settings, and the review canvas.
- **API:** handles every read and change, checks who is allowed to
  do what, and writes to the database.
- **Live updates:** keeps each open dashboard up to date. When
  something changes, Postgres sends a notification, and PinBot passes
  it to the dashboards that should see it.
- **Background jobs:** work that shouldn't make anyone wait, such as
  sending emails. Jobs are queued in Postgres.
- **Review proxy:** fetches a client's page so it can be reviewed
  inside the dashboard, rewriting it on the way through. It only
  fetches public websites, never addresses inside your network.
- **PostgreSQL:** all data, the job queue, and change notifications.
- **File storage:** screenshots and uploads, on local disk or any
  S3-compatible storage.

## How a piece of feedback flows

1. A client pins a comment on their website. The widget sends it,
   with a screenshot, to the API.
2. The API saves the screenshot to file storage and the ticket to
   Postgres, and queues any emails.
3. Postgres notifies PinBot of the new ticket, and every dashboard
   that can see that client shows it straight away.
4. A background job sends the emails.
