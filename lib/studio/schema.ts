// The studio's tables. Each statement is safe to run on every start, so a new
// database sets itself up on first use and an existing one is left as it is.

export const STUDIO_SCHEMA = [
  // One brand or prospect. `target` is a DEMO_TARGETS id: it decides the mode, the
  // built-in theme underneath and the flow scope. `tokens` and `logo` override that
  // theme; null means the built-in theme as it is.
  `CREATE TABLE IF NOT EXISTS studio_demos (
    id text PRIMARY KEY,
    name text NOT NULL,
    target text NOT NULL,
    tokens jsonb,
    logo text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  // Whether the demo's sales links and leave-behind links play by themselves.
  `ALTER TABLE studio_demos
    ADD COLUMN IF NOT EXISTS autoplay_sales boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS autoplay_leave_behind boolean NOT NULL DEFAULT true`,
  // One way of playing a demo. The alias is its address, unique within the demo.
  `CREATE TABLE IF NOT EXISTS studio_links (
    id text PRIMARY KEY,
    demo_id text NOT NULL REFERENCES studio_demos(id) ON DELETE CASCADE ON UPDATE CASCADE,
    alias text NOT NULL,
    name text NOT NULL,
    options jsonb NOT NULL,
    placed_on text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (demo_id, alias)
  )`,
  // An alias a link used to have, so the old URL keeps working for a while.
  `CREATE TABLE IF NOT EXISTS studio_alias_history (
    demo_id text NOT NULL,
    alias text NOT NULL,
    link_id text NOT NULL REFERENCES studio_links(id) ON DELETE CASCADE,
    changed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (demo_id, alias)
  )`,
  // An id a demo used to have, so links under the old URL keep working for a while.
  `CREATE TABLE IF NOT EXISTS studio_demo_history (
    id text PRIMARY KEY,
    demo_id text NOT NULL REFERENCES studio_demos(id) ON DELETE CASCADE ON UPDATE CASCADE,
    changed_at timestamptz NOT NULL DEFAULT now()
  )`,
  // Each site a link was opened from, once per site.
  `CREATE TABLE IF NOT EXISTS studio_sightings (
    link_id text NOT NULL REFERENCES studio_links(id) ON DELETE CASCADE,
    origin text NOT NULL,
    first_seen timestamptz NOT NULL DEFAULT now(),
    last_seen timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (link_id, origin)
  )`,
]
